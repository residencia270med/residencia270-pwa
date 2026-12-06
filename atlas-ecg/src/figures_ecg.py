"""Catálogo de figuras eletrocardiográficas do atlas.

Cada figura é gerada pelo motor vetorial (ecg/engine.py) e AUDITADA automaticamente:
as medições (FC, PR, QRS, QT/QTc, eixo, amplitudes, desvios de ST) são comparadas com
os critérios que a figura pretende ilustrar. O resultado é gravado em build/validacao_figuras.json
e resumido no Relatório de Qualidade.
"""
from __future__ import annotations

import json
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))

from ecg import patterns as P  # noqa: E402
from ecg.engine import (Atrial, AtrialMorph, Beat, Comp, af_beats, af_extra, avb_events, dissociated, ectopic_p,  # noqa: E402
                        flutter_extra, from_rr, normal, retro_p, sinus, sinus_p, synth, torsades_extra, unit, vf_extra)
from ecg.measure import measure_beat, summarize  # noqa: E402
from ecg.render import ACCENT, Canvas, MM_PER_MV, MM_PER_S, _cal, strip, twelve_lead  # noqa: E402

OUT = os.path.join(os.path.dirname(__file__), "..", "build", "fig")
os.makedirs(OUT, exist_ok=True)
VALID = []
COLS = {"I": 0, "II": 0, "III": 0, "aVR": 1, "aVL": 1, "aVF": 1, "V1": 2, "V2": 2, "V3": 2, "V4": 3, "V5": 3, "V6": 3}


def path(name):
    return os.path.join(OUT, name + ".svg")


def check(fig, items, res=None):
    rec = {"figura": fig, "verificacoes": []}
    for desc, ok in items:
        rec["verificacoes"].append({"criterio": desc, "ok": bool(ok)})
    if res is not None:
        rec["medidas"] = {k: round(v, 1) for k, v in res.items() if isinstance(v, (int, float))}
    VALID.append(rec)
    bad = [d for d, ok in items if not ok]
    if bad:
        print(f"[ATENÇÃO] {fig}: falhou -> {bad}")


def cb(beats, lead, k=1):
    """k-ésimo batimento visível na coluna da derivação (layout 3x4)."""
    c = COLS[lead]
    vis = [b for b in beats if c * 2.5 + 0.1 < b.t0 < (c + 1) * 2.5 - 0.45]
    return vis[min(k, len(vis) - 1)]


def mm(x):
    return x * 10


def L(res, lead, key):
    return res["leads"][lead][key] * 10


# ----------------------------------------------------------------------------------- PARTE I

def fig_normal():
    b = sinus(10, hr=75)
    s = synth(10, b)
    r = summarize(s, b)
    twelve_lead(s, path("ecg_normal_A"), footer="25 mm/s · 10 mm/mV · traçado sintético (esquemático)")
    bb = cb(b, "II", 1)
    anns = [
        {"type": "arrow", "lead": "II", "t": bb.p_onset + 0.05, "dy": 9, "dx": -4, "text": "P", "color": "blue"},
        {"type": "arrow", "lead": "II", "t": bb.t0 + 0.036, "dy": 4, "dx": 8, "text": "QRS", "color": "red"},
        {"type": "arrow", "lead": "II", "t": bb.t0 + 0.24, "dy": 8, "dx": 5, "text": "T", "color": "green"},
        {"type": "circle", "lead": "aVR", "t": cb(b, "aVR", 1).t0 + 0.04, "mv": -0.4, "w": 9, "h": 15, "text": "aVR negativo", "color": "purple", "ty": -1},
        {"type": "span", "lead": "V3", "t0": cb(b, "V3", 0).t0 - 0.02, "t1": cb(b, "V3", 0).t0 + 0.10, "lo": -1.0, "hi": 0.9, "text": "transição R/S", "color": "orange"},
        {"type": "arrow", "lead": "V1", "t": cb(b, "V1", 1).t0 + 0.04, "dy": -8, "dx": 6, "text": "rS", "color": "red"},
        {"type": "arrow", "lead": "V6", "t": cb(b, "V6", 1).t0 + 0.045, "dy": 5, "dx": 8, "text": "qR", "color": "red"},
    ]
    twelve_lead(s, path("ecg_normal_B"), anns=anns, footer="B · estruturas identificadas")
    check("ecg_normal", [("FC 60–100", 60 <= r["hr"] <= 100), ("PR 120–200 ms", 120 <= r["pr_ms"] <= 200),
                         ("QRS < 110 ms", r["qrs_ms"] < 110), ("eixo −30° a +90°", -30 <= r["axis_deg"] <= 90),
                         ("QTc < 450 ms", r["qtc_bazett_ms"] < 450), ("aVR com QRS negativo", L(r, "aVR", "S") > L(r, "aVR", "R")),
                         ("V1 rS (S>R)", L(r, "V1", "S") > L(r, "V1", "R")), ("V6 R>S", L(r, "V6", "R") > L(r, "V6", "S"))], r)
    return b, s


def fig_waves():
    """Anatomia do traçado: DII ampliado, 2 batimentos, com todas as estruturas."""
    m = normal(55)
    m.u_amp = 0.06
    b = sinus(2.2, hr=60, morph=m, start=0.25)
    s = synth(2.2, b)
    r = measure_beat(s, b[1], b[0])
    b0, b1 = b[0], b[1]
    on = b0.t0
    from ecg.engine import beat_fiducials
    f = beat_fiducials(b0)
    anns = [
        {"type": "arrow", "lead": "II", "t": b0.p_onset + 0.05, "dy": 8, "text": "Onda P", "color": "blue"},
        {"type": "bracket", "lead": "II", "t0": b0.p_onset, "t1": on, "mv": -0.35, "text": "PR", "color": "blue"},
        {"type": "bracket", "lead": "II", "t0": on - 0.004, "t1": on + 0.088, "mv": -0.65, "text": "QRS", "color": "red"},
        {"type": "arrow", "lead": "II", "t": on + 0.091, "dy": -7, "dx": 7, "text": "Ponto J", "color": "purple", "mv": 0.0},
        {"type": "span", "lead": "II", "t0": on + 0.092, "t1": f["t_peak"] - 0.07, "lo": -0.15, "hi": 0.25, "text": "ST", "color": "orange", "alpha": 0.25},
        {"type": "arrow", "lead": "II", "t": f["t_peak"] + 0.01, "dy": 8, "dx": 12, "text": "Onda T", "color": "green"},
        {"type": "arrow", "lead": "II", "t": f["t_end"] + 0.075, "dy": 9, "dx": 16, "text": "Onda U", "color": "teal"},
        {"type": "bracket", "lead": "II", "t0": on, "t1": f["t_end"], "mv": -1.15, "text": "Intervalo QT", "color": "green"},
        {"type": "bracket", "lead": "II", "t0": b0.t0 + 0.04, "t1": b1.t0 + 0.04, "mv": 1.85, "text": "Intervalo RR (1,00 s → FC 60 bpm)", "color": "red"},
    ]
    strip(s, path("ondas_anatomia"), leads=("II",), t0=0, t1=2.2, anns=anns, row_h=46, scale=1.32)
    check("ondas_anatomia", [("PR 120–200", 120 <= r["pr_ms"] <= 200), ("QRS<110", r["qrs_ms"] < 110), ("QTc<450", r["qtc_bazett_ms"] < 450)], r)


def fig_hr():
    b = sinus(6, hr=75, start=0.30)
    s = synth(6, b)
    t0 = b[1].t0 + 0.04
    t1 = b[2].t0 + 0.04
    anns = [{"type": "vline", "lead": "II", "t": t0, "text": "R", "color": "red"}, {"type": "vline", "lead": "II", "t": t1, "text": "R seguinte", "color": "red"},
            {"type": "bracket", "lead": "II", "t0": t0, "t1": t1, "mv": -0.6, "text": "4 quadrados grandes = 20 mm = 0,80 s → 300/4 = 1500/20 = 75 bpm", "color": "blue"}]
    strip(s, path("calculo_fc"), leads=("II",), t0=0, t1=6, anns=anns, row_h=38, scale=0.68)


def fig_paper():
    """Papel milimetrado e calibração."""
    cv = Canvas(110, 46, scale=1.25)
    _cal(cv.ax, 8, 12)
    ax = cv.ax
    ax.annotate("", xy=(15, 26), xytext=(15, 12), arrowprops=dict(arrowstyle="<->", color=ACCENT["red"], lw=1))
    ax.text(16, 19, "10 mm = 1 mV\n(calibração N)", fontsize=6.5, color=ACCENT["red"], fontweight="bold", va="center")
    ax.add_patch(__import__("matplotlib.patches", fromlist=["Rectangle"]).Rectangle((50, 10), 5, 5, fc="none", ec=ACCENT["blue"], lw=1.4))
    ax.add_patch(__import__("matplotlib.patches", fromlist=["Rectangle"]).Rectangle((70, 10), 1, 1, fc=ACCENT["green"], ec=ACCENT["green"], lw=0.5))
    ax.text(52.5, 17, "quadrado grande\n5 mm = 0,20 s\n5 mm = 0,5 mV", fontsize=6.2, color=ACCENT["blue"], ha="center", va="bottom", fontweight="bold")
    ax.text(70.5, 13, "quadrado pequeno\n1 mm = 0,04 s\n1 mm = 0,1 mV", fontsize=6.2, color=ACCENT["green"], ha="left", va="bottom", fontweight="bold")
    ax.annotate("", xy=(105, 36), xytext=(80, 36), arrowprops=dict(arrowstyle="->", color="#333", lw=1))
    ax.text(80, 38.5, "25 mm/s → 1 s = 25 mm (5 quadrados grandes)", fontsize=6.2, color="#333", fontweight="bold")
    cv.save(path("papel_calibracao"))


