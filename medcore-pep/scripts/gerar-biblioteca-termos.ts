// Gera docs/BIBLIOTECA_DE_TERMOS/<PASTA>/ a partir de src/lib/termos.ts (fonte única).
// Uso: npx tsx scripts/gerar-biblioteca-termos.ts
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CLASSIFICACAO_LABEL, PASTAS, TERMOS, type Termo } from "../src/lib/termos";

// Os 38 documentos do comando de execução, por pasta (numeração do comando).
const PEDIDOS: Record<Termo["pasta"], string[]> = {
  GINECOLOGIA_OBSTETRICIA: ["1. Manifestação expressa de vontade — esterilização voluntária", "2. Laqueadura tubária", "3. Vasectomia", "4. Inserção de DIU", "5. Retirada de DIU", "6. Cesariana", "7. Histerectomia", "8. Cirurgia ginecológica", "9. Colposcopia", "10. Biópsia ginecológica", "11. Procedimentos obstétricos"],
  HEMOTERAPIA: ["12. Transfusão sanguínea", "13. Transfusão de hemocomponentes", "14. Recusa de transfusão sanguínea", "15. Recusa de tratamento hemoterápico"],
  ANESTESIA_CIRURGIA: ["16. Anestesia geral", "17. Anestesia regional", "18. Anestesia local", "19. Sedação", "20. Procedimentos cirúrgicos", "21. Recusa de procedimento cirúrgico"],
  GASTROENTEROLOGIA_ENDOSCOPIA: ["22. Endoscopia digestiva alta", "23. Colonoscopia", "24. Retossigmoidoscopia", "25. Gastrostomia endoscópica", "26. Procedimentos endoscópicos terapêuticos"],
  DERMATOLOGIA: ["27. Biópsia de pele", "28. Exérese de lesões cutâneas", "29. Pequenas cirurgias dermatológicas", "30. Procedimentos invasivos ambulatoriais"],
  TERMOS_GERAIS: ["31. TCLE", "32. Recusa de procedimento", "33. Recusa de tratamento", "34. Alta a pedido", "35. Ciência de riscos", "36. Autorização de uso de imagem", "37. Compartilhamento de informações médicas", "38. Identificação e autorização de representante legal"],
};

const base = join(__dirname, "..", "docs", "BIBLIOTECA_DE_TERMOS");
for (const pasta of Object.keys(PASTAS) as Termo["pasta"][]) {
  const dir = join(base, pasta);
  mkdirSync(dir, { recursive: true });
  const termos = TERMOS.filter((t) => t.pasta === pasta);
  for (const t of termos) {
    const md = [
      `# ${t.nome}`,
      "",
      "| Metadado | Valor |",
      "|---|---|",
      `| Nome do documento | ${t.nome} |`,
      `| Especialidade | ${t.especialidade} |`,
      `| Instituição de origem | ${t.origem} |`,
      `| Classificação | ${CLASSIFICACAO_LABEL[t.classificacao]} |`,
      `| Link da fonte | ${t.fonte ?? "— (sem fonte externa: modelo MEDCORE)"} |`,
      `| Versão | ${t.versao} |`,
      `| Data de publicação | ${t.dataPublicacao ?? "—"} |`,
      `| Data da última verificação | ${t.dataVerificacao} |`,
      `| Situação de validação | ${t.situacao} |`,
      `| Arquivo original | ${t.fonte ? "Link acima (arquivo de terceiro, não redistribuído neste repositório)" : "—"} |`,
      `| Arquivo adaptado | \`src/lib/termos.ts\` (id \`${t.id}\`) — só os espaços em branco são preenchidos com o cadastro |`,
      "",
      `> ${t.aviso}`,
      "",
      "## Texto usado no MEDCORE",
      "",
      "Marcadores `{{...}}` são preenchidos com o cadastro; vazio vira `________________`.",
      "",
      "```text",
      t.texto,
      "```",
      "",
    ].join("\n");
    writeFileSync(join(dir, `${t.id}.md`), md);
  }
  const readme = [
    `# ${PASTAS[pasta]}`,
    "",
    "## Disponíveis no sistema",
    "",
    ...(termos.length ? termos.map((t) => `- [${t.nome}](./${t.id}.md) — ${CLASSIFICACAO_LABEL[t.classificacao]}`) : ["- Nenhum ainda."]),
    "",
    "## Documentos pedidos no comando (situação detalhada em ../RELATORIO.md)",
    "",
    ...PEDIDOS[pasta].map((x) => `- ${x}`),
    "",
  ].join("\n");
  writeFileSync(join(dir, "README.md"), readme);
}
console.log("Biblioteca gerada em", base);
