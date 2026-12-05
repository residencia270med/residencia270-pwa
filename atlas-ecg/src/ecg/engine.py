"""
Motor de síntese eletrocardiográfica vetorial do Atlas Clínico de Eletrocardiografia.

Princípio: a atividade elétrica cardíaca é modelada como um dipolo cardíaco 3D
variável no tempo (abordagem vetorcardiográfica). Cada derivação é a projeção
desse vetor sobre o eixo da derivação. As derivações periféricas respeitam
exatamente as leis de Einthoven e Goldberger (III = II - I; aVR = -(I+II)/2; ...),
de modo que o eixo elétrico, as alterações recíprocas e a concordância entre
derivações emergem da física do modelo, e não de desenhos isolados.

Sistema de coordenadas (paciente): x = esquerda, y = inferior, z = anterior.
Unidades: tempo em segundos, amplitude em mV.

Todas as figuras geradas por este motor são ESQUEMÁTICAS / SINTÉTICAS e assim
identificadas no atlas. Os parâmetros foram ajustados para reproduzir os
critérios eletrocardiográficos descritos no texto, e cada figura é verificada
automaticamente (ver measure.py).
"""
from __future__ import annotations

import copy
import math
from dataclasses import dataclass, field

import numpy as np

FS = 1000  # Hz
LEADS = ["I", "II", "III", "aVR", "aVL", "aVF", "V1", "V2", "V3", "V4", "V5", "V6"]
EXTRA_LEADS = ["V3R", "V4R", "V7", "V8", "V9"]


def unit(v):
    v = np.asarray(v, dtype=float)
    n = np.linalg.norm(v)
    return v / n if n > 0 else v


def frontal(angle_deg, z=0.0):
    a = math.radians(angle_deg)
    return np.array([math.cos(a), math.sin(a), z])


def horiz(angle_deg, y=0.0):
    """Ângulo no plano horizontal medido da esquerda (+x, 0°) para anterior (+z, 90°)."""
    a = math.radians(angle_deg)
    return np.array([math.cos(a), y, math.sin(a)])


# Vetores das derivações precordiais (direção, ganho por proximidade ao coração)
PRECORDIAL = {
    "V1": (horiz(118, 0.00), 1.25),
    "V2": (horiz(97, 0.05), 1.75),
    "V3": (horiz(77, 0.12), 1.85),
    "V4": (horiz(57, 0.22), 1.85),
    "V5": (horiz(32, 0.25), 1.65),
    "V6": (horiz(8, 0.25), 1.30),
    # derivações adicionais
    "V3R": (horiz(140, 0.05), 1.00),
    "V4R": (horiz(158, 0.10), 0.90),
    "V7": (horiz(-18, 0.20), 1.05),
    "V8": (horiz(-38, 0.15), 0.95),
    "V9": (horiz(-58, 0.10), 0.85),
}


def project(d):
    """d: array (3, N) -> dict de derivações (N,)."""
    I = d[0]
    II = 0.5 * d[0] + (math.sqrt(3) / 2) * d[1]
    out = {
        "I": I,
        "II": II,
        "III": II - I,
        "aVR": -(I + II) / 2,
        "aVL": I - II / 2,
        "aVF": II - I / 2,
    }
    for name, (vec, g) in PRECORDIAL.items():
        out[name] = g * (unit(vec) @ d)
    return out


@dataclass
class Comp:
    """Componente gaussiano assimétrico de um vetor 3D."""
    vec: tuple
    amp: float
    tc: float
    sl: float
    sr: float = None

    def eval(self, t):
        sr = self.sr if self.sr is not None else self.sl
        s = np.where(t < self.tc, self.sl, sr)
        return self.amp * np.exp(-0.5 * ((t - self.tc) / s) ** 2)


