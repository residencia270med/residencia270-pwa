// Busca tolerante usada nos catálogos (CID-10 e exames).
// - ignora acentos, maiúsculas e pontuação;
// - cada palavra digitada pode ser o início de uma palavra do texto ("tomo" → tomografia);
// - aceita pequenos erros de digitação ("chron" → crohn, "pneumunia" → pneumonia);
// - palavras de ligação (de, da, do, com...) não atrapalham.
import { searchKey } from "./text";

export const STOP = new Set(["de", "da", "do", "das", "dos", "e", "a", "o", "as", "os", "na", "no", "nas", "nos", "em", "por", "para", "ao", "aos", "um", "uma"]);

/** Distância de edição (Damerau simplificada: inclui troca de letras vizinhas), com corte. */
export function distancia(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const m = a.length, n = b.length;
  let prev2: number[] = [];
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= n; j++) {
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur.push(v);
      if (v < best) best = v;
    }
    if (best > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[n];
}

const tolerancia = (t: string) => (t.length >= 8 ? 2 : t.length >= 4 ? 1 : 0);

/**
 * Pontua o quanto um termo casa com a lista de palavras do texto.
 * 3 = palavra igual; 2 = início de palavra; 1 = com erro de digitação; 0 = não casa.
 */
export function casaTermo(t: string, palavras: string[]): number {
  let best = 0;
  const tol = tolerancia(t);
  for (const w of palavras) {
    if (w === t) return 3;
    if (w.startsWith(t)) best = Math.max(best, 2);
    else if (best < 1 && tol && w.length >= 3) {
      // erro de digitação na palavra inteira ou no início dela ("pneumun" → pneumonia)
      if (distancia(t, w, tol) <= tol || (w.length > t.length && distancia(t, w.slice(0, t.length), tol) <= tol)) best = 1;
    }
  }
  return best;
}

export function termos(q: string): string[] {
  const all = searchKey(q || "").split(" ").filter(Boolean);
  const sem = all.filter((t) => !STOP.has(t));
  return sem.length ? sem : all;
}

/**
 * Pontua um texto para uma lista de termos (todos precisam casar). Retorna -1 se algum não casar.
 * Também dá bônus quando o primeiro termo está no início do texto.
 */
export function pontuar(ts: string[], palavras: string[]): number {
  let total = 0;
  for (const t of ts) {
    const s = casaTermo(t, palavras);
    if (!s) return -1;
    total += s;
  }
  if (ts.length && palavras[0]?.startsWith(ts[0])) total += 2;
  return total;
}

/**
 * Expande abreviações/sinônimos: cada termo da busca vira uma lista de alternativas (frases).
 * Ex.: "tc cranio" → [["tc"], ["tomografia computadorizada"]] × [["cranio"]].
 */
export function alternativas(ts: string[], sin: Record<string, string[]>): string[][] {
  // Tenta casar frases de até 3 palavras no dicionário (ex.: "urina 1", "liquido ascitico").
  let combos: string[][] = [[]];
  let i = 0;
  while (i < ts.length) {
    let usado = 1;
    let opts: string[] = [ts[i]];
    for (let k = Math.min(3, ts.length - i); k >= 1; k--) {
      const frase = ts.slice(i, i + k).join(" ");
      if (sin[frase]) { opts = [frase, ...sin[frase]]; usado = k; break; }
    }
    const next: string[][] = [];
    for (const c of combos) for (const o of opts) next.push([...c, ...termos(o)]);
    combos = next.slice(0, 24);
    i += usado;
  }
  return combos;
}
