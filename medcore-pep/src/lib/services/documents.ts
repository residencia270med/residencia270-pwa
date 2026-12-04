import { termoById } from "../termos";
import { createHash } from "node:crypto";
import { z } from "zod";
import type { ClinicalDocument, DocumentStatus, DocumentType, Prisma } from "@prisma/client";
import { prisma } from "../db";
import { audit } from "../audit";
import { badRequest, conflict, forbidden, notFound } from "../errors";
import type { Actor } from "../auth/session";
import { requireCap, userSignEligibility, type EnvContext } from "../authz";
import { deepNfc, nfc, searchKey } from "../text";
import { TEMPLATES, TYPE_LABEL, canonicalJson, isTemplateKey, type TemplateKey } from "./doc-templates";

export function docView(d: ClinicalDocument) {
  return {
    id: d.id,
    number: d.number,
    environmentId: d.environmentId,
    patientId: d.patientId,
    avulsoId: d.avulsoId,
    type: d.type,
    typeLabel: TYPE_LABEL[d.type],
    template: d.template,
    status: d.status,
    title: d.title,
    content: d.content,
    clinicalDate: d.clinicalDate,
    authorId: d.authorId,
    authorName: d.authorName,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
    version: d.version,
    finalizedAt: d.finalizedAt,
    finalizedByName: d.finalizedByName,
    finalizedByCouncil: d.finalizedByCouncil,
    canceledAt: d.canceledAt,
    canceledByName: d.canceledByName,
    cancelReason: d.cancelReason,
    parentId: d.parentId,
    relation: d.relation,
    contentSha256: d.contentSha256,
    subjectName: d.subjectName,
  };
}

function parseContent(template: TemplateKey, raw: unknown) {
  const r = TEMPLATES[template].schema.safeParse(deepNfc(raw ?? {}));
  if (!r.success) throw badRequest(r.error.issues[0]?.message || "Conteúdo inválido.");
  return r.data as Record<string, unknown>;
}

function defaultTitle(template: TemplateKey, content: Record<string, unknown>) {
  if (template === "DOCUMENTO_RAPIDO" && typeof content.titulo === "string" && content.titulo.trim()) return nfc(content.titulo.trim());
  if (template === "TERMO_CONSENTIMENTO" && typeof content.termoId === "string" && content.termoId) return termoById(content.termoId)?.nome ?? TEMPLATES[template].label;
  if (template === "RESULTADO_IMAGEM" && typeof content.exame === "string" && content.exame.trim()) return `Resultado de imagem — ${nfc(content.exame.trim())}`;
  if (template === "ENCAMINHAMENTO" && typeof content.destino === "string" && content.destino.trim()) return `Encaminhamento — ${nfc(content.destino.trim())}`;
  return TEMPLATES[template].label;
}

function subjectOf(template: TemplateKey, content: Record<string, unknown>) {
  if (template !== "ATENDIMENTO_AVULSO") return { subjectName: null, subjectKey: null };
  const nome = ((content.identificacao as { nome?: string } | undefined)?.nome || "").trim();
  return { subjectName: nome || null, subjectKey: nome ? searchKey(nome) : null };
}

async function loadDoc(envId: string, id: string) {
  const d = await prisma.clinicalDocument.findFirst({ where: { id, environmentId: envId } });
  if (!d || d.status === "DESCARTADO") throw notFound("Documento não encontrado.");
  return d;
}

function assertDraftEditor(actor: Actor, ctx: EnvContext, d: ClinicalDocument) {
  if (d.status !== "RASCUNHO") throw conflict("Documento fechado não pode ser editado. Utilize Copiar ou Retificar.");
  // Autor edita o próprio rascunho; profissional habilitado (supervisor) pode revisar rascunho de estudante.
  if (d.authorId !== actor.user.id && !ctx.caps.has("clinical.sign"))
    throw forbidden("Somente o autor ou o profissional responsável pode alterar este rascunho.");
}

// ---------------- Consulta ----------------

