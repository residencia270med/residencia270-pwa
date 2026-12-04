// Utilitários de teste: operam SOMENTE em banco cujo nome termina em "_test".
import { PrismaClient, type ProfessionalType } from "@prisma/client";
import { hashPassword } from "../src/lib/auth/password";
import { searchKey } from "../src/lib/text";
import { readFileSync } from "node:fs";
import path from "node:path";

export const TEST_DB = process.env.TEST_DATABASE_URL || "postgresql://medcore:medcore_dev@localhost:5432/medcore_test?schema=public";

export function assertTestDb(url: string) {
  const name = new URL(url).pathname.replace("/", "");
  if (!name.endsWith("_test")) throw new Error(`Recusado: testes só rodam em banco *_test (recebido: ${name}).`);
}

export async function resetDb(prisma: PrismaClient) {
  const tables = ["Session", "Membership", "ClinicalDocument", "ExamResultRevision", "ExamResultEntry", "Attachment", "VitalSigns", "Diagnosis", "Allergy", "Appointment", "AuditEvent", "ExportJob", "Patient", "Environment", "User"];
  // TRUNCATE em banco de teste (não dispara gatilhos de linha; nunca usado fora de *_test).
  await prisma.$executeRawUnsafe(`TRUNCATE ${tables.map((t) => `"${t}"`).join(", ")} CASCADE`);
}

export async function seedCatalogs(prisma: PrismaClient) {
  {
    const lines = readFileSync(path.join(__dirname, "../prisma/data/exames.csv"), "utf8").split("\n").filter((l) => l && !l.startsWith("#"));
    await prisma.examCatalogItem.createMany({
      data: lines.map((l) => {
        const [category, name, modality] = l.split(";");
        return { category: category as "LABORATORIAL" | "IMAGEM", name, normalized: searchKey(name), modality: modality || null };
      }),
      skipDuplicates: true,
    });
  }
  if ((await prisma.cidCode.count()) === 0) {
    const lines = readFileSync(path.join(__dirname, "../prisma/data/cid10.csv"), "utf8").split("\n").filter((l) => l && !l.startsWith("#"));
    const rows = lines.map((l) => {
      const i = l.indexOf(";");
      const code = l.slice(0, i), description = l.slice(i + 1);
      return { version: 10, code, description, normalized: searchKey(`${code} ${description}`) };
    });
    for (let i = 0; i < rows.length; i += 3000) await prisma.cidCode.createMany({ data: rows.slice(i, i + 3000), skipDuplicates: true });
  }
  const upd = readFileSync(path.join(__dirname, "../prisma/data/cid10-atualizacoes.csv"), "utf8").split("\n").filter((l) => l && !l.startsWith("#"));
  await prisma.cidCode.createMany({
    data: upd.map((l) => { const [code, description] = l.split(";"); return { version: 10, code, description, normalized: searchKey(`${code} ${description}`) }; }),
    skipDuplicates: true,
  });
}

export const PASSWORD = "Teste2026senha";

export async function mkUser(prisma: PrismaClient, username: string, type: ProfessionalType, extra: Record<string, unknown> = {}) {
  return prisma.user.create({
    data: {
      username,
      fullName: `Usuário Fictício ${username}`,
      professionalType: type,
      passwordHash: await hashPassword(PASSWORD),
      ...(type === "MEDICO" ? { councilType: "CRM", councilNumber: "00001", councilUf: "PE", canSign: true } : {}),
      ...extra,
    },
  });
}
