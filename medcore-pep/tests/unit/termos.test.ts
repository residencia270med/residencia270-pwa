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

import { preencherTermo as pt2 } from "../../src/lib/termos";
import { describe as d2, it as it2, expect as ex2 } from "vitest";
d2("preenchimento", () => {
  it2("dados preenchidos não deixam traço; vazio vira linha; CRM não repete a sigla", () => {
    const r = pt2("CPF {{cpf}}, residente na {{endereco}}, RG {{campo:rg}}, inscrito no CRM sob o nº {{crm}}.", { cpf: "000.000.000-00", endereco: "Rua Fictícia, 1", crm: "CRM 00000/PE", campos: {} });
    ex2(r).toBe("CPF 000.000.000-00, residente na Rua Fictícia, 1, RG ________________, inscrito no CRM sob o nº 00000/PE.");
  });
});
