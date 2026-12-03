import { NextResponse } from "next/server";
import { authed } from "@/lib/api";
import { SESSION_COOKIE, logout } from "@/lib/auth/session";

export const POST = authed(async (actor) => {
  await logout(actor);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
});
