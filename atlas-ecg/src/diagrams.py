"""Diagramas esquemáticos (anatomia funcional, derivações, eixo, territórios, capa)."""
from __future__ import annotations

import math
import os
import sys

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.patches import Circle, Ellipse, FancyArrowPatch, FancyBboxPatch, Polygon, Rectangle, Wedge

sys.path.insert(0, os.path.dirname(__file__))
from ecg import patterns as P  # noqa: E402
from ecg.engine import Beat, normal, sinus_p, synth  # noqa: E402

plt.rcParams["svg.fonttype"] = "path"
plt.rcParams["font.family"] = ["Inter", "DejaVu Sans"]
OUT = os.path.join(os.path.dirname(__file__), "..", "build", "fig")
os.makedirs(OUT, exist_ok=True)
NAVY = "#1b2a41"
RED = "#c62828"
BLUE = "#1565c0"
GREEN = "#2e7d32"
ORANGE = "#ef6c00"
PURPLE = "#6a1b9a"
TEAL = "#00838f"
GREY = "#6b7a90"


def save(fig, name):
    fig.savefig(os.path.join(OUT, name + ".svg"), bbox_inches="tight", pad_inches=0.05)
    if os.environ.get("PREVIEW"):
        fig.savefig(os.path.join(os.environ["PREVIEW"], name + ".png"), dpi=110, bbox_inches="tight")
    plt.close(fig)


def arrow(ax, p0, p1, color=NAVY, lw=1.6, ms=10, style="-|>", ls="-"):
    ax.add_patch(FancyArrowPatch(p0, p1, arrowstyle=style, mutation_scale=ms, lw=lw, color=color, linestyle=ls))


# --------------------------------------------------------------------------------------------- conducao

def conduction():
    fig, ax = plt.subplots(figsize=(7.0, 5.6))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 82)
    ax.axis("off")
    # silhueta cardíaca esquemática
    heart = Polygon([(30, 70), (48, 74), (66, 71), (80, 60), (84, 44), (78, 26), (62, 10), (50, 4), (36, 12), (22, 28), (18, 46), (22, 62)],
                    closed=True, fc="#fdecea", ec="#d99a94", lw=2)
    ax.add_patch(heart)
    # câmaras
    ax.add_patch(Ellipse((34, 58), 22, 18, fc="#fff6f4", ec="#d99a94", lw=1.2))
    ax.add_patch(Ellipse((64, 60), 22, 16, fc="#fff6f4", ec="#d99a94", lw=1.2))
    ax.add_patch(Polygon([(24, 44), (47, 46), (48, 14), (36, 16)], closed=True, fc="#fff6f4", ec="#d99a94", lw=1.2))
    ax.add_patch(Polygon([(53, 46), (80, 44), (72, 22), (52, 8)], closed=True, fc="#fff6f4", ec="#d99a94", lw=1.2))
    for (x, y, t) in ((32, 61, "AD"), (66, 63, "AE"), (35, 30, "VD"), (66, 30, "VE")):
        ax.text(x, y, t, fontsize=10, color="#b0716b", ha="center", fontweight="bold")
    # nó sinusal, vias, nó AV
    ax.add_patch(Circle((27, 67), 2.2, fc=RED, ec="white", lw=1, zorder=5))
    ax.plot([27, 40, 49], [67, 58, 49], color=ORANGE, lw=2, ls="--", zorder=4)
    ax.plot([27, 52, 66], [67, 66, 62], color=ORANGE, lw=2, ls="--", zorder=4)
    ax.add_patch(Circle((49, 49), 2.0, fc=PURPLE, ec="white", lw=1, zorder=5))
    # His e ramos
    ax.plot([49, 50.5], [49, 42], color=BLUE, lw=3.5, zorder=4)
    ax.plot([50.5, 46, 40, 36], [42, 33, 24, 19], color=GREEN, lw=3, zorder=4)
    ax.plot([50.5, 56, 62], [42, 37, 34], color=TEAL, lw=3, zorder=4)
    ax.plot([56, 67, 74], [37, 42, 40], color=TEAL, lw=2.4, zorder=4)
    ax.plot([56, 60, 66], [37, 24, 16], color=TEAL, lw=2.4, zorder=4)
    rng = np.random.default_rng(1)
    for (x0, y0) in ((36, 19), (66, 16), (74, 40), (44, 28), (62, 26)):
        for _ in range(5):
            a = rng.uniform(0, 2 * np.pi)
            ax.plot([x0, x0 + 4 * math.cos(a)], [y0, y0 + 4 * math.sin(a)], color="#8d6e63", lw=0.8, zorder=3)
    lab = [
        ((27, 67), (4, 77), "Nó sinusal (sinoatrial)\nmarca-passo: 60–100/min", RED),
        ((40, 58), (2, 52), "Feixes internodais /\ncondução atrial", ORANGE),
        ((49, 49), (86, 76), "Nó atrioventricular\n(retardo fisiológico ≈ PR)", PURPLE),
        ((50.5, 44), (86, 64), "Feixe de His", BLUE),
        ((42, 28), (2, 20), "Ramo direito", GREEN),
        ((64, 41), (86, 50), "Fascículo anterossuperior\n(esquerdo)", TEAL),
        ((62, 22), (86, 34), "Fascículo posteroinferior\n(esquerdo)", TEAL),
        ((70, 14), (86, 14), "Rede de Purkinje\n(ativação endocárdio → epicárdio)", "#8d6e63"),
    ]
    for p, t, s, c in lab:
        ax.annotate(s, xy=p, xytext=t, fontsize=7.6, color=c, fontweight="bold", va="center",
                    arrowprops=dict(arrowstyle="-", color=c, lw=0.8, shrinkA=0, shrinkB=2))
    ax.text(50, 0.5, "Figura esquemática — proporções e trajetos simplificados", ha="center", fontsize=6.8, color=GREY, style="italic")
    save(fig, "sistema_conducao")


