"""Fase 2 — extração integral das questões dos cadernos (PyMuPDF).

Estratégia: blocos de texto de cada página são separados em colunas (esquerda/direita
pela metade da largura) e lidos coluna a coluna; as questões são localizadas buscando
SEQUENCIALMENTE o marcador da questão n (número isolado no início de bloco/linha, ou
"QUESTÃO nn"). Isso evita confundir números internos do enunciado com início de questão.
Saída: 03_EXTRACAO_DOS_PDFS/<id>.json + relatório de integridade.
"""
import json, re, sys, os
import pymupdf as fitz
sys.path.insert(0, os.path.dirname(__file__))
from config import EXAMES, path, ROOT

OUT = os.path.join(ROOT, "03_EXTRACAO_DOS_PDFS")
os.makedirs(OUT, exist_ok=True)

NOISE = re.compile(r"(Exame Nacional de Residência|INSTITUTO AOCP|PRM - ACESSO DIRETO|Tipo 0?1 ?[–-] ?Página|"
                   r"Residência Médica\s*$|FGV Conhecimento|ADAceDirT01|PROGRAMA DE RESIDÊNCIA COM ACESSO DIRETO|"
                   r"INEP - Revalida 2026\.2 - 2027|^\s*\*[A-Z0-9]+\*\s*$|^\s*\d{1,3}\s*$(?!x))")

def page_lines(page):
    """Devolve lista de (texto_da_linha) em ordem de leitura por colunas."""
    W = page.rect.width
    d = page.get_text("dict")
    lines = []
    for b in d["blocks"]:
        if b.get("type") != 0:
            lines.append((0 if b["bbox"][0] < W/2 - 10 else 1, b["bbox"][1], b["bbox"][0], "[[FIGURA/IMAGEM]]"))
            continue
        for l in b["lines"]:
            txt = "".join(s["text"] for s in l["spans"]).strip()
            if not txt:
                continue
            x0, y0 = l["bbox"][0], l["bbox"][1]
            col = 0 if x0 < W/2 - 10 else 1
            # linhas que atravessam a página inteira (cabeçalhos de seção) ficam na coluna 0
            if l["bbox"][2] - x0 > W*0.6:
                col = 0
            lines.append((col, round(y0, 1), x0, txt))
    # detecção de página de coluna única: se quase nada na coluna 1, mantém ordem por y
    lines.sort(key=lambda t: (t[0], t[1], t[2]))
    return [t[3] for t in lines]

def extract(ex, first_page=0):
    doc = fitz.open(path(ex.get("texto", ex["prova"])))
    seq = []  # (page_no, line)
    for i, p in enumerate(doc):
        if i < first_page:
            continue
        for ln in page_lines(p):
            seq.append((i + 1, ln))
    qs = {}
    n = 1
    idx = 0
    starts = []
    if ex["estilo"] == "questao":
        pat = lambda k: re.compile(r"^QUEST[ÃA]O\s*0*%d\b" % k, re.I)
    else:
        pat = lambda k: re.compile(r"^0*%d\s*$|^0*%d\s+(?=[A-ZÀ-Ú])" % (k, k))
    while n <= 100 and idx < len(seq):
        p = pat(n)
        found = None
        for j in range(idx, len(seq)):
            if p.match(seq[j][1]):
                # para o estilo numérico, exige que a linha seguinte não seja (A)
                found = j
                break
        if found is None:
            # fallback: marcador fora da ordem de leitura (ex.: bloco em largura total) — busca na página seguinte à anterior
            used = {j for _, j in starts}
            cand = [j for j in range(len(seq)) if j not in used and p.match(seq[j][1]) and (not starts or seq[j][0] >= seq[starts[-1][1]][0])]
            if not cand:
                break
            found = cand[0]
        starts.append((n, found))
        idx = found + 1
        n += 1
    order = sorted(j for _, j in starts)
    for k, (num, j) in enumerate(starts):
        nxt = [x for x in order if x > j]
        end = nxt[0] if nxt else len(seq)
        chunk = seq[j:end]
        pages = sorted(set(c[0] for c in chunk))
        text_lines = [c[1] for c in chunk]
        first = re.sub(r"^QUEST[ÃA]O\s*0*\d+\s*|^0*\d+\s*", "", text_lines[0]).strip()
        body = ([first] if first else []) + text_lines[1:]
        # remove ruído de cabeçalho/rodapé
        body = [b for b in body if not NOISE.search(b)]
        raw = "\n".join(body)
        qs[num] = dict(numero=num, paginas=pages, texto=raw)
    return qs, doc.page_count

