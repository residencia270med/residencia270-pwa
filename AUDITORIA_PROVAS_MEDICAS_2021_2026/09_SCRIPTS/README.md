# Scripts — reprodução completa

Rodar dentro de `09_SCRIPTS/` (Python 3 com pandas, PyMuPDF, pdfplumber, matplotlib, reportlab e openpyxl; Tesseract `por` só é necessário para o OCR):

```
python3 extract.py                     # 01_PROVAS_ORIGINAIS → 03_EXTRACAO_DOS_PDFS/*.json
python3 extract_ocr_revalida2022_1.py  # Revalida 2022/1 (PDF sem mapeamento Unicode)
python3 parse_gabaritos.py             # → 05_AUDITORIA_QUESTOES/AUDITORIA_GABARITOS.csv
python3 itens_identicos.py             # → 05_AUDITORIA_QUESTOES/ITENS_IDENTICOS.csv
python3 build_base.py                  # extração + classificação + gabaritos → 04_BASES_DE_DADOS/BASE_CONSOLIDADA_QUESTOES.csv/.json
python3 analise.py                     # → 06_ANALISE_ESTATISTICA/*.csv e 08_GRAFICOS/*.png
python3 qc.py                          # 15 verificações de consistência (sai com erro se alguma falhar)
python3 relatorios.py                  # → 07_RELATORIOS_PDF/*.pdf
python3 planilha.py                    # → 04_BASES_DE_DADOS/BASE_COMPLETA_QUESTOES_2021_2026.xlsx
```

A classificação questão a questão (feita por leitura individual) fica em `05_AUDITORIA_QUESTOES/classificacao/<exame_id>.tsv`. Formato: `numero|area|especialidade|tema|subtema|diagnostico|competencia|nivel|complexidade`. Os códigos estão em `LEGENDA.md`. `config.py` traz o inventário das aplicações e `normalizacao.py` unifica os sinônimos.
