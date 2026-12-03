import { NextResponse } from "next/server";
import { z } from "zod";
import { body, clientIp, publicRoute } from "@/lib/api";
import { SESSION_COOKIE, login } from "@/lib/auth/session";
import { me } from "@/lib/services/users";

export const POST = publicRoute(async (req) => {
  const d = z.object({ username: z.string().min(1, "Informe o usuário."), password: z.string().min(1, "Informe a senha.") }).parse(await body(req));
  const r = await login(d.username, d.password, clientIp(req), req.headers.get("user-agent"));
  const res = NextResponse.json({ user: me({ user: r.user, sessionId: r.sessionId }) });
  res.cookies.set(SESSION_COOKIE, r.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: Number(process.env.SESSION_MAX_HOURS || 12) * 3600,
  });
  return res;
});
