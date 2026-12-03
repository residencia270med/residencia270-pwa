import { authed, body } from "@/lib/api";
import { changeOwnPassword } from "@/lib/services/users";
export const POST = authed(async (actor, req) => changeOwnPassword(actor, await body(req)));
