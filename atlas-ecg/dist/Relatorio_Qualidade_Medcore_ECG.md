# Relatório de Qualidade — MEDCORE Manual de Eletrocardiografia, Volume I

Versão: dezembro de 2026 · Atualização bibliográfica: até novembro de 2026

## 1. Síntese

- PDF final: **162 páginas**, A4, sumário clicável (links internos com número de página) e marcadores (bookmarks) por parte, capítulo e seção.
- **41 capítulos** em 11 partes + referências; **147 figuras** no texto (156 arquivos vetoriais SVG gerados); **50 tabelas**; **60 quadros** padronizados (pontos-chave, alerta, erro frequente, raciocínio clínico, evidência).
- **18 fluxogramas** (mínimo exigido: 12); **16 casos clínicos** com a estrutura completa (cenário, ECG, pergunta, raciocínio, diagnóstico, conduta, erro comum).
- Auditoria automática dos traçados: **131/131 verificações aprovadas** em 61 figuras com critérios mensuráveis.

## 2. Checklist do comando

| Requisito | Situação |
|---|---|
| Parte I — ECG normal (fundamentos, derivações, papel, medidas, ondas e intervalos, método de 12 passos + fluxograma) | Concluído (Caps. 1–5) |
| Parte II — Eixo elétrico (hexaxial, faixas, quadrantes, DII, isoelétrica, exemplos angulares, associações; achado × hipótese × confirmação) | Concluído (Cap. 6) |
| Parte III — Alterações por componente (P, PR, QRS, ST, T, QT/QTc) com critérios, causas, diferenciais e risco | Concluído (Caps. 7–12) |
| Parte IV — SCA (IAMCSST por sexo/idade, oclusão sem supra, posterior, VD, aVR, Wellens, de Winter, T hiperaguda, BRE/Sgarbossa/Smith/Barcelona, marca-passo, imitadores, territórios com limitações, algoritmo) | Concluído (Caps. 13–18) |
| Parte V — Bradiarritmias e condução (com reversíveis, nível do bloqueio, instabilidade, condutas AHA 2025) | Concluído (Caps. 19–22) |
| Parte VI — Taquiarritmias (estreito/largo, regular/irregular, estável/instável; TV × TSV com limitações; 'na dúvida, TV') | Concluído (Caps. 23–27) |
| Parte VII — Outras condições (específico × sugestivo × inespecífico) | Concluído (Caps. 28–32) |
| Parte VIII — Diagnóstico diferencial por achado | Concluído (Cap. 33) |
| Parte IX — Algoritmos de 7 passos integrados a sintomas; 'ECG normal não exclui doença' | Concluído (Caps. 34–37) |
| Parte X — Casos clínicos de dificuldade crescente | Concluído (16 casos, Caps. 38–40) |
| Atlas de consulta rápida | Concluído (Parte XI) |
| ≥ 12 fluxogramas obrigatórios | Concluído (18) |
| Padrão A (sem marcação) / B (anotado) / C (comparação) | Concluído para os padrões principais; comparação (C) por painéis e tabelas comparativas |
| Capa e contracapa MEDCORE (arte fornecida pelo autor), folha de rosto, sumário clicável, cabeçalhos, paginação, numeração de figuras/tabelas, quadros | Concluído |
| Referências com DOI/URL e status de verificação | Concluído (48 referências; arquivo separado MD/CSV) |
| Código-fonte editável | Concluído (pasta src/, reconstrução com `python3 src/build.py`) |

## 3. Ilustrações

Todos os traçados são **sintéticos**, gerados por um motor vetorcardiográfico próprio (dipolo 3D projetado nas derivações pelas leis de Einthoven e Goldberger), em papel padrão (25 mm/s, 10 mm/mV, calibração de 1 mV, layout 3×4 + DII longo). Cada figura traz o selo **SINTÉTICO** (ou **SINTÉTICO · AUDITADO** quando passou por verificação numérica) e diagramas anatômicos/conceituais trazem **ESQUEMÁTICO**. Não foram usadas imagens de terceiros — não há pendências de direitos autorais ou licenças.

Fluxogramas: fluxo_assintomatico, fluxo_bav, fluxo_bradi, fluxo_choque, fluxo_dor_toracica, fluxo_eixo, fluxo_infra_t, fluxo_leitura, fluxo_palpitacoes, fluxo_qrs_estreito, fluxo_qrs_largo, fluxo_qrs_largo_ritmo_sinusal, fluxo_qt, fluxo_regularidade, fluxo_sincope, fluxo_sintomas, fluxo_supra, fluxo_taqui_geral.

### Auditoria automática por figura

