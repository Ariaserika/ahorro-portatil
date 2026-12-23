import { Address, scValToNative, xdr } from "@stellar/stellar-sdk";
import { STELLAR } from "./stellar";

// Qué operaciones de Soroban acepta el servidor. Se comparte entre `enviar`
// (que paga la comisión) y el registro (que comprueba la creación de la cuenta).
export type Operacion =
  | { tipo: "crear" }
  | { tipo: "aporte" | "retiro"; trabajador: string; stroops: bigint };

export function interpretar(func: xdr.HostFunction): Operacion | null {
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
      Buffer.from(executable.wasmHash.toXdr()).toString("hex") === STELLAR.cuentaWasmHash;
    return permitido ? { tipo: "crear" } : null;
  }
  return null;
}
