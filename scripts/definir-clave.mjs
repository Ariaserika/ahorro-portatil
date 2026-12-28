// Define o cambia la contraseña de una cuenta existente (por ejemplo, las creadas con passkey).
//
//   NUEVA_CLAVE='una clave larga' node --env-file=.env.local scripts/definir-clave.mjs correo@ejemplo.com --si
//
// Sin --si solo muestra a quién se la pondría. La clave va por variable de entorno para
// que no quede en el historial del terminal. Al cambiarla se cierran las sesiones abiertas
// de esa cuenta (solo las de esa persona).
import { neon } from "@neondatabase/serverless";
import { randomBytes, scryptSync } from "node:crypto";

const args = process.argv.slice(2);
const correo = args.find((a) => !a.startsWith("--"))?.trim().toLowerCase();
const clave = process.env.NUEVA_CLAVE;

if (!process.env.DATABASE_URL || !correo || !correo.includes("@")) {
  console.error("Uso: NUEVA_CLAVE='...' node --env-file=.env.local scripts/definir-clave.mjs <correo> [--si]");
  process.exit(1);
}
const sql = neon(process.env.DATABASE_URL);
const [u] = await sql`select id, full_name, email from users where email = ${correo}`;
if (!u) {
  console.error(`No hay ninguna cuenta con ${correo}.`);
  process.exit(1);
}
console.log(`${u.full_name} <${u.email}>`);
if (!args.includes("--si")) {
  console.log("Vista previa: repite el comando con --si (y NUEVA_CLAVE) para aplicarlo.");
  process.exit(0);
}
if (!clave || clave.length < 8) {
  console.error("Define NUEVA_CLAVE con al menos 8 caracteres.");
  process.exit(1);
}
const sal = randomBytes(16);
const hash = `s1$${sal.toString("base64")}$${scryptSync(clave.normalize("NFKC"), sal, 64).toString("base64")}`;
await sql`update users set password_hash = ${hash}, updated_at = now() where id = ${u.id}`;
await sql`delete from sessions where user_id = ${u.id}`;
// Quien recibe una clave nueva no debe seguir bloqueado por intentos anteriores.
await sql`delete from login_intentos where email = ${correo}`;
console.log("Contraseña definida y sesiones anteriores cerradas.");
