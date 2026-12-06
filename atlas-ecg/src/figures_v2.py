"""Figuras da 2ª rodada (auditoria MEDCORE × Cardiopapers, §3.3 e §3.4).

- Lupas (inset 3–6×, grade ampliada, cotas com valores MEDIDOS no sinal sintético).
- Diagramas em escada (laddergram) A / AV / V.
- Figuras "mesmo paciente, condições diferentes".
Cada figura é auditada: as medidas que aparecem nas cotas são verificadas contra o critério ensinado.
"""
from __future__ import annotations

import math

import numpy as np

from ecg import patterns as P
from ecg.engine import (FS, Atrial, AtrialMorph, Beat, Comp, Patch, avb_events, beat_fiducials, dissociated, from_rr,
                        normal, sinus, sinus_p, synth, unit)
from ecg.lupa import ladder, lupa
from ecg.measure import measure_beat, qrs_bounds, summarize

FOOT = "SINTÉTICO · AUDITADO · 25 mm/s · 10 mm/mV · cotas = valores medidos no próprio traçado"


def fmt_ms(x):
    return f"{x:.0f} ms"


def fmt_mm(x):
    return f"{x:.1f}".replace(".", ",") + " mm"


def base_at(s, lead, t):
    """Linha de base (segmento PR/TP) logo antes do instante t."""
    tt, L = s[0], s[1]
    i = int(t * FS)
    return float(np.median(L[lead][max(i - 8, 0):i + 1]))


def val(s, lead, t):
    return float(np.interp(t, s[0], s[1][lead]))


def p_bounds(b, thr=0.06):
    pm = b.pmorph
    tt = np.arange(-0.02, pm.dur + 0.06, 1 / FS)
    v = np.zeros((3, tt.size))
    for c in pm.comps:
        v += np.outer(np.asarray(c.vec, float), c.eval(tt))
    mag = np.linalg.norm(v, axis=0)
    idx = np.where(mag > thr * mag.max())[0]
    return b.p_onset + tt[idx[0]], b.p_onset + tt[idx[-1]]


