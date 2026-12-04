# Registro de execução — MEDCORE PEP WEB

Data: 03/12/2026. Branch: `claude/medcore-pep-web-dev-kp256b`. Todo o código fica na pasta `medcore-pep/`. Os arquivos que já existiam no repositório (Cronograma de Estudos PWA/APK e workflows) **não foram alterados**.

## 1. Diagnóstico do repositório
O repositório continha apenas o Cronograma de Estudos (PWA/APK) e os workflows `build-apk.yml` e `pages.yml`, este último disparado somente na `main`. Não havia código de prontuário. **Decisão:** criar o MEDCORE na subpasta `medcore-pep/`, sem tocar no que já existia.

## 2. Referências analisadas
Foram lidos os 14 documentos textuais do pacote (Comando Mestre, requisitos, arquitetura, fluxos, segurança, critérios de aceite, roadmap, guias visuais e manifestos). Também foram revisadas as 537 imagens de referência em folhas de contato. Itens visuais incorporados:
- tela de login com caixa à esquerda e painel institucional à direita, seguida de "Buscando serviços...";
- barra superior com trilha de navegação; cabeçalho do paciente em grade;
- módulos com ícones e rótulos em maiúsculas na lateral;
- folha clínica central; painel direito com filtro e lista "TIPO / data hora - AUTOR", com o item selecionado em azul e lixeira nos rascunhos;
- barra inferior com Novo, Salvar, Copiar, Fechar e assinar, Cancelar e Imprimir;
- cancelamento com Código e Justificativa; confirmação "Deseja realmente excluir este documento?" Sim/Não; mensagem "OPERAÇÃO REALIZADA COM SUCESSO";
- evolução livre com o modelo `# HD/# EM USO/...` e evolução estruturada em quadros;
- solicitação de exames com abas Laboratorial/Imagem, autocomplete com a parte digitada em negrito, impressão com seleção por caixas e tabela A4;
- receituário simples e de controle especial; atestado em texto corrido com CID e declaração de comparecimento;
- histórico em árvore de pastas por tipo, com contagem;
- impressão A4 com cabeçalho institucional, grade do paciente, rodapé com fechamento e endereço, e marca d'água "Rascunho".

A identidade visual (logotipo, paleta azul-marinho e turquesa, ícones) é própria. **Nenhum dado de paciente, credencial ou informação institucional das imagens foi reproduzido.**

