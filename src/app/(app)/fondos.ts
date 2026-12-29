"use server";

// XLM de prueba automáticos: si la cuenta de quien tiene la sesión se queda corta, el servidor le
// transfiere unos XLM desde la cuenta de comisiones. Así nadie tiene que "pedir" nada.
// La cuenta destino sale de la sesión (nunca del navegador) y el servidor vuelve a mirar el saldo,
// así que llamar a esto varias veces no regala más de lo previsto.
import {
  Address,
  Asset,
  BASE_FEE,
  Contract,
  Keypair,
  nativeToScVal,
  rpc,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import { obtenerSesion } from "@/lib/sesion";
import { STELLAR } from "@/lib/stellar";

const XLM = BigInt(10_000_000); // stroops
/** Si la cuenta tiene menos que esto, se repone. */
const UMBRAL = BigInt(5) * XLM;
/** Cuánto se transfiere en cada reposición (como mínimo). */
const MONTO = BigInt(50) * XLM;
/** Tope de lo que se repone para un solo aporte: S/ 2 000 (1 XLM de prueba = S/ 1). */
const TOPE_CENTIMOS = 200_000;
const STROOPS_POR_CENTIMO = BigInt(100_000);

export type RespuestaFondos = { ok: true; repuso: boolean } | { ok: false; error: string };

/**
 * Deja la cuenta con XLM de prueba suficientes. Sin `centimos` solo mantiene un colchón;
 * con `centimos` (lo que se va a aportar) se asegura de cubrir ese monto.
 */
export async function reponerFondos(centimos?: number): Promise<RespuestaFondos> {
  if (centimos !== undefined && (!Number.isInteger(centimos) || centimos < 0 || centimos > TOPE_CENTIMOS)) {
    return { ok: false, error: `En esta versión de prueba cada aporte llega hasta S/ ${TOPE_CENTIMOS / 100}.` };
  }
  const usuario = await obtenerSesion();
  if (!usuario || usuario.role !== "USER") return { ok: false, error: "Inicia sesión para continuar." };
  const destino = usuario.stellarAddress;
  // La cuenta demo y las cuentas clásicas (G…) no se reponen por aquí.
  if (!destino.startsWith("C")) return { ok: true, repuso: false };

  const secreto = process.env.STELLAR_FEE_SECRET;
  if (!secreto) return { ok: false, error: "Falta STELLAR_FEE_SECRET en el servidor." };

  try {
    const servidor = new rpc.Server(STELLAR.rpcUrl);
    const actual = await servidor.getSACBalance(destino, Asset.native(), STELLAR.networkPassphrase);
    const saldo = BigInt(actual.balanceEntry?.amount ?? 0);
    // Lo que debe tener: el colchón, o el aporte más 1 XLM de margen, lo que sea mayor.
    const meta = BigInt(centimos ?? 0) * STROOPS_POR_CENTIMO + XLM;
    const objetivo = meta > UMBRAL ? meta : UMBRAL;
    if (saldo >= objetivo) return { ok: true, repuso: false };
    const faltante = objetivo - saldo;
    const monto = faltante > MONTO ? faltante : MONTO;

    const llave = Keypair.fromSecret(secreto);
    const token = new Contract(STELLAR.tokenXlm);
    const tx = new TransactionBuilder(await servidor.getAccount(llave.publicKey()), {
      fee: BASE_FEE,
      networkPassphrase: STELLAR.networkPassphrase,
    })
      .addOperation(
        token.call(
          "transfer",
          new Address(llave.publicKey()).toScVal(),
          new Address(destino).toScVal(),
          nativeToScVal(monto, { type: "i128" }),
        ),
      )
      .setTimeout(60)
      .build();
    const lista = await servidor.prepareTransaction(tx);
    lista.sign(llave);
    const envio = await servidor.sendTransaction(lista);
    if (envio.status !== "PENDING") return { ok: false, error: "La red rechazó la reposición." };
    const final = await servidor.pollTransaction(envio.hash, { attempts: 30 });
    if (final.status !== "SUCCESS") return { ok: false, error: "La reposición no se confirmó." };
    return { ok: true, repuso: true };
  } catch (error) {
    console.error("No se pudo reponer fondos:", error);
    return { ok: false, error: "No pudimos darte XLM de prueba ahora. Reintentamos en un momento." };
  }
}