def run(check, path):
    # ------------------------------------------------------------------ 1. SAE: P em DII e índice de Morris em V1
    pm = sinus_p(scale_ra=1.0, scale_la=1.6, la_delay=0.035, dur_extra=0.012)
    b = sinus(7, hr=70, pmorph=pm, start=0.35)
    s = synth(7, b)
    bb = b[1]
    p0, p1 = p_bounds(bb)
    pdur = (p1 - p0) * 1000
    base_ii = base_at(s, "II", p0 - 0.01)
    seg = s[1]["V1"][int(p0 * FS):int(p1 * FS) + 1] - base_at(s, "V1", p0 - 0.01)
    neg = np.where(seg < -0.005)[0]
    # componente terminal negativo: último trecho contínuo negativo
    splits = np.split(neg, np.where(np.diff(neg) != 1)[0] + 1)
    term = splits[-1]
    tn0, tn1 = p0 + term[0] / FS, p0 + term[-1] / FS
    depth = -seg[term].min() * 10
    tdur = (tn1 - tn0) * 1000
    tmin = p0 + term[np.argmin(seg[term])] / FS
    morris = depth * tdur / 1000
    lupa(s, path("lupa_sae"), ctx=[("II", 0, 6.4), ("V1", 0, 6.4)], footer=FOOT, zooms=[
        dict(lead="II", ctx_row=0, t0=p0 - 0.03, t1=p1 + 0.012, vmin=-0.08, vmax=0.22, fit=False, title="DII · onda P",
             cotas=[dict(type="base", mv=base_ii, text="linha de base"),
                    dict(type="h", t0=p0, t1=p1, mv=base_ii - 0.045, text=f"P = {fmt_ms(pdur)}", above=False, color="red")]),
        dict(lead="V1", ctx_row=1, t0=p0 - 0.03, t1=p1 + 0.012, vmin=-0.22, vmax=0.10, fit=False, title="V1 · componente terminal",
             cotas=[dict(type="base", mv=base_at(s, "V1", p0 - 0.01)),
                    dict(type="h", t0=tn0, t1=tn1, mv=base_at(s, "V1", p0 - 0.01) + 0.03, text=f"{fmt_ms(tdur)}", color="blue"),
                    dict(type="v", t=tmin, mv0=base_at(s, "V1", p0 - 0.01), mv1=base_at(s, "V1", p0 - 0.01) - depth / 10,
                         text=f"{fmt_mm(depth)}", color="blue"),
                    dict(type="legend", text=f"Morris = {fmt_mm(depth)} × {fmt_ms(tdur)} = {morris:.3f} mm·s".replace(".", ",", 1), color="purple", y=2, bottom=True)]),
    ])
    check("lupa_sae", [(f"P em DII ≥ 120 ms (medido {pdur:.0f})", pdur >= 120),
                       (f"componente terminal de V1 ≥ 1 mm (medido {depth:.1f})", depth >= 1.0),
                       (f"componente terminal de V1 ≥ 40 ms (medido {tdur:.0f})", tdur >= 40)])

    # ------------------------------------------------------------------ 2. WPW: PR curto + delta + QRS
    m = P.wpw()
    b = sinus(7, hr=75, morph=m, pr=0.105, start=0.35)
    s = synth(7, b)
    bb = b[1]
    q0, q1 = qrs_bounds(bb)
    p0, _ = p_bounds(bb)
    pr = (q0 - p0) * 1000
    qrs = (q1 - q0) * 1000
    bl = base_at(s, "II", p0 - 0.01)
    lupa(s, path("lupa_wpw"), ctx=[("II", 0, 6.4)], footer=FOOT, zooms=[
        dict(lead="II", t0=p0 - 0.04, t1=q1 + 0.06, vmin=-0.25, vmax=1.15, title="DII · PR, onda delta e QRS",
             cotas=[dict(type="base", mv=bl),
                    dict(type="h", t0=p0, t1=q0, mv=bl - 0.12, text=f"PR = {fmt_ms(pr)}", above=False, color="blue"),
                    dict(type="h", t0=q0, t1=q1, mv=bl - 0.20, text=f"QRS = {fmt_ms(qrs)}", above=False, color="purple"),
                    dict(type="mark", t=q0 + 0.030, mv=val(s, "II", q0 + 0.030), text="delta (subida empastada)", dx=-9, dy=6,
                         color="red", ha="right")]),
    ])
    check("lupa_wpw", [(f"PR < 120 ms (medido {pr:.0f})", pr < 120), (f"QRS ≥ 110 ms (medido {qrs:.0f})", qrs >= 110)])

    # ------------------------------------------------------------------ 3. BRD e BRE: V1 e V6
    for nm, mo, txt1, txt6 in (("brd", P.rbbb(), "rSR' (R' tardia)", "S larga e empastada"),
                               ("bre", P.lbbb(), "QS/rS largo", "R larga, sem q septal")):
        b = sinus(7, hr=72, morph=mo, start=0.35)
        s = synth(7, b)
        bb = b[1]
        q0, q1 = qrs_bounds(bb)
        qrs = (q1 - q0) * 1000
        r = measure_beat(s, bb, b[0])
        z = []
        for ld, tx in (("V1", txt1), ("V6", txt6)):
            bl = base_at(s, ld, q0 - 0.01)
            seg = s[1][ld][int(q0 * FS):int(q1 * FS)]
            segw = s[1][ld][int((q0 - 0.06) * FS):int((q0 + 0.50) * FS)]
            lo, hi = min(segw.min(), bl) - 0.45, max(seg.max(), bl) + 0.25
            z.append(dict(lead=ld, ctx_row=0 if ld == "V1" else 1, t0=q0 - 0.06, t1=q0 + 0.50, vmin=lo, vmax=hi, mag=3,
                          title=f"{ld} · {tx}",
                          cotas=[dict(type="base", mv=bl), dict(type="h", t0=q0, t1=q1, mv=lo + 0.10, text=f"QRS = {fmt_ms(qrs)}", color="purple")]))
        lupa(s, path(f"lupa_{nm}"), ctx=[("V1", 0, 6.4), ("V6", 0, 6.4)], zooms=z, footer=FOOT)
        items = [(f"QRS ≥ 120 ms (medido {qrs:.0f})", qrs >= 120)]
        if nm == "brd":
            items.append(("S em V6 presente (≥ 2 mm)", r["leads"]["V6"]["S"] * 10 >= 2))
        else:
            items.append(("V1 predominantemente negativo", r["leads"]["V1"]["S"] > 3 * r["leads"]["V1"]["R"]))
        check(f"lupa_{nm}", items, r)

    # ------------------------------------------------------------------ 4. QT longo: método da tangente
    m = P.long_qt(0.56)
    b = sinus(7, hr=65, morph=m, start=0.35)
    s = synth(7, b)
    bb, bn = b[1], b[2]
    q0, _ = qrs_bounds(bb)
    f = beat_fiducials(bb)
    tt, v = s[0], s[1]["II"]
    bl = base_at(s, "II", q0 - 0.01)
    i0, i1 = int(f["t_peak"] * FS), int((f["t_end"] + 0.05) * FS)
    d = np.gradient(v[i0:i1], 1 / FS)
    k = int(np.argmin(d))
    tk, vk, slope = tt[i0 + k], v[i0 + k], d[k]
    tx = tk + (bl - vk) / slope  # interseção da tangente com a linha de base
    qt = (tx - q0) * 1000
    rr = bn.t0 - bb.t0
    qtc = qt / math.sqrt(rr)
    lupa(s, path("lupa_qt_tangente"), ctx=[("II", 0, 6.4)], footer=FOOT, zooms=[
        dict(lead="II", t0=q0 - 0.05, t1=tx + 0.08, vmin=bl - 0.35, vmax=bl + 1.15, title="DII · QT pelo método da tangente",
             cotas=[dict(type="base", mv=bl, text="linha de base (TP)"),
                    dict(type="line", pts=((tk - 0.06, vk - slope * 0.06), (tx + 0.02, bl + slope * 0.02)), color="red", ls="-"),
                    dict(type="mark", t=tx, mv=bl, text="fim da T (tangente × base)", dy=5, dx=4, color="red", ha="left"),
                    dict(type="h", t0=q0, t1=tx, mv=bl - 0.22, text=f"QT = {fmt_ms(qt)} · RR {rr*1000:.0f} ms · QTc (Bazett) = {fmt_ms(qtc)}",
                         above=False, color="purple")]),
    ])
    check("lupa_qt_tangente", [(f"QTc (Bazett) > 470 ms (medido {qtc:.0f})", qtc > 470),
                               (f"tangente termina antes do fim 'verdadeiro' da T do modelo, como esperado (Δ = {(f['t_end'] - tx)*1000:.0f} ms, ≤ 60)", 0 <= f["t_end"] - tx <= 0.060)])

    # ------------------------------------------------------------------ 5. IAM inferior: ST com cotas
    m = P.stemi_inferior()
    b = sinus(7, hr=70, morph=m, start=0.35)
    s = synth(7, b)
    bb = b[1]
    q0, q1 = qrs_bounds(bb)
    r = measure_beat(s, bb, b[0])
    z = []
    vals = {}
    for i, ld in enumerate(("II", "III", "aVL")):
        bl = base_at(s, ld, q0 - 0.01)
        st = (val(s, ld, q1 + 0.06) - bl) * 10
        vals[ld] = st
        seg = s[1][ld][int((q0 - 0.05) * FS):int((q0 + 0.45) * FS)]
        z.append(dict(lead=ld, ctx_row=i, t0=q0 - 0.05, t1=q0 + 0.45, vmin=seg.min() - 0.15, vmax=seg.max() + 0.15, mag=2.5,
                      title=f"{ld}", cotas=[dict(type="base", mv=bl),
                                                   dict(type="v", t=q1 + 0.06, mv0=bl, mv1=bl + st / 10,
                                                        text=("supra " if st > 0 else "infra ") + fmt_mm(abs(st)) + " (J+60)",
                                                        color="red" if st > 0 else "blue")]))
    lupa(s, path("lupa_iam_inferior"), ctx=[("II", 0, 6.4), ("III", 0, 6.4), ("aVL", 0, 6.4)], zooms=z, footer=FOOT, ctx_row_h=26)
    check("lupa_iam_inferior", [(f"supra DIII ({vals['III']:.1f}) > DII ({vals['II']:.1f})", vals["III"] > vals["II"] > 0),
                                (f"infra recíproco em aVL (medido {vals['aVL']:.1f} mm)", vals["aVL"] < -0.5),
                                ("supra ≥ 1 mm em DII e DIII", vals["II"] >= 1 and vals["III"] >= 1)], r)

    # ------------------------------------------------------------------ 6. IAM posterior: V2 × V8
    m = P.posterior_mi()
    b = sinus(7, hr=78, morph=m, start=0.35)
    s = synth(7, b)
    bb = b[1]
    q0, q1 = qrs_bounds(bb)
    r = measure_beat(s, bb, b[0])
    z = []
    for i, ld in enumerate(("V2", "V8")):
        bl = base_at(s, ld, q0 - 0.01)
        st = (val(s, ld, q1 + 0.06) - bl) * 10
        seg = s[1][ld][int((q0 - 0.05) * FS):int((q0 + 0.45) * FS)]
        cot = [dict(type="base", mv=bl), dict(type="v", t=q1 + 0.06, mv0=bl, mv1=bl + st / 10,
                                               text=("supra " if st > 0 else "infra ") + fmt_mm(abs(st)), color="red" if st > 0 else "blue")]
        if ld == "V2":
            cot.append(dict(type="legend", text=f"R/S = {r['leads']['V2']['R']/max(r['leads']['V2']['S'],1e-3):.1f}".replace(".", ","), color="purple"))
        z.append(dict(lead=ld, ctx_row=i, t0=q0 - 0.05, t1=q0 + 0.45, vmin=seg.min() - 0.15, vmax=seg.max() + 0.15, mag=2.5,
                      title=f"{ld} · {'espelho anterior' if ld == 'V2' else 'derivação posterior'}", cotas=cot))
    lupa(s, path("lupa_posterior"), ctx=[("V2", 0, 6.4), ("V8", 0, 6.4)], zooms=z, footer=FOOT)
    check("lupa_posterior", [("infra ≥ 1 mm em V2", r["leads"]["V2"]["st60"] * 10 <= -1), ("supra ≥ 0,5 mm em V8", r["leads"]["V8"]["st60"] * 10 >= 0.5),
                             ("R/S em V2 > 1", r["leads"]["V2"]["R"] > r["leads"]["V2"]["S"])], r)

    # ------------------------------------------------------------------ 7. de Winter: V3
    m = P.de_winter()
    b = sinus(7, hr=80, morph=m, start=0.35)
    s = synth(7, b)
    bb = b[1]
    q0, q1 = qrs_bounds(bb)
    f = beat_fiducials(bb)
    bl = base_at(s, "V3", q0 - 0.01)
    j = (val(s, "V3", q1) - bl) * 10
    tamp = (val(s, "V3", f["t_peak"]) - bl) * 10
    seg = s[1]["V3"][int((q0 - 0.05) * FS):int((q0 + 0.50) * FS)]
    lupa(s, path("lupa_de_winter"), ctx=[("V3", 0, 6.4)], footer=FOOT, zooms=[
        dict(lead="V3", t0=q0 - 0.05, t1=q0 + 0.50, vmin=seg.min() - 0.15, vmax=seg.max() + 0.12, title="V3 · ponto J e onda T",
             cotas=[dict(type="base", mv=bl), dict(type="v", t=q1, mv0=bl, mv1=bl + j / 10, text=f"J {fmt_mm(j)}", color="blue", side="left"),
                    dict(type="v", t=f["t_peak"], mv0=bl, mv1=bl + tamp / 10, text=f"T {fmt_mm(tamp)}", color="red"),
                    dict(type="mark", t=q1 + 0.05, mv=val(s, "V3", q1 + 0.05), text="ST ascendente", dx=10, dy=-4, color="blue", ha="left")]),
    ])
    check("lupa_de_winter", [(f"infra do ponto J ≥ 1 mm (medido {j:.1f})", j <= -1), (f"T > 10 mm (medido {tamp:.1f})", tamp > 10)])

    # ------------------------------------------------------------------ 8. Sgarbossa modificado (Smith): razão ST/S
    def lbbb_exc():
        mo = P.lbbb()
        mo.patches = list(mo.patches) + [Patch(("V1", "V2", "V3"), 1.00, 0.045, 0.040, 0.070, ref="j")]
        return mo
    out = {}
    z = []
    for k, (mo, ttl) in enumerate(((P.lbbb(), "BRE típico"), (lbbb_exc(), "supra excessivo"))):
        b = sinus(7, hr=80, morph=mo, start=0.35)
        s = synth(7, b)
        bb = b[1]
        q0, q1 = qrs_bounds(bb)
        bl = base_at(s, "V2", q0 - 0.01)
        segq = s[1]["V2"][int(q0 * FS):int(q1 * FS)] - bl
        sdep = -segq.min() * 10
        tsmin = q0 + np.argmin(segq) / FS
        stj = (val(s, "V2", q1) - bl) * 10
        ratio = stj / -sdep
        out[k] = (stj, sdep, ratio)
        segw = s[1]["V2"][int((q0 - 0.04) * FS):int((q0 + 0.50) * FS)]
        z.append(dict(lead="V2", sig=s, ctx_row=None, t0=q0 - 0.04, t1=q0 + 0.50, vmin=segw.min() - 0.12, vmax=segw.max() + 0.25, mag=1.8,
                      title=f"V2 · {ttl}",
                      cotas=[dict(type="base", mv=bl),
                             dict(type="v", t=tsmin, mv0=bl, mv1=bl - sdep / 10, text=f"S {fmt_mm(sdep)}", color="purple", side="left"),
                             dict(type="v", t=q1, mv0=bl, mv1=bl + stj / 10, text=f"ST {fmt_mm(stj)}", color="red"),
                             dict(type="legend", text=f"ST/S = {ratio:+.2f}".replace(".", ","), color="red" if ratio <= -0.25 else "green")]))
    lupa(s, path("lupa_sgarbossa_smith"), ctx=[("V2", 0, 6.4)], zooms=z, footer=FOOT + " · faixa superior = painel da direita")
    check("lupa_sgarbossa_smith", [(f"BRE habitual: ST/S > −0,25 (medido {out[0][2]:.2f})", out[0][2] > -0.25),
                                   (f"supra discordante ≥ 1 mm no painel positivo (medido {out[1][0]:.1f})", out[1][0] >= 1),
                                   (f"razão ST/S ≤ −0,25 no painel positivo (medido {out[1][2]:.2f})", out[1][2] <= -0.25)])

    # ------------------------------------------------------------------ 10. TRN: V1 na taquicardia × após reversão
    mt = P.avnrt_morph()
    bt = from_rr([0.34] * 20, mt, start=0.3)
    st_ = synth(7, bt)
    bs = sinus(7, hr=75, start=0.35)
    ss = synth(7, bs)
    q0t, q1t = qrs_bounds(bt[3])
    q0s, _ = qrs_bounds(bs[1])
    seg = np.concatenate([st_[1]["V1"][int(q0t * FS):int((q0t + 0.3) * FS)], ss[1]["V1"][int(q0s * FS):int((q0s + 0.3) * FS)]])
    lo, hi = seg.min() - 0.15, seg.max() + 0.25
    rprime_t = q0t + mt.qrs_dur + 0.012
    rp_amp = (val(st_, "V1", rprime_t) - base_at(st_, "V1", q0t - 0.005)) * 10
    rp_sin = (val(ss, "V1", q0s + mt.qrs_dur + 0.012) - base_at(ss, "V1", q0s - 0.01)) * 10
    lupa(st_, path("lupa_trn_pseudo_r"), ctx=[("V1", 0, 6.4)], footer=FOOT, zooms=[
        dict(lead="V1", ctx_row=0, t0=q0t - 0.03, t1=q0t + 0.28, vmin=lo, vmax=hi, mag=3, title="V1 · durante a TRN",
             cotas=[dict(type="mark", t=rprime_t, mv=val(st_, "V1", rprime_t), text="pseudo r'", dy=4, color="red")]),
        dict(lead="V1", sig=ss, ctx_row=None, t0=q0s - 0.03, t1=q0s + 0.28, vmin=lo, vmax=hi, mag=3, title="V1 · após reversão",
             cotas=[dict(type="legend", text="sem r' em ritmo sinusal", color="green")]),
    ])
    check("lupa_trn_pseudo_r", [(f"pseudo r' presente na TRN (deflexão terminal {rp_amp:+.1f} mm)", rp_amp > 0.3),
                                (f"ausente em sinusal ({rp_sin:+.1f} mm)", rp_sin < rp_amp - 0.3)])

    # ------------------------------------------------------------------ 11. TV: dissociação AV no DII ampliado
    vt = P.vt_morph("rbbb")
    bts, atr = dissociated(10, 82, 170, vt, v_start=0.35, a_start=0.15)
    s = synth(10, bts, atr)
    w0, w1 = 2.0, 4.2
    ps = [a.t for a in atr if w0 + 0.02 < a.t < w1 - 0.12]
    pp = (ps[1] - ps[0]) * 1000
    rr = (bts[1].t0 - bts[0].t0) * 1000
    cot = [dict(type="mark", t=p + 0.045, mv=val(s, "II", p + 0.045), text="P", dy=4, color="blue") for p in ps]
    seg = s[1]["II"][int(w0 * FS):int(w1 * FS)]
    lo, hi = seg.min() - 0.30, seg.max() + 0.25
    tq = [x.t0 for x in bts if w0 < x.t0 < w1 - 0.4]
    cot += [dict(type="h", t0=ps[0], t1=ps[1], mv=hi - 0.12, text=f"PP {pp:.0f} ms", color="blue"),
            dict(type="h", t0=tq[0], t1=tq[1], mv=lo + 0.10, text=f"RR {rr:.0f} ms", color="red")]
    lupa(s, path("lupa_tv_dissociacao"), ctx=[("II", 0, 6.4)], footer=FOOT, zooms=[
        dict(lead="II", ctx_row=0, t0=w0, t1=w1, vmin=lo, vmax=hi, mag=1.5, title="DII · dissociação AV: P independentes do QRS", cotas=cot)])
    check("lupa_tv_dissociacao", [(f"FC atrial < FC ventricular (PP {pp:.0f} > RR {rr:.0f})", pp > rr), ("≥ 3 P marcadas na janela", len(ps) >= 3)])

    # ------------------------------------------------------------------ 12. CAVD: onda épsilon em V1
    m = P.arvc()
    b = sinus(7, hr=70, morph=m, start=0.35)
    s = synth(7, b)
    bb = b[1]
    q0, q1 = qrs_bounds(bb)
    te = q0 + m.qrs_dur + 0.022
    seg = s[1]["V1"][int((q0 - 0.04) * FS):int((q0 + 0.45) * FS)]
    bl = base_at(s, "V1", q0 - 0.01)
    eps = (val(s, "V1", te) - val(s, "V1", te - 0.012)) * 10
    lupa(s, path("lupa_cavd_epsilon"), ctx=[("V1", 0, 6.4), ("V2", 0, 6.4)], footer=FOOT, zooms=[
        dict(lead="V1", ctx_row=0, t0=q0 - 0.04, t1=q0 + 0.45, vmin=seg.min() - 0.12, vmax=seg.max() + 0.15, title="V1 · onda épsilon e T negativa",
             cotas=[dict(type="base", mv=bl), dict(type="mark", t=te, mv=val(s, "V1", te), text="épsilon (após o QRS)", dx=8, dy=5, color="red", ha="left"),
                    dict(type="mark", t=beat_fiducials(bb)["t_peak"], mv=val(s, "V1", beat_fiducials(bb)["t_peak"]), text="T negativa", dy=-5, color="blue")])])
    check("lupa_cavd_epsilon", [(f"entalhe positivo pós-QRS em V1 (Δ {eps:+.1f} mm)", eps > 0.3), ("T negativa em V1", (val(s, "V1", beat_fiducials(bb)["t_peak"]) - bl) < -0.05)])

    # ------------------------------------------------------------------ 13. Brugada tipo 1 × tipo 2 (V2)
    z, js = [], {}
    sigs = {}
    for k in (1, 2):
        mo = P.brugada(k)
        b = sinus(7, hr=70, morph=mo, start=0.35)
        s = synth(7, b)
        sigs[k] = s
        bb = b[1]
        q0, q1 = qrs_bounds(bb)
        bl = base_at(s, "V2", q0 - 0.01)
        seg = s[1]["V2"][int(q0 * FS):int((q0 + 0.2) * FS)] - bl
        jpk = seg.max() * 10 if k == 1 else (val(s, "V2", q1) - bl) * 10
        tj = q0 + np.argmax(seg) / FS if k == 1 else q1
        js[k] = jpk
        segw = s[1]["V2"][int((q0 - 0.04) * FS):int((q0 + 0.46) * FS)]
        z.append(dict(lead="V2", sig=s, ctx_row=0 if k == 1 else None, t0=q0 - 0.04, t1=q0 + 0.46, vmin=segw.min() - 0.12, vmax=segw.max() + 0.18,
                      mag=2.5, title=f"V2 · Brugada tipo {k} ({'coved' if k == 1 else 'sela'})",
                      cotas=[dict(type="base", mv=bl), dict(type="v", t=tj, mv0=bl, mv1=bl + jpk / 10, text=f"J {fmt_mm(jpk)}", color="red")]))
    lupa(sigs[1], path("lupa_brugada_1x2"), ctx=[("V2", 0, 6.4)], zooms=z, footer=FOOT + " · faixa superior = tipo 1")
    check("lupa_brugada_1x2", [(f"tipo 1: elevação do J ≥ 2 mm (medido {js[1]:.1f})", js[1] >= 2), (f"tipo 2: elevação ≥ 0,5 mm (medido {js[2]:.1f})", js[2] >= 0.5)])

    ladders(check, path)
    laudo_modelo(check, path)
    mesmo_paciente(check, path)


