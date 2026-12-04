import { expect, test, type Page } from "@playwright/test";

// Fluxo completo com dados FICTÍCIOS, contra banco *_test.
const PASS = "Teste2026senha";
const OK = "OPERAÇÃO REALIZADA COM SUCESSO";
let envUrl = "";
let patientUrl = "";

async function login(page: Page, user: string) {
  await page.goto("/login");
  await page.fill("#u", user);
  await page.fill("#p", PASS);
  await page.click("button:has-text('Entrar')");
  await expect(page.getByText("Selecione o ambiente de trabalho")).toBeVisible();
}

async function logout(page: Page) {
  await page.locator("header button[aria-haspopup=menu]").click();
  await page.getByRole("menuitem", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/login/);
}

async function module(page: Page, name: string) {
  await page.locator("nav[aria-label='Módulos do prontuário']").getByRole("button", { name }).click();
}

test.describe.configure({ mode: "serial" });

test("login recusa senha inválida e páginas internas exigem sessão", async ({ page }) => {
  await page.goto("/ambientes");
  await expect(page).toHaveURL(/\/login\?voltar=/);
  await page.fill("#u", "medico");
  await page.fill("#p", "senhaerrada1");
  await page.click("button:has-text('Entrar')");
  await expect(page.getByText("Usuário ou senha inválidos.")).toBeVisible();
  const r = await page.request.get("/api/environments");
  expect(r.status()).toBe(401);
});

test("cria ambiente, cadastra paciente com acentos (teclas mortas) e busca sem acento", async ({ page }) => {
  await login(page, "medico");
  await expect(page.getByTestId("avulso-card")).toBeVisible();
  await page.getByRole("button", { name: "Novo ambiente" }).click();
  await page.getByLabel("Nome do ambiente *").fill("USF Fictícia E2E");
  await page.getByLabel("Habilitar agenda neste ambiente").check();
  await page.getByRole("button", { name: "Criar ambiente" }).click();
  await expect(page.getByText("Ambiente criado com sucesso.")).toBeVisible();
  await page.getByTestId("env-card").filter({ hasText: "USF Fictícia E2E" }).getByRole("link", { name: "Entrar" }).click();
  await expect(page.getByLabel("Buscar paciente")).toBeVisible();
  envUrl = page.url();

  await page.getByRole("button", { name: "Novo paciente" }).click();
  const nome = page.getByLabel("Nome completo *");
  await nome.click();
  // Simula teclado com teclas mortas: sequências decompostas (a + ~, c + ¸) e caracteres diretos.
  await page.keyboard.insertText("João Conceição ");
  await page.keyboard.type("Fictício Pêssego");
  await page.getByLabel("Nascimento *").fill("1970-04-12");
  await page.getByLabel("CPF (opcional)").fill("529.982.247-25");
  await page.getByRole("button", { name: "Salvar e abrir prontuário" }).click();
  await expect(page.getByTestId("subject-header")).toContainText("João Conceição Fictício Pêssego");
  patientUrl = page.url();

  await page.goto(envUrl);
  await page.getByLabel("Buscar paciente").fill("joao conceicao pessego");
  await expect(page.getByRole("link", { name: /João Conceição Fictício Pêssego/ })).toBeVisible();
  await page.getByLabel("Buscar paciente").fill("52998224");
  await expect(page.getByRole("link", { name: /João Conceição/ })).toBeVisible();
});

async function novaConsulta(page: Page, modelo: "CONSULTA_PRIMEIRA" | "FOLHA_BRANCO") {
  await page.getByRole("toolbar").getByRole("button", { name: "Novo" }).click();
  await page.getByTestId(`modelo-${modelo}`).click();
}