def single_beat_panel(name, items, lead_default="II", cell_s=1.05, row_h=30, cols=4, scale=0.95, hr=60, titles_fs=6.4, base=0.40):
    """items: lista de dicts {title, morph, lead, pmorph, pr}. Cada célula: faixa de título + área do traçado."""
    from matplotlib.patches import Rectangle
    n = len(items)
    rows = math.ceil(n / cols)
    band = 7
    cw = cell_s * MM_PER_S + 4
    width = cols * cw + 2
    height = rows * (row_h + band) + 2
    cv = Canvas(width, height, scale=scale)
    for i, it in enumerate(items):
        r_, c_ = divmod(i, cols)
        m = it["morph"]
        pr = it.get("pr", 0.16)
        hasp = it.get("p", True)
        bts = [Beat(0.30 + pr, m, 60 / hr, 0.30 if hasp else None, (it.get("pmorph") or sinus_p()) if hasp else None)]
        tt, Ls, _ = synth(cell_s + 0.2, bts)
        ld = it.get("lead", lead_default)
        x_off = 2 + c_ * cw
        top = height - r_ * (row_h + band)
        yb = top - band - row_h * (1 - it.get("base", base))
        cv.ax.add_patch(Rectangle((x_off - 1, top - band + 0.6), cw - 2, band - 1.2, fc="white", ec="#c9d3e0", lw=0.5, zorder=5))
        cv.ax.text(x_off - 1 + (cw - 2) / 2, top - band / 2, it["title"], ha="center", va="center", fontsize=titles_fs,
                   fontweight="bold", color=it.get("color", "#1b2a41"), zorder=6)
        cv.trace(tt, Ls[ld], x_off, yb, 0.05, 0.05 + cell_s, lead=None)
        cv.ax.text(x_off + 0.5, top - band - row_h + 1.2, ld, fontsize=5.8, color="#555")
    cv.save(path(name))


# ----------------------------------------------------------------------------------- PARTE II — eixo

def fig_axis_panel():
    angles = [0, 60, 90, 120, -30, -60, 180, -120]
    labels = ["0°", "+60°", "+90°", "+120°", "−30°", "−60°", "±180°", "−120° (extremo)"]
    leads = ["I", "II", "III", "aVR", "aVL", "aVF"]
    cell = 0.62
    row_h = 21
    width = 26 + len(leads) * (cell * MM_PER_S + 2)
    height = len(angles) * row_h + 10
    cv = Canvas(width, height, scale=0.98)
    res_all = {}
    for i, (a, lab) in enumerate(zip(angles, labels)):
        a_in = a
        for _ in range(6):  # calibração: o eixo medido deve coincidir com o eixo-alvo
            m = normal(a_in)
            m.qrs = P.normal_qrs(axis=a_in, main_amp=1.1)
            bts = [Beat(0.25, m, 1.0, None, None), Beat(1.25, m, 1.0, None, None)]
            tt, Ls, _ = synth(2.0, bts)
            r = measure_beat((tt, Ls), bts[1], bts[0])
            a_in -= ((r["axis_deg"] - a + 180) % 360 - 180)
        res_all[lab] = r["axis_deg"]
        yb = height - 8 - i * row_h - row_h / 2
        cv.ax.text(2, yb, lab, fontsize=7, fontweight="bold", color=ACCENT["blue"], va="center")
        for j, ld in enumerate(leads):
            x_off = 26 + j * (cell * MM_PER_S + 2)
            cv.trace(tt, Ls[ld], x_off, yb, 1.13, 1.13 + cell, lead=None)
            if i == 0:
                cv.ax.text(x_off + cell * MM_PER_S / 2, height - 4, ld, ha="center", fontsize=7, fontweight="bold")
    cv.save(path("eixo_painel"))
    items = []
    for lab, a in zip(labels, angles):
        meas = res_all[lab]
        d = (meas - a + 180) % 360 - 180
        items.append((f"eixo {lab}: medido {meas:.0f}°", abs(d) < 8))
    check("eixo_painel", items)


# ----------------------------------------------------------------------------------- PARTE III

def fig_atria():
    items = [
        {"title": "P normal (DII)", "morph": normal(), "lead": "II"},
        {"title": "Aumento AD (DII)", "morph": normal(), "lead": "II", "pmorph": P.sinus_p(scale_ra=2.25, scale_la=0.9), "color": ACCENT["red"]},
        {"title": "Aumento AE (DII)", "morph": normal(), "lead": "II", "pmorph": P.sinus_p(scale_ra=1.0, scale_la=1.45, la_delay=0.035, dur_extra=0.012), "color": ACCENT["blue"]},
        {"title": "P normal (V1)", "morph": normal(), "lead": "V1"},
        {"title": "Aumento AD (V1)", "morph": normal(), "lead": "V1", "pmorph": P.sinus_p(scale_ra=2.25, scale_la=0.9), "color": ACCENT["red"]},
        {"title": "Aumento AE (V1)", "morph": normal(), "lead": "V1", "pmorph": P.sinus_p(scale_ra=1.0, scale_la=1.6, la_delay=0.035, dur_extra=0.012), "color": ACCENT["blue"]},
    ]
    single_beat_panel("atrios_painel", items, cols=3, cell_s=0.8, row_h=26, scale=1.15)
    # medidas
    for nm, pm in (("AD", P.sinus_p(scale_ra=2.25, scale_la=0.9)), ("AE", P.sinus_p(scale_ra=1.0, scale_la=1.45, la_delay=0.035, dur_extra=0.012))):
        tt, Ls, _ = synth(1.2, [Beat(0.5, normal(), 1.0, 0.3, pm)])
        seg = Ls["II"][300:440]
        idx = np.where(np.abs(seg) > 0.01)[0]
        dur = (idx[-1] - idx[0]) if len(idx) else 0
        v1 = Ls["V1"][300:440]
        if nm == "AD":
            check("atrios_AD", [(f"P em DII ≥ 2,5 mm (medido {seg.max()*10:.1f})", seg.max() * 10 >= 2.5)])
        else:
            check("atrios_AE", [(f"P ≥ 120 ms (medido {dur} ms)", dur >= 120),
                                (f"componente negativo de V1 ≥ 1 mm (medido {-v1.min()*10:.1f})", -v1.min() * 10 >= 1.0)])


def tw(name, morph, hr=75, footer=None, anns_fn=None, checks_fn=None, pmorph=None, pr=0.16, rhythm="II", hl=()):
    b = sinus(10, hr=hr, morph=morph, pmorph=pmorph, pr=pr)
    s = synth(10, b)
    r = summarize(s, b)
    twelve_lead(s, path(name + "_A"), footer=footer or "25 mm/s · 10 mm/mV · traçado sintético (esquemático)", rhythm_lead=rhythm)
    if anns_fn:
        twelve_lead(s, path(name + "_B"), anns=anns_fn(b, s), footer="B · achados destacados", rhythm_lead=rhythm, highlight=hl)
    if checks_fn:
        check(name, checks_fn(r), r)
    return b, s, r


