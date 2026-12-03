# MEDCORE PEP — Prontuário Eletrônico do Paciente (web)

Sistema web de prontuário eletrônico com identidade visual própria. Segue a organização e a usabilidade do MV PEP: cabeçalho fixo do paciente, módulos na lateral, folha clínica no centro, histórico à direita e barra de ações embaixo.

- **Pilha:** Next.js 15 (App Router) · React 19 · TypeScript · PostgreSQL 16 · Prisma 6 · Tailwind · zod · argon2id
- **Testes:** Vitest (unidade e integração no banco `*_test`) · Playwright (fluxos completos, desktop e celular)
- **Documentação:** [`docs/REGISTRO.md`](docs/REGISTRO.md) (implementado, pendências, testes, problemas, decisões, riscos) · [`docs/PERMISSOES.md`](docs/PERMISSOES.md) · [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) · [`docs/HOSPEDAGEM.md`](docs/HOSPEDAGEM.md)

## Instalação local

Pré-requisitos: Node 22+ e PostgreSQL 16.

```bash
cd medcore-pep
npm ci
cp .env.example .env
# Edite DATABASE_URL e gere a STORAGE_KEY:
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

npx prisma migrate deploy
# Carrega o CID-10 (DATASUS) e a lista inicial de exames, e cria o administrador:
SEED_ADMIN_PASSWORD='UmaSenhaForte2026' npm run db:seed
# Opcional, só para demonstração: ambiente TESTE com usuários e pacientes fictícios.
SEED_DEMO=true SEED_DEMO_PASSWORD='Demo2026medcore' SEED_ADMIN_PASSWORD='UmaSenhaForte2026' npm run db:seed

npm run build && npm start        # http://localhost:3000
```

No primeiro acesso, o administrador (`admin`) precisa trocar a senha. Depois disso ele cria os usuários em **Administração do sistema** e marca a habilitação **"Fechar e assinar"** após conferir o registro no conselho.

## Docker (servidor próprio)

```bash
cd medcore-pep
cat > .env <<'X'
POSTGRES_PASSWORD=troque-esta-senha
STORAGE_KEY=<32 bytes em base64>
APP_ORIGIN=https://seu-dominio
COOKIE_SECURE=true
X
docker compose up -d --build
docker compose exec -e SEED_ADMIN_PASSWORD='UmaSenhaForte2026' app npx tsx prisma/seed.ts
```

Use sempre HTTPS na frente da aplicação (proxy reverso com TLS) e `COOKIE_SECURE=true`.

## Testes

```bash
# Banco de teste dedicado (o código recusa rodar em banco cujo nome não termine em _test)
createdb medcore_test
DATABASE_URL=postgresql://.../medcore_test npx prisma migrate deploy
npm test                       # unidade e integração
npm run build && npm run test:e2e   # Playwright: sobe o servidor na porta 3100 contra medcore_test
npm run lint                   # verificação de tipos
```

## Backup e restauração

- **Banco e arquivos:** `DATABASE_URL=... ./scripts/backup-db.sh /caminho/backups` (pg_dump, tar dos anexos cifrados, SHA-256 e retenção dos 30 mais recentes). Para restaurar, use `./scripts/restore-db.sh arquivo.dump URL_BANCO_NOVO`, que só aceita banco vazio.
- **Por ambiente:** em *Configurações do ambiente → Exportação completa cifrada*, gere um arquivo `.mcexp` (AES-256-GCM com senha). Ele é restaurado como um ambiente **novo** em *Ambientes → Restaurar exportação*.
- Guarde a `STORAGE_KEY` junto com a política de backup. Sem ela, os anexos não podem ser lidos.

## Avisos importantes

- O **"Fechar e assinar"** finaliza o documento no sistema, que passa a ser imutável. A finalização registra identificação, data/hora e hash SHA-256. **Não é assinatura digital ICP-Brasil.**
- O **catálogo de exames** é uma lista inicial e deve ser validado com a tabela oficial (SIGTAP/TUSS). A importação é feita na Administração.
- O **receituário de controle especial** fica desabilitado até o administrador do ambiente confirmar os requisitos legais.
- Nenhum dado real de pacientes deve ser usado em ambiente de teste, demonstração, captura de tela ou log.
