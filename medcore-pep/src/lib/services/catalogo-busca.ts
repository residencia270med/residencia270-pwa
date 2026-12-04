// Busca nos catálogos (CID-10 e exames) com tolerância a erros, abreviações e nomes de uso clínico.
// Os catálogos ficam em memória no servidor (só códigos e nomes, nenhum dado de paciente).
import { prisma } from "../db";
import { searchKey } from "../text";
import { alternativas, pontuar, termos } from "../busca";
import { CID_SINONIMOS } from "../cid-sinonimos";
import { EXAME_SINONIMOS } from "../exame-sinonimos";

type CidRow = { code: string; description: string; palavras: string[] };
let cidCache: { at: number; rows: CidRow[]; byCode: Map<string, CidRow> } | null = null;
const TTL = 10 * 60 * 1000;
export function limparCacheCid() { cidCache = null; }

async function cidRows() {
  if (cidCache && Date.now() - cidCache.at < TTL) return cidCache;
  const all = await prisma.cidCode.findMany({ where: { version: 10 }, select: { code: true, description: true } });
  const rows = all
    .map((r) => ({ code: r.code, description: r.description, palavras: searchKey(r.description).split(" ").filter(Boolean) }))
    .sort((a, b) => a.code.localeCompare(b.code));
  cidCache = { at: Date.now(), rows, byCode: new Map(rows.map((r) => [r.code, r])) };
  return cidCache;
}

// Dicionário de sinônimos normalizado: frase → códigos.
const SIN_CID: { chave: string[]; codes: string[] }[] = CID_SINONIMOS.flatMap(([nomes, codes]) => nomes.map((n) => ({ chave: searchKey(n).split(" ").filter(Boolean), codes })));

export async function buscarCid(q: string, limit = 30) {
  const query = (q || "").trim();
  if (!query) return [];
  const { rows, byCode } = await cidRows();
  const out: { code: string; description: string; version: number }[] = [];
  const seen = new Set<string>();
  const push = (r: CidRow) => { if (!seen.has(r.code) && out.length < limit) { seen.add(r.code); out.push({ code: r.code, description: r.description, version: 10 }); } };

  // 1) Código: "K50", "k50.1", "K501".
  const cod = query.toUpperCase().replace(/\s/g, "");
  const m = cod.match(/^([A-Z])(\d{1,2})(?:\.?(\d{1,2}))?$/);
  if (m) {
    const pref = m[3] !== undefined && m[2].length === 2 ? `${m[1]}${m[2]}.${m[3]}` : `${m[1]}${m[2]}`;
    for (const r of rows) if (r.code.startsWith(pref)) push(r);
    if (out.length) return out;
  }

  const ts = termos(query);
  // 2) Nomes de uso clínico (siglas, nomes populares, epônimos).
  const sinHits: { score: number; codes: string[] }[] = [];
  for (const s of SIN_CID) {
    const sc = pontuar(ts, s.chave);
    if (sc > 0) sinHits.push({ score: sc + (s.chave.length === ts.length ? 2 : 0), codes: s.codes });
  }
  sinHits.sort((a, b) => b.score - a.score);
  for (const h of sinHits.slice(0, 4))
    for (const pref of h.codes) {
      const exact = byCode.get(pref);
      if (exact) push(exact);
      for (const r of rows) if (r.code.startsWith(pref) && r.code !== pref) { if (r.code.length <= pref.length + 2) push(r); }
    }

  // 3) Descrição oficial (com tolerância a erros de digitação).
  const scored: { r: CidRow; s: number }[] = [];
  for (const r of rows) {
    const s = pontuar(ts, r.palavras);
    if (s > 0) scored.push({ r, s });
  }
  scored.sort((a, b) => b.s - a.s || a.r.code.localeCompare(b.r.code));
  for (const x of scored) push(x.r);
  return out;
}

type ExRow = { id: string; name: string; modality: string | null; code: string | null; source: string; category: string; palavras: string[] };
let exCache: { at: number; rows: ExRow[] } | null = null;
export function limparCacheExames() { exCache = null; }

async function exameRows() {
  if (exCache && Date.now() - exCache.at < 60 * 1000) return exCache.rows;
  const all = await prisma.examCatalogItem.findMany({ where: { active: true } });
  exCache = { at: Date.now(), rows: all.map((r) => ({ id: r.id, name: r.name, modality: r.modality, code: r.code, source: r.source, category: r.category, palavras: searchKey(r.name).split(" ").filter(Boolean) })) };
  return exCache.rows;
}

const SIN_EX: Record<string, string[]> = Object.fromEntries(Object.entries(EXAME_SINONIMOS).map(([k, v]) => [searchKey(k), v.map(searchKey)]));

export async function buscarExames(category: "LABORATORIAL" | "IMAGEM", q: string, limit = 30) {
  const ts = termos(q);
  if (!ts.length) return [];
  const rows = (await exameRows()).filter((r) => r.category === category);
  const combos = alternativas(ts, SIN_EX);
  const scored: { r: ExRow; s: number }[] = [];
  for (const r of rows) {
    let best = -1;
    combos.forEach((c, i) => { const s = pontuar(c, r.palavras); if (s > 0) best = Math.max(best, s - (i ? 0.5 : 0)); });
    // Painel completo ("Análise do líquido ...") aparece antes dos itens isolados.
    if (best > 0) scored.push({ r, s: best + (r.palavras[0] === "analise" ? 2.5 : 0) });
  }
  scored.sort((a, b) => b.s - a.s || a.r.palavras.length - b.r.palavras.length || a.r.name.localeCompare(b.r.name, "pt"));
  return scored.slice(0, limit).map(({ r }) => ({ id: r.id, name: r.name, modality: r.modality, code: r.code, source: r.source }));
}
