import { authed } from "@/lib/api";
import { resolveResetRequest } from "@/lib/auth/recovery";
export const POST = authed<{ id: string }>(async (actor, _r, p) => resolveResetRequest(actor, p.id));