def action_potential():
    fig, axs = plt.subplots(2, 1, figsize=(7, 4.6), sharex=True, gridspec_kw=dict(height_ratios=[1.25, 1], hspace=0.22))
    t = np.linspace(0, 0.6, 1200)
    ap = np.full_like(t, -88.0)
    up = (t >= 0.08)
    ap[up] = 25 * np.exp(-(t[up] - 0.082) / 0.006) - 5 + (t[up] - 0.08 < 0.003) * 0
    ap = np.where((t >= 0.08) & (t < 0.083), -88 + (t - 0.08) / 0.003 * 118, ap)
    plateau = (t >= 0.083)
    ap[plateau] = 30 * np.exp(-(t[plateau] - 0.083) / 0.010) + 0 - 3 * (t[plateau] - 0.083) / 0.2
    rep = t >= 0.30
    ap[rep] = -88 + (ap[rep][0] + 88) / (1 + np.exp((t[rep] - 0.355) / 0.018))
    ax = axs[0]
    ax.plot(t, ap, color=RED, lw=2)
    for x, y, s in ((0.072, 10, "0"), (0.097, 22, "1"), (0.20, 8, "2"), (0.36, -40, "3"), (0.50, -82, "4")):
        ax.text(x, y, s, fontsize=10, fontweight="bold", color=NAVY, bbox=dict(boxstyle="circle,pad=0.2", fc="white", ec=NAVY, lw=0.8))
    ax.set_ylabel("mV", fontsize=8)
    ax.set_ylim(-100, 120)
    ax.set_yticks(range(-100, 41, 20))
    ax.text(0.60, 118, "Potencial de ação ventricular\n0: sódio (Na⁺) entra rápido → despolariza\n1: um pouco de potássio (K⁺) sai\n2: platô — cálcio (Ca²⁺) entra, potássio sai\n3: potássio (K⁺) sai → repolariza\n4: repouso (potássio mantém o negativo)",
            fontsize=7, va="top", ha="right", color=NAVY)
    ax.tick_params(labelsize=7)
    ax.spines[["top", "right"]].set_visible(False)
    b = [Beat(0.08, normal(), 1.0, -0.08, sinus_p())]
    tt, L, _ = synth(0.6, b)
    ax = axs[1]
    ax.plot(tt, L["II"], color="black", lw=1.6)
    ax.axvspan(0.08, 0.17, color=RED, alpha=0.08)
    ax.axvspan(0.17, 0.30, color=ORANGE, alpha=0.08)
    ax.axvspan(0.30, 0.45, color=GREEN, alpha=0.08)
    ax.text(0.125, -0.33, "QRS ≈ fase 0", ha="center", fontsize=7, color=RED, fontweight="bold")
    ax.text(0.235, -0.33, "ST ≈ fase 2", ha="center", fontsize=7, color=ORANGE, fontweight="bold")
    ax.text(0.375, -0.33, "T ≈ fase 3", ha="center", fontsize=7, color=GREEN, fontweight="bold")
    ax.set_ylim(-0.42, 1.3)
    ax.set_xlabel("tempo (s)", fontsize=8)
    ax.set_ylabel("mV (DII)", fontsize=8)
    ax.tick_params(labelsize=7)
    ax.spines[["top", "right"]].set_visible(False)
    save(fig, "potencial_acao")


