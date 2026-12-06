# MEDCORE — Manual de Eletrocardiografia, Vol. I · Plano da 2ª rodada (para aprovação)

> **Status (dez/2026): executado.** P1 completo; P2 completo com as exceções declaradas no CHANGELOG; P3 completo exceto infográficos por Parte. Ver `docs/CHANGELOG_VOL1_2a_RODADA.md`.

Data: 05/12/2026 · Base: `01_AUDITORIA_COMPLETA` (auditoria MEDCORE × Cardiopapers), guia Cardiopapers anexado, minha re-auditoria do PDF atual (162 p.).

## 0. O que foi possível verificar

| Fonte | Resultado |
|---|---|
| Auditoria (MD/PDF) | Lida inteira. |
| Imagens de referência do guia | Conferidas. **O índice do §7 está deslocado em alguns arquivos:** `15_zoom_BAV1…` é a página de pré-excitação (p. 40), `24_laudo_modelo…` é a página-divisória "Roteiro para laudar", `26_BAV_zoom_inset_D2` é a hipercalemia (p. 78). Não muda o plano: as técnicas descritas existem no guia. |
| Manual Cardiopapers 1ª ed. (Drive, ID 1qMgw…) | **Lido inteiro (398 p., como imagem)** após o compartilhamento por link. Contraste capítulo a capítulo em `CONTRASTE_MEDCORE_x_MANUAL_CARDIOPAPERS.md`. Único item [CONFIRMAR NO MANUAL] (exercícios): **confirmado — o Manual não tem exercícios**, só 4 ECGs resolvidos no Cap. 17. |
| PTB-XL (PhysioNet) | Acessível daqui; licença **CC BY 4.0** confirmada na página do projeto; biblioteca `wfdb` instalável. Painel C com ECG real é viável. |
| Observação | A cópia do guia anexada tem marca d'água de um canal de redistribuição ("medvideos.su"). Reforça a regra: nada dele entra no MEDCORE, só técnica. |

## 1. Re-auditoria: concordo, discordo, acrescento

**Confirmados no PDF atual**
- 12 passos em duas ordens (Cap. 5/Fig. 5.1 × tabela do Cap. 41). ✔
- QRS normal inconsistente (Fig. 1.x "< 110–120"; Tab. 4.1 "< 110"; Cap. 41 "< 110–120"). ✔
- Título de tabela órfão: Tab. 10.1 no pé da p. 47, tabela na p. 48 (e casos semelhantes 17.1, 18.1, 19.1). ✔
- Selo "Nível X" sobreposto ao texto do enunciado dos casos (ex.: p. 144). ✔
- Linha "FC 50–100 bpm (SBC: 50–100)" redundante no Cap. 41. ✔

**Discordância parcial**
- §4.2 bradicardia: a auditoria diz que o Cap. 19 "inverte a atribuição". Não inverte: a ACC/AHA/HRS 2018 de fato usa < 50 bpm. O problema real é o Cap. 19 abrir com "< 60" enquanto o Cap. 5 usa "< 50". Vou harmonizar: **< 50 bpm (SBC 2022 e ACC/AHA/HRS 2018); < 60 bpm é o limiar clássico ainda encontrado em livros-texto**, com remissão única.

**Achados novos (meus)**
1. Após a troca para MEDCORE, o texto ainda chama a obra de "este atlas" em vários pontos (Apresentação, "Como usar este atlas", relatório). Padronizar para "este manual" (a Parte XI continua "Atlas de consulta rápida").
2. **Contracapa × conteúdo:** a contracapa promete "ECGs reais e comentados", e hoje o livro é 100% sintético. Os painéis C do PTB-XL **resolvem essa contradição**. Se você não aprovar o PTB-XL, a contracapa precisa ser corrigida.
3. Fig. 10.1 (morfologias de ST): o rótulo "Supra + T hiperaguda / 'Lápide' (tombstone)" transborda o quadro.
4. Onze figuras A já geradas não são usadas (BDAS, BDPI, HVD, CMH, CAVD, digital, hipocalemia, hipotermia, repolarização precoce, IAM inferior antigo, hexaxial exemplo): viram matéria-prima dos exercícios "Treine o olhar".
5. Sumário: as Partes aparecem sem "Parte I, II…" (só o título); acrescentar o número.
6. Casos: falta, em alguns, a linha de seguimento/destino. Entra junto com o campo LAUDO.

