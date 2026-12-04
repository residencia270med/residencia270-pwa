import { authed, body } from "@/lib/api";
import { changeOwnUsername } from "@/lib/services/users";
export const POST = authed(async (actor, req) => changeOwnUsername(actor, await body(req)));
