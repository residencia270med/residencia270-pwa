import { z } from "zod";
import { authed, body } from "@/lib/api";
import { archiveEnvironment } from "@/lib/services/environments";
export const POST = authed<{ envId: string }>(async (actor, req, p) => {
  const { archive } = z.object({ archive: z.boolean() }).parse(await body(req));
  return archiveEnvironment(actor, p.envId, archive);
});
