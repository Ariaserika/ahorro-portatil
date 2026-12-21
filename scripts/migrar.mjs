// Aplica db/schema.sql a la base de DATABASE_URL. Se puede correr varias veces.
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);
const esquema = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8");
for (const sentencia of esquema.split(";").filter((s) => s.trim())) {
  await sql.query(sentencia);
}
console.log("Esquema aplicado.");
