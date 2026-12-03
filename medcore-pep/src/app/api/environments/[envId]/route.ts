import { authed, body } from "@/lib/api";
import { deleteEnvironment, getEnvironment, retentionCheck, updateEnvironment } from "@/lib/services/environments";
type P = { envId: string };
export const GET = authed<P>(async (actor, _req, p) => {
  const env = await getEnvironment(actor, p.envId);
  return { ...env, retention: env.role === "ADMIN" ? await retentionCheck(p.envId) : null };
});
export const PATCH = authed<P>(async (actor, req, p) => updateEnvironment(actor, p.envId, await body(req)));
export const DELETE = authed<P>(async (actor, req, p) => deleteEnvironment(actor, p.envId, await body(req)));
