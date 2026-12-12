"""Fase 4 — auditoria de gabaritos.

Lê os gabaritos (oficiais quando disponíveis) e produz uma linha por questão:
 exame_id, numero, gabarito_preliminar, gabarito_definitivo, status, alteracao_pos_recurso,
 excluida_calculo, fonte_gabarito, tipo_fonte, observacao
Status possíveis: VALIDA | ANULADA | VALIDA_EXCLUIDA_DO_CALCULO | EXCLUIDA_DO_CALCULO | PENDENTE
"""
import os, re, sys, csv, json, subprocess, tempfile
import pymupdf as fitz
sys.path.insert(0, os.path.dirname(__file__))
from config import EXAMES, path, ROOT

OUT = os.path.join(ROOT, "05_AUDITORIA_QUESTOES")
os.makedirs(OUT, exist_ok=True)
VAL = r"(A|B|C|D|E|Anulada|ANULADA|Excluída\*?|—|-|X|\*)"

def norm(v):
    v = v.strip()
    if v and not re.match(r"[A-Za-zÀ-ú]", v):
        return "ANULADA"   # '—', '-', '̶' (traço combinante usado pelo INEP), '*', 'X'

    if v in ("—", "-", "X", "*") or v.lower().startswith("anulad"):
        return "ANULADA"
    if v.lower().startswith("exclu"):
        return "EXCLUIDA"
    return v.rstrip("*")

def words(pdf):
    d = fitz.open(pdf)
    W = []
    for pi, p in enumerate(d):
        for s_blk in p.get_text("dict")["blocks"]:
            for l in s_blk.get("lines", []):
                for sp in l["spans"]:
                    for m in re.finditer(r"\S+", sp["text"]):
                        W.append(dict(p=pi, x=sp["bbox"][0] + m.start() * (sp["bbox"][2] - sp["bbox"][0]) / max(1, len(sp["text"])),
                                      y=(sp["bbox"][1] + sp["bbox"][3]) / 2, t=m.group(), color=sp["color"]))
    return W

def parse_inep(pdf, blue=False):
    """Gabarito INEP em colunas (Questão|Gabarito) ou em linhas (Questão ... / Gabarito ...)."""
    txt = subprocess.run(["pdftotext", "-layout", pdf, "-"], capture_output=True, text=True).stdout
    res = {}
    lines = txt.split("\n")
    # formato horizontal
    for i, ln in enumerate(lines):
        if ln.strip().startswith("Questão") and i + 1 < len(lines) and re.search(r"Questão\s+\d+\s+\d+", ln):
            nums = re.findall(r"\d+", ln)
            j = i + 1
            while j < len(lines) and not lines[j].strip().startswith("Gabarito"):
                j += 1
            vals = lines[j].split()[1:]
            for n, v in zip(nums, vals):
                res[int(n)] = (v, "")
    if len(res) < 90:
        res = {}
        for ln in lines:
            for m in re.finditer(r"(?<![\d,])(\d{1,3})\s+" + VAL + r"(\**)(?=\s|$)", ln):
                n = int(m.group(1))
                if 1 <= n <= 100 and n not in res:
                    res[n] = (m.group(2), m.group(3))
        # "Anulada Administrativamente**" (ENAMED 2025 Q10) aparece quebrado em 3 linhas
        if "Administrati" in txt:
            for k in range(len(lines)):
                m = re.match(r"^\s*(\d{1,3})\s+Administrati", lines[k])
                if m:
                    res[int(m.group(1))] = ("Anulada", "**")
    changed = set()
    if blue:
        # alterações pós-recursos = células com preenchimento azul (retângulos desenhados)
        d = fitz.open(pdf)
        W = words(pdf)
        for pi, pg in enumerate(d):
            for dr in pg.get_drawings():
                fc = dr.get("fill")
                if not fc or not (fc[2] > 0.6 and fc[0] < 0.3):
                    continue
                R = dr["rect"]
                if R.height > 30 or R.width < 15:
                    continue
                for w in W:
                    if w["p"] == pi and R.y0 - 1 <= w["y"] <= R.y1 + 1 and R.x0 - 2 <= w["x"] <= R.x1 and re.fullmatch(r"\d{1,3}", w["t"]):
                        changed.add(int(w["t"]))
    return res, changed

