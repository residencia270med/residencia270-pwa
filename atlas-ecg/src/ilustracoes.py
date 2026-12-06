"""Ilustrações didáticas originais do MEDCORE (SVG desenhado à mão, sem imagens de terceiros).

Coração em corte de quatro câmaras com o sistema de condução, sequência da ativação com o traçado
se formando, célula com cargas, analogia da ambulância, silhueta com eletrodos, nomenclatura do QRS e
potencial de ação com o movimento dos íons. Todas as figuras são ESQUEMÁTICAS: proporções simplificadas.
"""
from __future__ import annotations

import math
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "build", "fig")
FONT = "Inter, 'DejaVu Sans', sans-serif"
NAVY, RED, BLUE, GOLD, GREY = "#1b2a41", "#c62828", "#1f5fae", "#f2b705", "#5b6878"

# ---------------------------------------------------------------- coração (sistema de coordenadas 0..420 × 0..440)
# vista frontal em corte de quatro câmaras: átrios em cima (paredes finas), ventrículos embaixo; ápice para a esquerda do
# paciente (direita da figura); parede do VE mais grossa que a do VD.
OUTER = ("M108,96 C78,104 60,140 62,182 C64,224 80,254 108,284 C150,328 230,382 318,414 "
         "C336,420 352,410 358,392 C376,334 384,280 378,232 C372,180 358,140 332,108 C302,86 148,84 108,96 Z")
RA = "M80,130 C70,160 74,190 92,206 L186,208 C192,180 190,140 176,116 C156,98 94,102 80,130 Z"
LA = "M202,116 C196,140 198,176 206,204 L346,200 C358,170 354,134 338,114 C312,98 222,98 202,116 Z"
RV = "M84,226 L192,228 C196,272 208,318 228,354 C196,344 148,318 116,288 C94,268 84,250 84,226 Z"
LV = "M228,228 L346,222 C358,262 356,322 336,372 C328,392 312,396 300,386 C268,352 240,302 228,228 Z"
AV_Y = 217

REG = {
    "atrios": "M30,40 L400,40 L400,214 L30,214 Z",
    "septo": "M190,222 L232,222 L240,320 L226,352 L206,330 Z",
    "corpo": "M30,250 L400,250 L400,440 L30,440 Z",
    "ventriculos": "M30,214 L400,214 L400,440 L30,440 Z",
}
RESTO = "#f1dcd7"


def _defs(uid):
    return f"""<defs>
<radialGradient id="myo{uid}" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#e88a7c"/><stop offset=".55" stop-color="#cc4f43"/><stop offset="1" stop-color="#972c25"/></radialGradient>
<radialGradient id="cav{uid}" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#fff5f2"/><stop offset="1" stop-color="#f4d3cb"/></radialGradient>
<clipPath id="clip{uid}"><path d="{OUTER}"/></clipPath>
<marker id="ah{uid}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0,0 L10,5 L0,10 Z" fill="{NAVY}"/></marker>
</defs>"""


def coracao(uid="h", ativo=(), repol=(), conducao=True, vasos=True, brilho=(), repouso=False, rotulos=True):
    """<g> do coração. ativo: regiões despolarizadas (vermelho vivo); repol: voltando ao repouso (azul);
    repouso=True pinta o músculo em tom claro (para a sequência de ativação); brilho: partes acesas da condução."""
    s = []
    if vasos:
        s.append('<path d="M120,104 L120,26" stroke="#4d68a8" stroke-width="32" fill="none"/>')
        s.append('<path d="M120,104 L120,26" stroke="#8aa2d6" stroke-width="10" fill="none" opacity=".7"/>')
        s.append('<path d="M232,112 C228,72 236,44 266,36 C300,28 326,46 330,86" stroke="#b9332c" stroke-width="30" fill="none"/>')
        s.append('<path d="M232,112 C228,72 236,44 266,36 C300,28 326,46 330,86" stroke="#ec7a6f" stroke-width="9" fill="none" opacity=".7"/>')
        s.append('<path d="M262,112 C270,88 284,74 304,66" stroke="#4d68a8" stroke-width="24" fill="none"/>')
        s.append('<path d="M262,112 C270,88 284,74 304,66" stroke="#8aa2d6" stroke-width="7" fill="none" opacity=".7"/>')
        s.append(f'<text x="120" y="16" font-size="11" text-anchor="middle" fill="{GREY}">veia cava superior</text>')
        for t, x0, y0, x1, y1 in (("aorta", 336, 52, 372, 40), ("artéria pulmonar", 300, 70, 372, 76)):
            s.append(f'<path d="M{x0},{y0} L{x1},{y1}" stroke="{GREY}" stroke-width=".8"/>'
                     f'<text x="{x1+3}" y="{y1+4}" font-size="11" fill="{GREY}">{t}</text>')
    base = RESTO if repouso else f"url(#myo{uid})"
    s.append(f'<path d="{OUTER}" fill="{base}"/>')
    for r in ativo:
        s.append(f'<path d="{REG[r]}" fill="#e03a33" clip-path="url(#clip{uid})"/>')
    for r in repol:
        s.append(f'<path d="{REG[r]}" fill="#6b9be0" clip-path="url(#clip{uid})"/>')
    s.append(f'<path d="{OUTER}" fill="none" stroke="#7a1f1a" stroke-width="2"/>')
    for p in (RA, LA, RV, LV):
        s.append(f'<path d="{p}" fill="#fbe8e3" stroke="#9b3a33" stroke-width="1.2"/>')
    s.append(f'<path d="M86,{AV_Y} L186,{AV_Y+2}" stroke="#fbf3ee" stroke-width="4" stroke-dasharray="9 5"/>')
    s.append(f'<path d="M208,{AV_Y+1} L344,{AV_Y-4}" stroke="#fbf3ee" stroke-width="4" stroke-dasharray="9 5"/>')
    if rotulos:
        for t, x, y in (("AD", 106, 192), ("AE", 290, 160), ("VD", 140, 268), ("VE", 296, 300)):
            s.append(f'<text x="{x}" y="{y}" font-size="17" font-weight="700" text-anchor="middle" fill="#b0544b">{t}</text>')
    if conducao:
        s.append(conducao_svg(brilho))
    return "\n".join(s)


