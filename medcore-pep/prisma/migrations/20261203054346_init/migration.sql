-- CreateEnum
CREATE TYPE "ProfessionalType" AS ENUM ('MEDICO', 'ESTUDANTE', 'ENFERMEIRO', 'SECRETARIA', 'OUTRO');

-- CreateEnum
CREATE TYPE "EnvironmentType" AS ENUM ('USF', 'CONSULTORIO', 'OUTRO', 'AVULSO', 'TESTE');

-- CreateEnum
CREATE TYPE "EnvironmentStatus" AS ENUM ('ATIVO', 'ARQUIVADO', 'EXCLUIDO');

-- CreateEnum
CREATE TYPE "MemberRole" AS ENUM ('ADMIN', 'PROFISSIONAL', 'ESTUDANTE', 'SECRETARIA', 'LEITURA');

-- CreateEnum
CREATE TYPE "DocumentType" AS ENUM ('EVOLUCAO', 'SOLICITACAO_LAB', 'SOLICITACAO_IMAGEM', 'RECEITUARIO', 'RECEITUARIO_ESPECIAL', 'ATESTADO', 'DECLARACAO_COMPARECIMENTO', 'DOCUMENTO_RAPIDO', 'ATENDIMENTO_AVULSO', 'RETIFICACAO');

-- CreateEnum
CREATE TYPE "DocumentStatus" AS ENUM ('RASCUNHO', 'FECHADO', 'CANCELADO', 'DESCARTADO');

-- CreateEnum
CREATE TYPE "ExamCategory" AS ENUM ('LABORATORIAL', 'IMAGEM');

-- CreateEnum
CREATE TYPE "DiagnosisCertainty" AS ENUM ('HIPOTESE', 'CONFIRMADO', 'DESCARTADO');

-- CreateEnum
CREATE TYPE "AppointmentStatus" AS ENUM ('AGENDADO', 'COMPARECEU', 'FALTOU', 'CANCELOU');

