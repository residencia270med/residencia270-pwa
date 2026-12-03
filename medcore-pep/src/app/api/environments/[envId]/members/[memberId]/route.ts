import { authed } from "@/lib/api";
import { removeMember } from "@/lib/services/environments";
export const DELETE = authed<{ envId: string; memberId: string }>(async (actor, _r, p) => removeMember(actor, p.envId, p.memberId));
