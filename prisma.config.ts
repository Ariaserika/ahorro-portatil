import { defineConfig } from "prisma/config";

// Prisma CLI no lee .env.local por sí solo.
try {
  process.loadEnvFile(".env.local");
} catch {
  // En Vercel/CI las variables ya vienen del entorno.
}

// Las migraciones necesitan conexión directa: el pooler de Neon (pgbouncer)
// no soporta los bloqueos de sesión que usa `prisma migrate`.
const pooled = process.env.DATABASE_URL ?? "";
const directa = process.env.DIRECT_URL || pooled.replace("-pooler", "");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: directa },
});