def einthoven():
    fig, axs = plt.subplots(1, 2, figsize=(7.2, 3.6))
    for ax in axs:
        ax.set_xlim(-1.4, 1.4)
        ax.set_ylim(-1.75, 1.25)
        ax.set_aspect("equal")
        ax.axis("off")
    RA, LA, LL = (-1, 0.75), (1, 0.75), (0, -1.05)
    ax = axs[0]
    ax.add_patch(Polygon([RA, LA, LL], closed=True, fc="#eef3fa", ec=NAVY, lw=1))
    for p, s in ((RA, "BD (RA)"), (LA, "BE (LA)"), (LL, "PE (LL)")):
        ax.add_patch(Circle(p, 0.07, fc=NAVY))
        ax.text(p[0], p[1] + (0.17 if p[1] > 0 else -0.25), s, ha="center", fontsize=8, fontweight="bold", color=NAVY)
    arrow(ax, (RA[0] + 0.1, 0.83), (LA[0] - 0.1, 0.83), RED)
    ax.text(0, 0.95, "DI (0°): BE(+) − BD(−)", ha="center", fontsize=7.5, color=RED, fontweight="bold")
    arrow(ax, (-0.92, 0.6), (-0.08, -0.9), BLUE)
    ax.text(-1.0, -0.45, "DII (+60°)\nPE(+) − BD(−)", ha="center", fontsize=7.5, color=BLUE, fontweight="bold")
    arrow(ax, (0.92, 0.6), (0.08, -0.9), GREEN)
    ax.text(1.0, -0.45, "DIII (+120°)\nPE(+) − BE(−)", ha="center", fontsize=7.5, color=GREEN, fontweight="bold")
    ax.text(0, -1.62, "Lei de Einthoven: DII = DI + DIII", ha="center", fontsize=8, fontweight="bold")
    ax.set_title("Derivações bipolares (Einthoven)", fontsize=9, fontweight="bold", color=NAVY)
    ax = axs[1]
    ax.add_patch(Polygon([RA, LA, LL], closed=True, fc="#f7f7f7", ec="#b0b8c4", lw=0.8, ls="--"))
    c = (0, 0.15)
    for p, s, col in ((RA, "aVR (−150°)", PURPLE), (LA, "aVL (−30°)", ORANGE), (LL, "aVF (+90°)", TEAL)):
        arrow(ax, c, (p[0] * 0.92, c[1] + (p[1] - c[1]) * 0.92), col)
        ax.text(p[0] + (0.35 if p[1] < 0 else 0), p[1] + (0.17 if p[1] > 0 else -0.12), s, ha="center", fontsize=8, fontweight="bold", color=col)
    ax.add_patch(Circle(c, 0.05, fc=GREY))
    ax.text(0.08, 0.02, "terminal central\n(referência)", fontsize=6.5, color=GREY)
    ax.text(0, -1.62, "Goldberger: polo + no membro indicado", ha="center", fontsize=8, fontweight="bold")
    ax.set_title("Derivações aumentadas (unipolares)", fontsize=9, fontweight="bold", color=NAVY)
    save(fig, "einthoven")


