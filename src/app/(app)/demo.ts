"use server";

// Operaciones de la cuenta demo custodial: el servidor firma por ella con su propia llave.
// Solo funciona para la sesión de ESA cuenta (no hay forma de usarlo con la de otro usuario),
// no acepta XDR del navegador —arma él mismo la transacción— y limita cada operación.
import { contract } from "@stellar/stellar-sdk";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { llaveDemo, TOPE_DEMO_CENTIMOS } from "@/lib/demo";
import { obtenerSesion } from "@/lib/sesion";
import { STELLAR, STROOPS_POR_CENTIMO } from "@/lib/stellar";

type Resultado = { ok: true; hash: string } | { ok: false; error: string };

const centimos = z.number().int().min(1).max(TOPE_DEMO_CENTIMOS);
const entradaSchema = z.discriminatedUnion("operacion", [
  z.object({
    operacion: z.enum(["aportar", "retirar_emergencia", "solicitar_retiro", "completar_retiro", "retiro_urgente"]),
    centimos,
  }),
  z.object({
    operacion: z.literal("deposit_split"),
    cobro: z.number().int().min(1).max(TOPE_DEMO_CENTIMOS * 100),
    porcentaje: z.number().int().min(1).max(100),
    extra: z.number().int().min(0).max(TOPE_DEMO_CENTIMOS),
  }),
  z.object({ operacion: z.literal("cancelar_retiro") }),
]);

const aStroops = (c: number) => BigInt(c) * STROOPS_POR_CENTIMO;

// Errores del contrato (`Error` en lib.rs) en palabras del usuario.
const ERRORES: Record<string, string> = {
  "1": "El monto no es válido.",
  "2": "No tienes saldo suficiente en ese bolsillo.",
  "3": "El depósito es demasiado pequeño.",
  "4": "El porcentaje no es válido.",
  "5": "Ya tienes una solicitud de retiro en curso.",
  "6": "No tienes una solicitud de retiro.",
  "7": "Todavía no pasaron las 24 horas de espera.",
  "8": "El monto no coincide con el de tu solicitud.",
  "9": "El comodín no está disponible: se recupera cada 180 días.",
};

function mensajeDeError(e: unknown): string {
  const texto = e instanceof Error ? e.message : String(e);
  const codigo = /Error\(Contract, #(\d+)\)/.exec(texto)?.[1];
  if (codigo && ERRORES[codigo]) return ERRORES[codigo];
  if (/insufficient|underfunded|balance/i.test(texto)) return "La cuenta demo no tiene XLM de prueba suficientes.";
  console.error("Operación demo:", texto);
  return "No se pudo completar la operación.";
}

export async function operarDemo(entrada: unknown): Promise<Resultado> {
  const datos = entradaSchema.safeParse(entrada);
  if (!datos.success) return { ok: false, error: "Operación no válida." };
  const d = datos.data;

  const llave = llaveDemo();
  const usuario = await obtenerSesion();
  if (!llave || !usuario || usuario.role !== "USER" || usuario.stellarAddress !== llave.publicKey()) {
    return { ok: false, error: "Esta operación es solo para la cuenta demo." };
  }

  // Lo que se depositará, con la misma fórmula del contrato (cobro × % / 100 + extra).
  let deposito = 0;
  if (d.operacion === "deposit_split") {
    deposito = Math.floor((d.cobro * d.porcentaje) / 100) + d.extra;
    if (deposito < 1 || deposito > TOPE_DEMO_CENTIMOS) {
      return { ok: false, error: `En la cuenta demo cada aporte llega hasta S/ ${TOPE_DEMO_CENTIMOS / 100}.` };
    }
  }

  try {
    const { signTransaction } = contract.basicNodeSigner(llave, STELLAR.networkPassphrase);
    const cliente = (await contract.Client.from({
      contractId: STELLAR.contratoAhorro,
      rpcUrl: STELLAR.rpcUrl,
      networkPassphrase: STELLAR.networkPassphrase,
      publicKey: llave.publicKey(),
      signTransaction,
    })) as unknown as Record<string, (a: object) => Promise<contract.AssembledTransaction<unknown>>>;

    const trabajador = llave.publicKey();
    const tx =
      d.operacion === "deposit_split"
        ? await cliente.deposit_split({
            trabajador,
            amount: aStroops(d.cobro),
            percentage: d.porcentaje,
            extra: aStroops(d.extra),
          })
        : d.operacion === "cancelar_retiro"
          ? await cliente.cancelar_retiro({ trabajador })
          : await cliente[d.operacion]({ trabajador, monto: aStroops(d.centimos) });

    const enviada = (await tx.signAndSend()) as unknown as {
      sendTransactionResponse?: { hash?: string };
      getTransactionResponse?: { ledger?: number };
    };
    const hash = enviada.sendTransactionResponse?.hash;
    if (!hash) return { ok: false, error: "No se pudo confirmar la operación." };

    // Solo lo que mueve dinero se anota como movimiento (como en `enviar.ts`).
    const movimiento =
      d.operacion === "deposit_split"
        ? { type: "aporte", monto: deposito, cobro: d.cobro, bolsillo: null }
        : d.operacion === "aportar"
          ? { type: "aporte", monto: d.centimos, cobro: null, bolsillo: null }
          : d.operacion === "retirar_emergencia"
            ? { type: "retiro", monto: d.centimos, cobro: null, bolsillo: "emergencia" }
            : d.operacion === "completar_retiro" || d.operacion === "retiro_urgente"
              ? { type: "retiro", monto: d.centimos, cobro: null, bolsillo: "futuro" }
              : null;
    if (movimiento) {
      await prisma.transaction
        .create({
          data: {
            type: movimiento.type,
            amount: BigInt(movimiento.monto),
            income: movimiento.cobro === null ? null : BigInt(movimiento.cobro),
            stellarTxHash: hash,
            stellarAddress: trabajador,
            bolsillo: movimiento.bolsillo,
            contrato: STELLAR.contratoAhorro,
            userId: usuario.id,
            status: "CONFIRMED",
            ledger: enviada.getTransactionResponse?.ledger ?? null,
            network: "testnet",
          },
        })
        .catch((e) => console.error("No se pudo anotar el movimiento demo:", e));
    }
    return { ok: true, hash };
  } catch (e) {
    return { ok: false, error: mensajeDeError(e) };
  }
}
