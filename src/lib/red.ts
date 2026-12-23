import "server-only";
import { Keypair, rpc, scValToNative, TransactionBuilder } from "@stellar/stellar-sdk";
import { interpretar } from "./operaciones";
import { STELLAR } from "./stellar";

const servidor = () => new rpc.Server(STELLAR.rpcUrl);

/**
 * Comprueba en la red que `hash` creó la cuenta inteligente `direccion` con esa
 * clave pública como firmante. Así nadie puede registrar la cuenta de otra persona
 * ni una dirección que no corresponda a su passkey.
 */
export async function verificarCreacion(a: {
  hash: string;
  direccion: string;
  publicKey: Uint8Array;
}): Promise<boolean> {
  try {
    const tx = await servidor().getTransaction(a.hash);
    if (tx.status !== rpc.Api.GetTransactionStatus.SUCCESS || tx.feeBump) return false;

    const envelope = tx.envelopeXdr;
    const parsed = TransactionBuilder.fromXDR(envelope, STELLAR.networkPassphrase);
    if ("innerTransaction" in parsed) return false;

    // La creó nuestro servidor (la única vía que ofrece la app), no un tercero.
    const secreto = process.env.STELLAR_FEE_SECRET;
    if (!secreto) return false;
    if (parsed.source !== Keypair.fromSecret(secreto).publicKey()) return false;

    if (parsed.operations.length !== 1) return false;
    const op = parsed.operations[0];
    if (op.type !== "invokeHostFunction") return false;
    if (interpretar(op.func)?.tipo !== "crear") return false;

    // La clave pública va en los argumentos del constructor de la cuenta.
    if (!Buffer.from(envelope.toXDR()).includes(Buffer.from(a.publicKey))) return false;

    return tx.returnValue !== undefined && scValToNative(tx.returnValue) === a.direccion;
  } catch (error) {
    console.error("No se pudo verificar la creación de la cuenta:", error);
    return false;
  }
}

export type EstadoEnRed =
  | { estado: "CONFIRMED"; ledger: number }
  | { estado: "FAILED"; ledger: number }
  | { estado: "NOT_FOUND" };

/** Consulta pública a la red: qué pasó con una transacción. */
export async function estadoEnRed(hash: string): Promise<EstadoEnRed> {
  const tx = await servidor().getTransaction(hash);
  if (tx.status === rpc.Api.GetTransactionStatus.SUCCESS) {
    return { estado: "CONFIRMED", ledger: tx.ledger };
  }
  if (tx.status === rpc.Api.GetTransactionStatus.FAILED) {
    return { estado: "FAILED", ledger: tx.ledger };
  }
  return { estado: "NOT_FOUND" };
}
