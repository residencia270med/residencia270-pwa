# Relatório de Qualidade — MEDCORE Manual de Eletrocardiografia, Volume I

Versão: dezembro de 2026 · Atualização bibliográfica: até novembro de 2026

## 1. Síntese

- PDF final: **245 páginas**, A4, sumário clicável (links internos com número de página) e marcadores (bookmarks) por parte, capítulo e seção.
- **44 capítulos** em 11 partes + referências; **208 figuras** no texto (226 arquivos vetoriais SVG gerados); **67 tabelas**; **85 quadros** padronizados (pontos-chave, alerta, erro frequente, raciocínio clínico, evidência, dica de plantão, analogia, laudo).
- **20 ECGs reais** do PTB-XL (CC BY 4.0) como painéis C e exercícios; listas de figuras e tabelas, índice remissivo, pergunta-guia em 40 capítulos e remissões internas clicáveis.
- **18 fluxogramas** (mínimo exigido: 12); **16 casos clínicos** com a estrutura completa (cenário, ECG, pergunta, raciocínio, diagnóstico, conduta, erro comum).
- Auditoria automática dos traçados: **307/307 verificações aprovadas** em 124 figuras com critérios mensuráveis.

## 2. Checklist do comando

| Requisito | Situação |
|---|---|
| Parte I — ECG normal (fundamentos, derivações, papel, medidas, ondas e intervalos, método de 12 passos + fluxograma) | Concluído (Caps. 1–5) |
| Parte II — Eixo elétrico (hexaxial, faixas, quadrantes, DII, isoelétrica, exemplos angulares, associações; achado × hipótese × confirmação) | Concluído (Cap. 6) |
| Parte III — Alterações por componente (P, PR, QRS, ST, T, QT/QTc) com critérios, causas, diferenciais e risco | Concluído (Caps. 7–12) |
| Parte IV — SCA (IAMCSST por sexo/idade, oclusão sem supra, posterior, VD, aVR, Wellens, de Winter, T hiperaguda, BRE/Sgarbossa/Smith/Barcelona, marca-passo, imitadores, territórios com limitações, algoritmo) | Concluído (Caps. 13–18) |
| Parte V — Bradiarritmias e condução (com reversíveis, nível do bloqueio, instabilidade, condutas AHA 2025) | Concluído (Caps. 19–22) |
| Parte VI — Taquiarritmias (estreito/largo, regular/irregular, estável/instável; TV × TSV com limitações; 'na dúvida, TV') | Concluído (Caps. 23–27) |
| Parte VII — Outras condições (específico × sugestivo × inespecífico) | Concluído (Caps. 28–34; 32 marca-passo/CDI e 34 pediátrico novos na 2ª rodada) |
| Parte VIII — Diagnóstico diferencial por achado | Concluído (Cap. 35) |
| Parte IX — Algoritmos de 7 passos integrados a sintomas; 'ECG normal não exclui doença' | Concluído (Caps. 36–40; 40 hospital geral novo na 2ª rodada) |
| Parte X — Casos clínicos de dificuldade crescente | Concluído (16 casos, Caps. 41–43) |
| Atlas de consulta rápida | Concluído (Parte XI) |
| ≥ 12 fluxogramas obrigatórios | Concluído (18) |
| Padrão A (sem marcação) / B (anotado) / C (ECG real) | Painel C com ECG real do PTB-XL em 14 padrões; sem registro adequado no PTB-XL: TV, hipercalemia, pericardite, repolarização precoce, Brugada (declarado no livro) |
| Revisão comparativa com o Manual de Eletrocardiografia Cardiopapers e o guia (2ª rodada) | Concluída: só técnicas, formatos e lacunas de conteúdo, redigidos de forma original e conferidos na SBC 2022 e demais fontes; ver CHANGELOG |
| Exercícios com gabarito (Treine o olhar + Apêndice B) | Concluído nas Partes III–VI (7 exercícios); Parte VII sem bloco de exercícios |
| Listas de figuras/tabelas, índice remissivo, pergunta-guia, remissões internas | Concluído |
| Infográfico de abertura por Parte | Não realizado nesta rodada |
| Capa e contracapa MEDCORE (arte fornecida pelo autor), folha de rosto, sumário clicável, cabeçalhos, paginação, numeração de figuras/tabelas, quadros | Concluído |
| Referências com DOI/URL e status de verificação | Concluído (52 referências; arquivo separado MD/CSV) |
| Código-fonte editável | Concluído (pasta src/, reconstrução com `python3 src/build.py`) |

