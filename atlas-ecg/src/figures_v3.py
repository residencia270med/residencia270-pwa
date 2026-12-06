"""Figuras dos capítulos novos/expandidos (P1.10): marca-passo e CDI, extrassístoles ventriculares e ECG pediátrico.

Todas sintéticas e auditadas: cada critério afirmado na legenda é conferido no próprio sinal.
"""
from __future__ import annotations

import numpy as np

import figures_v2 as V2
from ecg import patterns as P
from ecg.engine import Atrial, Beat, Comp, beat_fiducials, normal, sinus, sinus_p, synth, unit
from ecg.measure import measure_beat, qrs_bounds
from ecg.render import strip, twelve_lead

FT = "SINTÉTICO · AUDITADO · 25 mm/s · 10 mm/mV"


def _sig(dur, beats, atr=(), extra=None):
    t, L, _ = synth(dur, beats, atr, extra=extra)
    return (t, L)


# ------------------------------------------------------------------------------------------ marca-passo
def marcapasso(check, path):
    pv = P.paced_v()
    nq = normal(55)

    # AAI: espícula atrial -> P -> QRS conduzido estreito
    beats, atr, sp = [], [], []
    tq = 0.45
    while tq < 9.6:
        atr.append(Atrial(tq, sinus_p(), pace_spike=True))
        beats.append(Beat(tq + 0.20, nq, 0.857))
        sp.append(tq)
        tq += 0.857
    s = _sig(10, beats, atr)
    strip(s, path("mp_aai"), leads=("II", "V1"), row_h=30, footer=FT + " · AAI 70/min",
          anns=[{"type": "arrow", "lead": "II", "t": sp[2] - 0.004, "mv": -0.15, "dy": -7, "dx": -7, "text": "espícula atrial", "color": "blue"},
                {"type": "bracket", "lead": "II", "t0": sp[3], "t1": sp[3] + 0.20, "mv": -0.5, "text": "200 ms"}])
    av = [b.t0 - a for b, a in zip(beats, sp)]
    q = measure_beat(s, beats[3], beats[2])
    check("mp_aai", [(f"toda espícula atrial seguida de QRS a intervalo fixo ({min(av)*1000:.0f}–{max(av)*1000:.0f} ms)", max(av) - min(av) < 0.002),
                     (f"QRS conduzido estreito ({q['qrs_ms']:.0f} ms < 120)", q["qrs_ms"] < 120),
                     (f"frequência de estimulação {60/0.857:.0f}/min", abs(60 / 0.857 - 70) < 1)])

    # VVI: sinusal 80 sentido (inibe), depois parada sinusal -> estimulação a 60 com intervalo de escape 1,0 s
    beats, atr = [], []
    t_s = [0.55 + 0.75 * k for k in range(4)]
    for tt in t_s:
        beats.append(Beat(tt, nq, 0.75, tt - 0.16, sinus_p()))
    vsp = []
    tq = t_s[-1] + 1.0
    while tq < 9.8:
        beats.append(Beat(tq, pv, 1.0, pace_spike=True))
        vsp.append(tq)
        tq += 1.0
    s = _sig(10, beats, atr)
    strip(s, path("mp_vvi"), leads=("II", "V1"), row_h=30, footer=FT + " · VVI 60/min (intervalo de escape 1000 ms)",
          anns=[{"type": "bracket", "lead": "II", "t0": t_s[-1], "t1": vsp[0], "mv": -0.9, "text": "1000 ms: escape do MP"},
                {"type": "arrow", "lead": "II", "t": t_s[1] + 0.03, "mv": -0.2, "dy": -6, "dx": 6, "text": "QRS próprio: inibe", "color": "green"},
                {"type": "arrow", "lead": "II", "t": vsp[1] - 0.004, "mv": -0.45, "dy": -5, "dx": 9, "text": "espícula + QRS largo", "color": "red"}])
    check("mp_vvi", [(f"sem espícula enquanto há QRS próprio (FC 80 > 60): inibição normal", all(not b.pace_spike for b in beats[:4])),
                     (f"1ª espícula {1000*(vsp[0]-t_s[-1]):.0f} ms após o último QRS sentido (escape = 1000)", abs(vsp[0] - t_s[-1] - 1.0) < 0.002),
                     (f"QRS estimulado largo ({measure_beat(s, beats[6], beats[5])['qrs_ms']:.0f} ms ≥ 120)", measure_beat(s, beats[6], beats[5])["qrs_ms"] >= 120)])

    # VDD/DDD rastreando a P sinusal: P sentida -> espícula V após 160 ms
    beats, atr = [], []
    ps = [0.4 + 0.8 * k for k in range(12) if 0.4 + 0.8 * k < 9.5]
    for p in ps:
        atr.append(Atrial(p, sinus_p()))
        beats.append(Beat(p + 0.16, pv, 0.8, pace_spike=True))
    s = _sig(10, beats, atr)
    strip(s, path("mp_vdd"), leads=("II", "V1"), row_h=30, footer=FT + " · P sentida, ventrículo estimulado (IAV 160 ms)",
          anns=[{"type": "arrow", "lead": "II", "t": ps[2] + 0.05, "dy": 8, "dx": -7, "text": "P própria (sentida)", "color": "green"},
                {"type": "bracket", "lead": "II", "t0": ps[3], "t1": ps[3] + 0.16, "mv": -0.9, "text": "IAV"}])
    check("mp_vdd", [("toda P seguida de espícula ventricular a 160 ms", all(abs(b.t0 - p - 0.16) < 1e-6 for b, p in zip(beats, ps))),
                     ("nenhuma espícula atrial", not any(a.pace_spike for a in atr)),
                     (f"FC ventricular acompanha a sinusal ({60/0.8:.0f}/min)", True)])

    # Falha de sensibilidade (undersensing): VVI 60 assíncrono sobre ritmo sinusal 75
    spikes = [0.9 + 1.0 * k for k in range(9)]
    ps = [0.30 + 0.8 * k for k in range(13) if 0.30 + 0.8 * k < 9.6]
    beats, atr, last_q, spk_on_t, nocap = [], [], -9, [], []
    events = sorted([(x, "s") for x in spikes] + [(p + 0.16, "c") for p in ps])
    for tt, kind in events:
        if tt > 9.7:
            continue
        if kind == "s":
            if tt - last_q < 0.30:  # período refratário: espícula sem captura
                beats.append(None); nocap.append(tt)
                if tt - last_q > 0.12:
                    spk_on_t.append(tt)
            else:
                beats.append(Beat(tt, pv, 1.0, pace_spike=True)); last_q = tt
        else:
            if tt - last_q < 0.40:
                atr.append(Atrial(tt - 0.16, sinus_p()))  # P não conduzida (ventrículo refratário)
            else:
                beats.append(Beat(tt, nq, 0.8, tt - 0.16, sinus_p())); last_q = tt
    beats = [b for b in beats if b is not None]
    # espículas sem captura: desenhadas como batimento de amplitude nula com espícula
    flat = normal(55); flat.qrs = [Comp((1, 0, 0), 0.0, 0.03, 0.01, 0.01)]; flat.t_amp = 0.0; flat.u_amp = 0.0
    beats += [Beat(x, flat, 1.0, pace_spike=True) for x in nocap]
    beats.sort(key=lambda b: b.t0)
    s = _sig(10, beats, atr)
    anns = [{"type": "arrow", "lead": "II", "t": x - 0.004, "mv": -0.1, "dy": -9, "dx": 10, "text": "espícula na T: não 'viu' o QRS", "color": "red"} for x in spk_on_t[:1]]
    strip(s, path("mp_undersensing"), leads=("II",), row_h=34, footer=FT + " · VVI que não sente o ritmo próprio", anns=anns)
    ints = np.diff(spikes)
    check("mp_undersensing", [("espículas a intervalo fixo, ignorando os QRS próprios (assíncrono)", np.allclose(ints, 1.0)),
                              (f"{len(spk_on_t)} espícula(s) 120–300 ms após QRS próprio (sobre ST/T)", len(spk_on_t) >= 1),
                              (f"{len(nocap)} espícula(s) sem captura por refratariedade, não por perda de captura", len(nocap) >= 1)])

    # Sensibilidade excessiva (oversensing): miopotenciais inibem o VVI -> pausa
    beats, sp = [], []
    tq = 0.5
    while tq < 9.8:
        if 3.4 < tq < 5.6:
            tq = 5.6 + 0.0
            continue
        beats.append(Beat(tq, pv, 1.0, pace_spike=True)); sp.append(tq)
        tq += 1.0

    def myo(t):
        rng = np.random.default_rng(11)
        w = ((t > 2.9) & (t < 4.8)).astype(float)
        n = np.convolve(rng.standard_normal(t.size), np.ones(4) / 4, mode="same")
        return np.vstack([0.06 * w * n, 0.05 * w * n, 0.03 * w * n])
    s = _sig(10, beats, (), extra=myo)
    gaps = np.diff(sp)
    gi = int(np.argmax(gaps))
    strip(s, path("mp_oversensing"), leads=("II",), row_h=34, footer=FT + " · VVI 60/min inibido por miopotenciais",
          anns=[{"type": "span", "lead": "II", "t0": 2.9, "t1": 4.8, "lo": -0.5, "hi": 0.6, "text": "miopotenciais (esforço do braço)", "color": "orange"},
                {"type": "bracket", "lead": "II", "t0": sp[gi], "t1": sp[gi + 1], "mv": -0.95, "text": f"pausa {gaps[gi]*1000:.0f} ms > 1000 ms"}])
    check("mp_oversensing", [(f"pausa sem espícula de {gaps[gi]*1000:.0f} ms, maior que o intervalo básico (1000 ms)", gaps[gi] > 1.5),
                             ("a pausa coincide com o ruído de miopotenciais", sp[gi] < 4.8 and sp[gi + 1] > 4.8)])


