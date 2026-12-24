#![no_std]
//! Ahorro Portátil: cada trabajador deposita un token (por ejemplo XLM o USDC) y el
//! contrato lo presta en un pool de Blend para que genere rendimiento.
//!
//! El contrato tiene una sola posición en el pool. Por dentro, cada trabajador es
//! dueño de "participaciones" (b-tokens de Blend): su saldo es esas participaciones
//! por el valor actual de cada una, así que crece solo con el rendimiento.
//! Solo el dueño de la cuenta mueve su saldo; no existe administrador.
//!
//! Doble bolsillo: cada aporte se reparte 30 % Emergencia (retiro inmediato) y
//! 70 % Futuro. Retirar del Futuro exige una solicitud y esperar 24 horas, que el
//! dueño completa con su firma; el contrato no se ejecuta solo. Una vez cada 180
//! días el "comodín" permite un retiro urgente del Futuro sin espera. Mientras
//! se espera, el dinero sigue en el pool y sigue generando rendimiento.

use soroban_sdk::{
    auth::{ContractContext, InvokerContractAuthEntry, SubContractInvocation},
    contract, contracterror, contractevent, contractimpl, contracttype, token, vec, Address, Env,
    IntoVal, Symbol,
};

pub mod blend {
    soroban_sdk::contractimport!(file = "wasm/blend_pool.wasm");
}

const DIA_EN_LEDGERS: u32 = 17_280;
const UMBRAL_TTL: u32 = 30 * DIA_EN_LEDGERS;
const EXTENSION_TTL: u32 = 90 * DIA_EN_LEDGERS;

/// Blend guarda el valor de cada participación con 12 decimales.
const ESCALA_B_RATE: i128 = 1_000_000_000_000;
const SOLICITUD_DEPOSITAR: u32 = 0;
const SOLICITUD_RETIRAR: u32 = 1;

/// Parte de cada aporte que va a Emergencia; el resto (y el residuo) va a Futuro.
const PORCENTAJE_EMERGENCIA: i128 = 30;
const ESPERA_SEGUNDOS: u64 = 24 * 60 * 60;
const COMODIN_SEGUNDOS: u64 = 180 * 24 * 60 * 60;

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Bolsillo {
    Emergencia,
    Futuro,
}

#[contracttype]
pub enum Clave {
    Token,
    Pool,
    Participaciones(Address, Bolsillo),
    Solicitud(Address),
    UltimoComodin(Address),
}

/// Retiro del Futuro en espera: cuánto y desde cuándo se puede completar.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Solicitud {
    pub monto: i128,
    pub disponible_desde: u64,
}

/// Lectura completa de la cuenta de un trabajador. Los campos en 0 significan
/// "sin solicitud" y "comodín disponible".
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Saldos {
    pub emergencia: i128,
    pub futuro: i128,
    pub solicitud_monto: i128,
    pub solicitud_disponible_desde: u64,
    pub comodin_disponible_desde: u64,
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    MontoInvalido = 1,
    SaldoInsuficiente = 2,
    DepositoMuyPequeno = 3,
    PorcentajeInvalido = 4,
    SolicitudExistente = 5,
    SinSolicitud = 6,
    EsperaEnCurso = 7,
    MontoDistinto = 8,
    ComodinNoDisponible = 9,
}

#[contractevent]
pub struct Aporte {
    #[topic]
    pub trabajador: Address,
    pub monto: i128,
    pub saldo: i128,
}

#[contractevent]
pub struct Retiro {
    #[topic]
    pub trabajador: Address,
    pub bolsillo: Bolsillo,
    pub monto: i128,
    pub saldo: i128,
}

#[contractevent]
pub struct RetiroSolicitado {
    #[topic]
    pub trabajador: Address,
    pub monto: i128,
    pub disponible_desde: u64,
}

#[contractevent]
pub struct RetiroCancelado {
    #[topic]
    pub trabajador: Address,
    pub monto: i128,
}

#[contractevent]
pub struct RetiroUrgente {
    #[topic]
    pub trabajador: Address,
    pub monto: i128,
    pub saldo: i128,
}

#[contract]
pub struct Ahorro;