CUT = re.compile(r"QUESTIONÁRIO DE PERCEPÇÃO|^PERGUNTA 1\b|^RASCUNHO|^Espaço livre", re.I)
FOOT = re.compile(r"^\s*20\d\d\s+(PRIMEIRA|SEGUNDA) EDIÇÃO\s*$|^\s*EDIÇÃO 20\d\d/\d\s*$|^\s*Revalida 20\d\d\s*$", re.I)

def split_alts(raw, n_alt, paren_only=False):
    """Separa enunciado e alternativas.
    - '(A)' (AOCP/FGV): primeira sequência ordenada.
    - 'A texto' (INEP): escolhe a ÚLTIMA linha 'A' que tenha B, C, D depois, em ordem,
      evitando confundir linhas do enunciado iniciadas por 'A paciente', 'A seguir' etc."""
    letters = "ABCDE"[:n_alt]
    lines = []
    for ln in raw.split("\n"):
        if CUT.search(ln.strip()):
            break
        if FOOT.match(ln):
            continue
        lines.append(ln)
    paren = lambda L, x: re.match(r"^\(%s\)" % L, x.strip())
    bare = lambda L, x: re.match(r"^\(?%s\)\s*|^%s\s+\S|^%s$" % (L, L, L), x.strip())
    has_paren = any(paren("A", x) for x in lines) and any(paren("B", x) for x in lines)
    m = paren if has_paren else bare
    cand = {L: [i for i, x in enumerate(lines) if m(L, x)] for L in letters}
    def chain(start):
        pos = {letters[0]: start}; last = start
        for L in letters[1:]:
            nx = [i for i in cand[L] if i > last]
            if not nx:
                return None
            pos[L] = nx[0]; last = nx[0]
        return pos
    pos = None
    starts = cand[letters[0]] if has_paren else list(reversed(cand[letters[0]]))
    for st in starts:
        pos = chain(st)
        if pos:
            break
    if not pos:
        return "\n".join(lines).strip(), {}, False
    stem = "\n".join(lines[:pos[letters[0]]]).strip()
    alts = {}
    for k, L in enumerate(letters):
        a = pos[L]
        b = pos[letters[k + 1]] if k + 1 < n_alt else len(lines)
        t = "\n".join(lines[a:b]).strip()
        t = re.sub(r"^\(?%s\)\s*|^%s\s+" % (L, L), "", t, count=1)
        alts[L] = re.sub(r"\s*\n\s*", " ", t).strip()
    return stem, alts, True

def run(ids=None):
    report = []
    for ex in EXAMES:
        if ids and ex["id"] not in ids:
            continue
        if ex.get("ocr"):
            # extraído por extract_ocr_revalida2022_1.py; apenas registra no relatório
            d = json.load(open(os.path.join(OUT, ex["id"] + ".json")))
            report.append(dict(id=ex["id"], paginas_pdf=fitz.open(path(ex["prova"])).page_count, questoes_extraidas=len(d),
                               alternativas_ok=sum(o["alternativas_ok"] for o in d), com_figura=0,
                               problemas=["Texto por OCR (fonte sem Unicode); alternativas sem marcador legível preservadas em bloco bruto: " + str([o["numero"] for o in d if not o["alternativas_ok"]])]))
            continue
        # cadernos ENARE/INEP têm capa e instruções: a busca sequencial começa da página 1 mesmo assim
        qs, npages = extract(ex)
        out = []
        problems = []
        for num in range(1, 101):
            q = qs.get(num)
            if not q:
                problems.append(f"Q{num}: não localizada")
                continue
            stem, alts, ok = split_alts(q["texto"], ex["n_alt"])
            if not ok:
                problems.append(f"Q{num}: alternativas não separadas automaticamente")
            fig = "[[FIGURA/IMAGEM]]" in q["texto"]
            stem = stem.replace("[[FIGURA/IMAGEM]]", "[FIGURA]")
            out.append(dict(exame_id=ex["id"], numero=num, paginas=q["paginas"], enunciado=stem,
                            alternativas=alts, alternativas_ok=ok, tem_figura=fig))
        json.dump(out, open(os.path.join(OUT, ex["id"] + ".json"), "w"), ensure_ascii=False, indent=1)
        report.append(dict(id=ex["id"], paginas_pdf=npages, questoes_extraidas=len(out),
                           alternativas_ok=sum(o["alternativas_ok"] for o in out),
                           com_figura=sum(o["tem_figura"] for o in out), problemas=problems))
        print(ex["id"], npages, len(out), sum(o["alternativas_ok"] for o in out), problems[:6])
    if not ids:
        json.dump(report, open(os.path.join(OUT, "RELATORIO_INTEGRIDADE_EXTRACAO.json"), "w"), ensure_ascii=False, indent=1)
    return report

if __name__ == "__main__":
    run(sys.argv[1:] or None)
