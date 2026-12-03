import { z } from "zod";
import { authed, body } from "@/lib/api";
import { exportEnvironment } from "@/lib/services/export";
export const runtime = "nodejs";
export const POST = authed<{ envId: string }>(async (actor, req, p) => {
  const { passphrase } = z.object({ passphrase: z.string() }).parse(await body(req));
  const r = await exportEnvironment(actor, p.envId, passphrase);
  return new Response(new Uint8Array(r.data), {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${r.fileName}"`,
      "X-Content-SHA256": r.sha256,
      "Cache-Control": "no-store",
    },
  });
});