#[contractimpl]
impl Ahorro {
    pub fn __constructor(env: Env, token: Address, pool: Address) {
        env.storage().instance().set(&Clave::Token, &token);
        env.storage().instance().set(&Clave::Pool, &pool);
    }

    /// Monto fijo: deposita exactamente `monto`.
    pub fn aportar(env: Env, trabajador: Address, monto: i128) -> Result<i128, Error> {
        trabajador.require_auth();
        Self::depositar(&env, trabajador, monto)
    }

    /// Disparador por flujo: de un cobro de `amount` deposita `percentage`% más
    /// `extra` (por ejemplo el redondeo), todo con una sola firma.
    pub fn deposit_split(
        env: Env,
        trabajador: Address,
        amount: i128,
        percentage: u32,
        extra: i128,
    ) -> Result<i128, Error> {
        trabajador.require_auth();
        if amount <= 0 || extra < 0 {
            return Err(Error::MontoInvalido);
        }
        if percentage == 0 || percentage > 100 {
            return Err(Error::PorcentajeInvalido);
        }
        let porcentaje = amount
            .checked_mul(percentage as i128)
            .ok_or(Error::MontoInvalido)?
            / 100;
        let monto = porcentaje.checked_add(extra).ok_or(Error::MontoInvalido)?;
        Self::depositar(&env, trabajador, monto)
    }

    /// Paga de inmediato desde Emergencia.
    pub fn retirar_emergencia(env: Env, trabajador: Address, monto: i128) -> Result<i128, Error> {
        trabajador.require_auth();
        let saldo = Self::pagar(&env, &trabajador, Bolsillo::Emergencia, monto)?;
        Retiro {
            trabajador,
            bolsillo: Bolsillo::Emergencia,
            monto,
            saldo,
        }
        .publish(&env);
        Ok(saldo)
    }

    /// Inicia la espera de 24 horas para retirar del Futuro. Solo una a la vez.
    pub fn solicitar_retiro(env: Env, trabajador: Address, monto: i128) -> Result<u64, Error> {
        trabajador.require_auth();
        if monto <= 0 {
            return Err(Error::MontoInvalido);
        }
        let clave = Clave::Solicitud(trabajador.clone());
        if env.storage().persistent().has(&clave) {
            return Err(Error::SolicitudExistente);
        }
        let (token, pool) = Self::config(&env);
        let (b_rate, _) = Self::posicion(&env, &pool, &token);
        let futuro = Self::participaciones(&env, &trabajador, Bolsillo::Futuro);
        if monto > Self::valor(futuro, b_rate) {
            return Err(Error::SaldoInsuficiente);
        }
        let disponible_desde = env.ledger().timestamp() + ESPERA_SEGUNDOS;
        env.storage().persistent().set(
            &clave,
            &Solicitud {
                monto,
                disponible_desde,
            },
        );
        Self::extender(&env, &clave);
        RetiroSolicitado {
            trabajador,
            monto,
            disponible_desde,
        }
        .publish(&env);
        Ok(disponible_desde)
    }

    /// Anula la solicitud pendiente; el dinero nunca salió del Futuro.
    pub fn cancelar_retiro(env: Env, trabajador: Address) -> Result<(), Error> {
        trabajador.require_auth();
        let solicitud = Self::solicitud(&env, &trabajador).ok_or(Error::SinSolicitud)?;
        env.storage()
            .persistent()
            .remove(&Clave::Solicitud(trabajador.clone()));
        RetiroCancelado {
            trabajador,
            monto: solicitud.monto,
        }
        .publish(&env);
        Ok(())
    }

    /// Paga la solicitud una vez pasadas las 24 horas. Debe firmarla el dueño.
    pub fn completar_retiro(env: Env, trabajador: Address, monto: i128) -> Result<i128, Error> {
        trabajador.require_auth();
        let solicitud = Self::solicitud(&env, &trabajador).ok_or(Error::SinSolicitud)?;
        if env.ledger().timestamp() < solicitud.disponible_desde {
            return Err(Error::EsperaEnCurso);
        }
        if monto != solicitud.monto {
            return Err(Error::MontoDistinto);
        }
        // Si el pago falla se revierte todo y la solicitud sigue en pie.
        let saldo = Self::pagar(&env, &trabajador, Bolsillo::Futuro, monto)?;
        env.storage()
            .persistent()
            .remove(&Clave::Solicitud(trabajador.clone()));
        Retiro {
            trabajador,
            bolsillo: Bolsillo::Futuro,
            monto,
            saldo,
        }
        .publish(&env);
        Ok(saldo)
    }

