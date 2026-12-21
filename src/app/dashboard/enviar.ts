"use server";

// Envía a testnet lo que el trabajador ya firmó con su passkey y paga la comisión.
// Solo acepta crear una cuenta inteligente o llamar a aportar/retirar. Cada
// aporte o retiro confirmado se anota en el historial con su hash.
import { auth } from "@clerk/nextjs/server";
import {
  Address,
  BASE_FEE,
  Keypair,
  Operation,
  rpc,
  scValToNative,
  TransactionBuilder,
  xdr,
} from "@stellar/stellar-sdk";
import { refresh } from "next/cache";
import { guardarCuenta, registrar } from "@/lib/db";
import { STELLAR, STROOPS_POR_CENTIMO } from "@/lib/stellar";

const COMISION_MAXIMA = 20_000_000; // 2 XLM, en stroops

export type Resultado = { ok: true; hash: string } | { ok: false; error: string };

type Operacion =
  | { tipo: "crear" }
  | { tipo: "aporte" | "retiro"; trabajador: string; stroops: bigint };

function interpretar(func: xdr.HostFunction): Operacion | null {
  if (func.type === "hostFunctionTypeInvokeContract") {
    const llamada = func.invokeContract;
    const contrato = Address.fromScAddress(llamada.contractAddress).toString();
    const nombre = llamada.functionName.toString();
    if (contrato !== STELLAR.contratoAhorro) return null;
    if (nombre !== "aportar" && nombre !== "retirar") return null;
    const [trabajador, monto] = llamada.args.map((a) => scValToNative(a));
    if (typeof trabajador !== "string" || typeof monto !== "bigint") return null;
    return {
      tipo: nombre === "aportar" ? "aporte" : "retiro",
      trabajador,
      stroops: monto,
    };
  }
  if (func.type === "hostFunctionTypeCreateContractV2") {
    const { executable } = func.createContractV2;
    const permitido =
      executable.type === "contractExecutableWasm" &&
      Buffer.from(executable.wasmHash.toXdr()).toString("hex") ===
        STELLAR.cuentaWasmHash;
    return permitido ? { tipo: "crear" } : null;
  }
  return null;
}

export async function enviar(
  funcXdr: string,
  authXdr: string[],
  cobroCentimos?: number,
): Promise<Resultado> {
  const { userId } = await auth();
  if (!userId) return { ok: false, error: "No has iniciado sesión." };
  const secreto = process.env.STELLAR_FEE_SECRET;
  if (!secreto) {
    return { ok: false, error: "Falta STELLAR_FEE_SECRET en el servidor." };
  }

  try {
    const func = xdr.HostFunction.fromXdr(funcXdr, "base64");
    const firmas = authXdr.map((a) =>
      xdr.SorobanAuthorizationEntry.fromXdr(a, "base64"),
    );
    const operacion = interpretar(func);
    // Una firma "de la cuenta origen" usaría la llave del servidor: se rechaza.
    if (
      !operacion ||
      firmas.length !== 1 ||
      firmas[0].credentials.type === "sorobanCredentialsSourceAccount"
    ) {
      return { ok: false, error: "Operación no permitida." };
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
    const final = await servidor.pollTransaction(envio.hash, { attempts: 30 });
    if (final.status !== "SUCCESS") {
      return { ok: false, error: `La transacción no se confirmó (${final.status}).` };
    }

    if (operacion.tipo !== "crear") {
      const cobro =
        operacion.tipo === "aporte" &&
        Number.isSafeInteger(cobroCentimos) &&
        cobroCentimos! > 0
          ? cobroCentimos
          : undefined;
      await registrar(userId, {
        tipo: operacion.tipo,
        monto: Number(operacion.stroops / STROOPS_POR_CENTIMO),
        cobro,
        hash: envio.hash,
      });
      refresh();
    }
    return { ok: true, hash: envio.hash };
  } catch (error) {
    console.error(error);
    return { ok: false, error: "No se pudo enviar la transacción." };
  }
}

export async function recordarCuenta(contrato: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("No has iniciado sesión.");
  if (!/^C[A-Z2-7]{55}$/.test(contrato)) throw new Error("Cuenta inválida.");
  await guardarCuenta(userId, contrato);
  refresh();
}
