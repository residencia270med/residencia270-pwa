-- Número de prontuário sequencial por ambiente (000001, 000002...).
ALTER TABLE "Environment" ADD COLUMN "patientSeq" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Patient" ADD COLUMN "recordNumber" INTEGER;

-- Pacientes já existentes recebem números pela ordem de cadastro.
UPDATE "Patient" p SET "recordNumber" = s.n
FROM (SELECT id, row_number() OVER (PARTITION BY "environmentId" ORDER BY "createdAt", id) AS n FROM "Patient") s
WHERE p.id = s.id;

UPDATE "Environment" e SET "patientSeq" = COALESCE((SELECT MAX("recordNumber") FROM "Patient" p WHERE p."environmentId" = e.id), 0);

CREATE UNIQUE INDEX "Patient_environmentId_recordNumber_key" ON "Patient"("environmentId", "recordNumber");
