#![cfg(test)]
use super::*;
use crate::blend::{Positions, Request, Reserve, ReserveConfig, ReserveData};
use soroban_sdk::{
    contract, contractimpl, contracttype, map,
    testutils::{Address as _, Ledger as _},
    token::{StellarAssetClient, TokenClient},
    Address, Env, Vec,
};

/// Pool de Blend simulado: mismo contrato de funciones, con un valor de
/// participación (b_rate) que el test puede subir para imitar el rendimiento.
#[contracttype]
enum ClavePool {
    Token,
    Tasa,
    Posicion(Address),
}

#[contract]
struct PoolSimulado;

#[contractimpl]
impl PoolSimulado {
    pub fn __constructor(env: Env, token: Address) {
        env.storage().instance().set(&ClavePool::Token, &token);
        env.storage().instance().set(&ClavePool::Tasa, &ESCALA_B_RATE);
    }

    pub fn subir_tasa(env: Env, nueva: i128) {
        env.storage().instance().set(&ClavePool::Tasa, &nueva);
    }

    pub fn get_reserve(env: Env, asset: Address) -> Reserve {
        Reserve {
            asset,
            config: ReserveConfig {
                c_factor: 0,
                decimals: 7,
                enabled: true,
                index: 0,
                l_factor: 0,
                max_util: 0,
                r_base: 0,
                r_one: 0,
                r_three: 0,
                r_two: 0,
                reactivity: 0,
                supply_cap: i128::MAX,
                util: 0,
            },
            data: ReserveData {
                b_rate: Self::tasa(&env),
                b_supply: 0,
                backstop_credit: 0,
                d_rate: ESCALA_B_RATE,
                d_supply: 0,
                ir_mod: 0,
                last_time: 0,
            },
            scalar: 10_000_000,
        }
    }

    pub fn get_positions(env: Env, address: Address) -> Positions {
        Positions {
            collateral: map![&env],
            liabilities: map![&env],
            supply: map![&env, (0u32, Self::posicion(&env, &address))],
        }
    }

    pub fn submit(
        env: Env,
        from: Address,
        spender: Address,
        to: Address,
        requests: Vec<Request>,
    ) -> Positions {
        from.require_auth();
        let token: Address = env.storage().instance().get(&ClavePool::Token).unwrap();
        let cliente = TokenClient::new(&env, &token);
        let tasa = Self::tasa(&env);
        let mut actual = Self::posicion(&env, &from);
        for solicitud in requests.iter() {
            if solicitud.request_type == SOLICITUD_DEPOSITAR {
                cliente.transfer(&spender, &env.current_contract_address(), &solicitud.amount);
                actual += solicitud.amount * ESCALA_B_RATE / tasa;
            } else {
                // Como Blend: redondea hacia arriba lo que se quema y, si pides más
                // de lo que hay, retira todo.
                let mut quemar = (solicitud.amount * ESCALA_B_RATE + tasa - 1) / tasa;
                let mut salida = solicitud.amount;
                if quemar > actual {
                    quemar = actual;
                    salida = actual * tasa / ESCALA_B_RATE;
                }
                actual -= quemar;
                cliente.transfer(&env.current_contract_address(), &to, &salida);
            }
        }
        env.storage()
            .persistent()
            .set(&ClavePool::Posicion(from.clone()), &actual);
        Self::get_positions(env, from)
    }
}

impl PoolSimulado {
    fn tasa(env: &Env) -> i128 {
        env.storage().instance().get(&ClavePool::Tasa).unwrap()
    }
    fn posicion(env: &Env, quien: &Address) -> i128 {
        env.storage()
            .persistent()
            .get(&ClavePool::Posicion(quien.clone()))
            .unwrap_or(0)
    }
}

struct Entorno {
    env: Env,
    ahorro: AhorroClient<'static>,
    pool: PoolSimuladoClient<'static>,
    token: TokenClient<'static>,
}

fn preparar() -> Entorno {
    let env = Env::default();
    env.mock_all_auths_allowing_non_root_auth();
    let emisor = Address::generate(&env);
    let token = env.register_stellar_asset_contract_v2(emisor).address();
    let pool = env.register(PoolSimulado, (token.clone(),));
    // Liquidez para pagar el rendimiento que el pool simulado "genera".
    StellarAssetClient::new(&env, &token).mint(&pool, &1_000_000);
    let ahorro = env.register(Ahorro, (token.clone(), pool.clone()));
    Entorno {
        ahorro: AhorroClient::new(&env, &ahorro),
        pool: PoolSimuladoClient::new(&env, &pool),
        token: TokenClient::new(&env, &token),
        env,
    }
}

