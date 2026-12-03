import { prisma } from "./db";
import type { Prisma } from "@prisma/client";

// Auditoria: nunca registrar conteúdo clínico em details — somente metadados.
export async function audit(e: {
  action: string;
  userId?: string | null;
  userName?: string | null;
  environmentId?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  ip?: string | null;
  details?: Prisma.InputJsonValue;
}) {
  await prisma.auditEvent.create({
    data: {
      action: e.action,
      userId: e.userId ?? null,
      userName: e.userName ?? null,
      environmentId: e.environmentId ?? null,
      entityType: e.entityType ?? null,
      entityId: e.entityId ?? null,
      ip: e.ip ?? null,
      details: e.details,
    },
  });
}
