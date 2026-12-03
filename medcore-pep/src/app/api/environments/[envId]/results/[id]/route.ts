import { authed, body } from "@/lib/api";
import { removeResult, updateResult } from "@/lib/services/clinical";
type P = { envId: string; id: string };
export const PUT = authed<P>(async (actor, req, p) => updateResult(actor, p.envId, p.id, await body(req)));
export const DELETE = authed<P>(async (actor, _r, p) => removeResult(actor, p.envId, p.id));