SA, AVN = (122, 106), (194, 212)


def conducao_svg(brilho=()):
    on = lambda k: (k in brilho) or not brilho
    c = lambda k: GOLD if on(k) else "#e2cf8e"
    w = lambda k, x: x * (1.45 if k in brilho else 1)
    s = []
    for d in ("M130,110 C160,140 178,178 192,208", "M124,114 C130,154 150,190 190,210", "M116,114 C92,150 120,196 188,212"):
        s.append(f'<path d="{d}" stroke="{c("internodal")}" stroke-width="{w("internodal", 2.4)}" stroke-dasharray="6 3" fill="none"/>')
    s.append(f'<path d="M134,104 C180,92 230,96 262,120" stroke="{c("bachmann")}" stroke-width="{w("bachmann", 2.6)}" stroke-dasharray="6 3" fill="none"/>')
    s.append(f'<path d="M194,212 L208,238" stroke="#8a6200" stroke-width="{w("his", 8)}" stroke-linecap="round"/>')
    s.append(f'<path d="M194,212 L208,238" stroke="{c("his")}" stroke-width="{w("his", 5.5)}" stroke-linecap="round"/>')
    ramos = ("M208,238 C204,270 208,304 216,334 C190,324 160,306 132,288",
             "M208,238 C216,242 222,244 228,248", "M228,248 C258,238 296,236 336,246", "M228,248 C238,292 256,330 290,366")
    for d in ramos:
        s.append(f'<path d="{d}" stroke="#8a6200" stroke-width="{w("ramos", 5.4)}" fill="none" stroke-linecap="round"/>')
        s.append(f'<path d="{d}" stroke="{c("ramos")}" stroke-width="{w("ramos", 3.4)}" fill="none" stroke-linecap="round"/>')
    pk = ("M290,366 l14,8 m-14,-8 l-2,16 m2,-16 l16,-6", "M336,246 l10,12 m-10,-12 l12,2", "M216,334 l-2,16 m2,-16 l12,8",
          "M132,288 l-12,0 m12,0 l-4,14", "M270,330 l16,4", "M246,300 l-12,8", "M318,300 l16,0", "M300,270 l14,-4", "M170,312 l-6,12")
    for d in pk:
        s.append(f'<path d="{d}" stroke="{c("purkinje")}" stroke-width="{w("purkinje", 1.8)}" fill="none" stroke-linecap="round"/>')
    for (x, y), k, rx in ((SA, "sinusal", 12), (AVN, "av", 10)):
        if k in brilho:
            s.append(f'<circle cx="{x}" cy="{y}" r="{rx+9}" fill="#ffe58a" opacity=".55"/>')
        s.append(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{rx*.7:.1f}" fill="{c(k)}" stroke="#8a6200" stroke-width="1.6"/>')
    return "\n".join(s)


def svg(w, h, body, uid="h"):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" font-family="{FONT}">'
            f'{_defs(uid)}<rect width="{w}" height="{h}" fill="white"/>{body}</svg>')


def label(x, y, tx, ty, txt, sub="", anchor="start", color=NAVY):
    s = f'<path d="M{x},{y} L{tx},{ty}" stroke="{color}" stroke-width=".9" fill="none"/><circle cx="{x}" cy="{y}" r="2.2" fill="{color}"/>'
    dx = 4 if anchor == "start" else -4
    s += f'<text x="{tx+dx}" y="{ty+4}" font-size="12.5" font-weight="700" text-anchor="{anchor}" fill="{color}">{txt}</text>'
    if sub:
        for i, line in enumerate(sub.split("\n")):
            s += f'<text x="{tx+dx}" y="{ty+19+i*13}" font-size="10.5" text-anchor="{anchor}" fill="{GREY}">{line}</text>'
    return s


