import { z } from "zod";
import { prisma } from "../db";
import { audit } from "../audit";
import { badRequest, conflict, forbidden, notFound } from "../errors";
import type { Actor } from "../auth/session";
import { hashPassword, passwordPolicyError, verifyPassword } from "../auth/password";
import { userSignEligibility } from "../authz";
import { nfc } from "../text";

export function userView(u: {
  id: string;
  username: string;
  fullName: string;
  email: string | null;
  isActive: boolean;
  isSystemAdmin: boolean;
  professionalType: string;
  councilType: string | null;
  councilNumber: string | null;
  councilUf: string | null;
  canSign: boolean;
  mustChangePassword: boolean;
}) {
  return {
    id: u.id,
    username: u.username,
    fullName: u.fullName,
    email: u.email,
    isActive: u.isActive,
    isSystemAdmin: u.isSystemAdmin,
    professionalType: u.professionalType,
    councilType: u.councilType,
    councilNumber: u.councilNumber,
    councilUf: u.councilUf,
    canSign: u.canSign,
    mustChangePassword: u.mustChangePassword,
  };
}

export function me(actor: Actor) {
  const elig = userSignEligibility(actor.user);
  return { ...userView(actor.user), signEligible: elig.ok, signBlockReason: elig.reason ?? null };
}

function requireSysAdmin(actor: Actor) {
  if (!actor.user.isSystemAdmin) throw forbidden("Somente o administrador do sistema.");
}

const userInput = z.object({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,40}$/, "Usuário: 3 a 40 caracteres (letras, números, . _ -)."),
  fullName: z.string().trim().min(3).max(200),
  email: z.string().trim().email().max(200).optional().nullable().or(z.literal("").transform(() => null)),
  professionalType: z.enum(["MEDICO", "ESTUDANTE", "ENFERMEIRO", "SECRETARIA", "OUTRO"]),
  councilType: z.string().trim().max(20).optional().nullable(),
  councilNumber: z.string().trim().max(30).optional().nullable(),
  councilUf: z.string().trim().max(2).optional().nullable(),
  canSign: z.boolean().optional(),
  isSystemAdmin: z.boolean().optional(),
  isActive: z.boolean().optional(),
  password: z.string().optional(),
});

export async function listUsers(actor: Actor) {
  requireSysAdmin(actor);
  const us = await prisma.user.findMany({ orderBy: { fullName: "asc" } });
  return us.map(userView);
}

export async function createUser(actor: Actor, raw: unknown) {
  requireSysAdmin(actor);
  const d = userInput.parse(raw);
  if (!d.password) throw badRequest("Defina a senha inicial.");
  const pe = passwordPolicyError(d.password);
  if (pe) throw badRequest(pe);
  if (await prisma.user.findUnique({ where: { username: d.username } })) throw conflict("Nome de usuário já existe.");
  const canSign = d.professionalType === "ESTUDANTE" || d.professionalType === "SECRETARIA" ? false : !!d.canSign;
  const u = await prisma.user.create({
    data: {
      username: d.username,
      fullName: nfc(d.fullName),
      email: d.email ?? null,
      professionalType: d.professionalType,
      councilType: d.councilType || null,
      councilNumber: d.councilNumber || null,
      councilUf: d.councilUf ? d.councilUf.toUpperCase() : null,
      canSign,
      isSystemAdmin: !!d.isSystemAdmin,
      passwordHash: await hashPassword(d.password),
      mustChangePassword: true,
    },
  });
  await audit({ action: "USUARIO_CRIADO", userId: actor.user.id, userName: actor.user.fullName, entityType: "User", entityId: u.id, ip: actor.ip, details: { usuario: u.username, tipo: u.professionalType } });
  return userView(u);
}

