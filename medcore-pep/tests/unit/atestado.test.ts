import { describe, expect, it } from "vitest";
import { localAtestado } from "../../src/lib/atestado";
import { camposConsulta } from "../../src/lib/consulta";

describe("atestado: local do atendimento conforme o ambiente", () => {
  it("avulso, clínica e unidade de saúde", () => {
    expect(localAtestado({ type: "AVULSO" }).antes).toBe("esteve sob meus cuidados médicos");
    expect(localAtestado({ type: "CONSULTORIO", institution: "Clínica Fictícia" })).toEqual({ antes: "foi atendido(a) em consulta médica na", local: "Clínica Fictícia" });
    expect(localAtestado({ type: "USF", institution: "USF Fictícia" })).toEqual({ antes: "foi atendido(a) na", local: "USF Fictícia" });
    expect(localAtestado({ type: "USF", institution: "Vila Fictícia" })).toEqual({ antes: "foi atendido(a) na unidade de saúde", local: "Vila Fictícia" });
    expect(localAtestado({ type: "USF", institution: "" }).antes).toBe("foi atendido(a) nesta unidade de saúde");
  });
});

describe("consulta: campos", () => {
  it("primeira consulta tem 7 itens; consultas antigas continuam legíveis", () => {
    expect(camposConsulta("CONSULTA_PRIMEIRA", {}).map(([k]) => k)).toEqual(["qphda", "medicacoes", "antecedentes", "historiaFamiliar", "exameFisico", "hd", "conduta"]);
    const antiga = camposConsulta("CONSULTA_PRIMEIRA", { qp: "x", avaliacao: "y" }).map(([k]) => k);
    expect(antiga.slice(0, 2)).toEqual(["qp", "hda"]);
    expect(antiga).toContain("avaliacao");
  });
});
