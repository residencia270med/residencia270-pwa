import { authed } from "@/lib/api";
import { readAttachment, removeAttachment } from "@/lib/services/attachments";
export const runtime = "nodejs";
type P = { envId: string; id: string };
export const GET = authed<P>(async (actor, _r, p) => {
  const f = await readAttachment(actor, p.envId, p.id);
  return new Response(new Uint8Array(f.buf), {
    headers: {
      "Content-Type": f.mimeType,
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(f.fileName)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
export const DELETE = authed<P>(async (actor, _r, p) => removeAttachment(actor, p.envId, p.id));
