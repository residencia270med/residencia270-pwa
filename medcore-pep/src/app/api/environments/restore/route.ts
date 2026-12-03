import { authed } from "@/lib/api";
import { badRequest } from "@/lib/errors";
import { restoreEnvironment } from "@/lib/services/export";
export const runtime = "nodejs";
export const POST = authed(async (actor, req) => {
  const form = await req.formData();
  const file = form.get("file");
  const pass = String(form.get("passphrase") || "");
  if (!(file instanceof File)) throw badRequest("Selecione o arquivo de exportação.");
  if (file.size > 500 * 1024 * 1024) throw badRequest("Arquivo muito grande.");
  return restoreEnvironment(actor, Buffer.from(await file.arrayBuffer()), pass);
});
