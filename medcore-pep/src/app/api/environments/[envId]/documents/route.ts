import { authed, body, qs } from "@/lib/api";
import { createDocument, listDocuments } from "@/lib/services/documents";
type P = { envId: string };
export const GET = authed<P>(async (actor, req, p) => listDocuments(actor, p.envId, qs(req)));
export const POST = authed<P>(async (actor, req, p) => createDocument(actor, p.envId, await body(req)));
