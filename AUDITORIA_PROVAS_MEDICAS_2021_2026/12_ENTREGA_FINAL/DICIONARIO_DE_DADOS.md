# Dicionário de dados — BASE_CONSOLIDADA_QUESTOES (.csv / .json / aba "Todas as questões")

Uma linha corresponde a uma questão aplicada: 1.600 linhas, de 16 aplicações com 100 questões cada.

| Coluna | Tipo | Descrição |
|---|---|---|
| id_questao | texto | Identificador único `<exame_id>_Q<nnn>` (ex.: ENAMED_2026_Q037) |
| exame_id | texto | Aplicação (ex.: REVALIDA_2024-2, ENARE_2023-2024, ENAMED_2026_REAPLICACAO) |
| exame | texto | ENARE / ENAMED / REVALIDA |
| ciclo | texto | Ciclo/edição conforme o cabeçalho do caderno |
| ano_aplicacao | inteiro | Ano em que a prova foi aplicada |
| data_aplicacao | texto | Data da aplicação ou do documento oficial |
| banca | texto | Banca organizadora (INEP; Instituto AOCP/Ebserh; FGV/Ebserh) |
| caderno | texto | Tipo de caderno usado (um por aplicação, sem duplicação) |
| reaplicacao | bool | True somente para a reaplicação do ENAMED 2026 |
| numero | inteiro | Número da questão no caderno |
| area / area_nome | texto | Grande área: CM Clínica Médica, CIR Cirurgia, GO Ginecologia e Obstetrícia, PED Pediatria, PREV Medicina Preventiva e Social |
| especialidade | texto | Especialidade normalizada (`09_SCRIPTS/normalizacao.py`); `especialidade_original` guarda o rótulo dado na leitura |
| tema | texto | Tema normalizado; `tema_original` guarda o rótulo dado na leitura |
| subtema | texto | O que exatamente a questão pede (forma de cobrança) |
| diagnostico | texto | Diagnóstico/condição central (vazio quando não se aplica) |
| competencia / competencia_nome | texto | Competência avaliada (códigos em `05_AUDITORIA_QUESTOES/classificacao/LEGENDA.md`) |
| nivel_cognitivo / _nome | texto | M memorização, I interpretação, A aplicação, G análise/julgamento |
| complexidade / _nome | texto | B baixa, I intermediária, A alta |
| enunciado, alt_A … alt_E | texto | Texto integral extraído do PDF (Revalida tem 4 alternativas; ENARE e ENAMED têm 5 ou 4, conforme o caderno) |
| n_alternativas | inteiro | Número de alternativas do caderno |
| tem_figura | bool | A questão depende de imagem (ECG, radiografia, foto): consulte o PDF |
| paginas_pdf | texto | Página(s) do PDF original onde a questão está |
| arquivo_prova | texto | Caminho do PDF original (rastreabilidade) |
| fonte_texto | texto | Texto nativo do PDF ou OCR (Revalida 2022/1) |
| gabarito_preliminar / gabarito_definitivo | texto | Resposta segundo o documento indicado; "ANULADA" quando anulada |
| status | texto | VALIDA, ANULADA, EXCLUIDA_DO_CALCULO, VALIDA_EXCLUIDA_DO_CALCULO (INEP/TRI) |
| alteracao_pos_recurso | texto | Mudança entre o gabarito preliminar e o definitivo |
| excluida_calculo | texto | Indicação do documento oficial |
| fonte_gabarito / tipo_fonte | texto | Arquivo-fonte do gabarito e se é OFICIAL ou NÃO OFICIAL |
| observacao | texto | Notas da auditoria |
| anulada | bool | status == ANULADA |
| excluida_calculo_oficial | bool | Excluída do cálculo da nota pelo INEP |
| valida (calculada em analise.py) | bool | Não anulada e não excluída |
| gabarito_oficial | bool | Gabarito vem de documento oficial (ou do definitivo da FGV) |
| gabarito_pendente_validacao | bool | Gabarito de fonte não oficial: PENDENTE DE VALIDAÇÃO |
| item_identico_a | texto | id da questão idêntica em outra aplicação (`ITENS_IDENTICOS.csv`) |
| conta_como_item_unico | bool | False para a cópia duplicada de um item compartilhado entre ENAMED 2025 e Revalida 2025/2. Mantém-se a cópia válida |
| consolidado_principal | bool | True para tudo, exceto a reaplicação |
| finalidade | texto | Uso da prova (seleção de residência, revalidação ou ENAMED) |

## Universos de análise
- **APLICADAS**: consolidado_principal (1.500 questões)
- **VÁLIDAS**: APLICADAS com valida = True (1.413)
- **ÚNICAS**: VÁLIDAS com conta_como_item_unico = True (1.370), usado nos rankings consolidados
- **INEP**: ENAMED + REVALIDA dentro de ÚNICAS, base do escore de prioridade para o ENAMED
