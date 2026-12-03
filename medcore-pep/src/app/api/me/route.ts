import { authed, body } from "@/lib/api";
import { updateOwnProfile } from "@/lib/services/users";
export const PATCH = authed(async (actor, req) => updateOwnProfile(actor, await body(req)));
