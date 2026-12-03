import { authed, qs } from "@/lib/api";
import { searchExamCatalog } from "@/lib/services/clinical";
export const GET = authed(async (_a, req) => {
  const q = qs(req);
  return searchExamCatalog(q.category === "IMAGEM" ? "IMAGEM" : "LABORATORIAL", q.q || "");
});
