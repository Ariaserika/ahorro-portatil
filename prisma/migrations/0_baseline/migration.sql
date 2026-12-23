-- Estado de la base ANTES de Prisma (db/schema.sql + tabla `cuentas` de la época de Clerk).
-- En la base existente NO se ejecuta: se marca como aplicada con
--   npx prisma migrate resolve --applied 0_baseline
-- En una base nueva sí se ejecuta, y deja el mismo punto de partida.

CREATE TABLE IF NOT EXISTS "movimientos" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "cuenta" TEXT,
  "tipo" TEXT NOT NULL CHECK ("tipo" IN ('aporte', 'retiro')),
  "monto" BIGINT NOT NULL CHECK ("monto" > 0),
  "cobro" BIGINT CHECK ("cobro" > 0),
  "hash" TEXT,
  "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  "usuario_id" TEXT,
  CONSTRAINT "movimientos_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "movimientos_hash" ON "movimientos" ("hash");
CREATE INDEX IF NOT EXISTS "movimientos_cuenta" ON "movimientos" ("cuenta", "creado_en" DESC);
CREATE INDEX IF NOT EXISTS "movimientos_usuario" ON "movimientos" ("usuario_id", "creado_en" DESC);

CREATE TABLE IF NOT EXISTS "cuentas" (
  "usuario_id" TEXT NOT NULL,
  "contrato" TEXT NOT NULL,
  "creada_en" TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  CONSTRAINT "cuentas_pkey" PRIMARY KEY ("usuario_id")
);