@dataclass
class Patch:
    """Componente escalar aplicado a derivações específicas (efeitos locais)."""
    leads: tuple
    amp: float
    tc: float
    sl: float
    sr: float = None
    ref: str = "qrs"  # 'qrs' (tempo a partir do início do QRS) | 'j' (a partir do ponto J) | 't' (pico da T)

    def eval(self, t):
        sr = self.sr if self.sr is not None else self.sl
        s = np.where(t < self.tc, self.sl, sr)
        return self.amp * np.exp(-0.5 * ((t - self.tc) / s) ** 2)


@dataclass
class Morph:
    """Morfologia de um batimento ventricular (QRS-ST-T-U)."""
    qrs: list
    qrs_dur: float = 0.090
    t_vec: tuple = tuple(unit((0.72, 0.62, 0.30)))
    t_amp: float = 0.33
    t_sl: float = 0.060
    t_sr: float = 0.036
    qtc: float = 0.400  # QTc alvo (Bazett) em s
    qt_fixed: float = None
    st_vec: tuple = (0, 0, 0)
    st_amp: float = 0.0
    st_shape: str = "plateau"  # plateau | upslope | downslope
    u_amp: float = 0.03
    u_vec: tuple = None
    jwave: Comp = None  # onda J (Osborn)
    patches: list = field(default_factory=list)
    label: str = ""

    def copy(self):
        return copy.deepcopy(self)


@dataclass
class AtrialMorph:
    comps: list
    dur: float = 0.100
    ta_vec: tuple = (0, 0, 0)  # repolarização atrial / infra de PR (pericardite)
    ta_amp: float = 0.0

    def copy(self):
        return copy.deepcopy(self)


# ---------------------------------------------------------------------------
# Morfologias de base
# ---------------------------------------------------------------------------

def sinus_p(scale_ra=1.0, scale_la=1.0, la_delay=0.0, dur_extra=0.0):
    return AtrialMorph(
        comps=[
            Comp(tuple(unit((0.25, 0.85, 0.55))), 0.125 * scale_ra, 0.040, 0.016, 0.016),
            Comp(tuple(unit((0.80, 0.45, -0.55))), 0.105 * scale_la, 0.066 + la_delay, 0.017 + dur_extra / 3, 0.017 + dur_extra / 3),
        ],
        dur=0.100 + la_delay + dur_extra,
    )


def retro_p():
    """Onda P retrógrada (ativação atrial de baixo para cima)."""
    return AtrialMorph(comps=[Comp(tuple(unit((0.1, -1.0, 0.25))), 0.12, 0.035, 0.018, 0.018)], dur=0.08)


def ectopic_p(vec, amp=0.11):
    return AtrialMorph(comps=[Comp(tuple(unit(vec)), amp, 0.045, 0.019, 0.019)], dur=0.09)


def normal_qrs(axis=55.0, main_amp=1.25, post=0.0, septal=1.0, terminal=1.0):
    """QRS normal: septal (esquerda->direita, anterior), forças principais com rotação
    anti-horária no plano horizontal (esquerda-inferior -> esquerda-posterior) e forças terminais
    póstero-superiores."""
    fa = math.radians(axis)
    return [
        Comp(tuple(unit((-0.55, 0.25, 0.80))), 0.24 * septal, 0.013, 0.0065, 0.0065),
        Comp(tuple(unit((math.cos(fa), math.sin(fa), 0.05 + post))), 0.95 * main_amp, 0.036, 0.0095, 0.0095),
        Comp(tuple(unit((math.cos(fa) * 1.2, math.sin(fa) * 0.6, -0.85 + post))), 0.75 * main_amp, 0.050, 0.0100, 0.0100),
        Comp(tuple(unit((-0.30, -0.45, -0.55))), 0.28 * terminal, 0.068, 0.0105, 0.0105),
    ]


def normal(axis=55.0, **kw):
    m = Morph(qrs=normal_qrs(axis=axis, **{k: v for k, v in kw.items() if k in ("main_amp", "post", "septal", "terminal")}))
    for k, v in kw.items():
        if hasattr(m, k) and k not in ("qrs",):
            setattr(m, k, v)
    # T acompanha aproximadamente o eixo do QRS no plano frontal
    ta = max(min(axis, 75), 15)
    m.t_vec = tuple(unit(frontal(ta - 8, 0.38)))
    return m


