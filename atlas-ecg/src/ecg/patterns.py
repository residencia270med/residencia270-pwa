"""Biblioteca de morfologias e ritmos patológicos (esquemáticos, fisiologicamente coerentes)."""
from __future__ import annotations

import math

import numpy as np

from .engine import (Atrial, AtrialMorph, Beat, Comp, Morph, Patch, af_beats, af_extra, avb_events, dissociated,
                     ectopic_p, flutter_extra, frontal, normal, normal_qrs, retro_p, sinus, sinus_p, synth,
                     torsades_extra, unit, vf_extra)

U = lambda *v: tuple(unit(v))


# ----------------------------------------------------------------------------- QRS / condução

def rbbb(axis=55.0, base=None):
    m = base.copy() if base else normal(axis)
    q = [c for c in m.qrs[:3]]
    q[1] = Comp(q[1].vec, q[1].amp * 0.95, q[1].tc, q[1].sl)
    q[2] = Comp(q[2].vec, q[2].amp * 0.85, q[2].tc, q[2].sl)
    q.append(Comp(U(-0.80, 0.05, 0.62), 0.62, 0.104, 0.020, 0.020))
    m.qrs = q + [c for c in (base.qrs[4:] if base and len(base.qrs) > 4 else [])]
    m.qrs_dur = 0.140
    m.t_vec = U(0.75, 0.45, -0.45)
    m.t_amp = 0.30
    return m


def lbbb(strict=True):
    m = normal(-10)
    m.qrs = [
        Comp(U(0.85, 0.05, -0.20), 0.18, 0.018, 0.012, 0.012),
        Comp(U(0.70, 0.30, -0.80), 1.10, 0.060, 0.018, 0.018),
        Comp(U(0.85, 0.15, -0.45), 0.95, 0.100, 0.020, 0.018),
    ]
    m.qrs_dur = 0.150
    m.st_vec = U(-0.70, -0.25, 0.65)
    m.st_amp = 0.12
    m.t_vec = U(-0.70, -0.20, 0.68)
    m.t_amp = 0.40
    m.t_sl, m.t_sr = 0.060, 0.040
    m.qtc = 0.440
    return m


def lafb():
    m = normal(-55)
    m.qrs = [
        Comp(U(-0.25, 0.95, 0.35), 0.30, 0.014, 0.007, 0.007),
        Comp(U(0.55, -0.80, -0.05), 1.15, 0.040, 0.011, 0.011),
        Comp(U(0.65, -0.55, -0.80), 0.70, 0.056, 0.011, 0.011),
        Comp(U(-0.35, -0.55, -0.45), 0.22, 0.074, 0.010, 0.010),
    ]
    m.qrs_dur = 0.100
    m.t_vec = U(0.75, 0.40, 0.45)
    return m


def lpfb():
    m = normal(115)
    m.qrs = [
        Comp(U(0.60, -0.75, 0.20), 0.30, 0.014, 0.007, 0.007),
        Comp(U(-0.42, 0.90, 0.05), 1.20, 0.040, 0.011, 0.011),
        Comp(U(-0.10, 0.85, -0.80), 0.70, 0.054, 0.011, 0.011),
        Comp(U(-0.30, -0.35, -0.55), 0.22, 0.072, 0.010, 0.010),
    ]
    m.qrs_dur = 0.100
    m.t_vec = U(0.45, 0.85, 0.35)
    return m


def rbbb_lafb():
    base = lafb()
    m = base.copy()
    m.qrs = base.qrs[:3] + [Comp(U(-0.80, -0.05, 0.62), 0.62, 0.104, 0.020, 0.020)]
    m.qrs_dur = 0.140
    m.t_vec = U(0.75, 0.30, -0.45)
    m.t_amp = 0.28
    return m


