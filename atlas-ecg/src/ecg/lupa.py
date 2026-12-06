"""Figuras com lupa (inset ampliado 3–4×, grade visível e cotas) e diagramas em escada (laddergram).

Coordenadas em mm de papel. Todas as cotas recebem valores calculados pelo motor/medidor —
nenhum número é digitado à mão na figura.
"""
from __future__ import annotations

import numpy as np
from matplotlib.patches import ConnectionPatch, FancyArrowPatch, Rectangle

from .render import ACCENT, Canvas, GRID_MAJOR, GRID_MINOR, MM_PER_MV, MM_PER_S, TRACE, _cal
from matplotlib.collections import LineCollection

COL = lambda c: ACCENT.get(c, c)


def _zgrid(ax, x0, y0, w, h, mag):
    """Grade ampliada: cada quadradinho de 1 mm vira 'mag' mm."""
    minor, major = [], []
    n_x, n_y = int(np.floor(w / mag + 1e-6)), int(np.floor(h / mag + 1e-6))
    for i in range(n_x + 1):
        x = x0 + i * mag
        (major if i % 5 == 0 else minor).append(((x, y0), (x, y0 + h)))
    for j in range(n_y + 1):
        y = y0 + j * mag
        (major if j % 5 == 0 else minor).append(((x0, y), (x0 + w, y)))
    ax.add_collection(LineCollection(minor, colors=GRID_MINOR, linewidths=0.45, zorder=1))
    ax.add_collection(LineCollection(major, colors=GRID_MAJOR, linewidths=0.95, zorder=1))


def _label(ax, x, y, text, col, ha="center", va="bottom", fs=7.0):
    ax.text(x, y, text, fontsize=fs, color=col, ha=ha, va=va, fontweight="bold", zorder=12,
            bbox=dict(boxstyle="round,pad=0.18", fc="white", ec=col, lw=0.5, alpha=0.95))


def _darrow(ax, p0, p1, col):
    ax.add_patch(FancyArrowPatch(p0, p1, arrowstyle="<|-|>", mutation_scale=7, lw=1.0, color=col, zorder=11,
                                 shrinkA=0, shrinkB=0))