## 3. Implementado e testado (conectado ao banco)
| Funcionalidade | Onde | Testes |
|---|---|---|
| Login com argon2id, sessão no servidor, inatividade de 30 min, limite de 12 h, bloqueio após 5 falhas, troca de senha obrigatória | `auth/*`, `/login`, `/conta` | integração, E2E |
| Ambientes independentes (USF, consultório, outro, teste): criar, configurar, arquivar (somente leitura), excluir com 2 confirmações e bloqueio por retenção legal; membros e papéis | `services/environments.ts`, `/ambientes`, `/a/[id]/config` | integração, E2E |
| Pacientes: cadastro, CPF validado e único por ambiente, alerta de homônimo, busca sem acento por nome ou CPF | `services/patients.ts` | integração, E2E |
| Documentos: evolução (livre, estruturada, admissão), exames lab/imagem, receituário simples e especial, atestado, declaração, documento rápido, atendimento avulso, retificação | `doc-templates.ts`, `documents.ts`, `chart/*` | integração, E2E |
| Rascunho → salvar (versão otimista, autosave no servidor) → fechar e assinar (hash SHA-256, imutável por gatilho) → copiar / retificar / cancelar com justificativa; exclusão lógica de rascunho | idem | integração, E2E |
| Estudante elabora, mas não fecha; profissional fecha como responsável | `authz.ts` | integração, E2E |
| Impressão A4 (data de impressão separada da de fechamento, marca d'água em rascunho e cancelado, seleção de exames, 2 vias no controle especial) | `/print/[env]/[doc]` | integração, E2E |
| Resultados em fichas livres com data manual, versões preservadas, anexos PDF/PNG/JPEG cifrados (tipo detectado pelo conteúdo) | `clinical.ts`, `attachments.ts`, `storage.ts` | integração |
| Sinais vitais com IMC; problemas e diagnósticos com CID-10 oficial (DATASUS, 14.233 códigos); alergias no cabeçalho | `clinical.ts`, `patients.ts` | integração |
| Resumo clínico, histórico em árvore com filtros | `chart/modules.tsx` | E2E |
| Atendimento Avulso (espaço pessoal, busca posterior pelo nome, documentos vinculados) | `documents.ts`, `/a/[id]/av/*` | integração, E2E |
| Agenda por dia (habilitável por ambiente) | `agenda.ts`, `/a/[id]/agenda` | manual (build) |
| Exportação cifrada por ambiente (AES-256-GCM + scrypt) e restauração em ambiente novo, com hashes conferidos | `export.ts` | integração |
| Backup e restauração do banco (pg_dump/pg_restore) | `scripts/*.sh` | executado manualmente com sucesso |
| Trilha de auditoria somente-inclusão (metadados, sem conteúdo clínico) | `audit.ts`, gatilhos | integração |
| Segurança HTTP: CSP, HSTS, nosniff, X-Frame-Options DENY, verificação de Origin contra CSRF, cookie httpOnly | `next.config.mjs`, `api.ts` | E2E (401 sem sessão) |
| Unicode/teclado: NFC em toda entrada; busca sem acento; teclas mortas | `text.ts` | unidade, E2E |
| Responsivo (celular, tablet, desktop) e PWA (manifest, ícones, service worker que guarda só o casco estático) | layout, `public/` | E2E @mobile |
| Administração do sistema: usuários, habilitação para assinar, importação de catálogos, auditoria | `/admin` | build/tipos |

## 3.1 Ajustes pedidos em 04/12/2026
- Cancelar evolução (ou qualquer documento) fechada: botão **Cancelar documento** na barra inferior, com justificativa. Depois, **Copiar para corrigir** no aviso do documento cancelado abre um rascunho idêntico para ajustar e fechar e assinar novamente. Teste E2E cobre o fluxo inteiro.
- **Esqueci minha senha** no login: (1) código de recuperação pessoal gerado em *Minha conta* (uso único) ou (2) pedido ao administrador, que gera senha provisória em *Administração*. Sem serviço de e-mail (nenhum contratado).
- Barra lateral: removido o módulo "Sinais vitais"; os sinais vitais ficam dentro da evolução (quadro "Sinais vitais", sem "enfermagem"). Removido "Documentos"; o "Relatório / outro documento" passou a ser aba do módulo **Atestado** (Atestado médico · Declaração de comparecimento · Relatório). Receituário com abas Simples · Controle especial.
- Impressão com **carimbo** (nome, profissão e CRM de quem fechou).
- `scripts/criar-usuario-teste.ts`: cria médico de teste com CRM fictício habilitado a fechar e assinar.

## 4. Testes executados (últimos resultados)
- `npm run lint` (tsc): sem erros.
- `npm run build`: concluído.
- `npm test` (Vitest): **29/29 aprovados** (04/12/2026). Unidade (Unicode, CPF, idade, IMC) e integração com banco real `medcore_test`, cobrindo login, bloqueio, expiração, isolamento, imutabilidade por gatilho, conflito de versão, cópia, estudante/supervisor, cancelamento, CID com autorização, retificação, auditoria imutável, anexos cifrados, export/restore e retenção.
- `npm run test:e2e` (Playwright, Chromium): **11/11 aprovados** (10 no desktop e 1 no celular, Pixel 7), incluindo cancelar → copiar para corrigir → fechar e recuperação de senha por código.
- `npm audit`: 0 vulnerabilidades.

## 5. Problemas encontrados e correções
- O `npm audit` apontou 9 vulnerabilidades. Foram resolvidas com atualização de versões e o override de `postcss`.
- O Drive paginava a listagem. Os arquivos foram baixados pela visualização pública da pasta.
- `output: standalone` é incompatível com `next start`. A opção foi removida e o Docker usa `npm start`.
- O tipo de `restoreEnvironment` era incompatível com os tipos do Prisma. Corrigido com tipo explícito.
- Seletores ambíguos nos testes E2E foram ajustados.
- Hooks fora de ordem na página de configurações foram corrigidos.

## 6. Decisões técnicas (opção mais segura quando não especificado)
1. Sessão em banco (revogável) em vez de JWT.
2. "Fechar e assinar" é **fechamento eletrônico com hash**, não assinatura ICP-Brasil. O texto da interface e da impressão deixa isso explícito.
3. Exclusão de rascunho = status `DESCARTADO`. Correção de fechado = retificação. Cancelamento exige justificativa. Nenhum documento é apagado fisicamente fora de ambiente TESTE.
4. Ambiente real com registros clínicos não pode ser excluído (Lei 13.787/2018: guarda mínima de 20 anos). A alternativa é arquivar.
5. Anexos cifrados em repouso e servidos só por rota autenticada.
6. Nenhum dado clínico no navegador (sem `localStorage`). O autosave vai para o servidor e o PWA guarda somente o casco.
7. O receituário de controle especial começa desabilitado.
8. O CID no atestado exige marcação explícita da autorização do paciente (Res. CFM 1.658/2002).
9. Catálogo de exames inicial marcado "validar com tabela oficial", com importador para tabela oficial.
10. Nenhum provedor de hospedagem foi fixado; a análise está em `HOSPEDAGEM.md`.

## 7. Pendências e limitações (não declaradas como concluídas)
- **Publicação em produção:** não realizada, por falta de autorização, domínio e credenciais.
- **Push para o GitHub:** recusado (403, o app do Claude não tem acesso de escrita ao repositório). Os commits estão locais na sessão.
- Assinatura digital ICP-Brasil (exige certificado ou integração contratada): não implementada.
- Edição offline do prontuário: não implementada, por decisão de segurança.
- CID-11: o esquema suporta, mas a tabela não foi carregada.
- Segundo fator (2FA) e recuperação de senha por **e-mail**: não implementados (não há serviço de e-mail contratado). Há recuperação por código pessoal e por pedido ao administrador.
- Link público de teste: não gerado nesta sessão (o ambiente bloqueia expor serviço à internet).
- Limite de requisições por IP: existe só o bloqueio por conta. Recomenda-se limitar no proxy.
- A geração de PDF é feita pelo navegador ("Imprimir / salvar PDF"); não há PDF gerado no servidor.
- Agenda: visão diária simples, sem recorrência.
- Telas de Agenda e Administração: validadas por build e uso manual, ainda sem E2E dedicado.

## 8. Riscos
- Se a `STORAGE_KEY` for perdida, os anexos ficam ilegíveis. Ela deve ser guardada junto da política de backup.
- Sem 2FA, a segurança depende de senhas fortes e do bloqueio por tentativas.
- O catálogo de exames não oficial pode gerar nomenclatura divergente até a importação oficial.
- O uso clínico real exige adequação à LGPD (bases legais, controlador/operador, RIPD) e validação institucional.
