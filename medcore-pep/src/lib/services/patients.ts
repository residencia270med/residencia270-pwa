import { z } from "zod";
import { prisma } from "../db";
import { audit } from "../audit";
import { badRequest, conflict, notFound } from "../errors";
import type { Actor } from "../auth/session";
import { requireCap } from "../authz";
import { formatAge, formatProntuario, isValidCpf, nfc, onlyDigits, parseDateOnly, searchKey } from "../text";

const optStr = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? nfc(v) : null));

const patientInput = z.object({
  fullName: z.string().trim().min(3, "Informe o nome completo.").max(200),
  socialName: optStr(200),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data de nascimento inválida."),
  sex: z.enum(["F", "M", "I"]).optional().nullable(),
  cpf: z.string().optional().nullable(),
  municipality: optStr(120),
  uf: z.string().trim().max(2).optional().nullable().transform((v) => (v ? v.toUpperCase() : null)),
  address: optStr(300),
  phone: optStr(40),
  notes: optStr(2000),
  motherName: optStr(200),
  cns: z.string().optional().nullable().transform((v) => (v && v.replace(/\D/g, "") ? v.replace(/\D/g, "").slice(0, 15) : null)),
  legalRepName: optStr(200),
  legalRepRelation: optStr(60),
  legalRepCpf: z.string().optional().nullable().transform((v) => (v && v.replace(/\D/g, "") ? v.replace(/\D/g, "").slice(0, 11) : null)),
  /** Confirmação explícita quando há homônimo com a mesma data de nascimento. */
  confirmHomonym: z.boolean().optional(),
});

function normalizeCpf(raw?: string | null): string | null {
  if (!raw || !raw.trim()) return null;
  const d = onlyDigits(raw);
  if (!isValidCpf(d)) throw badRequest("CPF inválido.");
  return d;
}

function validBirth(s: string): Date {
  const d = parseDateOnly(s);
  if (d.getTime() > Date.now()) throw badRequest("Data de nascimento no futuro.");
  if (d.getUTCFullYear() < 1880) throw badRequest("Data de nascimento inválida.");
  return d;
}

export function patientView(p: {
  id: string;
  recordNumber?: number | null;
  fullName: string;
  socialName: string | null;
  birthDate: Date;
  sex: string | null;
  cpf: string | null;
  municipality: string | null;
  uf: string | null;
  address: string | null;
  phone: string | null;
  notes: string | null;
  motherName?: string | null;
  cns?: string | null;
  legalRepName?: string | null;
  legalRepRelation?: string | null;
  legalRepCpf?: string | null;
  createdAt: Date;
}) {
  return {
    id: p.id,
    recordNumber: p.recordNumber ?? null,
    prontuario: formatProntuario(p),
    fullName: p.fullName,
    socialName: p.socialName,
    birthDate: p.birthDate.toISOString().slice(0, 10),
    age: formatAge(p.birthDate),
    sex: p.sex,
    cpf: p.cpf,
    municipality: p.municipality,
    uf: p.uf,
    address: p.address,
    phone: p.phone,
    notes: p.notes,
    motherName: p.motherName ?? null,
    cns: p.cns ?? null,
    legalRepName: p.legalRepName ?? null,
    legalRepRelation: p.legalRepRelation ?? null,
    legalRepCpf: p.legalRepCpf ?? null,
    createdAt: p.createdAt,
  };
}

/** Busca por nome (sem acento, parcial, ordem livre das palavras) ou CPF. */
export async function searchPatients(actor: Actor, envId: string, q: string, limit = 30) {
  await requireCap(actor, envId, "patient.read");
  const query = (q || "").trim();
  const digits = onlyDigits(query);
  let where;
  if (digits.length >= 3 && digits.length === query.replace(/[.\-\s]/g, "").length) {
    // Dígitos: CPF (início) ou número de prontuário exato (ex.: 12 ou 000012).
    const n = digits.length <= 9 ? Number(digits) : NaN;
    where = { environmentId: envId, OR: [{ cpf: { startsWith: digits } }, ...(Number.isFinite(n) && n > 0 ? [{ recordNumber: n }] : [])] };
  } else if (/^\d{1,2}$/.test(query)) {
    where = { environmentId: envId, recordNumber: Number(query) };
  } else {
    const terms = searchKey(query).split(" ").filter(Boolean);
    where = { environmentId: envId, AND: terms.map((t) => ({ normalizedName: { contains: t } })) };
  }
  const rows = await prisma.patient.findMany({ where, orderBy: { normalizedName: "asc" }, take: Math.min(limit, 100) });
  return rows.map(patientView);
}

export async function getPatient(actor: Actor, envId: string, id: string) {
  const ctx = await requireCap(actor, envId, "patient.read");
  const p = await prisma.patient.findFirst({ where: { id, environmentId: envId } });
  if (!p) throw notFound("Paciente não encontrado.");
  const allergies = ctx.caps.has("clinical.read")
    ? await prisma.allergy.findMany({ where: { patientId: id, environmentId: envId, deletedAt: null }, orderBy: { createdAt: "asc" } })
    : [];
  return { ...patientView(p), allergies: allergies.map((a) => ({ id: a.id, substance: a.substance, reaction: a.reaction, severity: a.severity })) };
}

