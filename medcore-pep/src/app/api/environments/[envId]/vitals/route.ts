import { authed, body, qs } from "@/lib/api";
import { createVitals, listVitals } from "@/lib/services/clinical";
type P = { envId: string };
export const GET = authed<P>(async (actor, req, p) => listVitals(actor, p.envId, qs(req)));
export const POST = authed<P>(async (actor, req, p) => createVitals(actor, p.envId, await body(req)));