## 3. Ilustrações

A maior parte dos traçados é **sintética**, gerada por um motor vetorcardiográfico próprio (dipolo 3D projetado nas derivações pelas leis de Einthoven e Goldberger), em papel padrão (25 mm/s, 10 mm/mV, calibração de 1 mV, layout 3×4 + DII longo). Cada figura traz o selo **SINTÉTICO** (ou **SINTÉTICO · AUDITADO** quando passou por verificação numérica) e diagramas anatômicos/conceituais trazem **ESQUEMÁTICO**. Os **ECGs reais** vêm do PTB-XL v1.0.3 (PhysioNet, CC BY 4.0), com atribuição no rodapé de cada traçado (nº do registro, licença e processamento aplicado: só correção da linha de base por mediana móvel) e selo **REAL · PTB-XL nº · CC BY 4.0**; cada um passa por três checagens automáticas (anotação do padrão = 100, FC medida × GE 12SL, medida 12SL que define o padrão). Nenhuma figura, traçado, texto ou analogia do material Cardiopapers foi reproduzido. As 7 ilustrações anatômicas e didáticas do Capítulo 1 em diante (coração com o sistema de condução, sequência de ativação batimento a batimento, cargas na célula, analogia da ambulância, pessoa com as derivações, nomenclatura do QRS e potencial de ação com os íons) são desenhos vetoriais originais gerados por `src/ilustracoes.py`; seguem ideias didáticas comuns ao ensino de ECG, sem copiar nenhum desenho.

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
| lupa_sae | P em DII ≥ 120 ms (medido 145); componente terminal de V1 ≥ 1 mm (medido 1.7); componente terminal de V1 ≥ 40 ms (medido 88) | ✔ |
| lupa_wpw | PR < 120 ms (medido 94); QRS ≥ 110 ms (medido 135) | ✔ |
| lupa_brd | QRS ≥ 120 ms (medido 145); S em V6 presente (≥ 2 mm) | ✔ |
| lupa_bre | QRS ≥ 120 ms (medido 144); V1 predominantemente negativo | ✔ |
| lupa_qt_tangente | QTc (Bazett) > 470 ms (medido 518); tangente termina antes do fim 'verdadeiro' da T do modelo, como esperado (Δ = 40 ms, ≤ 60) | ✔ |
| lupa_iam_inferior | supra DIII (4.2) > DII (3.3); infra recíproco em aVL (medido -2.6 mm); supra ≥ 1 mm em DII e DIII | ✔ |
| lupa_posterior | infra ≥ 1 mm em V2; supra ≥ 0,5 mm em V8; R/S em V2 > 1 | ✔ |
| lupa_de_winter | infra do ponto J ≥ 1 mm (medido -3.6); T > 10 mm (medido 16.5) | ✔ |
| lupa_sgarbossa_smith | BRE habitual: ST/S > −0,25 (medido -0.04); supra discordante ≥ 1 mm no painel positivo (medido 5.0); razão ST/S ≤ −0,25 no painel positivo (medido -0.30) | ✔ |
| lupa_trn_pseudo_r | pseudo r' presente na TRN (deflexão terminal +0.4 mm); ausente em sinusal (-0.0 mm) | ✔ |
| lupa_tv_dissociacao | FC atrial < FC ventricular (PP 732 > RR 353); ≥ 3 P marcadas na janela | ✔ |
| lupa_cavd_epsilon | entalhe positivo pós-QRS em V1 (Δ +1.1 mm); T negativa em V1 | ✔ |
| lupa_brugada_1x2 | tipo 1: elevação do J ≥ 2 mm (medido 3.7); tipo 2: elevação ≥ 0,5 mm (medido 1.7) | ✔ |
| escada_bav1 | PR medido > 200 ms em todos | ✔ |
| escada_mobitz1 | PR progressivo [160, 250, 300, 330] antes da P bloqueada | ✔ |
| escada_mobitz2 | PR constante antes e depois da P bloqueada | ✔ |
| escada_bav_2_1 | razão P:QRS = 2:1 (14:7) | ✔ |
| escada_bav_avancado | ≥ 2 P consecutivas bloqueadas | ✔ |
| escada_bavt_ventricular | nenhuma P conduzida; escape < 40/min | ✔ |
| escada_bavt_juncional | escape 40–60/min com QRS estreito | ✔ |
| escada_trn | ativação atrial ≤ 90 ms após o início do QRS (RP muito curto) | ✔ |
| escada_trav | RP (QRS → P retrógrada) > 70 ms | ✔ |
| laudo_modelo | FC 72 bpm (medido 72); PR 175 ms (medido 175); P 146 ms ≥ 120 (medido 146); QRS 80 ms (medido 80); QTc 400 ms (medido 400); eixo +19° (medido 19); Sokolow 43,5 mm > 35 (medido 43.5); Cornell 24 mm ≤ 28 em homem (medido 24.0); Morris 1,6 mm × 88 ms (medido 1.6 × 88); strain V6: infra 1,1 mm e T −4,1 mm (medido -1.1 / -4.1) | ✔ |
| mesmo_ecg_ganho_velocidade | 2N dobra a amplitude (29.0 = 2 × 14.5); N/2 reduz à metade (7.2); 50 mm/s dobra o RR no papel (40 mm = 2 × 20) | ✔ |
| hipercalemia_serie | QRS aumenta com a gravidade (83 < 122 < 181 < 306); após cálcio o QRS estreita (83 < 181) | ✔ |
| galeria_supra_st | Oclusão aguda (DA): ST em J+40 ms > 0 (medido +6.3 mm); Pericardite aguda: ST em J+40 ms > 0 (medido +3.3 mm); Repolarização precoce: ST em J+40 ms > 0 (medido +2.4 mm); HVE (supra discordante): ST em J+40 ms > 0 (medido +0.9 mm); BRE (supra discordante): ST em J+40 ms > 0 (medido +2.4 mm); Brugada tipo 1: ST em J+40 ms > 0 (medido +3.1 mm) | ✔ |
| evolucao_iam_12d | supra no ponto J de V3 máximo em 1–2 h (3.2 mm ≥ 2); semanas: ST de V3 sem supra (-1.2 mm) | ✔ |
| troca_eletrodos_lado_a_lado | DI negativo com braços trocados; aVR positivo com braços trocados; aVF inalterado | ✔ |
| mp_aai | toda espícula atrial seguida de QRS a intervalo fixo (200–200 ms); QRS conduzido estreito (83 ms < 120); frequência de estimulação 70/min | ✔ |
| mp_vvi | sem espícula enquanto há QRS próprio (FC 80 > 60): inibição normal; 1ª espícula 1000 ms após o último QRS sentido (escape = 1000); QRS estimulado largo (142 ms ≥ 120) | ✔ |
| mp_vdd | toda P seguida de espícula ventricular a 160 ms; nenhuma espícula atrial; FC ventricular acompanha a sinusal (75/min) | ✔ |
| mp_undersensing | espículas a intervalo fixo, ignorando os QRS próprios (assíncrono); 2 espícula(s) 120–300 ms após QRS próprio (sobre ST/T); 4 espícula(s) sem captura por refratariedade, não por perda de captura | ✔ |
| mp_oversensing | pausa sem espícula de 3100 ms, maior que o intervalo básico (1000 ms); a pausa coincide com o ruído de miopotenciais | ✔ |
| esv_regua | acoplamento + pausa = 1600 ms = 2 × RR (1600 ms): pausa compensatória; ESV larga (156 ms ≥ 120) | ✔ |
| esv_padroes | Bigeminismo: alternância N–V em todo o trecho; Par (dupla): maior sequência de ESV = 2; TV não sustentada: 5 ESV seguidas a 167/min (≥ 3 e > 100/min; < 30 s); R sobre T: ESV começa antes do fim da T anterior (64 ms antes) | ✔ |
| esv_vsvd | ESV positiva em DII, DIII e aVF (eixo inferior); ESV negativa em V1 (morfologia de BRE); aVL negativa; QRS da ESV 156 ms ≥ 120 | ✔ |
| ped_lactente | FC 150 dentro de 106–182 (7–30 dias, Tab. 13.2 SBC); PR 107 ms dentro de 70–140; QRS 59 ms dentro de 20–80; eixo 98° dentro de 70–160; R > S em V1 (R 9.4 × S 1.3 mm); R de V1 9.4 mm < 18 mm; T negativa em V1 | ✔ |
| ped_escolar | FC 95 dentro de 65–133 (5–8 anos); PR 132 ms dentro de 90–160; QRS 71 ms dentro de 30–80; eixo 69° dentro de 10–139; T negativa em V1, V2, V3, V4 (padrão juvenil: V1 a V3/V4) e positiva em V5–V6; R de V1 2.8 mm < 10 mm | ✔ |
| nivel0_observadores | A (alinhado) registra positivo; B (oposto) registra negativo; C (perpendicular) registra quase nada | ✔ |
| cabos_cores | cores conforme SBC 2022: RA vermelho, LA amarelo, RL preto, LL verde | ✔ |
| arritmia_sinusal_pp | variação do PP 190 ms, dentro de 160–220 ms (SBC 2022, 3.2.3.1); P idêntica e PR constante em todos os batimentos; FC média 64 bpm em 50–99 | ✔ |
| lupa_q_patologica | II: Q 26 ms, 2.9 mm = 33% da R (8.7 mm): ≥ 40 ms e/ou ≥ 25% da R (5ª DUIM); aVF: Q 35 ms, 4.2 mm = 307% da R (1.4 mm): ≥ 40 ms e/ou ≥ 25% da R (5ª DUIM) | ✔ |
| ex_mobitz1 | PR progressivo (160 → 260 → 310 ms) até P bloqueada, depois reinicia; PP constante (800 ms) | ✔ |
| real_normal | anotação PTB-XL NORM = 100.0; FC medida 79 × 12SL 79 bpm (tolerância 10%); 12SL: QRS 86 ms < 120 e PR 148 ms em 120–200 | ✔ |
| real_wpw | anotação PTB-XL WPW = 100.0; FC medida 61 × 12SL 61 bpm (tolerância 10%); 12SL: PR 90 ms < 120 e QRS 112 ms ≥ 110 | ✔ |
| real_brd | anotação PTB-XL CRBBB = 100.0; FC medida 57 × 12SL 58 bpm (tolerância 10%); 12SL: QRS 168 ms ≥ 120 | ✔ |
| real_bre | anotação PTB-XL CLBBB = 100.0; FC medida 75 × 12SL 75 bpm (tolerância 10%); 12SL: QRS 146 ms ≥ 120 | ✔ |
| real_bdas | anotação PTB-XL LAFB = 100.0; FC medida 74 × 12SL 74 bpm (tolerância 10%); 12SL: eixo -59° entre −45° e −90° | ✔ |
| real_hve | anotação PTB-XL LVH = 100.0; FC medida 93 × 12SL 93 bpm (tolerância 10%); 12SL: QRS 82 ms < 120 (sem bloqueio de ramo) | ✔ |
| real_iam_anterior | anotação PTB-XL ASMI = 100.0; FC medida 88 × 12SL 88 bpm (tolerância 10%); anotação de estágio agudo (Stadium I); estágio anotado: Stadium I | ✔ |
| real_iam_inferior | anotação PTB-XL IMI = 100.0; FC medida 69 × 12SL 70 bpm (tolerância 10%); anotação de estágio agudo (Stadium I); estágio anotado: Stadium I | ✔ |
| real_bav1 | anotação PTB-XL 1AVB = 100.0; FC medida 54 × 12SL 54 bpm (tolerância 10%); 12SL: PR 240 ms > 200 | ✔ |
| real_bavt | anotação PTB-XL 3AVB = 100.0; FC medida 41 × 12SL 40 bpm (tolerância 10%); 12SL: FC ventricular 40 bpm < 50 | ✔ |
| real_fa | anotação PTB-XL AFIB = 100.0; FC medida 81 × 12SL 81 bpm (tolerância 15%); 12SL: sem PR mensurável (sem P) | ✔ |
| real_flutter | anotação PTB-XL AFLT = 100.0; FC medida 62 × 12SL 54 bpm (tolerância 20%); 12SL: sem PR mensurável | ✔ |
| real_esv | anotação PTB-XL PVC = 100.0; FC medida 74 × 12SL 74 bpm (tolerância 10%); 12SL: QRS dos batimentos sinusais 98 ms < 120 | ✔ |
| real_ex_hve | anotação PTB-XL LVH = 100.0; FC medida 99 × 12SL 99 bpm (tolerância 10%); 12SL: QRS 88 ms < 120 | ✔ |
| real_ex_bifasc | anotação PTB-XL CRBBB = 100.0; FC medida 72 × 12SL 72 bpm (tolerância 10%); 12SL: QRS 142 ms ≥ 120 e eixo -67° ≤ −45° | ✔ |
| real_ex_iam | anotação PTB-XL ASMI = 100.0; FC medida 54 × 12SL 54 bpm (tolerância 10%); anotação de estágio agudo (Stadium I); estágio anotado: Stadium I | ✔ |
| real_ex_bavt | anotação PTB-XL 3AVB = 100.0; FC medida 41 × 12SL 40 bpm (tolerância 10%); 12SL: FC ventricular 40 < 50 e QRS 138 ≥ 120 | ✔ |
| real_ex_fa | anotação PTB-XL AFIB = 100.0; FC medida 105 × 12SL 103 bpm (tolerância 15%); 12SL: sem PR e FC 103 > 100 | ✔ |
| real_ex_flutter | anotação PTB-XL AFLT = 100.0; FC medida 128 × 12SL 128 bpm (tolerância 10%); 12SL: sem PR mensurável | ✔ |
| real_marcapasso | anotação PTB-XL PACE = 100.0; FC medida 70 × 12SL 70 bpm (tolerância 10%); 12SL: QRS estimulado 184 ms ≥ 120 | ✔ |