def fig_coracao_conducao():
    body = f'<g transform="translate(250,40)">{coracao("c")}</g>'
    X, Y = 250, 40
    P = lambda x, y: (x + X, y + Y)
    L = [
        (*P(*SA), 200, 70, "Nó sinusal", "o marca-passo natural:\ndispara sozinho, 50–99 vezes/min", "end"),
        (*P(150, 160), 200, 160, "Vias internodais", "levam o estímulo pelo\nátrio direito até o nó AV", "end"),
        (*P(*AVN), 200, 245, "Nó atrioventricular (AV)", "o “porteiro”: segura o estímulo\num instante (segmento PR)", "end"),
        (*P(202, 228), 200, 330, "Feixe de His", "a única ponte elétrica\nentre átrios e ventrículos", "end"),
        (*P(170, 306), 200, 420, "Ramo direito", "desce pelo septo e chega\nao VD pela banda moderadora", "end"),
        (*P(210, 96), 800, 140, "Feixe de Bachmann", "leva o estímulo\nao átrio esquerdo", "start"),
        (*P(300, 240), 800, 215, "Fascículo anterossuperior", "do ramo esquerdo", "start"),
        (*P(262, 330), 800, 300, "Fascículo posteroinferior", "do ramo esquerdo", "start"),
        (*P(318, 300), 800, 380, "Rede de Purkinje", "espalha o estímulo por dentro\ndas paredes, de dentro para fora", "start"),
    ]
    for x, y, tx, ty, t, sub, a in L:
        body += label(x, y, tx, ty, t, sub, a)
    body += (f'<g transform="translate(290,500)"><rect width="420" height="40" rx="8" fill="#fff8e1" stroke="{GOLD}"/>'
             f'<text x="210" y="17" font-size="11.5" text-anchor="middle" fill="{NAVY}" font-weight="700">Nos nós, a condução é lenta: dá tempo de os átrios esvaziarem.</text>'
             f'<text x="210" y="32" font-size="11.5" text-anchor="middle" fill="{NAVY}" font-weight="700">No His-Purkinje, é muito rápida: os dois ventrículos contraem juntos.</text></g>')
    return svg(1040, 552, body, "c")


# ---------------------------------------------------------------- mini-ECG para a sequência
def _beat(t):
    g = lambda m, s, a: a * math.exp(-((t - m) / s) ** 2 / 2)
    return (g(0.10, 0.022, 0.13) + g(0.215, 0.006, -0.10) + g(0.24, 0.009, 1.0) + g(0.265, 0.007, -0.22)
            + g(0.48, 0.045, 0.30))


EVENTOS = [  # (título, frase, ativas, repol, condução acesa, vetor, trecho destacado (s), até onde o traço já foi)
    ("1 · Onda P", "O nó sinusal dispara e a ativação\nse espalha pelos dois átrios", ("atrios",), (), ("sinusal", "internodal", "bachmann"), (136, 124, 236, 186), (0.05, 0.155), 0.155),
    ("2 · Segmento PR", "O nó AV segura o estímulo:\nnenhuma massa grande se ativa", ("atrios",), (), ("av", "his"), None, (0.155, 0.205), 0.205),
    ("3 · Onda q", "O septo se ativa primeiro,\nda esquerda para a direita", ("septo",), (), ("ramos",), (246, 286, 192, 280), (0.205, 0.225), 0.225),
    ("4 · Onda R", "Ápice e paredes: o ventrículo\nesquerdo, mais grosso, manda no vetor", ("septo", "corpo"), (), ("ramos", "purkinje"), (226, 262, 316, 380), (0.225, 0.252), 0.252),
    ("5 · Onda s", "Por último, as bases dos\nventrículos, de baixo para cima", ("ventriculos",), (), (), (300, 262, 290, 214), (0.252, 0.28), 0.28),
    ("6 · Segmento ST", "Ventrículos todos ativados: sem\ndiferença de carga, linha reta", ("ventriculos",), (), (), None, (0.28, 0.40), 0.40),
    ("7 · Onda T", "Os ventrículos voltam ao\nrepouso (repolarização)", (), ("ventriculos",), (), (226, 262, 316, 380), (0.40, 0.58), 0.58),
    ("8 · Linha de base", "Tudo em repouso, pronto\npara o próximo batimento", (), (), (), None, (0.58, 0.70), 0.70),
]


