# Termo de consentimento para transfusão de sangue e hemocomponentes

| Metadado | Valor |
|---|---|
| Nome do documento | Termo de consentimento para transfusão de sangue e hemocomponentes |
| Especialidade | Hemoterapia |
| Instituição de origem | MEDCORE PEP (redação própria) |
| Classificação | D — Pendente de localização ou validação |
| Link da fonte | — (sem fonte externa: modelo MEDCORE) |
| Versão | MEDCORE 1.0 |
| Data de publicação | — |
| Data da última verificação | 2026-12-04 |
| Situação de validação | Não foi localizado modelo oficial de termo para o RECEPTOR publicado pelo Ministério da Saúde ou pela ANVISA (a RDC ANVISA 34/2014 trata do termo do DOADOR). Há modelos institucionais (ex.: Beneficência Portuguesa, InCor-USP, Unimed-BH) listados em docs/BIBLIOTECA_DE_TERMOS/RELATORIO.md. Texto redigido pelo MEDCORE: pendente de validação profissional e do serviço de hemoterapia. |
| Arquivo original | — |
| Arquivo adaptado | `src/lib/termos.ts` (id `medcore-transfusao`) — só os espaços em branco são preenchidos com o cadastro |

> Modelo redigido pelo MEDCORE com base na legislação citada. NÃO é modelo oficial de sociedade ou órgão. Revise o texto e, se for o caso, adapte ao protocolo do seu serviço antes de usar. Em caso de urgência com risco de morte, siga o protocolo do serviço e registre em prontuário.

## Texto usado no MEDCORE

Marcadores `{{...}}` são preenchidos com o cadastro; vazio vira `________________`.

```text
Eu, {{nome}}, CPF {{cpf}}, nascido(a) em {{nascimento}}, declaro que fui informado(a) pelo(a) médico(a) {{medico}} ({{crm}}), em linguagem clara, sobre a indicação de transfusão de {{campo:hemocomponente}}.

Indicação clínica: {{campo:indicacao}}

Fui esclarecido(a) de que:

1. A transfusão consiste na administração, pela veia, de sangue ou de componentes do sangue (como hemácias, plaquetas, plasma ou crioprecipitado) obtidos de doadores voluntários, triados e testados conforme as normas sanitárias brasileiras.

2. O benefício esperado é corrigir ou prevenir a falta do componente do sangue indicado, reduzindo riscos à minha saúde e à minha vida.

3. Mesmo com todos os cuidados e testes exigidos, a transfusão tem riscos, em geral pouco frequentes: reações febris ou alérgicas (coceira, manchas na pele), sobrecarga de volume, reações hemolíticas, lesão pulmonar relacionada à transfusão, contaminação bacteriana e, raramente, transmissão de infecções (como hepatites B e C, HIV, HTLV, sífilis e doença de Chagas) não detectadas nos testes pelo período de janela imunológica.

4. Serei acompanhado(a) durante e após a transfusão, e as reações eventuais serão tratadas e notificadas.

5. Quando aplicáveis ao meu caso, foram discutidas as alternativas à transfusão e as consequências de não realizá-la.

6. Tive a oportunidade de fazer perguntas, que foram respondidas de forma satisfatória, e sei que posso retirar este consentimento antes do início da transfusão.

Diante do exposto, de forma livre e esclarecida, AUTORIZO a realização da(s) transfusão(ões) indicada(s) durante este tratamento.
```