def lvh(strain=True, amp=1.55):
    m = normal(25)
    m.qrs = normal_qrs(axis=25, main_amp=amp, post=-0.35)
    m.qrs[0] = Comp(m.qrs[0].vec, 0.20, m.qrs[0].tc, 0.0065)
    for i in (1, 2):
        c = m.qrs[i]
        m.qrs[i] = Comp(c.vec, c.amp, c.tc + 0.004, c.sl * 1.15, c.sr * 1.15)
    m.qrs_dur = 0.104
    if strain:
        m.st_vec = U(-0.75, -0.25, 0.60)
        m.st_amp = 0.12
        m.st_shape = "downslope"
        m.t_vec = U(-0.80, -0.15, 0.55)
        m.t_amp = 0.35
        m.t_sl, m.t_sr = 0.065, 0.032
    return m


def rvh():
    m = normal(120)
    m.qrs = [
        Comp(U(-0.45, 0.40, 0.80), 0.30, 0.014, 0.007, 0.007),
        Comp(U(-0.55, 0.80, 0.70), 1.05, 0.040, 0.012, 0.012),
        Comp(U(-0.65, 0.35, 0.65), 0.65, 0.058, 0.012, 0.012),
        Comp(U(0.65, 0.40, -0.50), 0.25, 0.024, 0.008, 0.008),
    ]
    m.qrs_dur = 0.100
    m.st_vec = U(0.45, 0.0, -0.85)
    m.st_amp = 0.06
    m.st_shape = "downslope"
    m.t_vec = U(0.55, 0.65, -0.70)
    m.t_amp = 0.30
    return m


def wpw(delta_vec=(-0.30, 0.55, 0.78)):
    m = normal(70)
    nq = normal_qrs(axis=70, main_amp=1.15)
    shifted = [Comp(c.vec, c.amp * 0.85, c.tc + 0.040, c.sl, c.sr) for c in nq[1:]]
    m.qrs = [Comp(U(*delta_vec), 0.55, 0.040, 0.022, 0.012)] + shifted
    m.qrs_dur = 0.125
    m.t_vec = U(0.75, 0.25, -0.55)
    m.t_amp = 0.24
    return m


def low_voltage(base=None, f=0.32):
    m = (base or normal(50)).copy()
    m.qrs = [Comp(c.vec, c.amp * f, c.tc, c.sl, c.sr) for c in m.qrs]
    m.t_amp *= 0.45
    return m


def old_inferior_mi():
    m = normal(-20)
    q = normal_qrs(axis=10, main_amp=1.2)
    q[0] = Comp(U(0.20, -1.0, 0.25), 0.55, 0.020, 0.010, 0.010)
    m.qrs = q
    m.qrs_dur = 0.095
    m.t_vec = U(0.85, -0.35, 0.40)
    m.t_amp = 0.25
    return m


def old_anterior_mi():
    m = normal(40)
    q = normal_qrs(axis=40, main_amp=1.15)
    q[0] = Comp(U(-0.10, 0.10, -1.0), 0.45, 0.022, 0.011, 0.011)
    m.qrs = q
    m.t_vec = U(0.70, 0.55, -0.45)
    m.t_amp = 0.22
    return m


# ----------------------------------------------------------------------------- isquemia

def stemi_anterior(st=0.32, hyper=True, q=False):
    m = normal(40)
    m.st_vec = U(0.22, -0.30, 1.0)
    m.st_amp = st
    if hyper:
        m.t_vec = U(0.35, 0.05, 1.0)
        m.t_amp = 0.62
        m.t_sl, m.t_sr = 0.060, 0.045
    if q:
        m.qrs[0] = Comp(U(-0.1, 0.1, -1.0), 0.30, 0.020, 0.010, 0.010)
    return m


def stemi_inferior(st=0.40, rv=False, posterior=False):
    m = normal(60)
    v = [-0.25, 1.0, 0.0]
    if rv:
        v = [-0.55, 1.0, 0.45]
    if posterior:
        v[2] -= 0.55
    m.st_vec = U(*v)
    m.st_amp = st
    m.t_vec = U(-0.05, 1.0, 0.15 if not posterior else -0.4)
    m.t_amp = 0.45
    return m