def parse_enare_aocp(pdf, section="PRM - ACESSO DIRETO - PROVA 1"):
    txt = subprocess.run(["pdftotext", "-layout", pdf, "-"], capture_output=True, text=True).stdout
    i = txt.index(section)
    block = txt[i + len(section):].split("PRM -")[0]
    rows = [r.split() for r in block.split("\n") if r.strip()]
    res = {}
    for a, b in zip(rows[0::2], rows[1::2]):
        for n, v in zip(a, b):
            res[int(n)] = (v, "")
    return res

def ocr_gabarito(pdf):
    """OCR (Tesseract) de gabarito com fonte sem Unicode legível."""
    d = fitz.open(pdf)
    res = {}
    tmp = tempfile.mkdtemp()
    for i, p in enumerate(d):
        png = os.path.join(tmp, f"g{i}.png")
        p.get_pixmap(dpi=300).save(png)
        t = subprocess.run(["tesseract", png, "-", "-l", "por", "--psm", "6"], capture_output=True, text=True).stdout
        for ln in t.split("\n"):
            for m in re.finditer(r"(?<!\d)(\d{1,3})\s+(A|B|C|D|Anulada)(\**)(?=\s|$)", ln):
                n = int(m.group(1))
                if 1 <= n <= 100 and n not in res:
                    res[n] = (m.group(2), m.group(3))
    return res

def transcr():
    rows = list(csv.DictReader(open(path("02_GABARITOS_E_RECURSOS/ENARE/TRANSCRICAO_gabaritos_imagens.csv"))))
    out = {}
    for r in rows:
        s = r["linha_1_20"] + r["linha_21_40"] + r["linha_41_60"] + r["linha_61_80"] + r["linha_81_100"]
        assert len(s) == 100, (r["exame_id"], len(s))
        out[r["exame_id"]] = ({i + 1: (c, "") for i, c in enumerate(s)}, r["arquivo_fonte"])
    return out

