import { authed } from "@/lib/api";
import { badRequest } from "@/lib/errors";
import { uploadResultAttachment } from "@/lib/services/attachments";
export const runtime = "nodejs";
export const POST = authed<{ envId: string; id: string }>(async (actor, req, p) => {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw badRequest("Selecione um arquivo.");
  if (file.size > 15 * 1024 * 1024) throw badRequest("Arquivo acima de 15 MB.");
  return uploadResultAttachment(actor, p.envId, p.id, file.name, Buffer.from(await file.arrayBuffer()));
});
