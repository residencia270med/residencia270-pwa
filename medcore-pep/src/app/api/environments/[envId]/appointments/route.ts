import { authed, body, qs } from "@/lib/api";
import { createAppointment, listAppointments } from "@/lib/services/agenda";
type P = { envId: string };
export const GET = authed<P>(async (actor, req, p) => {
  const q = qs(req);
  return listAppointments(actor, p.envId, q.from, q.to);
});
export const POST = authed<P>(async (actor, req, p) => createAppointment(actor, p.envId, await body(req)));
