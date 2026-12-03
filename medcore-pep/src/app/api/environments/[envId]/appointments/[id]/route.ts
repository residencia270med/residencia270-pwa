import { authed, body } from "@/lib/api";
import { updateAppointment } from "@/lib/services/agenda";
export const PATCH = authed<{ envId: string; id: string }>(async (actor, req, p) => updateAppointment(actor, p.envId, p.id, await body(req)));
