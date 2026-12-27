-- Inicio de sesión con correo y contraseña. SOLO agrega una columna opcional:
-- las cuentas existentes siguen igual y reciben su clave con scripts/definir-clave.mjs.

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "password_hash" TEXT;
