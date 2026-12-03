import { authed } from "@/lib/api";
import { me } from "@/lib/services/users";
export const GET = authed(async (actor) => me(actor));