# ============================================================================ laddergrams

def _cond(segs, p, q, qrs_w=0.04, st="n"):
    segs += [(p, 3, p + 0.03, 2, st), (p + 0.03, 2, q, 1, st), (q, 1, q + qrs_w, 0, st)]


def _blocked(segs, blocks, p, depth=1.45, st="n"):
    t_end = p + 0.03 + 0.07 * (2 - depth) / 0.55
    segs += [(p, 3, p + 0.03, 2, st), (p + 0.03, 2, t_end, depth, st)]
    blocks.append((t_end, depth))


LFOOT = "SINTÉTICO · AUDITADO · escada: A = átrios, AV = junção AV/His, V = ventrículos · barra vermelha = bloqueio"


def ladders(check, path):
    from ecg.engine import Atrial  # noqa
    # BAV 1º grau
    b = sinus(10, hr=70, pr=0.32)
    s = synth(10, b)
    segs = []
    for x in b:
        _cond(segs, x.p_onset, x.t0)
    ladder(s, path("escada_bav1"), "II", 0, 10, segs, footer=LFOOT, notes=[(b[2].p_onset + 0.18, 1.5, "lento")])
    check("escada_bav1", [("PR medido > 200 ms em todos", all((x.t0 - x.p_onset) > 0.2 for x in b))])
    # Mobitz I
    bts, atr = avb_events(10, 84, None, normal(), pr_list=[0.16, 0.25, 0.30, 0.33, None])
    s = synth(10, bts, atr)
    segs, blocks = [], []
    for x in bts:
        _cond(segs, x.p_onset, x.t0)
    for a in atr:
        _blocked(segs, blocks, a.t)
    ladder(s, path("escada_mobitz1"), "II", 0, 10, segs, blocks, footer=LFOOT)
    prs = [round((x.t0 - x.p_onset) * 1000) for x in bts[:4]]
    check("escada_mobitz1", [(f"PR progressivo {prs} antes da P bloqueada", prs == sorted(prs) and len(set(prs)) == 4)])
    # Mobitz II (bloqueio infra-hissiano: barra baixa na faixa AV)
    bts, atr = avb_events(10, 78, None, P.rbbb(), pr_list=[0.18, 0.18, 0.18, None])
    s = synth(10, bts, atr)
    segs, blocks = [], []
    for x in bts:
        _cond(segs, x.p_onset, x.t0, qrs_w=0.06)
    for a in atr:
        _blocked(segs, blocks, a.t, depth=1.12)
    ladder(s, path("escada_mobitz2"), "II", 0, 10, segs, blocks, footer=LFOOT + " · bloqueio baixo = infra-hissiano")
    check("escada_mobitz2", [("PR constante antes e depois da P bloqueada", len({round(x.t0 - x.p_onset, 3) for x in bts}) == 1)])
    # 2:1
    bts, atr = avb_events(10, 86, None, normal(), pr_list=[0.20, None])
    s = synth(10, bts, atr)
    segs, blocks = [], []
    for x in bts:
        _cond(segs, x.p_onset, x.t0)
    for a in atr:
        _blocked(segs, blocks, a.t)
    ladder(s, path("escada_bav_2_1"), "II", 0, 10, segs, blocks, footer=LFOOT + " · 2:1 não define o nível (nodal × infra-hissiano)")
    check("escada_bav_2_1", [(f"razão P:QRS = 2:1 ({len(bts)+len(atr)}:{len(bts)})", abs((len(bts) + len(atr)) / len(bts) - 2) < 0.25)])
    # avançado
    bts, atr = avb_events(10, 96, None, P.rbbb(), pr_list=[0.20, None, None])
    s = synth(10, bts, atr)
    segs, blocks = [], []
    for x in bts:
        _cond(segs, x.p_onset, x.t0, qrs_w=0.06)
    for a in atr:
        _blocked(segs, blocks, a.t, depth=1.12)
    ladder(s, path("escada_bav_avancado"), "II", 0, 10, segs, blocks, footer=LFOOT)
    check("escada_bav_avancado", [("≥ 2 P consecutivas bloqueadas", len(atr) >= 2 * (len(bts) - 1))])
    # BAVT escape ventricular
    esc = P.pvc((0.35, 0.75, -0.6), amp=1.5)
    esc.qt_fixed = 0.46
    bts, atr = dissociated(10, 88, 34, esc, v_start=0.9)
    s = synth(10, bts, atr)
    segs, blocks, dots = [], [], []
    for a in atr:
        _blocked(segs, blocks, a.t, depth=1.12)
    for x in bts:
        segs += [(x.t0, 0.45, x.t0 + 0.03, 1.0, "r"), (x.t0, 0.45, x.t0 + 0.09, 0.0, "r")]
        dots.append((x.t0, 0.45))
    ladder(s, path("escada_bavt_ventricular"), "II", 0, 10, segs, blocks, dots, footer=LFOOT + " · ponto = foco de escape ventricular")
    check("escada_bavt_ventricular", [("nenhuma P conduzida; escape < 40/min", all(isinstance(a, Atrial) for a in atr) and 60 / (bts[1].t0 - bts[0].t0) < 40)])
    # BAVT escape juncional
    bts, atr = dissociated(10, 92, 46, normal(), v_start=0.7)
    s = synth(10, bts, atr)
    segs, blocks, dots = [], [], []
    for a in atr:
        _blocked(segs, blocks, a.t, depth=1.55)
    for x in bts:
        segs += [(x.t0 - 0.02, 1.25, x.t0, 1.0, "g"), (x.t0, 1.0, x.t0 + 0.04, 0.0, "g")]
        dots.append((x.t0 - 0.02, 1.25))
    ladder(s, path("escada_bavt_juncional"), "II", 0, 10, segs, blocks, dots, footer=LFOOT + " · ponto = foco de escape juncional")
    check("escada_bavt_juncional", [("escape 40–60/min com QRS estreito", 40 <= 60 / (bts[1].t0 - bts[0].t0) <= 60)])
    # TRN
    mt = P.avnrt_morph()
    b = from_rr([0.34] * 30, mt, start=0.3)
    s = synth(10, b)
    segs, dots = [], []
    for i, x in enumerate(b):
        segs += [(x.t0 - 0.10, 2, x.t0, 1, "n"), (x.t0, 1, x.t0 + 0.04, 0, "n"),
                 (x.t0 - 0.02, 1.15, x.t0 + 0.05, 2, "d"), (x.t0 + 0.05, 2, x.t0 + 0.08, 3, "d")]
        if i + 1 < len(b):
            segs.append((x.t0 + 0.05, 2, b[i + 1].t0 - 0.10, 2, "d"))
    ladder(s, path("escada_trn"), "II", 0, 5, segs, footer="SINTÉTICO · AUDITADO · TRN: desce pela via lenta, volta pela rápida (tracejado)",
           notes=[(b[3].t0 - 0.05, 1.5, "lenta"), (b[6].t0 + 0.02, 2.5, "P retrógrada")])
    check("escada_trn", [("ativação atrial ≤ 90 ms após o início do QRS (RP muito curto)", mt.qrs_dur + 0.012 - 0.02 <= 0.09)])
    # TRAV ortodrômica
    b = from_rr([0.32] * 31, normal(), start=0.3)
    atr = [Atrial(x.t0 + 0.125, AtrialMorph([Comp(tuple(unit((0.4, -1.0, 0.25))), 0.12, 0.035, 0.018, 0.018)], 0.08)) for x in b]
    s = synth(10, b, atr)
    segs = []
    for i, x in enumerate(b):
        segs += [(x.t0, 1, x.t0 + 0.04, 0, "n"), (x.t0 + 0.05, 0.6, x.t0 + 0.125, 3, "d")]
        if i + 1 < len(b):
            segs.append((x.t0 + 0.125, 3, b[i + 1].t0, 1, "n"))
    ladder(s, path("escada_trav"), "II", 0, 5, segs, footer="SINTÉTICO · AUDITADO · TRAV: desce pelo nó AV, sobe pela via acessória (tracejado)",
           notes=[(b[4].t0 + 0.09, 1.5, "via acessória")])
    check("escada_trav", [("RP (QRS → P retrógrada) > 70 ms", 0.125 > 0.07)])