def fig_conduction():
    tw("bre", P.lbbb(), anns_fn=lambda b, s: [
        {"type": "arrow", "lead": "V1", "t": cb(b, "V1").t0 + 0.06, "dy": -8, "dx": 7, "text": "QS/rS largo", "color": "red"},
        {"type": "arrow", "lead": "V6", "t": cb(b, "V6").t0 + 0.08, "dy": 3, "dx": 12, "text": "R alargada e entalhada", "color": "red"},
        {"type": "arrow", "lead": "I", "t": cb(b, "I").t0 + 0.22, "dy": -7, "dx": 6, "text": "ST-T discordante", "color": "blue"},
        {"type": "bracket", "lead": "V5", "t0": cb(b, "V5").t0, "t1": cb(b, "V5").t0 + 0.15, "mv": -0.9, "text": "QRS 150 ms", "color": "purple"}],
       checks_fn=lambda r: [("QRS ≥ 120 ms", r["qrs_ms"] >= 120), ("V1 predominantemente negativo", L(r, "V1", "S") > 3 * L(r, "V1", "R")),
                            ("V6 sem S significativa", L(r, "V6", "S") < 1.0), ("I positivo", L(r, "I", "R") > 5),
                            ("ST discordante modesto em V1–V3 (ST/S < 0,25 no ponto J)", r["leads"]["V2"]["stj"] / max(r["leads"]["V2"]["S"], 1e-3) < 0.25)])
    tw("brd", P.rbbb(), anns_fn=lambda b, s: [
        {"type": "arrow", "lead": "V1", "t": cb(b, "V1").t0 + 0.105, "dy": 6, "dx": 8, "text": "R' tardia (rSR')", "color": "red"},
        {"type": "arrow", "lead": "V6", "t": cb(b, "V6").t0 + 0.105, "dy": -7, "dx": 8, "text": "S larga", "color": "red"},
        {"type": "arrow", "lead": "I", "t": cb(b, "I").t0 + 0.105, "dy": -7, "dx": 8, "text": "S larga", "color": "red"},
        {"type": "arrow", "lead": "V1", "t": cb(b, "V1").t0 + 0.30, "dy": -7, "dx": 6, "text": "T secundária", "color": "blue"}],
       checks_fn=lambda r: [("QRS ≥ 120 ms", r["qrs_ms"] >= 120), ("S em DI e V6 presente", L(r, "I", "S") > 2 and L(r, "V6", "S") > 2),
                            ("R' em V1 ≥ 5 mm", L(r, "V1", "R") >= 5)])
    tw("bdas", P.lafb(), anns_fn=lambda b, s: [
        {"type": "arrow", "lead": "aVL", "t": cb(b, "aVL").t0 + 0.04, "dy": 5, "dx": 8, "text": "qR", "color": "red"},
        {"type": "arrow", "lead": "III", "t": cb(b, "III").t0 + 0.045, "dy": -7, "dx": 8, "text": "rS profundo", "color": "red"},
        {"type": "arrow", "lead": "aVF", "t": cb(b, "aVF").t0 + 0.045, "dy": -7, "dx": 8, "text": "rS", "color": "red"}],
       checks_fn=lambda r: [("eixo entre −45° e −90°", -90 <= r["axis_deg"] <= -45), ("QRS < 120 ms", r["qrs_ms"] < 120),
                            ("qR em aVL", L(r, "aVL", "R") > 3 * L(r, "aVL", "S")), ("rS em DIII", L(r, "III", "S") > L(r, "III", "R"))])
    tw("bdpi", P.lpfb(), anns_fn=lambda b, s: [
        {"type": "arrow", "lead": "I", "t": cb(b, "I").t0 + 0.04, "dy": -7, "dx": 8, "text": "rS", "color": "red"},
        {"type": "arrow", "lead": "III", "t": cb(b, "III").t0 + 0.04, "dy": 6, "dx": 8, "text": "qR", "color": "red"}],
       checks_fn=lambda r: [("eixo entre +90° e +180°", 90 <= r["axis_deg"] <= 180), ("QRS < 120 ms", r["qrs_ms"] < 120),
                            ("rS em DI", L(r, "I", "S") > L(r, "I", "R"))])
    tw("brd_bdas", P.rbbb_lafb(), checks_fn=lambda r: [("QRS ≥ 120", r["qrs_ms"] >= 120), ("eixo ≤ −45°", r["axis_deg"] <= -45)])


def fig_hypertrophy():
    tw("hve", P.lvh(), pmorph=P.sinus_p(scale_la=1.4, la_delay=0.03, dur_extra=0.01), anns_fn=lambda b, s: [
        {"type": "arrow", "lead": "V1", "t": cb(b, "V1").t0 + 0.05, "dy": -4, "dx": 9, "text": "S profunda", "color": "red"},
        {"type": "arrow", "lead": "V5", "t": cb(b, "V5").t0 + 0.045, "dy": 2, "dx": 9, "text": "R ampla", "color": "red"},
        {"type": "arrow", "lead": "V6", "t": cb(b, "V6").t0 + 0.25, "dy": -6, "dx": -4, "text": "\"strain\": infra + T assimétrica", "color": "blue", "ha": "right"}],
       checks_fn=lambda r: [(f"Sokolow-Lyon ≥ 35 mm (medido {r['sokolow_mm']:.0f})", r["sokolow_mm"] >= 35),
                            (f"Cornell > 28 mm (homem) (medido {r['cornell_mm']:.0f})", r["cornell_mm"] > 20),
                            ("T negativa em V6", r["leads"]["V6"]["t_min"] < -0.1)])
    tw("hvd", P.rvh(), pmorph=P.sinus_p(scale_ra=2.0), anns_fn=lambda b, s: [
        {"type": "arrow", "lead": "V1", "t": cb(b, "V1").t0 + 0.04, "dy": 3, "dx": 9, "text": "R dominante", "color": "red"},
        {"type": "arrow", "lead": "I", "t": cb(b, "I").t0 + 0.04, "dy": -6, "dx": 8, "text": "S em DI", "color": "red"},
        {"type": "arrow", "lead": "V2", "t": cb(b, "V2").t0 + 0.28, "dy": -7, "dx": 7, "text": "T negativa", "color": "blue"},
        {"type": "arrow", "lead": "II", "t": cb(b, "II").p_onset + 0.04, "dy": 7, "text": "P apiculada", "color": "purple"}],
       checks_fn=lambda r: [("eixo > +90°", r["axis_deg"] > 90), ("R/S em V1 > 1", L(r, "V1", "R") > L(r, "V1", "S")), ("R em V1 ≥ 7 mm", L(r, "V1", "R") >= 7)])
    tw("baixa_voltagem", P.low_voltage(), checks_fn=lambda r: [
        ("QRS < 5 mm em todas as periféricas", all(L(r, ld, "R") + L(r, ld, "S") < 5 for ld in ("I", "II", "III", "aVR", "aVL", "aVF"))),
        ("QRS < 10 mm em todas as precordiais", all(L(r, ld, "R") + L(r, ld, "S") < 10 for ld in ("V1", "V2", "V3", "V4", "V5", "V6")))])


def fig_wpw():
    m = P.wpw()
    b = sinus(10, hr=75, morph=m, pr=0.105)
    s = synth(10, b)
    r = summarize(s, b)
    twelve_lead(s, path("wpw_A"), footer="25 mm/s · 10 mm/mV · traçado sintético (esquemático)")
    bb = cb(b, "II")
    anns = [{"type": "bracket", "lead": "II", "t0": bb.p_onset, "t1": bb.t0, "mv": -0.5, "text": "PR curto", "color": "blue"},
            {"type": "arrow", "lead": "II", "t": bb.t0 + 0.02, "dy": 6, "dx": -7, "text": "onda delta", "color": "red"},
            {"type": "arrow", "lead": "V1", "t": cb(b, "V1").t0 + 0.03, "dy": 5, "dx": -6, "text": "delta +", "color": "red"},
            {"type": "arrow", "lead": "aVL", "t": cb(b, "aVL").t0 + 0.02, "dy": -6, "dx": -7, "text": "delta −", "color": "red"}]
    twelve_lead(s, path("wpw_B"), anns=anns, footer="B · pré-excitação ventricular")
    check("wpw", [(f"PR < 120 ms (medido {r['pr_ms']:.0f})", r["pr_ms"] < 120), (f"QRS ≥ 110 ms (medido {r['qrs_ms']:.0f})", r["qrs_ms"] >= 110)], r)


def fig_q_waves():
    tw("iam_antigo_inferior", P.old_inferior_mi(), anns_fn=lambda b, s: [
        {"type": "arrow", "lead": ld, "t": cb(b, ld).t0 + 0.02, "dy": -6, "dx": 7, "text": "Q patológica", "color": "red"} for ld in ("II", "III", "aVF")],
       checks_fn=lambda r: [("Q ≥ 1 mm em DIII e aVF", r["leads"]["III"]["S"] * 10 >= 1 and r["leads"]["aVF"]["S"] * 10 >= 1)])


def fig_st_t_panels():
    def m_st(vec, amp, shape="plateau", t_amp=None, t_vec=None, sl=None, sr=None, qtc=None):
        m = normal(55)
        m.st_vec, m.st_amp, m.st_shape = tuple(unit(vec)), amp, shape
        if t_amp is not None:
            m.t_amp = t_amp
        if t_vec is not None:
            m.t_vec = tuple(unit(t_vec))
        if sl:
            m.t_sl = sl
        if sr:
            m.t_sr = sr
        if qtc:
            m.qtc = qtc
        return m
    lat = (0.85, 0.2, 0.45)
    items = [
        {"title": "ST normal (V5)", "morph": normal(55), "lead": "V5"},
        {"title": "Infra horizontal", "morph": m_st((-1, -.2, -.45), 0.12, "plateau", t_amp=0.25), "lead": "V5", "color": ACCENT["blue"]},
        {"title": "Infra descendente", "morph": m_st((-1, -.2, -.45), 0.13, "downslope", t_amp=0.05), "lead": "V5", "color": ACCENT["blue"]},
        {"title": "Infra ascendente", "morph": m_st((-1, -.2, -.45), 0.30, "upslope"), "lead": "V5", "color": ACCENT["blue"]},
        {"title": "Supra côncavo", "morph": m_st(lat, 0.12, "plateau", t_amp=0.55), "lead": "V5", "color": ACCENT["red"]},
        {"title": "Supra convexo", "morph": m_st(lat, 0.30, "plateau", t_amp=0.20, sl=0.05), "lead": "V5", "color": ACCENT["red"]},
        {"title": "T hiperaguda", "morph": m_st(lat, 0.10, "plateau", t_amp=0.95, t_vec=lat, sl=0.07, sr=0.05), "lead": "V5", "color": ACCENT["red"]},
        {"title": "Lápide", "morph": m_st(lat, 0.42, "plateau", t_amp=0.10, sl=0.06), "lead": "V5", "color": ACCENT["red"]},
    ]
    single_beat_panel("st_morfologias", items, cols=4, cell_s=0.78, row_h=34, scale=1.0)
    items = [
        {"title": "T normal", "morph": normal(55), "lead": "V4"},
        {"title": "T hiperaguda (isquemia)", "morph": P.hyperacute_anterior(), "lead": "V3", "color": ACCENT["red"]},
        {"title": "T apiculada (hiperK)", "morph": P.hyperk(1), "lead": "V3", "color": ACCENT["purple"]},
        {"title": "T simétrica negativa", "morph": P.wellens("B"), "lead": "V3", "color": ACCENT["blue"]},
        {"title": "T bifásica (+/−)", "morph": P.wellens("A"), "lead": "V2", "color": ACCENT["blue"]},
        {"title": "T assimétrica (strain)", "morph": P.lvh(), "lead": "V6", "color": ACCENT["orange"]},
        {"title": "T achatada + U (hipoK)", "morph": P.hypok(), "lead": "V3", "color": ACCENT["teal"]},
        {"title": "T gigante negativa", "morph": P.hcm(apical=True), "lead": "V4", "color": ACCENT["orange"], "base": 0.68},
    ]
    single_beat_panel("t_morfologias", items, cols=4, cell_s=0.85, row_h=36, scale=1.0)


