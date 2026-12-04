import { describe, expect, it } from "vitest";
import { preencherTermo, TERMOS, termoById } from "@/lib/termos";

describe("biblioteca de termos", () => {
  it("preenche apenas com dados informados e deixa lacuna no que falta", () => {
    const t = preencherTermo("Eu, {{nome}}, CPF {{cpf}}, RG {{campo:rg}}.", { nome: "Pessoa Fictícia", campos: {} });
    expect(t).toBe("Eu, Pessoa Fictícia, CPF ________________, RG ________________.");
  });
  it("todo termo tem fonte, classificação e data de verificação", () => {
    for (const t of TERMOS) {
      expect(t.id).toBeTruthy();
      expect(t.classificacao).toBeTruthy();
      expect(t.dataVerificacao).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    expect(termoById("febrasgo-laqueadura-2023")?.pasta).toBe("GINECOLOGIA_OBSTETRICIA");
  });
  it("modelos próprios do MEDCORE não se apresentam como de sociedades", () => {
    for (const t of TERMOS.filter((x) => x.id.startsWith("medcore-"))) {
      expect(t.classificacao).toBe("PENDENTE");
      expect(t.origem).not.toMatch(/FEBRASGO|CFM|ANVISA|SBA|SOBED/);
    }
  });
});
