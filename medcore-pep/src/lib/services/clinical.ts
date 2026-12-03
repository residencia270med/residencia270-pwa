import { z } from "zod";
import type { ExamCategory, Prisma } from "@prisma/client";
import { prisma } from "../db";
import { audit } from "../audit";
import { badRequest, forbidden, notFound } from "../errors";
import type { Actor } from "../auth/session";
import { requireCap } from "../authz";
import { bmi, nfc, parseDateOnly, searchKey } from "../text";
import { docView } from "./documents";

// ---------------- Catálogos ----------------

export async function searchExamCatalog(category: "LABORATORIAL" | "IMAGEM", q: string, limit = 20) {
  const terms = searchKey(q || "").split(" ").filter(Boolean);
  if (!terms.length) return [];
  const rows = await prisma.examCatalogItem.findMany({
    where: { category: category as ExamCategory, active: true, AND: terms.map((t) => ({ normalized: { contains: t } })) },
    take: 200,
  });
  const first = terms[0];
  rows.sort((a, b) => {
    const sa = a.normalized.startsWith(first) ? 0 : 1;
    const sb = b.normalized.startsWith(first) ? 0 : 1;
    return sa - sb || a.normalized.localeCompare(b.normalized);
  });
  return rows.slice(0, limit).map((r) => ({ id: r.id, name: r.name, modality: r.modality, code: r.code, source: r.source }));
}

export async function searchCid(q: string, limit = 20) {
  const query = (q || "").trim();
  if (!query) return [];
  const codeLike = /^[A-Za-z]\d{0,2}(\.\d{0,2})?$/.test(query);
  const rows = codeLike
    ? await prisma.cidCode.findMany({ where: { version: 10, code: { startsWith: query.toUpperCase() } }, orderBy: { code: "asc" }, take: limit })
    : await prisma.cidCode.findMany({
        where: { version: 10, AND: searchKey(query).split(" ").filter(Boolean).map((t) => ({ normalized: { contains: t } })) },
        orderBy: { code: "asc" },
        take: limit,
      });
  return rows.map((r) => ({ code: r.code, description: r.description, version: r.version }));
}

/** Importação administrativa do catálogo de exames (CSV: categoria;nome;modalidade;codigo). */
export async function importExamCatalog(actor: Actor, csv: string, source: string) {
  if (!actor.user.isSystemAdmin) throw forbidden("Somente o administrador do sistema importa catálogos.");
  let n = 0;
  for (const line of csv.split(/\r?\n/)) {
    const [cat, name, modality, code] = line.split(";").map((s) => s?.trim());
    if (!cat || !name || !["LABORATORIAL", "IMAGEM"].includes(cat.toUpperCase())) continue;
    const normalized = searchKey(name);
    await prisma.examCatalogItem.upsert({
      where: { category_normalized: { category: cat.toUpperCase() as ExamCategory, normalized } },
      create: { category: cat.toUpperCase() as ExamCategory, name: nfc(name), normalized, modality: modality || null, code: code || null, source },
      update: { name: nfc(name), modality: modality || null, code: code || null, source, active: true },
    });
    n++;
  }
  await audit({ action: "CATALOGO_EXAMES_IMPORTADO", userId: actor.user.id, userName: actor.user.fullName, details: { itens: n, fonte: source } });
  return { imported: n };
}

/** Importação administrativa de CID (CSV: codigo;descricao). */
export async function importCid(actor: Actor, csv: string, version: 10 | 11, source: string) {
  if (!actor.user.isSystemAdmin) throw forbidden("Somente o administrador do sistema importa catálogos.");
  let n = 0;
  for (const line of csv.split(/\r?\n/)) {
    const [code, description] = line.split(";").map((s) => s?.trim());
    if (!code || !description) continue;
    await prisma.cidCode.upsert({
      where: { version_code: { version, code } },
      create: { version, code, description: nfc(description), normalized: searchKey(`${code} ${description}`), source },
      update: { description: nfc(description), normalized: searchKey(`${code} ${description}`), source },
    });
    n++;
  }
  await audit({ action: "CID_IMPORTADO", userId: actor.user.id, userName: actor.user.fullName, details: { itens: n, versao: version, fonte: source } });
  return { imported: n };
}

