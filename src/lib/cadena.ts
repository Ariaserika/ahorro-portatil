"use client";

// Lo que se hace en el navegador contra Stellar: crear/entrar con passkey,
// leer saldos y preparar aportes y retiros. Los SDK se cargan al usarlos.
import type { contract } from "@stellar/stellar-sdk";
import { STELLAR } from "./stellar";

export async function crearKit() {
  const { SmartAccountKit, IndexedDBStorage } = await import("smart-account-kit");
  return new SmartAccountKit({
    rpcUrl: STELLAR.rpcUrl,
    networkPassphrase: STELLAR.networkPassphrase,
    accountWasmHash: STELLAR.cuentaWasmHash,
    webauthnVerifierAddress: STELLAR.verificadorWebauthn,
    storage: new IndexedDBStorage(),
    rpName: "Ahorro Portátil",
  });
}
export type Kit = Awaited<ReturnType<typeof crearKit>>;

type Args = { trabajador: string; monto: bigint };
type Ahorro = {
  aportar(a: Args): Promise<contract.AssembledTransaction<unknown>>;
  retirar(a: Args): Promise<contract.AssembledTransaction<unknown>>;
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

/** `ahorrado` incluye el rendimiento; `disponible` es XLM libre en la cuenta. */
export async function leerSaldos(cuenta: string) {
  const { Asset, rpc } = await import("@stellar/stellar-sdk");
  const servidor = new rpc.Server(STELLAR.rpcUrl);
  const [disponible, ahorrado] = await Promise.all([
    servidor.getSACBalance(cuenta, Asset.native(), STELLAR.networkPassphrase),
    contratoAhorro().then((c) => c.saldo({ trabajador: cuenta })),
  ]);
  return {
    disponible: BigInt(disponible.balanceEntry?.amount ?? 0),
    ahorrado: BigInt(ahorrado.result),
  };
}