# ---------------------------------------------------------------------------
# Síntese de sinal
# ---------------------------------------------------------------------------

@dataclass
class Beat:
    t0: float              # início do QRS (s)
    morph: Morph
    rr: float              # intervalo RR precedente (s), usado para QT
    p_onset: float = None  # início da P conduzida (s)
    pmorph: AtrialMorph = None
    pace_spike: bool = False
    pace_vec: tuple = (0.2, 0.9, 0.3)


@dataclass
class Atrial:
    t: float               # início da P (s)
    morph: AtrialMorph
    pace_spike: bool = False


def qt_for(m: Morph, rr):
    if m.qt_fixed:
        return m.qt_fixed
    rr = max(rr, 0.25)
    # QT dependente de FC usando correção de Bazett invertida, suavizada
    return float(np.clip(m.qtc * rr ** 0.42, 0.24, 0.70))


def beat_fiducials(b: Beat):
    m = b.morph
    qt = qt_for(m, b.rr)
    t_tc = qt - 2.9 * m.t_sr
    return dict(qrs_on=b.t0, j=b.t0 + m.qrs_dur, t_peak=b.t0 + t_tc, t_end=b.t0 + qt, qt=qt,
                p_on=b.p_onset, p_end=(b.p_onset + b.pmorph.dur) if b.p_onset is not None else None)


def synth(duration, beats, atrials=(), fs=FS, extra=None, noise=0.0, seed=0, lead_set=None):
    """Gera sinais por derivação. extra: função(t)->(3,N) acrescentada (FA, flutter, FV...)."""
    t = np.arange(int(duration * fs)) / fs
    d = np.zeros((3, t.size))
    lead_add = {}

    def add_comp(c, rel):
        mask = (rel > -0.4) & (rel < 0.6)
        if not mask.any():
            return
        d[:, mask] += np.outer(np.asarray(c.vec, float), c.eval(rel[mask]))

    # ondas P conduzidas e isoladas
    pw = [(b.p_onset, b.pmorph) for b in beats if b.p_onset is not None] + [(a.t, a.morph) for a in atrials]
    for t_on, pm in pw:
        rel = t - t_on
        for c in pm.comps:
            add_comp(c, rel)
        if pm.ta_amp:
            # repolarização atrial (segmento PR) - platô após a P até ~QRS
            win = (rel > pm.dur * 0.85) & (rel < pm.dur + 0.20)
            prof = 1 / (1 + np.exp(-(rel[win] - pm.dur) / 0.008)) * np.exp(-np.clip(rel[win] - pm.dur - 0.06, 0, None) / 0.05)
            d[:, win] += np.outer(np.asarray(pm.ta_vec, float), pm.ta_amp * prof)

    spikes = []
    for a in atrials:
        if a.pace_spike:
            spikes.append((a.t - 0.004, (0.3, 0.8, 0.4)))

    for b in beats:
        m = b.morph
        rel = t - b.t0
        for c in m.qrs:
            add_comp(c, rel)
        if m.jwave is not None:
            add_comp(m.jwave, rel)
        fid = beat_fiducials(b)
        qt = fid["qt"]
        t_tc = qt - 2.9 * m.t_sr
        tw = Comp(m.t_vec, m.t_amp, t_tc, m.t_sl, m.t_sr)
        add_comp(tw, rel)
        uvec = m.u_vec if m.u_vec is not None else m.t_vec
        if m.u_amp:
            add_comp(Comp(uvec, m.u_amp, qt + 0.075, 0.032, 0.035), rel)
        if m.st_amp:
            j = m.qrs_dur
            win = (rel > j - 0.05) & (rel < qt + 0.25)
            r = rel[win]
            rise = 1 / (1 + np.exp(-(r - j + 0.006) / 0.005))
            fall = 1 / (1 + np.exp((r - (t_tc + 0.02)) / 0.035))
            prof = rise * fall
            if m.st_shape == "upslope":
                prof = prof * (1 - 0.65 * np.clip((r - j) / (t_tc - j), 0, 1))
            elif m.st_shape == "downslope":
                prof = prof * (0.45 + 0.55 * np.clip((r - j) / (t_tc - j), 0, 1))
            d[:, win] += np.outer(np.asarray(m.st_vec, float), m.st_amp * prof)
        for p in m.patches:
            base = 0.0 if p.ref == "qrs" else (m.qrs_dur if p.ref == "j" else t_tc)
            pc = Patch(p.leads, p.amp, p.tc + base, p.sl, p.sr)
            val = pc.eval(rel)
            for ld in p.leads:
                lead_add.setdefault(ld, np.zeros_like(t))
                lead_add[ld] += val
        if b.pace_spike:
            spikes.append((b.t0 - 0.004, b.pace_vec))

    if extra is not None:
        d += extra(t)

    out = project(d)
    for ld, v in lead_add.items():
        if ld in out:
            out[ld] = out[ld] + v
    for ts, vec in spikes:
        i = int(ts * fs)
        if 0 <= i < t.size - 3:
            vv = project(np.asarray(unit(vec)).reshape(3, 1) * 1.0)
            for ld in out:
                out[ld][i:i + 2] += float(vv[ld][0]) * 0.6 + (0.9 if ld.startswith("V") else 0.7)
    if noise:
        rng = np.random.default_rng(seed)
        for ld in out:
            out[ld] = out[ld] + rng.normal(0, noise, t.size)
    if lead_set:
        out = {k: out[k] for k in lead_set}
    return t, out, d


