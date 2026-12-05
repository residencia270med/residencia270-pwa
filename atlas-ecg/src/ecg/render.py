"""Renderização de traçados em papel eletrocardiográfico padrão (25 mm/s, 10 mm/mV)."""
from __future__ import annotations

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.collections import LineCollection
from matplotlib.patches import Ellipse, FancyArrowPatch, Rectangle
import numpy as np

plt.rcParams["svg.fonttype"] = "path"
plt.rcParams["font.family"] = ["Inter", "DejaVu Sans"]

MM_PER_S = 25.0
MM_PER_MV = 10.0
GRID_MINOR = "#f4c6c6"
GRID_MAJOR = "#e08f8f"
TRACE = "#111111"
ACCENT = {
    "red": "#c62828",
    "blue": "#1565c0",
    "green": "#2e7d32",
    "orange": "#ef6c00",
    "purple": "#6a1b9a",
    "teal": "#00838f",
}

STD_LAYOUT = [["I", "aVR", "V1", "V4"], ["II", "aVL", "V2", "V5"], ["III", "aVF", "V3", "V6"]]


def _grid(ax, x0, x1, y0, y1):
    xs_minor = np.arange(np.ceil(x0), x1 + 1e-6, 1.0)
    ys_minor = np.arange(np.ceil(y0), y1 + 1e-6, 1.0)
    minor = [((x, y0), (x, y1)) for x in xs_minor if round(x) % 5] + [((x0, y), (x1, y)) for y in ys_minor if round(y) % 5]
    major = [((x, y0), (x, y1)) for x in xs_minor if round(x) % 5 == 0] + [((x0, y), (x1, y)) for y in ys_minor if round(y) % 5 == 0]
    ax.add_collection(LineCollection(minor, colors=GRID_MINOR, linewidths=0.28, zorder=0))
    ax.add_collection(LineCollection(major, colors=GRID_MAJOR, linewidths=0.62, zorder=0))


def _cal(ax, x, y):
    """Pulso de calibração 1 mV x 200 ms."""
    xs = [x, x + 1, x + 1, x + 6, x + 6, x + 7]
    ys = [y, y, y + 10, y + 10, y, y]
    ax.plot(xs, ys, color=TRACE, lw=0.9, zorder=3, solid_joinstyle="miter")


