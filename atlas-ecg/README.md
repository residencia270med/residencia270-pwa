# MEDCORE — Manual de Eletrocardiografia, Volume I — fonte editável

Atlas em português brasileiro (atualização bibliográfica até novembro de 2026), gerado a partir de HTML/CSS (WeasyPrint) e de um motor próprio de síntese de ECG.

## Estrutura
- `src/content/*.html` — texto do atlas, um arquivo por parte (editar aqui).
- `src/assets/` — arte da capa e contracapa (arquivo original `capa_completa.png` e recortes frente/verso).
- `src/style.css`, `src/template.html` — projeto editorial (A4, cabeçalhos, quadros, numeração).
- `src/ecg/` — motor vetorcardiográfico (`engine.py`), padrões patológicos (`patterns.py`), medições (`measure.py`), renderização em papel milimetrado (`render.py`).
- `src/figures_ecg.py`, `src/cases_ecg.py` — catálogo de figuras e casos, com auditoria automática dos critérios.
- `src/diagrams.py` (diagramas esquemáticos), `src/flows.py` (fluxogramas Graphviz).
- `src/referencias.py` — fonte única das referências (gera o capítulo e os arquivos MD/CSV).
- `src/relatorio.py` — relatório de qualidade; `src/empacotar.py` — ZIP final.

## Reconstrução
Requisitos: Python 3.10+, numpy, matplotlib, WeasyPrint, Graphviz (`dot`), fonte Inter.
```
python3 src/build.py          # figuras + PDF (use --no-figs para reaproveitar figuras)
python3 src/relatorio.py      # relatório de qualidade
python3 src/empacotar.py      # ZIP em dist/
```