| Figura | Critérios verificados | Resultado |
|---|---|---|
| ecg_normal | FC 60–100; PR 120–200 ms; QRS < 110 ms; eixo −30° a +90°; QTc < 450 ms; aVR com QRS negativo; V1 rS (S>R); V6 R>S | ✔ |
| ondas_anatomia | PR 120–200; QRS<110; QTc<450 | ✔ |
| eixo_painel | eixo 0°: medido -0°; eixo +60°: medido 60°; eixo +90°: medido 90°; eixo +120°: medido 120°; eixo −30°: medido -30°; eixo −60°: medido -60°; eixo ±180°: medido -180°; eixo −120° (extremo): medido -120° | ✔ |
| atrios_AD | P em DII ≥ 2,5 mm (medido 2.6) | ✔ |
| atrios_AE | P ≥ 120 ms (medido 133 ms); componente negativo de V1 ≥ 1 mm (medido 1.5) | ✔ |
| bre | QRS ≥ 120 ms; V1 predominantemente negativo; V6 sem S significativa; I positivo; ST discordante modesto em V1–V3 (ST/S < 0,25 no ponto J) | ✔ |
| brd | QRS ≥ 120 ms; S em DI e V6 presente; R' em V1 ≥ 5 mm | ✔ |
| bdas | eixo entre −45° e −90°; QRS < 120 ms; qR em aVL; rS em DIII | ✔ |
| bdpi | eixo entre +90° e +180°; QRS < 120 ms; rS em DI | ✔ |
| brd_bdas | QRS ≥ 120; eixo ≤ −45° | ✔ |
| hve | Sokolow-Lyon ≥ 35 mm (medido 43); Cornell > 28 mm (homem) (medido 24); T negativa em V6 | ✔ |
| hvd | eixo > +90°; R/S em V1 > 1; R em V1 ≥ 7 mm | ✔ |
| baixa_voltagem | QRS < 5 mm em todas as periféricas; QRS < 10 mm em todas as precordiais | ✔ |
| wpw | PR < 120 ms (medido 97); QRS ≥ 110 ms (medido 135) | ✔ |
| iam_antigo_inferior | Q ≥ 1 mm em DIII e aVF | ✔ |
| qt_longo | QTc > 500 ms (medido 560) | ✔ |
| qt_curto | QTc ≤ 340 ms (medido 316) | ✔ |
| iamcsst_anterior | supra ≥ 2 mm (J+40) em V2; supra ≥ 2 mm (J+40) em V3; supra ≥ 2 mm (J+40) em V4; infra recíproco em III | ✔ |
| iamcsst_inferior | supra ≥ 1 mm (J+40) em II; supra ≥ 1 mm (J+40) em III; supra ≥ 1 mm (J+40) em aVF; infra recíproco em aVL; supra DIII > DII | ✔ |
| iam_vd | supra em V4R ≥ 0,5 mm (medido 2.3); supra DIII > DII | ✔ |
| iam_posterior | infra ≥ 1 mm em V2 (medido -4.0); supra em V8 ≥ 0,5 mm (medido 1.7); R/S em V2 > 1 | ✔ |
| iam_lateral_alto | supra ≥ 1 mm (J+40) em I; supra ≥ 1 mm (J+40) em aVL; infra recíproco em III | ✔ |
| isquemia_difusa_avr | supra em aVR ≥ 1 mm; infra ≥ 1 mm em V5 e V6; infra em DI e DII | ✔ |
| wellens_A | T bifásica (+/−) em V2; sem supra significativo (<1 mm) | ✔ |
| wellens_B | T negativa profunda e simétrica em V2–V3; progressão de R preservada (R V4 > R V2) | ✔ |
| de_winter | infra do ponto J ≥ 1 mm em V2–V4; T ampla (> 10 mm) em V3; supra leve em aVR | ✔ |
| t_hiperaguda | T ampla e larga desproporcional ao QRS em V2–V3 | ✔ |
| bre_sgarbossa | QRS ≥ 120; supra concordante ≥ 1 mm em V6; infra concordante ≥ 1 mm em V2 | ✔ |
| pericardite | supra em DI, DII, aVF, V2–V6; infra de ST em aVR | ✔ |
| repolarizacao_precoce | supra < 2 mm em V5–V6, côncavo; FC < 60 | ✔ |
| bradi_sinusal | FC < 50 | ✔ |
| pausa_sinusal | pausa ≥ 3 s | ✔ |
| bloqueio_sa | pausa múltipla exata do PP | ✔ |
| ritmo_juncional | FC 40–60 | ✔ |
| bav1 | PR > 200 ms | ✔ |
| mobitz1 | PR progressivo até P bloqueada | ✔ |
| mobitz2 | PR constante antes e depois do bloqueio; QRS largo (BRD) – doença infra-hissiana provável | ✔ |
| bav_2_1 | 2 P : 1 QRS | ✔ |
| bav_avancado | ≥ 2 P consecutivas bloqueadas | ✔ |
| bavt_escape_ventricular | PP regular e RR regular, independentes; FC ventricular < 40 | ✔ |
| bavt_escape_juncional | escape de QRS estreito 40–60 bpm | ✔ |
| taqui_sinusal | FC > 100 com P sinusal | ✔ |
| tam | ≥ 3 morfologias de P, PP/PR variáveis | ✔ |
| fa | irregularidade RR (CV 0.28 > 0,10) | ✔ |
| trn | FC 150–250 | ✔ |
| tv | QRS ≥ 140 ms (medido 181); eixo noroeste (medido -119°) | ✔ |
| fv | ausência de QRS organizados | ✔ |
| cmh | Q profunda ≥ 3 mm em V6 ou aVL; voltagem aumentada (Sokolow 55 mm) | ✔ |
| cmh_apical | T negativa gigante (≥ 10 mm) em V4 | ✔ |
| cavd | T negativa em V1, V2 e V3 | ✔ |
| tep | FC > 100; S em DI ≥ 1,5 mm; T negativa em DIII | ✔ |
| brugada_1 | ponto J ≥ 2 mm em V1 (medido 2.0); T negativa em V1 | ✔ |
| hipercalemia | T apiculada > 10 mm em V3 | ✔ |
| caso01 | PR normal; QRS < 110; eixo normal | ✔ |
| caso02 | FC < 50; PR > 200 | ✔ |
| caso03 | supra DIII > DII; infra aVL; supra V4R ≥ 1 mm | ✔ |
| caso05 | FV < 40 com P independentes | ✔ |
| caso08 | QRS ≥ 140 | ✔ |
| caso09 | QRS ≥ 110; T apiculada | ✔ |
| caso10 | FC > 100 | ✔ |
| caso12 | QTc > 500 | ✔ |