def stemi_lateral_high(st=0.20):
    m = normal(30)
    m.st_vec = U(0.70, -0.70, 0.40)
    m.st_amp = st
    m.t_vec = U(0.75, -0.45, 0.50)
    m.t_amp = 0.42
    return m


def posterior_mi(st=0.30):
    m = normal(55)
    q = normal_qrs(axis=55, main_amp=1.2)
    q[2] = Comp(U(0.85, 0.40, -0.10), q[2].amp * 0.85, q[2].tc, q[2].sl)
    q[0] = Comp(U(-0.45, 0.20, 0.90), 0.34, 0.016, 0.009, 0.009)
    q.insert(1, Comp(U(-0.10, 0.10, 1.0), 0.45, 0.030, 0.010, 0.010))
    m.qrs = q
    m.st_vec = U(0.0, 0.10, -1.0)
    m.st_amp = st
    m.t_vec = U(0.55, 0.35, 0.75)
    m.t_amp = 0.42
    return m


def diffuse_subendo(st=0.34):
    m = normal(55)
    m.st_vec = U(-0.85, -0.45, -0.20)
    m.st_amp = st
    m.st_shape = "downslope"
    m.t_amp = 0.18
    return m


def wellens(kind="A"):
    m = normal(55)
    m.st_vec = U(0.2, 0.0, 1.0)
    m.st_amp = 0.04
    if kind == "A":
        m.patches = [
            Patch(("V2", "V3"), -0.42, 0.065, 0.040, 0.050, ref="t"),
            Patch(("V2", "V3"), 0.10, -0.030, 0.030, 0.030, ref="t"),
            Patch(("V4",), -0.18, 0.065, 0.040, 0.050, ref="t"),
        ]
    else:
        m.t_vec = U(0.15, 0.55, -1.0)
        m.t_amp = 0.42
        m.t_sl, m.t_sr = 0.050, 0.050
        m.patches = [Patch(("I", "aVL", "V5", "V6"), 0.10, 0.0, 0.05, 0.035, ref="t")]
    return m


def de_winter():
    m = normal(55)
    m.st_vec = U(-0.45, -0.10, -1.0)
    m.st_amp = 0.24
    m.st_shape = "upslope"
    m.t_vec = U(0.35, 0.15, 1.0)
    m.t_amp = 0.95
    m.t_sl, m.t_sr = 0.045, 0.040
    m.qtc = 0.42
    return m


def hyperacute_anterior():
    m = normal(45)
    m.st_vec = U(0.2, -0.2, 1.0)
    m.st_amp = 0.06
    m.t_vec = U(0.30, 0.05, 1.0)
    m.t_amp = 0.88
    m.t_sl, m.t_sr = 0.070, 0.050
    return m


def lbbb_sgarbossa():
    m = lbbb()
    m.st_vec = U(0.85, -0.35, -0.80)
    m.st_amp = 0.22
    m.t_vec = U(0.60, -0.10, -0.40)
    m.t_amp = 0.18
    return m


# ----------------------------------------------------------------------------- outras condições

def pericarditis():
    m = normal(55)
    m.st_vec = U(0.55, 0.62, 0.55)
    m.st_amp = 0.23
    m.t_amp = 0.35
    return m


def pericarditis_p():
    p = sinus_p()
    p.ta_vec = U(-0.45, -0.75, -0.30)
    p.ta_amp = 0.10
    return p


def early_repol():
    m = normal(70)
    m.qrs = normal_qrs(axis=70, main_amp=1.45)
    m.patches = [Patch(("II", "III", "aVF", "V4", "V5", "V6"), 0.09, -0.008, 0.006, 0.010, ref="j")]
    m.st_vec = U(0.35, 0.40, 0.85)
    m.st_amp = 0.11
    m.t_vec = U(0.50, 0.55, 0.70)
    m.t_amp = 0.55
    return m


