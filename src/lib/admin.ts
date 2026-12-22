import "server-only";
import { contract, Keypair } from "@stellar/stellar-sdk";
import { BLEND_POOL, STELLAR, STROOPS_POR_CENTIMO } from "./stellar";

const ESCALA_B_RATE = BigInt(1_000_000_000_000);

type Pool = {
  get_config(): Promise<{ result: { status: number } }>;
  get_reserve(a: { asset: string }): Promise<{
    result: { config: { index: number }; data: { b_rate: bigint } };
  }>;
  get_positions(a: { address: string }): Promise<{
    result: { supply: Map<number, bigint> };
  }>;
};

export type EstadoCadena = {
  fondoCentimos: number; // todo lo que los trabajadores tienen en el contrato, con rendimiento
  valorParticipacion: number; // b_rate del pool, 1 = sin rendimiento todavía
  estadoPool: number; // 0 = activo
  cuentaComisiones?: { publica: string; xlm: number };
};

/** Lecturas públicas de la cadena: cualquiera podría hacer las mismas. */
export async function leerCadena(): Promise<EstadoCadena> {
  const pool = (await contract.Client.from({
    contractId: BLEND_POOL,
    rpcUrl: STELLAR.rpcUrl,
    networkPassphrase: STELLAR.networkPassphrase,
  })) as unknown as Pool;

  const [config, reserva] = await Promise.all([
    pool.get_config(),
    pool.get_reserve({ asset: STELLAR.tokenXlm }),
  ]);
  const posiciones = await pool.get_positions({ address: STELLAR.contratoAhorro });
  // El SDK entrega el mapa como lista de pares [índice, participaciones].
  const porReserva = new Map(posiciones.result.supply);
  const participaciones = porReserva.get(reserva.result.config.index) ?? BigInt(0);
  const bRate = BigInt(reserva.result.data.b_rate);

  return {
    fondoCentimos: Number(
      (participaciones * bRate) / ESCALA_B_RATE / STROOPS_POR_CENTIMO,
    ),
    valorParticipacion: Number(bRate) / Number(ESCALA_B_RATE),
    estadoPool: config.result.status,
    cuentaComisiones: await leerCuentaComisiones(),
  };
}

// Solo se muestra la dirección pública, nunca la llave.
async function leerCuentaComisiones() {
  const secreto = process.env.STELLAR_FEE_SECRET;
  if (!secreto) return undefined;
  const publica = Keypair.fromSecret(secreto).publicKey();
  try {
    const r = await fetch(`https://horizon-testnet.stellar.org/accounts/${publica}`, {
      cache: "no-store",
    });
    const cuenta = await r.json();
    const nativo = cuenta.balances?.find(
      (b: { asset_type: string }) => b.asset_type === "native",
    );
    return { publica, xlm: Number(nativo?.balance ?? 0) };
  } catch {
    return { publica, xlm: NaN };
  }
}

type Ahorro = { saldo(a: { trabajador: string }): Promise<{ result: bigint }> };

/**
 * Rendimiento de las cuentas registradas en el historial: su saldo real en el
 * contrato menos lo que aportaron. No cuenta depósitos hechos fuera de la app.
 */
export async function rendimientoRegistradas(
  cuentas: { cuenta: string; neto: number }[],
): Promise<number> {
  if (cuentas.length === 0) return 0;
  const ahorro = (await contract.Client.from({
    contractId: STELLAR.contratoAhorro,
    rpcUrl: STELLAR.rpcUrl,
    networkPassphrase: STELLAR.networkPassphrase,
  })) as unknown as Ahorro;
  const saldos = await Promise.all(
    cuentas.map((c) => ahorro.saldo({ trabajador: c.cuenta })),
  );
  const real = saldos.reduce(
    (total, s) => total + Number(BigInt(s.result) / STROOPS_POR_CENTIMO),
    0,
  );
  return real - cuentas.reduce((total, c) => total + c.neto, 0);
}
