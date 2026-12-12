# ESTADO DA EXECUÇÃO — Auditoria ENARE / ENAMED / REVALIDA (2021–2026)

Última atualização: 2026-12-12

## Concluído
- [x] Fase 1 — Inventário/aquisição: provas do Drive do usuário (pasta "APP - RESIDÊNCIA/PROVAS NA ÍNTEGRA") + documentos OFICIAIS baixados do INEP (download.inep.gov.br) e HU Brasil/Ebserh.
- [x] Identificação real dos cadernos (nomes do Drive estavam deslocados em 1 ano — ver config.py `nota_arquivo`).
- [x] Fase 2 — Extração: 16 aplicações × 100 = 1.600 questões localizadas (09_SCRIPTS/extract.py; Revalida 2022/1 via OCR: extract_ocr_revalida2022_1.py).
- [x] Fase 4 — Gabaritos: 05_AUDITORIA_QUESTOES/AUDITORIA_GABARITOS.csv (09_SCRIPTS/parse_gabaritos.py).

## Em andamento
- [ ] Fase 3 — Classificação questão a questão (05_AUDITORIA_QUESTOES/classificacao/<exame>.csv), por lotes.

## A fazer
- [ ] Fase 5–8 — Estatística, comparação, tendências, prioridades (09_SCRIPTS/analise.py)
- [ ] Fase 10 — Planilha, CSV/JSON, PDFs

## Decisões
- ENAMED 2026 = Revalida 2026/2 (mesmo caderno e gabarito definitivo idêntico) → contado UMA vez.
- ENAMED 2026 reaplicação → seção separada, fora do consolidado principal.
- ENAMED 2025 e Revalida 2025/2 (mesmo dia, itens em comum segundo nota do INEP) → testes distintos; itens idênticos são marcados e deduplicados no consolidado "itens únicos".
- ENARE a partir de 2025/2026 (acesso direto) usa a nota do ENAMED.

## Pendências documentais
- ENARE 2022/2023 e 2023/2024: gabarito oficial definitivo não localizado no portal HU Brasil (usada imagem do Drive; anulações não confirmadas).
- ENARE 2020/2021 (1ª edição, prova em jan/2021) fora do escopo do usuário (ciclos 2021/2022 em diante).