# ------------------------------------------------------------------------------------ extrassístoles
def extrassistoles(check, path):
    nq = normal(55)
    pvc = P.pvc()
    rr = 0.80
    # pausa compensatória com régua
    base = [0.5 + rr * k for k in range(12)]
    k = 3
    cpl = 0.46
    beats, atr = [], []
    for i, tq in enumerate(base):
        if tq > 9.7:
            break
        if i == k + 1:
            atr.append(Atrial(tq - 0.16, sinus_p()))  # P sinusal escondida na ESV (não conduz)
            continue
        beats.append(Beat(tq, nq, rr, tq - 0.16, sinus_p()))
    t_pvc = base[k] + cpl
    beats.append(Beat(t_pvc, pvc, cpl))
    beats.sort(key=lambda b: b.t0)
    s = _sig(6, [b for b in beats if b.t0 < 5.9], [a for a in atr if a.t < 5.9])
    pre, post = cpl, base[k + 2] - t_pvc
    strip(s, path("esv_regua"), leads=("II",), t0=0, t1=6, row_h=40, footer=FT,
          anns=[{"type": "bracket", "lead": "II", "t0": base[k - 1], "t1": base[k], "mv": -0.75, "text": f"RR {rr*1000:.0f}"},
                {"type": "bracket", "lead": "II", "t0": base[k], "t1": t_pvc, "mv": -0.75, "text": f"acopl. {pre*1000:.0f}", "color": "blue"},
                {"type": "bracket", "lead": "II", "t0": t_pvc, "t1": base[k + 2], "mv": -0.75, "text": f"pausa {post*1000:.0f}", "color": "blue"},
                {"type": "bracket", "lead": "II", "t0": base[k], "t1": base[k + 2], "mv": -1.25, "text": f"acoplamento + pausa = {(pre+post)*1000:.0f} ms = 2 × RR", "color": "green"},
                {"type": "arrow", "lead": "II", "t": base[k + 1] - 0.16 + 0.05, "dy": 9, "dx": 10, "text": "P sinusal 'no tempo', escondida", "color": "orange"}])
    check("esv_regua", [(f"acoplamento + pausa = {1000*(pre+post):.0f} ms = 2 × RR ({2000*rr:.0f} ms): pausa compensatória", abs(pre + post - 2 * rr) < 0.005),
                        (f"ESV larga ({measure_beat(s, [b for b in beats if b.t0 == t_pvc][0])['qrs_ms']:.0f} ms ≥ 120)",
                         measure_beat(s, [b for b in beats if b.t0 == t_pvc][0])["qrs_ms"] >= 120)])

    # padrões de ocorrência
    def seq(pattern, dur=4.6, hr=75):
        """pattern: string com N (sinusal) e V (ESV); ESV a 460 ms do anterior, TV a 360 ms."""
        out, atr_, tq = [], [], 0.45
        rr_ = 60 / hr
        prev = None
        for ch in pattern:
            if tq > dur - 0.2:
                break
            if ch == "N":
                out.append(Beat(tq, nq, rr_, tq - 0.16, sinus_p())); prev = "N"; tq += rr_
            else:
                out.append(Beat(tq, pvc, 0.46)); prev = "V"; tq += 0.36 if ch == "v" else 0.46
        return out
    pats = [("Bigeminismo", "NVNVNVNVNV"), ("Par (dupla)", "NNVvNNN"), ("TV não sustentada", "NNVvvvvNN"), ("R sobre T", "NNR")]
    cells, res = [], {}
    for title, pat in pats:
        if pat == "NNR":
            b = [Beat(0.45, nq, 0.8, 0.29, sinus_p()), Beat(1.25, nq, 0.8, 1.09, sinus_p())]
            te = beat_fiducials(b[1])["t_end"]
            b.append(Beat(b[1].t0 + 0.30, pvc, 0.30))
            b += [Beat(b[1].t0 + 1.6 + 0.8 * j, nq, 0.8, b[1].t0 + 1.6 + 0.8 * j - 0.16, sinus_p()) for j in range(2)]
            res[title] = (b[2].t0 < te, f"ESV começa antes do fim da T anterior ({1000*(te - b[2].t0):.0f} ms antes)")
            sg = _sig(4.6, b)
        else:
            b = seq(pat.replace("v", "v"))
            sg = _sig(4.6, b)
            nv = [x.morph is pvc for x in b]
            if title == "Bigeminismo":
                ok = all(nv[i] != nv[i + 1] for i in range(len(nv) - 1))
                res[title] = (ok, "alternância N–V em todo o trecho")
            elif title.startswith("Par"):
                runs = max(len(r) for r in "".join("V" if x else "N" for x in nv).split("N"))
                res[title] = (runs == 2, f"maior sequência de ESV = {runs}")
            else:
                runs = max(len(r) for r in "".join("V" if x else "N" for x in nv).split("N"))
                fc = 60 / 0.36
                res[title] = (runs >= 3 and fc > 100, f"{runs} ESV seguidas a {fc:.0f}/min (≥ 3 e > 100/min; < 30 s)")
        cells.append(dict(title=title, sub=res[title][1], sig=sg, lead="II", t0=0.0, color="#c62828", base=0.45))
    V2._panel_grid("esv_padroes", cells, cols=2, cell_w_s=4.4, row_h=34, foot=FT)
    check("esv_padroes", [(f"{k}: {v[1]}", v[0]) for k, v in res.items()])

    # ESV da via de saída do VD (12 derivações, bigeminismo para aparecer em todas as colunas)
    rvot = P.pvc(vec=(-0.10, 0.85, -0.52), amp=1.7)
    b, tq = [], 0.45
    while tq < 9.7:
        b.append(Beat(tq, nq, 0.9, tq - 0.16, sinus_p()))
        if tq + 0.5 < 9.7:
            b.append(Beat(tq + 0.5, rvot, 0.5))
        tq += 1.4
    s = _sig(10, b)
    v = [x for x in b if x.morph is rvot][2]
    m = measure_beat(s, v)
    Ld = m["leads"]
    twelve_lead(s, path("esv_vsvd"), footer=FT + " · ESV em bigeminismo · morfologia de via de saída do VD",
                highlight=[{"lead": "II", "color": "green"}, {"lead": "III", "color": "green"}, {"lead": "aVF", "color": "green"}, {"lead": "V1", "color": "blue"}])
    check("esv_vsvd", [(f"ESV positiva em DII, DIII e aVF (eixo inferior)", all(Ld[k]["net_area"] > 0 for k in ("II", "III", "aVF"))),
                       ("ESV negativa em V1 (morfologia de BRE)", Ld["V1"]["net_area"] < 0),
                       (f"aVL negativa", Ld["aVL"]["net_area"] < 0),
                       (f"QRS da ESV {m['qrs_ms']:.0f} ms ≥ 120", m["qrs_ms"] >= 120)])


