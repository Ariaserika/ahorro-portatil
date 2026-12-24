-- Funcionalidad 5 (niveles y proyección): el usuario le pone tipo y nombre a su meta.
-- SOLO agrega columnas opcionales: no borra ni renombra nada. Quien ya tenía una meta
-- en soles conserva su monto; goal_type y goal_name quedan NULL hasta que la complete.

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "goal_type" TEXT,
ADD COLUMN     "goal_name" TEXT;
