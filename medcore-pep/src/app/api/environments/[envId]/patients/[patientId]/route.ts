import { authed, body } from "@/lib/api";
import { getPatient, updatePatient } from "@/lib/services/patients";
type P = { envId: string; patientId: string };
export const GET = authed<P>(async (actor, _r, p) => getPatient(actor, p.envId, p.patientId));
export const PATCH = authed<P>(async (actor, req, p) => updatePatient(actor, p.envId, p.patientId, await body(req)));
