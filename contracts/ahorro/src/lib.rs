#![no_std]
//! Ahorro Portátil: cada trabajador deposita un token (por ejemplo XLM o USDC) y el
//! contrato lo presta en un pool de Blend para que genere rendimiento.
//!
//! El contrato tiene una sola posición en el pool. Por dentro, cada trabajador es
//! dueño de "participaciones" (b-tokens de Blend): su saldo es esas participaciones
//! por el valor actual de cada una, así que crece solo con el rendimiento.
//! Solo el dueño de la cuenta mueve su saldo; no existe administrador.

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

#[contracttype]
pub enum Clave {
    Token,
    Pool,
    Participaciones(Address),
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    MontoInvalido = 1,
    SaldoInsuficiente = 2,
    DepositoMuyPequeno = 3,
    PorcentajeInvalido = 4,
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

    fn depositar(env: &Env, trabajador: Address, monto: i128) -> Result<i128, Error> {
        if monto <= 0 {
            return Err(Error::MontoInvalido);
        }
        let env = env.clone();
        let (token, pool) = Self::config(&env);
        let contrato = env.current_contract_address();
        let (_, antes) = Self::posicion(&env, &pool, &token);

        token::Client::new(&env, &token).transfer(&trabajador, &contrato, &monto);
        // El pool le quita el token al contrato: se autoriza solo esa transferencia.
        env.authorize_as_current_contract(vec![
            &env,
            InvokerContractAuthEntry::Contract(SubContractInvocation {
                context: ContractContext {
                    contract: token.clone(),
                    fn_name: Symbol::new(&env, "transfer"),
                    args: (contrato.clone(), pool.address.clone(), monto).into_val(&env),
                },
                sub_invocations: vec![&env],
            }),
        ]);
        pool.submit(
            &contrato,
            &contrato,
            &contrato,
            &vec![
                &env,
                blend::Request {
                    address: token.clone(),
                    amount: monto,
                    request_type: SOLICITUD_DEPOSITAR,
                },
            ],
        );

        let (b_rate, despues) = Self::posicion(&env, &pool, &token);
        let nuevas = despues - antes;
        if nuevas <= 0 {
            return Err(Error::DepositoMuyPequeno);
        }
        let total = Self::participaciones(env.clone(), trabajador.clone()) + nuevas;
        Self::guardar(&env, &trabajador, total);
        let saldo = Self::valor(total, b_rate);
        Aporte {
            trabajador,
            monto,
            saldo,
        }
        .publish(&env);
        Ok(saldo)
    }

    pub fn retirar(env: Env, trabajador: Address, monto: i128) -> Result<i128, Error> {
        trabajador.require_auth();
        if monto <= 0 {
            return Err(Error::MontoInvalido);
        }
        let (token, pool) = Self::config(&env);
        let contrato = env.current_contract_address();
        let (b_rate, antes) = Self::posicion(&env, &pool, &token);
        let propias = Self::participaciones(env.clone(), trabajador.clone());
        if monto > Self::valor(propias, b_rate) {
            return Err(Error::SaldoInsuficiente);
        }

        pool.submit(
            &contrato,
            &contrato,
            &trabajador,
            &vec![
                &env,
                blend::Request {
                    address: token.clone(),
                    amount: monto,
                    request_type: SOLICITUD_RETIRAR,
                },
            ],
        );

        let (b_rate, despues) = Self::posicion(&env, &pool, &token);
        let quemadas = antes - despues;
        // El pool podría quemar más de lo previsto por redondeo. Nunca se toca
        // lo de otro trabajador: si no alcanza, toda la operación se revierte.
        if quemadas > propias {
            return Err(Error::SaldoInsuficiente);
        }
        let total = propias - quemadas;
        Self::guardar(&env, &trabajador, total);
        let saldo = Self::valor(total, b_rate);
        Retiro {
            trabajador,
            monto,
            saldo,
        }
        .publish(&env);
        Ok(saldo)
    }

    /// Lectura pública: lo que el trabajador puede retirar ahora, con rendimiento.
    pub fn saldo(env: Env, trabajador: Address) -> i128 {
        let (token, pool) = Self::config(&env);
        let (b_rate, _) = Self::posicion(&env, &pool, &token);
        Self::valor(Self::participaciones(env, trabajador), b_rate)
    }

    pub fn participaciones(env: Env, trabajador: Address) -> i128 {
        env.storage()
            .persistent()
            .get(&Clave::Participaciones(trabajador))
            .unwrap_or(0)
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

    fn guardar(env: &Env, trabajador: &Address, participaciones: i128) {
        let clave = Clave::Participaciones(trabajador.clone());
        env.storage().persistent().set(&clave, &participaciones);
        env.storage()
            .persistent()
            .extend_ttl(&clave, UMBRAL_TTL, EXTENSION_TTL);
        env.storage()
            .instance()
            .extend_ttl(UMBRAL_TTL, EXTENSION_TTL);
    }
}

mod test;