class Canvas:
    """Coordenadas em mm. Mapeia (derivação, tempo, mV) -> (x, y)."""

    def __init__(self, width_mm, height_mm, scale=1.0, margin=0.0):
        self.w, self.h = width_mm, height_mm
        inch = 25.4
        self.fig = plt.figure(figsize=(width_mm * scale / inch, height_mm * scale / inch))
        self.ax = self.fig.add_axes([0, 0, 1, 1])
        self.ax.set_xlim(0, width_mm)
        self.ax.set_ylim(0, height_mm)
        self.ax.set_aspect("equal")
        self.ax.axis("off")
        _grid(self.ax, 0, width_mm, 0, height_mm)
        self.panels = {}  # lead -> list of (x_off, y_base, t0, t1)

    def trace(self, t, v, x_off, y_base, t0, t1, lead=None, label=True, lw=0.85, color=TRACE, label_pos=None):
        m = (t >= t0) & (t <= t1)
        xs = x_off + (t[m] - t0) * MM_PER_S
        ys = y_base + v[m] * MM_PER_MV
        self.ax.plot(xs, ys, color=color, lw=lw, zorder=4, solid_joinstyle="round", solid_capstyle="round")
        if lead:
            self.panels.setdefault(lead, []).append((x_off, y_base, t0, t1))
            if label:
                lx, ly = label_pos if label_pos else (x_off + 1.2, y_base + 7.5)
                self.ax.text(lx, ly, lead, fontsize=7.2, fontweight="bold", color="#222", zorder=6,
                             bbox=dict(boxstyle="round,pad=0.12", fc="white", ec="none", alpha=0.75))

    def xy(self, lead, t, mv=0.0, which=0):
        x_off, y_base, t0, t1 = self.panels[lead][which]
        return x_off + (t - t0) * MM_PER_S, y_base + mv * MM_PER_MV

    def find(self, lead, t):
        for i, (x_off, y_base, t0, t1) in enumerate(self.panels.get(lead, [])):
            if t0 - 1e-9 <= t <= t1 + 1e-9:
                return i
        return 0

    def annotate(self, anns, sig=None):
        ax = self.ax
        for a in anns:
            col = ACCENT.get(a.get("color", "red"), a.get("color", "#c62828"))
            lead = a.get("lead")
            kind = a["type"]
            if kind == "arrow":
                which = a.get("which", self.find(lead, a["t"]))
                mv = a.get("mv")
                if mv is None and sig is not None:
                    mv = float(np.interp(a["t"], sig[0], sig[1][lead]))
                x, y = self.xy(lead, a["t"], mv, which)
                dx, dy = a.get("dx", 0), a.get("dy", 9)
                ax.add_patch(FancyArrowPatch((x + dx, y + dy), (x, y + (1.2 if dy > 0 else -1.2) * (1 if dx == 0 else 0.6)),
                                             arrowstyle="-|>", mutation_scale=7, lw=1.1, color=col, zorder=8))
                if a.get("text"):
                    ha = a.get("ha", "center")
                    if x + dx > self.w - 22 and ha == "center":
                        ha = "right"
                    if x + dx < 22 and ha == "center":
                        ha = "left"
                    ax.text(x + dx, y + dy + (1.0 if dy >= 0 else -1.0), a["text"], fontsize=a.get("fs", 6.6), color=col,
                            ha=ha, va="bottom" if dy >= 0 else "top", fontweight="bold", zorder=9,
                            bbox=dict(boxstyle="round,pad=0.15", fc="white", ec="none", alpha=0.85))
            elif kind == "span":
                which = a.get("which", self.find(lead, a["t0"]))
                x0, yb = self.xy(lead, a["t0"], 0, which)
                x1, _ = self.xy(lead, a["t1"], 0, which)
                lo, hi = a.get("lo", -0.8), a.get("hi", 1.2)
                ax.add_patch(Rectangle((x0, yb + lo * 10), x1 - x0, (hi - lo) * 10, fc=col, alpha=a.get("alpha", 0.16), ec="none", zorder=1))
                if a.get("text"):
                    ax.text((x0 + x1) / 2, yb + hi * 10 + 0.8, a["text"], fontsize=a.get("fs", 6.3), color=col, ha="center",
                            va="bottom", fontweight="bold", zorder=9,
                            bbox=dict(boxstyle="round,pad=0.12", fc="white", ec="none", alpha=0.85))
            elif kind == "circle":
                which = a.get("which", self.find(lead, a["t"]))
                mv = a.get("mv", 0)
                x, y = self.xy(lead, a["t"], mv, which)
                ax.add_patch(Ellipse((x, y), a.get("w", 8), a.get("h", 8), fc="none", ec=col, lw=1.2, zorder=8))
                if a.get("text"):
                    ax.text(x + a.get("tx", 0), y + a.get("h", 8) / 2 + 0.8 + a.get("ty", 0), a["text"], fontsize=a.get("fs", 6.4),
                            color=col, ha="center", va="bottom", fontweight="bold", zorder=9,
                            bbox=dict(boxstyle="round,pad=0.12", fc="white", ec="none", alpha=0.85))
            elif kind == "bracket":
                which = a.get("which", self.find(lead, a["t0"]))
                x0, y = self.xy(lead, a["t0"], a.get("mv", -0.6), which)
                x1, _ = self.xy(lead, a["t1"], 0, which)
                ax.plot([x0, x0, x1, x1], [y + 1, y, y, y + 1], color=col, lw=1.0, zorder=8)
                if a.get("text"):
                    ax.text((x0 + x1) / 2, y - 0.8, a["text"], fontsize=a.get("fs", 6.3), color=col, ha="center", va="top",
                            fontweight="bold", zorder=9, bbox=dict(boxstyle="round,pad=0.12", fc="white", ec="none", alpha=0.85))
            elif kind == "hline":
                which = a.get("which", self.find(lead, a["t0"]))
                x0, y = self.xy(lead, a["t0"], a.get("mv", 0), which)
                x1, _ = self.xy(lead, a["t1"], 0, which)
                ax.plot([x0, x1], [y, y], color=col, lw=0.9, ls=a.get("ls", "--"), zorder=7)
            elif kind == "vline":
                which = a.get("which", self.find(lead, a["t"]))
                x, y = self.xy(lead, a["t"], 0, which)
                ax.plot([x, x], [y + a.get("lo", -0.9) * 10, y + a.get("hi", 1.3) * 10], color=col, lw=0.8, ls=a.get("ls", ":"), zorder=7)
                if a.get("text"):
                    ax.text(x, y + a.get("hi", 1.3) * 10 + 0.5, a["text"], fontsize=a.get("fs", 6), color=col, ha="center", va="bottom",
                            fontweight="bold", zorder=9, bbox=dict(boxstyle="round,pad=0.1", fc="white", ec="none", alpha=0.85))
            elif kind == "label_lead":
                for (x_off, y_base, t0, t1) in self.panels.get(lead, []):
                    ax.add_patch(Rectangle((x_off + 0.3, y_base - a.get("down", 12)), (t1 - t0) * MM_PER_S - 0.6, a.get("height", 24),
                                           fc=col, alpha=a.get("alpha", 0.10), ec=col, lw=0.8, zorder=1))
            elif kind == "text":
                ax.text(a["x"], a["y"], a["text"], fontsize=a.get("fs", 7), color=col, ha=a.get("ha", "left"), va="center",
                        fontweight="bold", zorder=9, bbox=dict(boxstyle="round,pad=0.2", fc="white", ec=col, lw=0.6, alpha=0.92))

    def save(self, path):
        self.fig.savefig(path, format=path.rsplit(".", 1)[-1], dpi=300)
        import os
        if os.environ.get("PREVIEW"):
            d = os.environ["PREVIEW"]
            os.makedirs(d, exist_ok=True)
            self.fig.savefig(os.path.join(d, os.path.basename(path).rsplit(".", 1)[0] + ".png"), dpi=110)
        plt.close(self.fig)


