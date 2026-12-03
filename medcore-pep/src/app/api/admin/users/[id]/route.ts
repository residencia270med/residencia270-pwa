import { authed, body } from "@/lib/api";
import { updateUser } from "@/lib/services/users";
export const PATCH = authed<{ id: string }>(async (actor, req, p) => updateUser(actor, p.id, await body(req)));
