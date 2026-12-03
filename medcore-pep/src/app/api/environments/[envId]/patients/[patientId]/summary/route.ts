import { authed } from "@/lib/api";
import { clinicalSummary } from "@/lib/services/clinical";
export const GET = authed<{ envId: string; patientId: string }>(async (actor, _r, p) => clinicalSummary(actor, p.envId, p.patientId));