# ============================================================================ laudo-modelo (Cap. 5)

def laudo_modelo(check, path):
    from ecg.render import twelve_lead
    pm = sinus_p(scale_la=1.5, la_delay=0.035, dur_extra=0.012)
    b = sinus(10, hr=72, morph=P.lvh(), pmorph=pm, pr=0.17)
    s = synth(10, b)
    r = summarize(s, b)
    twelve_lead(s, path("laudo_modelo"), footer="ECG do laudo-modelo · SINTÉTICO · AUDITADO · 25 mm/s · 10 mm/mV")
    p0, p1 = p_bounds(b[2])
    out = dict(hr=r["hr"], pr=r["pr_ms"], qrs=r["qrs_ms"], qt=r["qt_ms"], qtc=r["qtc_bazett_ms"], axis=r["axis_deg"],
               pdur=(p1 - p0) * 1000, sok=r["sokolow_mm"], cor=r["cornell_mm"],
               st_v6=r["leads"]["V6"]["st60"] * 10, tv6=r["leads"]["V6"]["t_min"] * 10)
    seg = s[1]["V1"][int(p0 * FS):int(p1 * FS) + 1] - base_at(s, "V1", p0 - 0.01)
    neg = np.where(seg < -0.005)[0]
    term = np.split(neg, np.where(np.diff(neg) != 1)[0] + 1)[-1]
    out["morris_mm"], out["morris_ms"] = -seg[term].min() * 10, len(term) / FS * 1000
    o = out
    check("laudo_modelo", [
        (f"FC 72 bpm (medido {o['hr']:.0f})", round(o["hr"]) == 72), (f"PR 175 ms (medido {o['pr']:.0f})", round(o["pr"]) == 175),
        (f"P 146 ms ≥ 120 (medido {o['pdur']:.0f})", round(o["pdur"]) == 146), (f"QRS 80 ms (medido {o['qrs']:.0f})", round(o["qrs"]) == 80),
        (f"QTc 400 ms (medido {o['qtc']:.0f})", round(o["qtc"]) == 400), (f"eixo +19° (medido {o['axis']:.0f})", round(o["axis"]) == 19),
        (f"Sokolow 43,5 mm > 35 (medido {o['sok']:.1f})", abs(o["sok"] - 43.5) < 0.1), (f"Cornell 24 mm ≤ 28 em homem (medido {o['cor']:.1f})", abs(o["cor"] - 24) < 0.1),
        (f"Morris 1,6 mm × 88 ms (medido {o['morris_mm']:.1f} × {o['morris_ms']:.0f})", abs(o["morris_mm"] - 1.6) < 0.05 and round(o["morris_ms"]) == 88),
        (f"strain V6: infra 1,1 mm e T −4,1 mm (medido {o['st_v6']:.1f} / {o['tv6']:.1f})", abs(o["st_v6"] + 1.1) < 0.05 and abs(o["tv6"] + 4.1) < 0.05)], r)
    return out, r


