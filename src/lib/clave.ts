import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

// Contraseñas: scrypt con sal propia. Se guarda `s1$<sal>$<hash>` (base64); nunca la clave.
// El mismo formato lo usa scripts/definir-clave.mjs.
const LARGO = 64;

const derivar = (clave: string, sal: Buffer) =>
  new Promise<Buffer>((ok, fallo) =>
    scrypt(clave.normalize("NFKC"), sal, LARGO, (e, k) => (e ? fallo(e) : ok(k))),
  );

export async function hashClave(clave: string): Promise<string> {
  const sal = randomBytes(16);
  const hash = await derivar(clave, sal);
  return `s1$${sal.toString("base64")}$${hash.toString("base64")}`;
}

// Hash de relleno: si el correo no existe (o no tiene clave) se calcula igual, para que
// el tiempo de respuesta no delate qué correos están registrados.
const RELLENO = hashClave(randomBytes(12).toString("base64"));

export async function verificarClave(clave: string, guardado: string | null): Promise<boolean> {
  const partes = (guardado ?? (await RELLENO)).split("$");
  if (partes.length !== 3 || partes[0] !== "s1") return false;
  const esperado = Buffer.from(partes[2], "base64");
  const obtenido = await derivar(clave, Buffer.from(partes[1], "base64"));
  const coincide = esperado.length === obtenido.length && timingSafeEqual(esperado, obtenido);
  return coincide && guardado !== null;
}
