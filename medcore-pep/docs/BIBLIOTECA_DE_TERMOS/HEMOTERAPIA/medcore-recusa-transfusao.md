# Termo de recusa de transfusão de sangue e hemocomponentes

| Metadado | Valor |
|---|---|
| Nome do documento | Termo de recusa de transfusão de sangue e hemocomponentes |
| Especialidade | Hemoterapia |
| Instituição de origem | MEDCORE PEP (redação própria) |
| Classificação | D — Pendente de localização ou validação |
| Link da fonte | — (sem fonte externa: modelo MEDCORE) |
| Versão | MEDCORE 1.0 |
| Data de publicação | — |
| Data da última verificação | 2026-12-04 |
| Situação de validação | Modelo oficial não localizado. Redação MEDCORE pendente de validação profissional e jurídica (inclusive sobre limites da recusa em situações de risco iminente de morte e em pacientes menores de idade). |
| Arquivo original | — |
| Arquivo adaptado | `src/lib/termos.ts` (id `medcore-recusa-transfusao`) — só os espaços em branco são preenchidos com o cadastro |

> Modelo redigido pelo MEDCORE com base na legislação citada. NÃO é modelo oficial de sociedade ou órgão. Revise o texto e, se for o caso, adapte ao protocolo do seu serviço antes de usar. Recusa por paciente menor de idade ou em risco iminente de morte exige avaliação específica e registro detalhado em prontuário.

## Texto usado no MEDCORE

Marcadores `{{...}}` são preenchidos com o cadastro; vazio vira `________________`.

```text
Eu, {{nome}}, CPF {{cpf}}, nascido(a) em {{nascimento}}, declaro que o(a) médico(a) {{medico}} ({{crm}}) me explicou, em linguagem clara, a indicação de transfusão de {{campo:hemocomponente}} no meu tratamento, os benefícios esperados, as alternativas disponíveis e os riscos de não realizá-la, incluindo agravamento do meu estado de saúde, sequelas e risco de morte.

Mesmo tendo compreendido essas informações e tendo minhas dúvidas respondidas, de forma livre e consciente, RECUSO a transfusão indicada.

Motivo informado (opcional): {{campo:motivo}}

Estou ciente de que posso rever esta decisão a qualquer momento, comunicando a equipe responsável, e de que continuarei recebendo os demais cuidados disponíveis.
```
