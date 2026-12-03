import { PrismaClient } from "@prisma/client";
import { assertTestDb, mkUser, resetDb, seedCatalogs } from "../helpers";

export default async function globalSetup() {
  const url = process.env.TEST_DATABASE_URL || "postgresql://medcore:medcore_dev@localhost:5432/medcore_test?schema=public";
  assertTestDb(url);
  const prisma = new PrismaClient({ datasources: { db: { url } } });
  await resetDb(prisma);
  await seedCatalogs(prisma);
  await mkUser(prisma, "medico", "MEDICO");
  await mkUser(prisma, "medico2", "MEDICO");
  await mkUser(prisma, "estudante", "ESTUDANTE");
  await mkUser(prisma, "admin", "OUTRO", { isSystemAdmin: true });
  await prisma.$disconnect();
}
