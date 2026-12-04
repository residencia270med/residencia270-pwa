import { beforeAll, describe, expect, it } from "vitest";
import type { User } from "@prisma/client";
import { prisma } from "../../src/lib/db";
import { assertTestDb, mkUser, resetDb, seedCatalogs, TEST_DB, PASSWORD } from "../helpers";
import { login, resolveSession } from "../../src/lib/auth/session";
import type { Actor } from "../../src/lib/auth/session";
import * as envs from "../../src/lib/services/environments";
import * as pats from "../../src/lib/services/patients";
import * as docs from "../../src/lib/services/documents";
import * as clin from "../../src/lib/services/clinical";
import * as att from "../../src/lib/services/attachments";
import * as exp from "../../src/lib/services/export";

const actor = (user: User): Actor => ({ user, sessionId: "00000000-0000-0000-0000-000000000000", ip: "127.0.0.1" });

let med: User, med2: User, est: User, sec: User;
let envId: string, env2Id: string, testEnvId: string;

beforeAll(async () => {
  assertTestDb(process.env.DATABASE_URL!);
  expect(process.env.DATABASE_URL).toBe(TEST_DB);
  await resetDb(prisma);
  await seedCatalogs(prisma);
  med = await mkUser(prisma, "med", "MEDICO");
  med2 = await mkUser(prisma, "med2", "MEDICO");
  est = await mkUser(prisma, "est", "ESTUDANTE");
  sec = await mkUser(prisma, "sec", "SECRETARIA");
  envId = (await envs.createEnvironment(actor(med), { name: "USF Fictícia", type: "USF", agendaEnabled: true })).id;
  env2Id = (await envs.createEnvironment(actor(med2), { name: "Consultório Fictício", type: "CONSULTORIO" })).id;
  testEnvId = (await envs.createEnvironment(actor(med), { name: "Teste", type: "TESTE" })).id;
  await envs.addMember(actor(med), envId, { username: "est", role: "ESTUDANTE" });
  await envs.addMember(actor(med), envId, { username: "sec", role: "SECRETARIA" });
});

describe("autenticação", () => {
  it("login correto cria sessão; senha errada é recusada; bloqueio após 5 falhas", async () => {
    const r = await login("MED", PASSWORD, "1.1.1.1", "vitest");
    expect(await resolveSession(r.token)).not.toBeNull();
    await expect(login("med", "errada123456")).rejects.toThrow("Usuário ou senha inválidos.");
    const u = await mkUser(prisma, "bloq", "MEDICO");
    for (let i = 0; i < 5; i++) await expect(login("bloq", "errada123456")).rejects.toThrow();
    await expect(login("bloq", PASSWORD)).rejects.toThrow(/bloqueado/);
    expect((await prisma.user.findUnique({ where: { id: u.id } }))!.lockedUntil).not.toBeNull();
  });
  it("sessão expira por inatividade", async () => {
    const r = await login("med", PASSWORD);
    await prisma.session.update({ where: { id: r.sessionId }, data: { lastSeenAt: new Date(Date.now() - 31 * 60_000) } });
    expect(await resolveSession(r.token)).toBeNull();
  });
});