export async function updateUser(actor: Actor, id: string, raw: unknown) {
  requireSysAdmin(actor);
  const e = await prisma.user.findUnique({ where: { id } });
  if (!e) throw notFound();
  const d = userInput.partial().omit({ username: true }).parse(raw);
  if (id === actor.user.id && (d.isSystemAdmin === false || d.isActive === false))
    throw badRequest("Você não pode remover o próprio acesso administrativo.");
  const type = d.professionalType ?? e.professionalType;
  const data: Record<string, unknown> = {};
  for (const k of ["fullName", "email", "professionalType", "councilType", "councilNumber", "councilUf", "canSign", "isSystemAdmin", "isActive"] as const) {
    if (d[k] !== undefined) data[k] = typeof d[k] === "string" ? nfc(d[k] as string) || null : d[k];
  }
  if (type === "ESTUDANTE" || type === "SECRETARIA") data.canSign = false;
  if (d.password) {
    const pe = passwordPolicyError(d.password);
    if (pe) throw badRequest(pe);
    data.passwordHash = await hashPassword(d.password);
    data.mustChangePassword = true;
    data.failedLogins = 0;
    data.lockedUntil = null;
  }
  const u = await prisma.user.update({ where: { id }, data });
  if (d.isActive === false || d.password) await prisma.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
  await audit({ action: "USUARIO_ATUALIZADO", userId: actor.user.id, userName: actor.user.fullName, entityType: "User", entityId: id, ip: actor.ip, details: { campos: Object.keys(data).filter((k) => k !== "passwordHash"), senhaRedefinida: !!d.password } });
  return userView(u);
}

export async function updateOwnProfile(actor: Actor, raw: unknown) {
  const d = z
    .object({
      fullName: z.string().trim().min(3).max(200).optional(),
      email: z.string().trim().email().optional().nullable().or(z.literal("").transform(() => null)),
      councilType: z.string().trim().max(20).optional().nullable(),
      councilNumber: z.string().trim().max(30).optional().nullable(),
      councilUf: z.string().trim().max(2).optional().nullable(),
    })
    .parse(raw);
  const data: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(d)) if (v !== undefined) data[k] = typeof v === "string" ? nfc(v) || null : v;
  // Alterar o conselho exige nova conferência da habilitação para assinar.
  if ((d.councilNumber !== undefined && d.councilNumber !== actor.user.councilNumber) || (d.councilUf !== undefined && d.councilUf !== actor.user.councilUf)) {
    if (!actor.user.isSystemAdmin) data.canSign = false;
  }
  const u = await prisma.user.update({ where: { id: actor.user.id }, data });
  await audit({ action: "PERFIL_ATUALIZADO", userId: actor.user.id, userName: u.fullName, entityType: "User", entityId: u.id, ip: actor.ip, details: { campos: Object.keys(data) } });
  return userView(u);
}

export async function changeOwnPassword(actor: Actor, raw: unknown) {
  const d = z.object({ current: z.string().min(1), next: z.string() }).parse(raw);
  if (!(await verifyPassword(actor.user.passwordHash, d.current))) throw badRequest("Senha atual incorreta.");
  const pe = passwordPolicyError(d.next);
  if (pe) throw badRequest(pe);
  if (d.current === d.next) throw badRequest("A nova senha deve ser diferente da atual.");
  await prisma.user.update({ where: { id: actor.user.id }, data: { passwordHash: await hashPassword(d.next), mustChangePassword: false } });
  await prisma.session.updateMany({ where: { userId: actor.user.id, revokedAt: null, NOT: { id: actor.sessionId } }, data: { revokedAt: new Date() } });
  await audit({ action: "SENHA_ALTERADA", userId: actor.user.id, userName: actor.user.fullName, ip: actor.ip });
  return { ok: true };
}

export async function listAudit(actor: Actor, envId?: string) {
  if (!actor.user.isSystemAdmin) {
    if (!envId) throw forbidden();
    const m = await prisma.membership.findUnique({ where: { userId_environmentId: { userId: actor.user.id, environmentId: envId } } });
    if (!m || m.role !== "ADMIN") throw forbidden();
  }
  return prisma.auditEvent.findMany({ where: envId ? { environmentId: envId } : {}, orderBy: { at: "desc" }, take: 300 });
}

/** Troca o nome de usuário (login) da própria conta. Exige a senha atual. */
export async function changeOwnUsername(actor: Actor, raw: unknown) {
  const d = z.object({
    password: z.string().min(1),
    username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,40}$/, "Usuário: 3 a 40 caracteres (letras, números, . _ -)."),
  }).parse(raw);
  if (!(await verifyPassword(actor.user.passwordHash, d.password))) throw badRequest("Senha atual incorreta.");
  if (d.username === actor.user.username) throw badRequest("Este já é o seu usuário.");
  if (await prisma.user.findUnique({ where: { username: d.username } })) throw conflict("Este nome de usuário já está em uso.");
  await prisma.user.update({ where: { id: actor.user.id }, data: { username: d.username } });
  await audit({ action: "USUARIO_LOGIN_ALTERADO", userId: actor.user.id, userName: actor.user.fullName, ip: actor.ip, details: { de: actor.user.username, para: d.username } });
  return { ok: true, username: d.username };
}
