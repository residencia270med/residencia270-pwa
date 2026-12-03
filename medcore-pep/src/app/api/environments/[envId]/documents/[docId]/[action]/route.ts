import { authed, body } from "@/lib/api";
import { notFound } from "@/lib/errors";
import { cancelDocument, closeDocument, copyDocument, discardDraft, retifyDocument } from "@/lib/services/documents";
type P = { envId: string; docId: string; action: string };
export const POST = authed<P>(async (actor, req, p) => {
  switch (p.action) {
    case "copy":
      return copyDocument(actor, p.envId, p.docId);
    case "close":
      return closeDocument(actor, p.envId, p.docId, await body(req));
    case "cancel":
      return cancelDocument(actor, p.envId, p.docId, await body(req));
    case "discard":
      return discardDraft(actor, p.envId, p.docId);
    case "retify":
      return retifyDocument(actor, p.envId, p.docId, await body(req));
    default:
      throw notFound("Ação inexistente.");
  }
});