describe("pacientes e isolamento de ambientes", () => {
  it("cadastra paciente com acento decomposto e encontra sem acento", async () => {
    const p = await pats.createPatient(actor(med), envId, { fullName: "José da Conceição Fictício", birthDate: "1980-05-20", cpf: "529.982.247-25" });
    expect(p.fullName).toBe("José da Conceição Fictício");
    const found = await pats.searchPatients(actor(est), envId, "conceicao jose");
    expect(found.map((x) => x.id)).toContain(p.id);
    expect((await pats.searchPatients(actor(med), envId, "52998"))[0].id).toBe(p.id);
  });
  it("bloqueia CPF duplicado e pede confirmação de homônimo", async () => {
    await expect(pats.createPatient(actor(med), envId, { fullName: "Outro Nome", birthDate: "1990-01-01", cpf: "52998224725" })).rejects.toThrow(/CPF/);
    await expect(pats.createPatient(actor(med), envId, { fullName: "José da Conceição Fictício", birthDate: "1980-05-20" })).rejects.toMatchObject({ code: "HOMONIMO" });
    const ok = await pats.createPatient(actor(med), envId, { fullName: "José da Conceição Fictício", birthDate: "1980-05-20", confirmHomonym: true });
    expect(ok.id).toBeTruthy();
  });
  it("numeração interna do paciente é sequencial por ambiente (não é impressa)", async () => {
    const a = await pats.createPatient(actor(med), envId, { fullName: "Sequência Fictícia A", birthDate: "1991-01-01" });
    const b = await pats.createPatient(actor(med), envId, { fullName: "Sequência Fictícia B", birthDate: "1992-01-01" });
    expect(b.recordNumber).toBe((a.recordNumber as number) + 1);
    const outro = await pats.createPatient(actor(med2), env2Id, { fullName: "Outro Ambiente Fictício", birthDate: "1993-01-01" });
    expect(outro.recordNumber).toBe(1);
  });
  it("usuário de outro ambiente não vê pacientes", async () => {
    await expect(pats.searchPatients(actor(med2), envId, "jose")).rejects.toThrow(/Ambiente não encontrado/);
    expect(await pats.searchPatients(actor(med2), env2Id, "jose")).toEqual([]);
  });
});