# ---------------------------------------------------------------------------
# Construtores de ritmo
# ---------------------------------------------------------------------------

def sinus(duration=10.0, hr=72, pr=0.160, morph=None, pmorph=None, start=0.35, jitter=0.0, seed=1):
    morph = morph or normal()
    pmorph = pmorph or sinus_p()
    rr = 60.0 / hr
    rng = np.random.default_rng(seed)
    beats, tq = [], start + pr
    while tq < duration - 0.05:
        beats.append(Beat(tq, morph, rr, tq - pr, pmorph))
        tq += rr * (1 + jitter * rng.normal())
    return beats


def from_rr(rr_list, morph, pr=None, pmorph=None, start=0.4):
    beats, tq = [], start
    for i, rr in enumerate(rr_list):
        p_on = tq - pr if pr is not None else None
        beats.append(Beat(tq, morph, rr if i else rr_list[0], p_on, pmorph if pr is not None else None))
        tq += rr
    return beats


def af_extra(seed=3, amp=0.07, vec=(-0.25, 0.35, 0.90)):
    rng = np.random.default_rng(seed)
    freqs = rng.uniform(5.0, 7.5, 6)
    phases = rng.uniform(0, 2 * np.pi, 6)
    amps = rng.uniform(0.4, 1.0, 6)
    v2 = unit(rng.normal(size=3))

    def f(t):
        s = sum(a * np.sin(2 * np.pi * fr * t + ph) for a, fr, ph in zip(amps, freqs, phases)) / amps.sum() * 2.2
        s2 = sum(a * np.sin(2 * np.pi * fr * 1.07 * t + ph * 1.3) for a, fr, ph in zip(amps, freqs, phases)) / amps.sum() * 1.5
        return amp * (np.outer(unit(vec), s) + 0.6 * np.outer(v2, s2))
    return f


def flutter_extra(rate=300, amp=0.22, vec=(-0.35, -0.80, 0.50)):
    period = 60.0 / rate

    def f(t):
        ph = (t % period) / period
        # dente de serra: descida lenta, subida rápida (negativo nas inferiores)
        saw = np.where(ph < 0.72, ph / 0.72, 1 - (ph - 0.72) / 0.28)
        saw = saw - 0.5
        return amp * 2 * np.outer(unit(vec), saw)
    return f