// ---------------- Vínculo (paciente ou avulso) ----------------

const owner = z.object({ patientId: z.string().uuid().optional().nullable(), avulsoId: z.string().uuid().optional().nullable() });

async function resolveOwner(envId: string, raw: { patientId?: string | null; avulsoId?: string | null }) {
  if (raw.patientId) {
    const p = await prisma.patient.findFirst({ where: { id: raw.patientId, environmentId: envId } });
    if (!p) throw notFound("Paciente não encontrado.");
    return { patientId: p.id, avulsoId: null };
  }
  if (raw.avulsoId) {
    const a = await prisma.clinicalDocument.findFirst({ where: { id: raw.avulsoId, environmentId: envId, type: "ATENDIMENTO_AVULSO" } });
    if (!a) throw notFound("Atendimento avulso não encontrado.");
    return { patientId: null, avulsoId: a.id };
  }
  throw badRequest("Informe o paciente ou o atendimento avulso.");
}

function ownerWhere(o: { patientId: string | null; avulsoId: string | null }) {
  return o.patientId ? { patientId: o.patientId } : { avulsoId: o.avulsoId };
}

// ---------------- Fichas de resultados de exames ----------------
// Cada ficha é um texto livre com data do exame informada manualmente; edição gera revisão.

const resultInput = z.object({
  category: z.enum(["LABORATORIAL", "IMAGEM"]),
  examDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data do exame."),
  text: z.string().trim().min(1, "Digite o resultado.").max(60000),
});

export async function listResults(actor: Actor, envId: string, raw: unknown) {
  await requireCap(actor, envId, "clinical.read");
  const q = owner.extend({ category: z.enum(["LABORATORIAL", "IMAGEM"]).optional() }).parse(raw);
  const o = await resolveOwner(envId, q);
  const rows = await prisma.examResultEntry.findMany({
    where: { environmentId: envId, ...ownerWhere(o), deletedAt: null, ...(q.category ? { category: q.category } : {}) },
    orderBy: [{ examDate: "desc" }, { createdAt: "desc" }],
    include: { _count: { select: { revisions: true } } },
  });
  const atts = await prisma.attachment.findMany({ where: { ownerType: "EXAM_RESULT", ownerId: { in: rows.map((r) => r.id) }, deletedAt: null } });
  return rows.map((r) => ({
    id: r.id,
    category: r.category,
    examDate: r.examDate.toISOString().slice(0, 10),
    text: r.text,
    authorName: r.authorName,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    revisions: r._count.revisions,
    attachments: atts.filter((a) => a.ownerId === r.id).map((a) => ({ id: a.id, fileName: a.fileName, sizeBytes: a.sizeBytes, mimeType: a.mimeType })),
  }));
}

