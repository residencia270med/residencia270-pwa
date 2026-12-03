# Arquitetura

```
Navegador (React, PWA: só o casco estático em cache)
   │  HTTPS · cookie de sessão httpOnly/SameSite=Lax · verificação de Origin
Next.js (App Router)
   ├─ src/app/api/**        rotas REST finas → serviços
   ├─ src/lib/services/**   regras de negócio (validação zod, permissões, auditoria)
   ├─ src/lib/auth/**       sessão no servidor (token sha256), argon2id, bloqueio
   ├─ src/lib/storage.ts    anexos cifrados (AES-256-GCM) fora da pasta pública
   └─ src/app/print/**      impressão A4 renderizada no servidor
PostgreSQL 16 (Prisma) + gatilhos de integridade
```

## Garantias aplicadas no banco (migração `init`)
1. Documento `FECHADO` ou `CANCELADO` não pode ter conteúdo, autoria, datas ou hash alterados. A única transição permitida é FECHADO → CANCELADO, e exige justificativa.
2. A exclusão física de documento clínico é bloqueada, exceto em ambiente marcado como TESTE.
3. `AuditEvent` aceita apenas inclusão: atualização e exclusão são recusadas.
4. O CPF, quando informado, precisa ter 11 dígitos. Também é único por ambiente.

## Modelo de documento
`ClinicalDocument.content` guarda um JSON validado por modelo (`src/lib/services/doc-templates.ts`):
- O rascunho aceita campos vazios. O fechamento exige o conteúdo mínimo de cada modelo.
- Salvamento com bloqueio otimista (`version`), o que evita que uma aba sobrescreva outra.
- Salvamento automático do rascunho no servidor a cada 15 s com alterações pendentes, e também com Ctrl+S. **Nada clínico é guardado no navegador.**
- Copiar gera um novo rascunho (`relation=COPIA`). Retificar gera um adendo vinculado (`relation=RETIFICACAO`) e o original fica intacto.
- Todo texto é normalizado para Unicode NFC, por causa das teclas mortas dos teclados ABNT2, US-Intl e Mac. A busca ignora acentos e maiúsculas.

## Fusos e datas
Os campos de data pura (nascimento, data do exame) são `DATE`. Datas e horas são gravadas em UTC e exibidas no fuso `APP_TZ` (padrão `America/Recife`) ou no fuso do navegador.