def hexaxial(name="hexaxial", highlight=None, ranges=True, size=5.2, title=None):
    fig, ax = plt.subplots(figsize=(size, size))
    ax.set_xlim(-1.45, 1.45)
    ax.set_ylim(-1.45, 1.45)
    ax.set_aspect("equal")
    ax.axis("off")
    # convenção ECG: 0° à direita (esquerda do paciente), +90° para baixo
    def pt(a, r=1.0):
        return (r * math.cos(math.radians(a)), -r * math.sin(math.radians(a)))
    if ranges:
        for a0, a1, col, lab, la in ((-30, 90, "#c8e6c9", "Normal\n−30° a +90°", 30), (90, 180, "#ffe0b2", "Desvio\npara a direita\n+90° a +180°", 135),
                                     (-90, -30, "#bbdefb", "Desvio para\na esquerda\n−30° a −90°", -60), (-180, -90, "#ffcdd2", "Eixo extremo\n(\"terra de\nninguém\")\n−90° a ±180°", -135)):
            ax.add_patch(Wedge((0, 0), 1.0, -a1, -a0, fc=col, ec="none", alpha=0.9))
            x, y = pt(la, 0.6)
            ax.text(x, y, lab, ha="center", va="center", fontsize=6.6, color=NAVY, fontweight="bold")
    ax.add_patch(Circle((0, 0), 1.0, fc="none", ec=NAVY, lw=1))
    leads = {"DI": 0, "DII": 60, "DIII": 120, "aVR": -150, "aVL": -30, "aVF": 90}
    for nm, a in leads.items():
        x0, y0 = pt(a + 180, 1.0)
        x1, y1 = pt(a, 1.0)
        ax.plot([x0, x1], [y0, y1], color="#90a4ae", lw=0.8, ls="--")
        ax.add_patch(Circle((x1, y1), 0.025, fc=RED))
        xt, yt = pt(a, 1.2)
        ax.text(xt, yt, f"{nm}\n{'+' if a > 0 else ''}{a}°", ha="center", va="center", fontsize=7.6, fontweight="bold", color=NAVY)
        xn, yn = pt(a + 180, 1.08)
        ax.text(xn, yn, "−", ha="center", va="center", fontsize=8, color=GREY)
    for a in (180, -90):
        xt, yt = pt(a, 1.2)
        ax.text(xt, yt, "±180°" if a == 180 else "−90°", ha="center", va="center", fontsize=7, color=GREY)
    if highlight is not None:
        for a, col in highlight:
            x1, y1 = pt(a, 0.95)
            arrow(ax, (0, 0), (x1, y1), col, lw=2.4, ms=14)
    if title:
        ax.set_title(title, fontsize=9.5, fontweight="bold", color=NAVY)
    save(fig, name)


