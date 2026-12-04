import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID, scryptSync } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { audit } from "../audit";
import { badRequest, forbidden } from "../errors";
import type { Actor } from "../auth/session";
import { loadEnvContext } from "../authz";
import { getDecrypted, putEncrypted } from "../storage";

// Exportação completa e cifrada de um ambiente (backup lógico portátil) e restauração
// em um NOVO ambiente — nunca sobrescreve dados existentes.

const MAGIC = Buffer.from("MCEXP1");

function derive(pass: string, salt: Buffer) {
  return scryptSync(pass, salt, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
}

const passSchema = z.string().min(12, "A senha da exportação deve ter ao menos 12 caracteres.").max(200);

export async function exportEnvironment(actor: Actor, envId: string, passphrase: string) {
  const ctx = await loadEnvContext(actor, envId);
  if (ctx.role !== "ADMIN") throw forbidden("Somente o administrador do ambiente pode exportar.");
  const pass = passSchema.parse(passphrase);
  const [patients, documents, results, vitals, diagnoses, allergies, appointments, attachments] = await Promise.all([
    prisma.patient.findMany({ where: { environmentId: envId } }),
    prisma.clinicalDocument.findMany({ where: { environmentId: envId }, orderBy: { number: "asc" } }),
    prisma.examResultEntry.findMany({ where: { environmentId: envId }, include: { revisions: true } }),
    prisma.vitalSigns.findMany({ where: { environmentId: envId } }),
    prisma.diagnosis.findMany({ where: { environmentId: envId } }),
    prisma.allergy.findMany({ where: { environmentId: envId } }),
    prisma.appointment.findMany({ where: { environmentId: envId } }),
    prisma.attachment.findMany({ where: { environmentId: envId } }),
  ]);
  const files: Record<string, string> = {};
  for (const a of attachments) {
    try {
      files[a.id] = (await getDecrypted(a.storageKey)).toString("base64");
    } catch {
      /* arquivo ausente: exportado só o metadado */
    }
  }
  const payload = {
    format: "medcore-export",
    version: 1,
    exportedAt: new Date().toISOString(),
    environment: ctx.env,
    patients,
    documents,
    results,
    vitals,
    diagnoses,
    allergies,
    appointments,
    attachments,
    files,
  };
  const plain = gzipSync(Buffer.from(JSON.stringify(payload)));
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", derive(pass, salt), iv);
  const enc = Buffer.concat([c.update(plain), c.final()]);
  const out = Buffer.concat([MAGIC, salt, iv, c.getAuthTag(), enc]);
  const sha256 = createHash("sha256").update(out).digest("hex");
  await prisma.exportJob.create({ data: { environmentId: envId, requestedById: actor.user.id, kind: "EXPORT_ENCRYPTED", sizeBytes: out.length, sha256 } });
  await audit({ action: "AMBIENTE_EXPORTADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "Environment", entityId: envId, ip: actor.ip, details: { bytes: out.length, sha256, pacientes: patients.length, documentos: documents.length } });
  return { data: out, sha256, fileName: `medcore-${ctx.env.name.replace(/[^\w-]+/g, "_").slice(0, 40)}-${new Date().toISOString().slice(0, 10)}.mcexp` };
}

function decrypt(buf: Buffer, pass: string) {
  if (buf.length < 50 || !buf.subarray(0, 6).equals(MAGIC)) throw badRequest("Arquivo não é uma exportação MEDCORE.");
  const salt = buf.subarray(6, 22), iv = buf.subarray(22, 34), tag = buf.subarray(34, 50);
  try {
    const d = createDecipheriv("aes-256-gcm", derive(pass, salt), iv);
    d.setAuthTag(tag);
    return JSON.parse(gunzipSync(Buffer.concat([d.update(buf.subarray(50)), d.final()])).toString("utf8"));
  } catch {
    throw badRequest("Senha incorreta ou arquivo corrompido.");
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;
const dt = (v: unknown) => (v ? new Date(v as string) : null);

export async function restoreEnvironment(actor: Actor, buf: Buffer, passphrase: string) {
  if (actor.user.professionalType === "SECRETARIA" && !actor.user.isSystemAdmin) throw forbidden();
  const p = decrypt(buf, passphrase);
  if (p.format !== "medcore-export" || p.version !== 1) throw badRequest("Versão de exportação não suportada.");
  const map = new Map<string, string>();
  const id = (old: string | null | undefined) => {
    if (!old) return null;
    if (!map.has(old)) map.set(old, randomUUID());
    return map.get(old)!;
  };
  const env: Row = p.environment;
  if (env.type === "AVULSO") throw badRequest("Use a exportação de um ambiente institucional ou de teste.");
  // Arquivos: recifrados com a chave desta instalação.
  const newFiles = new Map<string, { storageKey: string; sha256: string }>();
  for (const [oldId, b64] of Object.entries(p.files as Record<string, string>)) newFiles.set(oldId, await putEncrypted(Buffer.from(b64, "base64")));

  const newEnvId = randomUUID();
  await prisma.$transaction(
    async (tx) => {
      await tx.environment.create({
        data: {
          id: newEnvId,
          name: `${env.name} (restaurado)`,
          type: env.type,
          institution: env.institution,
          municipality: env.municipality,
          uf: env.uf,
          address: env.address,
          phone: env.phone,
          specialty: env.specialty,
          headerTitle: env.headerTitle,
          headerSubtitle: env.headerSubtitle,
          accentColor: env.accentColor,
          agendaEnabled: env.agendaEnabled,
          controlledRxEnabled: false,
          isTest: env.isTest,
          createdById: actor.user.id,
          memberships: { create: { userId: actor.user.id, role: "ADMIN" } },
        },
      });
      // Mantém os números de prontuário do backup; quem não tiver número recebe o próximo.
      const pats = p.patients as Row[];
      let seq = pats.reduce((m, r) => Math.max(m, typeof r.recordNumber === "number" ? r.recordNumber : 0), 0);
      const ordered = [...pats].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
      for (const r of ordered) {
        const recordNumber = typeof r.recordNumber === "number" ? r.recordNumber : ++seq;
        await tx.patient.create({ data: { ...r, id: id(r.id)!, recordNumber, environmentId: newEnvId, birthDate: dt(r.birthDate)!, createdAt: dt(r.createdAt)!, updatedAt: dt(r.updatedAt)! } });
      }
      await tx.environment.update({ where: { id: newEnvId }, data: { patientSeq: seq } });
      for (const r of p.documents as Row[]) {
        const { number: _n, ...rest } = r;
        await tx.clinicalDocument.create({
          data: {
            ...rest,
            id: id(r.id)!,
            environmentId: newEnvId,
            patientId: id(r.patientId),
            avulsoId: id(r.avulsoId),
            parentId: id(r.parentId),
            content: r.content as Prisma.InputJsonValue,
            clinicalDate: dt(r.clinicalDate)!,
            createdAt: dt(r.createdAt)!,
            updatedAt: dt(r.updatedAt)!,
            finalizedAt: dt(r.finalizedAt),
            canceledAt: dt(r.canceledAt),
            discardedAt: dt(r.discardedAt),
          },
        });
      }
      for (const r of p.results as Row[]) {
        const { revisions, ...rest } = r;
        await tx.examResultEntry.create({
          data: { ...rest, id: id(r.id)!, environmentId: newEnvId, patientId: id(r.patientId), avulsoId: id(r.avulsoId), examDate: dt(r.examDate)!, createdAt: dt(r.createdAt)!, updatedAt: dt(r.updatedAt)!, deletedAt: dt(r.deletedAt) },
        });
        for (const v of revisions as Row[])
          await tx.examResultRevision.create({ data: { ...v, id: randomUUID(), entryId: id(r.id)!, examDate: dt(v.examDate)!, editedAt: dt(v.editedAt)! } });
      }
      for (const r of p.vitals as Row[])
        await tx.vitalSigns.create({ data: { ...r, id: id(r.id)!, environmentId: newEnvId, patientId: id(r.patientId), avulsoId: id(r.avulsoId), measuredAt: dt(r.measuredAt)!, createdAt: dt(r.createdAt)!, deletedAt: dt(r.deletedAt) } });
      for (const r of p.diagnoses as Row[])
        await tx.diagnosis.create({ data: { ...r, id: id(r.id)!, environmentId: newEnvId, patientId: id(r.patientId)!, notedAt: dt(r.notedAt)!, updatedAt: dt(r.updatedAt)!, deletedAt: dt(r.deletedAt) } });
      for (const r of p.allergies as Row[])
        await tx.allergy.create({ data: { ...r, id: id(r.id)!, environmentId: newEnvId, patientId: id(r.patientId)!, createdAt: dt(r.createdAt)!, deletedAt: dt(r.deletedAt) } });
      for (const r of p.appointments as Row[])
        await tx.appointment.create({ data: { ...r, id: id(r.id)!, environmentId: newEnvId, patientId: id(r.patientId), startsAt: dt(r.startsAt)!, createdAt: dt(r.createdAt)!, updatedAt: dt(r.updatedAt)! } });
      for (const r of p.attachments as Row[]) {
        const f = newFiles.get(r.id);
        if (!f) continue;
        await tx.attachment.create({
          data: { ...r, id: id(r.id)!, environmentId: newEnvId, patientId: id(r.patientId), ownerId: id(r.ownerId)!, storageKey: f.storageKey, sha256: f.sha256, createdAt: dt(r.createdAt)!, deletedAt: dt(r.deletedAt) },
        });
      }
    },
    { timeout: 120_000 },
  );
  await audit({ action: "AMBIENTE_RESTAURADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: newEnvId, entityType: "Environment", entityId: newEnvId, ip: actor.ip, details: { origem: env.id, exportadoEm: p.exportedAt } });
  return { environmentId: newEnvId };
}