Medidas automáticas: FC, PR, QRS (limiar de 4% da magnitude vetorial), QT, QTc (Bazett), eixo (áreas líquidas em DI e aVF), amplitudes R/S, desvio de ST no ponto J e em J+60 ms, Sokolow-Lyon e Cornell. Detalhes em `build/validacao_figuras.json` (regenerado a cada build).

## 4. Revisões científicas realizadas

- Incorporação da **Quinta Definição Universal de IAM (2026)**: limiares de supra mantidos; nova definição de onda Q (≥ 40 ms e/ou ≥ 25% da R); classificação primária/secundária/relacionada a procedimento; equivalentes de oclusão (posterior, de Winter, Wellens, T hiperaguda, Aslanger, 'bandeira sul-africana'); percentil 99 sexo-específico; registro de inconsistência interna texto × tabela sobre o limiar etário em V2–V3.
- Condutas de emergência alinhadas às **diretrizes AHA 2025** (atropina 1 mg até 3 mg; dopamina 5–20 mcg/kg/min; epinefrina 2–10 mcg/min; CVE: FA ≥ 200 J; TV monomórfica 100 J; adenosina).
- SCA: ACC/AHA 2025 e ESC 2023 (BRE não é equivalente automático de IAMCSST; estratégia invasiva < 2 h / < 24 h).
- FA: ACC/AHA/ACCP/HRS 2023 e ESC 2024 (CHA₂DS₂-VA). Miocardite/pericardite: ESC 2025. Cardiomiopatias: ESC 2023, AHA/ACC 2024 (CMH), Pádua 2020 (CAVD).
- Todos os DOIs citados (47, em 45 referências) foram conferidos na API Crossref (autor, ano, volume); paginações não retornadas pela Crossref foram omitidas em vez de reproduzidas de memória.
- Uma menção a uma diretriz brasileira de FA de 2025 foi **removida** por não ter sido possível confirmar seus metadados (DOI).
- Revisão de coerência figura × texto: legendas e casos reescritos quando o traçado não exibia claramente o que o texto afirmava (ex.: dissociação AV no caso 8).

## 5. Limitações

- Traçados sintéticos são idealizados (sem ruído fisiológico, variabilidade morfológica e artefatos reais, exceto quando intencionais). Recomenda-se complementar com bancos de ECG reais de uso educacional (ex.: PTB-XL/PhysioNet).
- Acesso integral a alguns documentos foi parcial (resumos, páginas oficiais, metadados). Não verificados: DOI/paginação da Parte 9 (SAV adulto) das diretrizes AHA 2025 (citada pela página oficial); DOIs das versões Eur Heart J e Circulation da Quinta Definição Universal; paginações de várias diretrizes publicadas em Circulation.
- Não foi identificada diretriz eletrocardiográfica da SBC posterior à de 2022; não foram identificadas novas diretrizes ACC/AHA/HRS/ESC de bradicardia, síncope, arritmias ventriculares ou canalopatias publicadas até novembro de 2026. Se publicadas após a data de corte, não estão contempladas.
- Percentuais de sensibilidade/especificidade citados são faixas aproximadas da literatura e variam conforme a população estudada.
- Material educacional: doses e condutas devem ser conferidas nos documentos originais e protocolos institucionais.

## 6. Conteúdo do pacote

- `Medcore_Manual_de_Eletrocardiografia_Vol1.pdf` — manual final, com capa e contracapa MEDCORE.
- `Referencias_Medcore_ECG.md` / `.csv` — referências com DOI/URL e status de verificação.
- `Relatorio_Qualidade_Medcore_ECG.md` / `.pdf` — este relatório.
- `fonte_editavel/` — código-fonte (HTML/CSS do texto, motor de ECG em Python, diagramas, fluxogramas Graphviz, script de build) e figuras SVG.