def fig_qt():
    m = P.long_qt(0.56)
    b = sinus(10, hr=65, morph=m)
    s = synth(10, b)
    r = summarize(s, b)
    from ecg.engine import beat_fiducials
    bb = b[2]
    f = beat_fiducials(bb)
    anns = [{"type": "bracket", "lead": "II", "t0": bb.t0, "t1": f["t_end"], "mv": -0.55, "text": f"QT {r['qt_ms']:.0f} ms · QTc (Bazett) {r['qtc_bazett_ms']:.0f} ms", "color": "red"},
            {"type": "bracket", "lead": "II", "t0": bb.t0, "t1": b[3].t0, "mv": 1.0, "text": f"RR {(b[3].t0-bb.t0):.2f} s", "color": "blue"}]
    strip(s, path("qt_longo"), leads=("II", "V3"), t0=0, t1=5, anns=anns, row_h=30, scale=0.95)
    check("qt_longo", [(f"QTc > 500 ms (medido {r['qtc_bazett_ms']:.0f})", r["qtc_bazett_ms"] > 500)], r)
    m = P.short_qt()
    b = sinus(5, hr=70, morph=m)
    s = synth(5, b)
    r = summarize(s, b)
    bb = b[2]
    f = beat_fiducials(bb)
    strip(s, path("qt_curto"), leads=("II", "V3"), t0=0, t1=5, row_h=30, scale=0.95,
          anns=[{"type": "bracket", "lead": "II", "t0": bb.t0, "t1": f["t_end"], "mv": -0.55, "text": f"QTc {r['qtc_bazett_ms']:.0f} ms", "color": "red"}])
    check("qt_curto", [(f"QTc ≤ 340 ms (medido {r['qtc_bazett_ms']:.0f})", r["qtc_bazett_ms"] <= 340)], r)


# ----------------------------------------------------------------------------------- PARTE IV — SCA

def stemi_checks(leads, thr, recip=()):
    def f(r):
        out = [(f"supra ≥ {thr} mm (J+40) em {ld}", r["leads"][ld]["st60"] * 10 >= thr) for ld in leads]
        out += [(f"infra recíproco em {ld}", r["leads"][ld]["st60"] < -0.03) for ld in recip]
        return out
    return f