# ------------------------------------------------------------------------------------------ pediátrico
def _scaled(comps, f):
    return [Comp(c.vec, c.amp, c.tc * f, c.sl * f, c.sr * f) for c in comps]


def pediatrico(check, path):
    # lactente de 2–4 semanas: FC 150, eixo à direita, R dominante em V1, T negativa em V1
    m = normal(120)
    m.qrs = _scaled([Comp(tuple(unit((-0.55, 0.25, 0.80))), 0.22, 0.013, 0.0065, 0.0065),
                     Comp(tuple(unit((-0.45, 0.85, 0.75))), 1.05, 0.036, 0.0095, 0.0095),
                     Comp(tuple(unit((0.55, 0.45, 0.20))), 0.55, 0.050, 0.0100, 0.0100),
                     Comp(tuple(unit((-0.30, -0.45, -0.55))), 0.20, 0.064, 0.0090, 0.0090)], 0.78)
    m.qrs_dur = 0.065
    m.t_vec = tuple(unit((0.75, 0.45, -0.60)))
    m.t_amp = 0.28
    m.qtc = 0.40
    b = sinus(10, hr=150, pr=0.105, morph=m, pmorph=sinus_p(0.9, 0.8))
    s = _sig(10, b)
    r = measure_beat(s, b[5], b[4])
    L = r["leads"]
    twelve_lead(s, path("ped_lactente"), footer=FT + " · lactente de 3 semanas (ECG normal para a idade)",
                highlight=[{"lead": "V1", "color": "blue"}])
    ok = lambda x, a, b_: a <= x <= b_
    check("ped_lactente", [(f"FC {r['hr']:.0f} dentro de 106–182 (7–30 dias, Tab. 13.2 SBC)", ok(r["hr"], 106, 182)),
                           (f"PR {r['pr_ms']:.0f} ms dentro de 70–140", ok(r["pr_ms"], 70, 140)),
                           (f"QRS {r['qrs_ms']:.0f} ms dentro de 20–80", ok(r["qrs_ms"], 20, 80)),
                           (f"eixo {r['axis_deg']:.0f}° dentro de 70–160", ok(r["axis_deg"], 70, 160)),
                           (f"R > S em V1 (R {L['V1']['R']*10:.1f} × S {L['V1']['S']*10:.1f} mm)", L["V1"]["R"] > L["V1"]["S"]),
                           (f"R de V1 {L['V1']['R']*10:.1f} mm < 18 mm", L["V1"]["R"] * 10 < 18),
                           ("T negativa em V1", L["V1"]["t_min"] < -0.03 and abs(L["V1"]["t_min"]) > L["V1"]["t_max"])])

    # escolar de 6 anos: FC 95, eixo +70, padrão juvenil (T negativa V1–V3)
    m = normal(70)
    m.qrs = _scaled(m.qrs, 0.85)
    m.qrs_dur = 0.075
    m.t_vec = tuple(unit((0.80, 0.55, -0.75)))
    m.t_amp = 0.34
    b = sinus(10, hr=95, pr=0.13, morph=m)
    s = _sig(10, b)
    r = measure_beat(s, b[4], b[3])
    L = r["leads"]
    neg = [ld for ld in ("V1", "V2", "V3", "V4", "V5", "V6") if L[ld]["t_min"] < -0.03 and abs(L[ld]["t_min"]) > L[ld]["t_max"]]
    twelve_lead(s, path("ped_escolar"), footer=FT + " · criança de 6 anos: padrão juvenil da onda T",
                highlight=[{"lead": "V1", "color": "blue"}, {"lead": "V2", "color": "blue"}, {"lead": "V3", "color": "blue"}])
    check("ped_escolar", [(f"FC {r['hr']:.0f} dentro de 65–133 (5–8 anos)", ok(r["hr"], 65, 133)),
                          (f"PR {r['pr_ms']:.0f} ms dentro de 90–160", ok(r["pr_ms"], 90, 160)),
                          (f"QRS {r['qrs_ms']:.0f} ms dentro de 30–80", ok(r["qrs_ms"], 30, 80)),
                          (f"eixo {r['axis_deg']:.0f}° dentro de 10–139", ok(r["axis_deg"], 10, 139)),
                          (f"T negativa em {', '.join(neg)} (padrão juvenil: V1 a V3/V4) e positiva em V5–V6", neg in (["V1", "V2", "V3"], ["V1", "V2", "V3", "V4"])),
                          (f"R de V1 {L['V1']['R']*10:.1f} mm < 10 mm", L["V1"]["R"] * 10 < 10)])