Medidas automáticas: FC, PR, QRS (limiar de 4% da magnitude vetorial), QT, QTc (Bazett), eixo (áreas líquidas em DI e aVF), amplitudes R/S, desvio de ST no ponto J e em J+60 ms, Sokolow-Lyon e Cornell. Detalhes em `build/validacao_figuras.json` (regenerado a cada build).

## 4. Revisões científicas realizadas

- Incorporação da **Quinta Definição Universal de IAM (2026)**: limiares de supra mantidos; nova definição de onda Q (≥ 40 ms e/ou ≥ 25% da R); classificação primária/secundária/relacionada a procedimento; equivalentes de oclusão (posterior, de Winter, Wellens, T hiperaguda, Aslanger, 'bandeira sul-africana'); percentil 99 sexo-específico; registro de inconsistência interna texto × tabela sobre o limiar etário em V2–V3.
- Condutas de emergência alinhadas às **diretrizes AHA 2025** (atropina 1 mg até 3 mg; dopamina 5–20 mcg/kg/min; epinefrina 2–10 mcg/min; CVE: FA ≥ 200 J; TV monomórfica 100 J; adenosina).
- SCA: ACC/AHA 2025 e ESC 2023 (BRE não é equivalente automático de IAMCSST; estratégia invasiva < 2 h / < 24 h).
- FA: ACC/AHA/ACCP/HRS 2023 e ESC 2024 (CHA₂DS₂-VA). Miocardite/pericardite: ESC 2025. Cardiomiopatias: ESC 2023, AHA/ACC 2024 (CMH), Pádua 2020 (CAVD).
- Todos os DOIs citados (47, em 45 referências) foram conferidos na API Crossref (autor, ano, volume); paginações não retornadas pela Crossref foram omitidas em vez de reproduzidas de memória.
- Uma menção a uma diretriz brasileira de FA de 2025 foi **removida** por não ter sido possível confirmar seus metadados (DOI).
- **2ª rodada (dezembro de 2026)** — conferidos no texto integral da Diretriz SBC 2022: cores dos cabos e troca de eletrodos (2.1.2.x), filtros (2.1.1), ritmo sinusal (3.1.1–3.1.2), arritmia sinusal (3.2.3.1), sinais de SAD (6.1.2), Romhilt-Estes, Sokolow, Cornell, Peguero (6.1.4.x), SVD e critério de Seattle (6.1.5.x), extrassístoles (5.1.4.3.1), marca-passo (seção 14), ECG pediátrico (Tabela 13.2). Divergência interna da SBC sobre QTc pediátrico (440 × 460 ms) apresentada no texto, sem resolução arbitrária.
- Novas referências: [49] PTB-XL, [50] PTB-XL+, [51] Goldberger 2000 (PhysioNet), [52] Bernstein 2002 (código NBG) — DOIs conferidos.
- Correção de critério no relatório de contraste: a definição de Q patológica do MEDCORE (5ª DUIM, ≥ 40 ms e/ou ≥ 25% da R) foi mantida; nenhum critério foi rebaixado para o de outra fonte.
- Revisão de coerência figura × texto: legendas e casos reescritos quando o traçado não exibia claramente o que o texto afirmava (ex.: dissociação AV no caso 8).

