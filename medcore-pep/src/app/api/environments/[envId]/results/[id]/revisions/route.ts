import { authed } from "@/lib/api";
import { resultRevisions } from "@/lib/services/clinical";
export const GET = authed<{ envId: string; id: string }>(async (actor, _r, p) => resultRevisions(actor, p.envId, p.id));
