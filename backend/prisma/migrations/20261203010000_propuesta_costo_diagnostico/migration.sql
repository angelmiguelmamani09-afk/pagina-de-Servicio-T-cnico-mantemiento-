-- Allows technicians to propose costs during diagnosis.
-- Optional columns preserve historical diagnosis records.
ALTER TABLE "Diagnostico" ADD COLUMN "costoManoObra" DECIMAL(10,2);
ALTER TABLE "Diagnostico" ADD COLUMN "costoRepuestos" DECIMAL(10,2);
