import { createHmac, timingSafeEqual } from "node:crypto";

// Acceso de administración sin cuentas de usuario: una clave compartida (ADMIN_CLAVE).
// La cookie guarda una firma de la clave, nunca la clave.
export const COOKIE_ADMIN = "ahorro_admin";

const firma = (clave: string) =>
  createHmac("sha256", clave).update("ahorro-admin-v1").digest("hex");

function iguales(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export const adminConfigurado = () => Boolean(process.env.ADMIN_CLAVE);

export function claveCorrecta(intento: string) {
  const clave = process.env.ADMIN_CLAVE;
  return Boolean(clave) && iguales(firma(intento), firma(clave!));
}

export const valorCookie = () => firma(process.env.ADMIN_CLAVE!);

export function cookieValida(valor: string | undefined) {
  return adminConfigurado() && valor !== undefined && iguales(valor, valorCookie());
}
