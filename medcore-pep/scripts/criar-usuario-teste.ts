// Cria (ou atualiza) um usuário médico de TESTE, com CRM fictício e habilitado a fechar e assinar.
// Uso: TESTE_SENHA='...' npx tsx scripts/criar-usuario-teste.ts [usuario] ["Nome completo"] [CRM] [UF]
import { PrismaClient } from "@prisma/client";
import { hashPassword, passwordPolicyError } from "../src/lib/auth/password";

const prisma = new PrismaClient();
async function main() {
  const [username = "medico.teste", fullName = "Médico de Teste", crm = "00000", uf = "PE"] = process.argv.slice(2);
  const senha = process.env.TESTE_SENHA || "";
  const pe = passwordPolicyError(senha);
  if (pe) throw new Error(`TESTE_SENHA: ${pe}`);
  const data = { fullName, professionalType: "MEDICO" as const, councilType: "CRM", councilNumber: crm, councilUf: uf, canSign: true, isSystemAdmin: true, isActive: true, passwordHash: await hashPassword(senha), failedLogins: 0, lockedUntil: null, mustChangePassword: false };
  const u = await prisma.user.upsert({ where: { username }, create: { username, ...data }, update: data });
  console.log(`Usuário de teste pronto: ${u.username} — ${u.fullName} — CRM ${crm}/${uf} (fictício)`);
}
main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => prisma.$disconnect());