## 5. Limitações

- Traçados sintéticos são idealizados; os painéis C do PTB-XL cobrem 14 padrões. Para TV, hipercalemia, pericardite, repolarização precoce e Brugada não foi encontrado registro do PTB-XL com anotação inequívoca, e não há painel C.
- Comportamento do marca-passo sob ímã: omitido por falta de fonte verificada nesta rodada.
- Não há correlação com imagem (eco, ressonância, cineangiografia) nas figuras.
- Acesso ao Manual Cardiopapers: lido no Google Drive do usuário apenas para contraste; o arquivo não foi copiado para o repositório nem para o pacote.
- Medidas automáticas GE 12SL citadas nas legendas reais são as publicadas no PTB-XL+; onde a medida própria divergiu da afirmação do laudo automático (baixa voltagem, exercício VI.1), o livro mostra os números e não endossa o laudo.
- Acesso integral a alguns documentos foi parcial (resumos, páginas oficiais, metadados). Não verificados: DOI/paginação da Parte 9 (SAV adulto) das diretrizes AHA 2025 (citada pela página oficial); DOIs das versões Eur Heart J e Circulation da Quinta Definição Universal; paginações de várias diretrizes publicadas em Circulation.
- Não foi identificada diretriz eletrocardiográfica da SBC posterior à de 2022; não foram identificadas novas diretrizes ACC/AHA/HRS/ESC de bradicardia, síncope, arritmias ventriculares ou canalopatias publicadas até novembro de 2026. Se publicadas após a data de corte, não estão contempladas.
- Percentuais de sensibilidade/especificidade citados são faixas aproximadas da literatura e variam conforme a população estudada.
- Material educacional: doses e condutas devem ser conferidas nos documentos originais e protocolos institucionais.

## 6. Conteúdo do pacote

- `Medcore_Manual_de_Eletrocardiografia_Vol1.pdf` — manual final, com capa e contracapa MEDCORE.
- `Referencias_Medcore_ECG.md` / `.csv` — referências com DOI/URL e status de verificação.
- `Relatorio_Qualidade_Medcore_ECG.md` / `.pdf` — este relatório.
- `fonte_editavel/` — código-fonte (HTML/CSS do texto, motor de ECG em Python, diagramas, fluxogramas Graphviz, script de build) e figuras SVG.