def lupa(sig, path, ctx, zooms, mag=12.0, ctx_row_h=30.0, footer=None, scale=1.0, gap=6.0, width_mm=172.0, max_h=85.0):
    """ctx: lista de (derivação, t0, t1) para as faixas de contexto (1×).
    zooms: lista de dicts {lead, t0, t1, vmin, vmax, ctx_row, title, cotas, overlay, mag}.
    'overlay': lista de (sig2, cor, rótulo) — traçados sobrepostos (ex.: Brugada 1 × 2).
    Cotas: h (intervalo de tempo), v (amplitude), line (reta, ex. tangente), base (linha de base), mark (ponto)."""
    t, Lsig = sig[0], sig[1]
    ctx_w = max(10 + (c[2] - c[1]) * MM_PER_S + 2 for c in ctx)
    for z in zooms:  # a janela contém o traçado inteiro (sem cortar ondas), salvo fit=False
        if not z.get("fit", True):
            continue
        src = z.get("sig", sig)
        msk = (src[0] >= z["t0"]) & (src[0] <= z["t1"])
        seg = src[1][z["lead"]][msk]
        z["vmin"] = min(z["vmin"], float(seg.min()) - 0.04)
        z["vmax"] = max(z["vmax"], float(seg.max()) + 0.04)
    # ampliação única para todas as lupas da figura: a maior que cabe na largura e na altura
    avail = max(ctx_w, width_mm) - 4 - gap * (len(zooms) - 1)
    m_w = avail / sum((z["t1"] - z["t0"]) * MM_PER_S for z in zooms)
    m_h = max_h / max((z["vmax"] - z["vmin"]) * MM_PER_MV for z in zooms)
    mag = round(min(mag, m_w, m_h) * 2) / 2
    for z in zooms:
        z["mag"] = mag
        z["title"] = z.get("title", z["lead"]) + f" · {mag:g}×".replace(".", ",")
    zw = [(z["t1"] - z["t0"]) * MM_PER_S * mag for z in zooms]
    zh = [(z["vmax"] - z["vmin"]) * MM_PER_MV * mag for z in zooms]
    zone_w = sum(zw) + gap * (len(zooms) - 1)
    width = max(ctx_w, zone_w + 4)
    band = 6.0
    height = len(ctx) * ctx_row_h + 8 + max(zh) + band + 10 + (6 if footer else 0)
    cv = Canvas(width, height, scale=scale)
    ax = cv.ax
    # fundo branco sob a zona de lupa (a grade global fica só no contexto)
    ctx_bottom = height - len(ctx) * ctx_row_h - 4
    ax.add_patch(Rectangle((0, 0), width, ctx_bottom, fc="white", ec="none", zorder=0.5))
    rows = []
    for i, (ld, t0, t1) in enumerate(ctx):
        yb = height - ctx_row_h / 2 - 3 - i * ctx_row_h
        _cal(ax, 1.5, yb)
        cv.trace(t, Lsig[ld], 10, yb, t0, t1, lead=f"{ld}#{i}", label=False)
        ax.text(11.2, yb + 7.5, ld, fontsize=7.2, fontweight="bold", color="#222", zorder=6,
                bbox=dict(boxstyle="round,pad=0.12", fc="white", ec="none", alpha=0.75))
        rows.append((ld, t0, t1, yb))
    # lupas
    x = (width - zone_w) / 2
    ztop = ctx_bottom - band - 2
    for k, z in enumerate(zooms):
        m = mag
        w, h = zw[k], zh[k]
        x0, y0 = x, ztop - h
        src = z.get("sig", sig)
        tt, LL = src[0], src[1]
        _zgrid(ax, x0, y0, w, h, m)
        ax.add_patch(Rectangle((x0, y0), w, h, fc="none", ec="#1b2a41", lw=1.0, zorder=9))
        X = lambda tv: x0 + (tv - z["t0"]) * MM_PER_S * m
        Y = lambda mv: y0 + (mv - z["vmin"]) * MM_PER_MV * m
        for (s2, c2, lab2) in z.get("overlay", []):
            msk = (s2[0] >= z["t0"]) & (s2[0] <= z["t1"])
            ax.plot(X(s2[0][msk]), Y(np.clip(s2[1][z["lead"]][msk], z["vmin"], z["vmax"])), color=COL(c2), lw=1.5, zorder=6, alpha=0.95)
        if not z.get("hide_main"):
            msk = (tt >= z["t0"]) & (tt <= z["t1"])
            ax.plot(X(tt[msk]), Y(np.clip(LL[z["lead"]][msk], z["vmin"], z["vmax"])), color=TRACE, lw=1.6, zorder=7,
                    solid_joinstyle="round")
        # título da lupa
        ax.add_patch(Rectangle((x0, y0 + h), w, band, fc="#1b2a41", ec="#1b2a41", lw=1.0, zorder=9))
        ax.text(x0 + w / 2, y0 + h + band / 2, z["title"], color="white", fontsize=7 if len(z["title"]) * 1.35 < w else 6,
                fontweight="bold", ha="center", va="center", zorder=10)
        # retângulo no contexto + linhas de ligação
        r = z.get("ctx_row", 0)
        if r is not None:
            ld, ct0, ct1, yb = rows[r]
            rx0 = 10 + (z["t0"] - ct0) * MM_PER_S
            rx1 = 10 + (z["t1"] - ct0) * MM_PER_S
            ry0, ry1 = yb + z["vmin"] * MM_PER_MV, yb + z["vmax"] * MM_PER_MV
            ax.add_patch(Rectangle((rx0, ry0), rx1 - rx0, ry1 - ry0, fc=COL("blue"), alpha=0.08, ec=COL("blue"), lw=1.1, zorder=8))
            for (ax_, ay_), (bx_, by_) in (((rx0, ry0), (x0, y0 + h + band)), ((rx1, ry0), (x0 + w, y0 + h + band))):
                ax.plot([ax_, bx_], [ay_, by_], color=COL("blue"), lw=0.6, ls=(0, (3, 2)), zorder=8, alpha=0.8)
        def _lab(xl, yl, text, col, ha="center", va="bottom", fs=7.0):
            est = len(text) * fs * 0.19  # largura estimada em mm
            if ha == "center" and xl + est / 2 > x0 + w - 1:
                ha, xl = "right", x0 + w - 1
            elif ha == "center" and xl - est / 2 < x0 + 1:
                ha, xl = "left", x0 + 1
            elif ha == "left" and xl + est > x0 + w - 1:
                ha, xl = "right", min(xl, x0 + w - 1)
            elif ha == "right" and xl - est < x0 + 1:
                ha, xl = "left", max(xl, x0 + 1)
            _label(ax, xl, yl, text, col, ha=ha, va=va, fs=fs)
        # cotas
        for c in z.get("cotas", []):
            col = COL(c.get("color", "red"))
            kind = c["type"]
            if kind == "h":
                ya = Y(c["mv"])
                xa, xb = X(c["t0"]), X(c["t1"])
                _darrow(ax, (xa, ya), (xb, ya), col)
                for xx in (xa, xb):
                    ax.plot([xx, xx], [ya - 2.2, ya + 2.2], color=col, lw=0.7, zorder=11)
                above = c.get("above", True)
                _lab((xa + xb) / 2 + c.get("dx", 0), ya + (1.6 if above else -1.6), c["text"], col,
                       va="bottom" if above else "top", ha=c.get("ha", "center"))
            elif kind == "v":
                xa = X(c["t"])
                ya, yb_ = Y(c["mv0"]), Y(c["mv1"])
                _darrow(ax, (xa, ya), (xa, yb_), col)
                for yy in (ya, yb_):
                    ax.plot([xa - 2.0, xa + 2.0], [yy, yy], color=col, lw=0.7, zorder=11)
                side = c.get("side", "right")
                _lab(xa + (2.6 if side == "right" else -2.6), (ya + yb_) / 2, c["text"], col,
                       ha="left" if side == "right" else "right", va="center")
            elif kind == "base":
                ya = Y(c.get("mv", 0.0))
                ax.plot([x0, x0 + w], [ya, ya], color=COL(c.get("color", "#455a64")), lw=0.9, ls=(0, (4, 2)), zorder=8)
                if c.get("text"):
                    ax.text(x0 + w - 1, ya - 0.9, c["text"], fontsize=6, color="#455a64", ha="right", va="top", zorder=12,
                            bbox=dict(boxstyle="round,pad=0.12", fc="white", ec="none", alpha=0.9))
            elif kind == "line":
                (ta, va), (tb, vb) = c["pts"]
                ax.plot([X(ta), X(tb)], [Y(va), Y(vb)], color=col, lw=1.1, ls=c.get("ls", "-"), zorder=10)
                if c.get("text"):
                    _lab(X(c.get("lt", tb)), Y(c.get("lv", vb)) + 1.5, c["text"], col, ha=c.get("ha", "center"))
            elif kind == "mark":
                ax.plot([X(c["t"])], [Y(c["mv"])], "o", ms=4.2, mfc="white", mec=col, mew=1.3, zorder=12)
                if c.get("text"):
                    _lab(X(c["t"]) + c.get("dx", 0), Y(c["mv"]) + c.get("dy", 3), c["text"], col,
                           ha=c.get("ha", "center"), va="bottom" if c.get("dy", 3) >= 0 else "top")
            elif kind == "legend":
                if c.get("bottom"):
                    _lab(x0 + c.get("x", 2), y0 + c.get("y", 2), c["text"], col, ha="left", va="bottom", fs=6.5)
                else:
                    _lab(x0 + c.get("x", 2), y0 + h - c.get("y", 3), c["text"], col, ha="left", va="top", fs=6.5)
        x += w + gap
    if footer:
        ax.text(4, 2.2, footer, fontsize=6.4, color="#444", va="bottom")
    cv.save(path)
    return cv