export async function createPatient(actor: Actor, envId: string, raw: unknown) {
  await requireCap(actor, envId, "patient.write");
  const data = patientInput.parse(raw);
  const cpf = normalizeCpf(data.cpf);
  const birth = validBirth(data.birthDate);
  const fullName = nfc(data.fullName).replace(/\s+/g, " ");
  const normalizedName = searchKey(fullName);
  if (cpf) {
    const dup = await prisma.patient.findFirst({ where: { environmentId: envId, cpf } });
    if (dup) throw conflict("Já existe paciente com este CPF neste ambiente.");
  }
  if (!data.confirmHomonym) {
    const homonyms = await prisma.patient.findMany({ where: { environmentId: envId, normalizedName, birthDate: birth } });
    if (homonyms.length) {
      const e = conflict("Existe paciente com o mesmo nome e data de nascimento. Confirme se não é o mesmo paciente.");
      e.code = "HOMONIMO";
      throw e;
    }
  }
  const p = await prisma.$transaction(async (tx) => {
    // Número de prontuário sequencial por ambiente (incremento atômico).
    const { patientSeq } = await tx.environment.update({ where: { id: envId }, data: { patientSeq: { increment: 1 } }, select: { patientSeq: true } });
    return tx.patient.create({
    data: {
      environmentId: envId,
      recordNumber: patientSeq,
      fullName,
      normalizedName,
      socialName: data.socialName,
      birthDate: birth,
      sex: data.sex ?? null,
      cpf,
      municipality: data.municipality,
      uf: data.uf,
      address: data.address,
      phone: data.phone,
      notes: data.notes,
      motherName: data.motherName,
      cns: data.cns,
      legalRepName: data.legalRepName,
      legalRepRelation: data.legalRepRelation,
      legalRepCpf: data.legalRepCpf,
      createdById: actor.user.id,
    },
    });
  });
  await audit({ action: "PACIENTE_CRIADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "Patient", entityId: p.id, ip: actor.ip });
  return patientView(p);
}

export async function updatePatient(actor: Actor, envId: string, id: string, raw: unknown) {
  await requireCap(actor, envId, "patient.write");
  const existing = await prisma.patient.findFirst({ where: { id, environmentId: envId } });
  if (!existing) throw notFound("Paciente não encontrado.");
  const data = patientInput.partial().parse(raw);
  const upd: Record<string, unknown> = {};
  if (data.fullName !== undefined) {
    upd.fullName = nfc(data.fullName).replace(/\s+/g, " ");
    upd.normalizedName = searchKey(upd.fullName as string);
  }
  if (data.birthDate !== undefined) upd.birthDate = validBirth(data.birthDate);
  if (data.cpf !== undefined) {
    const cpf = normalizeCpf(data.cpf);
    if (cpf && cpf !== existing.cpf) {
      const dup = await prisma.patient.findFirst({ where: { environmentId: envId, cpf, NOT: { id } } });
      if (dup) throw conflict("Já existe paciente com este CPF neste ambiente.");
    }
    upd.cpf = cpf;
  }
  for (const k of ["socialName", "sex", "municipality", "uf", "address", "phone", "notes", "motherName", "cns", "legalRepName", "legalRepRelation", "legalRepCpf"] as const) {
    if (data[k] !== undefined) upd[k] = data[k];
  }
  const p = await prisma.patient.update({ where: { id }, data: upd });
  await audit({ action: "PACIENTE_ATUALIZADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "Patient", entityId: id, ip: actor.ip, details: { campos: Object.keys(upd) } });
  return patientView(p);
}

// ---------------- Alergias ----------------

export async function addAllergy(actor: Actor, envId: string, patientId: string, raw: unknown) {
  await requireCap(actor, envId, "clinical.write");
  const p = await prisma.patient.findFirst({ where: { id: patientId, environmentId: envId } });
  if (!p) throw notFound("Paciente não encontrado.");
  const d = z
    .object({ substance: z.string().trim().min(2).max(200), reaction: optStr(300), severity: optStr(60) })
    .parse(raw);
  const a = await prisma.allergy.create({
    data: { environmentId: envId, patientId, substance: nfc(d.substance), reaction: d.reaction, severity: d.severity, authorId: actor.user.id, authorName: actor.user.fullName },
  });
  await audit({ action: "ALERGIA_REGISTRADA", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "Allergy", entityId: a.id, ip: actor.ip });
  return a;
}

/** Inativação lógica (não apaga): mantém histórico. */
export async function removeAllergy(actor: Actor, envId: string, patientId: string, allergyId: string) {
  await requireCap(actor, envId, "clinical.write");
  const a = await prisma.allergy.findFirst({ where: { id: allergyId, patientId, environmentId: envId, deletedAt: null } });
  if (!a) throw notFound();
  await prisma.allergy.update({ where: { id: a.id }, data: { deletedAt: new Date() } });
  await audit({ action: "ALERGIA_INATIVADA", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "Allergy", entityId: a.id, ip: actor.ip });
  return { ok: true };
}
