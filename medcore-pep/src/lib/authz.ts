import type { Environment, MemberRole, User } from "@prisma/client";
import { prisma } from "./db";
import { forbidden, notFound } from "./errors";
import type { Actor } from "./auth/session";

export type Capability =
  | "patient.read"
  | "patient.write"
  | "clinical.read"
  | "clinical.write"
  | "clinical.sign"
  | "agenda.read"
  | "agenda.write"
  | "env.manage";

const ROLE_CAPS: Record<MemberRole, Capability[]> = {
  ADMIN: ["patient.read", "patient.write", "clinical.read", "clinical.write", "clinical.sign", "agenda.read", "agenda.write", "env.manage"],
  PROFISSIONAL: ["patient.read", "patient.write", "clinical.read", "clinical.write", "clinical.sign", "agenda.read", "agenda.write"],
  ESTUDANTE: ["patient.read", "patient.write", "clinical.read", "clinical.write", "agenda.read"],
  SECRETARIA: ["patient.read", "patient.write", "agenda.read", "agenda.write"],
  LEITURA: ["patient.read", "clinical.read", "agenda.read"],
};

const WRITE_CAPS: Capability[] = ["patient.write", "clinical.write", "clinical.sign", "agenda.write"];

/** Pode o usuário, pela habilitação profissional, fechar e assinar? (independe do ambiente) */
export function userSignEligibility(user: User): { ok: boolean; reason?: string } {
  if (user.professionalType === "ESTUDANTE")
    return { ok: false, reason: "Estudante/interno não pode fechar e assinar autonomamente. Solicite ao profissional responsável." };
  if (!user.canSign) return { ok: false, reason: "Seu usuário não está habilitado para fechar e assinar. Procure o administrador." };
  if (!user.councilNumber || !user.councilType)
    return { ok: false, reason: "Cadastre o número do conselho profissional antes de assinar." };
  return { ok: true };
}

export type EnvContext = { env: Environment; role: MemberRole; caps: Set<Capability> };

export async function loadEnvContext(actor: Actor, environmentId: string): Promise<EnvContext> {
  if (!/^[0-9a-f-]{36}$/i.test(environmentId)) throw notFound("Ambiente não encontrado.");
  const m = await prisma.membership.findUnique({
    where: { userId_environmentId: { userId: actor.user.id, environmentId } },
    include: { environment: true },
  });
  if (!m || m.environment.status === "EXCLUIDO") throw notFound("Ambiente não encontrado.");
  let caps = new Set(ROLE_CAPS[m.role]);
  if (m.role === "ADMIN" && actor.user.professionalType === "SECRETARIA") {
    caps = new Set(["patient.read", "patient.write", "agenda.read", "agenda.write", "env.manage"] as Capability[]);
  }
  if (m.role === "ADMIN" && actor.user.professionalType === "ESTUDANTE") caps.delete("clinical.sign");
  if (m.environment.status === "ARQUIVADO") for (const c of WRITE_CAPS) caps.delete(c);
  if (!m.environment.agendaEnabled) {
    caps.delete("agenda.read");
    caps.delete("agenda.write");
  }
  return { env: m.environment, role: m.role, caps };
}

export async function requireCap(actor: Actor, environmentId: string, cap: Capability): Promise<EnvContext> {
  const ctx = await loadEnvContext(actor, environmentId);
  if (!ctx.caps.has(cap)) {
    if (ctx.env.status === "ARQUIVADO" && WRITE_CAPS.includes(cap))
      throw forbidden("Ambiente arquivado: somente consulta.");
    throw forbidden();
  }
  return ctx;
}

export function capsList(ctx: EnvContext): Capability[] {
  return [...ctx.caps];
}
