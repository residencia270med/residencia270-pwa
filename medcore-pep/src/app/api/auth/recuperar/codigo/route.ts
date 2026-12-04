import { body, clientIp, publicRoute } from "@/lib/api";
import { resetWithRecoveryCode } from "@/lib/auth/recovery";
export const POST = publicRoute(async (req) => resetWithRecoveryCode(await body(req), clientIp(req)));
