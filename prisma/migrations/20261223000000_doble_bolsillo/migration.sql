-- Doble bolsillo: de qué bolsillo salió cada retiro y con qué contrato se hizo el movimiento.
-- SOLO agrega columnas opcionales: no borra ni renombra nada.

-- AlterTable
ALTER TABLE "movimientos" ADD COLUMN     "bolsillo" TEXT,
ADD COLUMN     "contrato" TEXT;

-- Los movimientos que ya existen se hicieron con el contrato anterior. Se marcan
-- para que los totales (que filtran por el contrato vigente) no los mezclen con
-- los del contrato nuevo.
UPDATE "movimientos" SET "contrato" = 'CC2DLAQV2JYH44TC2M6GHVPWK6JHLKTEREW2ND3UEKOO6D67UXB6IWGZ' WHERE "contrato" IS NULL;
