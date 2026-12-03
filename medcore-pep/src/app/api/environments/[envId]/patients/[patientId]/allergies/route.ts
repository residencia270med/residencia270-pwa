import { authed, body } from "@/lib/api";
import { addAllergy } from "@/lib/services/patients";
export const POST = authed<{ envId: string; patientId: string }>(async (actor, req, p) => addAllergy(actor, p.envId, p.patientId, await body(req)));
