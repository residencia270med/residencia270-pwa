import { beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../../src/lib/db";
import { assertTestDb, seedCatalogs } from "../helpers";
import { buscarCid, buscarExames } from "../../src/lib/services/catalogo-busca";
import { CID_SINONIMOS } from "../../src/lib/cid-sinonimos";

beforeAll(async () => {
  assertTestDb(process.env.DATABASE_URL!);
  await seedCatalogs(prisma);
});

const primeiro = async (q: string) => (await buscarCid(q))[0]?.code;
const nomes = async (c: "LABORATORIAL" | "IMAGEM", q: string) => (await buscarExames(c, q)).map((x) => x.name);

describe("CID-10", () => {
  it("todo código do dicionário de nomes clínicos existe na tabela oficial", async () => {
    const codes = new Set((await prisma.cidCode.findMany({ select: { code: true } })).map((r) => r.code));
    const faltando = CID_SINONIMOS.flatMap(([n, cs]) => cs.filter((c) => !codes.has(c)).map((c) => `${n[0]} → ${c}`));
    expect(faltando).toEqual([]);
  });
  it("encontra por nome oficial, nome clínico, sigla, erro de digitação e código", async () => {
    expect(await primeiro("doença de Crohn")).toBe("K50");
    expect(await primeiro("chron")).toBe("K50");
    expect(await primeiro("retocolite ulcerativa")).toBe("K51");
    expect(await primeiro("AVC")).toBe("I64");
    expect(await primeiro("iam")).toBe("I21");
    expect(await primeiro("dpoc")).toBe("J44");
    expect(await primeiro("pneumunia")).toBe("J18");
    expect(await primeiro("covid")).toBe("U07.1");
    expect(await primeiro("K501")).toBe("K50.1");
    expect(await primeiro("síndrome de Down")).toBe("Q90");
    expect(await primeiro("fibromialgia")).toBe("M79.7");
  });
});

describe("exames", () => {
  it("laboratoriais: líquidos, culturas e siglas", async () => {
    expect((await nomes("LABORATORIAL", "paracentese"))[0]).toMatch(/^Análise do líquido ascítico/);
    expect((await nomes("LABORATORIAL", "toracocentese"))[0]).toMatch(/^Análise do líquido pleural/);
    expect(await nomes("LABORATORIAL", "urocultura")).toContain("Urocultura com antibiograma");
    expect(await nomes("LABORATORIAL", "gasa")).toContain("Gradiente de albumina soro-ascite (GASA)");
    expect((await nomes("LABORATORIAL", "eas"))[0]).toMatch(/Sumário de urina/);
    expect((await nomes("LABORATORIAL", "hemoglobna glicada"))[0]).toMatch(/Hemoglobina glicada/);
  });
  it("imagem: com e sem contraste, siglas", async () => {
    const tc = await nomes("IMAGEM", "tc cranio contraste");
    expect(tc).toContain("Tomografia computadorizada de crânio com contraste");
    expect(tc).toContain("Tomografia computadorizada de crânio sem contraste");
    expect(await nomes("IMAGEM", "rm joelho")).toContain("Ressonância magnética de joelho com contraste");
    expect((await nomes("IMAGEM", "angiotc torax")).some((n) => /tromboembolismo/.test(n))).toBe(true);
    expect((await nomes("IMAGEM", "eda"))[0]).toBe("Endoscopia digestiva alta");
  });
});