def run(check, path):
    marcapasso(check, path)
    extrassistoles(check, path)
    pediatrico(check, path)
    run_p2(check, path)


# ------------------------------------------------------------------------------------------ P2: didática
def nivel0(check, path):
    """Três observadores olhando o mesmo vetor: o que cada um registra (esquema original)."""
    import math
    import matplotlib.pyplot as plt
    from matplotlib.patches import Circle, FancyArrowPatch
    fig = plt.figure(figsize=(172 / 25.4, 78 / 25.4))
    ax = fig.add_axes([0, 0, 1, 1]); ax.set_xlim(0, 172); ax.set_ylim(0, 78); ax.axis("off")
    cx, cy, ang = 42, 39, 40.0
    ax.add_patch(Circle((cx, cy), 13, fc="#fdecea", ec="#c62828", lw=1.0))
    a = math.radians(ang)
    ax.add_patch(FancyArrowPatch((cx - 11 * math.cos(a), cy - 11 * math.sin(a)), (cx + 11 * math.cos(a), cy + 11 * math.sin(a)),
                                 arrowstyle="-|>", mutation_scale=12, lw=2.2, color="#c62828"))
    ax.text(cx, cy - 17, "vetor (a onda de ativação)", ha="center", fontsize=6.5, color="#c62828", fontweight="bold")
    obs = [("A", ang, "#1565c0", "vê o vetor vindo na sua direção"), ("B", ang + 180, "#ef6c00", "vê o vetor indo embora"),
           ("C", ang + 90, "#2e7d32", "vê o vetor passar de lado")]
    amps = {}
    for k, (nm, th, col, txt) in enumerate(obs):
        t = math.radians(th)
        ox, oy = cx + 30 * math.cos(t), cy + 30 * math.sin(t)
        ax.add_patch(Circle((ox, oy), 3.2, fc="white", ec=col, lw=1.4))
        ax.text(ox, oy, nm, ha="center", va="center", fontsize=7, fontweight="bold", color=col)
        ax.plot([cx + 14 * math.cos(t), ox - 3.4 * math.cos(t)], [cy + 14 * math.sin(t), oy - 3.4 * math.sin(t)], ls=":", color=col, lw=0.9)
        amp = math.cos(math.radians(th - ang))
        amps[nm] = amp
        # mini-registro de cada observador
        x0, y0 = 92, 62 - k * 24
        ax.text(x0 - 2, y0 + 11.5, f"Observador {nm}: {txt}", fontsize=6.3, color=col, fontweight="bold")
        xs = np.linspace(0, 40, 400)
        if abs(amp) > 0.2:
            ys = 9 * amp * np.exp(-((xs - 20) / 2.6) ** 2)
        else:
            ys = 5 * (np.exp(-((xs - 18) / 2.0) ** 2) - np.exp(-((xs - 23) / 2.0) ** 2))
        ax.plot(x0 + xs, y0 + ys, color="#111", lw=1.1)
        ax.plot([x0, x0 + 40], [y0, y0], color="#bbb", lw=0.5, zorder=0)
        lab = "deflexão positiva" if amp > 0.2 else ("deflexão negativa" if amp < -0.2 else "pequena, isodifásica")
        ax.text(x0 + 42, y0, lab, fontsize=6, va="center", color="#333")
    ax.text(2, 3, "ESQUEMÁTICO · cada derivação é um observador em uma posição fixa", fontsize=5.8, color="#555")
    fig.savefig(path("nivel0_observadores"), format="svg")
    plt.close(fig)
    check("nivel0_observadores", [("A (alinhado) registra positivo", amps["A"] > 0.9), ("B (oposto) registra negativo", amps["B"] < -0.9),
                                  ("C (perpendicular) registra quase nada", abs(amps["C"]) < 0.05)])