fn trabajador(e: &Entorno, fondos: i128) -> Address {
    let direccion = Address::generate(&e.env);
    StellarAssetClient::new(&e.env, &e.token.address).mint(&direccion, &fondos);
    direccion
}

const DIA: u64 = 24 * 60 * 60;

fn en(e: &Entorno, segundos: u64) {
    e.env.ledger().set_timestamp(segundos);
}

#[test]
fn un_aporte_se_reparte_30_70() {
    let e = preparar();
    let ana = trabajador(&e, 1_000);
    assert_eq!(e.ahorro.aportar(&ana, &100), 100);
    let s = e.ahorro.saldos(&ana);
    assert_eq!((s.emergencia, s.futuro), (30, 70));
    assert_eq!(e.ahorro.saldo(&ana), 100);
}

#[test]
fn el_residuo_del_reparto_va_a_futuro() {
    let e = preparar();
    let ana = trabajador(&e, 1_000);
    e.ahorro.aportar(&ana, &11); // 30 % de 11 = 3,3 -> 3 y 8
    let s = e.ahorro.saldos(&ana);
    assert_eq!((s.emergencia, s.futuro), (3, 8));
}

#[test]
fn deposit_split_deposita_porcentaje_mas_extra_en_una_sola_firma() {
    let e = preparar();
    let ana = trabajador(&e, 10_000);
    // Cobro de 470, 10 % = 47, más 30 de redondeo = 77.
    assert_eq!(e.ahorro.deposit_split(&ana, &470, &10, &30), 77);
    assert_eq!(e.ahorro.saldo(&ana), 77);
    assert_eq!(e.token.balance(&ana), 10_000 - 77);
    // "Día bueno": 15 % duplicado = 30 % del cobro.
    assert_eq!(e.ahorro.deposit_split(&ana, &470, &30, &0), 77 + 141);
}

#[test]
fn deposit_split_rechaza_valores_invalidos() {
    let e = preparar();
    let ana = trabajador(&e, 1_000);
    assert_eq!(
        e.ahorro.try_deposit_split(&ana, &0, &10, &0),
        Err(Ok(Error::MontoInvalido))
    );
    assert_eq!(
        e.ahorro.try_deposit_split(&ana, &100, &10, &-1),
        Err(Ok(Error::MontoInvalido))
    );
    assert_eq!(
        e.ahorro.try_deposit_split(&ana, &100, &0, &0),
        Err(Ok(Error::PorcentajeInvalido))
    );
    assert_eq!(
        e.ahorro.try_deposit_split(&ana, &100, &101, &0),
        Err(Ok(Error::PorcentajeInvalido))
    );
    assert_eq!(e.ahorro.saldo(&ana), 0);
}

#[test]
fn deposit_split_exige_la_firma_del_dueno() {
    let e = preparar();
    let ana = trabajador(&e, 1_000);
    e.env.set_auths(&[]);
    assert!(e.ahorro.try_deposit_split(&ana, &100, &10, &0).is_err());
    assert_eq!(e.ahorro.saldo(&ana), 0);
}

#[test]
fn emergencia_paga_de_inmediato_y_no_toca_futuro() {
    let e = preparar();
    let ana = trabajador(&e, 1_000);
    e.ahorro.aportar(&ana, &1_000); // 300 / 700
    assert_eq!(e.ahorro.retirar_emergencia(&ana, &200), 800);
    assert_eq!(e.token.balance(&ana), 200);
    let s = e.ahorro.saldos(&ana);
    assert_eq!((s.emergencia, s.futuro), (100, 700));
    // No puede sacar de Emergencia más de lo que tiene, aunque haya en Futuro.
    assert_eq!(
        e.ahorro.try_retirar_emergencia(&ana, &101),
        Err(Ok(Error::SaldoInsuficiente))
    );
    assert_eq!(
        e.ahorro.try_retirar_emergencia(&ana, &0),
        Err(Ok(Error::MontoInvalido))
    );
}

