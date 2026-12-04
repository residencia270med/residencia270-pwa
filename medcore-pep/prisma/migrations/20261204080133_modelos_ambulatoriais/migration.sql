-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "DocumentType" ADD VALUE 'RESULTADO_LAB';
ALTER TYPE "DocumentType" ADD VALUE 'RESULTADO_IMAGEM';
ALTER TYPE "DocumentType" ADD VALUE 'ENCAMINHAMENTO';
ALTER TYPE "DocumentType" ADD VALUE 'APAC';
ALTER TYPE "DocumentType" ADD VALUE 'TERMO_CONSENTIMENTO';

-- AlterTable
ALTER TABLE "Patient" ADD COLUMN     "cns" TEXT,
ADD COLUMN     "legalRepCpf" TEXT,
ADD COLUMN     "legalRepName" TEXT,
ADD COLUMN     "legalRepRelation" TEXT,
ADD COLUMN     "motherName" TEXT;