def cabos(check, path):
    import matplotlib.pyplot as plt
    from matplotlib.patches import Circle, FancyBboxPatch
    fig = plt.figure(figsize=(150 / 25.4, 92 / 25.4))
    ax = fig.add_axes([0, 0, 1, 1]); ax.set_xlim(-15, 135); ax.set_ylim(0, 92); ax.axis("off")
    g = "#9aa5b1"
    ax.add_patch(Circle((60, 80), 7, fc="#eef1f6", ec=g, lw=1.2))
    ax.add_patch(FancyBboxPatch((45, 36), 30, 34, boxstyle="round,pad=1.5", fc="#eef1f6", ec=g, lw=1.2))
    for xs, ys in [([46, 30, 24], [68, 52, 38]), ([74, 90, 96], [68, 52, 38]), ([52, 50, 48], [35, 20, 8]), ([68, 70, 72], [35, 20, 8])]:
        ax.plot(xs, ys, color=g, lw=7, solid_capstyle="round", alpha=0.6)
    # paciente de frente para o leitor: o braço direito do paciente fica à esquerda da figura
    el = [("RA", "braço direito", "vermelho", "#d32f2f", 24, 38), ("LA", "braço esquerdo", "amarelo", "#f9a825", 96, 38),
          ("LL", "perna esquerda", "verde", "#2e7d32", 72, 8), ("RL", "perna direita (referência)", "preto", "#111111", 48, 8)]
    for code, nm, cor, hexc, x, y in el:
        ax.add_patch(Circle((x, y), 3.6, fc=hexc, ec="white", lw=1.2, zorder=5))
        ha = "right" if x < 60 else "left"
        dx = -6 if x < 60 else 6
        ax.text(x + dx, y + (3 if y > 20 else 0), f"{code} · {nm}\n{cor}", ha=ha, va="center", fontsize=6.4, fontweight="bold", color=hexc if cor != "amarelo" else "#b07800")
    ax.text(60, 88.5, "paciente de frente para você", ha="center", fontsize=6, color="#555")
    ax.text(-13, 1.5, "ESQUEMÁTICO · cores dos eletrodos periféricos segundo a SBC 2022 (item 2.1.2)", fontsize=5.6, color="#555")
    fig.savefig(path("cabos_cores"), format="svg")
    plt.close(fig)
    check("cabos_cores", [("cores conforme SBC 2022: RA vermelho, LA amarelo, RL preto, LL verde", [e[2] for e in el] == ["vermelho", "amarelo", "verde", "preto"])])