def axis_examples():
    angles = [0, 60, 90, 120, -30, -60, 180, -120]
    labs = ["0°", "+60°", "+90°", "+120°", "−30°", "−60°", "±180°", "−120°"]
    fig, axs = plt.subplots(2, 4, figsize=(7.4, 4.0))
    for ax, a, l in zip(axs.flat, angles, labs):
        ax.set_xlim(-1.35, 1.35)
        ax.set_ylim(-1.35, 1.35)
        ax.set_aspect("equal")
        ax.axis("off")
        col = GREEN if -30 <= a <= 90 else (BLUE if -90 <= a < -30 else (ORANGE if 90 < a <= 180 else RED))
        ax.add_patch(Circle((0, 0), 1, fc="#f6f8fb", ec="#b0bec5"))
        for ang in (0, 60, 120, -150, -30, 90):
            x, y = math.cos(math.radians(ang)), -math.sin(math.radians(ang))
            ax.plot([-x, x], [-y, y], color="#cfd8dc", lw=0.6)
        x, y = math.cos(math.radians(a)) * 0.92, -math.sin(math.radians(a)) * 0.92
        arrow(ax, (0, 0), (x, y), col, lw=2.2, ms=12)
        cls = "normal" if -30 <= a <= 90 else ("desvio E" if -90 <= a < -30 else ("desvio D" if 90 < a <= 180 else "extremo"))
        ax.set_title(f"{l}  ·  {cls}", fontsize=8, fontweight="bold", color=col)
        ax.text(1.12, 0, "DI", fontsize=6, va="center", color=GREY)
        ax.text(0, -1.25, "aVF", fontsize=6, ha="center", color=GREY)
    save(fig, "eixo_exemplos")


def quadrants():
    fig, ax = plt.subplots(figsize=(6.6, 4.4))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 72)
    ax.axis("off")
    cells = [((26, 38), "DI +  /  aVF +", "Eixo normal\n(0° a +90°)", "#c8e6c9", (1, 1)),
             ((63, 38), "DI −  /  aVF +", "Desvio para a direita\n(+90° a +180°)", "#ffe0b2", (-1, 1)),
             ((26, 2), "DI +  /  aVF −", "Olhar DII: positivo → normal\n(0° a −30°); negativo →\ndesvio E (−30° a −90°)", "#bbdefb", (1, -1)),
             ((63, 2), "DI −  /  aVF −", "Eixo extremo\n(−90° a ±180°)", "#ffcdd2", (-1, -1))]

    def mini(x, y, sgn):
        t = np.linspace(0, 1, 60)
        q = np.exp(-((t - 0.5) / 0.09) ** 2) * 7 * sgn
        ax.plot(x + t * 9, y + q, color="black", lw=1.4)
    for (x, y), head, body, col, (s1, s2) in cells:
        ax.add_patch(FancyBboxPatch((x, y), 35, 32, boxstyle="round,pad=0.6", fc=col, ec=NAVY, lw=0.8))
        ax.text(x + 17.5, y + 28.5, head, ha="center", fontsize=8.5, fontweight="bold", color=NAVY)
        mini(x + 4, y + 18.5, s1)
        mini(x + 21, y + 18.5, s2)
        ax.text(x + 2.5, y + 25, "DI", ha="center", fontsize=6.5, color=GREY)
        ax.text(x + 19.5, y + 25, "aVF", ha="center", fontsize=6.5, color=GREY)
        ax.text(x + 17.5, y + 4.8, body, ha="center", va="center", fontsize=6.6, color=NAVY)
    ax.text(10, 54, "aVF\npositivo", fontsize=8, ha="center", color=NAVY, fontweight="bold")
    ax.text(10, 18, "aVF\nnegativo", fontsize=8, ha="center", color=NAVY, fontweight="bold")
    ax.text(43, 71, "DI positivo", ha="center", fontsize=8, fontweight="bold", color=NAVY)
    ax.text(80, 71, "DI negativo", ha="center", fontsize=8, fontweight="bold", color=NAVY)
    # reorganizar: linhas = aVF; colunas = DI
    save(fig, "eixo_quadrantes")