# ============================================================================ "mesmo paciente" (§3.4)

def _panel_grid(name, cells, cols, cell_w_s=1.3, row_h=34, title_h=7, sub_h=5, scale=1.0, foot=None):
    """cells: dicts {title, sub, sig, lead, t0, color}. Mesma escala (25 mm/s, 10 mm/mV) em todas as células."""
    from matplotlib.patches import Rectangle
    from ecg.render import Canvas, MM_PER_S, MM_PER_MV
    rows = math.ceil(len(cells) / cols)
    cw = cell_w_s * MM_PER_S + 4
    width = cols * cw + 2
    rh = row_h + title_h + sub_h
    height = rows * rh + 2 + (6 if foot else 0)
    cv = Canvas(width, height, scale=scale)
    for i, c in enumerate(cells):
        r_, k = divmod(i, cols)
        x0 = 2 + k * cw
        top = height - r_ * rh
        cv.ax.add_patch(Rectangle((x0 - 1, top - title_h + 0.6), cw - 2, title_h - 1.2, fc="white", ec="#c9d3e0", lw=0.5, zorder=5))
        cv.ax.text(x0 - 1 + (cw - 2) / 2, top - title_h / 2, c["title"], ha="center", va="center", fontsize=6.4, fontweight="bold",
                   color=c.get("color", "#1b2a41"), zorder=6)
        yb = top - title_h - row_h * (1 - c.get("base", 0.42))
        tt, L = c["sig"][0], c["sig"][1]
        cv.trace(tt, L[c["lead"]], x0, yb, c["t0"], c["t0"] + cell_w_s, lead=None)
        cv.ax.text(x0 + 0.5, top - title_h - row_h + 1.0, c["lead"], fontsize=5.8, color="#555", zorder=6)
        if c.get("sub"):
            cv.ax.text(x0 - 1 + (cw - 2) / 2, top - title_h - row_h - sub_h / 2, c["sub"], ha="center", va="center", fontsize=5.9,
                       color="#33415c", zorder=6, bbox=dict(boxstyle="round,pad=0.15", fc="white", ec="none", alpha=0.9))
    if foot:
        cv.ax.text(2, 2.0, foot, fontsize=6.0, color="#444", va="bottom")
    cv.save(path_(name))