def hyperk(stage=1):
    m = normal(55)
    if stage >= 1:
        m.t_amp = 0.85
        m.t_sl, m.t_sr = 0.028, 0.026
        m.t_vec = U(0.45, 0.40, 0.80)
        m.qtc = 0.37
    if stage >= 2:
        m.qrs = [Comp(c.vec, c.amp * 0.9, c.tc * 1.35, c.sl * 1.7, c.sr * 1.7) for c in m.qrs]
        m.qrs_dur = 0.120
    if stage >= 3:
        m.qrs = [Comp(c.vec, c.amp * 0.8, c.tc * 1.4, c.sl * 1.6, c.sr * 1.6) for c in m.qrs]
        m.qrs_dur = 0.160
    return m


def hypok():
    m = normal(55)
    m.t_amp = 0.06
    m.u_amp = 0.24
    m.st_vec = U(-0.6, -0.5, -0.4)
    m.st_amp = 0.05
    m.st_shape = "downslope"
    return m


def calcium(kind="hyper"):
    m = normal(55)
    if kind == "hyper":
        m.qtc = 0.335
        m.t_sl = 0.045
    else:
        m.qtc = 0.505
        m.t_sl, m.t_sr = 0.045, 0.034
    return m


def digoxin():
    m = normal(50)
    m.st_vec = U(-0.75, -0.45, -0.35)
    m.st_amp = 0.12
    m.st_shape = "downslope"
    m.t_amp = 0.12
    m.qtc = 0.35
    return m


def hypothermia():
    m = normal(55)
    m.jwave = Comp(U(0.65, 0.65, 0.35), 0.32, 0.097, 0.010, 0.022)
    m.qrs_dur = 0.118
    m.qtc = 0.52
    m.t_amp = 0.22
    return m


def brugada(kind=1):
    m = normal(55)
    if kind == 1:
        m.patches = [
            Patch(("V1", "V2"), 0.34, 0.004, 0.008, 0.095, ref="j"),
            Patch(("V1", "V2"), -0.36, 0.010, 0.040, 0.042, ref="t"),
            Patch(("V2",), -0.32, 0.0, 0.060, 0.036, ref="t"),
            Patch(("V1", "V2"), 0.10, -0.012, 0.006, 0.006, ref="j"),
        ]
    else:
        m.patches = [
            Patch(("V1", "V2"), 0.22, -0.004, 0.006, 0.014, ref="j"),
            Patch(("V1", "V2"), 0.06, 0.035, 0.03, 0.03, ref="j"),
            Patch(("V1",), 0.15, 0.0, 0.05, 0.035, ref="t"),
        ]
    return m


def arvc():
    m = normal(60)
    m.patches = [
        Patch(("V1", "V2", "V3"), -0.38, 0.0, 0.055, 0.040, ref="t"),
        Patch(("V2", "V3"), -0.30, 0.0, 0.060, 0.036, ref="t"),
        Patch(("V1", "V2"), 0.07, 0.022, 0.0035, 0.0035, ref="j"),
        Patch(("V1", "V2"), -0.12, 0.004, 0.012, 0.012, ref="j"),
    ]
    return m


def hcm(apical=False):
    m = lvh(strain=False, amp=1.95)
    if not apical:
        m.qrs[0] = Comp(U(-0.65, -0.10, 0.75), 0.70, 0.016, 0.0065, 0.0065)
        m.t_vec = U(-0.70, -0.20, 0.55)
        m.t_amp = 0.30
        m.st_vec = U(-0.70, -0.20, 0.55)
        m.st_amp = 0.08
    else:
        m.t_vec = U(-0.35, -0.55, -0.75)
        m.t_amp = 0.75
        m.t_sl, m.t_sr = 0.050, 0.050
        m.st_vec = U(-0.30, -0.40, -0.75)
        m.st_amp = 0.10
        m.st_shape = "downslope"
        m.t_vec = U(-0.20, -0.30, -0.10)
        m.patches = [Patch(("V3", "V4", "V5"), -0.85, 0.0, 0.050, 0.050, ref="t"),
                     Patch(("V6", "V2"), -0.35, 0.0, 0.050, 0.050, ref="t")]
    return m