describe("ciclo do documento clínico", () => {
  let patientId: string;
  beforeAll(async () => {
    patientId = (await pats.createPatient(actor(med), envId, { fullName: "Maria Fictícia Teste", birthDate: "1975-02-03" })).id;
  });

  it("rascunho → salvar (versão) → fechar → imutável no banco", async () => {
    const d = await docs.createDocument(actor(med), envId, { patientId, template: "EVOLUCAO_LIVRE", content: { texto: "# HD\nHAS" } });
    expect(d.status).toBe("RASCUNHO");
    const s = await docs.saveDocument(actor(med), envId, d.id, { content: { texto: "# HD\nHAS\n# CONDUTA\nmanter medicação" }, version: d.version });
    expect(s.version).toBe(2);
    expect((s.content as any).texto).toContain("medicação");
    // Conflito de versão (outra aba)
    await expect(docs.saveDocument(actor(med), envId, d.id, { content: { texto: "x" }, version: 1 })).rejects.toThrow(/outra janela/);
    const c = await docs.closeDocument(actor(med), envId, d.id, { version: 2 });
    expect(c.status).toBe("FECHADO");
    expect(c.contentSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(c.finalizedByCouncil).toBe("CRM 00001/PE");
    await expect(docs.saveDocument(actor(med), envId, d.id, { content: { texto: "alterado" }, version: c.version })).rejects.toThrow(/fechado/);
    // Mesmo um UPDATE direto no banco é barrado pelo gatilho.
    await expect(prisma.clinicalDocument.update({ where: { id: d.id }, data: { content: { texto: "adulterado" } } })).rejects.toThrow(/imutável/);
    await expect(prisma.clinicalDocument.delete({ where: { id: d.id } })).rejects.toThrow(/retenção/);
  });

  it("fechamento exige conteúdo mínimo", async () => {
    const d = await docs.createDocument(actor(med), envId, { patientId, template: "SOLICITACAO_LAB", content: { items: [] } });
    await expect(docs.closeDocument(actor(med), envId, d.id, { version: d.version })).rejects.toThrow(/ao menos um exame/);
  });

  it("copiar cria novo rascunho com autoria atual e vínculo à origem", async () => {
    const [orig] = await docs.listDocuments(actor(med), envId, { patientId, status: "FECHADO" });
    const cp = await docs.copyDocument(actor(est), envId, orig.id);
    expect(cp.status).toBe("RASCUNHO");
    expect(cp.authorName).toContain("est");
    expect(cp.parentId).toBe(orig.id);
    expect(cp.content).toEqual(orig.content);
  });

  it("estudante não fecha; profissional fecha o rascunho do estudante", async () => {
    const d = await docs.createDocument(actor(est), envId, { patientId, template: "EVOLUCAO_ESTRUTURADA", content: { evolucao: "Paciente estável" } });
    await expect(docs.closeDocument(actor(est), envId, d.id, { version: d.version })).rejects.toThrow(/Estudante|permite/);
    const c = await docs.closeDocument(actor(med), envId, d.id, { version: d.version });
    expect(c.authorName).toContain("est");
    expect(c.finalizedByName).toContain("med");
  });

  it("secretaria não acessa conteúdo clínico", async () => {
    await expect(docs.listDocuments(actor(sec), envId, { patientId })).rejects.toThrow(/permissão/);
  });

  it("cancelar exige justificativa e mantém o documento", async () => {
    const d = await docs.createDocument(actor(med), envId, { patientId, template: "ATESTADO", content: { dias: 2, dataInicio: "2026-12-03" } });
    await docs.closeDocument(actor(med), envId, d.id, { version: d.version });
    await expect(docs.cancelDocument(actor(med), envId, d.id, { reason: "   " })).rejects.toThrow(/justificativa/);
    const c = await docs.cancelDocument(actor(med), envId, d.id, { reason: "Emitido para o paciente errado." });
    expect(c.status).toBe("CANCELADO");
    expect(c.cancelReason).toBe("Emitido para o paciente errado.");
    await expect(docs.cancelDocument(actor(med), envId, d.id, { reason: "Novamente cancelando" })).rejects.toThrow();
  });

  it("CID no atestado só com autorização expressa", async () => {
    const d = await docs.createDocument(actor(med), envId, { patientId, template: "ATESTADO", content: { dias: 1, cid: "J06.9", cidAutorizado: false } });
    await expect(docs.closeDocument(actor(med), envId, d.id, { version: d.version })).rejects.toThrow(/autorização/);
  });

  it("excluir rascunho é descarte lógico; documento fechado não pode ser excluído", async () => {
    const d = await docs.createDocument(actor(med), envId, { patientId, template: "DOCUMENTO_RAPIDO", content: { titulo: "Relatório", texto: "x" } });
    await docs.discardDraft(actor(med), envId, d.id);
    expect((await prisma.clinicalDocument.findUnique({ where: { id: d.id } }))!.status).toBe("DESCARTADO");
    const f = (await docs.listDocuments(actor(med), envId, { patientId, status: "FECHADO" }))[0];
    await expect(docs.discardDraft(actor(med), envId, f.id)).rejects.toThrow(/cancelamento/);
  });

  it("retificação vincula-se ao original sem alterá-lo", async () => {
    const f = (await docs.listDocuments(actor(med), envId, { patientId, status: "FECHADO", type: "EVOLUCAO" }))[0];
    const r = await docs.retifyDocument(actor(med), envId, f.id, { texto: "Onde se lê HAS, leia-se HAS estágio 1." });
    await docs.closeDocument(actor(med), envId, r.id, { version: r.version });
    const g = await docs.getDocument(actor(med), envId, f.id);
    expect(g.retificacoes).toHaveLength(1);
    expect(g.contentSha256).toBe(f.contentSha256);
  });

  it("receituário especial disponível, em texto livre, e não fecha vazio", async () => {
    const d = await docs.createDocument(actor(med), envId, { patientId, template: "RECEITUARIO_ESPECIAL", content: {} });
    expect(d.type).toBe("RECEITUARIO_ESPECIAL");
    await expect(docs.closeDocument(actor(med), envId, d.id, { version: d.version })).rejects.toThrow(/medicamento ou o texto/);
    const s = await docs.saveDocument(actor(med), envId, d.id, { version: d.version, content: { texto: "Medicamento fictício 10 mg — uso conforme orientação." } });
    const c = await docs.closeDocument(actor(med), envId, d.id, { version: s.version });
    expect(c.status).toBe("FECHADO");
  });

  it("impressão registra auditoria e separa data de impressão da de fechamento", async () => {
    const f = (await docs.listDocuments(actor(med), envId, { patientId, status: "FECHADO" }))[0];
    const p = await docs.documentForPrint(actor(med), envId, f.id);
    expect(p.printedAt.getTime()).toBeGreaterThanOrEqual(new Date(p.doc.finalizedAt!).getTime());
    expect(await prisma.auditEvent.count({ where: { action: "DOCUMENTO_IMPRESSO", entityId: f.id } })).toBeGreaterThan(0);
  });

  it("trilha de auditoria não pode ser alterada nem apagada", async () => {
    const a = await prisma.auditEvent.findFirstOrThrow();
    await expect(prisma.auditEvent.update({ where: { id: a.id }, data: { action: "X" } })).rejects.toThrow(/somente-inclusão/);
    await expect(prisma.auditEvent.delete({ where: { id: a.id } })).rejects.toThrow(/somente-inclusão/);
  });
});

describe("resultados, anexos, sinais vitais, diagnósticos", () => {
  let patientId: string;
  beforeAll(async () => {
    patientId = (await pats.createPatient(actor(med), envId, { fullName: "Paciente Resultados Fictício", birthDate: "1960-07-07" })).id;
  });
  it("ficha de resultado com revisão preservada e anexo PDF cifrado", async () => {
    const r = await clin.createResult(actor(est), envId, { patientId, category: "LABORATORIAL", examDate: "2026-11-30", text: "Hb 12,5 | Cr 0,9" });
    await clin.updateResult(actor(med), envId, r.id, { examDate: "2026-11-30", text: "Hb 12,8 | Cr 0,9" });
    const revs = await clin.resultRevisions(actor(med), envId, r.id);
    expect(revs[0].text).toBe("Hb 12,5 | Cr 0,9");
    const pdf = Buffer.from("%PDF-1.4\n% arquivo fictício\n");
    const a = await att.uploadResultAttachment(actor(med), envId, r.id, "laudo.pdf", pdf);
    const back = await att.readAttachment(actor(med), envId, a.id);
    expect(back.buf.equals(pdf)).toBe(true);
    await expect(att.uploadResultAttachment(actor(med), envId, r.id, "x.exe", Buffer.from("MZ...."))).rejects.toThrow(/Formato/);
    await expect(att.readAttachment(actor(med2), envId, a.id)).rejects.toThrow();
  });
  it("sinais vitais calculam IMC; diagnóstico com CID-10 oficial", async () => {
    const v = await clin.createVitals(actor(med), envId, { patientId, weightKg: 80, heightCm: 180, pas: 130, pad: 85 });
    expect(Number(v.bmi)).toBe(24.69);
    const cid = await clin.searchCid("hipertensao essencial");
    expect(cid.find((c) => c.code === "I10")).toBeTruthy();
    const d = await clin.createDiagnosis(actor(med), envId, patientId, { code: "I10", description: "Hipertensão essencial (primária)", certainty: "CONFIRMADO" });
    expect(d.cidVersion).toBe(10);
  });
  it("catálogo de exames busca sem acento", async () => {
    const r = await clin.searchExamCatalog("LABORATORIAL", "hemoglobina glic");
    expect(r[0].name).toMatch(/Hemoglobina glicada/);
    const i = await clin.searchExamCatalog("IMAGEM", "tomografia torax");
    expect(i.some((x) => x.name.includes("tórax"))).toBe(true);
  });
});

describe("atendimento avulso", () => {
  it("cria espaço pessoal, registra e busca pelo nome; documentos vinculados", async () => {
    const av = await envs.ensureAvulsoEnvironment(actor(med));
    const d = await docs.createDocument(actor(med), av!.id, { template: "ATENDIMENTO_AVULSO", content: { identificacao: { nome: "Fulano Fictício Avulso" }, motivo: "Cefaleia" } });
    expect(d.subjectName).toBe("Fulano Fictício Avulso");
    const rx = await docs.createDocument(actor(med), av!.id, { avulsoId: d.id, template: "RECEITUARIO", content: { texto: "Analgésico fictício" } });
    expect(rx.avulsoId).toBe(d.id);
    expect((await docs.searchAvulsos(actor(med), av!.id, "fulano")).map((x) => x.id)).toContain(d.id);
    expect((await docs.listDocuments(actor(med), av!.id, { avulsoId: d.id })).length).toBe(2);
    await expect(envs.deleteEnvironment(actor(med), av!.id, { confirmacao1: true, confirmacao2: true })).rejects.toThrow(/não pode ser excluído/);
  });
});

describe("ambientes: arquivar, excluir, exportar e restaurar", () => {
  it("arquivado vira somente leitura", async () => {
    const e = await envs.createEnvironment(actor(med), { name: "Arquivável", type: "OUTRO" });
    await envs.archiveEnvironment(actor(med), e.id, true);
    await expect(pats.createPatient(actor(med), e.id, { fullName: "Nao Pode Fictício", birthDate: "2000-01-01" })).rejects.toThrow(/arquivado/);
    await envs.archiveEnvironment(actor(med), e.id, false);
  });
  it("exclusão exige duas confirmações e respeita retenção legal", async () => {
    await expect(envs.deleteEnvironment(actor(med), envId, { confirmacao1: true })).rejects.toThrow(/duas confirmações/);
    await expect(envs.deleteEnvironment(actor(med), envId, { confirmacao1: true, confirmacao2: true })).rejects.toThrow(/retenção legal/);
    const vazio = await envs.createEnvironment(actor(med), { name: "Vazio", type: "OUTRO" });
    await envs.deleteEnvironment(actor(med), vazio.id, { confirmacao1: true, confirmacao2: true });
    expect((await prisma.environment.findUnique({ where: { id: vazio.id } }))!.status).toBe("EXCLUIDO");
  });
  it("ambiente de teste com dados pode ser excluído (limpeza)", async () => {
    const p = await pats.createPatient(actor(med), testEnvId, { fullName: "Teste Fictício", birthDate: "1999-09-09" });
    const d = await docs.createDocument(actor(med), testEnvId, { patientId: p.id, template: "EVOLUCAO_LIVRE", content: { texto: "teste" } });
    await docs.closeDocument(actor(med), testEnvId, d.id, { version: d.version });
    await envs.deleteEnvironment(actor(med), testEnvId, { confirmacao1: true, confirmacao2: true });
    expect(await prisma.clinicalDocument.count({ where: { environmentId: testEnvId } })).toBe(0);
  });
  it("exporta cifrado e restaura em novo ambiente com documentos fechados íntegros", async () => {
    await expect(exp.exportEnvironment(actor(med), envId, "curta")).rejects.toThrow(/12 caracteres/);
    const out = await exp.exportEnvironment(actor(med), envId, "senha-de-exportacao-1");
    expect(out.data.subarray(0, 6).toString()).toBe("MCEXP1");
    expect(out.data.includes(Buffer.from("Conceição"))).toBe(false); // cifrado
    await expect(exp.restoreEnvironment(actor(med2), out.data, "senha-errada-xxxx")).rejects.toThrow(/Senha incorreta/);
    const r = await exp.restoreEnvironment(actor(med2), out.data, "senha-de-exportacao-1");
    const [a, b] = await Promise.all([
      prisma.clinicalDocument.findMany({ where: { environmentId: envId, status: "FECHADO" }, orderBy: { contentSha256: "asc" } }),
      prisma.clinicalDocument.findMany({ where: { environmentId: r.environmentId, status: "FECHADO" }, orderBy: { contentSha256: "asc" } }),
    ]);
    expect(b.map((x) => x.contentSha256)).toEqual(a.map((x) => x.contentSha256));
    expect(await prisma.patient.count({ where: { environmentId: r.environmentId } })).toBe(await prisma.patient.count({ where: { environmentId: envId } }));
    const att = await prisma.attachment.findFirst({ where: { environmentId: r.environmentId } });
    expect(att).not.toBeNull();
  });
});

describe("conta: trocar login", () => {
  it("exige senha, recusa login em uso e permite entrar com o novo login", async () => {
    const u = await mkUser(prisma, "teste.troca", "MEDICO");
    await expect((await import("../../src/lib/services/users")).changeOwnUsername(actor(u), { username: "novo.login", password: "errada" })).rejects.toThrow(/Senha atual/);
    const users = await import("../../src/lib/services/users");
    await expect(users.changeOwnUsername(actor(u), { username: "med", password: PASSWORD })).rejects.toThrow(/em uso/);
    await users.changeOwnUsername(actor(u), { username: "Novo.Login", password: PASSWORD });
    expect((await prisma.user.findUnique({ where: { id: u.id } }))!.username).toBe("novo.login");
    await expect(login("novo.login", PASSWORD, "127.0.0.1")).resolves.toBeTruthy();
  });
});
