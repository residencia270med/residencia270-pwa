import { createHash, randomBytes } from "node:crypto";
import type { User } from "@prisma/client";
import { prisma } from "../db";
import { AppError, unauthorized } from "../errors";
import { verifyPassword } from "./password";
import { audit } from "../audit";

export const SESSION_COOKIE = "medcore_session";
const IDLE_MIN = Number(process.env.SESSION_IDLE_MINUTES || 30);
const MAX_HOURS = Number(process.env.SESSION_MAX_HOURS || 12);
const MAX_FAILS = 5;
const LOCK_MIN = 15;

export type Actor = {
  user: User;
  sessionId: string;
  ip?: string | null;
};

function sha256(s: string) {
  return createHash("sha256").update(s).digest("hex");
}

export async function login(username: string, password: string, ip?: string | null, userAgent?: string | null) {
  const uname = username.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { username: uname } });
  const generic = new AppError(401, "Usuário ou senha inválidos.", "LOGIN_INVALIDO");
  if (!user || !user.isActive) {
    await audit({ action: "LOGIN_FALHA", ip, details: { motivo: "usuario_inexistente_ou_inativo" } });
    throw generic;
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    await audit({ action: "LOGIN_BLOQUEADO", userId: user.id, userName: user.fullName, ip });
    throw new AppError(423, "Acesso temporariamente bloqueado por tentativas inválidas. Tente novamente em alguns minutos.", "BLOQUEADO");
  }
  const ok = await verifyPassword(user.passwordHash, password);
  if (!ok) {
    const fails = user.failedLogins + 1;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLogins: fails >= MAX_FAILS ? 0 : fails,
        lockedUntil: fails >= MAX_FAILS ? new Date(Date.now() + LOCK_MIN * 60_000) : null,
      },
    });
    await audit({ action: "LOGIN_FALHA", userId: user.id, userName: user.fullName, ip });
    throw generic;
  }
  await prisma.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null } });
  const token = randomBytes(32).toString("base64url");
  const session = await prisma.session.create({
    data: {
      tokenHash: sha256(token),
      userId: user.id,
      expiresAt: new Date(Date.now() + MAX_HOURS * 3600_000),
      ip: ip ?? null,
      userAgent: userAgent?.slice(0, 300) ?? null,
    },
  });
  await audit({ action: "LOGIN", userId: user.id, userName: user.fullName, ip, entityType: "Session", entityId: session.id });
  return { token, user, sessionId: session.id };
}

/** Valida o token, aplica expiração absoluta e por inatividade e renova lastSeenAt. */
export async function resolveSession(token: string | undefined | null, ip?: string | null): Promise<Actor | null> {
  if (!token) return null;
  const s = await prisma.session.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  if (!s || s.revokedAt) return null;
  const now = Date.now();
  if (s.expiresAt.getTime() < now || s.lastSeenAt.getTime() + IDLE_MIN * 60_000 < now || !s.user.isActive) {
    if (!s.revokedAt) await prisma.session.update({ where: { id: s.id }, data: { revokedAt: new Date() } });
    return null;
  }
  // Evita escrita a cada requisição: renova no máximo a cada 30 s.
  if (now - s.lastSeenAt.getTime() > 30_000) {
    await prisma.session.update({ where: { id: s.id }, data: { lastSeenAt: new Date() } });
  }
  return { user: s.user, sessionId: s.id, ip };
}

export async function requireActor(token: string | undefined | null, ip?: string | null): Promise<Actor> {
  const a = await resolveSession(token, ip);
  if (!a) throw unauthorized();
  return a;
}

export async function logout(actor: Actor) {
  await prisma.session.update({ where: { id: actor.sessionId }, data: { revokedAt: new Date() } });
  await audit({ action: "LOGOUT", userId: actor.user.id, userName: actor.user.fullName, ip: actor.ip });
}

export const sessionIdleMinutes = IDLE_MIN;