def torso():
    fig, ax = plt.subplots(figsize=(6.4, 5.8))
    ax.set_xlim(-60, 60)
    ax.set_ylim(-48, 55)
    ax.set_aspect("equal")
    ax.axis("off")
    body = Polygon([(-34, 52), (-46, 40), (-50, 0), (-46, -45), (46, -45), (50, 0), (46, 40), (34, 52)], closed=True, fc="#fbf3ee", ec="#c7a89a", lw=1.5)
    ax.add_patch(body)
    ax.add_patch(Rectangle((-3.5, -8), 7, 52, fc="#efe2da", ec="#c7a89a", lw=1))
    ax.text(0, 46, "esterno", ha="center", fontsize=6.5, color="#8d6e63")
    for i, y in enumerate([36, 28, 20, 12, 4, -4]):
        ax.plot([-44, -4], [y + 3, y], color="#e0cfc6", lw=1)
        ax.plot([4, 44], [y, y + 3], color="#e0cfc6", lw=1)
        if i >= 2:
            ax.text(-46, y + 2, f"{i + 2}º EIC" if False else "", fontsize=5)
    for y, lab in ((23.5, "4º EIC"), (16, "5º EIC")):
        ax.text(-52, y, lab, fontsize=6.5, color=GREY, ha="right")
        ax.plot([-50, -44], [y, y + 0.5], color=GREY, lw=0.6)
    for x, lab in ((19, "LHC"), (31, "LAA"), (43, "LAM")):
        ax.plot([x, x], [-40, 40], color="#90a4ae", lw=0.7, ls=":")
        ax.text(x, -43, lab, ha="center", fontsize=6.5, color=GREY)
    pos = {"V1": (-6, 24), "V2": (6, 24), "V3": (12.5, 19.5), "V4": (19, 15.5), "V5": (31, 15.5), "V6": (43, 15.5)}
    for k, (x, y) in pos.items():
        ax.add_patch(Circle((x, y), 2.6, fc=RED, ec="white", lw=1.2, zorder=5))
        ax.text(x, y - 6, k, ha="center", fontsize=8, fontweight="bold", color=RED)
    for k, (x, y) in {"V3R": (-12.5, 19.5), "V4R": (-19, 15.5)}.items():
        ax.add_patch(Circle((x, y), 2.4, fc="white", ec=BLUE, lw=1.6, zorder=5))
        ax.text(x, y - 6, k, ha="center", fontsize=7.5, fontweight="bold", color=BLUE)
    notes = ("V1: 4º EIC, borda esternal direita\nV2: 4º EIC, borda esternal esquerda\nV3: entre V2 e V4\nV4: 5º EIC, linha hemiclavicular\n"
             "V5: linha axilar anterior, nível de V4\nV6: linha axilar média, nível de V4\nV3R/V4R: espelho à direita (VD)\nV7–V9: dorso, nível de V6\n(axilar posterior, ponta da escápula,\nparavertebral)")
    ax.text(-58, -8, notes, fontsize=6.4, va="top", color=NAVY, bbox=dict(boxstyle="round,pad=0.4", fc="white", ec="#c9d3e0"))
    ax.text(30, 50, "Eletrodos dos membros:\nBD (vermelho), BE (amarelo),\nPE (verde), PD (preto/terra)*", fontsize=6.4, color=NAVY, ha="center",
            bbox=dict(boxstyle="round,pad=0.3", fc="white", ec="#c9d3e0"))
    ax.text(0, -50, "*Padrão de cores mais usado (IEC). Figura esquemática.", ha="center", fontsize=6, color=GREY, style="italic")
    save(fig, "eletrodos_precordiais")


