import { authed } from "@/lib/api";
import { listAudit } from "@/lib/services/users";
export const GET = authed(async (actor) => listAudit(actor));
