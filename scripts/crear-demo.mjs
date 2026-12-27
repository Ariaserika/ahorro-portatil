// Crea la cuenta demo custodial para jurados: una cuenta clásica de Stellar (testnet) con su
// propia llave, fondeada con Friendbot, y un usuario con correo y contraseña ligado a ella.
//
//   node --env-file=.env.local scripts/crear-demo.mjs            (vista previa)
//   node --env-file=.env.local scripts/crear-demo.mjs --si       (crea)
//
// La llave secreta queda en .env.local como DEMO_STELLAR_SECRET (no se imprime). Para que
// funcione en Vercel hay que copiarla a las variables de entorno del proyecto.
// Es idempotente: si ya existe DEMO_STELLAR_SECRET reutiliza la cuenta, y si ya existe el
// usuario solo define la contraseña nueva.
import { neon } from "@neondatabase/serverless";
import { Keypair } from "@stellar/stellar-sdk";
import { randomBytes, scryptSync } from "node:crypto";
import { appendFileSync, readFileSync } from "node:fs";

const CORREO = "demo@qolqe.com";
const NOMBRE = "Jurado Demo";
const aplicar = process.argv.includes("--si");

if (!process.env.DATABASE_URL) {
  console.error("Falta DATABASE_URL. Ejecuta con: node --env-file=.env.local scripts/crear-demo.mjs");
  process.exit(1);
}
const sql = neon(process.env.DATABASE_URL);

let llave;
if (process.env.DEMO_STELLAR_SECRET) {
  llave = Keypair.fromSecret(process.env.DEMO_STELLAR_SECRET);
  console.log(`Cuenta demo existente: ${llave.publicKey()}`);
} else {
  llave = Keypair.random();
  console.log(`Cuenta demo nueva: ${llave.publicKey()}`);
}
const [existe] = await sql`select id from users where email = ${CORREO}`;
console.log(existe ? `El usuario ${CORREO} ya existe: solo se cambia su contraseña.` : `Se creará el usuario ${CORREO}.`);
if (!aplicar) {
  console.log("Vista previa: repite el comando con --si para aplicarlo.");
  process.exit(0);
}

if (!process.env.DEMO_STELLAR_SECRET) {
  const r = await fetch(`https://friendbot.stellar.org?addr=${llave.publicKey()}`);
  if (!r.ok) throw new Error(`Friendbot respondió ${r.status}`);
  const actual = readFileSync(".env.local", "utf8");
  appendFileSync(".env.local", `${actual.endsWith("\n") ? "" : "\n"}DEMO_STELLAR_SECRET=${llave.secret()}\n`);
  console.log("Cuenta fondeada con Friendbot y llave guardada en .env.local.");
}

const clave = randomBytes(9).toString("base64url");
const sal = randomBytes(16);
const hash = `s1$${sal.toString("base64")}$${scryptSync(clave.normalize("NFKC"), sal, 64).toString("base64")}`;
if (existe) {
  await sql`update users set password_hash = ${hash}, updated_at = now() where id = ${existe.id}`;
} else {
  await sql`
    insert into users (id, full_name, email, role, stellar_address, password_hash, account_status, updated_at)
    values (gen_random_uuid(), ${NOMBRE}, ${CORREO}, 'USER', ${llave.publicKey()}, ${hash}, 'ACTIVE', now())`;
}
console.log(`Listo. Correo: ${CORREO}  Contraseña: ${clave}`);
