import { authed, body, qs } from "@/lib/api";
import { createResult, listResults } from "@/lib/services/clinical";
type P = { envId: string };
export const GET = authed<P>(async (actor, req, p) => listResults(actor, p.envId, qs(req)));
export const POST = authed<P>(async (actor, req, p) => createResult(actor, p.envId, await body(req)));
