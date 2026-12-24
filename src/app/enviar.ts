"use server";

// Envía a testnet lo que el trabajador ya firmó con su passkey y paga la comisión.
//  - Crear una cuenta inteligente: permitido sin sesión (es el paso previo al registro).
//  - Aportar, retirar, solicitar o cancelar un retiro: exige una sesión activa y que la cuenta del
//    movimiento sea LA SUYA. Además de la firma de la cuenta, que el contrato verifica.
// Cada aporte o retiro se anota como PENDING al enviarlo y pasa a CONFIRMED o FAILED
// según lo que diga la red: nunca se muestra como exitoso lo que no se confirmó.
import {
  BASE_FEE,
  Keypair,
  Operation,
  rpc,
  TransactionBuilder,
  xdr,
} from "@stellar/stellar-sdk";
import { interpretar } from "@/lib/operaciones";
import { prisma } from "@/lib/prisma";
import { obtenerSesion } from "@/lib/sesion";
import { STELLAR, STROOPS_POR_CENTIMO } from "@/lib/stellar";

const COMISION_MAXIMA = 20_000_000; // 2 XLM, en stroops

export type Resultado = { ok: true; hash: string } | { ok: false; error: string };

export async function enviar(
  funcXdr: string,
  authXdr: string[],
): Promise<Resultado> {
  const secreto = process.env.STELLAR_FEE_SECRET;
  if (!secreto) {
    return { ok: false, error: "Falta STELLAR_FEE_SECRET en el servidor." };
  }

  try {
    const func = xdr.HostFunction.fromXdr(funcXdr, "base64");
    const firmas = authXdr.map((a) => xdr.SorobanAuthorizationEntry.fromXdr(a, "base64"));
    const operacion = interpretar(func);
    // Una firma "de la cuenta origen" usaría la llave del servidor: se rechaza.
    if (
      !operacion ||
      firmas.length !== 1 ||
      firmas[0].credentials.type === "sorobanCredentialsSourceAccount"
    ) {
      return { ok: false, error: "Operación no permitida." };
    }

    let usuarioId: string | null = null;
    if (operacion.tipo !== "crear") {
      const usuario = await obtenerSesion();
      if (!usuario || usuario.role !== "USER") {
        return { ok: false, error: "Inicia sesión para continuar." };
      }
      if (operacion.trabajador !== usuario.stellarAddress) {
        return { ok: false, error: "Operación no permitida." };
      }
      usuarioId = usuario.id;
    }

    const llave = Keypair.fromSecret(secreto);
    const servidor = new rpc.Server(STELLAR.rpcUrl);
    const transaccion = new TransactionBuilder(
      await servidor.getAccount(llave.publicKey()),
      { fee: BASE_FEE, networkPassphrase: STELLAR.networkPassphrase },
    )
      .addOperation(Operation.invokeHostFunction({ func, auth: firmas }))
      .setTimeout(60)
      .build();
    const lista = await servidor.prepareTransaction(transaccion);
    if (Number(lista.fee) > COMISION_MAXIMA) {
      return { ok: false, error: "La comisión es demasiado alta." };
    }
    lista.sign(llave);

    const envio = await servidor.sendTransaction(lista);
    if (envio.status !== "PENDING") {
      return { ok: false, error: "La red rechazó la transacción." };
    }

    // Solicitar y cancelar un retiro se envían, pero no mueven dinero: no se anotan.
    const movimiento = operacion.tipo === "aporte" || operacion.tipo === "retiro";
    if (movimiento) {
      // El cobro sale de los argumentos firmados, no de lo que diga el navegador.
      const cobro =
        operacion.tipo === "aporte" && operacion.cobroStroops
          ? operacion.cobroStroops / STROOPS_POR_CENTIMO
          : null;
      await prisma.transaction
        .create({
          data: {
            type: operacion.tipo,
            amount: operacion.stroops / STROOPS_POR_CENTIMO,
            income: cobro,
            stellarTxHash: envio.hash,
            stellarAddress: operacion.trabajador,
            bolsillo: operacion.tipo === "retiro" ? operacion.bolsillo : null,
            contrato: STELLAR.contratoAhorro,
            userId: usuarioId,
            status: "PENDING",
            network: "testnet",
          },
        })
        .catch((e) => console.error("No se pudo anotar el movimiento:", e));
    }

    const final = await servidor.pollTransaction(envio.hash, { attempts: 30 });
    if (movimiento) {
      await prisma.transaction
        .updateMany({
          where: { stellarTxHash: envio.hash },
          data: {
            status: final.status === "SUCCESS" ? "CONFIRMED" : "FAILED",
            ledger: "ledger" in final ? final.ledger : null,
          },
        })
        .catch((e) => console.error("No se pudo actualizar el movimiento:", e));
    }
    if (final.status !== "SUCCESS") {
      return { ok: false, error: `La transacción no se confirmó (${final.status}).` };
    }
    return { ok: true, hash: envio.hash };
  } catch (error) {
    console.error(error);
    return { ok: false, error: "No se pudo enviar la transacción." };
  }
}
