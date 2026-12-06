# CHANGELOG — MEDCORE Manual de Eletrocardiografia, Vol. I · 2ª rodada (dezembro de 2026)

Cada linha liga a mudança ao item do plano (`docs/PLANO_REVISAO_VOL1_v2.md`, derivado da §6 da auditoria MEDCORE × Cardiopapers), ao local no livro e ao commit. Fontes de contraste: Manual de Eletrocardiografia Cardiopapers (1ª ed.) e o guia Cardiopapers. Deles vieram **só** técnicas de apresentação, ideias de formato e lacunas de conteúdo. Nenhuma figura, traçado, texto ou analogia foi copiado. Todo critério novo foi conferido na fonte primária citada.

Resultado: 162 → **229 páginas**; 44 capítulos; 202 figuras (todas numeradas e listadas); **307/307 verificações automáticas** aprovadas; 52 referências.

## P1 — muda a qualidade percebida

| Item | Mudança | Onde | Commit |
|---|---|---|---|
| 1.1 | 12 passos harmonizados em blocos; bradicardia < 50 bpm (SBC 2022, ACC/AHA/HRS 2018) em todo o livro; faixas de QRS; "atlas" → "manual" | Caps. 1, 5, 9, 19, 34, 41 | fd068ea |
| 1.2 | Título e tabela inseparáveis; selo "Nível" fixo; cabeçalhos curtos; reproduções de fluxogramas marcadas | CSS; Caps. 10, 17–19, 33, 38–40 | fd068ea |
| 1.3 | 13 lupas com cotas medidas no próprio sinal | Caps. 7–9, 12, 14–16, 24, 26, 28, 30 | fd068ea |
| 1.4 | 9 diagramas em escada (BAV 1º, Mobitz I/II, 2:1, avançado, BAVT ×2, TRN, TRAV) | Caps. 21, 24 | fd068ea |
| 1.5 | Laudo-modelo dos 12 passos com valores medidos e conclusão no padrão SBC; linha de Romhilt-Estes detalhada (voltagem e TAV não pontuam) | Cap. 5 | 51046a9, 11cb802 |
| 1.6 | Campo LAUDO + destino nos 16 casos | Caps. 41–43 | 51046a9 |
| 1.7 | Apêndice A: denominações padronizadas de laudo (SBC 2022), só com frases conferidas | Apêndice A | 51046a9 |
| 1.8 | Figuras "mesmo paciente": ganho/velocidade, hipercalemia em série + cálcio, galeria de supra de ST, evolução do IAM (V2–V4 × 4 momentos), troca de eletrodos lado a lado | Caps. 3, 13, 17, 31, 33 | 6eb8855 |
| 1.9 | Painel C com ECG real PTB-XL (CC BY 4.0) em 14 padrões, com 3 checagens automáticas por traçado | Partes I, III–VII | 9f83acf |
| 1.10 | Capítulos novos: 32 Marca-passo/ressincronizador/CDI (NBG, Bernstein 2002); 33 Troca de eletrodos e artefatos; 34 ECG pediátrico normal (Tab. 13.2 SBC); 40 ECG no hospital geral; Cap. 27 expandido (ESV) | Partes VI, VII, IX | 1a0acc9 |

**Pendências declaradas (P1):** sem painel C para TV, hipercalemia, pericardite, repolarização precoce e Brugada (não há registro inequívoco no PTB-XL). Comportamento sob ímã omitido por falta de fonte verificada.

## P2 — alto valor

| Item | Mudança | Onde | Commit |
|---|---|---|---|
| 2.1 | "Nível 0 — a regra que explica quase tudo": figura dos três observadores (auditada: A positivo, B negativo, C isodifásico) e analogia original (torcida no estádio) | Cap. 1 | 11cb802 |
| 2.2 | Quadro **Analogia** (classe CSS nova, aviso "simplificação didática"): torcida (Cap. 1), gangorra/recíproca (Cap. 10), porteiro/BAV (Cap. 21), rotatória/reentrada (Cap. 24) | Caps. 1, 10, 21, 24 | 11cb802 |
| 2.3 | Quadro **Dica de plantão** (classe nova, cor própria): 11 dicas, cada uma apoiada em texto já referenciado do capítulo; "Como usar" atualizado | Caps. 2, 5, 12, 14 (duas), 21, 24, 26, 29, 31, 32 | 11cb802 + este commit |
| 2.4 | Técnica de registro: figura original das cores dos cabos (SBC 2022, 2.1.2) com mnemônico do semáforo; nota sobre o padrão norte-americano; ângulo de Louis passo a passo; checklist com itens SBC (2.1.1, 2.1.3.x: filtros, gel contínuo, interferências, tremor); tabela de troca de eletrodos completa (2.1.2.2–2.1.2.5) | Caps. 2, 33 | 11cb802 |
| 2.5 | Quantificação: ritmo sinusal (SBC 3.1.1–3.1.2) e arritmia sinusal com PP medido (3.2.3.1, figura auditada: 190 ms); Peñaloza-Tranchesi e Sodi-Pallares (6.1.2); tabela própria de Romhilt-Estes, versão SBC (6.1.4.1), com limitações; critério de Seattle e qR × rsR′ na SVD (6.1.5.x); lupa da onda Q com cotas (5ª DUIM, auditada) | Caps. 4, 7, 9 | 11cb802 |
| 2.6 | "Treine o olhar" (7 exercícios: 6 ECGs reais PTB-XL + 1 tira sintética de Mobitz I) e **Apêndice B**, com gabarito comentado que cita medidas GE 12SL e amplitudes medidas no sinal | Partes III–VI, Apêndice B | 0e8d3ec |

