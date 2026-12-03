import { authed, body } from "@/lib/api";
import { addMember, listMembers } from "@/lib/services/environments";
type P = { envId: string };
export const GET = authed<P>(async (actor, _r, p) => listMembers(actor, p.envId));
export const POST = authed<P>(async (actor, req, p) => addMember(actor, p.envId, await body(req)));