    /// Comodín: paga desde el Futuro sin espera, una vez cada 180 días. Anula
    /// cualquier solicitud pendiente.
    pub fn retiro_urgente(env: Env, trabajador: Address, monto: i128) -> Result<i128, Error> {
        trabajador.require_auth();
        let ahora = env.ledger().timestamp();
        if Self::comodin_disponible_desde(&env, &trabajador) > ahora {
            return Err(Error::ComodinNoDisponible);
        }
        let saldo = Self::pagar(&env, &trabajador, Bolsillo::Futuro, monto)?;
        let clave = Clave::UltimoComodin(trabajador.clone());
        env.storage().persistent().set(&clave, &ahora);
        Self::extender(&env, &clave);
        env.storage()
            .persistent()
            .remove(&Clave::Solicitud(trabajador.clone()));
        RetiroUrgente {
            trabajador,
            monto,
            saldo,
        }
        .publish(&env);
        Ok(saldo)
    }

    /// Lectura pública: ambos bolsillos, la solicitud y la próxima fecha del comodín.
    pub fn saldos(env: Env, trabajador: Address) -> Saldos {
        let (token, pool) = Self::config(&env);
        let (b_rate, _) = Self::posicion(&env, &pool, &token);
        let solicitud = Self::solicitud(&env, &trabajador);
        Saldos {
            emergencia: Self::valor(
                Self::participaciones(&env, &trabajador, Bolsillo::Emergencia),
                b_rate,
            ),
            futuro: Self::valor(
                Self::participaciones(&env, &trabajador, Bolsillo::Futuro),
                b_rate,
            ),
            solicitud_monto: solicitud.clone().map_or(0, |s| s.monto),
            solicitud_disponible_desde: solicitud.map_or(0, |s| s.disponible_desde),
            comodin_disponible_desde: Self::comodin_disponible_desde(&env, &trabajador),
        }
    }

    /// Lectura pública: total de ambos bolsillos, con rendimiento.
    pub fn saldo(env: Env, trabajador: Address) -> i128 {
        let s = Self::saldos(env, trabajador);
        s.emergencia + s.futuro
    }

    fn depositar(env: &Env, trabajador: Address, monto: i128) -> Result<i128, Error> {
        if monto <= 0 {
            return Err(Error::MontoInvalido);
        }
        let (token, pool) = Self::config(env);
        let contrato = env.current_contract_address();
        let (_, antes) = Self::posicion(env, &pool, &token);

        token::Client::new(env, &token).transfer(&trabajador, &contrato, &monto);
        // El pool le quita el token al contrato: se autoriza solo esa transferencia.
        env.authorize_as_current_contract(vec![
            env,
            InvokerContractAuthEntry::Contract(SubContractInvocation {
                context: ContractContext {
                    contract: token.clone(),
                    fn_name: Symbol::new(env, "transfer"),
                    args: (contrato.clone(), pool.address.clone(), monto).into_val(env),
                },
                sub_invocations: vec![env],
            }),
        ]);
        pool.submit(
            &contrato,
            &contrato,
            &contrato,
            &vec![
                env,
                blend::Request {
                    address: token.clone(),
                    amount: monto,
                    request_type: SOLICITUD_DEPOSITAR,
                },
            ],
        );

        let (b_rate, despues) = Self::posicion(env, &pool, &token);
        let nuevas = despues - antes;
        if nuevas <= 0 {
            return Err(Error::DepositoMuyPequeno);
        }
        // 30 % a Emergencia; el residuo del redondeo se queda en Futuro.
        let para_emergencia = nuevas * PORCENTAJE_EMERGENCIA / 100;
        let para_futuro = nuevas - para_emergencia;
        let emergencia = Self::participaciones(env, &trabajador, Bolsillo::Emergencia);
        let futuro = Self::participaciones(env, &trabajador, Bolsillo::Futuro);
        Self::guardar(env, &trabajador, Bolsillo::Emergencia, emergencia + para_emergencia);
        Self::guardar(env, &trabajador, Bolsillo::Futuro, futuro + para_futuro);
        let saldo = Self::valor(emergencia + para_emergencia + futuro + para_futuro, b_rate);
        Aporte {
            trabajador,
            monto,
            saldo,
        }
        .publish(env);
        Ok(saldo)
    }

