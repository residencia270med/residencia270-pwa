-- AlterTable
ALTER TABLE "ClinicalDocument" ADD COLUMN     "subjectKey" TEXT,
ADD COLUMN     "subjectName" TEXT;

-- CreateIndex
CREATE INDEX "ClinicalDocument_environmentId_type_subjectKey_idx" ON "ClinicalDocument"("environmentId", "type", "subjectKey");
