"use client";

// Lo que se hace en el navegador contra Stellar: crear/entrar con passkey,
// leer saldos y preparar aportes y retiros. Los SDK se cargan al usarlos.
import type { contract } from "@stellar/stellar-sdk";
import { STELLAR } from "./stellar";

type Almacen = InstanceType<typeof import("smart-account-kit").IndexedDBStorage>;
let almacen: Almacen | undefined;

export async function crearKit() {
  const { SmartAccountKit, IndexedDBStorage } = await import("smart-account-kit");
  almacen = new IndexedDBStorage();
  return new SmartAccountKit({
    rpcUrl: STELLAR.rpcUrl,
    networkPassphrase: STELLAR.networkPassphrase,
    accountWasmHash: STELLAR.cuentaWasmHash,
    webauthnVerifierAddress: STELLAR.verificadorWebauthn,
    storage: almacen,
    rpName: "Ahorro Portátil",
  });
}
/**
 * El servidor envía la creación de la cuenta, así que el SDK no sabe que ya se
 * confirmó. Guardamos su hash y ledger, como haría él al enviar, para que verifique
 * el origen de la cuenta contra la red y no contra el indexador público, que a veces
 * responde incompleto.
 */
export async function registrarCreacion(credentialId: string, hash: string) {
  if (!almacen) throw new Error("El kit no está listo.");
  const { rpc } = await import("@stellar/stellar-sdk");
  const servidor = new rpc.Server(STELLAR.rpcUrl);
  const tx = await servidor.getTransaction(hash);
  if (tx.status !== "SUCCESS") throw new Error("No se confirmó la creación de la cuenta.");
  await almacen.update(credentialId, {
    deploymentStatus: "deployed",
    deploymentTransactionHash: hash,
    creationTransactionHash: hash,
    creationLedger: tx.ledger,
  });
}

export type Kit = Awaited<ReturnType<typeof crearKit>>;

type Args = { trabajador: string; monto: bigint };
/** Lo que devuelve `saldos` del contrato. En los tiempos, 0 significa "no aplica". */
export type SaldosContrato = {
  emergencia: bigint;
  futuro: bigint;
  solicitud_monto: bigint;
  solicitud_disponible_desde: bigint; // segundos Unix
  comodin_disponible_desde: bigint; // segundos Unix
};

type Ahorro = {
  retirar_emergencia(a: Args): Promise<contract.AssembledTransaction<unknown>>;
  solicitar_retiro(a: Args): Promise<contract.AssembledTransaction<unknown>>;
  cancelar_retiro(a: { trabajador: string }): Promise<contract.AssembledTransaction<unknown>>;
  completar_retiro(a: Args): Promise<contract.AssembledTransaction<unknown>>;
  retiro_urgente(a: Args): Promise<contract.AssembledTransaction<unknown>>;
  saldos(a: { trabajador: string }): Promise<{ result: SaldosContrato }>;
  deposit_split(a: {
    trabajador: string;
    amount: bigint;
    percentage: number;
    extra: bigint;
  }): Promise<contract.AssembledTransaction<unknown>>;
  aportar(a: Args): Promise<contract.AssembledTransaction<unknown>>;
  saldo(a: { trabajador: string }): Promise<{ result: bigint }>;
};

export async function contratoAhorro() {
  const { contract } = await import("@stellar/stellar-sdk");
  const cliente = await contract.Client.from({
    contractId: STELLAR.contratoAhorro,
    rpcUrl: STELLAR.rpcUrl,
    networkPassphrase: STELLAR.networkPassphrase,
  });
  return cliente as unknown as Ahorro;
}

/**
 * `ahorrado` es la suma de ambos bolsillos con rendimiento; `disponible` es XLM libre
 * en la cuenta. Los tiempos (`*DesdeMs`) vienen en milisegundos, o 0 si no aplican.
 */
/** XLM de una cuenta clásica (G…), como la cuenta demo: su saldo no está en el contrato del token. */
async function saldoDeCuentaClasica(cuenta: string): Promise<bigint> {
  const r = await fetch(`https://horizon-testnet.stellar.org/accounts/${cuenta}`);
  if (!r.ok) return BigInt(0);
  const d = (await r.json()) as { balances: { asset_type: string; balance: string }[] };
  const nativo = d.balances.find((b) => b.asset_type === "native")?.balance ?? "0";
  const [entero, fraccion = ""] = nativo.split(".");
  return BigInt(entero + fraccion.padEnd(7, "0").slice(0, 7));
}

export async function leerSaldos(cuenta: string) {
  const { Asset, rpc } = await import("@stellar/stellar-sdk");
  const servidor = new rpc.Server(STELLAR.rpcUrl);
  const [disponible, { result: s }] = await Promise.all([
    cuenta.startsWith("G")
      ? saldoDeCuentaClasica(cuenta).then((amount) => ({ balanceEntry: { amount } }))
      : servidor.getSACBalance(cuenta, Asset.native(), STELLAR.networkPassphrase),
    contratoAhorro().then((c) => c.saldos({ trabajador: cuenta })),
  ]);
  const emergencia = BigInt(s.emergencia);
  const futuro = BigInt(s.futuro);
  const aMs = (segundos: bigint) => Number(segundos) * 1000;
  return {
    disponible: BigInt(disponible.balanceEntry?.amount ?? 0),
    emergencia,
    futuro,
    ahorrado: emergencia + futuro,
    solicitudMonto: BigInt(s.solicitud_monto),
    solicitudDesdeMs: aMs(BigInt(s.solicitud_disponible_desde)),
    comodinDesdeMs: aMs(BigInt(s.comodin_disponible_desde)),
  };
}