test("consulta médica: novo, salvar, persistência após recarregar, fechar, copiar, cancelar e imprimir", async ({ page, context }) => {
  await login(page, "medico");
  await page.goto(patientUrl);
  await module(page, "Consulta médica");
  await novaConsulta(page, "FOLHA_BRANCO");
  await page.getByRole("button", { name: "Inserir roteiro" }).click();
  const area = page.getByTestId("f-texto");
  await expect(area).toHaveValue(/# HD/);
  await area.click();
  await page.keyboard.press("Control+End");
  await page.keyboard.type("\nOrientado retorno em 30 dias. Pressão arterial controlada; ação: manter.");
  await page.getByRole("toolbar").getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText(OK).first()).toBeVisible();

  await page.reload();
  await module(page, "Consulta médica");
  await expect(page.getByTestId("f-texto")).toHaveValue(/Pressão arterial controlada; ação: manter\./);

  await page.getByRole("toolbar").getByRole("button", { name: "Fechar e assinar" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Fechar e assinar" }).click();
  await expect(page.getByTestId("doc-sheet")).toContainText("Fechado e assinado eletronicamente");
  await expect(page.getByTestId("f-texto")).toHaveAttribute("readonly", "");

  // Impressão em nova aba
  const [popup] = await Promise.all([context.waitForEvent("page"), page.getByRole("toolbar").getByRole("button", { name: "Imprimir" }).click()]);
  await popup.waitForLoadState();
  await expect(popup.locator(".p-page")).toContainText("João Conceição Fictício Pêssego");
  await expect(popup.locator(".p-page")).toContainText(/Data: \d{2}\/\d{2}\/\d{4} - \d{2}:\d{2}/);
  await expect(popup.locator(".p-grid").first()).not.toContainText("Prontuário");
  await expect(popup.locator(".p-page")).not.toContainText("fechado eletronicamente");
  await expect(popup.locator(".p-wm")).toHaveCount(0);
  await popup.close();

  // Copiar
  await page.getByRole("toolbar").getByRole("button", { name: "Copiar" }).click();
  await expect(page.getByText("Cópia criada em rascunho")).toBeVisible();
  await expect(page.getByTestId("doc-sheet")).toContainText("(cópia)");
  await expect(page.getByTestId("f-texto")).toHaveValue(/Pressão arterial controlada/);

  // Rascunho impresso tem marca d'água
  const [pop2] = await Promise.all([context.waitForEvent("page"), page.getByRole("toolbar").getByRole("button", { name: "Imprimir" }).click()]);
  await expect(pop2.locator(".p-wm")).toHaveText("RASCUNHO");
  await pop2.close();

  // Excluir rascunho pelo ícone da lista
  await page.getByRole("button", { name: /Excluir rascunho/ }).first().click();
  await expect(page.getByText("Deseja realmente excluir este documento?")).toBeVisible();
  await page.getByRole("button", { name: "Sim" }).click();
  await expect(page.getByText("Rascunho excluído.")).toBeVisible();

  // Cancelar o documento fechado com justificativa
  await page.getByTestId("doc-list").getByRole("button", { name: /folha em branco/i }).first().click();
  await page.getByRole("toolbar").getByRole("button", { name: "Cancelar" }).click();
  await expect(page.getByText("Para cancelar um documento é preciso justificar")).toBeVisible();
  const confirmBtn = page.getByRole("button", { name: "Confirmar cancelamento" });
  await expect(confirmBtn).toBeDisabled();
  await page.getByLabel("Justificativa *").fill("Registro feito no prontuário errado (teste).");
  await confirmBtn.click();
  await expect(page.getByTestId("doc-sheet")).toContainText("Documento cancelado");

  // Corrigir: copiar a evolução cancelada, ajustar, fechar e assinar de novo
  await page.getByRole("button", { name: "Copiar para corrigir" }).click();
  await expect(page.getByTestId("doc-sheet")).toContainText("(cópia)");
  const nova = page.getByTestId("f-texto");
  await expect(nova).toHaveValue(/Pressão arterial controlada/);
  await nova.click();
  await page.keyboard.press("Control+End");
  await page.keyboard.type("\nCorreção: retorno em 15 dias.");
  await page.getByRole("toolbar").getByRole("button", { name: "Fechar e assinar" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Fechar e assinar" }).click();
  await expect(page.getByTestId("doc-sheet")).toContainText("Fechado e assinado eletronicamente");
  await expect(page.getByTestId("f-texto")).toHaveValue(/Correção: retorno em 15 dias\./);
});

test("esqueci minha senha: código de recuperação gerado em Minha conta", async ({ page }) => {
  await login(page, "medico2");
  await page.goto("/conta");
  await page.getByLabel("Confirme sua senha atual").fill(PASS);
  await page.getByRole("button", { name: "Gerar código" }).click();
  const code = (await page.getByTestId("recovery-code").textContent())!.trim();
  await page.getByRole("button", { name: "Já anotei" }).click();
  await logout(page);
  await page.getByRole("link", { name: "Esqueci minha senha" }).click();
  await page.getByLabel("Usuário").fill("medico2");
  await page.getByLabel("Código de recuperação").fill("AAAA-BBBB-CCCC-DDDD");
  await page.getByLabel(/^Nova senha/).fill("NovaSenha2026x");
  await page.getByLabel("Repita a nova senha").fill("NovaSenha2026x");
  await page.getByRole("button", { name: "Redefinir senha" }).click();
  await expect(page.getByText("Usuário ou código de recuperação inválidos.")).toBeVisible();
  await page.getByLabel("Código de recuperação").fill(code.toLowerCase());
  await page.getByRole("button", { name: "Redefinir senha" }).click();
  await expect(page.getByText("Senha alterada com sucesso.")).toBeVisible();
  await page.goto("/login");
  await page.fill("#u", "medico2");
  await page.fill("#p", "NovaSenha2026x");
  await page.click("button:has-text('Entrar')");
  await expect(page.getByText("Selecione o ambiente de trabalho")).toBeVisible();
  // volta a senha padrão para os testes seguintes
  await page.goto("/conta");
  await page.getByLabel("Senha atual", { exact: true }).fill("NovaSenha2026x");
  await page.getByLabel(/^Nova senha/).fill(PASS);
  await page.getByLabel("Repita a nova senha").fill(PASS);
  await page.getByRole("button", { name: "Alterar senha" }).click();
  await expect(page.getByText("Senha alterada.")).toBeVisible();
});

test("dados persistem após sair e entrar novamente", async ({ page }) => {
  await login(page, "medico");
  await page.goto(patientUrl);
  await module(page, "Histórico");
  await page.getByRole("tree").getByRole("button", { name: /Consulta médica/ }).first().click();
  await expect(page.getByRole("tree")).toContainText("Cancelado");
  await logout(page);
  await login(page, "medico");
  await page.goto(patientUrl);
  await expect(page.getByTestId("subject-header")).toContainText("João Conceição");
});

test("solicitação de exames com autocomplete e impressão seletiva", async ({ page, context }) => {
  await login(page, "medico");
  await page.goto(patientUrl);
  await module(page, "Solicitar exames");
  await page.getByRole("toolbar").getByRole("button", { name: "Novo" }).click();
  await page.getByTestId("exam-search").fill("hemogr");
  await expect(page.getByRole("option").first().locator("b")).toHaveText(/hemogr/i);
  await page.keyboard.press("Enter");
  await page.getByTestId("exam-search").fill("creatin");
  await page.getByRole("option", { name: /^Creatinina$/ }).click();
  await expect(page.getByTestId("exam-row")).toHaveCount(2);
  await page.getByLabel("Urgente").first().check();
  await page.getByRole("toolbar").getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText(OK).first()).toBeVisible();
  await page.getByRole("toolbar").getByRole("button", { name: "Fechar e assinar" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Fechar e assinar" }).click();
  await expect(page.getByTestId("doc-sheet")).toContainText("Fechado e assinado");
  await page.getByRole("toolbar").getByRole("button", { name: "Imprimir" }).click();
  await page.getByRole("dialog").getByLabel(/Creatinina/).uncheck();
  const [popup] = await Promise.all([context.waitForEvent("page"), page.getByRole("button", { name: "Imprimir selecionados" }).click()]);
  await expect(popup.locator(".p-table tbody tr")).toHaveCount(1);
  await expect(popup.locator(".p-table")).toContainText("URGENTE");
});

test("estudante elabora rascunho mas não fecha; profissional fecha", async ({ page }) => {
  await login(page, "medico");
  await page.goto(envUrl.replace(/\/?$/, "/config"));
  await page.getByLabel("Nome de usuário").fill("estudante");
  await page.getByLabel("Papel").selectOption("ESTUDANTE");
  await page.getByRole("button", { name: "Vincular" }).click();
  await expect(page.getByText("Usuário vinculado.")).toBeVisible();
  await logout(page);

  await login(page, "estudante");
  await page.goto(patientUrl);
  await module(page, "Consulta médica");
  await novaConsulta(page, "CONSULTA_PRIMEIRA");
  await page.getByTestId("f-qphda").fill("Consulta redigida pelo estudante (fictício).");
  await page.getByRole("toolbar").getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText(OK).first()).toBeVisible();
  await expect(page.getByRole("toolbar").getByRole("button", { name: "Fechar e assinar" })).toBeDisabled();
  const r = await page.request.get(page.url());
  expect(r.ok()).toBe(true);
  await logout(page);

  await login(page, "medico");
  await page.goto(patientUrl);
  await module(page, "Consulta médica");
  await page.getByTestId("doc-list").getByRole("button", { name: /primeir/i }).first().click();
  await page.getByRole("toolbar").getByRole("button", { name: "Fechar e assinar" }).click();
  await expect(page.getByRole("dialog")).toContainText("como profissional responsável");
  await page.getByRole("dialog").getByRole("button", { name: "Fechar e assinar" }).click();
  await expect(page.getByTestId("doc-sheet")).toContainText("Fechado e assinado");
});

test("isolamento: outro médico não acessa o ambiente nem o paciente", async ({ page }) => {
  await login(page, "medico2");
  await expect(page.getByTestId("env-card").filter({ hasText: "USF Fictícia E2E" })).toHaveCount(0);
  await page.goto(patientUrl);
  await expect(page.getByText("Ambiente não encontrado.")).toBeVisible();
  const envId = envUrl.split("/a/")[1].split("/")[0];
  const r = await page.request.get(`/api/environments/${envId}/patients?q=joao`);
  expect(r.status()).toBe(404);
});

test("exclusão de ambiente com registros exige 2 confirmações e é bloqueada (retenção)", async ({ page }) => {
  await login(page, "medico");
  const card = page.getByTestId("env-card").filter({ hasText: "USF Fictícia E2E" });
  await card.getByRole("button", { name: /Excluir/ }).click();
  await expect(page.getByText("Tem certeza que deseja excluir")).toBeVisible();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("button", { name: "Excluir definitivamente" }).click();
  await expect(page.getByText(/Exclusão bloqueada/)).toBeVisible();
  await expect(card).toBeVisible();
});

test("volta para onde estava: módulo no endereço, reabrir o app e botão Voltar", async ({ page, context }) => {
  await login(page, "medico");
  await page.goto(patientUrl);
  await module(page, "Resultados");
  await expect(page).toHaveURL(/[?&]m=resultados/);
  await page.reload();
  await expect(page.locator("nav[aria-label='Módulos do prontuário']").getByRole("button", { name: "Resultados" })).toHaveAttribute("aria-current", "page");
  // Reabrir o app (aba nova, tela inicial): volta ao prontuário e ao mesmo módulo.
  await page.waitForTimeout(300);
  const nova = await context.newPage();
  await nova.goto("/ambientes");
  await expect(nova).toHaveURL(/\/p\/.*m=resultados/);
  await nova.close();
  // Voltar: retorna ao módulo anterior.
  await module(page, "Atestado");
  await page.getByTestId("btn-voltar").click();
  await expect(page).toHaveURL(/m=resultados/);
  await expect(page.locator("nav[aria-label='Módulos do prontuário']").getByRole("button", { name: "Resultados" })).toHaveAttribute("aria-current", "page");
});

test("atendimento avulso: registrar, localizar pelo nome e emitir receita", async ({ page }) => {
  await login(page, "medico");
  await page.getByTestId("avulso-card").click();
  await page.getByRole("button", { name: "Novo atendimento" }).click();
  await page.getByTestId("f-nome").fill("Visitante Fictício Avulso");
  await page.getByTestId("f-motivo").fill("Dor de garganta há 2 dias.");
  await page.getByRole("toolbar").getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText(OK).first()).toBeVisible();
  await expect(page.getByTestId("subject-header")).toContainText("Visitante Fictício Avulso");
  await module(page, "Receituário");
  await page.getByRole("toolbar").getByRole("button", { name: "Novo" }).click();
  await page.getByTestId("f-texto").fill("Medicamento fictício 500 mg — 1 comprimido de 8/8 h por 5 dias.");
  await page.getByRole("toolbar").getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText(OK).first()).toBeVisible();
  await page.goto(page.url().split("/av/")[0]);
  await page.getByLabel("Buscar atendimento avulso").fill("visitante");
  await expect(page.getByRole("link", { name: /Visitante Fictício Avulso/ })).toBeVisible();
});

test("layout responsivo no celular @mobile", async ({ page }) => {
  await login(page, "medico");
  let over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(over).toBeLessThanOrEqual(1);
  await page.getByTestId("avulso-card").click();
  await page.getByRole("button", { name: "Novo atendimento" }).click();
  await expect(page.getByTestId("subject-header")).toBeVisible();
  await page.getByTestId("f-nome").fill("Pessoa Fictícia Celular");
  await page.getByRole("toolbar").getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText(OK).first()).toBeVisible();
  await module(page, "Consulta médica");
  await expect(page.getByRole("toolbar")).toBeVisible();
  over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(over).toBeLessThanOrEqual(1);
  await page.screenshot({ path: "test-results/mobile-prontuario.png" });
});
