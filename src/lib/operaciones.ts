import { Address, scValToNative, xdr } from "@stellar/stellar-sdk";
import { STELLAR } from "./stellar";

// Qué operaciones de Soroban acepta el servidor. Se comparte entre `enviar`
// (que paga la comisión) y el registro (que comprueba la creación de la cuenta).
export type Operacion =
  | { tipo: "crear" }
  | { tipo: "control"; trabajador: string }
  | {
      tipo: "retiro";
      trabajador: string;
      stroops: bigint;
      bolsillo: "emergencia" | "futuro";
    }
  | {
      tipo: "aporte";
      trabajador: string;
      stroops: bigint;
      /** Cobro que originó el aporte, en stroops (solo con `deposit_split`). */
      cobroStroops?: bigint;
    };

// Funciones del contrato que mueven dinero con la forma (trabajador, monto).
// `retirar` ya no existe: permitiría saltarse la espera de 24 horas.
const TIPO_POR_FUNCION: Record<
  string,
  { tipo: "aporte" } | { tipo: "retiro"; bolsillo: "emergencia" | "futuro" } | undefined
> = {
  aportar: { tipo: "aporte" },
  retirar_emergencia: { tipo: "retiro", bolsillo: "emergencia" },
  completar_retiro: { tipo: "retiro", bolsillo: "futuro" },
  retiro_urgente: { tipo: "retiro", bolsillo: "futuro" },
};

export function interpretar(func: xdr.HostFunction): Operacion | null {
  if (func.type === "hostFunctionTypeInvokeContract") {
    const llamada = func.invokeContract;
    const contrato = Address.fromScAddress(llamada.contractAddress).toString();
    const nombre = llamada.functionName.toString();
    if (contrato !== STELLAR.contratoAhorro) return null;
    const args = llamada.args.map((a) => scValToNative(a));
    if (nombre === "deposit_split") {
      const [trabajador, cobro, porcentaje, extra] = args;
      if (
        args.length !== 4 ||
        typeof trabajador !== "string" ||
        typeof cobro !== "bigint" ||
        typeof porcentaje !== "number" ||
        typeof extra !== "bigint" ||
        cobro <= BigInt(0) ||
        extra < BigInt(0) ||
        !Number.isInteger(porcentaje) ||
        porcentaje < 1 ||
        porcentaje > 100
      ) {
        return null;
      }
      // Misma fórmula del contrato: cobro * porcentaje / 100 + extra.
      return {
        tipo: "aporte",
        trabajador,
        stroops: (cobro * BigInt(porcentaje)) / BigInt(100) + extra,
        cobroStroops: cobro,
      };
    }
    if (nombre === "solicitar_retiro" || nombre === "cancelar_retiro") {
      // Se envían, pero no mueven dinero: no se anotan como movimientos.
      const esperados = nombre === "solicitar_retiro" ? 2 : 1;
      const [trabajador, monto] = args;
      if (
        args.length !== esperados ||
        typeof trabajador !== "string" ||
        (esperados === 2 && (typeof monto !== "bigint" || monto <= BigInt(0)))
      ) {
        return null;
      }
      return { tipo: "control", trabajador };
    }
    const funcion = TIPO_POR_FUNCION[nombre];
    if (!funcion) return null;
    const [trabajador, monto] = args;
    if (
      args.length !== 2 ||
      typeof trabajador !== "string" ||
      typeof monto !== "bigint" ||
      monto <= BigInt(0)
    ) {
      return null;
    }
    return { ...funcion, trabajador, stroops: monto };
  }
  if (func.type === "hostFunctionTypeCreateContractV2") {
    const { executable } = func.createContractV2;
    const permitido =
      executable.type === "contractExecutableWasm" &&
      Buffer.from(executable.wasmHash.toXdr()).toString("hex") === STELLAR.cuentaWasmHash;
    return permitido ? { tipo: "crear" } : null;
  }
  return null;
}