-- CreateEnum
CREATE TYPE "AppointmentType" AS ENUM ('CONSULTA', 'RETORNO');

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "username" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT,
    "passwordHash" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isSystemAdmin" BOOLEAN NOT NULL DEFAULT false,
    "professionalType" "ProfessionalType" NOT NULL DEFAULT 'MEDICO',
    "councilType" TEXT,
    "councilNumber" TEXT,
    "councilUf" CHAR(2),
    "canSign" BOOLEAN NOT NULL DEFAULT false,
    "failedLogins" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "mustChangePassword" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "ip" TEXT,
    "userAgent" TEXT,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Environment" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "type" "EnvironmentType" NOT NULL,
    "status" "EnvironmentStatus" NOT NULL DEFAULT 'ATIVO',
    "institution" TEXT,
    "municipality" TEXT,
    "uf" CHAR(2),
    "address" TEXT,
    "phone" TEXT,
    "specialty" TEXT,
    "headerTitle" TEXT,
    "headerSubtitle" TEXT,
    "accentColor" TEXT NOT NULL DEFAULT '#1d4ed8',
    "agendaEnabled" BOOLEAN NOT NULL DEFAULT false,
    "controlledRxEnabled" BOOLEAN NOT NULL DEFAULT false,
    "isTest" BOOLEAN NOT NULL DEFAULT false,
    "ownerUserId" UUID,
    "createdById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "archivedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Environment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Membership" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "environmentId" UUID NOT NULL,
    "role" "MemberRole" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Membership_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Patient" (
    "id" UUID NOT NULL,
    "environmentId" UUID NOT NULL,
    "fullName" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "socialName" TEXT,
    "birthDate" DATE NOT NULL,
    "sex" TEXT,
    "cpf" TEXT,
    "municipality" TEXT,
    "uf" CHAR(2),
    "address" TEXT,
    "phone" TEXT,
    "notes" TEXT,
    "createdById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Patient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClinicalDocument" (
    "id" UUID NOT NULL,
    "number" SERIAL NOT NULL,
    "environmentId" UUID NOT NULL,
    "patientId" UUID,
    "avulsoId" UUID,
    "type" "DocumentType" NOT NULL,
    "template" TEXT NOT NULL,
    "status" "DocumentStatus" NOT NULL DEFAULT 'RASCUNHO',
    "title" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "clinicalDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "authorId" UUID NOT NULL,
    "authorName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "finalizedAt" TIMESTAMP(3),
    "finalizedById" UUID,
    "finalizedByName" TEXT,
    "finalizedByCouncil" TEXT,
    "canceledAt" TIMESTAMP(3),
    "canceledById" UUID,
    "canceledByName" TEXT,
    "cancelReason" TEXT,
    "discardedAt" TIMESTAMP(3),
    "parentId" UUID,
    "relation" TEXT,
    "contentSha256" TEXT,

    CONSTRAINT "ClinicalDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExamCatalogItem" (
    "id" UUID NOT NULL,
    "category" "ExamCategory" NOT NULL,
    "name" TEXT NOT NULL,
    "normalized" TEXT NOT NULL,
    "modality" TEXT,
    "code" TEXT,
    "source" TEXT NOT NULL DEFAULT 'Lista inicial MEDCORE — validar com tabela oficial',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExamCatalogItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CidCode" (
    "id" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "normalized" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'Importação',

    CONSTRAINT "CidCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExamResultEntry" (
    "id" UUID NOT NULL,
    "environmentId" UUID NOT NULL,
    "patientId" UUID,
    "avulsoId" UUID,
    "category" "ExamCategory" NOT NULL,
    "examDate" DATE NOT NULL,
    "text" TEXT NOT NULL,
    "authorId" UUID NOT NULL,
    "authorName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ExamResultEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExamResultRevision" (
    "id" UUID NOT NULL,
    "entryId" UUID NOT NULL,
    "examDate" DATE NOT NULL,
    "text" TEXT NOT NULL,
    "editedById" UUID NOT NULL,
    "editedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExamResultRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Attachment" (
    "id" UUID NOT NULL,
    "environmentId" UUID NOT NULL,
    "patientId" UUID,
    "ownerType" TEXT NOT NULL,
    "ownerId" UUID NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "uploadedById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Attachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VitalSigns" (
    "id" UUID NOT NULL,
    "environmentId" UUID NOT NULL,
    "patientId" UUID,
    "avulsoId" UUID,
    "measuredAt" TIMESTAMP(3) NOT NULL,
    "pas" INTEGER,
    "pad" INTEGER,
    "fc" INTEGER,
    "fr" INTEGER,
    "temperature" DECIMAL(4,1),
    "spo2" INTEGER,
    "weightKg" DECIMAL(6,2),
    "heightCm" DECIMAL(5,1),
    "bmi" DECIMAL(5,2),
    "capillaryGlucose" INTEGER,
    "notes" TEXT,
    "authorId" UUID NOT NULL,
    "authorName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "VitalSigns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Diagnosis" (
    "id" UUID NOT NULL,
    "environmentId" UUID NOT NULL,
    "patientId" UUID NOT NULL,
    "cidVersion" INTEGER,
    "code" TEXT,
    "description" TEXT NOT NULL,
    "certainty" "DiagnosisCertainty" NOT NULL DEFAULT 'HIPOTESE',
    "isComorbidity" BOOLEAN NOT NULL DEFAULT false,
    "isImportant" BOOLEAN NOT NULL DEFAULT false,
    "notedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "authorId" UUID NOT NULL,
    "authorName" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Diagnosis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Allergy" (
    "id" UUID NOT NULL,
    "environmentId" UUID NOT NULL,
    "patientId" UUID NOT NULL,
    "substance" TEXT NOT NULL,
    "reaction" TEXT,
    "severity" TEXT,
    "authorId" UUID NOT NULL,
    "authorName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Allergy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Appointment" (
    "id" UUID NOT NULL,
    "environmentId" UUID NOT NULL,
    "patientId" UUID,
    "patientName" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "durationMin" INTEGER NOT NULL DEFAULT 30,
    "type" "AppointmentType" NOT NULL DEFAULT 'CONSULTA',
    "status" "AppointmentStatus" NOT NULL DEFAULT 'AGENDADO',
    "notes" TEXT,
    "createdById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Appointment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditEvent" (
    "id" UUID NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" UUID,
    "userName" TEXT,
    "environmentId" UUID,
    "action" TEXT NOT NULL,
    "entityType" TEXT,
    "entityId" TEXT,
    "ip" TEXT,
    "details" JSONB,

    CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExportJob" (
    "id" UUID NOT NULL,
    "environmentId" UUID NOT NULL,
    "requestedById" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sizeBytes" INTEGER,
    "sha256" TEXT,
    "status" TEXT NOT NULL DEFAULT 'CONCLUIDO',

    CONSTRAINT "ExportJob_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE INDEX "Environment_status_idx" ON "Environment"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Membership_userId_environmentId_key" ON "Membership"("userId", "environmentId");

-- CreateIndex
CREATE INDEX "Patient_environmentId_normalizedName_idx" ON "Patient"("environmentId", "normalizedName");

-- CreateIndex
CREATE UNIQUE INDEX "Patient_environmentId_cpf_key" ON "Patient"("environmentId", "cpf");

-- CreateIndex
CREATE INDEX "ClinicalDocument_environmentId_patientId_type_idx" ON "ClinicalDocument"("environmentId", "patientId", "type");

-- CreateIndex
CREATE INDEX "ClinicalDocument_environmentId_avulsoId_idx" ON "ClinicalDocument"("environmentId", "avulsoId");

-- CreateIndex
CREATE INDEX "ClinicalDocument_parentId_idx" ON "ClinicalDocument"("parentId");

-- CreateIndex
CREATE INDEX "ExamCatalogItem_category_normalized_idx" ON "ExamCatalogItem"("category", "normalized");

-- CreateIndex
CREATE UNIQUE INDEX "ExamCatalogItem_category_normalized_key" ON "ExamCatalogItem"("category", "normalized");

-- CreateIndex
CREATE INDEX "CidCode_version_normalized_idx" ON "CidCode"("version", "normalized");

-- CreateIndex
CREATE UNIQUE INDEX "CidCode_version_code_key" ON "CidCode"("version", "code");

-- CreateIndex
CREATE INDEX "ExamResultEntry_environmentId_patientId_category_idx" ON "ExamResultEntry"("environmentId", "patientId", "category");

-- CreateIndex
CREATE UNIQUE INDEX "Attachment_storageKey_key" ON "Attachment"("storageKey");

-- CreateIndex
CREATE INDEX "Attachment_ownerType_ownerId_idx" ON "Attachment"("ownerType", "ownerId");

-- CreateIndex
CREATE INDEX "VitalSigns_environmentId_patientId_idx" ON "VitalSigns"("environmentId", "patientId");

-- CreateIndex
CREATE INDEX "Diagnosis_environmentId_patientId_idx" ON "Diagnosis"("environmentId", "patientId");

-- CreateIndex
CREATE INDEX "Allergy_environmentId_patientId_idx" ON "Allergy"("environmentId", "patientId");

-- CreateIndex
CREATE INDEX "Appointment_environmentId_startsAt_idx" ON "Appointment"("environmentId", "startsAt");

-- CreateIndex
CREATE INDEX "AuditEvent_environmentId_at_idx" ON "AuditEvent"("environmentId", "at");

-- CreateIndex
CREATE INDEX "AuditEvent_userId_at_idx" ON "AuditEvent"("userId", "at");

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Membership" ADD CONSTRAINT "Membership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Membership" ADD CONSTRAINT "Membership_environmentId_fkey" FOREIGN KEY ("environmentId") REFERENCES "Environment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Patient" ADD CONSTRAINT "Patient_environmentId_fkey" FOREIGN KEY ("environmentId") REFERENCES "Environment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClinicalDocument" ADD CONSTRAINT "ClinicalDocument_environmentId_fkey" FOREIGN KEY ("environmentId") REFERENCES "Environment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClinicalDocument" ADD CONSTRAINT "ClinicalDocument_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamResultRevision" ADD CONSTRAINT "ExamResultRevision_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "ExamResultEntry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ===================== Integridade clínica (MEDCORE) =====================
-- 1) Documento FECHADO/CANCELADO não pode ter conteúdo alterado.
--    Única transição permitida: FECHADO -> CANCELADO (preenchendo dados do cancelamento).
CREATE OR REPLACE FUNCTION medcore_protect_closed_document() RETURNS trigger AS $$
BEGIN
  IF OLD.status IN ('FECHADO', 'CANCELADO') THEN
    IF NEW.content IS DISTINCT FROM OLD.content
       OR NEW.title IS DISTINCT FROM OLD.title
       OR NEW."clinicalDate" IS DISTINCT FROM OLD."clinicalDate"
       OR NEW."patientId" IS DISTINCT FROM OLD."patientId"
       OR NEW."environmentId" IS DISTINCT FROM OLD."environmentId"
       OR NEW.type IS DISTINCT FROM OLD.type
       OR NEW."authorId" IS DISTINCT FROM OLD."authorId"
       OR NEW."finalizedAt" IS DISTINCT FROM OLD."finalizedAt"
       OR NEW."finalizedById" IS DISTINCT FROM OLD."finalizedById"
       OR NEW."contentSha256" IS DISTINCT FROM OLD."contentSha256" THEN
      RAISE EXCEPTION 'MEDCORE: documento finalizado é imutável (use retificação)';
    END IF;
    IF OLD.status = 'CANCELADO' AND NEW.status IS DISTINCT FROM OLD.status THEN
      RAISE EXCEPTION 'MEDCORE: documento cancelado não pode mudar de status';
    END IF;
    IF OLD.status = 'FECHADO' AND NEW.status NOT IN ('FECHADO', 'CANCELADO') THEN
      RAISE EXCEPTION 'MEDCORE: transição de status inválida';
    END IF;
    IF NEW.status = 'CANCELADO' AND (NEW."cancelReason" IS NULL OR length(trim(NEW."cancelReason")) = 0) THEN
      RAISE EXCEPTION 'MEDCORE: cancelamento exige justificativa';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER medcore_protect_closed_document
  BEFORE UPDATE ON "ClinicalDocument"
  FOR EACH ROW EXECUTE FUNCTION medcore_protect_closed_document();

-- 2) Documentos clínicos nunca são apagados fisicamente, exceto em ambiente de TESTE.
CREATE OR REPLACE FUNCTION medcore_block_document_delete() RETURNS trigger AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "Environment" e WHERE e.id = OLD."environmentId" AND e."isTest" = true) THEN
    RAISE EXCEPTION 'MEDCORE: exclusão física de documento clínico bloqueada (retenção legal)';
  END IF;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER medcore_block_document_delete
  BEFORE DELETE ON "ClinicalDocument"
  FOR EACH ROW EXECUTE FUNCTION medcore_block_document_delete();

-- 3) Trilha de auditoria somente-inclusão.
CREATE OR REPLACE FUNCTION medcore_audit_append_only() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'MEDCORE: trilha de auditoria é somente-inclusão';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER medcore_audit_no_update BEFORE UPDATE ON "AuditEvent"
  FOR EACH ROW EXECUTE FUNCTION medcore_audit_append_only();
CREATE TRIGGER medcore_audit_no_delete BEFORE DELETE ON "AuditEvent"
  FOR EACH ROW EXECUTE FUNCTION medcore_audit_append_only();

-- 4) CPF opcional, mas quando presente deve ter 11 dígitos.
ALTER TABLE "Patient" ADD CONSTRAINT patient_cpf_digits CHECK (cpf IS NULL OR cpf ~ '^[0-9]{11}$');