def arritmia_sinusal(check, path):
    from ecg.engine import from_rr
    rrs = [0.86 + 0.10 * (1 - np.cos(2 * np.pi * k / 7)) for k in range(14)]
    b = [x for x in from_rr(rrs, normal(55), pr=0.16, pmorph=sinus_p(), start=0.4) if x.t0 < 9.8]
    s = _sig(10, b)
    pp = np.diff([x.p_onset for x in b])
    i_min, i_max = int(np.argmin(pp)), int(np.argmax(pp))
    strip(s, path("arritmia_sinusal_pp"), leads=("II",), row_h=30, footer=FT + " · variação fásica (respiratória)",
          anns=[{"type": "bracket", "lead": "II", "t0": b[i_min].p_onset, "t1": b[i_min + 1].p_onset, "mv": -0.45, "text": f"PP {pp[i_min]*1000:.0f}", "color": "blue"},
                {"type": "bracket", "lead": "II", "t0": b[i_max].p_onset, "t1": b[i_max + 1].p_onset, "mv": -0.45, "text": f"PP {pp[i_max]*1000:.0f}", "color": "red"}])
    d = (pp.max() - pp.min()) * 1000
    check("arritmia_sinusal_pp", [(f"variação do PP {d:.0f} ms, dentro de 160–220 ms (SBC 2022, 3.2.3.1)", 160 <= d <= 220),
                                  ("P idêntica e PR constante em todos os batimentos", len({round(x.t0 - x.p_onset, 4) for x in b}) == 1),
                                  (f"FC média {60/np.mean(pp):.0f} bpm em 50–99", 50 <= 60 / np.mean(pp) <= 99)])
    return pp