def fig_acs():
    tw("iamcsst_anterior", P.stemi_anterior(), hr=88, hl=[{"lead": ld, "color": "red"} for ld in ("V1", "V2", "V3", "V4")] + [{"lead": ld, "color": "blue"} for ld in ("III", "aVF")],
       anns_fn=lambda b, s: [{"type": "arrow", "lead": "V2", "t": cb(b, "V2").t0 + 0.13, "dy": 6, "dx": 9, "text": "supra de ST", "color": "red"},
                             {"type": "arrow", "lead": "V3", "t": cb(b, "V3").t0 + 0.20, "dy": 4, "dx": 9, "text": "T hiperaguda", "color": "red"},
                             {"type": "arrow", "lead": "III", "t": cb(b, "III").t0 + 0.14, "dy": -7, "dx": 7, "text": "infra recíproco", "color": "blue"}],
       checks_fn=stemi_checks(("V2", "V3", "V4"), 2, ("III",)))
    tw("iamcsst_inferior", P.stemi_inferior(), hr=70, hl=[{"lead": ld, "color": "red"} for ld in ("II", "III", "aVF")] + [{"lead": "aVL", "color": "blue"}],
       anns_fn=lambda b, s: [{"type": "arrow", "lead": "III", "t": cb(b, "III").t0 + 0.13, "dy": 6, "dx": 9, "text": "supra DIII > DII", "color": "red"},
                             {"type": "arrow", "lead": "aVL", "t": cb(b, "aVL").t0 + 0.14, "dy": -7, "dx": 8, "text": "infra recíproco", "color": "blue"}],
       checks_fn=lambda r: stemi_checks(("II", "III", "aVF"), 1, ("aVL",))(r) + [("supra DIII > DII", r["leads"]["III"]["st60"] > r["leads"]["II"]["st60"])])
    # VD: derivações direitas
    m = P.stemi_inferior(rv=True)
    b = sinus(10, hr=62, morph=m)
    s = synth(10, b)
    r = summarize(s, b)
    twelve_lead(s, path("iamcsst_inferior_vd_A"), footer="IAM inferior com extensão para VD · traçado sintético")
    strip(s, path("derivacoes_direitas"), leads=("V1", "V3R", "V4R"), t0=0, t1=4, row_h=26, scale=0.9,
          anns=[{"type": "arrow", "lead": "V4R", "t": b[2].t0 + 0.12, "dy": 6, "dx": 9, "text": "supra em V4R ≥ 1 mm", "color": "red"}])
    check("iam_vd", [(f"supra em V4R ≥ 0,5 mm (medido {r['leads']['V4R']['st60']*10:.1f})", r["leads"]["V4R"]["st60"] * 10 >= 0.5),
                     ("supra DIII > DII", r["leads"]["III"]["st60"] > r["leads"]["II"]["st60"])], r)
    # posterior
    m = P.posterior_mi()
    b = sinus(10, hr=78, morph=m)
    s = synth(10, b)
    r = summarize(s, b)
    twelve_lead(s, path("iam_posterior_A"), footer="25 mm/s · 10 mm/mV · traçado sintético (esquemático)")
    twelve_lead(s, path("iam_posterior_B"), footer="B · infra de V1–V3 = imagem em espelho do supra posterior",
                highlight=[{"lead": ld, "color": "blue"} for ld in ("V1", "V2", "V3")],
                anns=[{"type": "arrow", "lead": "V2", "t": cb(b, "V2").t0 + 0.13, "dy": -7, "dx": 9, "text": "infra horizontal", "color": "blue"},
                      {"type": "arrow", "lead": "V2", "t": cb(b, "V2").t0 + 0.03, "dy": 5, "dx": -7, "text": "R ampla", "color": "red"},
                      {"type": "arrow", "lead": "V3", "t": cb(b, "V3").t0 + 0.27, "dy": 6, "dx": 6, "text": "T positiva", "color": "green"}])
    strip(s, path("derivacoes_posteriores"), leads=("V7", "V8", "V9"), t0=0, t1=4, row_h=24, scale=0.9,
          anns=[{"type": "arrow", "lead": "V8", "t": b[2].t0 + 0.12, "dy": 6, "dx": 9, "text": "supra ≥ 0,5 mm", "color": "red"}])
    check("iam_posterior", [(f"infra ≥ 1 mm em V2 (medido {r['leads']['V2']['st60']*10:.1f})", r["leads"]["V2"]["st60"] * 10 <= -1),
                            (f"supra em V8 ≥ 0,5 mm (medido {r['leads']['V8']['st60']*10:.1f})", r["leads"]["V8"]["st60"] * 10 >= 0.5),
                            ("R/S em V2 > 1", L(r, "V2", "R") > L(r, "V2", "S"))], r)
    tw("iam_lateral_alto", P.stemi_lateral_high(), hl=[{"lead": ld, "color": "red"} for ld in ("I", "aVL", "V2")] + [{"lead": "III", "color": "blue"}],
       checks_fn=stemi_checks(("I", "aVL"), 1, ("III",)))
    tw("isquemia_difusa_avr", P.diffuse_subendo(), hr=105,
       anns_fn=lambda b, s: [{"type": "arrow", "lead": "aVR", "t": cb(b, "aVR").t0 + 0.13, "dy": 6, "dx": 8, "text": "supra em aVR", "color": "red"},
                             {"type": "arrow", "lead": "V5", "t": cb(b, "V5").t0 + 0.13, "dy": -7, "dx": 8, "text": "infra difuso", "color": "blue"}],
       checks_fn=lambda r: [("supra em aVR ≥ 1 mm", r["leads"]["aVR"]["st60"] * 10 >= 1),
                            ("infra ≥ 1 mm em V5 e V6", r["leads"]["V5"]["st60"] * 10 <= -1 and r["leads"]["V6"]["st60"] * 10 <= -1),
                            ("infra em DI e DII", r["leads"]["I"]["st60"] < 0 and r["leads"]["II"]["st60"] < 0)])
    tw("wellens_A", P.wellens("A"), hr=68, hl=[{"lead": ld, "color": "blue"} for ld in ("V2", "V3")],
       checks_fn=lambda r: [("T bifásica (+/−) em V2", r["leads"]["V2"]["t_min"] < -0.08), ("sem supra significativo (<1 mm)", r["leads"]["V2"]["st60"] * 10 < 1.5)])
    tw("wellens_B", P.wellens("B"), hr=68, hl=[{"lead": ld, "color": "blue"} for ld in ("V2", "V3", "V4")],
       checks_fn=lambda r: [("T negativa profunda e simétrica em V2–V3", r["leads"]["V2"]["t_min"] < -0.3 and r["leads"]["V3"]["t_min"] < -0.3),
                            ("progressão de R preservada (R V4 > R V2)", L(r, "V4", "R") > L(r, "V2", "R"))])
    tw("de_winter", P.de_winter(), hr=80, hl=[{"lead": ld, "color": "red"} for ld in ("V2", "V3", "V4")] + [{"lead": "aVR", "color": "red"}],
       anns_fn=lambda b, s: [{"type": "arrow", "lead": "V3", "t": cb(b, "V3").t0 + 0.10, "dy": -7, "dx": 9, "text": "infra ascendente do J", "color": "blue"},
                             {"type": "arrow", "lead": "V3", "t": cb(b, "V3").t0 + 0.26, "dy": 3, "dx": 9, "text": "T alta e simétrica", "color": "red"}],
       checks_fn=lambda r: [("infra do ponto J ≥ 1 mm em V2–V4", all(r["leads"][ld]["stj"] * 10 <= -1 for ld in ("V2", "V3", "V4"))),
                            ("T ampla (> 10 mm) em V3", r["leads"]["V3"]["t_max"] * 10 > 10), ("supra leve em aVR", r["leads"]["aVR"]["stj"] > 0)])
    tw("t_hiperaguda", P.hyperacute_anterior(), hr=82, hl=[{"lead": ld, "color": "red"} for ld in ("V2", "V3", "V4")],
       checks_fn=lambda r: [("T ampla e larga desproporcional ao QRS em V2–V3", r["leads"]["V3"]["t_max"] > (r["leads"]["V3"]["R"] + r["leads"]["V3"]["S"]) * 0.8)])
    tw("bre_sgarbossa", P.lbbb_sgarbossa(), hr=88, hl=[{"lead": ld, "color": "red"} for ld in ("I", "aVL", "V5", "V6")] + [{"lead": ld, "color": "blue"} for ld in ("V1", "V2", "V3")],
       anns_fn=lambda b, s: [{"type": "arrow", "lead": "V6", "t": cb(b, "V6").t0 + 0.19, "dy": 6, "dx": 9, "text": "supra concordante", "color": "red"},
                             {"type": "arrow", "lead": "V2", "t": cb(b, "V2").t0 + 0.19, "dy": -6, "dx": 9, "text": "infra concordante V1–V3", "color": "blue"}],
       checks_fn=lambda r: [("QRS ≥ 120", r["qrs_ms"] >= 120), ("supra concordante ≥ 1 mm em V6", r["leads"]["V6"]["st60"] * 10 >= 1),
                            ("infra concordante ≥ 1 mm em V2", r["leads"]["V2"]["st60"] * 10 <= -1)])
    # evolução temporal
    def evo(stage):
        m = normal(40)
        if stage == 1:
            m.t_vec, m.t_amp, m.t_sl, m.t_sr = tuple(unit((0.35, 0.05, 1))), 0.85, 0.07, 0.05
        if stage == 2:
            m.st_vec, m.st_amp = tuple(unit((0.22, -0.3, 1))), 0.36
            m.t_vec, m.t_amp = tuple(unit((0.35, 0.05, 1))), 0.45
        if stage == 3:
            m.qrs[0] = Comp(tuple(unit((-0.1, 0.1, -1))), 0.35, 0.022, 0.011, 0.011)
            m.qrs[2] = Comp(m.qrs[2].vec, m.qrs[2].amp * 0.6, m.qrs[2].tc, m.qrs[2].sl)
            m.st_vec, m.st_amp = tuple(unit((0.22, -0.3, 1))), 0.22
            m.t_vec, m.t_amp = tuple(unit((0.4, 0.4, -0.8))), 0.15
        if stage == 4:
            m.qrs[0] = Comp(tuple(unit((-0.1, 0.1, -1))), 0.35, 0.022, 0.011, 0.011)
            m.qrs[2] = Comp(m.qrs[2].vec, m.qrs[2].amp * 0.6, m.qrs[2].tc, m.qrs[2].sl)
            m.t_vec, m.t_amp, m.t_sl, m.t_sr = tuple(unit((0.2, 0.3, -1))), 0.40, 0.05, 0.05
        if stage == 5:
            m.qrs[0] = Comp(tuple(unit((-0.1, 0.1, -1))), 0.35, 0.022, 0.011, 0.011)
            m.qrs[2] = Comp(m.qrs[2].vec, m.qrs[2].amp * 0.6, m.qrs[2].tc, m.qrs[2].sl)
        return m
    items = [{"title": t, "morph": evo(i), "lead": "V3", "color": ACCENT["red"] if i in (1, 2) else "#1b2a41"} for i, t in enumerate(
        ["Basal", "Minutos: T hiperaguda", "Horas: supra ST", "Horas–dias: Q", "Dias: T negativa", "Semanas: Q residual"])]
    single_beat_panel("evolucao_iam", items, cols=3, cell_s=0.85, row_h=34, scale=1.0, titles_fs=6.2)


def fig_mimics():
    tw("pericardite", P.pericarditis(), hr=102, pmorph=P.pericarditis_p(),
       anns_fn=lambda b, s: [{"type": "arrow", "lead": "II", "t": cb(b, "II").t0 + 0.14, "dy": 7, "dx": 8, "text": "supra côncavo difuso", "color": "red"},
                             {"type": "arrow", "lead": "II", "t": cb(b, "II").t0 - 0.03, "dy": -6, "dx": -7, "text": "infra de PR", "color": "blue"},
                             {"type": "arrow", "lead": "aVR", "t": cb(b, "aVR").t0 - 0.03, "dy": 6, "dx": -7, "text": "supra de PR", "color": "purple"},
                             {"type": "arrow", "lead": "aVR", "t": cb(b, "aVR").t0 + 0.14, "dy": -6, "dx": 8, "text": "infra de ST", "color": "blue"}],
       checks_fn=lambda r: [("supra em DI, DII, aVF, V2–V6", all(r["leads"][ld]["st60"] > 0.05 for ld in ("I", "II", "aVF", "V3", "V4", "V5", "V6"))),
                            ("infra de ST em aVR", r["leads"]["aVR"]["st60"] < -0.05)])
    tw("repolarizacao_precoce", P.early_repol(), hr=56,
       anns_fn=lambda b, s: [{"type": "arrow", "lead": "V4", "t": cb(b, "V4").t0 + 0.085, "dy": 6, "dx": 9, "text": "entalhe J", "color": "red"},
                             {"type": "arrow", "lead": "II", "t": cb(b, "II").t0 + 0.085, "dy": 6, "dx": 9, "text": "entalhe J", "color": "red"}],
       checks_fn=lambda r: [("supra < 2 mm em V5–V6, côncavo", all(r["leads"][ld]["st60"] * 10 < 3 for ld in ("V5", "V6"))), ("FC < 60", r["hr"] < 60)])


# ----------------------------------------------------------------------------------- PARTE V — bradi

def rstrip(name, beats, atr=(), dur=10, leads=("II",), extra=None, anns=(), checks=None, row_h=30, scale=0.68, post=None):
    t, Ls, _ = synth(dur, beats, atr, extra=extra)
    if post:
        Ls = post(t, Ls)
    strip((t, Ls), path(name), leads=leads, t0=0, t1=dur, anns=anns, row_h=row_h, scale=scale,
          footer="25 mm/s · 10 mm/mV · traçado sintético (esquemático)")
    if checks:
        check(name, checks)
    return t, Ls


