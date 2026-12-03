import { z } from "zod";
import { authed, body } from "@/lib/api";
import { importCid, importExamCatalog } from "@/lib/services/clinical";
export const POST = authed(async (actor, req) => {
  const d = z.object({ kind: z.enum(["EXAMES", "CID10"]), csv: z.string().max(20_000_000), source: z.string().trim().min(3).max(200) }).parse(await body(req));
  return d.kind === "EXAMES" ? importExamCatalog(actor, d.csv, d.source) : importCid(actor, d.csv, 10, d.source);
});
