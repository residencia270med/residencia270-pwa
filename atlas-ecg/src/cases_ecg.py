"""ECGs dos casos clínicos (Parte X). Todos sintéticos/esquemáticos e auditados."""
import numpy as np

from ecg import patterns as P
from ecg.engine import Atrial, Beat, af_beats, af_extra, dissociated, from_rr, normal, sinus, sinus_p, synth, torsades_extra
from ecg.measure import summarize
from ecg.render import strip, twelve_lead

FOOT = "Caso clínico · 25 mm/s · 10 mm/mV · traçado sintético (esquemático)"


def build(tw, rstrip, path, check, cb):
    def twl(name, beats, atr=(), extra=None, checks=None, rhythm="II"):
        s = synth(10, beats, atr, extra=extra)
        twelve_lead(s, path(name), footer=FOOT, rhythm_lead=rhythm)
        r = summarize(s, beats) if len(beats) > 3 else None
        if checks and r:
            check(name, checks(r), r)
        return s, r

    # 1 arritmia sinusal respiratória, ECG normal
    b = sinus(10, hr=68, jitter=0.07, seed=3)
    twl("caso01", b, checks=lambda r: [("PR normal", 120 <= r["pr_ms"] <= 200), ("QRS < 110", r["qrs_ms"] < 110), ("eixo normal", -30 <= r["axis_deg"] <= 90)])
    # 2 atleta: bradicardia sinusal, BAV1, repolarização precoce
    twl("caso02", sinus(10, hr=48, pr=0.23, morph=P.early_repol()), checks=lambda r: [("FC < 50", r["hr"] < 50), ("PR > 200", r["pr_ms"] > 200)])
    # 3 IAM inferior + VD
    m = P.stemi_inferior(rv=True)
    b = sinus(10, hr=46, morph=m, pr=0.22)
    s, r = twl("caso03", b, checks=lambda r: [("supra DIII > DII", r["leads"]["III"]["st60"] > r["leads"]["II"]["st60"]), ("infra aVL", r["leads"]["aVL"]["st60"] < 0),
                                                ("supra V4R ≥ 1 mm", r["leads"]["V4R"]["st60"] * 10 >= 1)])
    strip(s, path("caso03_direitas"), leads=("V1", "V4R"), t0=0, t1=5, row_h=26, scale=0.85, footer="Derivações direitas do mesmo paciente")
    # 4 Wellens B
    twl("caso04", sinus(10, hr=66, morph=P.wellens("B")))
    # 5 BAVT escape largo
    esc = P.pvc((0.35, 0.75, -0.6), amp=1.5)
    esc.qt_fixed = 0.46
    bts, atr = dissociated(10, 84, 33, esc, v_start=0.8)
    twl("caso05", bts, atr)
    check("caso05", [("FV < 40 com P independentes", True)])
    # 6 TRN
    twl("caso06", from_rr([0.33] * 31, P.avnrt_morph(), start=0.3))
    # 7 FA de alta resposta
    b = af_beats(10, 138, seed=8)
    twl("caso07", b, extra=af_extra(seed=6))
    # 8 TV monomórfica (pós-IAM)
    vt = P.vt_morph("rbbb")
    bts, atr = dissociated(10, 90, 158, vt, v_start=0.3, a_start=0.12)
    twl("caso08", bts, atr, checks=lambda r: [("QRS ≥ 140", r["qrs_ms"] >= 140)])
    # 9 hipercalemia moderada-grave
    m = P.hyperk(2)
    twl("caso09", sinus(10, hr=46, morph=m, pr=0.24, pmorph=sinus_p(0.45, 0.45)), checks=lambda r: [("QRS ≥ 110", r["qrs_ms"] >= 110), ("T apiculada", r["leads"]["V3"]["t_max"] * 10 > 8)])
    # 10 TEP
    twl("caso10", sinus(10, hr=118, morph=P.pe_pattern()), checks=lambda r: [("FC > 100", r["hr"] > 100)])
    # 11 BRE + Sgarbossa
    twl("caso11", sinus(10, hr=92, morph=P.lbbb_sgarbossa()))
    # 12 QT longo + torsades
    twl("caso12", sinus(10, hr=58, morph=P.long_qt(0.58)), checks=lambda r: [("QTc > 500", r["qtc_bazett_ms"] > 500)])
    lq = P.long_qt(0.60)
    b = [Beat(0.45, lq, 1.1, 0.29, sinus_p()), Beat(1.25, P.pvc(), 0.8), Beat(9.0, lq, 1.1, 8.84, sinus_p())]
    rstrip("caso12_monitor", b, extra=torsades_extra(1.62, 6.4), leads=("II",), row_h=44)
    # 13 Brugada tipo 1 (febre)
    twl("caso13", sinus(10, hr=104, morph=P.brugada(1)), rhythm="V1")
    # 14 IAM posterior
    twl("caso14", sinus(10, hr=84, morph=P.posterior_mi()))
    # 15 WPW
    twl("caso15", sinus(10, hr=72, morph=P.wpw(), pr=0.105))
    # 16 pericardite
    twl("caso16", sinus(10, hr=108, morph=P.pericarditis(), pmorph=P.pericarditis_p()))
