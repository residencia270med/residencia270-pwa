import { authed } from "@/lib/api";
import { listResetRequests } from "@/lib/auth/recovery";
export const GET = authed(async (actor) => listResetRequests(actor));