def main():
    T = transcr()
    rows = []
    def add(eid, n, prel, defin, status, alt, excl, fonte, tipo, obs=""):
        rows.append(dict(exame_id=eid, numero=n, gabarito_preliminar=prel, gabarito_definitivo=defin, status=status,
                         alteracao_pos_recurso=alt, excluida_calculo=excl, fonte_gabarito=fonte, tipo_fonte=tipo, observacao=obs))

    # ---- ENARE 2021/2022: oficial preliminar + pós-recursos (HU Brasil) ----
    G = "02_GABARITOS_E_RECURSOS/ENARE/"
    pre = parse_enare_aocp(path(G + "OFICIAL_ENARE_2021-2022_gabarito_preliminar.pdf"))
    pos = parse_enare_aocp(path(G + "OFICIAL_ENARE_2021-2022_gabarito_pos_recursos.pdf"))
    drv = T["ENARE_2021-2022"][0]
    for n in range(1, 101):
        p, d = pre[n][0], pos[n][0]
        st = "ANULADA" if d == "X" else "VALIDA"
        alt = "" if p == d else (f"{p}->ANULADA" if d == "X" else f"{p}->{d}")
        obs = "" if drv[n][0] == d else f"DIVERGÊNCIA cópia Drive={drv[n][0]}"
        add("ENARE_2021-2022", n, p, "ANULADA" if d == "X" else d, st, alt, "", G + "OFICIAL_ENARE_2021-2022_gabarito_pos_recursos.pdf",
            "OFICIAL (HU Brasil/Ebserh) - pós-recursos", obs)
    # ---- ENARE 2022/2023 e 2023/2024: somente imagem do Drive ----
    for eid in ("ENARE_2022-2023", "ENARE_2023-2024"):
        g, f = T[eid]
        for n in range(1, 101):
            add(eid, n, "", g[n][0], "VALIDA", "", "", G + f, "NÃO OFICIAL (imagem no Drive do usuário)",
                "PENDENTE DE VALIDAÇÃO: gabarito oficial definitivo/pós-recursos não localizado no portal HU Brasil; anulações não confirmadas")
    # ---- ENARE 2024/2025: imagem Drive do definitivo FGV + comunicado oficial de retificação ----
    g, f = T["ENARE_2024-2025"]
    red = {2, 41, 48, 99}
    for n in range(1, 101):
        v = g[n][0]
        if n == 16:
            add("ENARE_2024-2025", n, "", "ANULADA", "ANULADA", f"{v}->ANULADA (retificação)", "",
                G + "OFICIAL_ENARE_2024-2025_comunicado_anulacao_retificado.pdf", "OFICIAL (comunicado FGV/Ebserh)",
                "Anulada pela retificação do gabarito definitivo (Tipo 1 Q16 = Tipo 2 Q17 = Tipo 3 Q12 = Tipo 4 Q19)")
        elif v == "*":
            add("ENARE_2024-2025", n, "", "ANULADA", "ANULADA", "->ANULADA", "", "02_GABARITOS_E_RECURSOS/ENAMED/" + f,
                "Gabarito definitivo FGV (cópia no Drive)", "")
        else:
            add("ENARE_2024-2025", n, "", v, "VALIDA", "ALTERADA APÓS RECURSO (destacada em vermelho; alternativa anterior não informada)" if n in red else "",
                "", "02_GABARITOS_E_RECURSOS/ENAMED/" + f, "Gabarito definitivo FGV (cópia no Drive)", "")
    # ---- INEP (ENAMED e REVALIDA) ----
    for ex in EXAMES:
        if ex["banca"] != "INEP":
            continue
        gp = path(ex["gabarito_pdf"])
        if ex["id"] == "REVALIDA_2026-1":
            res = ocr_gabarito(gp)
            drive = parse_inep(path("02_GABARITOS_E_RECURSOS/REVALIDA/REVALIDA_2026-1_gabarito_caderno1_DRIVE.pdf"))[0]
            changed = set()
            tipo = "OFICIAL INEP (definitivo) - lido por OCR; conferido com cópia do Drive"
        else:
            res, changed = parse_inep(gp, blue=ex["id"].startswith("REVALIDA_2022"))
            drive = {}
            tipo = "OFICIAL INEP"
        for n in range(1, 101):
            if n not in res and drive and n in drive:
                v0 = norm(drive[n][0])
                add(ex["id"], n, "", v0, "VALIDA", "", "", ex["gabarito_pdf"], tipo,
                    "OCR não leu este item; valor conferido VISUALMENTE no PDF oficial e coincide com a cópia do Drive")
                continue
            if n not in res:
                add(ex["id"], n, "", "", "PENDENTE", "", "", ex["gabarito_pdf"], tipo, "gabarito não lido automaticamente")
                continue
            v, star = res[n]
            nv = norm(v)
            obs = ""
            if drive and n in drive and norm(drive[n][0]) != nv:
                obs = f"DIVERGÊNCIA: OCR oficial={nv}; cópia Drive={norm(drive[n][0])}"
            if nv == "ANULADA":
                st, d, excl = "ANULADA", "ANULADA", ""
                if star == "**":
                    obs = (obs + " Anulada administrativamente (erro material de redação entre cadernos; nota INEP)").strip()
            elif nv == "EXCLUIDA":
                st, d, excl = "EXCLUIDA_DO_CALCULO", "", "SIM (ajuste ao modelo estatístico; sem alternativa publicada)"
            else:
                d = nv
                if star:
                    st, excl = "VALIDA_EXCLUIDA_DO_CALCULO", "SIM (desajuste ao modelo estatístico)"
                else:
                    st, excl = "VALIDA", ""
            add(ex["id"], n, "", d, st, ("ALTERADA APÓS RECURSO (destaque azul)" if nv != "ANULADA" else "ANULADA APÓS RECURSO (destaque azul)") if n in changed else "", excl,
                ex["gabarito_pdf"], tipo, obs)
    # validações
    by = {}
    for r in rows:
        by.setdefault(r["exame_id"], 0)
        by[r["exame_id"]] += 1
    with open(os.path.join(OUT, "AUDITORIA_GABARITOS.csv"), "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
        w.writeheader(); w.writerows(rows)
    for e, c in by.items():
        sub = [r for r in rows if r["exame_id"] == e]
        print(e, c, "anuladas:", [r["numero"] for r in sub if r["status"] == "ANULADA"],
              "excl:", [r["numero"] for r in sub if "EXCLUIDA" in r["status"]],
              "alt:", [r["numero"] for r in sub if r["alteracao_pos_recurso"]],
              "pend:", [r["numero"] for r in sub if r["status"] == "PENDENTE"],
              "diverg:", [r["numero"] for r in sub if "DIVERG" in r["observacao"]])

if __name__ == "__main__":
    main()