# ---------------------------------------------------------------------------- laddergram

LEVEL = {"A": 3.0, "AV": 2.0, "V": 1.0, "base": 0.0}  # topo de cada faixa (em unidades de faixa)


def ladder(sig, path, lead, t0, t1, segs, blocks=(), dots=(), notes=(), row_h=30.0, tier_h=7.0, footer=None, scale=1.0,
           tier_labels=("A", "AV", "V")):
    """Traçado (1×) com diagrama em escada abaixo.
    segs: lista de (ta, ya, tb, yb, estilo) com y em unidades de faixa (3 = topo de A … 0 = base de V).
    blocks: lista de (t, y) onde desenhar a barra de bloqueio (⊥). dots: origens de impulso (t, y).
    notes: textos (t, y, texto)."""
    t, Ls = sig[0], sig[1]
    width = 10 + (t1 - t0) * MM_PER_S + 2
    lad_h = 3 * tier_h
    height = row_h + 8 + lad_h + 6 + (6 if footer else 0)
    cv = Canvas(width, height, scale=scale)
    ax = cv.ax
    yb = height - row_h / 2 - 3
    _cal(ax, 1.5, yb)
    cv.trace(t, Ls[lead], 10, yb, t0, t1, lead=lead)
    ly0 = height - row_h - 6 - lad_h  # base do diagrama
    ax.add_patch(Rectangle((0, 0), width, ly0 + lad_h + 2.5, fc="white", ec="none", zorder=0.5))
    X = lambda tv: 10 + (tv - t0) * MM_PER_S
    Y = lambda lv: ly0 + lv * tier_h
    for i, lab in enumerate(tier_labels):
        y_top = Y(3 - i)
        ax.plot([10, width - 2], [y_top, y_top], color="#90a4ae", lw=0.7, zorder=2)
        ax.text(5.5, y_top - tier_h / 2, lab, fontsize=7, fontweight="bold", color="#1b2a41", ha="center", va="center", zorder=3)
    ax.plot([10, width - 2], [Y(0), Y(0)], color="#90a4ae", lw=0.7, zorder=2)
    styles = {"n": dict(color="#1b2a41", lw=1.3), "r": dict(color=COL("red"), lw=1.3), "b": dict(color=COL("blue"), lw=1.3),
              "d": dict(color=COL("purple"), lw=1.2, ls=(0, (3, 1.5))), "g": dict(color=COL("green"), lw=1.3)}
    for ta, ya, tb, yb_, st in segs:
        ax.plot([X(ta), X(tb)], [Y(ya), Y(yb_)], zorder=5, solid_capstyle="round", **styles.get(st, styles["n"]))
    for tb_, yv in blocks:
        ax.plot([X(tb_) - 1.6, X(tb_) + 1.6], [Y(yv), Y(yv)], color=COL("red"), lw=1.8, zorder=6)
    for td, yd in dots:
        ax.plot([X(td)], [Y(yd)], "o", ms=3.6, color="#1b2a41", zorder=7)
    for tn, yn, txt in notes:
        ax.text(X(tn), Y(yn), txt, fontsize=6.2, color=COL("red"), ha="center", va="center", fontweight="bold", zorder=8,
                bbox=dict(boxstyle="round,pad=0.12", fc="white", ec="none", alpha=0.9))
    # guias verticais tênues ligando P e QRS do traçado ao diagrama
    if footer:
        ax.text(10, 2.0, footer, fontsize=6.3, color="#444", va="bottom")
    cv.save(path)
    return cv