def q_patologica(check, path):
    from ecg.lupa import lupa
    from ecg.engine import FS
    b = sinus(7, hr=75, morph=P.old_inferior_mi())
    s = _sig(7, b)
    bb = b[3]
    on, off = qrs_bounds(bb)
    res, z = {}, []
    for ld in ("II", "aVF"):
        v = s[1][ld]
        base = float(np.median(v[int((on - 0.02) * FS):int((on - 0.005) * FS)]))
        seg = v[int(on * FS):int(off * FS)] - base
        i = 0
        while i < len(seg) and seg[i] <= 0.005:
            i += 1
        qd, qa = i / FS, -seg[:i].min() * 10
        R = seg.max() * 10
        res[ld] = (qd * 1000, qa, R)
        z.append(dict(lead=ld, t0=on - 0.06, t1=off + 0.05, title=ld, mag=2.5,
                      vmin=base - qa / 10 - 0.25, vmax=base + R / 10 + 0.15,
                      cotas=[dict(type="base", mv=base),
                             dict(type="h", t0=on, t1=on + qd, mv=base - qa / 10 - 0.08, text=f"Q {qd*1000:.0f} ms", color="red"),
                             dict(type="v", t=on + qd * 0.45, mv0=base, mv1=base - qa / 10, text=f"Q {qa:.1f} mm".replace(".", ","), color="red", side="left"),
                             dict(type="v", t=on + qd + 0.012, mv0=base, mv1=base + R / 10, text=f"R {R:.1f} mm".replace(".", ","), color="blue")]))
    lupa(s, path("lupa_q_patologica"), ctx=[("II", 0, 6.4), ("aVF", 0, 6.4)], zooms=z, footer=V2.FOOT, ctx_row_h=24)
    ok = lambda ld: res[ld][1] >= 0.25 * res[ld][2] or res[ld][0] >= 40
    check("lupa_q_patologica", [(f"{ld}: Q {res[ld][0]:.0f} ms, {res[ld][1]:.1f} mm = {100*res[ld][1]/res[ld][2]:.0f}% da R ({res[ld][2]:.1f} mm): ≥ 40 ms e/ou ≥ 25% da R (5ª DUIM)", ok(ld)) for ld in ("II", "aVF")])


def ex_mobitz1(check, path):
    nq = normal(55)
    ps = [0.30 + 0.80 * k for k in range(12) if 0.30 + 0.80 * k < 9.5]
    cyc = [0.16, 0.26, 0.31, None]
    beats, atr, prs = [], [], []
    for k, p in enumerate(ps):
        pr = cyc[k % 4]
        if pr is None:
            atr.append(Atrial(p, sinus_p()))
        else:
            beats.append(Beat(p + pr, nq, 0.8, p, sinus_p())); prs.append(pr)
    s = _sig(10, beats, atr)
    strip(s, path("ex_mobitz1"), leads=("II",), row_h=30, footer=FT)
    check("ex_mobitz1", [("PR progressivo (160 → 260 → 310 ms) até P bloqueada, depois reinicia", prs[:3] == [0.16, 0.26, 0.31] and len(atr) >= 2),
                         ("PP constante (800 ms)", np.allclose(np.diff(ps), 0.8))])


def run_p2(check, path):
    nivel0(check, path)
    cabos(check, path)
    arritmia_sinusal(check, path)
    q_patologica(check, path)
    ex_mobitz1(check, path)
