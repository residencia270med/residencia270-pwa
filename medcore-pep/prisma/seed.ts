// Seed MEDCORE: catálogos (CID-10 DATASUS, lista inicial de exames) e usuários iniciais.
// NUNCA inclui dados reais de pacientes. Pacientes de demonstração só com SEED_DEMO=true e
// apenas em ambiente marcado como TESTE, com nomes claramente fictícios.
import { readFileSync } from "node:fs";
import path from "node:path";
import { PrismaClient, type ExamCategory } from "@prisma/client";
import { hashPassword } from "../src/lib/auth/password";
import { searchKey } from "../src/lib/text";

const prisma = new PrismaClient();
const dataDir = path.join(__dirname, "data");

async function seedCid() {
  await seedCidUpdates();
  const count = await prisma.cidCode.count({ where: { version: 10 } });
  if (count > 10000) return console.log(`CID-10 já carregado (${count}).`);
  const lines = readFileSync(path.join(dataDir, "cid10.csv"), "utf8").split("\n").filter((l) => l && !l.startsWith("#"));
  const rows = lines.map((l) => {
    const i = l.indexOf(";");
    const code = l.slice(0, i), description = l.slice(i + 1).trim();
    return { version: 10, code, description, normalized: searchKey(`${code} ${description}`), source: "DATASUS CID-10 (V2008)" };
  });
  for (let i = 0; i < rows.length; i += 2000) await prisma.cidCode.createMany({ data: rows.slice(i, i + 2000), skipDuplicates: true });
  console.log(`CID-10: ${rows.length} códigos.`);
}

/** Códigos acrescentados à CID-10 depois da tabela DATASUS V2008 (ex.: COVID-19). Sempre conferido. */
async function seedCidUpdates() {
  const lines = readFileSync(path.join(dataDir, "cid10-atualizacoes.csv"), "utf8").split("\n").filter((l) => l && !l.startsWith("#"));
  const data = lines.map((l) => {
    const [code, description] = l.split(";").map((x) => x.trim());
    return { version: 10, code, description, normalized: searchKey(`${code} ${description}`), source: "OMS — atualização da CID-10 (COVID-19)" };
  });
  const r = await prisma.cidCode.createMany({ data, skipDuplicates: true });
  if (r.count) console.log(`CID-10: ${r.count} códigos de atualização adicionados.`);
}

async function seedExams() {
  const lines = readFileSync(path.join(dataDir, "exames.csv"), "utf8").split("\n").filter((l) => l && !l.startsWith("#"));
  const data = lines.map((l) => {
    const [category, name, modality, code] = l.split(";");
    return { category: category as ExamCategory, name, normalized: searchKey(name), modality: modality || null, code: code || null };
  });
  const r = await prisma.examCatalogItem.createMany({ data, skipDuplicates: true });
  console.log(`Catálogo de exames: ${r.count} novos itens (lista inicial — validar com tabela oficial).`);
}

async function seedAdmin() {
  const username = (process.env.SEED_ADMIN_USER || "admin").toLowerCase();
  if (await prisma.user.findUnique({ where: { username } })) return console.log(`Administrador "${username}" já existe.`);
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password || password.length < 10) {
    throw new Error("Defina SEED_ADMIN_PASSWORD (mín. 10 caracteres, letras e números) para criar o administrador inicial.");
  }
  await prisma.user.create({
    data: {
      username,
      fullName: process.env.SEED_ADMIN_NAME || "Administrador do Sistema",
      passwordHash: await hashPassword(password),
      isSystemAdmin: true,
      professionalType: "OUTRO",
      mustChangePassword: true,
    },
  });
  console.log(`Administrador "${username}" criado (troca de senha exigida no primeiro acesso).`);
}

