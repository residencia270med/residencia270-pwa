import { authed, qs } from "@/lib/api";
import { searchAvulsos } from "@/lib/services/documents";
export const GET = authed<{ envId: string }>(async (actor, req, p) => searchAvulsos(actor, p.envId, qs(req).q || ""));
