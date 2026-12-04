# Termo de consentimento livre e esclarecido — procedimento (modelo geral)

| Metadado | Valor |
|---|---|
| Nome do documento | Termo de consentimento livre e esclarecido — procedimento (modelo geral) |
| Especialidade | Geral |
| Instituição de origem | MEDCORE PEP (redação própria, baseada no Código de Ética Médica, arts. 22 e 34) |
| Classificação | D — Pendente de localização ou validação |
| Link da fonte | https://portal.cfm.org.br/images/PDF/cem2019.pdf |
| Versão | MEDCORE 1.0 |
| Data de publicação | — |
| Data da última verificação | 2026-12-04 |
| Situação de validação | Modelo geral redigido pelo MEDCORE com os elementos do consentimento (descrição, finalidade, benefícios, riscos, alternativas, consequências da não realização). Pendente de validação profissional. |
| Arquivo original | Link acima (arquivo de terceiro, não redistribuído neste repositório) |
| Arquivo adaptado | `src/lib/termos.ts` (id `medcore-tcle-procedimento`) — só os espaços em branco são preenchidos com o cadastro |

> Modelo redigido pelo MEDCORE com base na legislação citada. NÃO é modelo oficial de sociedade ou órgão. Revise o texto e, se for o caso, adapte ao protocolo do seu serviço antes de usar.

## Texto usado no MEDCORE

Marcadores `{{...}}` são preenchidos com o cadastro; vazio vira `________________`.

```text
Eu, {{nome}}, CPF {{cpf}}, nascido(a) em {{nascimento}}, declaro que fui informado(a) pelo(a) médico(a) {{medico}} ({{crm}}), de forma clara e em linguagem acessível, sobre o procedimento abaixo.

Procedimento: {{campo:procedimento}}

Indicação e finalidade: {{campo:finalidade}}

Benefícios esperados: {{campo:beneficios}}

Riscos e complicações possíveis: {{campo:riscos}}

Alternativas disponíveis: {{campo:alternativas}}

Consequências da não realização: {{campo:naoRealizacao}}

Tive a oportunidade de fazer perguntas, que foram respondidas de forma satisfatória. Sei que posso retirar este consentimento a qualquer momento antes da realização do procedimento, sem prejuízo do meu atendimento.

Assim, de forma livre e esclarecida, AUTORIZO a realização do procedimento descrito.
```