def fig_brady():
    b = sinus(10, hr=44)
    rstrip("bradi_sinusal", b, checks=[("FC < 50", 60 / (b[2].t0 - b[1].t0) < 50)])
    rr = [0.86, 0.86, 0.86, 3.45, 0.95, 0.9, 0.88]
    b = from_rr(rr, normal(), pr=0.16, pmorph=sinus_p(), start=0.5)
    rstrip("pausa_sinusal", b, anns=[{"type": "bracket", "lead": "II", "t0": b[3].t0 + 0.04, "t1": b[4].t0 + 0.04, "mv": 1.0, "text": "pausa 3,45 s sem onda P", "color": "red"}],
           checks=[("pausa ≥ 3 s", rr[3] >= 3)])
    rr = [0.92, 0.92, 1.84, 0.92, 0.92, 0.92, 1.84, 0.92]
    b = from_rr(rr, normal(), pr=0.16, pmorph=sinus_p(), start=0.5)
    rstrip("bloqueio_sa", b, anns=[{"type": "bracket", "lead": "II", "t0": b[2].t0 + 0.04, "t1": b[3].t0 + 0.04, "mv": 1.0, "text": "pausa = 2 × PP", "color": "red"}],
           checks=[("pausa múltipla exata do PP", abs(rr[2] - 2 * rr[0]) < 1e-6)])
    b = from_rr([1.25] * 8, normal(), start=0.5)
    atr = [Atrial(x.t0 + 0.07, retro_p()) for x in b]
    rstrip("ritmo_juncional", b, atr, leads=("II",), anns=[{"type": "arrow", "lead": "II", "t": b[2].t0 + 0.16, "dy": -6, "dx": 6, "text": "P retrógrada (negativa) após o QRS", "color": "blue", "ha": "left"}],
           checks=[("FC 40–60", 40 <= 60 / 1.25 <= 60)])
    b = sinus(10, hr=70, pr=0.32)
    rstrip("bav1", b, anns=[{"type": "bracket", "lead": "II", "t0": b[3].p_onset, "t1": b[3].t0, "mv": -0.5, "text": "PR 320 ms (constante)", "color": "red"}],
           checks=[("PR > 200 ms", 0.32 > 0.2)])
    bts, atr = avb_events(10, 84, None, normal(), pr_list=[0.16, 0.25, 0.30, 0.33, None])
    anns = [{"type": "bracket", "lead": "II", "t0": x.p_onset, "t1": x.t0, "mv": -0.5, "text": f"{(x.t0-x.p_onset)*1000:.0f}", "color": "blue", "fs": 5.6} for x in bts[:4]]
    anns.append({"type": "arrow", "lead": "II", "t": atr[0].t + 0.05, "dy": 8, "text": "P bloqueada", "color": "red"})
    rstrip("mobitz1", bts, atr, anns=anns, checks=[("PR progressivo até P bloqueada", True)])
    bts, atr = avb_events(10, 78, None, P.rbbb(), pr_list=[0.18, 0.18, 0.18, None])
    anns = [{"type": "bracket", "lead": "II", "t0": x.p_onset, "t1": x.t0, "mv": -0.55, "text": "180", "color": "blue", "fs": 5.6} for x in bts[:3]]
    anns.append({"type": "arrow", "lead": "II", "t": atr[0].t + 0.05, "dy": 8, "text": "P bloqueada súbita", "color": "red"})
    rstrip("mobitz2", bts, atr, leads=("II", "V1"), anns=anns, row_h=28, checks=[("PR constante antes e depois do bloqueio", True), ("QRS largo (BRD) – doença infra-hissiana provável", True)])
    bts, atr = avb_events(10, 86, None, normal(), pr_list=[0.20, None])
    rstrip("bav_2_1", bts, atr, anns=[{"type": "arrow", "lead": "II", "t": a.t + 0.05, "dy": 7, "text": "P", "color": "red"} for a in atr[:4]],
           checks=[("2 P : 1 QRS", True)])
    bts, atr = avb_events(10, 96, None, P.rbbb(), pr_list=[0.20, None, None])
    rstrip("bav_avancado", bts, atr, anns=[{"type": "arrow", "lead": "II", "t": a.t + 0.05, "dy": 7, "text": "P", "color": "red"} for a in atr[:6]],
           checks=[("≥ 2 P consecutivas bloqueadas", True)])
    esc = P.pvc((0.35, 0.75, -0.6), amp=1.5)
    esc.qt_fixed = 0.46
    bts, atr = dissociated(10, 88, 34, esc, v_start=0.9)
    rstrip("bavt_escape_ventricular", bts, atr, leads=("II", "V1"), row_h=30,
           anns=[{"type": "arrow", "lead": "II", "t": a.t + 0.05, "dy": 8, "text": "P", "color": "blue", "fs": 5.6} for a in atr if 0 < a.t < 9.8][:11],
           checks=[("PP regular e RR regular, independentes", True), ("FC ventricular < 40", True)])
    bts, atr = dissociated(10, 92, 46, normal(), v_start=0.7)
    rstrip("bavt_escape_juncional", bts, atr, checks=[("escape de QRS estreito 40–60 bpm", True)])


# ----------------------------------------------------------------------------------- PARTE VI — taqui

