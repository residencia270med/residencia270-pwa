import { body, clientIp, publicRoute } from "@/lib/api";
import { requestAdminReset } from "@/lib/auth/recovery";
export const POST = publicRoute(async (req) => requestAdminReset(await body(req), clientIp(req)));
