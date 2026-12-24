#![cfg(test)]
use super::*;
use crate::blend::{Positions, Request, Reserve, ReserveConfig, ReserveData};
use soroban_sdk::{
    contract, contractimpl, contracttype, map,
    testutils::Address as _,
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

#[test]
fn aporta_y_retira_sin_rendimiento() {
    let e = preparar();
    let ana = trabajador(&e, 1_000);
    assert_eq!(e.ahorro.aportar(&ana, &400), 400);
    assert_eq!(e.ahorro.aportar(&ana, &100), 500);
    assert_eq!(e.ahorro.retirar(&ana, &200), 300);
    assert_eq!(e.ahorro.saldo(&ana), 300);
    assert_eq!(e.token.balance(&ana), 700);
}

#[test]
fn el_saldo_crece_con_el_rendimiento_y_se_puede_retirar() {
    let e = preparar();
    let ana = trabajador(&e, 1_000);
    e.ahorro.aportar(&ana, &1_000);
    e.pool.subir_tasa(&(ESCALA_B_RATE * 11 / 10)); // +10 %
    assert_eq!(e.ahorro.saldo(&ana), 1_100);
    assert_eq!(e.ahorro.retirar(&ana, &1_100), 0);
    assert_eq!(e.token.balance(&ana), 1_100);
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
    e.ahorro.aportar(&beto, &100);
    assert_eq!(
        e.ahorro.try_retirar(&beto, &101),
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
    assert_eq!(e.ahorro.try_retirar(&ana, &-1), Err(Ok(Error::MontoInvalido)));
}

#[test]
fn nadie_retira_sin_la_firma_del_dueno() {
    let e = preparar();
    let ana = trabajador(&e, 1_000);
    e.ahorro.aportar(&ana, &100);
    e.env.set_auths(&[]);
    assert!(e.ahorro.try_retirar(&ana, &100).is_err());
    assert_eq!(e.ahorro.saldo(&ana), 100);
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
