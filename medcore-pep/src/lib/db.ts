import { PrismaClient } from "@prisma/client";

const g = globalThis as unknown as { __medcorePrisma?: PrismaClient };

export const prisma: PrismaClient =
  g.__medcorePrisma ?? new PrismaClient({ log: ["error"] });

if (process.env.NODE_ENV !== "production") g.__medcorePrisma = prisma;
