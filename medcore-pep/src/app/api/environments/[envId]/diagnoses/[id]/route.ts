import { authed, body } from "@/lib/api";
import { updateDiagnosis } from "@/lib/services/clinical";
export const PATCH = authed<{ envId: string; id: string }>(async (actor, req, p) => updateDiagnosis(actor, p.envId, p.id, await body(req)));
