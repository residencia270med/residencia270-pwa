import { authed } from "@/lib/api";
import { listAudit } from "@/lib/services/users";
export const GET = authed<{ envId: string }>(async (actor, _r, p) => listAudit(actor, p.envId));
