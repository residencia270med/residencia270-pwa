import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { AppError } from "./errors";
import { SESSION_COOKIE, requireActor, type Actor } from "./auth/session";

export function clientIp(req: NextRequest): string | null {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || null;
}

/** Proteção CSRF: requisições que alteram dados precisam vir da mesma origem. */
function checkOrigin(req: NextRequest) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return;
  const origin = req.headers.get("origin");
  const allowed = new Set([new URL(req.url).origin, process.env.APP_ORIGIN].filter(Boolean));
  const host = req.headers.get("host");
  if (host) {
    allowed.add(`http://${host}`);
    allowed.add(`https://${host}`);
  }
  if (!origin || !allowed.has(origin)) throw new AppError(403, "Origem da requisição não permitida.", "ORIGEM");
}

export function errorResponse(e: unknown) {
  if (e instanceof AppError) return NextResponse.json({ error: e.message, code: e.code }, { status: e.status });
  if (e instanceof ZodError) return NextResponse.json({ error: e.issues[0]?.message || "Dados inválidos.", code: "VALIDACAO" }, { status: 400 });
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
    return NextResponse.json({ error: "Registro duplicado.", code: "DUPLICADO" }, { status: 409 });
  const msg = e instanceof Error ? e.message : String(e);
  if (msg.includes("MEDCORE:")) return NextResponse.json({ error: msg.slice(msg.indexOf("MEDCORE:") + 9).split("\n")[0], code: "INTEGRIDADE" }, { status: 409 });
  console.error("[MEDCORE] erro interno:", e instanceof Error ? e.stack : e);
  return NextResponse.json({ error: "Erro interno. A operação não foi concluída.", code: "ERRO_INTERNO" }, { status: 500 });
}

type Ctx<P> = { params: Promise<P> };

/** Rota autenticada: resolve a sessão, valida origem e converte erros em JSON. */
export function authed<P = Record<string, string>>(fn: (actor: Actor, req: NextRequest, params: P) => Promise<unknown>) {
  return async (req: NextRequest, ctx: Ctx<P>) => {
    try {
      checkOrigin(req);
      const actor = await requireActor(req.cookies.get(SESSION_COOKIE)?.value, clientIp(req));
      const path = new URL(req.url).pathname;
      if (actor.user.mustChangePassword && !["/api/auth/me", "/api/auth/logout", "/api/me/password"].includes(path))
        throw new AppError(403, "Troque a senha provisória antes de continuar.", "TROCA_SENHA");
      const result = await fn(actor, req, (await ctx.params) as P);
      if (result instanceof Response) return result;
      return NextResponse.json(result ?? { ok: true });
    } catch (e) {
      return errorResponse(e);
    }
  };
}

export function publicRoute<P = Record<string, string>>(fn: (req: NextRequest, params: P) => Promise<unknown>) {
  return async (req: NextRequest, ctx: Ctx<P>) => {
    try {
      checkOrigin(req);
      const result = await fn(req, (await ctx.params) as P);
      if (result instanceof Response) return result;
      return NextResponse.json(result ?? { ok: true });
    } catch (e) {
      return errorResponse(e);
    }
  };
}

export async function body(req: NextRequest): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new AppError(400, "Corpo da requisição inválido.", "VALIDACAO");
  }
}

export function qs(req: NextRequest): Record<string, string> {
  return Object.fromEntries(new URL(req.url).searchParams.entries());
}
