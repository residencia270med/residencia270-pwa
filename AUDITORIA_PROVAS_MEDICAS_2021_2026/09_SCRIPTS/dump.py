"""Gera visão compacta das questões para classificação manual (leitura integral do item pelo analista).
Uso: python3 dump.py EXAME_ID [ini] [fim] [max_chars_enunciado]
"""
import json, csv, sys, os, re
sys.path.insert(0, os.path.dirname(__file__))
from config import ROOT

eid = sys.argv[1]
a = int(sys.argv[2]) if len(sys.argv) > 2 else 1
b = int(sys.argv[3]) if len(sys.argv) > 3 else 100
mx = int(sys.argv[4]) if len(sys.argv) > 4 else 700
qs = json.load(open(os.path.join(ROOT, "03_EXTRACAO_DOS_PDFS", eid + ".json")))
gab = {int(r["numero"]): r for r in csv.DictReader(open(os.path.join(ROOT, "05_AUDITORIA_QUESTOES", "AUDITORIA_GABARITOS.csv"))) if r["exame_id"] == eid}
for q in qs:
    n = q["numero"]
    if not a <= n <= b:
        continue
    st = re.sub(r"\s+", " ", q["enunciado"]).strip()
    if len(st) > mx:
        st = st[: mx // 3] + " […] " + st[-(mx - mx // 3):]
    g = gab.get(n, {})
    key = g.get("gabarito_definitivo", "?")
    alts = q["alternativas"]
    ans = alts.get(key, "") if alts else ""
    others = " | ".join(f"{k}){v[:70]}" for k, v in alts.items() if k != key) if alts else ""
    print(f"#{n} [{g.get('status','')}] {st}\n  >>{key}) {ans[:180]}\n  ~ {others[:180]}")