def horizontal_plane():
    from ecg.engine import PRECORDIAL
    fig, ax = plt.subplots(figsize=(5.4, 4.6))
    ax.set_xlim(-1.5, 1.5)
    ax.set_ylim(-1.35, 1.35)
    ax.set_aspect("equal")
    ax.axis("off")
    ax.add_patch(Ellipse((0, 0), 2.6, 2.1, fc="#f6f8fb", ec="#b0bec5", lw=1))
    ax.add_patch(Ellipse((0.2, 0.05), 0.75, 0.6, angle=-30, fc="#fdecea", ec="#d99a94", lw=1.2))
    ax.text(0.2, 0.05, "coração", ha="center", va="center", fontsize=6.5, color="#b0716b")
    for k, (v, g) in PRECORDIAL.items():
        # x paciente esquerda → direita do desenho (visto de cima, paciente de frente para baixo)
        x, z = v[0], v[2]
        n = math.hypot(x, z)
        X, Y = x / n, z / n  # convenção tomográfica: anterior acima, direita do paciente à esquerda
        col = RED if k in ("V1", "V2", "V3", "V4", "V5", "V6") else (BLUE if "R" in k else PURPLE)
        arrow(ax, (0.2, 0.05), (0.2 + X * 1.05, 0.05 + Y * 0.95), col, lw=1.2, ms=8)
        ax.text(0.2 + X * 1.25, 0.05 + Y * 1.12, k, ha="center", va="center", fontsize=7.5, fontweight="bold", color=col)
    ax.text(0, 1.25, "ANTERIOR", ha="center", fontsize=7, color=GREY)
    ax.text(0, -1.3, "POSTERIOR (visão a partir dos pés)", ha="center", fontsize=7, color=GREY)
    ax.text(-1.45, 0, "DIREITA", rotation=90, va="center", fontsize=7, color=GREY)
    ax.text(1.45, 0, "ESQUERDA", rotation=-90, va="center", fontsize=7, color=GREY)
    save(fig, "plano_horizontal")


def territories():
    fig, ax = plt.subplots(figsize=(7.2, 3.6))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 50)
    ax.axis("off")
    grid = [["I", "aVR", "V1", "V4"], ["II", "aVL", "V2", "V5"], ["III", "aVF", "V3", "V6"]]
    terr = {"I": ("Lateral alta", ORANGE), "aVL": ("Lateral alta", ORANGE), "V5": ("Lateral baixa", "#f57c00"), "V6": ("Lateral baixa", "#f57c00"),
            "II": ("Inferior", BLUE), "III": ("Inferior", BLUE), "aVF": ("Inferior", BLUE), "V1": ("Septal", GREEN), "V2": ("Septal", GREEN),
            "V3": ("Anterior", RED), "V4": ("Anterior", RED), "aVR": ("Cavidade / base (aVR)", GREY)}
    for r, row in enumerate(grid):
        for c, ld in enumerate(row):
            lab, col = terr[ld]
            x, y = 2 + c * 16, 34 - r * 15
            ax.add_patch(FancyBboxPatch((x, y), 14, 12, boxstyle="round,pad=0.4", fc=col, ec="white", alpha=0.85))
            ax.text(x + 7, y + 7.6, ld, ha="center", fontsize=11, fontweight="bold", color="white")
            ax.text(x + 7, y + 2.8, lab, ha="center", fontsize=5.8, color="white", fontweight="bold")
    txt = ("Correlação usual (aproximada):\n\n"
           "• Inferior (DII, DIII, aVF): CD (≈80–90%) ou Cx\n"
           "• Septal / anterior (V1–V4): DA\n"
           "• Lateral alta (DI, aVL): Cx ou diagonal\n"
           "• Lateral baixa (V5–V6): DA, Cx ou CD\n"
           "• Posterior (infra V1–V3; supra V7–V9): Cx ou CD\n"
           "• VD (V3R–V4R; V1): CD proximal\n\n"
           "Limitações: dominância, variantes\nanatômicas, doença multiarterial,\ncirurgia prévia e infartos prévios\nalteram a correlação. O ECG localiza\no território, não a artéria.")
    ax.text(68, 48, txt, fontsize=6.7, va="top", color=NAVY, bbox=dict(boxstyle="round,pad=0.5", fc="#f6f8fb", ec="#c9d3e0"))
    save(fig, "territorios")