def af_beats(duration=10.0, mean_hr=110, morph=None, seed=5, cv=0.22, start=0.3):
    rng = np.random.default_rng(seed)
    morph = morph or normal()
    mean_rr = 60.0 / mean_hr
    beats, tq, prev = [], start, mean_rr
    while tq < duration - 0.05:
        beats.append(Beat(tq, morph, prev))
        rr = float(np.clip(mean_rr * (1 + cv * rng.standard_normal() * 1.3), 0.33, 2.0))
        tq += rr
        prev = rr
    return beats


def vf_extra(seed=7, amp=0.45, base=5.2):
    rng = np.random.default_rng(seed)
    comps = [(rng.uniform(base - 1.2, base + 1.4), rng.uniform(0, 6.28), unit(rng.normal(size=3)), rng.uniform(0.5, 1.0)) for _ in range(7)]

    def f(t):
        env = 0.65 + 0.35 * np.sin(2 * np.pi * 0.31 * t + 1.0) * np.sin(2 * np.pi * 0.17 * t)
        out = np.zeros((3, t.size))
        for fr, ph, v, a in comps:
            out += np.outer(v, a * np.sin(2 * np.pi * fr * t + ph + 0.8 * np.sin(2 * np.pi * 0.4 * t)))
        return amp * env * out / 2.2
    return f


def torsades_extra(t_start=1.6, t_end=8.4, rate=250, amp=1.25):
    def f(t):
        out = np.zeros((3, t.size))
        w = (t > t_start) & (t < t_end)
        tt = t[w] - t_start
        env = np.abs(np.sin(np.pi * tt / 1.7)) * 0.85 + 0.15
        ramp = np.clip(tt / 0.15, 0, 1) * np.clip((t_end - t[w]) / 0.15, 0, 1)
        carrier = np.sin(2 * np.pi * (rate / 60.0) * tt)
        # eixo que gira lentamente -> "torção das pontas"
        ang = np.pi * tt / 1.7
        vec = np.vstack([np.cos(ang) * 0.6, np.sin(ang + 0.6) * 0.9, 0.5 * np.cos(ang * 0.7)])
        out[:, w] = amp * vec * carrier * env * ramp
        return out
    return f


def avb_events(duration, atrial_rate, conduction, morph, pr_list=None, pr=0.16, pmorph=None, start=0.3):
    """conduction: sequência (cíclica) de booleanos/PR para cada P.
    pr_list: lista cíclica de PR (ou None para não conduzida)."""
    pmorph = pmorph or sinus_p()
    pp = 60.0 / atrial_rate
    beats, atr = [], []
    t_p = start
    i = 0
    last_q = None
    while t_p < duration - 0.1:
        prv = pr_list[i % len(pr_list)] if pr_list is not None else (pr if conduction[i % len(conduction)] else None)
        if prv is None:
            atr.append(Atrial(t_p, pmorph))
        else:
            tq = t_p + prv
            if tq < duration - 0.05:
                rr = (tq - last_q) if last_q is not None else pp
                beats.append(Beat(tq, morph, rr, t_p, pmorph))
                last_q = tq
            else:
                atr.append(Atrial(t_p, pmorph))
        t_p += pp
        i += 1
    return beats, atr


def dissociated(duration, atrial_rate, vent_rate, vmorph, pmorph=None, a_start=0.2, v_start=0.6, captures=()):
    pmorph = pmorph or sinus_p()
    atr, beats = [], []
    t = a_start
    while t < duration - 0.05:
        atr.append(Atrial(t, pmorph))
        t += 60.0 / atrial_rate
    t = v_start
    rr = 60.0 / vent_rate
    while t < duration - 0.05:
        beats.append(Beat(t, vmorph, rr))
        t += rr
    return beats, atr
