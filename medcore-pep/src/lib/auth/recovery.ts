import { randomBytes, randomInt } from "node:crypto";
import { z } from "zod";
import { prisma } from "../db";
import { audit } from "../audit";
import { AppError, badRequest, forbidden, notFound } from "../errors";
import { hashPassword, passwordPolicyError, verifyPassword } from "./password";
import type { Actor } from "./session";

// Recuperação de senha sem serviço externo:
// 1) código de recuperação pessoal (gerado pelo usuário, uso único, guardado só o hash);
// 2) pedido ao administrador, que gera uma senha provisória (troca obrigatória no acesso).

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function code(len: number) {
  let s = "";
  for (let i = 0; i < len; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}
const normCode = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, "");

export async function generateRecoveryCode(actor: Actor, raw: unknown) {
  const { password } = z.object({ password: z.string().min(1, "Informe sua senha atual.") }).parse(raw);
  if (!(await verifyPassword(actor.user.passwordHash, password))) throw badRequest("Senha atual incorreta.");
  const c = code(16);
  await prisma.user.update({ where: { id: actor.user.id }, data: { recoveryCodeHash: await hashPassword(c) } });
  await audit({ action: "CODIGO_RECUPERACAO_GERADO", userId: actor.user.id, userName: actor.user.fullName, ip: actor.ip });
  return { code: c.match(/.{4}/g)!.join("-") };
}

export async function resetWithRecoveryCode(raw: unknown, ip?: string | null) {
  const d = z.object({ username: z.string().trim().min(1), code: z.string().min(1), password: z.string() }).parse(raw);
  const generic = new AppError(400, "Usuário ou código de recuperação inválidos.", "RECUPERACAO_INVALIDA");
  const user = await prisma.user.findUnique({ where: { username: d.username.toLowerCase() } });
  if (!user || !user.isActive || !user.recoveryCodeHash) {
    await audit({ action: "RECUPERACAO_FALHA", ip });
    throw generic;
  }
  if (user.lockedUntil && user.lockedUntil > new Date())
    throw new AppError(423, "Acesso temporariamente bloqueado por tentativas inválidas. Tente novamente em alguns minutos.", "BLOQUEADO");
  if (!(await verifyPassword(user.recoveryCodeHash, normCode(d.code)))) {
    const fails = user.failedLogins + 1;
    await prisma.user.update({ where: { id: user.id }, data: { failedLogins: fails >= 5 ? 0 : fails, lockedUntil: fails >= 5 ? new Date(Date.now() + 15 * 60_000) : null } });
    await audit({ action: "RECUPERACAO_FALHA", userId: user.id, userName: user.fullName, ip });
    throw generic;
  }
  const pe = passwordPolicyError(d.password);
  if (pe) throw badRequest(pe);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(d.password), recoveryCodeHash: null, mustChangePassword: false, failedLogins: 0, lockedUntil: null },
  });
  await prisma.session.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } });
  await audit({ action: "SENHA_RECUPERADA_COM_CODIGO", userId: user.id, userName: user.fullName, ip });
  return { ok: true };
}

/** Resposta sempre igual, exista ou não o usuário (não revela cadastros). */
export async function requestAdminReset(raw: unknown, ip?: string | null) {
  const { username } = z.object({ username: z.string().trim().min(1, "Informe o usuário.") }).parse(raw);
  const user = await prisma.user.findUnique({ where: { username: username.toLowerCase() } });
  if (user && user.isActive) {
    const recent = await prisma.passwordResetRequest.findFirst({ where: { userId: user.id, resolvedAt: null, createdAt: { gt: new Date(Date.now() - 10 * 60_000) } } });
    if (!recent) {
      await prisma.passwordResetRequest.create({ data: { userId: user.id, ip: ip ?? null } });
      await audit({ action: "REDEFINICAO_SOLICITADA", userId: user.id, userName: user.fullName, ip });
    }
  }
  return { ok: true };
}

export async function listResetRequests(actor: Actor) {
  if (!actor.user.isSystemAdmin) throw forbidden();
  const rs = await prisma.passwordResetRequest.findMany({ where: { resolvedAt: null }, orderBy: { createdAt: "desc" } });
  const users = await prisma.user.findMany({ where: { id: { in: rs.map((r) => r.userId) } } });
  return rs.map((r) => {
    const u = users.find((x) => x.id === r.userId);
    return { id: r.id, createdAt: r.createdAt, username: u?.username, fullName: u?.fullName };
  });
}

export async function resolveResetRequest(actor: Actor, id: string) {
  if (!actor.user.isSystemAdmin) throw forbidden();
  const r = await prisma.passwordResetRequest.findFirst({ where: { id, resolvedAt: null } });
  if (!r) throw notFound("Pedido não encontrado ou já atendido.");
  const temp = `${code(4)}-${code(4)}-${randomBytes(1)[0] % 90 + 10}`;
  await prisma.user.update({ where: { id: r.userId }, data: { passwordHash: await hashPassword(temp), mustChangePassword: true, failedLogins: 0, lockedUntil: null } });
  await prisma.session.updateMany({ where: { userId: r.userId, revokedAt: null }, data: { revokedAt: new Date() } });
  await prisma.passwordResetRequest.updateMany({ where: { userId: r.userId, resolvedAt: null }, data: { resolvedAt: new Date(), resolvedById: actor.user.id } });
  await audit({ action: "SENHA_PROVISORIA_GERADA", userId: actor.user.id, userName: actor.user.fullName, entityType: "User", entityId: r.userId, ip: actor.ip });
  return { provisionalPassword: temp };
}
