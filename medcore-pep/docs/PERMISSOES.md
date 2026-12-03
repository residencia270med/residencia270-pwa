# Matriz de permissões

Os papéis valem **por ambiente**. Um mesmo usuário pode ter papéis diferentes em ambientes diferentes. A verificação acontece no servidor, em `src/lib/authz.ts`, a cada requisição.

| Capacidade | Administrador | Profissional | Estudante | Secretaria | Leitura |
|---|:-:|:-:|:-:|:-:|:-:|
| Ver/buscar pacientes | ✔ | ✔ | ✔ | ✔ | ✔ |
| Cadastrar/editar paciente | ✔ | ✔ | ✔ | ✔ | — |
| Ver conteúdo clínico | ✔ | ✔ | ✔ | — | ✔ |
| Criar/editar rascunhos | ✔ | ✔ | ✔ (próprios) | — | — |
| Fechar e assinar, retificar, cancelar | ✔¹ | ✔¹ | — | — | — |
| Agenda (se habilitada) | ✔ | ✔ | ver | ✔ | ver |
| Configurar ambiente, vincular membros, exportar | ✔ | — | — | — | — |

¹ Exige ainda, no cadastro do usuário: tipo profissional diferente de Estudante ou Secretaria, conselho registrado e a habilitação `canSign` concedida pelo administrador do sistema.

Regras adicionais:
- **Ambiente arquivado:** todos os papéis ficam somente com consulta.
- **Estudante/interno:** nunca fecha ou assina, mesmo com papel de administrador. O profissional responsável revisa o rascunho e o fecha. A impressão registra "Elaborado por … (estudante/interno) sob supervisão".
- **Cancelar:** só quem fechou o documento ou o administrador do ambiente, sempre com justificativa de no mínimo 10 caracteres.
- **Atendimento Avulso:** espaço pessoal e individual de cada usuário clínico. Não aceita outros membros, não pode ser arquivado nem excluído.
- **Administrador do sistema:** gerencia usuários, catálogos e a auditoria global. Não ganha acesso automático aos ambientes.
