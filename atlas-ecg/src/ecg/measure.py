"""Medições automáticas sobre os traçados sintéticos (auditoria técnica das figuras)."""
from __future__ import annotations

import math

import numpy as np

from .engine import FS, beat_fiducials, project


def qrs_bounds(beat, thr=0.04):
    m = beat.morph
    tt = np.arange(-0.06, 0.30, 1 / FS)
    v = np.zeros((3, tt.size))
    for c in m.qrs:
        v += np.outer(np.asarray(c.vec, float), c.eval(tt))
    mag = np.linalg.norm(v, axis=0)
    idx = np.where(mag > thr * mag.max())[0]
    return beat.t0 + tt[idx[0]], beat.t0 + tt[idx[-1]]


def measure_beat(sig, beat, prev_beat=None):
    t, L = sig[0], sig[1]
    on, off = qrs_bounds(beat)
    fid = beat_fiducials(beat)
    i_base = int((on - 0.012) * FS)
    res = {"qrs_ms": (off - on) * 1000, "qt_ms": (fid["t_end"] - on) * 1000}
    if beat.p_onset is not None:
        res["pr_ms"] = (on - beat.p_onset) * 1000
    if prev_beat is not None:
        rr = beat.t0 - prev_beat.t0
        res["hr"] = 60 / rr
        res["qtc_bazett_ms"] = res["qt_ms"] / math.sqrt(rr)
    i0, i1 = int(on * FS), int(off * FS) + 1
    amps = {}
    for ld, v in L.items():
        base = float(np.median(v[max(i_base - 6, 0):i_base + 1]))
        seg = v[i0:i1] - base
        j = int((off + 0.000) * FS)
        j60 = int((off + 0.060) * FS)
        amps[ld] = dict(R=float(seg.max()), S=float(-seg.min()), net_area=float(seg.sum() / FS),
                        stj=float(v[j] - base), st60=float(v[j60] - base),
                        t_max=float((v[int(fid["t_peak"] * FS) - 40:int(fid["t_peak"] * FS) + 40] - base).max()),
                        t_min=float((v[int(fid["t_peak"] * FS) - 40:int(fid["t_peak"] * FS) + 40] - base).min()))
    res["leads"] = amps
    I, aVF = amps["I"]["net_area"], amps["aVF"]["net_area"]
    res["axis_deg"] = math.degrees(math.atan2(aVF / (math.sqrt(3) / 2), I))
    mm = lambda x: x * 10
    res["sokolow_mm"] = mm(amps["V1"]["S"] + max(amps["V5"]["R"], amps["V6"]["R"]))
    res["cornell_mm"] = mm(amps["aVL"]["R"] + amps["V3"]["S"])
    return res


def summarize(sig, beats, k=2):
    k = min(k, len(beats) - 1)
    return measure_beat(sig, beats[k], beats[k - 1] if k > 0 else None)


def fmt(res, leads=("I", "II", "III", "aVR", "aVL", "aVF", "V1", "V2", "V3", "V4", "V5", "V6")):
    s = [f"QRS {res['qrs_ms']:.0f} ms | QT {res['qt_ms']:.0f} | eixo {res['axis_deg']:.0f}°"]
    if "pr_ms" in res:
        s.append(f"PR {res['pr_ms']:.0f}")
    if "hr" in res:
        s.append(f"FC {res['hr']:.0f} QTc {res['qtc_bazett_ms']:.0f}")
    s.append(f"Sokolow {res['sokolow_mm']:.1f} mm Cornell {res['cornell_mm']:.1f}")
    out = " | ".join(s) + "\n"
    for ld in leads:
        a = res["leads"][ld]
        out += f"  {ld:>4}: R {a['R']*10:5.1f} S {a['S']*10:5.1f} STj {a['stj']*10:5.2f} ST60 {a['st60']*10:5.2f} T+ {a['t_max']*10:4.1f} T- {a['t_min']*10:5.1f}\n"
    return out