const listFilter = z.object({
  patientId: z.string().uuid().optional(),
  avulsoId: z.string().uuid().optional(),
  type: z.string().optional(),
  status: z.enum(["RASCUNHO", "FECHADO", "CANCELADO"]).optional(),
  q: z.string().max(200).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export async function listDocuments(actor: Actor, envId: string, raw: unknown) {
  await requireCap(actor, envId, "clinical.read");
  const f = listFilter.parse(raw);
  if (!f.patientId && !f.avulsoId) throw badRequest("Informe o paciente ou o atendimento avulso.");
  const where: Prisma.ClinicalDocumentWhereInput = {
    environmentId: envId,
    status: f.status ? (f.status as DocumentStatus) : { not: "DESCARTADO" },
  };
  if (f.patientId) where.patientId = f.patientId;
  if (f.avulsoId) where.OR = [{ id: f.avulsoId }, { avulsoId: f.avulsoId }];
  if (f.type) where.type = { in: f.type.split(",") as DocumentType[] };
  if (f.from || f.to)
    where.clinicalDate = {
      ...(f.from ? { gte: new Date(`${f.from}T00:00:00-03:00`) } : {}),
      ...(f.to ? { lte: new Date(`${f.to}T23:59:59.999-03:00`) } : {}),
    };
  const rows = await prisma.clinicalDocument.findMany({ where, orderBy: [{ clinicalDate: "desc" }, { number: "desc" }], take: 500 });
  let out = rows;
  if (f.q?.trim()) {
    const k = searchKey(f.q);
    out = rows.filter((d) => searchKey(`${d.title} ${d.authorName} ${JSON.stringify(d.content)}`).includes(k));
  }
  return out.map(docView);
}

export async function getDocument(actor: Actor, envId: string, id: string) {
  await requireCap(actor, envId, "clinical.read");
  const d = await loadDoc(envId, id);
  const children = await prisma.clinicalDocument.findMany({
    where: { parentId: id, relation: "RETIFICACAO", status: { in: ["FECHADO", "RASCUNHO"] } },
    orderBy: { createdAt: "asc" },
  });
  return { ...docView(d), retificacoes: children.map(docView) };
}

// ---------------- Criação / edição ----------------

const createInput = z.object({
  patientId: z.string().uuid().optional().nullable(),
  avulsoId: z.string().uuid().optional().nullable(),
  template: z.string(),
  content: z.unknown().optional(),
  clinicalDate: z.string().datetime({ offset: true }).optional(),
});

export async function createDocument(actor: Actor, envId: string, raw: unknown) {
  const ctx = await requireCap(actor, envId, "clinical.write");
  const input = createInput.parse(raw);
  if (!isTemplateKey(input.template) || input.template === "RETIFICACAO") throw badRequest("Modelo de documento inválido.");
  const template = input.template;
  const type = TEMPLATES[template].type;

  let patientId: string | null = null;
  let avulsoId: string | null = null;
  if (type === "ATENDIMENTO_AVULSO") {
    if (ctx.env.type !== "AVULSO") throw badRequest("Atendimento avulso é registrado no espaço de Atendimento Avulso.");
  } else if (input.avulsoId) {
    const av = await prisma.clinicalDocument.findFirst({ where: { id: input.avulsoId, environmentId: envId, type: "ATENDIMENTO_AVULSO" } });
    if (!av || av.status === "DESCARTADO" || av.status === "CANCELADO") throw notFound("Atendimento avulso não encontrado.");
    avulsoId = av.id;
  } else {
    if (!input.patientId) throw badRequest("Selecione o paciente.");
    const p = await prisma.patient.findFirst({ where: { id: input.patientId, environmentId: envId } });
    if (!p) throw notFound("Paciente não encontrado.");
    patientId = p.id;
  }

  const content = parseContent(template, input.content);
  const d = await prisma.clinicalDocument.create({
    data: {
      environmentId: envId,
      patientId,
      avulsoId,
      type,
      template,
      title: defaultTitle(template, content),
      content: content as Prisma.InputJsonValue,
      clinicalDate: input.clinicalDate ? new Date(input.clinicalDate) : new Date(),
      authorId: actor.user.id,
      authorName: actor.user.fullName,
      ...subjectOf(template, content),
    },
  });
  await audit({ action: "DOCUMENTO_CRIADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "ClinicalDocument", entityId: d.id, ip: actor.ip, details: { tipo: type, modelo: template } });
  return docView(d);
}

const saveInput = z.object({
  content: z.unknown(),
  version: z.number().int(),
  clinicalDate: z.string().datetime({ offset: true }).optional(),
});

export async function saveDocument(actor: Actor, envId: string, id: string, raw: unknown) {
  const ctx = await requireCap(actor, envId, "clinical.write");
  const d = await loadDoc(envId, id);
  assertDraftEditor(actor, ctx, d);
  const input = saveInput.parse(raw);
  const template = d.template as TemplateKey;
  const content = parseContent(template, input.content);
  // Bloqueio otimista: evita sobrescrever alteração feita em outra aba/dispositivo.
  const r = await prisma.clinicalDocument.updateMany({
    where: { id, version: input.version, status: "RASCUNHO" },
    data: {
      content: content as Prisma.InputJsonValue,
      title: defaultTitle(template, content),
      version: { increment: 1 },
      ...(input.clinicalDate ? { clinicalDate: new Date(input.clinicalDate) } : {}),
      ...subjectOf(template, content),
    },
  });
  if (r.count === 0)
    throw conflict("Este documento foi alterado em outra janela ou dispositivo. Recarregue para ver a versão mais recente antes de salvar.");
  await audit({ action: "DOCUMENTO_SALVO", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "ClinicalDocument", entityId: id, ip: actor.ip, details: { versao: input.version + 1 } });
  return docView(await prisma.clinicalDocument.findUniqueOrThrow({ where: { id } }));
}

/** Copiar: novo rascunho com o mesmo conteúdo, autoria do usuário atual e data atual. */
export async function copyDocument(actor: Actor, envId: string, id: string) {
  const ctx = await requireCap(actor, envId, "clinical.write");
  const d = await loadDoc(envId, id);
  if (d.type === "RETIFICACAO") throw badRequest("Retificações não podem ser copiadas.");
  const n = await prisma.clinicalDocument.create({
    data: {
      environmentId: envId,
      patientId: d.patientId,
      avulsoId: d.avulsoId,
      type: d.type,
      template: d.template,
      title: d.title,
      content: d.content as Prisma.InputJsonValue,
      clinicalDate: new Date(),
      authorId: actor.user.id,
      authorName: actor.user.fullName,
      parentId: d.id,
      relation: "COPIA",
      subjectName: d.subjectName,
      subjectKey: d.subjectKey,
    },
  });
  await audit({ action: "DOCUMENTO_COPIADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "ClinicalDocument", entityId: n.id, ip: actor.ip, details: { origem: d.id } });
  return docView(n);
}

/**
 * Fechar e assinar: finaliza o documento (imutável a partir daqui) com identificação do
 * profissional, data/hora e hash SHA-256 do conteúdo. Não é assinatura digital ICP-Brasil.
 */
export async function closeDocument(actor: Actor, envId: string, id: string, raw: unknown) {
  const ctx = await requireCap(actor, envId, "clinical.write");
  const d = await loadDoc(envId, id);
  if (d.status !== "RASCUNHO") throw conflict("Documento já está fechado.");
  if (!ctx.caps.has("clinical.sign")) throw forbidden("Seu papel neste ambiente não permite fechar e assinar.");
  const elig = userSignEligibility(actor.user);
  if (!elig.ok) throw forbidden(elig.reason!);
  const { version } = z.object({ version: z.number().int() }).parse(raw);
  if (version !== d.version) throw conflict("Há alterações mais recentes deste documento. Recarregue antes de fechar.");
  const template = d.template as TemplateKey;
  const content = parseContent(template, d.content);
  const problem = TEMPLATES[template].check(content);
  if (problem) throw badRequest(problem);
  if (d.type === "RETIFICACAO" && d.parentId) {
    const parent = await prisma.clinicalDocument.findUnique({ where: { id: d.parentId } });
    if (!parent || parent.status !== "FECHADO") throw conflict("O documento retificado não está mais fechado.");
  }
  const council = `${actor.user.councilType} ${actor.user.councilNumber}${actor.user.councilUf ? `/${actor.user.councilUf}` : ""}`;
  const hash = createHash("sha256").update(canonicalJson({ content, type: d.type, patientId: d.patientId, avulsoId: d.avulsoId, clinicalDate: d.clinicalDate.toISOString() })).digest("hex");
  const r = await prisma.clinicalDocument.updateMany({
    where: { id, version, status: "RASCUNHO" },
    data: {
      status: "FECHADO",
      finalizedAt: new Date(),
      finalizedById: actor.user.id,
      finalizedByName: actor.user.fullName,
      finalizedByCouncil: council,
      contentSha256: hash,
      version: { increment: 1 },
    },
  });
  if (r.count === 0) throw conflict("Documento alterado por outro usuário. Recarregue.");
  await audit({ action: "DOCUMENTO_FECHADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "ClinicalDocument", entityId: id, ip: actor.ip, details: { tipo: d.type, autorDiferente: d.authorId !== actor.user.id } });
  return docView(await prisma.clinicalDocument.findUniqueOrThrow({ where: { id } }));
}

export async function cancelDocument(actor: Actor, envId: string, id: string, raw: unknown) {
  const ctx = await requireCap(actor, envId, "clinical.write");
  const d = await loadDoc(envId, id);
  if (d.status !== "FECHADO") throw badRequest("Somente documentos fechados podem ser cancelados. Rascunhos podem ser excluídos.");
  if (d.finalizedById !== actor.user.id && ctx.role !== "ADMIN")
    throw forbidden("Somente quem fechou o documento ou o administrador do ambiente pode cancelá-lo.");
  if (!ctx.caps.has("clinical.sign")) throw forbidden();
  const { reason } = z.object({ reason: z.string().trim().min(10, "A justificativa deve ter ao menos 10 caracteres.").max(2000) }).parse(raw);
  await prisma.clinicalDocument.update({
    where: { id },
    data: { status: "CANCELADO", canceledAt: new Date(), canceledById: actor.user.id, canceledByName: actor.user.fullName, cancelReason: nfc(reason), version: { increment: 1 } },
  });
  await audit({ action: "DOCUMENTO_CANCELADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "ClinicalDocument", entityId: id, ip: actor.ip });
  return docView(await prisma.clinicalDocument.findUniqueOrThrow({ where: { id } }));
}

/** Excluir rascunho: descarte lógico (o registro permanece para auditoria). */
export async function discardDraft(actor: Actor, envId: string, id: string) {
  const ctx = await requireCap(actor, envId, "clinical.write");
  const d = await loadDoc(envId, id);
  if (d.status !== "RASCUNHO") throw badRequest("Documento fechado não pode ser excluído. Utilize o cancelamento com justificativa.");
  if (d.authorId !== actor.user.id && ctx.role !== "ADMIN") throw forbidden("Somente o autor pode excluir este rascunho.");
  await prisma.clinicalDocument.update({ where: { id }, data: { status: "DESCARTADO", discardedAt: new Date(), version: { increment: 1 } } });
  await audit({ action: "RASCUNHO_EXCLUIDO", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "ClinicalDocument", entityId: id, ip: actor.ip });
  return { ok: true };
}

/** Retificação: adendo vinculado ao documento fechado, sem alterar o original. */
export async function retifyDocument(actor: Actor, envId: string, id: string, raw: unknown) {
  await requireCap(actor, envId, "clinical.write");
  const d = await loadDoc(envId, id);
  if (d.status !== "FECHADO") throw badRequest("Somente documentos fechados podem ser retificados.");
  const { texto } = z.object({ texto: z.string().max(20000).optional().default("") }).parse(raw ?? {});
  const n = await prisma.clinicalDocument.create({
    data: {
      environmentId: envId,
      patientId: d.patientId,
      avulsoId: d.avulsoId ?? (d.type === "ATENDIMENTO_AVULSO" ? d.id : null),
      type: "RETIFICACAO",
      template: "RETIFICACAO",
      title: `Retificação do documento nº ${d.number}`,
      content: { texto: nfc(texto) },
      authorId: actor.user.id,
      authorName: actor.user.fullName,
      parentId: d.id,
      relation: "RETIFICACAO",
    },
  });
  await audit({ action: "RETIFICACAO_CRIADA", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "ClinicalDocument", entityId: n.id, ip: actor.ip, details: { origem: d.id } });
  return docView(n);
}

/** Dados para impressão; registra a impressão em auditoria (data de impressão ≠ data de fechamento). */
export async function documentForPrint(actor: Actor, envId: string, id: string) {
  const ctx = await requireCap(actor, envId, "clinical.read");
  const d = await loadDoc(envId, id);
  const patient = d.patientId ? await prisma.patient.findUnique({ where: { id: d.patientId } }) : null;
  const avulso = d.avulsoId ? await prisma.clinicalDocument.findUnique({ where: { id: d.avulsoId } }) : d.type === "ATENDIMENTO_AVULSO" ? d : null;
  const allergies = d.patientId
    ? await prisma.allergy.findMany({ where: { patientId: d.patientId, environmentId: envId, deletedAt: null } })
    : [];
  const retificacoes = await prisma.clinicalDocument.findMany({ where: { parentId: d.id, relation: "RETIFICACAO", status: "FECHADO" }, orderBy: { finalizedAt: "asc" } });
  const author = await prisma.user.findUnique({ where: { id: d.authorId } });
  await audit({ action: "DOCUMENTO_IMPRESSO", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "ClinicalDocument", entityId: id, ip: actor.ip, details: { status: d.status } });
  return {
    env: ctx.env,
    doc: docView(d),
    patient,
    avulso: avulso ? docView(avulso) : null,
    allergies,
    retificacoes: retificacoes.map(docView),
    authorIsStudent: author?.professionalType === "ESTUDANTE",
    authorCouncil: author?.councilNumber ? `${author.councilType ?? "CRM"} ${author.councilNumber}${author.councilUf ? `/${author.councilUf}` : ""}` : null,
    printedAt: new Date(),
    printedBy: actor.user.fullName,
  };
}

// ---------------- Atendimento Avulso ----------------

export async function searchAvulsos(actor: Actor, envId: string, q: string) {
  const ctx = await requireCap(actor, envId, "clinical.read");
  if (ctx.env.type !== "AVULSO") throw badRequest("Ambiente não é de Atendimento Avulso.");
  const k = searchKey(q || "");
  const rows = await prisma.clinicalDocument.findMany({
    where: {
      environmentId: envId,
      type: "ATENDIMENTO_AVULSO",
      status: { not: "DESCARTADO" },
      ...(k ? { subjectKey: { contains: k } } : {}),
    },
    orderBy: { clinicalDate: "desc" },
    take: 100,
  });
  return rows.map(docView);
}
