import { authed, body } from "@/lib/api";
import { getDocument, saveDocument } from "@/lib/services/documents";
type P = { envId: string; docId: string };
export const GET = authed<P>(async (actor, _r, p) => getDocument(actor, p.envId, p.docId));
export const PUT = authed<P>(async (actor, req, p) => saveDocument(actor, p.envId, p.docId, await body(req)));
