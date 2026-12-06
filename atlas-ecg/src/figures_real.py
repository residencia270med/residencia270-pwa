"""Painéis C — ECGs reais do PTB-XL (CC BY 4.0), no mesmo papel e grade dos traçados sintéticos.

Cada figura é conferida: (1) a anotação do padrão no PTB-XL tem probabilidade 100; (2) a FC medida
aqui (detector de R próprio) concorda com a do algoritmo GE 12SL (PTB-XL+); (3) a medida 12SL que
define o padrão está na faixa esperada. As legendas citam só as medidas 12SL e a anotação do registro.
"""
from __future__ import annotations

import json
import os

from ecg import ptbxl
from ecg.render import twelve_lead

DATA = os.path.join(os.path.dirname(__file__), "..", "data", "ptbxl")

# padrão -> (código SCP, verificação específica sobre as medidas 12SL, tolerância de FC)
SPEC = {
    "normal": ("NORM", lambda m: (f"12SL: QRS {m['qrs']:.0f} ms < 120 e PR {m['pr']:.0f} ms em 120–200", m["qrs"] < 120 and 120 <= m["pr"] <= 200), 0.10),
    "wpw": ("WPW", lambda m: (f"12SL: PR {m['pr']:.0f} ms < 120 e QRS {m['qrs']:.0f} ms ≥ 110", m["pr"] < 120 and m["qrs"] >= 110), 0.10),
    "brd": ("CRBBB", lambda m: (f"12SL: QRS {m['qrs']:.0f} ms ≥ 120", m["qrs"] >= 120), 0.10),
    "bre": ("CLBBB", lambda m: (f"12SL: QRS {m['qrs']:.0f} ms ≥ 120", m["qrs"] >= 120), 0.10),
    "bdas": ("LAFB", lambda m: (f"12SL: eixo {m['ax']:.0f}° entre −45° e −90°", -90 <= m["ax"] <= -45), 0.10),
    "hve": ("LVH", lambda m: (f"12SL: QRS {m['qrs']:.0f} ms < 120 (sem bloqueio de ramo)", m["qrs"] < 120), 0.10),
    "iam_anterior": ("ASMI", lambda m: ("anotação de estágio agudo (Stadium I)", True), 0.10),
    "iam_inferior": ("IMI", lambda m: ("anotação de estágio agudo (Stadium I)", True), 0.10),
    "bav1": ("1AVB", lambda m: (f"12SL: PR {m['pr']:.0f} ms > 200", m["pr"] > 200), 0.10),
    "bavt": ("3AVB", lambda m: (f"12SL: FC ventricular {m['hr']:.0f} bpm < 50", m["hr"] < 50), 0.10),
    "fa": ("AFIB", lambda m: ("12SL: sem PR mensurável (sem P)", m["pr"] is None), 0.15),
    "flutter": ("AFLT", lambda m: ("12SL: sem PR mensurável", m["pr"] is None), 0.20),
    "esv": ("PVC", lambda m: (f"12SL: QRS dos batimentos sinusais {m['qrs']:.0f} ms < 120", m["qrs"] < 120), 0.10),
    "ex_hve": ("LVH", lambda m: (f"12SL: QRS {m['qrs']:.0f} ms < 120", m["qrs"] < 120), 0.10),
    "ex_bifasc": ("CRBBB", lambda m: (f"12SL: QRS {m['qrs']:.0f} ms ≥ 120 e eixo {m['ax']:.0f}° ≤ −45°", m["qrs"] >= 120 and m["ax"] <= -45), 0.10),
    "ex_iam": ("ASMI", lambda m: ("anotação de estágio agudo (Stadium I)", True), 0.10),
    "ex_bavt": ("3AVB", lambda m: (f"12SL: FC ventricular {m['hr']:.0f} < 50 e QRS {m['qrs']:.0f} ≥ 120", m["hr"] < 50 and m["qrs"] >= 120), 0.10),
    "ex_fa": ("AFIB", lambda m: (f"12SL: sem PR e FC {m['hr']:.0f} > 100", m["pr"] is None and m["hr"] > 100), 0.15),
    "ex_flutter": ("AFLT", lambda m: ("12SL: sem PR mensurável", m["pr"] is None), 0.10),
    "marcapasso": ("PACE", lambda m: (f"12SL: QRS estimulado {m['qrs']:.0f} ms ≥ 120", m["qrs"] >= 120), 0.10),
}


def meta():
    with open(os.path.join(DATA, "selecao.json")) as f:
        return json.load(f)


def run(check, path):
    M = meta()
    for k, (code, spec, tol) in SPEC.items():
        x = M[k]
        stem = os.path.join(DATA, x["file"])
        sig, fs = ptbxl.load(stem)
        hr = ptbxl.hr_from(sig, fs)
        m = x["gs12sl"]
        foot = f"ECG REAL · PTB-XL v1.0.3, registro nº {x['ecg_id']} · CC BY 4.0 · linha de base corrigida (mediana móvel)"
        twelve_lead(sig, path(f"real_{k}"), footer=foot)  # exercícios: real_ex_*
        desc, ok = spec(m)
        items = [
            (f"anotação PTB-XL {code} = {x['scp_codes'].get(code)}", x["scp_codes"].get(code) == 100),
            (f"FC medida {hr:.0f} × 12SL {m['hr']:.0f} bpm (tolerância {tol:.0%})", hr is not None and abs(hr - m["hr"]) <= tol * m["hr"]),
            (desc, ok),
        ]
        if k in ("iam_anterior", "iam_inferior", "ex_iam"):
            items.append((f"estágio anotado: {x['infarction_stadium1']}", x["infarction_stadium1"].startswith("Stadium I") and "II" not in x["infarction_stadium1"].replace("I-II", "")))
        check(f"real_{k}", items)