#[test]
fn completar_antes_de_24_horas_falla_y_a_las_24_funciona() {
    let e = preparar();
    let ana = trabajador(&e, 1_000);
    en(&e, 1_000);
    e.ahorro.aportar(&ana, &1_000);
    assert_eq!(e.ahorro.solicitar_retiro(&ana, &500), 1_000 + DIA);
    let s = e.ahorro.saldos(&ana);
    assert_eq!((s.solicitud_monto, s.solicitud_disponible_desde), (500, 1_000 + DIA));

    en(&e, 1_000 + DIA - 1);
    assert_eq!(
        e.ahorro.try_completar_retiro(&ana, &500),
        Err(Ok(Error::EsperaEnCurso))
    );
    en(&e, 1_000 + DIA);
    assert_eq!(e.ahorro.completar_retiro(&ana, &500), 500);
    assert_eq!(e.token.balance(&ana), 500);
    let s = e.ahorro.saldos(&ana);
    assert_eq!((s.emergencia, s.futuro, s.solicitud_monto), (300, 200, 0));
    // Ya no hay solicitud que completar.
    assert_eq!(
        e.ahorro.try_completar_retiro(&ana, &500),
        Err(Ok(Error::SinSolicitud))
    );
}

#[test]
fn completar_exige_el_mismo_monto_de_la_solicitud() {
    let e = preparar();
    let ana = trabajador(&e, 1_000);
    e.ahorro.aportar(&ana, &1_000);
    e.ahorro.solicitar_retiro(&ana, &500);
    en(&e, DIA);
    assert_eq!(
        e.ahorro.try_completar_retiro(&ana, &600),
        Err(Ok(Error::MontoDistinto))
    );
    assert_eq!(e.ahorro.saldo(&ana), 1_000);
}

#[test]
fn solo_una_solicitud_y_se_puede_cancelar_y_repetir() {
    let e = preparar();
    let ana = trabajador(&e, 1_000);
    e.ahorro.aportar(&ana, &1_000);
    e.ahorro.solicitar_retiro(&ana, &500);
    assert_eq!(
        e.ahorro.try_solicitar_retiro(&ana, &100),
        Err(Ok(Error::SolicitudExistente))
    );
    e.ahorro.cancelar_retiro(&ana);
    // El dinero sigue en Futuro.
    assert_eq!(e.ahorro.saldos(&ana).futuro, 700);
    assert_eq!(e.ahorro.saldos(&ana).solicitud_monto, 0);
    assert_eq!(
        e.ahorro.try_cancelar_retiro(&ana),
        Err(Ok(Error::SinSolicitud))
    );
    e.ahorro.solicitar_retiro(&ana, &700);
    assert_eq!(e.ahorro.saldos(&ana).solicitud_monto, 700);
}

#[test]
fn no_se_solicita_mas_de_lo_que_hay_en_futuro() {
    let e = preparar();
    let ana = trabajador(&e, 1_000);
    e.ahorro.aportar(&ana, &1_000); // Futuro 700
    assert_eq!(
        e.ahorro.try_solicitar_retiro(&ana, &701),
        Err(Ok(Error::SaldoInsuficiente))
    );
    assert_eq!(
        e.ahorro.try_solicitar_retiro(&ana, &0),
        Err(Ok(Error::MontoInvalido))
    );
}

#[test]
fn la_solicitud_sigue_ganando_rendimiento() {
    let e = preparar();
    let ana = trabajador(&e, 1_000);
    e.ahorro.aportar(&ana, &1_000);
    e.ahorro.solicitar_retiro(&ana, &700);
    e.pool.subir_tasa(&(ESCALA_B_RATE * 2));
    assert_eq!(e.ahorro.saldos(&ana).futuro, 1_400);
    en(&e, DIA);
    e.ahorro.completar_retiro(&ana, &700);
    assert_eq!(e.ahorro.saldos(&ana).futuro, 700);
}

#[test]
fn el_comodin_paga_sin_espera_una_vez_cada_180_dias() {
    let e = preparar();
    let ana = trabajador(&e, 2_000);
    en(&e, 10);
    e.ahorro.aportar(&ana, &2_000); // Futuro 1.400
    e.ahorro.solicitar_retiro(&ana, &500);
    assert_eq!(e.ahorro.saldos(&ana).comodin_disponible_desde, 0);

    assert_eq!(e.ahorro.retiro_urgente(&ana, &400), 1_600);
    let s = e.ahorro.saldos(&ana);
    assert_eq!(s.futuro, 1_000);
    assert_eq!(s.solicitud_monto, 0); // el comodín anula la solicitud pendiente
    assert_eq!(s.comodin_disponible_desde, 10 + 180 * DIA);

    en(&e, 10 + 180 * DIA - 1);
    assert_eq!(
        e.ahorro.try_retiro_urgente(&ana, &100),
        Err(Ok(Error::ComodinNoDisponible))
    );
    en(&e, 10 + 180 * DIA);
    assert_eq!(e.ahorro.retiro_urgente(&ana, &100), 1_500);
}

