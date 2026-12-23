// Concede o revoca el rol ADMIN. Es la ÚNICA vía para crear administradores:
// ningún formulario ni ruta de la web puede hacerlo.
//
// Protección: hace falta DATABASE_URL (credencial del servidor) y confirmar con --si.
// Cada cambio queda en la auditoría (audit_logs, acción ADMIN_GRANTED).
//
//   1. La persona se registra en /register (queda como USER).
//   2. node --env-file=.env.local scripts/crear-admin.mjs correo@ejemplo.com          (vista previa)
//   3. node --env-file=.env.local scripts/crear-admin.mjs correo@ejemplo.com --si     (aplica)
//      Para quitar el rol:  ... correo@ejemplo.com --revocar --si
import { neon } from "@neondatabase/serverless";
import { hostname, userInfo } from "node:os";

const args = process.argv.slice(2);
const correo = args.find((a) => !a.startsWith("--"))?.trim().toLowerCase();
const confirmar = args.includes("--si");
const revocar = args.includes("--revocar");

if (!process.env.DATABASE_URL) {
  console.error("Falta DATABASE_URL. Ejecuta con: node --env-file=.env.local scripts/crear-admin.mjs <correo>");
  process.exit(1);
}
if (!correo || !correo.includes("@")) {
  console.error("Uso: node --env-file=.env.local scripts/crear-admin.mjs <correo> [--revocar] [--si]");
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);
const [u] = await sql`select id, full_name, email, role, account_status from users where email = ${correo}`;
if (!u) {
  console.error(`No hay ninguna cuenta con ${correo}. Primero debe registrarse en /register.`);
  process.exit(1);
}
const nuevoRol = revocar ? "USER" : "ADMIN";
console.log(`${u.full_name} <${u.email}>  rol actual: ${u.role}  estado: ${u.account_status}`);
if (u.role === nuevoRol) {
  console.log(`Ya tiene el rol ${nuevoRol}. No hay nada que hacer.`);
  process.exit(0);
}
if (!revocar && u.account_status !== "ACTIVE") {
  console.error("La cuenta está suspendida: reactívala antes de darle el rol de administrador.");
  process.exit(1);
}
if (!confirmar) {
  console.log(`Vista previa: pasaría a ${nuevoRol}. Repite el comando con --si para aplicarlo.`);
  process.exit(0);
}
if (revocar) {
  const [{ n }] = await sql`select count(*)::int as n from users where role = 'ADMIN'`;
  if (n <= 1) {
    console.error("Es el único administrador: no se puede revocar.");
    process.exit(1);
  }
}

await sql.transaction([
  sql`update users set role = ${nuevoRol}::"Role", updated_at = now() where id = ${u.id}::uuid`,
  // Las sesiones abiertas se cierran para que el cambio rija desde el siguiente acceso.
  sql`delete from sessions where user_id = ${u.id}::uuid`,
  sql`insert into audit_logs (id, actor_id, action, target_user_id, result, details)
      values (gen_random_uuid(), null, 'ADMIN_GRANTED', ${u.id}::uuid, 'SUCCESS',
              ${JSON.stringify({ via: "script", rol: nuevoRol, desde: `${userInfo().username}@${hostname()}` })}::jsonb)`,
]);
console.log(`Listo: ${u.email} ahora es ${nuevoRol}. Sus sesiones abiertas se cerraron; debe iniciar sesión de nuevo.`);