    /// Saca `monto` del pool hacia el trabajador, descontándolo del bolsillo
    /// indicado. Devuelve el saldo total que le queda. No comprueba esperas.
    fn pagar(
        env: &Env,
        trabajador: &Address,
        bolsillo: Bolsillo,
        monto: i128,
    ) -> Result<i128, Error> {
        if monto <= 0 {
            return Err(Error::MontoInvalido);
        }
        let (token, pool) = Self::config(env);
        let contrato = env.current_contract_address();
        let (b_rate, antes) = Self::posicion(env, &pool, &token);
        let propias = Self::participaciones(env, trabajador, bolsillo);
        if monto > Self::valor(propias, b_rate) {
            return Err(Error::SaldoInsuficiente);
        }

        pool.submit(
            &contrato,
            &contrato,
            trabajador,
            &vec![
                env,
                blend::Request {
                    address: token.clone(),
                    amount: monto,
                    request_type: SOLICITUD_RETIRAR,
                },
            ],
        );

        let (b_rate, despues) = Self::posicion(env, &pool, &token);
        let quemadas = antes - despues;
        // El pool podría quemar más de lo previsto por redondeo. Nunca se toca
        // lo de otro bolsillo ni de otro trabajador: si no alcanza, se revierte todo.
        if quemadas > propias {
            return Err(Error::SaldoInsuficiente);
        }
        Self::guardar(env, trabajador, bolsillo, propias - quemadas);
        let total = Self::participaciones(env, trabajador, Bolsillo::Emergencia)
            + Self::participaciones(env, trabajador, Bolsillo::Futuro);
        Ok(Self::valor(total, b_rate))
    }

    fn config(env: &Env) -> (Address, blend::Client<'_>) {
        let token: Address = env.storage().instance().get(&Clave::Token).unwrap();
        let pool: Address = env.storage().instance().get(&Clave::Pool).unwrap();
        (token, blend::Client::new(env, &pool))
    }

    /// Valor de cada participación y participaciones totales del contrato en el pool.
    fn posicion(env: &Env, pool: &blend::Client, token: &Address) -> (i128, i128) {
        let reserva = pool.get_reserve(token);
        let posiciones = pool.get_positions(&env.current_contract_address());
        (
            reserva.data.b_rate,
            posiciones.supply.get(reserva.config.index).unwrap_or(0),
        )
    }

    fn valor(participaciones: i128, b_rate: i128) -> i128 {
        participaciones * b_rate / ESCALA_B_RATE
    }

    fn participaciones(env: &Env, trabajador: &Address, bolsillo: Bolsillo) -> i128 {
        env.storage()
            .persistent()
            .get(&Clave::Participaciones(trabajador.clone(), bolsillo))
            .unwrap_or(0)
    }

    fn solicitud(env: &Env, trabajador: &Address) -> Option<Solicitud> {
        env.storage()
            .persistent()
            .get(&Clave::Solicitud(trabajador.clone()))
    }

    /// Momento desde el cual se puede usar el comodín (0 si nunca se usó).
    fn comodin_disponible_desde(env: &Env, trabajador: &Address) -> u64 {
        env.storage()
            .persistent()
            .get::<_, u64>(&Clave::UltimoComodin(trabajador.clone()))
            .map_or(0, |ultimo| ultimo + COMODIN_SEGUNDOS)
    }

    fn guardar(env: &Env, trabajador: &Address, bolsillo: Bolsillo, participaciones: i128) {
        let clave = Clave::Participaciones(trabajador.clone(), bolsillo);
        env.storage().persistent().set(&clave, &participaciones);
        Self::extender(env, &clave);
    }

    fn extender(env: &Env, clave: &Clave) {
        env.storage()
            .persistent()
            .extend_ttl(clave, UMBRAL_TTL, EXTENSION_TTL);
        env.storage()
            .instance()
            .extend_ttl(UMBRAL_TTL, EXTENSION_TTL);
    }
}

mod test;