#[test]
fn el_retiro_urgente_fallido_no_gasta_el_comodin() {
    let e = preparar();
    let ana = trabajador(&e, 1_000);
    e.ahorro.aportar(&ana, &1_000);
    assert_eq!(
        e.ahorro.try_retiro_urgente(&ana, &701),
        Err(Ok(Error::SaldoInsuficiente))
    );
    assert_eq!(e.ahorro.saldos(&ana).comodin_disponible_desde, 0);
    e.ahorro.retiro_urgente(&ana, &700);
}

#[test]
fn el_rendimiento_se_reparte_igual_entre_bolsillos() {
    let e = preparar();
    let ana = trabajador(&e, 1_000);
    e.ahorro.aportar(&ana, &1_000);
    e.pool.subir_tasa(&(ESCALA_B_RATE * 11 / 10)); // +10 %
    let s = e.ahorro.saldos(&ana);
    assert_eq!((s.emergencia, s.futuro), (330, 770));
}

#[test]
fn cada_trabajador_recibe_solo_su_rendimiento() {
    let e = preparar();
    let ana = trabajador(&e, 1_000);
    let beto = trabajador(&e, 1_000);
    e.ahorro.aportar(&ana, &1_000);
    e.pool.subir_tasa(&(ESCALA_B_RATE * 2)); // el valor se duplica
    e.ahorro.aportar(&beto, &1_000); // entra después: no se lleva lo anterior
    assert_eq!(e.ahorro.saldo(&ana), 2_000);
    assert_eq!(e.ahorro.saldo(&beto), 1_000);
    e.pool.subir_tasa(&(ESCALA_B_RATE * 3));
    assert_eq!(e.ahorro.saldo(&ana), 3_000);
    assert_eq!(e.ahorro.saldo(&beto), 1_500);
}

#[test]
fn nadie_puede_retirar_lo_de_otro() {
    let e = preparar();
    let ana = trabajador(&e, 1_000);
    let beto = trabajador(&e, 1_000);
    e.ahorro.aportar(&ana, &1_000);
    e.ahorro.aportar(&beto, &100); // Emergencia de Beto: 30
    assert_eq!(
        e.ahorro.try_retirar_emergencia(&beto, &31),
        Err(Ok(Error::SaldoInsuficiente))
    );
    assert_eq!(
        e.ahorro.try_solicitar_retiro(&beto, &71),
        Err(Ok(Error::SaldoInsuficiente))
    );
    assert_eq!(
        e.ahorro.try_retiro_urgente(&beto, &71),
        Err(Ok(Error::SaldoInsuficiente))
    );
    assert_eq!(e.ahorro.saldo(&ana), 1_000);
    assert_eq!(e.ahorro.saldo(&beto), 100);
}

#[test]
fn rechaza_montos_invalidos() {
    let e = preparar();
    let ana = trabajador(&e, 1_000);
    assert_eq!(e.ahorro.try_aportar(&ana, &0), Err(Ok(Error::MontoInvalido)));
    assert_eq!(
        e.ahorro.try_retirar_emergencia(&ana, &-1),
        Err(Ok(Error::MontoInvalido))
    );
    assert_eq!(
        e.ahorro.try_retiro_urgente(&ana, &0),
        Err(Ok(Error::MontoInvalido))
    );
}

#[test]
fn nadie_mueve_fondos_sin_la_firma_del_dueno() {
    let e = preparar();
    let ana = trabajador(&e, 1_000);
    e.ahorro.aportar(&ana, &1_000);
    e.ahorro.solicitar_retiro(&ana, &500);
    en(&e, DIA);
    e.env.set_auths(&[]);
    assert!(e.ahorro.try_retirar_emergencia(&ana, &100).is_err());
    assert!(e.ahorro.try_solicitar_retiro(&ana, &100).is_err());
    assert!(e.ahorro.try_cancelar_retiro(&ana).is_err());
    assert!(e.ahorro.try_completar_retiro(&ana, &500).is_err());
    assert!(e.ahorro.try_retiro_urgente(&ana, &100).is_err());
    assert_eq!(e.ahorro.saldo(&ana), 1_000);
    assert_eq!(e.ahorro.saldos(&ana).solicitud_monto, 500);
}