def depolarization_vectors():
    fig, axs = plt.subplots(1, 2, figsize=(7.2, 3.3), gridspec_kw=dict(width_ratios=[1.2, 1]))
    ax = axs[0]
    ax.set_xlim(-1.4, 1.4)
    ax.set_ylim(-1.2, 1.2)
    ax.set_aspect("equal")
    ax.axis("off")
    ax.add_patch(Ellipse((0.1, 0), 1.8, 1.4, angle=-20, fc="#fdecea", ec="#d99a94"))
    ax.text(-0.55, 0.45, "VD", fontsize=8, color="#b0716b")
    ax.text(0.6, -0.1, "VE", fontsize=8, color="#b0716b")
    arrow(ax, (0, 0), (-0.45, -0.35), GREEN, lw=2)
    ax.text(-0.75, -0.55, "1 septal\n(E→D, anterior)", fontsize=6.5, color=GREEN, ha="center")
    arrow(ax, (0, 0), (0.95, -0.15), RED, lw=2.6)
    ax.text(1.05, -0.4, "2 paredes livres\n(VE predomina)", fontsize=6.5, color=RED, ha="center")
    arrow(ax, (0, 0), (0.25, 0.75), BLUE, lw=2)
    ax.text(0.35, 0.95, "3 basal/terminal\n(posterossuperior)", fontsize=6.5, color=BLUE, ha="center")
    ax.text(-1.2, -1.15, "V1 (anterior-direita)", fontsize=6.5, color=GREY)
    ax.text(0.7, 1.05, "", fontsize=6.5)
    ax.set_title("Sequência vetorial (plano horizontal, esquemático)", fontsize=8, fontweight="bold", color=NAVY)
    ax = axs[1]
    b = [Beat(0.25, normal(), 1.0, None, None)]
    tt, L, _ = synth(0.55, b)
    m = (tt > 0.20) & (tt < 0.40)
    for i, ld in enumerate(("V1", "V3", "V6")):
        ax.plot(tt[m] * 25 + i * 6, L[ld][m] * 10, color="black", lw=1.5)
        ax.text(5.5 + i * 6, -18, ld, ha="center", fontsize=8, fontweight="bold")
    ax.set_xlim(3, 23)
    ax.set_ylim(-20, 17)
    ax.axis("off")
    ax.set_title("Resultado nas precordiais", fontsize=8, fontweight="bold", color=NAVY)
    save(fig, "vetores_qrs")


def cover_art():
    fig = plt.figure(figsize=(8.27, 4.2))
    ax = fig.add_axes([0, 0, 1, 1])
    ax.set_xlim(0, 10)
    ax.set_ylim(-1.2, 2.2)
    ax.axis("off")
    for x in np.arange(0, 10.01, 0.2):
        ax.plot([x, x], [-1.2, 2.2], color="#ffffff", lw=0.25 if round(x * 5) % 5 else 0.6, alpha=0.18)
    for y in np.arange(-1.2, 2.21, 0.2):
        ax.plot([0, 10], [y, y], color="#ffffff", lw=0.25 if round(y * 5) % 5 else 0.6, alpha=0.18)
    b = []
    tq = 0.45
    morphs = [normal(), normal(), P.stemi_anterior(), normal(), P.rbbb(), normal()]
    i = 0
    while tq < 10:
        b.append(Beat(tq, morphs[i % len(morphs)], 0.9, tq - 0.16, sinus_p()))
        tq += 0.9
        i += 1
    tt, L, _ = synth(10, b)
    ax.plot(tt, L["V3"] * 0.9 + 0.2, color="#ff8a80", lw=2.2, solid_capstyle="round")
    fig.savefig(os.path.join(OUT, "capa_ecg.svg"), transparent=True)
    plt.close(fig)


def main():
    conduction()
    action_potential()
    einthoven()
    hexaxial()
    hexaxial("hexaxial_exemplo", highlight=[(60, GREEN), (-60, BLUE), (120, ORANGE)], ranges=False, size=4.2, title="Exemplos: +60° (normal), −60° (BDAS), +120° (desvio D)")
    axis_examples()
    quadrants()
    torso()
    horizontal_plane()
    territories()
    depolarization_vectors()
    cover_art()
    print("diagramas ok")


if __name__ == "__main__":
    main()