**Não feito em P2 (declarado):** analogia da onda T (Cap. 11); colunas de sensibilidade/especificidade na tabela de HVE (exigiriam fonte conferida por critério); Sokolow passo a passo em lupa; S V5/V6 ≥ 7 mm na HVD (não localizado na SBC 2022; não incluído); quadro histórico de Cabrera; bloco de exercícios da Parte VII. O quadro "Evidência" sobre 50 bpm não foi criado porque o Passo 2 do Cap. 5 e a abertura do Cap. 19 já trazem a justificativa com referências; foi acrescentada uma Dica de plantão.

## P3 — refinamento

| Item | Mudança | Commit |
|---|---|---|
| 3.1 | Pergunta-guia na abertura dos capítulos 1–40 (casos e consulta rápida não têm) | este commit |
| 3.2 | Infográfico-resumo por Parte — **não realizado** nesta rodada | — |
| 3.3 | Lista de figuras (202), lista de tabelas (54 com título), índice remissivo (103 termos, primeira menção por capítulo), 40 remissões "Capítulo N" clicáveis; numeração das listas gerada pela mesma regra do CSS e conferida (ex.: Fig. 9.17) | este commit |

## 3ª etapa — tom explicativo e ilustrações (pedido do leitor)

| Mudança | Onde | Commit |
|---|---|---|
| Texto reescrito em tom explicativo, menos acadêmico: o mecanismo vem antes do critério (o que acontece na célula e no circuito), frases mais curtas, analogias marcadas como simplificação | Todo o livro (frente, Partes I–X, Apêndice B) | 52fb85b, 56be468, este commit |
| Siglas evitadas no texto corrido e nos títulos (escritas por extenso); nas tabelas, figuras e laudos, onde o espaço é curto, ficam as siglas consagradas, todas explicadas numa lista de **47 siglas** na frente do livro | Todo o livro; "Como usar" | este commit |
| Capítulo 1 refeito: ambulância na avenida (analogia original), cargas + e − na célula, potencial de ação com a entrada e a saída de cada íon em palavras, eletrofisiologia do sistema de condução (nó sinusal, átrios, nó AV, His e ramos, Purkinje, hierarquia de marca-passos) e um batimento passo a passo em 8 quadros | Cap. 1 | 52fb85b |
| 7 ilustrações originais (`src/ilustracoes.py`): coração aberto com o sistema de condução; sequência de ativação com vetor e traçado; cargas na célula; ambulância e observadores; pessoa com eletrodos e triângulo de Einthoven; nomenclatura do QRS; potencial de ação com íons | Caps. 1, 2, 4 | 52fb85b, 56be468 |
| Índice remissivo atualizado para achar os termos escritos por extenso (103 termos) | Índice | este commit |

Nenhum critério, número, referência ou limiar foi alterado na reescrita: um verificador comparou, bloco a bloco, os números e as chamadas de referência do texto antigo com os do novo. As poucas diferenças apontadas eram de forma ("2 × RR" virou "dois ciclos"; "BAV 1º grau" virou "PR longo"), conferidas uma a uma. Resultado: **242 páginas**; 307/307 verificações automáticas aprovadas.

## Referências acrescentadas
[49] PTB-XL v1.0.3 (PhysioNet, DOI 10.13026/kfzx-aw45) · [50] PTB-XL+ (Sci Data 2023;10:279) · [51] Goldberger 2000 (PhysioNet, Circulation) · [52] Bernstein 2002 (código NBG, PACE). Todos os DOIs conferidos.

## Regras mantidas
- Nenhum critério do MEDCORE rebaixado. Exemplo: Q patológica pela 5ª DUIM (≥ 40 ms e/ou ≥ 25% da R) mantida, com correção no documento de contraste.
- Selos "SINTÉTICO · AUDITADO", "REAL · PTB-XL nº · CC BY 4.0" e "ESQUEMÁTICO" em todas as figuras novas.
- PDFs do Manual Cardiopapers e do guia não foram versionados nem incluídos no pacote.
