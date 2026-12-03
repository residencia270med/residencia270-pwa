import { authed } from "@/lib/api";
import { removeAllergy } from "@/lib/services/patients";
export const DELETE = authed<{ envId: string; patientId: string; allergyId: string }>(async (actor, _r, p) => removeAllergy(actor, p.envId, p.patientId, p.allergyId));
