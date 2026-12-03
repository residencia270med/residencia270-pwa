import { authed, body } from "@/lib/api";
import { createUser, listUsers } from "@/lib/services/users";
export const GET = authed(async (actor) => listUsers(actor));
export const POST = authed(async (actor, req) => createUser(actor, await body(req)));