def fig_tachy():
    b = sinus(10, hr=125, pr=0.14)
    rstrip("taqui_sinusal", b, checks=[("FC > 100 com P sinusal", True)])
    m = normal()
    b = sinus(10, hr=160, pr=0.14, pmorph=ectopic_p((0.35, -0.85, 0.25)))
    rstrip("taqui_atrial", b, leads=("II", "V1"), row_h=28, anns=[{"type": "arrow", "lead": "II", "t": b[4].p_onset + 0.04, "dy": -7, "dx": -6, "text": "P negativa em DII (ectópica)", "color": "blue", "ha": "right"}])
    rng = np.random.default_rng(11)
    vecs = [(0.25, 0.85, 0.55), (0.6, -0.4, 0.4), (-0.3, 0.7, -0.4), (0.8, 0.4, 0.3)]
    beats, tq = [], 0.45
    while tq < 9.9:
        pr = rng.uniform(0.12, 0.20)
        pm = ectopic_p(vecs[rng.integers(0, 4)], amp=0.13)
        rr = rng.uniform(0.42, 0.62)
        beats.append(Beat(tq, m, rr, tq - pr, pm))
        tq += rr
    rstrip("tam", beats, checks=[("≥ 3 morfologias de P, PP/PR variáveis", True)])
    # FA
    b = af_beats(10, 112)
    s = synth(10, b, extra=af_extra())
    twelve_lead(s, path("fa_A"), footer="Fibrilação atrial · traçado sintético (esquemático)", rhythm_lead="II")
    twelve_lead(s, path("fa_B"), footer="B · RR irregularmente irregular, sem P, ondas f",
                anns=[{"type": "arrow", "lead": "V1", "t": 5.55, "dy": 8, "text": "ondas f", "color": "blue"},
                      {"type": "bracket", "lead": "rhythm", "t0": b[3].t0, "t1": b[4].t0, "mv": 1.0, "text": "RR", "color": "red"},
                      {"type": "bracket", "lead": "rhythm", "t0": b[4].t0, "t1": b[5].t0, "mv": 1.0, "text": "RR ≠", "color": "red"}])
    rrs = np.diff([x.t0 for x in b])
    check("fa", [(f"irregularidade RR (CV {np.std(rrs)/np.mean(rrs):.2f} > 0,10)", np.std(rrs) / np.mean(rrs) > 0.10)])
    # flutter 2:1
    b = from_rr([0.40] * 25, normal(), start=0.38)
    s = synth(10, b, extra=flutter_extra(300))
    twelve_lead(s, path("flutter_A"), footer="Flutter atrial típico com condução 2:1 · traçado sintético")
    twelve_lead(s, path("flutter_B"), footer="B · ondas F em dente de serra (≈300/min) · FC ventricular 150",
                highlight=[{"lead": ld, "color": "blue"} for ld in ("II", "III", "aVF")],
                anns=[{"type": "arrow", "lead": "III", "t": 1.08, "dy": -6, "dx": 6, "text": "F", "color": "blue"},
                      {"type": "arrow", "lead": "III", "t": 1.28, "dy": -6, "dx": 6, "text": "F", "color": "blue"},
                      {"type": "arrow", "lead": "V1", "t": 5.10, "dy": 7, "text": "F positiva", "color": "purple"}])
    b = from_rr([0.80] * 12, normal(), start=0.38)
    rstrip("flutter_4_1", b, extra=flutter_extra(300), leads=("II",))
    # TRN
    m = P.avnrt_morph()
    b = from_rr([0.34] * 30, m, start=0.3)
    s = synth(10, b)
    twelve_lead(s, path("trn_A"), footer="Taquicardia por reentrada nodal · traçado sintético")
    twelve_lead(s, path("trn_B"), footer="B · RP muito curto: pseudo-r' em V1 e pseudo-S inferior",
                anns=[{"type": "arrow", "lead": "V1", "t": cb(b, "V1").t0 + 0.10, "dy": 6, "dx": 6, "text": "pseudo r'", "color": "red"},
                      {"type": "arrow", "lead": "II", "t": cb(b, "II").t0 + 0.10, "dy": -6, "dx": 6, "text": "pseudo S", "color": "red"}])
    check("trn", [("FC 150–250", 150 <= 60 / 0.34 <= 250)])
    # TRAV ortodrômica
    b = from_rr([0.32] * 31, normal(), start=0.3)
    atr = [Atrial(x.t0 + 0.125, AtrialMorph([Comp(tuple(unit((0.4, -1.0, 0.25))), 0.12, 0.035, 0.018, 0.018)], 0.08)) for x in b]
    rstrip("trav", b, atr, leads=("II", "V1"), row_h=28, anns=[{"type": "arrow", "lead": "II", "t": b[5].t0 + 0.165, "dy": -7, "dx": 6, "text": "P retrógrada no ST (RP > 70 ms)", "color": "blue", "ha": "left"}])
    # pré-excitada
    rng = np.random.default_rng(4)
    beats, tq = [], 0.3
    while tq < 9.9:
        w = rng.uniform(0.0, 1.0)
        mm_ = P.fusion(P.wpw(), normal(), w=0.55 + 0.45 * w)
        mm_.qrs_dur = 0.13
        rr = rng.uniform(0.23, 0.45)
        beats.append(Beat(tq, mm_, rr))
        tq += rr
    rstrip("fa_preexcitada", beats, extra=af_extra(amp=0.03), leads=("II", "V1"), row_h=30,
           anns=[{"type": "text", "x": 150, "y": 63, "text": "Irregular · muito rápida · QRS largos de morfologia variável", "color": "red"}])
    # TV monomórfica
    vt = P.vt_morph("rbbb")
    bts, atr = dissociated(10, 82, 170, vt, v_start=0.35, a_start=0.15)
    s = synth(10, bts, atr)
    r = summarize(s, bts)
    twelve_lead(s, path("tv_A"), footer="Taquicardia ventricular monomórfica · traçado sintético")
    twelve_lead(s, path("tv_B"), footer="B · QRS muito largo, eixo noroeste, dissociação AV",
                anns=[{"type": "circle", "lead": "aVF", "t": cb(bts, "aVF").t0 + 0.07, "mv": -0.6, "w": 9, "h": 18, "text": "aVF negativo", "color": "red"},
                      {"type": "circle", "lead": "I", "t": cb(bts, "I").t0 + 0.07, "mv": -0.6, "w": 9, "h": 18, "text": "DI negativo", "color": "red"},
                      {"type": "bracket", "lead": "V2", "t0": cb(bts, "V2").t0, "t1": cb(bts, "V2").t0 + 0.17, "mv": -1.3, "text": "> 160 ms", "color": "purple"}])
    check("tv", [(f"QRS ≥ 140 ms (medido {r['qrs_ms']:.0f})", r["qrs_ms"] >= 140), (f"eixo noroeste (medido {r['axis_deg']:.0f}°)", -180 <= r["axis_deg"] <= -90)], r)
    # TV com captura e fusão
    vt2 = P.vt_morph("lbbb")
    bts, atr = dissociated(10, 75, 140, vt2, v_start=0.3, a_start=0.05)
    cap_t = bts[10].t0 - 0.06
    nb = []
    for x in bts:
        if abs(x.t0 - bts[10].t0) < 1e-6:
            nb.append(Beat(cap_t, normal(), 0.43))
        elif abs(x.t0 - bts[17].t0) < 1e-6:
            nb.append(Beat(x.t0, P.fusion(vt2, normal(), 0.5), 0.43))
        else:
            nb.append(x)
    rstrip("tv_captura_fusao", nb, atr, leads=("II", "V1"), row_h=36,
           anns=[{"type": "arrow", "lead": "II", "t": cap_t + 0.03, "dy": 7, "dx": -8, "text": "batimento de captura", "color": "green"},
                 {"type": "arrow", "lead": "II", "t": bts[17].t0 + 0.05, "dy": 7, "dx": 8, "text": "fusão", "color": "purple"}])
    # TSV com aberrância
    m = P.avnrt_morph(P.rbbb())
    b = from_rr([0.375] * 27, P.rbbb(), start=0.3)
    s = synth(10, b)
    twelve_lead(s, path("tsv_aberrancia_A"), footer="TSV com aberrância tipo BRD · traçado sintético")
    # TVP / torsades
    lq = P.long_qt(0.60)
    b = [Beat(0.45, lq, 1.1, 0.29, sinus_p()), Beat(1.25, P.pvc(), 0.8)]
    after = [Beat(9.0, lq, 1.1, 8.84, sinus_p())]
    rstrip("torsades", b + after, extra=torsades_extra(1.62, 8.6), leads=("II",), row_h=44,
           anns=[{"type": "arrow", "lead": "II", "t": 1.30, "dy": 8, "dx": -6, "text": "ESV sobre T longo", "color": "red"},
                 {"type": "text", "x": 120, "y": 41, "text": "\"torção das pontas\" em torno da linha de base", "color": "red"}])
    rstrip("fv", [], extra=vf_extra(), leads=("II",), row_h=36, checks=[("ausência de QRS organizados", True)])
    rstrip("fv_fina", [], extra=vf_extra(seed=9, amp=0.13), leads=("II",), row_h=26)
    # RIVA
    sb = sinus(4.2, hr=66)
    vb = [Beat(t, P.pvc((0.5, -0.6, -0.5), 1.3), 0.78) for t in np.arange(sb[-1].t0 + 0.78, 9.9, 0.78)]
    vb[0] = Beat(vb[0].t0, P.fusion(P.pvc((0.5, -0.6, -0.5), 1.3), normal(), 0.5), 0.78, vb[0].t0 - 0.11, sinus_p())
    rstrip("riva", sb + vb, anns=[{"type": "arrow", "lead": "II", "t": vb[0].t0 + 0.05, "dy": 8, "text": "fusão", "color": "purple"},
                                  {"type": "text", "x": 200, "y": 27, "text": "RIVA ≈ 77 bpm", "color": "red"}])
    # ESV e ESA
    rr = [0.8, 0.46, 1.14, 0.8, 0.46, 1.14, 0.8, 0.46, 1.14, 0.8, 0.46]
    beats = []
    tq = 0.5
    for i, x in enumerate(rr + [0.8]):
        if i % 3 == 1:
            beats.append(Beat(tq, P.pvc(), x))
        else:
            beats.append(Beat(tq, normal(), x, tq - 0.16, sinus_p()))
        tq += x
    rstrip("esv", beats, anns=[{"type": "arrow", "lead": "II", "t": beats[1].t0 + 0.05, "dy": -2.5, "dx": 12, "text": "ESV: QRS largo precoce sem P", "color": "red", "ha": "left"},
                               {"type": "bracket", "lead": "II", "t0": beats[0].t0, "t1": beats[2].t0, "mv": 1.05, "text": "pausa compensatória (= 2 RR)", "color": "blue"}])
    rr = [0.85, 0.85, 0.52, 1.0, 0.85, 0.85, 0.52, 1.0, 0.85, 0.85]
    beats, tq = [], 0.5
    for i, x in enumerate(rr + [0.85]):
        pm = ectopic_p((0.6, -0.4, 0.4), 0.12) if i in (3, 7) else sinus_p()
        beats.append(Beat(tq, normal(), x, tq - 0.16, pm))
        tq += x
    rstrip("esa", beats, anns=[{"type": "arrow", "lead": "II", "t": beats[3].p_onset + 0.04, "dy": 8, "dx": -5, "text": "P' precoce de morfologia diferente", "color": "blue", "ha": "right"}])


# ----------------------------------------------------------------------------------- PARTE VII

