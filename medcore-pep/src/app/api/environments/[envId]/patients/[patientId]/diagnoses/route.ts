import { authed, body } from "@/lib/api";
import { createDiagnosis, listDiagnoses } from "@/lib/services/clinical";
type P = { envId: string; patientId: string };
export const GET = authed<P>(async (actor, _r, p) => listDiagnoses(actor, p.envId, p.patientId));
export const POST = authed<P>(async (actor, req, p) => createDiagnosis(actor, p.envId, p.patientId, await body(req)));