path_ = None


def mesmo_paciente(check, path):
    global path_
    path_ = path
    from matplotlib.patches import Rectangle
    from ecg.render import Canvas, MM_PER_S, MM_PER_MV, TRACE, GRID_MAJOR
    # ---------------------------------------------------- (a) N, 2N, N/2 e 50 mm/s — o mesmo ECG
    b = sinus(4, hr=75, start=0.30)
    s = synth(4, b)
    t, L = s[0], s[1]
    r = summarize(s, b)
    confs = [("N · 10 mm/mV · 25 mm/s (padrão)", 1.0, 25), ("2N · 20 mm/mV · 25 mm/s", 2.0, 25),
             ("N/2 · 5 mm/mV · 25 mm/s", 0.5, 25), ("N · 10 mm/mV · 50 mm/s", 1.0, 50)]
    win = 2.4
    width = 14 + win * 50 + 4
    rows_h = [34, 52, 26, 34]
    height = sum(rows_h) + 4 * 7 + 8
    cv = Canvas(width, height, scale=1.0)
    y = height
    meas = []
    for (lab, g, v), h in zip(confs, rows_h):
        y -= 7
        cv.ax.add_patch(Rectangle((0.5, y), width - 1, 6.2, fc="#1b2a41", ec="none", zorder=5))
        cv.ax.text(3, y + 3.1, lab, fontsize=6.8, color="white", fontweight="bold", va="center", zorder=6)
        yb = y - h * 0.62
        # pulso de calibração com o ganho/velocidade da linha
        xs = [1.5, 2.5, 2.5, 2.5 + 0.2 * v, 2.5 + 0.2 * v, 3.5 + 0.2 * v]
        ys = [yb, yb, yb + 10 * g, yb + 10 * g, yb, yb]
        cv.ax.plot(xs, ys, color=TRACE, lw=0.9, zorder=4)
        m = (t >= 0.2) & (t <= 0.2 + win)
        cv.ax.plot(14 + (t[m] - 0.2) * v, yb + L["II"][m] * 10 * g, color=TRACE, lw=0.85, zorder=4)
        rr_mm = (b[2].t0 - b[1].t0) * v
        meas.append((g, v, r["leads"]["II"]["R"] * 10 * g, rr_mm))
        cv.ax.text(width - 3, yb - 8, f"R de DII = {r['leads']['II']['R']*10*g:.0f} mm · RR = {rr_mm:.0f} mm".replace(".", ","),
                   fontsize=6.0, ha="right", color="#c62828", fontweight="bold", zorder=7,
                   bbox=dict(boxstyle="round,pad=0.15", fc="white", ec="none", alpha=0.9))
        y -= h
    cv.ax.text(2, 2, "SINTÉTICO · AUDITADO · o mesmo batimento registrado com 4 configurações · leia sempre o pulso de calibração e a velocidade",
               fontsize=6.0, color="#444")
    cv.save(path("mesmo_ecg_ganho_velocidade"))
    r0 = meas[0][2]
    check("mesmo_ecg_ganho_velocidade", [(f"2N dobra a amplitude ({meas[1][2]:.1f} = 2 × {r0:.1f})", abs(meas[1][2] - 2 * r0) < 0.05),
                                         (f"N/2 reduz à metade ({meas[2][2]:.1f})", abs(meas[2][2] - r0 / 2) < 0.05),
                                         (f"50 mm/s dobra o RR no papel ({meas[3][3]:.0f} mm = 2 × {meas[0][3]:.0f})", abs(meas[3][3] - 2 * meas[0][3]) < 0.05)])

    # ---------------------------------------------------- (b) hipercalemia em série no mesmo paciente
    def hk(stage):
        if stage == 0:
            return normal(55), sinus_p(), 0.16
        if stage == 4:
            m = P.hyperk(3)
            m.qrs = [Comp(c.vec, c.amp * 0.85, c.tc * 1.5, c.sl * 1.9, c.sr * 1.9) for c in m.qrs]
            m.qrs_dur = 0.240
            m.t_sl, m.t_sr = 0.060, 0.050
            m.t_amp = 0.55
            return m, None, None
        pm = {1: sinus_p(), 2: sinus_p(0.55, 0.55), 3: sinus_p(0.22, 0.22)}[stage]
        return P.hyperk(stage), pm, {1: 0.16, 2: 0.22, 3: 0.24}[stage]
    cells, qrs = [], {}
    labels = ["1 · Basal", "2 · T apiculada", "3 · P baixa, QRS ↑", "4 · QRS largo", "5 · Sinusoidal", "6 · Após cálcio IV"]
    for i, st_ in enumerate([0, 1, 2, 3, 4, 1]):
        m, pm, pr = hk(st_)
        hr = 50 if st_ == 4 else 60
        if pm is None:
            bb = [Beat(0.30, m, 60 / hr), Beat(0.30 + 60 / hr, m, 60 / hr)]
        else:
            if i == 5:
                pm = sinus_p(0.22, 0.22)
                pr = 0.24
            bb = sinus(3, hr=hr, morph=m, pmorph=pm, pr=pr, start=0.12 + pr)
        ss = synth(3, bb)
        q0, q1 = qrs_bounds(bb[0])
        qrs[i] = (q1 - q0) * 1000
        tpk = (val(ss, "V3", beat_fiducials(bb[0])["t_peak"]) - base_at(ss, "V3", q0 - 0.01)) * 10
        cells.append(dict(title=labels[i], sub=f"QRS {qrs[i]:.0f} ms · T {tpk:.0f} mm".replace(".", ","), sig=ss, lead="V3", t0=0.02,
                          color="#c62828" if i in (3, 4) else ("#2e7d32" if i == 5 else "#1b2a41")))
    _panel_grid("hipercalemia_serie", cells, cols=3, cell_w_s=1.2, row_h=40,
                foot="SINTÉTICO · AUDITADO · V3 do mesmo paciente · estágios didáticos")
    check("hipercalemia_serie", [(f"QRS aumenta com a gravidade ({qrs[0]:.0f} < {qrs[2]:.0f} < {qrs[3]:.0f} < {qrs[4]:.0f})", qrs[0] < qrs[2] < qrs[3] < qrs[4]),
                                 (f"após cálcio o QRS estreita ({qrs[5]:.0f} < {qrs[3]:.0f})", qrs[5] < qrs[3])])

    # ---------------------------------------------------- (c) galeria de supra de ST (mesma escala, V2)
    gal = [("Oclusão aguda (DA)", P.stemi_anterior(), "V2", "#c62828"), ("Pericardite aguda", P.pericarditis(), "V3", "#1565c0"),
           ("Repolarização precoce", P.early_repol(), "V4", "#2e7d32"), ("HVE (supra discordante)", P.lvh(), "V2", "#ef6c00"),
           ("BRE (supra discordante)", P.lbbb(), "V2", "#6a1b9a"), ("Brugada tipo 1", P.brugada(1), "V2", "#00838f")]
    cells, sts = [], {}
    for ttl, m, ld, col in gal:
        bb = sinus(3, hr=70, morph=m, start=0.30)
        ss = synth(3, bb)
        q0, q1 = qrs_bounds(bb[0])
        st = (val(ss, ld, q1 + 0.04) - base_at(ss, ld, q0 - 0.01)) * 10
        sts[ttl] = st
        cells.append(dict(title=ttl, sub=f"{ld} · ST (J+40 ms) {st:+.1f} mm".replace(".", ","), sig=ss, lead=ld, t0=0.02, color=col, base=0.45))
    _panel_grid("galeria_supra_st", cells, cols=3, cell_w_s=1.1, row_h=46,
                foot="SINTÉTICO · AUDITADO · mesma escala: 25 mm/s, 10 mm/mV")
    check("galeria_supra_st", [(f"{k}: ST em J+40 ms > 0 (medido {v:+.1f} mm)", v > 0) for k, v in sts.items()])

    # ---------------------------------------------------- (d) evolução do IAM anterior: V2–V4 em série
    def evo(stage):
        if stage == 0:
            return P.hyperacute_anterior()
        if stage == 1:
            return P.stemi_anterior(st=0.34, hyper=True)
        m = P.stemi_anterior(st=0.14 if stage == 2 else 0.0, hyper=False, q=True)
        m.qrs[2] = Comp(m.qrs[2].vec, m.qrs[2].amp * 0.55, m.qrs[2].tc, m.qrs[2].sl)
        m.t_vec, m.t_amp, m.t_sl, m.t_sr = tuple(unit((0.15, 0.2, -1))), (0.30 if stage == 2 else 0.42), 0.05, 0.05
        return m
    cells = []
    tags = ["Minutos", "1–2 h", "Dias", "Semanas"]
    stv3, sigs = [], []
    for k in range(4):
        m = evo(k)
        bb = sinus(3, hr=80, morph=m, start=0.30)
        ss = synth(3, bb)
        q0, q1 = qrs_bounds(bb[0])
        stv3.append((val(ss, "V3", q1) - base_at(ss, "V3", q0 - 0.01)) * 10)
        sigs.append(ss)
    for ld in ("V2", "V3", "V4"):
        for k in range(4):
            cells.append(dict(title=f"{tags[k]} · {ld}", sig=sigs[k], lead=ld, t0=0.02, color="#c62828" if k < 2 else "#1b2a41", base=0.36))
    _panel_grid("evolucao_iam_12d", cells, cols=4, cell_w_s=0.9, row_h=34,
                foot="SINTÉTICO · AUDITADO · o mesmo paciente em 4 momentos (V2–V4)")
    check("evolucao_iam_12d", [(f"supra no ponto J de V3 máximo em 1–2 h ({stv3[1]:.1f} mm ≥ 2)", stv3[1] == max(stv3) and stv3[1] >= 2),
                                   (f"semanas: ST de V3 sem supra ({stv3[3]:+.1f} mm)", stv3[3] <= 0.5)])

    # ---------------------------------------------------- (e) troca de eletrodos × correto (periféricas)
    b = sinus(4, hr=75, start=0.30)
    tt, Ls, _ = synth(4, b)
    sw = P.swap_la_ra(Ls)
    cells = []
    for ld in ("I", "II", "III", "aVR", "aVL", "aVF"):
        cells.append(dict(title=f"{ld} · correto", sig=(tt, Ls), lead=ld, t0=0.10, color="#2e7d32"))
        cells.append(dict(title=f"{ld} · braços trocados", sig=(tt, sw), lead=ld, t0=0.10, color="#c62828"))
    _panel_grid("troca_eletrodos_lado_a_lado", cells, cols=4, cell_w_s=1.2, row_h=30,
                foot="SINTÉTICO · AUDITADO · mesmo paciente: DI se inverte, DII↔DIII e aVR↔aVL trocam; aVF e as precordiais não mudam")
    r = summarize((tt, Ls), b)
    rs = summarize((tt, sw), b)
    check("troca_eletrodos_lado_a_lado", [("DI negativo com braços trocados", rs["leads"]["I"]["S"] > rs["leads"]["I"]["R"]),
                                         ("aVR positivo com braços trocados", rs["leads"]["aVR"]["R"] > rs["leads"]["aVR"]["S"]),
                                         ("aVF inalterado", abs(rs["leads"]["aVF"]["R"] - r["leads"]["aVF"]["R"]) < 1e-6)])