## 2. Plano priorizado

### P1 — muda a qualidade percebida
| # | Item | Onde | Novo? | Páginas |
|---|---|---|---|---|
| 1.1 | Corrigir inconsistências (12 passos em blocos Técnica/Ritmo-átrios/QRS/Repolarização/Síntese em todos os lugares; bradicardia; QRS < 110 / 110–119 / ≥ 120; redundância FC; "atlas"→"manual") | Caps. 1, 5, 9, 19, 34, 41; Figs. 5.1/41.1 refeitas | — | 0 |
| 1.2 | Diagramação: título+tabela inseparáveis; selo "Nível" fixo no canto do quadro; cabeçalhos curtos por Parte; rótulo da Fig. 10.1; marcar reproduções de fluxogramas ("reprodução da Fig. X") | CSS + Caps. 10, 17–19, 33, 38–40 | — | +1 |
| 1.3 | **Insets de lupa com cotas** (3–4×, grade visível, setas bidirecionais com valor medido pelo motor) nas 13 figuras da §3.3 | Caps. 7, 8, 9, 12, 14, 15, 16, 24, 26, 28, 30 | figuras novas (B+lupa) | +8 |
| 1.4 | **Diagramas em escada (laddergram)** A / AV / V acima do DII longo | Cap. 21 (BAV 1º, Mobitz I, II, 2:1, avançado, BAVT ×2) + TRN/TRAV | 8 figuras | +3 |
| 1.5 | **Laudo-modelo** dos 12 passos com valores medidos + conclusão no padrão SBC | fim do Cap. 5 | seção nova | +3 |
| 1.6 | Campo **LAUDO** em cada um dos 16 casos (+ destino) | Caps. 38–40 | — | +4 |
| 1.7 | **Apêndice A — Frases padronizadas de laudo (SBC 2022)**, por achado. Só incluo frases que eu conseguir conferir no texto da diretriz (é de acesso aberto); o que não conferir, não entra. | apêndice | novo | +6 |
| 1.8 | **Figuras "mesmo paciente"**: N/2N/N÷2/50 mm/s; hipercalemia em série (5 níveis) + após cálcio; galeria de supra de ST (6 painéis: oclusão, pericardite, RP, HVE, BRE, Brugada); IAM evolução em 12 derivações; troca de eletrodos × correto | Caps. 3, 13, 17, 31, 32 | ~6 figuras | +6 |
| 1.9 | **Painel C — ECG real PTB-XL** nos 14 padrões prioritários (normal, FA, flutter, BRD, BRE, HVE, IAM inferior, IAM anterior, WPW, BAVT*, TV*, hipercalemia*, pericardite*, repolarização precoce). Renderizado no mesmo papel/grade, legenda "ECG REAL · PTB-XL, registro nº … · CC BY 4.0", crédito completo nas referências. *Os marcados com asterisco podem não existir no PTB-XL com qualidade didática (é uma base de ECGs de repouso; TV e hipercalemia são raros). Se não houver registro adequado, digo qual ficou sem painel C, em vez de forçar. | Partes III–VII | ~10–14 figuras | +10 |
| 1.10 | **Novos capítulos / expansões**: (a) **Marca-passo e CDI** (código NBG, AAI/VVI/DDD/VVIR, estimulação do sistema de condução, TRC, ímã, disfunções com 1 figura cada; remissão ao Cap. 16); (b) **Extrassístoles ventriculares** (nomenclatura, pausa compensatória com régua, origem pela morfologia — VSVD etc., carga e cardiomiopatia, R sobre T); (c) **ECG pediátrico normal** (FC/eixo/dominância de VD por idade, T negativa V1–V3, QTc; tabela de valores de referência publicada e conferida); (d) **"ECG no hospital geral"**: capítulo-ponte em tabela de remissões | Partes VI–VII | 3 caps. + 1 seção; ~12 figuras | +25 |

