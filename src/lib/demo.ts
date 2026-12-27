import "server-only";
import { Keypair } from "@stellar/stellar-sdk";

// Cuenta demo custodial, pensada para que un jurado pruebe la plataforma sin passkey.
//
// Está AISLADA del resto:
//  - Es UNA sola cuenta clásica de Stellar (G…) con su propia llave, en DEMO_STELLAR_SECRET.
//    No es la llave de comisiones (STELLAR_FEE_SECRET) ni toca cuentas de usuarios reales.
//  - Solo tiene XLM de testnet, sin valor.
//  - Solo la sesión de ese usuario puede pedirle al servidor que firme (ver `operarDemo`),
//    con una lista fija de operaciones y un tope por operación.
// Los usuarios reales siguen firmando con su passkey; nada de esto los afecta.

export function llaveDemo(): Keypair | null {
  const secreto = process.env.DEMO_STELLAR_SECRET;
  if (!secreto) return null;
  try {
    return Keypair.fromSecret(secreto);
  } catch {
    return null;
  }
}

export const direccionDemo = () => llaveDemo()?.publicKey() ?? null;

export const esCuentaDemo = (direccion: string) => direccionDemo() === direccion;

/** Tope por operación en la cuenta demo: S/ 500, en céntimos. */
export const TOPE_DEMO_CENTIMOS = 50_000;