/** Dados fictícios de demonstração, somente em ambiente TESTE. */
async function seedDemo() {
  if (process.env.SEED_DEMO !== "true") return;
  const pass = process.env.SEED_DEMO_PASSWORD || "Demo2026medcore";
  const mk = async (username: string, fullName: string, professionalType: "MEDICO" | "ESTUDANTE" | "SECRETARIA", extra: Record<string, unknown> = {}) =>
    (await prisma.user.findUnique({ where: { username } })) ??
    prisma.user.create({ data: { username, fullName, professionalType, passwordHash: await hashPassword(pass), ...extra } });
  const med = await mk("medico.demo", "Dra. Fictícia Demonstração", "MEDICO", { councilType: "CRM", councilNumber: "00000", councilUf: "PE", canSign: true });
  const est = await mk("estudante.demo", "Estudante Fictício Demonstração", "ESTUDANTE");
  const sec = await mk("secretaria.demo", "Secretaria Fictícia Demonstração", "SECRETARIA");
  let env = await prisma.environment.findFirst({ where: { name: "Ambiente de Demonstração (TESTE)", isTest: true } });
  if (!env) {
    env = await prisma.environment.create({
      data: {
        name: "Ambiente de Demonstração (TESTE)",
        type: "TESTE",
        isTest: true,
        institution: "Unidade Fictícia de Demonstração",
        municipality: "Cidade Fictícia",
        uf: "PE",
        headerTitle: "UNIDADE FICTÍCIA DE DEMONSTRAÇÃO",
        headerSubtitle: "Dados fictícios — não utilizar para atendimento real",
        agendaEnabled: true,
        createdById: med.id,
        memberships: { create: [{ userId: med.id, role: "ADMIN" }, { userId: est.id, role: "ESTUDANTE" }, { userId: sec.id, role: "SECRETARIA" }] },
      },
    });
    const names = ["Paciente Fictício Um", "Paciente Fictícia Dois", "Paciente Fictício Três"];
    for (const [i, n] of names.entries()) {
      await prisma.patient.create({
        data: { environmentId: env.id, recordNumber: i + 1, fullName: n, normalizedName: searchKey(n), birthDate: new Date(`19${60 + i * 10}-0${i + 1}-15T00:00:00Z`), sex: i % 2 ? "F" : "M", createdById: med.id },
      });
    }
    await prisma.environment.update({ where: { id: env.id }, data: { patientSeq: names.length } });
  }
  console.log(`Demonstração: usuários medico.demo / estudante.demo / secretaria.demo (senha definida em SEED_DEMO_PASSWORD).`);
}

/** Médico de teste com CRM fictício (SEED_TESTE_SENHA). Criado uma vez; depois o próprio usuário edita nome e CRM. */
async function seedTestUser() {
  const senha = process.env.SEED_TESTE_SENHA;
  if (!senha) return;
  let u = await prisma.user.findUnique({ where: { username: "medico.teste" } });
  // Se o usuário de teste já foi criado alguma vez (e depois teve o login trocado para virar o usuário
  // principal), não recria: a marca fica na auditoria.
  if (!u && (await prisma.auditEvent.findFirst({ where: { OR: [{ action: "USUARIO_TESTE_CRIADO" }, { action: "USUARIO_LOGIN_ALTERADO", details: { path: ["de"], equals: "medico.teste" } }] } }))) return;
  if (!u) {
    u = await prisma.user.create({
      data: { username: "medico.teste", fullName: "Médico de Teste", professionalType: "MEDICO", councilType: "CRM", councilNumber: "00000", councilUf: "PE", canSign: true, isSystemAdmin: true, passwordHash: await hashPassword(senha) },
    });
    await prisma.auditEvent.create({ data: { action: "USUARIO_TESTE_CRIADO", userId: u.id, userName: u.fullName } });
    console.log("Usuário medico.teste criado (CRM fictício 00000/PE).");
  }
  const env = await prisma.environment.findFirst({ where: { name: "Ambiente de Demonstração (TESTE)", isTest: true } });
  if (env && !(await prisma.membership.findFirst({ where: { environmentId: env.id, userId: u.id } })))
    await prisma.membership.create({ data: { environmentId: env.id, userId: u.id, role: "ADMIN" } });
}

async function main() {
  await seedCid();
  await seedExams();
  await seedAdmin();
  await seedDemo();
  await seedTestUser();
}

main()
  .catch((e) => {
    console.error(e.message || e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
