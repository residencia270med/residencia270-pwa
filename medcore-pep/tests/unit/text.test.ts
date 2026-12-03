import { describe, expect, it } from "vitest";
import { ageParts, bmi, deepNfc, formatAge, isValidCpf, nfc, searchKey } from "../../src/lib/text";

describe("texto e Unicode", () => {
  it("normaliza teclas mortas (NFD) para NFC", () => {
    const decomposed = "João Conceição — pressão arterial, água, avô";
    expect(nfc(decomposed)).toBe("João Conceição — pressão arterial, água, avô");
    expect(deepNfc({ a: ["é"], b: { c: "ç" } })).toEqual({ a: ["é"], b: { c: "ç" } });
  });
  it("chave de busca ignora acento e caixa", () => {
    expect(searchKey("JOSÉ  da Conceição")).toBe("jose da conceicao");
    expect(searchKey("José")).toBe("jose");
  });
  it("valida CPF pelos dígitos verificadores", () => {
    expect(isValidCpf("529.982.247-25")).toBe(true);
    expect(isValidCpf("529.982.247-24")).toBe(false);
    expect(isValidCpf("111.111.111-11")).toBe(false);
  });
  it("calcula idade e IMC", () => {
    const birth = new Date("2000-03-10T00:00:00Z");
    expect(ageParts(birth, new Date(2026, 2, 9)).years).toBe(25);
    expect(ageParts(birth, new Date(2026, 2, 10)).years).toBe(26);
    expect(formatAge(new Date("2026-01-01T00:00:00Z"), new Date(2026, 2, 15))).toBe("2 meses e 14 dias");
    expect(bmi(70, 175)).toBe(22.86);
  });
});
