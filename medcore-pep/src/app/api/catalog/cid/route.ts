import { authed, qs } from "@/lib/api";
import { searchCid } from "@/lib/services/clinical";
export const GET = authed(async (_a, req) => searchCid(qs(req).q || ""));
