-- Límite de intentos fallidos de inicio de sesión (3 por correo en 15 minutos).
-- SOLO agrega una tabla nueva: no toca nada de lo que ya existe.

-- CreateTable
CREATE TABLE "login_intentos" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "login_intentos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "login_intentos_email_created_at_idx" ON "login_intentos"("email", "created_at");
