import { createHash, verify } from "node:crypto";

// Verificación de una aserción WebAuthn (inicio de sesión) con la clave pública
// P-256 de la passkey. Sin dependencias: solo `node:crypto`.

export const b64u = {
  decode: (s: string) => Buffer.from(s, "base64url"),
  encode: (b: Uint8Array) => Buffer.from(b).toString("base64url"),
};

// Prefijo SPKI DER de una clave pública P-256 (id-ecPublicKey + prime256v1).
const SPKI_P256 = Buffer.from("3059301306072a8648ce3d020106082a8648ce3d030107034200", "hex");

export type Asercion = {
  authenticatorData: string; // base64url
  clientDataJSON: string; // base64url
  signature: string; // base64url, DER
};

export function verificarAsercion(a: {
  asercion: Asercion;
  publicKey: Uint8Array; // 65 bytes, 0x04 || x || y
  reto: string; // base64url, el que emitió el servidor
  origen: string; // https://ejemplo.com
  rpId: string; // ejemplo.com
}): boolean {
  try {
    if (a.publicKey.length !== 65 || a.publicKey[0] !== 0x04) return false;
    const clientBytes = b64u.decode(a.asercion.clientDataJSON);
    const cliente = JSON.parse(clientBytes.toString("utf8")) as {
      type?: string;
      challenge?: string;
      origin?: string;
      crossOrigin?: boolean;
    };
    if (cliente.type !== "webauthn.get") return false;
    if (cliente.challenge !== a.reto) return false;
    if (cliente.origin !== a.origen) return false;
    if (cliente.crossOrigin === true) return false;

    const datos = b64u.decode(a.asercion.authenticatorData);
    if (datos.length < 37) return false;
    const rpHash = createHash("sha256").update(a.rpId).digest();
    if (!datos.subarray(0, 32).equals(rpHash)) return false;
    const banderas = datos[32];
    const presente = (banderas & 0x01) !== 0; // el usuario estuvo presente
    const verificado = (banderas & 0x04) !== 0; // y se verificó (huella / Face ID)
    if (!presente || !verificado) return false;

    const firmado = Buffer.concat([datos, createHash("sha256").update(clientBytes).digest()]);
    return verify(
      "sha256",
      firmado,
      { key: Buffer.concat([SPKI_P256, a.publicKey]), format: "der", type: "spki" },
      b64u.decode(a.asercion.signature),
    );
  } catch {
    return false;
  }
}