export async function createResult(actor: Actor, envId: string, raw: unknown) {
  await requireCap(actor, envId, "clinical.write");
  const d = resultInput.merge(owner).parse(raw);
  const o = await resolveOwner(envId, d);
  const r = await prisma.examResultEntry.create({
    data: { environmentId: envId, ...o, category: d.category, examDate: parseDateOnly(d.examDate), text: nfc(d.text), authorId: actor.user.id, authorName: actor.user.fullName },
  });
  await audit({ action: "RESULTADO_REGISTRADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "ExamResultEntry", entityId: r.id, ip: actor.ip });
  return r;
}

export async function updateResult(actor: Actor, envId: string, id: string, raw: unknown) {
  await requireCap(actor, envId, "clinical.write");
  const e = await prisma.examResultEntry.findFirst({ where: { id, environmentId: envId, deletedAt: null } });
  if (!e) throw notFound();
  const d = resultInput.omit({ category: true }).parse(raw);
  const [, r] = await prisma.$transaction([
    prisma.examResultRevision.create({ data: { entryId: e.id, examDate: e.examDate, text: e.text, editedById: actor.user.id } }),
    prisma.examResultEntry.update({ where: { id }, data: { examDate: parseDateOnly(d.examDate), text: nfc(d.text) } }),
  ]);
  await audit({ action: "RESULTADO_EDITADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "ExamResultEntry", entityId: id, ip: actor.ip });
  return r;
}

export async function resultRevisions(actor: Actor, envId: string, id: string) {
  await requireCap(actor, envId, "clinical.read");
  const e = await prisma.examResultEntry.findFirst({ where: { id, environmentId: envId } });
  if (!e) throw notFound();
  return prisma.examResultRevision.findMany({ where: { entryId: id }, orderBy: { editedAt: "desc" } });
}

/** Inativação lógica com versão preservada. */
export async function removeResult(actor: Actor, envId: string, id: string) {
  await requireCap(actor, envId, "clinical.write");
  const e = await prisma.examResultEntry.findFirst({ where: { id, environmentId: envId, deletedAt: null } });
  if (!e) throw notFound();
  await prisma.examResultEntry.update({ where: { id }, data: { deletedAt: new Date() } });
  await audit({ action: "RESULTADO_INATIVADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "ExamResultEntry", entityId: id, ip: actor.ip });
  return { ok: true };
}

// ---------------- Sinais vitais ----------------

const n = (min: number, max: number) => z.coerce.number().min(min).max(max).optional().nullable();
const vitalsInput = z.object({
  measuredAt: z.string().datetime({ offset: true }).optional(),
  pas: n(30, 300),
  pad: n(10, 200),
  fc: n(10, 300),
  fr: n(2, 100),
  temperature: n(25, 45),
  spo2: n(30, 100),
  weightKg: n(0.2, 500),
  heightCm: n(20, 260),
  capillaryGlucose: n(10, 2000),
  notes: z.string().max(2000).optional().nullable(),
});

export async function listVitals(actor: Actor, envId: string, raw: unknown) {
  await requireCap(actor, envId, "clinical.read");
  const o = await resolveOwner(envId, owner.parse(raw));
  return prisma.vitalSigns.findMany({ where: { environmentId: envId, ...ownerWhere(o), deletedAt: null }, orderBy: { measuredAt: "desc" }, take: 200 });
}

export async function createVitals(actor: Actor, envId: string, raw: unknown) {
  await requireCap(actor, envId, "clinical.write");
  const d = vitalsInput.merge(owner).parse(raw);
  const o = await resolveOwner(envId, d);
  const empty = ["pas", "pad", "fc", "fr", "temperature", "spo2", "weightKg", "heightCm", "capillaryGlucose"].every(
    (k) => d[k as keyof typeof d] === null || d[k as keyof typeof d] === undefined,
  );
  if (empty) throw badRequest("Informe ao menos um sinal vital.");
  const v = await prisma.vitalSigns.create({
    data: {
      environmentId: envId,
      ...o,
      measuredAt: d.measuredAt ? new Date(d.measuredAt) : new Date(),
      pas: d.pas ?? null,
      pad: d.pad ?? null,
      fc: d.fc ?? null,
      fr: d.fr ?? null,
      temperature: d.temperature ?? null,
      spo2: d.spo2 ?? null,
      weightKg: d.weightKg ?? null,
      heightCm: d.heightCm ?? null,
      bmi: bmi(d.weightKg, d.heightCm),
      capillaryGlucose: d.capillaryGlucose ?? null,
      notes: d.notes ? nfc(d.notes) : null,
      authorId: actor.user.id,
      authorName: actor.user.fullName,
    },
  });
  await audit({ action: "SINAIS_VITAIS_REGISTRADOS", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "VitalSigns", entityId: v.id, ip: actor.ip });
  return v;
}

// ---------------- Diagnósticos / problemas ----------------

const diagInput = z.object({
  cidVersion: z.coerce.number().int().optional().nullable(),
  code: z.string().trim().max(10).optional().nullable(),
  description: z.string().trim().min(2, "Informe a descrição.").max(500),
  certainty: z.enum(["HIPOTESE", "CONFIRMADO", "DESCARTADO"]).default("HIPOTESE"),
  isComorbidity: z.boolean().optional().default(false),
  isImportant: z.boolean().optional().default(false),
});

export async function listDiagnoses(actor: Actor, envId: string, patientId: string) {
  await requireCap(actor, envId, "clinical.read");
  return prisma.diagnosis.findMany({ where: { environmentId: envId, patientId, deletedAt: null }, orderBy: [{ isImportant: "desc" }, { notedAt: "desc" }] });
}

export async function createDiagnosis(actor: Actor, envId: string, patientId: string, raw: unknown) {
  await requireCap(actor, envId, "clinical.write");
  await resolveOwner(envId, { patientId });
  const d = diagInput.parse(raw);
  const r = await prisma.diagnosis.create({
    data: { environmentId: envId, patientId, ...d, code: d.code || null, cidVersion: d.code ? d.cidVersion ?? 10 : null, description: nfc(d.description), authorId: actor.user.id, authorName: actor.user.fullName },
  });
  await audit({ action: "DIAGNOSTICO_REGISTRADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "Diagnosis", entityId: r.id, ip: actor.ip });
  return r;
}

export async function updateDiagnosis(actor: Actor, envId: string, id: string, raw: unknown) {
  await requireCap(actor, envId, "clinical.write");
  const e = await prisma.diagnosis.findFirst({ where: { id, environmentId: envId, deletedAt: null } });
  if (!e) throw notFound();
  const d = diagInput.partial().parse(raw);
  const r = await prisma.diagnosis.update({ where: { id }, data: { ...d, ...(d.description ? { description: nfc(d.description) } : {}) } });
  await audit({ action: "DIAGNOSTICO_ATUALIZADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "Diagnosis", entityId: id, ip: actor.ip, details: { campos: Object.keys(d) } });
  return r;
}

// ---------------- Resumo clínico ----------------

export async function clinicalSummary(actor: Actor, envId: string, patientId: string) {
  await requireCap(actor, envId, "clinical.read");
  await resolveOwner(envId, { patientId });
  const [diagnoses, allergies, lastVitals, lastDocs, drafts, results, counts] = await Promise.all([
    prisma.diagnosis.findMany({ where: { environmentId: envId, patientId, deletedAt: null, certainty: { not: "DESCARTADO" } }, orderBy: [{ isImportant: "desc" }, { notedAt: "desc" }] }),
    prisma.allergy.findMany({ where: { environmentId: envId, patientId, deletedAt: null } }),
    prisma.vitalSigns.findFirst({ where: { environmentId: envId, patientId, deletedAt: null }, orderBy: { measuredAt: "desc" } }),
    prisma.clinicalDocument.findMany({ where: { environmentId: envId, patientId, status: "FECHADO" }, orderBy: { clinicalDate: "desc" }, take: 5 }),
    prisma.clinicalDocument.count({ where: { environmentId: envId, patientId, status: "RASCUNHO" } }),
    prisma.examResultEntry.findMany({ where: { environmentId: envId, patientId, deletedAt: null }, orderBy: { examDate: "desc" }, take: 3 }),
    prisma.clinicalDocument.groupBy({ by: ["type"], where: { environmentId: envId, patientId, status: { not: "DESCARTADO" } }, _count: { _all: true } }),
  ]);
  return {
    diagnoses,
    allergies,
    lastVitals,
    lastDocuments: lastDocs.map(docView),
    draftCount: drafts,
    lastResults: results.map((r) => ({ id: r.id, category: r.category, examDate: r.examDate.toISOString().slice(0, 10), text: r.text.slice(0, 400) })),
    countsByType: Object.fromEntries(counts.map((c) => [c.type, c._count._all])) as Record<string, number>,
  };
}

export type JsonInput = Prisma.InputJsonValue;
