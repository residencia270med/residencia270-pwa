import { z } from "zod";
import type { EnvironmentType, MemberRole } from "@prisma/client";
import { prisma } from "../db";
import { audit } from "../audit";
import { badRequest, conflict, forbidden, notFound } from "../errors";
import type { Actor } from "../auth/session";
import { capsList, loadEnvContext, requireCap } from "../authz";
import { nfc } from "../text";

const envInput = z.object({
  name: z.string().trim().min(2, "Informe o nome do ambiente.").max(120),
  type: z.enum(["USF", "CONSULTORIO", "OUTRO", "TESTE"]),
  institution: z.string().trim().max(200).optional().nullable(),
  municipality: z.string().trim().max(120).optional().nullable(),
  uf: z.string().trim().length(2).toUpperCase().optional().nullable().or(z.literal("").transform(() => null)),
  address: z.string().trim().max(300).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  specialty: z.string().trim().max(120).optional().nullable(),
  headerTitle: z.string().trim().max(200).optional().nullable(),
  headerSubtitle: z.string().trim().max(200).optional().nullable(),
  logoDataUrl: z
    .string()
    .max(800_000, "O logotipo está grande demais (máx. ~600 KB).")
    .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, "Logotipo inválido: use PNG, JPG ou WebP.")
    .optional()
    .nullable()
    .or(z.literal("").transform(() => null)),
  logoPosition: z.enum(["ESQUERDA", "CENTRO", "DIREITA"]).optional(),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  agendaEnabled: z.boolean().optional(),
  controlledRxEnabled: z.boolean().optional(),
});

function clean<T extends Record<string, unknown>>(o: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) out[k] = typeof v === "string" ? nfc(v) : v;
  return out as T;
}