def pe_pattern():
    m = normal(95)
    q = normal_qrs(axis=95, main_amp=1.0)
    q[0] = Comp(U(0.55, -0.80, 0.30), 0.28, 0.014, 0.007, 0.007)
    q[3] = Comp(U(-0.85, -0.15, 0.50), 0.42, 0.074, 0.011, 0.011)
    m.qrs = q
    m.qrs_dur = 0.100
    m.t_vec = U(0.75, -0.30, -0.55)
    m.t_amp = 0.25
    m.patches = [Patch(("V1", "V2", "V3"), -0.20, 0.0, 0.055, 0.04, ref="t"),
                 Patch(("V4",), -0.12, 0.0, 0.055, 0.04, ref="t")]
    return m


def long_qt(qtc=0.56):
    m = normal(55)
    m.qtc = qtc
    m.t_sl, m.t_sr = 0.080, 0.045
    m.t_amp = 0.30
    return m


def short_qt():
    m = normal(55)
    m.qtc = 0.315
    m.t_sl, m.t_sr = 0.034, 0.030
    m.t_amp = 0.55
    m.t_vec = U(0.45, 0.45, 0.75)
    return m


def paced_v():
    """Estimulação ventricular direita apical: QRS largo, padrão tipo BRE com eixo superior."""
    m = normal(-70)
    m.qrs = [
        Comp(U(0.35, -0.85, -0.45), 0.95, 0.050, 0.020, 0.020),
        Comp(U(0.55, -0.60, -0.55), 0.80, 0.095, 0.022, 0.020),
    ]
    m.qrs_dur = 0.150
    m.st_vec = U(-0.40, 0.75, 0.45)
    m.st_amp = 0.12
    m.t_vec = U(-0.40, 0.75, 0.45)
    m.t_amp = 0.38
    m.qtc = 0.46
    return m


def pvc(vec=(-0.50, -0.65, 0.55), amp=1.6):
    m = normal(55)
    m.qrs = [Comp(U(*vec), amp * 0.65, 0.050, 0.022, 0.022), Comp(U(*vec), amp * 0.55, 0.095, 0.022, 0.024)]
    m.qrs_dur = 0.150
    m.t_vec = U(*(-np.asarray(vec)))
    m.t_amp = 0.45
    m.st_vec = U(*(-np.asarray(vec)))
    m.st_amp = 0.10
    m.u_amp = 0.0
    return m


def vt_morph(kind="rbbb"):
    if kind == "rbbb":
        vec = (-0.55, -0.70, 0.60)
    else:
        vec = (0.45, 0.60, -0.60)
    m = pvc(vec, amp=1.75)
    m.qrs = [Comp(U(*vec), 1.05, 0.055, 0.026, 0.024), Comp(U(vec[0] * 0.6, vec[1] * 1.2, vec[2] * 0.7), 0.85, 0.110, 0.026, 0.026)]
    m.qrs_dur = 0.165
    m.qt_fixed = 0.330
    m.t_amp = 0.40
    return m


def fusion(a, b, w=0.5):
    m = a.copy()
    m.qrs = [Comp(c.vec, c.amp * w, c.tc, c.sl, c.sr) for c in a.qrs] + [Comp(c.vec, c.amp * (1 - w), c.tc, c.sl, c.sr) for c in b.qrs]
    m.t_vec = tuple(unit(np.asarray(a.t_vec) * w + np.asarray(b.t_vec) * (1 - w)))
    m.qrs_dur = 0.120
    m.st_amp = 0.0
    return m


def avnrt_morph(base=None):
    m = (base or normal(55)).copy()
    # pseudo r' em V1 e pseudo-S inferior (P retrógrada colada ao final do QRS)
    m.qrs = m.qrs + [Comp(U(0.05, -1.0, 0.35), 0.13, (m.qrs_dur if base else 0.090) + 0.012, 0.010, 0.010)]
    return m


def swap_la_ra(L):
    out = dict(L)
    out["I"] = -L["I"]
    out["II"], out["III"] = L["III"], L["II"]
    out["aVR"], out["aVL"] = L["aVL"], L["aVR"]
    return out
