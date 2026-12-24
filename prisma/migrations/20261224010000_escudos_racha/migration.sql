-- Funcionalidad 4 (racha semanal inteligente): tabla nueva, no toca nada existente.

-- CreateTable
CREATE TABLE "escudos" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "origen" TEXT NOT NULL,
    "referencia" TEXT NOT NULL,
    "semana_protegida" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT now(),

    CONSTRAINT "escudos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "escudos_user_id_referencia_key" ON "escudos"("user_id", "referencia");

-- CreateIndex
CREATE UNIQUE INDEX "escudos_user_id_semana_protegida_key" ON "escudos"("user_id", "semana_protegida");

-- CreateIndex
CREATE INDEX "escudos_user_id_idx" ON "escudos"("user_id");

-- AddForeignKey
ALTER TABLE "escudos" ADD CONSTRAINT "escudos_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
