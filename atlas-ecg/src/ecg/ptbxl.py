"""Leitura de registros PTB-XL (formato WFDB 16, 500 Hz) sem dependências externas.

PTB-XL v1.0.3 — Wagner P, Strodthoff N, Bousseljot R, Samek W, Schaeffter T. PhysioNet, 2022.
https://doi.org/10.13026/kfzx-aw45 · licença CC BY 4.0.
Medições globais: PTB-XL+ v1.0.1 (algoritmo GE 12SL) — https://doi.org/10.13026/g6h6-7g88 · CC BY 4.0.

Processamento aplicado (declarado nas legendas): remoção da oscilação de linha de base por
mediana móvel em dois estágios (200 ms e 600 ms). Nenhum outro filtro; amplitude e tempo preservados.
"""
from __future__ import annotations

import os

import numpy as np

NAMES = {"AVR": "aVR", "AVL": "aVL", "AVF": "aVF"}


def read(stem: str):
    """stem: caminho sem extensão (ex.: data/ptbxl/00023_hr). Retorna (t, {lead: mV}) e fs."""
    with open(stem + ".hea") as f:
        head = f.read().split("\n")
    _, nsig, fs, n = head[0].split()[:4]
    nsig, fs, n = int(nsig), float(fs), int(n)
    gains, bases, names = [], [], []
    for ln in head[1:1 + nsig]:
        p = ln.split()
        g = p[2].split("(")[0].split("/")[0]
        base = int(p[2].split("(")[1].split(")")[0]) if "(" in p[2] else 0
        gains.append(float(g)); bases.append(base); names.append(NAMES.get(p[-1], p[-1]))
    raw = np.fromfile(stem + ".dat", dtype="<i2").reshape(-1, nsig)[:n]
    leads = {nm: (raw[:, i] - bases[i]) / gains[i] for i, nm in enumerate(names)}
    t = np.arange(n) / fs
    return (t, leads), fs


def _movmed(x, w):
    w = int(w) | 1
    pad = np.pad(x, (w // 2, w // 2), mode="edge")
    from numpy.lib.stride_tricks import sliding_window_view
    return np.median(sliding_window_view(pad, w), axis=1)


def debaseline(sig, fs):
    t, leads = sig
    out = {}
    for k, v in leads.items():
        b = _movmed(_movmed(v, 0.2 * fs), 0.6 * fs)
        out[k] = v - b
    return (t, out)


def load(stem: str):
    sig, fs = read(stem)
    return debaseline(sig, fs), fs


def r_peaks(sig, fs, lead="II"):
    """Detector simples de R (energia da derivada) para conferência da FC."""
    t, leads = sig
    v = leads[lead]
    d = np.diff(v, prepend=v[0])
    e = np.convolve(d * d, np.ones(int(0.08 * fs)) / (0.08 * fs), mode="same")
    thr = 0.3 * np.percentile(e, 99)
    pk, last = [], -1e9
    for i in range(1, len(e) - 1):
        if e[i] > thr and e[i] >= e[i - 1] and e[i] >= e[i + 1] and i - last > 0.25 * fs:
            pk.append(i); last = i
    return np.array(pk) / fs


def hr_from(sig, fs, lead="II"):
    pk = r_peaks(sig, fs, lead)
    if len(pk) < 3:
        return None
    return 60.0 / np.median(np.diff(pk))


def exists(stem):
    return os.path.exists(stem + ".hea") and os.path.exists(stem + ".dat")