def fig_ativacao_sequencia():
    cw, ch = 250, 330
    body = ""
    for i, (tit, frase, at, rp, br, vec, (h0, h1), ate) in enumerate(EVENTOS):
        x0, y0 = (i % 4) * cw, (i // 4) * ch
        uid = f"s{i}"
        g = f'<g transform="translate({x0+27},{y0}) scale(.45)">{coracao(uid, ativo=at, repol=rp, brilho=br or ("_",), vasos=False, repouso=True, rotulos=False)}'
        if vec:
            g += f'<path d="M{vec[0]},{vec[1]} L{vec[2]},{vec[3]}" stroke="{NAVY}" stroke-width="9" marker-end="url(#ah{uid})"/>'
        g += "</g>"
        body += f'<g>{_defs(uid)}</g>' + g
        body += f'<text x="{x0+12}" y="{y0+22}" font-size="15" font-weight="800" fill="{RED}">{tit}</text>'
        # traçado
        px = lambda t: x0 + 22 + t / 0.70 * (cw - 40)
        py = lambda v: y0 + 292 - v * 52
        pts = [(px(k / 1000), py(_beat(k / 1000))) for k in range(0, 701)]
        full = "M" + " L".join(f"{a:.1f},{b:.1f}" for a, b in pts)
        done = "M" + " L".join(f"{a:.1f},{b:.1f}" for a, b in pts[:int(ate * 1000) + 1])
        hi = "M" + " L".join(f"{a:.1f},{b:.1f}" for a, b in pts[int(h0 * 1000):int(h1 * 1000) + 1])
        body += f'<rect x="{x0+16}" y="{y0+228}" width="{cw-28}" height="84" rx="6" fill="#fdf3f1" stroke="#f0c9c2"/>'
        body += f'<path d="{full}" stroke="#d8d8d8" stroke-width="1.4" fill="none" stroke-dasharray="3 3"/>'
        body += f'<path d="{done}" stroke="#222" stroke-width="1.8" fill="none"/>'
        body += f'<path d="{hi}" stroke="{RED}" stroke-width="3.4" fill="none" stroke-linecap="round"/>'
        for j, line in enumerate(frase.split("\n")):
            body += f'<text x="{x0+cw/2}" y="{y0+202+j*14}" font-size="11.5" text-anchor="middle" fill="{NAVY}">{line}</text>'
    body += (f'<text x="12" y="{2*ch+16}" font-size="11.5" fill="{GREY}">Rosa-claro = músculo em repouso · vermelho = ativado (despolarizado) · azul = voltando ao repouso · seta = vetor do momento.</text>'
             f'<text x="12" y="{2*ch+32}" font-size="11.5" fill="{GREY}">Embaixo de cada coração, o traçado de DII se formando; em vermelho, o trecho desenhado naquele instante.</text>')
    return svg(4 * cw, 2 * ch + 40, body, "x")



# ---------------------------------------------------------------- célula com cargas
def _celula(x, y, w, frente, estado, seta):
    """estado: 'repouso' | 'despol' | 'cheia' | 'repol'. frente: fração da célula já alterada (0..1)."""
    h = 54
    s = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="27" fill="#fff" stroke="{NAVY}" stroke-width="1.6"/>']
    xf = x + w * frente
    if estado in ("despol", "cheia", "repol"):
        cor = "#fde2df" if estado != "repol" else "#e4ecfa"
        x0, x1 = (x, xf) if estado != "repol" else (x, xf)
        if estado == "repol":   # já recuperada à esquerda; ainda despolarizada à direita
            s.append(f'<rect x="{xf}" y="{y+1}" width="{x+w-xf-1}" height="{h-2}" rx="26" fill="#fde2df"/>')
            s.append(f'<rect x="{x+1}" y="{y+1}" width="{xf-x}" height="{h-2}" rx="26" fill="#e4ecfa"/>')
        else:
            s.append(f'<rect x="{x+1}" y="{y+1}" width="{xf-x}" height="{h-2}" rx="26" fill="{cor}"/>')
        s.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="27" fill="none" stroke="{NAVY}" stroke-width="1.6"/>')
    n = 12
    for i in range(n):
        cx = x + 20 + i * (w - 40) / (n - 1)
        invertido = (estado == "cheia") or (estado == "despol" and cx < xf) or (estado == "repol" and cx > xf)
        fora, dentro = ("−", "+") if invertido else ("+", "−")
        cf = BLUE if fora == "−" else RED
        cd = RED if dentro == "+" else BLUE
        s.append(f'<text x="{cx:.0f}" y="{y-6}" font-size="15" font-weight="800" text-anchor="middle" fill="{cf}">{fora}</text>')
        s.append(f'<text x="{cx:.0f}" y="{y+h-16}" font-size="15" font-weight="800" text-anchor="middle" fill="{cd}">{dentro}</text>')
    if seta and estado in ("despol", "repol"):
        s.append(f'<path d="M{xf-46},{y+h+14} L{xf+10},{y+h+14}" stroke="{NAVY}" stroke-width="3" marker-end="url(#ahk)"/>')
    s.append(f'<circle cx="{x+w+34}" cy="{y+h/2}" r="11" fill="#fff" stroke="{NAVY}" stroke-width="2"/>'
             f'<text x="{x+w+34}" y="{y+h/2+5}" font-size="14" font-weight="800" text-anchor="middle" fill="{NAVY}">+</text>')
    return "\n".join(s)


def fig_celula_cargas():
    rows = [("Em repouso", "Fora positiva, dentro negativa. Nada se move: linha reta.", "repouso", 0, 0),
            ("Despolarização chegando", "A onda vem na direção do eletrodo: o traçado sobe.", "despol", 0.55, 1),
            ("Toda despolarizada", "Sem diferença de carga ao longo da célula: volta à linha.", "cheia", 1, 0),
            ("Repolarização chegando", "Agora a onda que vem traz o sinal oposto: o traçado desce.", "repol", 0.55, -1)]
    body = ""
    for i, (tit, frase, est, fr, defl) in enumerate(rows):
        y = 56 + i * 164
        body += f'<text x="20" y="{y-30}" font-size="14" font-weight="800" fill="{RED if i else NAVY}">{tit}</text>'
        body += f'<text x="20" y="{y+104}" font-size="12" fill="{GREY}">{frase}</text>'
        body += _celula(20, y + 6, 470, fr, est, True)
        # mini traço
        x0 = 590
        if defl == 0:
            d = f"M{x0},{y+33} L{x0+150},{y+33}"
        else:
            a = -30 * defl
            d = f"M{x0},{y+33} L{x0+50},{y+33} C{x0+62},{y+33} {x0+68},{y+33+a} {x0+80},{y+33+a} C{x0+92},{y+33+a} {x0+98},{y+33} {x0+110},{y+33} L{x0+150},{y+33}"
        body += f'<rect x="{x0-10}" y="{y-6}" width="172" height="80" rx="6" fill="#fdf3f1" stroke="#f0c9c2"/>'
        body += f'<path d="{d}" stroke="{RED}" stroke-width="2.6" fill="none"/>'
    body += (f'<text x="20" y="680" font-size="12" fill="{NAVY}"><tspan font-weight="800">Regra: </tspan>'
             'carga positiva vindo na direção do eletrodo = deflexão para cima; carga positiva indo embora = para baixo.</text>')
    defs = f'<defs><marker id="ahk" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 Z" fill="{NAVY}"/></marker></defs>'
    return svg(780, 694, defs + body, "k")


# ---------------------------------------------------------------- ambulância
def _ambulancia(x, y, esc=1.0, para="dir"):
    t = f'translate({x},{y}) scale({esc if para == "dir" else -esc},{esc})'
    return (f'<g transform="{t}"><rect x="-60" y="-34" width="78" height="44" rx="6" fill="#fff" stroke="{NAVY}" stroke-width="2"/>'
            f'<path d="M18,-22 L40,-22 L56,-4 L56,10 L18,10 Z" fill="#fff" stroke="{NAVY}" stroke-width="2"/>'
            f'<path d="M24,-17 L38,-17 L49,-5 L24,-5 Z" fill="#cfe0f5"/>'
            f'<rect x="-30" y="-22" width="8" height="22" fill="{RED}"/><rect x="-37" y="-15" width="22" height="8" fill="{RED}"/>'
            f'<rect x="-8" y="-42" width="14" height="8" rx="2" fill="{RED}"/>'
            f'<circle cx="-38" cy="12" r="9" fill="{NAVY}"/><circle cx="36" cy="12" r="9" fill="{NAVY}"/>'
            f'<circle cx="-38" cy="12" r="3.5" fill="#fff"/><circle cx="36" cy="12" r="3.5" fill="#fff"/></g>')


def _pessoa(x, y, cor):
    return (f'<g transform="translate({x},{y})"><circle cx="0" cy="-30" r="9" fill="{cor}"/>'
            f'<path d="M-11,-18 L11,-18 L9,10 L5,34 L-5,34 L-9,10 Z" fill="{cor}"/></g>')


def fig_ambulancia():
    body = ""
    # estrada
    body += '<rect x="90" y="128" width="520" height="56" fill="#eceff3"/><path d="M90,156 L610,156" stroke="#fff" stroke-width="4" stroke-dasharray="18 12"/>'
    body += _ambulancia(300, 154, 1.0)
    body += f'<path d="M370,120 L450,120" stroke="{NAVY}" stroke-width="3" marker-end="url(#aha)"/>'
    body += f'<text x="410" y="110" font-size="12" text-anchor="middle" fill="{NAVY}" font-weight="700">a ambulância (o vetor)</text>'
    obs = [("A", 660, 164, BLUE, "A vê a ambulância vindo\nna sua direção", 1),
           ("B", 50, 164, "#e07b00", "B a vê indo embora", -1),
           ("C", 300, 270, "#2e7d32", "C a vê passar de lado", 0)]
    for nm, x, y, cor, txt, d in obs:
        body += _pessoa(x, y, cor)
        body += f'<text x="{x}" y="{y-46}" font-size="15" font-weight="800" text-anchor="middle" fill="{cor}">{nm}</text>'
    # quadros de traço
    for k, (nm, cor, txt, d) in enumerate((("A", BLUE, "vindo na direção dele:\ndeflexão positiva", 1),
                                          ("B", "#e07b00", "indo embora:\ndeflexão negativa", -1),
                                          ("C", "#2e7d32", "passando de lado: um pouco\npara cima e para baixo", 0))):
        x0 = 30 + k * 230
        y0 = 330
        body += f'<rect x="{x0}" y="{y0}" width="210" height="124" rx="8" fill="#f7f9fc" stroke="#dbe2ec"/>'
        body += f'<text x="{x0+12}" y="{y0+22}" font-size="13" font-weight="800" fill="{cor}">Observador {nm}</text>'
        bx, by = x0 + 30, y0 + 66
        if d:
            a = -26 * d
            path = f"M{bx},{by} L{bx+50},{by} C{bx+62},{by} {bx+68},{by+a} {bx+80},{by+a} C{bx+92},{by+a} {bx+98},{by} {bx+110},{by} L{bx+150},{by}"
        else:
            path = f"M{bx},{by} L{bx+50},{by} C{bx+58},{by} {bx+62},{by-16} {bx+70},{by-16} C{bx+76},{by-16} {bx+80},{by+16} {bx+88},{by+16} C{bx+96},{by+16} {bx+100},{by} {bx+108},{by} L{bx+150},{by}"
        body += f'<path d="M{bx},{by} L{bx+150},{by}" stroke="#ccc" stroke-width="1"/><path d="{path}" stroke="{cor}" stroke-width="2.8" fill="none"/>'
        for j, line in enumerate(txt.split("\n")):
            body += f'<text x="{x0+12}" y="{y0+100+j*13}" font-size="11" fill="{GREY}">{line}</text>'
    defs = f'<defs><marker id="aha" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 Z" fill="{NAVY}"/></marker></defs>'
    return svg(720, 466, defs + body, "a")


# ---------------------------------------------------------------- pessoa com eletrodos e triângulo de Einthoven
def fig_pessoa_derivacoes():
    pele, cont = "#e6ecf4", "#7d8ea6"
    b = ""
    b += f'<circle cx="300" cy="62" r="34" fill="{pele}" stroke="{cont}" stroke-width="1.6"/>'
    b += (f'<path d="M262,104 C232,108 212,122 206,150 L176,300 C172,316 190,322 196,306 L230,190 L236,330 L232,520 '
          f'C232,536 260,538 262,522 L290,360 L310,360 L338,522 C340,538 368,536 368,520 L364,330 L370,190 L404,306 C410,322 428,316 424,300 '
          f'L394,150 C388,122 368,108 338,104 Z" fill="{pele}" stroke="{cont}" stroke-width="1.6"/>')
    # coração (mini)
    b += f'<g transform="translate(262,128) scale(.24)">{coracao("p", vasos=False, conducao=False, rotulos=False)}</g>'
    el = {"RA": (188, 300, "#d32f2f", "braço direito"), "LA": (412, 300, "#f2b705", "braço esquerdo"),
          "LL": (352, 512, "#2e7d32", "perna esquerda"), "RL": (248, 512, "#111", "perna direita")}
    tri = [("DI", "RA", "LA", RED, (300, 286)), ("DII", "RA", "LL", BLUE, (248, 410)), ("DIII", "LA", "LL", "#2e7d32", (392, 410))]
    for nm, a_, b_, cor, (lx, ly) in tri:
        x0, y0 = el[a_][:2]; x1, y1 = el[b_][:2]
        b += f'<path d="M{x0},{y0} L{x1},{y1}" stroke="{cor}" stroke-width="2.4" stroke-dasharray="7 4" opacity=".8"/>'
    for k, (x, y, cor, nm) in el.items():
        b += f'<circle cx="{x}" cy="{y}" r="11" fill="{cor}" stroke="#fff" stroke-width="2"/>'
    for k, (x, y, cor, nm) in el.items():
        anc, dx = ("end", -18) if x < 300 else ("start", 18)
        b += f'<text x="{x+dx}" y="{y+5}" font-size="13" font-weight="800" text-anchor="{anc}" fill="{NAVY}">{k}</text>'
        b += f'<text x="{x+dx}" y="{y+20}" font-size="11" text-anchor="{anc}" fill="{GREY}">{nm}</text>'
    # quadros de derivação
    caixas = [("DI", "braço esquerdo (+) × braço direito (−)", RED, 470, 110), ("DII", "perna esquerda (+) × braço direito (−)", BLUE, 470, 220),
              ("DIII", "perna esquerda (+) × braço esquerdo (−)", "#2e7d32", 470, 330)]
    for nm, txt, cor, x0, y0 in caixas:
        b += f'<rect x="{x0}" y="{y0}" width="300" height="90" rx="8" fill="#f7f9fc" stroke="#dbe2ec"/>'
        b += f'<text x="{x0+12}" y="{y0+22}" font-size="15" font-weight="800" fill="{cor}">{nm}</text>'
        b += f'<text x="{x0+56}" y="{y0+22}" font-size="11" fill="{GREY}">{txt}</text>'
        bx, by = x0 + 20, y0 + 64
        amp = {"DI": 18, "DII": 30, "DIII": 14}[nm]
        path = (f"M{bx},{by} L{bx+30},{by} C{bx+36},{by-4} {bx+42},{by-4} {bx+48},{by} L{bx+70},{by} L{bx+74},{by+4} L{bx+80},{by-amp} "
                f"L{bx+86},{by+6} L{bx+90},{by} L{bx+130},{by} C{bx+142},{by-amp*.3} {bx+160},{by-amp*.3} {bx+172},{by} L{bx+260},{by}")
        b += f'<path d="{path}" stroke="#222" stroke-width="2" fill="none"/>'
    b += (f'<text x="470" y="452" font-size="12" fill="{NAVY}"><tspan font-weight="800">Lei de Einthoven:</tspan> em qualquer instante, DII = DI + DIII.</text>'
          f'<text x="470" y="470" font-size="11" fill="{GREY}">A perna direita (preto) é só o “terra”: não forma derivação.</text>')
    return svg(790, 545, b, "p")


# ---------------------------------------------------------------- nomenclatura do QRS
QRS_NOMES = [("qRs", [(-0.15, 6), (1.0, 8), (-0.25, 6)]), ("Rs", [(1.0, 8), (-0.3, 6)]), ("rS", [(0.3, 6), (-1.0, 8)]),
             ("QS", [(-1.0, 12)]), ("qR", [(-0.2, 6), (1.0, 9)]), ("R", [(1.0, 10)]), ("RS", [(0.85, 8), (-0.85, 8)]),
             ("rsR′", [(0.35, 5), (-0.3, 5), (0.9, 7)]), ("QR", [(-0.6, 7), (0.8, 8)])]


def fig_nomenclatura_qrs():
    b = ""
    cw = 108
    for i, (nm, ondas) in enumerate(QRS_NOMES):
        x0 = 14 + i * cw
        by = 100
        b += f'<rect x="{x0}" y="20" width="{cw-10}" height="170" rx="8" fill="#f7f9fc" stroke="#dbe2ec"/>'
        x = x0 + 14
        d = f"M{x},{by} L{x+18},{by}"
        x += 18
        for amp, w in ondas:
            d += f" L{x+w/2:.1f},{by-amp*58:.1f} L{x+w:.1f},{by}"
            x += w + 1
        d += f" L{x0+cw-24},{by}"
        b += f'<path d="M{x0+8},{by} L{x0+cw-18},{by}" stroke="#cfd6e0" stroke-width="1"/><path d="{d}" stroke="#222" stroke-width="2.2" fill="none" stroke-linejoin="round"/>'
        b += f'<text x="{x0+(cw-10)/2}" y="180" font-size="19" font-weight="800" text-anchor="middle" fill="{RED}">{nm}</text>'
    regras = ["Q: a primeira onda negativa, se vier antes de qualquer onda positiva. R: toda onda positiva. S: a onda negativa que vem depois de uma R.",
              "Letra maiúscula = onda grande; minúscula = onda pequena em relação às outras do mesmo complexo. Segunda R ou S ganha apóstrofo (R′, S′).",
              "QS: complexo todo negativo, sem nenhuma onda positiva."]
    for j, r in enumerate(regras):
        b += f'<text x="16" y="{218+j*17}" font-size="11.5" fill="{NAVY}">{r}</text>'
    return svg(990, 270, b, "n")


# ---------------------------------------------------------------- potencial de ação com íons
def _chip(x, y, ion, sentido, cor):
    seta = "↓ entra" if sentido == "entra" else "↑ sai"
    return (f'<g transform="translate({x},{y})"><rect x="0" y="0" width="92" height="24" rx="12" fill="{cor}"/>'
            f'<text x="46" y="16.5" font-size="12" font-weight="800" text-anchor="middle" fill="#fff">{ion} {seta}</text></g>')


def fig_potencial_acao():
    NA, CA, K = "#1f5fae", "#2e7d32", "#c62828"
    b = ""
    # painel ventricular
    def curva_v(t):
        if t < 0.05: return -88
        if t < 0.055: return -88 + (t - 0.05) / 0.005 * 113
        if t < 0.07: return 25 - (t - 0.055) / 0.015 * 20
        if t < 0.25: return 5 - (t - 0.07) / 0.18 * 10
        if t < 0.33: return -5 - (1 - math.cos((t - 0.25) / 0.08 * math.pi / 2)) * 83
        return -88
    def curva_n(t):
        tt = t % 0.40
        if tt < 0.22: return -60 + tt / 0.22 * 20
        if tt < 0.26: return -40 + (tt - 0.22) / 0.04 * 50
        if tt < 0.36: return 10 - (tt - 0.26) / 0.10 * 70
        return -60
    for k, (tit, f, T, chips, fases) in enumerate((
            ("Célula do músculo ventricular", curva_v, 0.40,
             [(0.105, -62, "Na⁺", "entra", NA), (0.105, -24, "Ca²⁺", "entra", CA), (0.215, -30, "K⁺", "sai", K), (0.365, -48, "K⁺", "sai", K)],
             [(0.036, -40, "0"), (0.068, 34, "1"), (0.17, 17, "2"), (0.332, -22, "3"), (0.02, -76, "4")]),
            ("Célula do nó sinusal (marca-passo)", curva_n, 0.62,
             [(0.11, -72, "Na⁺", "entra", NA), (0.15, 6, "Ca²⁺", "entra", CA), (0.44, -8, "K⁺", "sai", K)],
             [(0.11, -36, "4"), (0.215, -12, "0"), (0.33, 2, "3")]))):
        x0, y0, W, H = 30 + k * 470, 50, 420, 260
        X = lambda t: x0 + 40 + t / T * (W - 60)
        Y = lambda v: y0 + 20 + (40 - v) / 140 * (H - 40)
        b += f'<text x="{x0}" y="{y0-18}" font-size="15" font-weight="800" fill="{NAVY}">{tit}</text>'
        b += f'<rect x="{x0}" y="{y0}" width="{W}" height="{H}" rx="8" fill="#fafbfd" stroke="#dbe2ec"/>'
        for v in (20, 0, -40, -90):
            b += f'<path d="M{X(0)},{Y(v)} L{X(T)},{Y(v)}" stroke="#e3e8ef" stroke-width="1"/><text x="{X(0)-6}" y="{Y(v)+4}" font-size="10" text-anchor="end" fill="{GREY}">{v}</text>'
        b += f'<text x="{x0+12}" y="{y0+14}" font-size="10" fill="{GREY}">mV</text>'
        pts = " L".join(f"{X(i/1000*T):.1f},{Y(f(i/1000*T)):.1f}" for i in range(1001))
        b += f'<path d="M{pts}" stroke="{RED}" stroke-width="3" fill="none"/>'
        for t, v, n in fases:
            b += f'<circle cx="{X(t)}" cy="{Y(v)}" r="10" fill="#fff" stroke="{NAVY}" stroke-width="1.5"/><text x="{X(t)}" y="{Y(v)+4.5}" font-size="12" font-weight="800" text-anchor="middle" fill="{NAVY}">{n}</text>'
        for t, v, ion, sent, cor in chips:
            b += _chip(X(t) - 46, Y(v) - 12, ion, sent, cor)
    leg = [("Fase 0", "o estímulo chega e o sódio (Na⁺) entra de uma vez: a célula fica positiva por dentro → no ECG, é o QRS."),
           ("Fase 1 e 2", "um pouco de potássio (K⁺) sai, mas o cálcio (Ca²⁺) entra e segura a célula positiva: é o platô → segmento ST."),
           ("Fase 3", "o cálcio para de entrar e o potássio sai: a célula volta a ficar negativa por dentro → onda T."),
           ("Fase 4", "no músculo, repouso estável. No nó sinusal, a carga sobe sozinha até disparar de novo: é o automatismo.")]
    for j, (a_, t_) in enumerate(leg):
        b += f'<text x="30" y="{352+j*19}" font-size="12" fill="{NAVY}"><tspan font-weight="800">{a_}: </tspan>{t_}</text>'
    b += f'<text x="30" y="436" font-size="11" fill="{GREY}">↓ entra = o íon entra na célula; ↑ sai = o íon sai. Na⁺ sódio · Ca²⁺ cálcio · K⁺ potássio.</text>'
    return svg(960, 448, b, "q")


def main():
    os.makedirs(OUT, exist_ok=True)
    figs = {"coracao_conducao": fig_coracao_conducao(), "ativacao_sequencia": fig_ativacao_sequencia(),
            "celula_cargas": fig_celula_cargas(), "ambulancia_vetor": fig_ambulancia(), "pessoa_derivacoes": fig_pessoa_derivacoes(),
            "nomenclatura_qrs": fig_nomenclatura_qrs(), "potencial_acao_ions": fig_potencial_acao()}
    for k, v in figs.items():
        with open(os.path.join(OUT, k + ".svg"), "w", encoding="utf-8") as f:
            f.write(v)
    print("ilustrações:", ", ".join(figs))


if __name__ == "__main__":
    main()
