# Hospedagem — análise (sem publicação)

O sistema **não foi publicado**. A publicação depende de autorização, de um domínio, de contas contratadas e de credenciais que ainda não existem. Também não foi criada nenhuma integração com provedor. A análise abaixo serve de apoio à decisão.

Requisitos que restringem a escolha:
- PostgreSQL gerenciado com backup automático e recuperação em um ponto do tempo (PITR).
- Disco persistente ou armazenamento de objetos para os anexos cifrados.
- Processo Node de longa duração: o login usa argon2 nativo.
- Dados de saúde com residência no Brasil, recomendada pela LGPD (art. 11) e pelas boas práticas do CFM.
- HTTPS obrigatório.

| Opção | Prós | Contras |
|---|---|---|
| **VPS/servidor próprio com Docker Compose** (este repositório já traz o compose) | Controle total; dados podem ficar no Brasil; custo previsível | Exige quem administre atualizações, TLS, firewall e backups externos |
| **Nuvem com região São Paulo** (AWS sa-east-1, GCP southamerica-east1, Azure Brazil South): contêiner + Postgres gerenciado | Backup e PITR gerenciados; dados no Brasil; escalável | Custo maior; configuração de rede e IAM |
| **PaaS (Render, Railway, Fly.io)** | Implantação simples a partir do Dockerfile | Região brasileira nem sempre disponível; avaliar a residência dos dados |
| **Serverless/edge (Vercel, Cloudflare Workers)** | Fácil para o front-end | Disco efêmero (anexos exigiriam S3/R2); função curta; argon2 nativo e Prisma exigem adaptação; **não recomendado sem refatoração** |

**Recomendação mais segura:** usar a imagem Docker deste repositório em infraestrutura com região no Brasil, com um Postgres gerenciado (PITR ativo), um volume persistente para `/data/storage` e um proxy TLS. Os backups lógicos diários (`scripts/backup-db.sh`) devem ir para um destino externo cifrado.

Checklist antes de publicar:
1. `.env` de produção com segredos novos: `POSTGRES_PASSWORD`, `STORAGE_KEY`, `COOKIE_SECURE=true` e `APP_ORIGIN` com o domínio real.
2. HTTPS válido; acesso direto ao banco bloqueado.
3. Seed somente com `SEED_ADMIN_PASSWORD` forte, sem `SEED_DEMO`.
4. Catálogo de exames validado ou importado da tabela oficial.
5. Rotina de backup testada, incluindo um teste de restauração.
6. Política de privacidade, termo de uso e definição do controlador e do operador (LGPD).