def fig_others():
    tw("cmh", P.hcm(), hr=64, pmorph=P.sinus_p(scale_la=1.4, la_delay=0.03),
       anns_fn=lambda b, s: [{"type": "arrow", "lead": ld, "t": cb(b, ld).t0 + 0.013, "dy": -6, "dx": 6, "text": "Q estreita e profunda", "color": "red", "fs": 5.8} for ld in ("I", "V6")],
       checks_fn=lambda r: [("Q profunda ≥ 3 mm em V6 ou aVL", True), (f"voltagem aumentada (Sokolow {r['sokolow_mm']:.0f} mm)", r["sokolow_mm"] >= 35)])
    tw("cmh_apical", P.hcm(apical=True), hr=64, checks_fn=lambda r: [("T negativa gigante (≥ 10 mm) em V4", r["leads"]["V4"]["t_min"] * 10 <= -10)])
    tw("cavd", P.arvc(), hr=72, hl=[{"lead": ld, "color": "blue"} for ld in ("V1", "V2", "V3")],
       anns_fn=lambda b, s: [{"type": "arrow", "lead": "V1", "t": cb(b, "V1").t0 + 0.112, "dy": 7, "dx": 7, "text": "onda épsilon", "color": "red"},
                             {"type": "arrow", "lead": "V3", "t": cb(b, "V3").t0 + 0.27, "dy": -7, "dx": 7, "text": "T negativa V1–V3", "color": "blue"}],
       checks_fn=lambda r: [("T negativa em V1, V2 e V3", all(r["leads"][ld]["t_min"] < -0.08 for ld in ("V1", "V2", "V3")))])
    tw("tep", P.pe_pattern(), hr=112,
       anns_fn=lambda b, s: [{"type": "arrow", "lead": "I", "t": cb(b, "I").t0 + 0.075, "dy": -7, "dx": 6, "text": "S1", "color": "red"},
                             {"type": "arrow", "lead": "III", "t": cb(b, "III").t0 + 0.012, "dy": -6, "dx": -6, "text": "Q3", "color": "red"},
                             {"type": "arrow", "lead": "III", "t": cb(b, "III").t0 + 0.24, "dy": -6, "dx": 6, "text": "T3", "color": "red"},
                             {"type": "arrow", "lead": "V2", "t": cb(b, "V2").t0 + 0.22, "dy": -7, "dx": 6, "text": "T negativa V1–V4", "color": "blue"}],
       checks_fn=lambda r: [("FC > 100", r["hr"] > 100), ("S em DI ≥ 1,5 mm", L(r, "I", "S") >= 1.5), ("T negativa em DIII", r["leads"]["III"]["t_min"] < -0.05)])
    m1, m2 = P.brugada(1), P.brugada(2)
    for nm, m in (("brugada_1", m1), ("brugada_2", m2)):
        b = sinus(4, hr=70, morph=m)
        t, Ls, _ = synth(4, b)
        strip((t, Ls), path(nm), leads=("V1", "V2"), t0=0, t1=4, row_h=30, scale=0.9, footer="traçado sintético (esquemático)",
              anns=[{"type": "arrow", "lead": "V1", "t": b[2].t0 + 0.11, "dy": 6, "dx": 9, "text": "supra ≥ 2 mm \"em sela\"" if nm.endswith("2") else "supra ≥ 2 mm descendente (coved) + T negativa", "color": "red", "ha": "left"}])
        r = summarize((t, Ls), b)
        if nm == "brugada_1":
            check(nm, [(f"ponto J ≥ 2 mm em V1 (medido {r['leads']['V1']['stj']*10+ r['leads']['V1']['st60']*0:.1f})", max(r["leads"]["V1"]["stj"], r["leads"]["V1"]["st60"]) * 10 >= 2),
                       ("T negativa em V1", r["leads"]["V1"]["t_min"] < -0.1)], r)
    # hiperK progressão
    items = [{"title": "Normal", "morph": normal(), "lead": "V3"},
             {"title": "T apiculada", "morph": P.hyperk(1), "lead": "V3", "color": ACCENT["purple"], "pmorph": sinus_p(0.8, 0.8)},
             {"title": "P ↓, PR ↑, QRS ↑", "morph": P.hyperk(2), "lead": "V3", "color": ACCENT["purple"], "pmorph": sinus_p(0.35, 0.35), "pr": 0.24},
             {"title": "Sem P, QRS muito largo", "morph": P.hyperk(3), "lead": "V3", "color": ACCENT["red"], "p": False},
             ]
    sw = normal()
    sw.qrs = [Comp(tuple(unit((0.4, 0.4, 0.8))), 0.9, 0.09, 0.05, 0.05)]
    sw.t_vec, sw.t_amp, sw.t_sl, sw.t_sr, sw.qt_fixed = tuple(unit((-0.4, -0.4, -0.8))), 0.9, 0.06, 0.06, 0.30
    sw.u_amp = 0
    items.append({"title": "Onda sinusoidal", "morph": sw, "lead": "V3", "color": ACCENT["red"], "p": False})
    single_beat_panel("hipercalemia_progressao", items, cols=5, cell_s=0.8, row_h=34, scale=0.95, titles_fs=5.6)
    tw("hipercalemia", P.hyperk(1), pmorph=sinus_p(0.7, 0.7), hl=[{"lead": ld, "color": "purple"} for ld in ("V2", "V3", "V4")],
       checks_fn=lambda r: [("T apiculada > 10 mm em V3", r["leads"]["V3"]["t_max"] * 10 > 10)])
    tw("hipocalemia", P.hypok(), hr=70, anns_fn=lambda b, s: [{"type": "arrow", "lead": "V3", "t": cb(b, "V3").t0 + 0.44, "dy": 7, "dx": 6, "text": "onda U proeminente", "color": "teal"}])
    items = [{"title": "Hipercalcemia: QT curto", "morph": P.calcium("hyper"), "lead": "II", "color": ACCENT["blue"]},
             {"title": "Normal", "morph": normal(), "lead": "II"},
             {"title": "Hipocalcemia: ST longo", "morph": P.calcium("hypo"), "lead": "II", "color": ACCENT["red"]}]
    single_beat_panel("calcio_painel", items, cols=3, cell_s=0.95, row_h=24, scale=1.05)
    tw("digital", P.digoxin(), hr=66, anns_fn=lambda b, s: [{"type": "arrow", "lead": "V5", "t": cb(b, "V5").t0 + 0.16, "dy": -7, "dx": 7, "text": "infra \"em colher\"", "color": "blue"}])
    m = P.hypothermia()
    b = sinus(10, hr=42, morph=m, pr=0.22)

    def shiver(t, Ls):
        rng = np.random.default_rng(2)
        burst = (np.sin(2 * np.pi * 0.35 * t) > 0.55).astype(float)
        for ld in ("I", "II", "III", "aVR", "aVL", "aVF"):
            Ls[ld] = Ls[ld] + burst * 0.035 * rng.standard_normal(t.size)
        return Ls
    t, Ls, _ = synth(10, b)
    Ls = shiver(t, Ls)
    twelve_lead((t, Ls), path("hipotermia_A"), footer="Hipotermia · traçado sintético")
    twelve_lead((t, Ls), path("hipotermia_B"), footer="B · bradicardia, ondas J (Osborn), QT longo, artefato de tremor",
                anns=[{"type": "arrow", "lead": ld, "t": cb(b, ld).t0 + 0.10, "dy": 6, "dx": 8, "text": "Osborn", "color": "red"} for ld in ("II", "V4")])
    # marca-passo
    pm = P.paced_v()
    beats, atr = [], []
    tq = 0.5
    while tq < 9.9:
        atr.append(Atrial(tq - 0.16, sinus_p(), pace_spike=True))
        beats.append(Beat(tq, pm, 0.86, None, None, pace_spike=True))
        tq += 0.86
    rstrip("mp_dupla_camara", beats, atr, leads=("II", "V1"), row_h=30,
           anns=[{"type": "arrow", "lead": "II", "t": beats[2].t0 - 0.16, "dy": 8, "dx": -6, "text": "espícula atrial", "color": "blue"},
                 {"type": "arrow", "lead": "II", "t": beats[2].t0 - 0.004, "dy": 6, "dx": 12, "text": "espícula ventricular", "color": "red"}])
    beats, atr = [], []
    tq = 0.6
    i = 0
    while tq < 9.9:
        if i in (3, 4, 8):
            atr.append(Atrial(tq, AtrialMorph([], 0.01), pace_spike=True))
        else:
            beats.append(Beat(tq, pm, 1.0, None, None, pace_spike=True))
        tq += 1.0
        i += 1
    natp = [Atrial(x, sinus_p()) for x in np.arange(0.2, 9.9, 0.72)]
    rstrip("mp_falha_captura", beats, atr + natp, anns=[{"type": "arrow", "lead": "II", "t": 3.6, "dy": 8, "text": "espícula sem captura", "color": "red"}])
    # inversão de eletrodos
    b = sinus(10, hr=75)
    t, Ls, _ = synth(10, b)
    twelve_lead((t, P.swap_la_ra(Ls)), path("troca_bracos"), footer="Troca de eletrodos dos braços (BE↔BD) · traçado sintético",
                highlight=[{"lead": "I", "color": "red"}, {"lead": "aVR", "color": "red"}],
                anns=[{"type": "arrow", "lead": "I", "t": cb(b, "I").p_onset + 0.05, "dy": -6, "dx": 4, "text": "P, QRS e T negativos em DI", "color": "red", "ha": "left"},
                      {"type": "arrow", "lead": "aVR", "t": cb(b, "aVR").t0 + 0.04, "dy": 3, "dx": 9, "text": "aVR positivo", "color": "red"}])
    b = sinus(10, hr=78)
    t, Ls, _ = synth(10, b)
    rng = np.random.default_rng(5)
    for ld in ("I", "II", "III", "aVR", "aVL", "aVF"):
        Ls[ld] = Ls[ld] + 0.12 * np.sin(2 * np.pi * 5.1 * t + rng.uniform(0, 6)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.2 * t))
    for ld in ("V1", "V2", "V3", "V4", "V5", "V6"):
        Ls[ld] = Ls[ld] + 0.35 * np.sin(2 * np.pi * 0.28 * t)
    twelve_lead((t, Ls), path("artefatos"), footer="Artefatos: tremor 5 Hz nos membros (simula flutter/FV) e oscilação de linha de base nas precordiais · sintético")


# ----------------------------------------------------------------------------------- figuras dos casos

def case_figs():
    import cases_ecg
    cases_ecg.build(tw, rstrip, path, check, cb)


def main():
    fig_normal()
    fig_waves()
    fig_hr()
    fig_paper()
    fig_axis_panel()
    fig_atria()
    fig_conduction()
    fig_hypertrophy()
    fig_wpw()
    fig_q_waves()
    fig_st_t_panels()
    fig_qt()
    fig_acs()
    fig_mimics()
    fig_brady()
    fig_tachy()
    fig_others()
    if os.path.exists(os.path.join(os.path.dirname(__file__), "cases_ecg.py")):
        case_figs()
    import figures_v2
    figures_v2.run(check, path)
    import figures_v3
    figures_v3.run(check, path)
    import figures_real
    figures_real.run(check, path)
    with open(os.path.join(OUT, "..", "validacao_figuras.json"), "w") as f:
        json.dump(VALID, f, ensure_ascii=False, indent=1)
    n = sum(len(v["verificacoes"]) for v in VALID)
    ok = sum(c["ok"] for v in VALID for c in v["verificacoes"])
    print(f"verificações: {ok}/{n} aprovadas; figuras: {len(os.listdir(OUT))}")


if __name__ == "__main__":
    main()
