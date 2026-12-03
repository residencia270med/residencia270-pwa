import { authed, body, qs } from "@/lib/api";
import { createPatient, searchPatients } from "@/lib/services/patients";
type P = { envId: string };
export const GET = authed<P>(async (actor, req, p) => searchPatients(actor, p.envId, qs(req).q || ""));
export const POST = authed<P>(async (actor, req, p) => createPatient(actor, p.envId, await body(req)));