def twelve_lead(sig, path, anns=(), rhythm_lead="II", row_h=32.0, footer=None, highlight=(), layout=None, rhythm=True, scale=0.68):
    """Layout padrão 3x4 (2,5 s por coluna) + D2 longo (10 s)."""
    t, leads = sig[0], sig[1]
    layout = layout or STD_LAYOUT
    nrows = len(layout) + (1 if rhythm else 0)
    width = 10 + 250 + 2
    height = nrows * row_h + 6 + (6 if footer else 0)
    cv = Canvas(width, height, scale=scale)
    top = height - row_h / 2 - 3
    for r, row in enumerate(layout):
        yb = top - r * row_h
        _cal(cv.ax, 1.5, yb)
        for c, lead in enumerate(row):
            x_off = 10 + c * 62.5
            t0, t1 = c * 2.5, (c + 1) * 2.5
            cv.trace(t, leads[lead], x_off, yb, t0 + (0.004 if c else 0), t1 - 0.004, lead=lead)
            if c:
                cv.ax.plot([x_off, x_off], [yb - 3, yb + 3], color=TRACE, lw=0.9, zorder=5)
    if rhythm:
        yb = top - len(layout) * row_h
        _cal(cv.ax, 1.5, yb)
        cv.trace(t, leads[rhythm_lead], 10, yb, 0, 10.0, lead=rhythm_lead + " ")
        cv.panels.setdefault("rhythm", []).append((10, yb, 0, 10.0))
    if footer:
        cv.ax.text(10, 2.2, footer, fontsize=6.4, color="#444", va="bottom")
    for h in highlight:
        cv.annotate([{"type": "label_lead", "lead": h.get("lead"), "color": h.get("color", "red"), "alpha": h.get("alpha", 0.08),
                      "down": row_h * 0.40, "height": row_h * 0.82}])
    # anotações: "rhythm" usa o painel do D2 longo
    fixed = []
    for a in anns:
        a = dict(a)
        if a.get("lead") == "rhythm":
            a["lead"] = "rhythm"
        fixed.append(a)
    sigd = (t, dict(leads, rhythm=leads[rhythm_lead]))
    cv.annotate(fixed, sigd)
    cv.save(path)
    return cv


def strip(sig, path, leads=("II",), t0=0.0, t1=10.0, anns=(), row_h=30.0, scale=0.68, footer=None, labels=None):
    t, L = sig[0], sig[1]
    width = 10 + (t1 - t0) * MM_PER_S + 2
    height = len(leads) * row_h + 10 + (6 if footer else 0)
    cv = Canvas(width, height, scale=scale)
    top = height - row_h / 2 - 8
    for i, ld in enumerate(leads):
        yb = top - i * row_h
        _cal(cv.ax, 1.5, yb)
        cv.trace(t, L[ld], 10, yb, t0, t1, lead=ld if not labels else labels[i])
        if labels:
            cv.panels[ld] = cv.panels.pop(labels[i])
    if footer:
        cv.ax.text(10, 2.2, footer, fontsize=6.4, color="#444", va="bottom")
    cv.annotate(anns, (t, L))
    cv.save(path)
    return cv
