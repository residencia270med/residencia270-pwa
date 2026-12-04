import { authed, body } from "@/lib/api";
import { generateRecoveryCode } from "@/lib/auth/recovery";
export const POST = authed(async (actor, req) => generateRecoveryCode(actor, await body(req)));
