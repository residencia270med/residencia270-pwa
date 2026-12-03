import { authed, body } from "@/lib/api";
import { createEnvironment, listEnvironments } from "@/lib/services/environments";
export const GET = authed(async (actor) => listEnvironments(actor));
export const POST = authed(async (actor, req) => createEnvironment(actor, await body(req)));
