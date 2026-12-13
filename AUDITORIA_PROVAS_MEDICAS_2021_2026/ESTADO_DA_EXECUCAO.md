# ESTADO DA EXECUÇÃO — Auditoria ENARE / ENAMED / REVALIDA (2021–2026)

Última atualização: 2026-12-13 — **CONCLUÍDO**

## Fases
- [x] 1 Inventário e aquisição (Drive do usuário + documentos oficiais INEP e HU Brasil/Ebserh); identificação real dos cadernos (`config.py`)
- [x] 2 Extração: 16 aplicações × 100 = 1.600 questões (Revalida 2022/1 por OCR)
- [x] 3 Classificação questão a questão: 16/16 arquivos em `05_AUDITORIA_QUESTOES/classificacao/`
- [x] 4 Auditoria de gabaritos (`AUDITORIA_GABARITOS.csv`): 81 anuladas, 13 excluídas do cálculo, 200 pendentes de validação (ENARE 2022/23 e 2023/24)
- [x] 5–8 Base consolidada, normalização, estatística, comparação, tendências e prioridades (`build_base.py`, `analise.py`)
- [x] 9 QC: `qc.py`, 15/15 verificações OK
- [x] 10 PDFs (`relatorios.py`), planilha com 14 abas (`planilha.py`), dicionário de dados, pendências e entrega em `12_ENTREGA_FINAL/`

## Números finais
Aplicadas 1.500 · válidas 1.413 · itens únicos válidos 1.370 · 464 temas · prioridades: 36 muito alta / 58 alta / 115 intermediária / 255 complementar.

## Decisões
- ENAMED 2026 = Revalida 2026/2, contado uma única vez; a reaplicação fica em seção separada.
- ENAMED 2025 e Revalida 2025/2 têm 50 itens idênticos, contados uma vez no consolidado de itens únicos (mantida a cópia válida).
- ENARE a partir de 2025/2026 usa a nota do ENAMED.
- Escore de prioridade com peso maior para o padrão INEP, porque o objetivo do usuário é o ENAMED.

## Próximos passos (só quando o usuário pedir)
- Cronograma diário (APK → PWA para iPhone) baseado na matriz de prioridades.
- SES-PE como complemento.