/** Garante o espaço pessoal de Atendimento Avulso para usuários clínicos. */
export async function ensureAvulsoEnvironment(actor: Actor) {
  if (actor.user.professionalType === "SECRETARIA") return null;
  const existing = await prisma.environment.findFirst({ where: { type: "AVULSO", ownerUserId: actor.user.id } });
  if (existing) return existing;
  const env = await prisma.environment.create({
    data: {
      name: "Atendimento Avulso",
      type: "AVULSO",
      ownerUserId: actor.user.id,
      createdById: actor.user.id,
      memberships: {
        create: { userId: actor.user.id, role: actor.user.professionalType === "ESTUDANTE" ? "ESTUDANTE" : "ADMIN" },
      },
    },
  });
  await audit({ action: "AMBIENTE_AVULSO_CRIADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: env.id, entityType: "Environment", entityId: env.id });
  return env;
}

export async function listEnvironments(actor: Actor) {
  await ensureAvulsoEnvironment(actor);
  const ms = await prisma.membership.findMany({
    where: { userId: actor.user.id, environment: { status: { in: ["ATIVO", "ARQUIVADO"] } } },
    include: { environment: { include: { _count: { select: { patients: true } } } } },
    orderBy: { environment: { name: "asc" } },
  });
  return ms.map((m) => ({
    id: m.environment.id,
    name: m.environment.name,
    type: m.environment.type,
    status: m.environment.status,
    institution: m.environment.institution,
    municipality: m.environment.municipality,
    uf: m.environment.uf,
    isTest: m.environment.isTest,
    role: m.role,
    patients: m.environment._count.patients,
    archivedAt: m.environment.archivedAt,
  }));
}

export async function createEnvironment(actor: Actor, raw: unknown) {
  if (actor.user.professionalType === "SECRETARIA" && !actor.user.isSystemAdmin)
    throw forbidden("Seu perfil não pode criar ambientes.");
  const data = clean(envInput.parse(raw));
  const env = await prisma.environment.create({
    data: {
      ...data,
      type: data.type as EnvironmentType,
      isTest: data.type === "TESTE",
      createdById: actor.user.id,
      memberships: { create: { userId: actor.user.id, role: "ADMIN" } },
    },
  });
  await audit({ action: "AMBIENTE_CRIADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: env.id, entityType: "Environment", entityId: env.id, ip: actor.ip, details: { tipo: env.type } });
  return env;
}

export async function getEnvironment(actor: Actor, id: string) {
  const ctx = await loadEnvContext(actor, id);
  return { ...ctx.env, role: ctx.role, caps: capsList(ctx) };
}

export async function updateEnvironment(actor: Actor, id: string, raw: unknown) {
  const ctx = await requireCap(actor, id, "env.manage");
  const data = clean(envInput.partial().parse(raw));
  if (ctx.env.type === "AVULSO") {
    delete (data as Record<string, unknown>).type;
    delete (data as Record<string, unknown>).name;
  }
  if (data.type && data.type !== ctx.env.type && (data.type === "TESTE" || ctx.env.type === "TESTE"))
    throw badRequest("Não é possível converter um ambiente em/para ambiente de teste.");
  const env = await prisma.environment.update({ where: { id }, data: { ...data, type: data.type as EnvironmentType | undefined } });
  await audit({ action: "AMBIENTE_CONFIGURADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: id, entityType: "Environment", entityId: id, ip: actor.ip, details: { campos: Object.keys(data) } });
  return env;
}

export async function archiveEnvironment(actor: Actor, id: string, archive: boolean) {
  const ctx = await loadEnvContext(actor, id);
  if (ctx.role !== "ADMIN") throw forbidden("Somente o administrador do ambiente pode arquivar.");
  if (ctx.env.type === "AVULSO") throw badRequest("O espaço de Atendimento Avulso não pode ser arquivado.");
  const env = await prisma.environment.update({
    where: { id },
    data: archive ? { status: "ARQUIVADO", archivedAt: new Date() } : { status: "ATIVO", archivedAt: null },
  });
  await audit({ action: archive ? "AMBIENTE_ARQUIVADO" : "AMBIENTE_REATIVADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: id, entityType: "Environment", entityId: id, ip: actor.ip });
  return env;
}

/** Verifica se há registros sujeitos à guarda legal (Lei 13.787/2018 e normas do CFM). */
export async function retentionCheck(environmentId: string) {
  const [patients, documents, results, vitals, diagnoses, attachments] = await Promise.all([
    prisma.patient.count({ where: { environmentId } }),
    prisma.clinicalDocument.count({ where: { environmentId, status: { not: "DESCARTADO" } } }),
    prisma.examResultEntry.count({ where: { environmentId } }),
    prisma.vitalSigns.count({ where: { environmentId } }),
    prisma.diagnosis.count({ where: { environmentId } }),
    prisma.attachment.count({ where: { environmentId } }),
  ]);
  const total = patients + documents + results + vitals + diagnoses + attachments;
  return { patients, documents, results, vitals, diagnoses, attachments, hasRecords: total > 0 };
}

/**
 * Exclusão com duas confirmações simples ("Tem certeza?" → Continuar; "Excluir definitivamente?" →
 * Excluir definitivamente). A retenção legal prevalece: ambiente real com registros não é excluído.
 */
export async function deleteEnvironment(actor: Actor, id: string, raw: unknown) {
  const body = z.object({ confirmacao1: z.literal(true), confirmacao2: z.literal(true) }).safeParse(raw);
  if (!body.success) throw badRequest("A exclusão exige as duas confirmações.");
  const ctx = await loadEnvContext(actor, id);
  if (ctx.role !== "ADMIN") throw forbidden("Somente o administrador do ambiente pode excluí-lo.");
  if (ctx.env.type === "AVULSO") throw badRequest("O espaço de Atendimento Avulso não pode ser excluído.");
  const r = await retentionCheck(id);
  if (!ctx.env.isTest && r.hasRecords) {
    await audit({ action: "AMBIENTE_EXCLUSAO_BLOQUEADA", userId: actor.user.id, userName: actor.user.fullName, environmentId: id, entityType: "Environment", entityId: id, ip: actor.ip, details: r });
    throw conflict(
      "Exclusão bloqueada: o ambiente possui registros clínicos sujeitos à retenção legal. Utilize o arquivamento. " +
        `(${r.patients} paciente(s), ${r.documents} documento(s), ${r.results} resultado(s))`,
    );
  }
  await prisma.$transaction(async (tx) => {
    if (ctx.env.isTest) {
      // Ambiente de teste com dados fictícios: limpeza permitida.
      await tx.clinicalDocument.deleteMany({ where: { environmentId: id } });
      const entries = await tx.examResultEntry.findMany({ where: { environmentId: id }, select: { id: true } });
      await tx.examResultRevision.deleteMany({ where: { entryId: { in: entries.map((e) => e.id) } } });
      await tx.examResultEntry.deleteMany({ where: { environmentId: id } });
      await tx.vitalSigns.deleteMany({ where: { environmentId: id } });
      await tx.diagnosis.deleteMany({ where: { environmentId: id } });
      await tx.allergy.deleteMany({ where: { environmentId: id } });
      await tx.appointment.deleteMany({ where: { environmentId: id } });
      await tx.attachment.updateMany({ where: { environmentId: id }, data: { deletedAt: new Date() } });
      await tx.patient.deleteMany({ where: { environmentId: id } });
    }
    await tx.environment.update({ where: { id }, data: { status: "EXCLUIDO", deletedAt: new Date() } });
  });
  await audit({ action: "AMBIENTE_EXCLUIDO", userId: actor.user.id, userName: actor.user.fullName, environmentId: id, entityType: "Environment", entityId: id, ip: actor.ip, details: { teste: ctx.env.isTest } });
  return { ok: true };
}

// ---------------- Membros ----------------

export async function listMembers(actor: Actor, id: string) {
  await requireCap(actor, id, "env.manage");
  const ms = await prisma.membership.findMany({ where: { environmentId: id }, include: { user: true }, orderBy: { createdAt: "asc" } });
  return ms.map((m) => ({
    id: m.id,
    userId: m.userId,
    username: m.user.username,
    fullName: m.user.fullName,
    professionalType: m.user.professionalType,
    role: m.role,
  }));
}

const roleEnum = z.enum(["ADMIN", "PROFISSIONAL", "ESTUDANTE", "SECRETARIA", "LEITURA"]);

export async function addMember(actor: Actor, id: string, raw: unknown) {
  const ctx = await requireCap(actor, id, "env.manage");
  if (ctx.env.type === "AVULSO") throw badRequest("O espaço de Atendimento Avulso é individual.");
  const { username, role } = z.object({ username: z.string().trim().min(1), role: roleEnum }).parse(raw);
  const user = await prisma.user.findUnique({ where: { username: username.toLowerCase() } });
  if (!user || !user.isActive) throw notFound("Usuário não encontrado.");
  if (user.professionalType === "ESTUDANTE" && (role === "PROFISSIONAL" || role === "ADMIN"))
    throw badRequest("Estudante/interno deve ser vinculado com o papel ESTUDANTE.");
  if (user.professionalType === "SECRETARIA" && role !== "SECRETARIA")
    throw badRequest("Usuário de secretaria deve ser vinculado com o papel SECRETARIA.");
  const m = await prisma.membership.upsert({
    where: { userId_environmentId: { userId: user.id, environmentId: id } },
    create: { userId: user.id, environmentId: id, role: role as MemberRole },
    update: { role: role as MemberRole },
  });
  await audit({ action: "MEMBRO_VINCULADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: id, entityType: "Membership", entityId: m.id, ip: actor.ip, details: { usuario: user.username, papel: role } });
  return m;
}

export async function removeMember(actor: Actor, id: string, membershipId: string) {
  await requireCap(actor, id, "env.manage");
  const m = await prisma.membership.findFirst({ where: { id: membershipId, environmentId: id } });
  if (!m) throw notFound();
  if (m.role === "ADMIN") {
    const admins = await prisma.membership.count({ where: { environmentId: id, role: "ADMIN" } });
    if (admins <= 1) throw badRequest("O ambiente precisa de ao menos um administrador.");
  }
  await prisma.membership.delete({ where: { id: m.id } });
  await audit({ action: "MEMBRO_REMOVIDO", userId: actor.user.id, userName: actor.user.fullName, environmentId: id, entityType: "Membership", entityId: m.id, ip: actor.ip });
  return { ok: true };
}