### P2 — alto valor
| # | Item | Onde | Páginas |
|---|---|---|---|
| 2.1 | **Nível 0 — "O ECG em 5 minutos: a ideia de vetor"** com analogia **original** (farol/sombra), diagrama "3 observadores = 3 derivações" e regra de ouro; fisiologia celular passa a "aprofundamento" | início do Cap. 1 | +4 |
| 2.2 | **Analogias originais** em quadro com aviso "simplificação didática" (BAV/ônibus, reentrada/pista, recíproca/gangorra, T colina/montanha/barraca) | Caps. 1, 10, 11, 21, 24 | +1 |
| 2.3 | Novo quadro **"DICA DE PLANTÃO"** (6º tipo, cor própria, 1–3 por capítulo) + atualização de "Como usar" | todos | +3 |
| 2.4 | **Parte técnica**: cores dos cabos AHA × IEC (figura original), ângulo de Louis, amputação, excesso de gel, V7–V9/V3R–V4R na prática com ECG de rótulos reescritos, checklist de aquisição; artefatos ampliados | Caps. 2 e 32 | +5 |
| 2.5 | **Quantificação**: colunas S/E na tabela de HVE (só com fonte conferida), Romhilt-Estes em tabela própria, Sokolow passo a passo (inset), S V5/V6 ≥ 7 mm na HVD, Peñaloza-Tranchesi, Cabrera em box histórico com ressalva, arritmia sinusal com PP medido (critério numérico conferido na SBC 2022), 3 critérios de ritmo sinusal + raciocínio vetorial, QRS "para trás" no plano horizontal, quadro "Evidência" sobre o limite de 50 bpm, Q patológica com cotas (5ª DUIM) | Caps. 4, 5, 7, 9 | +4 |
| 2.6 | **"Treine o olhar"**: 2–3 traçados sem legenda ao fim de cada capítulo das Partes III–VII (sintéticos + PTB-XL) e **Apêndice B — gabarito comentado** | Partes III–VII + apêndice | +22 |

### P3 — refinamento
| # | Item | Páginas |
|---|---|---|
| 3.1 | **Pergunta-guia** em destaque na abertura de cada capítulo + 1 parágrafo "desmontando o erro comum" | +0 (cabe na abertura) |
| 3.2 | **Infográfico-resumo** de 1 página ao fim de cada Parte (FC, eixo em 3 perguntas, hiperK em linha do tempo, BAV em 1 página, taquicardia em 1 página…) | +11 |
| 3.3 | **Índice remissivo**, **lista de figuras**, **lista de tabelas e quadros**, links internos nas remissões ("ver Cap. 32") e bookmarks já existentes revisados | +14 |

## 3. Totais e entregáveis
- Estimativa: **162 → ≈ 290 páginas** (P1 ≈ +69, P2 ≈ +39, P3 ≈ +25). A maior parte do aumento vem dos capítulos novos, exercícios, apêndices e índices.
- Novos: 3 capítulos (marca-passo, extrassístoles, pediátrico), 1 capítulo-ponte (hospital geral), seção Nível 0, laudo-modelo, Apêndice A (frases SBC), Apêndice B (gabarito), índice remissivo, listas; ≈ 70–80 figuras novas ou refeitas.
- Toda figura nova/alterada passa pela auditoria automática (FC, PR, QRS, QT/QTc, eixo, ST); figuras PTB-XL recebem medição do mesmo motor, registrada no relatório.
- Entrega: PDF novo, Relatório de Qualidade atualizado e **CHANGELOG** (cada mudança → capítulo → seção da auditoria).
- Regras mantidas: nada copiado da Cardiopapers; critérios do MEDCORE prevalecem; A/B(/C); selos "SINTÉTICO · AUDITADO" e "REAL · PTB-XL · CC BY 4.0"; o que não puder ser verificado fica dito, não suposto.

## 4. Decisões que preciso de você
1. **OK geral** para executar P1 → P2 → P3 nessa ordem?
2. **PTB-XL (painel C)**: aprova? (Também resolve a promessa "ECGs reais" da contracapa.)
3. **Volume**: ~290 páginas está bom, ou prefere cortar os exercícios (−22) e/ou os infográficos (−11)?
4. ~~Manual no Drive~~ — resolvido: lido e contrastado.
