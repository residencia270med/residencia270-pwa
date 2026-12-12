"""Extração por OCR do Revalida 2022/1 (PDF original sem mapeamento Unicode de fontes).

Renderiza cada página a 300 dpi, aplica Tesseract (por, psm 3) e segmenta:
 - início de questão: faixa gráfica "QUESTÃO nn" (OCR lê como 'W” questão...' / 'quistãos');
   a numeração é atribuída pela ORDEM de ocorrência e conferida contra o total de 100;
 - alternativas: os marcadores circulares A-D são lidos pelo OCR como 'Q'/'O'/'0'/'@' no início da linha.
Saída no mesmo formato de extract.py.
"""
import os, re, sys, json, subprocess, tempfile
import pymupdf as fitz
sys.path.insert(0, os.path.dirname(__file__))
from config import EXAMES, path, ROOT

EX = [e for e in EXAMES if e["id"] == "REVALIDA_2022-1"][0]
OUT = os.path.join(ROOT, "03_EXTRACAO_DOS_PDFS")
MARK = re.compile(r"^.{0,6}q\w{0,2}[ií1]?st[ãa]\w{0,3}\b.{0,6}$", re.I)
ALT = re.compile(r"^[QO0@©Oo]\s+(?=\S)")

def ocr_pages():
    doc = fitz.open(path(EX["prova"]))
    tmp = tempfile.mkdtemp()
    pages = []
    cache = os.path.join(OUT, "REVALIDA_2022-1_OCR_paginas.json")
    if os.path.exists(cache):
        return json.load(open(cache))
    for i, p in enumerate(doc):
        png = os.path.join(tmp, f"p{i:02d}.png")
        p.get_pixmap(dpi=300).save(png)
        txt = subprocess.run(["tesseract", png, "-", "-l", "por", "--psm", "3"],
                             capture_output=True, text=True).stdout
        pages.append(txt)
    json.dump(pages, open(cache, "w"), ensure_ascii=False)
    return pages

def main():
    pages = ocr_pages()
    seq = []
    for i, t in enumerate(pages):
        for ln in t.split("\n"):
            seq.append((i + 1, ln.rstrip()))
    starts = [k for k, (_, ln) in enumerate(seq) if re.match(r"^W.{0,3}\s*a?q\w?[ie]s[tr][ãa]o", ln.strip(), re.I)]
    # remove duplicatas adjacentes
    starts = sorted(set(starts))
    out = []
    for n, s in enumerate(starts, 1):
        e = starts[n] if n < len(starts) else len(seq)
        chunk = seq[s + 1:e]
        pg = sorted(set(c[0] for c in seq[s:e]))
        lines = [c[1] for c in chunk]
        # corta questionário de percepção ao final
        for k, ln in enumerate(lines):
            if "QUESTIONÁRIO DE PERCEPÇÃO" in ln.upper():
                lines = lines[:k]; break
        idx = [k for k, ln in enumerate(lines) if ALT.match(ln.strip())]
        ok = len(idx) >= 4
        if ok:
            idx = idx[:4]
            stem = "\n".join(lines[:idx[0]]).strip()
            alts = {}
            for j, L in enumerate("ABCD"):
                a = idx[j]; b = idx[j + 1] if j < 3 else len(lines)
                alts[L] = re.sub(r"\s+", " ", ALT.sub("", "\n".join(lines[a:b]).strip(), count=1)).strip()
        else:
            # fallback: alternativas de 1 linha sem marcador lido; separa pelo último bloco com 4 linhas úteis
            paras, cur = [], []
            for ln in lines:
                if ln.strip(): cur.append(ln.strip())
                elif cur: paras.append(cur); cur = []
            if cur: paras.append(cur)
            useful = lambda L: [x for x in L if len(x) > 4 and not re.fullmatch(r"[\W\dOoQ]+", x)]
            stem, alts = "\n".join(lines).strip(), {}
            for k in range(len(paras) - 1, 0, -1):
                tail = [x for P in paras[k:] for x in useful(P)]
                if len(tail) == 4 and not paras[k-1][-1].endswith(".") or len(tail) == 4 and paras[k-1][-1].endswith(("?", ":", "é", "são", ",", "a", "de", "o", "para", "se")):
                    stem = "\n".join("\n".join(P) for P in paras[:k])
                    alts = dict(zip("ABCD", tail)); ok = True
                    break
                if len(tail) > 4:
                    break
        out.append(dict(exame_id=EX["id"], numero=n, paginas=pg, enunciado=stem, alternativas=alts,
                        alternativas_ok=ok, tem_figura=False, fonte_texto="OCR Tesseract"))
    json.dump(out, open(os.path.join(OUT, "REVALIDA_2022-1.json"), "w"), ensure_ascii=False, indent=1)
    print("questões:", len(out), "alt_ok:", sum(o["alternativas_ok"] for o in out))
    print([o["numero"] for o in out if not o["alternativas_ok"]])

if __name__ == "__main__":
    main()
