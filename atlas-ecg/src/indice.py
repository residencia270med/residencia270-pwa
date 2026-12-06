"""Listas de figuras/tabelas e índice remissivo, numerados como o CSS numera (capítulo.n; apêndices A./B.)."""
from __future__ import annotations
import html, re

TERMOS = [
 "Aberrância", "Adenosina", "Alternância elétrica", "Amiloidose", "Ângulo de Louis", "Área inativa", "Arritmia sinusal",
 "Artefato", "Atropina", "Aumento de AD|Sobrecarga atrial direita|SAD|sobrecarga do átrio direito", "Aumento de AE|Sobrecarga atrial esquerda|SAE|sobrecarga do átrio esquerdo",
 "aVR", "Bloqueio AV de 1º grau|BAV de 1º grau|bloqueio atrioventricular de 1º grau", "Bloqueio AV 2:1|BAV 2:1|bloqueio 2:1", "Bloqueio AV total|BAVT|BAV total|bloqueio atrioventricular total", "Baixa voltagem", "Bloqueio divisional anterossuperior|BDAS", "Bloqueio divisional posteroinferior|BDPI",
 "Bifascicular", "Bloqueio interatrial", "Bloqueio do ramo direito|BRD|bloqueio de ramo direito", "Bloqueio do ramo esquerdo|BRE|bloqueio de ramo esquerdo", "Brugada", "Bradicardia sinusal", "Calibração", "Canalopatia|canais iônicos",
 "Cardiomiopatia hipertrófica|CMH", "Chagas|chagásica", "CHA₂DS₂-VA", "Concordância", "Cornell", "Critérios de Brugada",
 "de Winter", "Delta", "Derivações direitas|V4R", "Derivações posteriores|V7–V9", "Dextrocardia", "Digital|digoxina",
 "Dissociação atrioventricular|Dissociação AV", "Eixo", "Escape", "Extrassístole atrial", "Extrassístole ventricular|ESV", "Fibrilação atrial",
 "Fibrilação ventricular", "Flutter", "Hipercalcemia", "Hipercalemia", "Hipocalcemia", "Hipocalemia", "Hipotermia",
 "HVD|Sobrecarga ventricular direita|SVD|sobrecarga do ventrículo direito", "HVE|Sobrecarga ventricular esquerda|SVE|hipertrofia do ventrículo esquerdo|sobrecarga do ventrículo esquerdo", "Infarto inferior|IAM inferior", "Infarto anterior|IAM anterior",
 "Infarto do ventrículo direito|Infarto de VD", "Infarto posterior", "Índice de Morris", "Isquemia", "Lei de Einthoven|Einthoven", "Lown-Ganong-Levine",
 "Marca-passo", "Miocardite", "Mobitz I|Wenckebach", "Mobitz II", "Morte súbita", "Onda de Osborn|Osborn", "Onda Q",
 "Onda U", "Onda épsilon|épsilon", "Padrão juvenil", "Pausa compensatória", "Peguero", "Peñaloza-Tranchesi", "Pericardite",
 "Pré-excitação", "PTB-XL", "QT longo|QT prolongado", "QT curto", "QTc", "Repolarização precoce", "Romhilt-Estes",
 "Ritmo idioventricular acelerado|RIVA", "Seattle", "Sgarbossa", "Síncope", "Sodi-Pallares", "Sokolow", "Strain", "Supra de ST|supradesnivelamento",
 "Infra de ST|infradesnivelamento", "Takotsubo", "Tamponamento", "TAM|Taquicardia atrial multifocal", "Taquicardia atrial",
 "Taquicardia sinusal", "Embolia pulmonar|TEP|tromboembolismo", "Torsades", "Troca de eletrodos", "Reentrada nodal|TRN|reentrada no nó AV", "Reentrada atrioventricular|TRAV|reentrada pela via acessória", "Troponina",
 "TV|Taquicardia ventricular", "Wellens", "WPW|Wolff-Parkinson-White",
]
SKIP_OPEN = re.compile(r'<(nav|h1|h2|h3|ol class="reflist"|div class="refs")', re.I)


def numerar(body):
    figs, tabs = [], []
    st = {"cap": 0, "pref": "0", "f": 0, "t": 0}

    def rep(m):
        tok = m.group(0)
        if tok.startswith("<h2"):
            st["f"] = st["t"] = 0
            if "apx-h" in tok:
                st["pref"] = re.search(r'data-apx="Apêndice (\w)"', tok).group(1)
            elif "notoc" in tok or "refs-h" in tok:
                pass
            else:
                st["cap"] += 1; st["pref"] = str(st["cap"])
            return tok
        if tok.startswith("<figure"):
            st["f"] += 1
            fid = f'fig-{st["pref"]}-{st["f"]}'
            cap = re.search(r"<figcaption>(.*?)</figcaption>", tok, re.S)
            txt = re.sub(r'<span class="tag.*?</span>|<sup.*?</sup>', "", cap.group(1), flags=re.S) if cap else ""
            figs.append((fid, f'{st["pref"]}.{st["f"]}', txt))
            return re.sub(r"^<figure", f'<figure id="{fid}"', tok)
        st["t"] += 1
        tid = f'tab-{st["pref"]}-{st["t"]}'
        tabs.append((tid, f'{st["pref"]}.{st["t"]}', tok))
        return tok.replace("<caption", f'<caption id="{tid}"', 1)

    body = re.sub(r"<h2[^>]*>|<figure.*?</figure>|<caption>.*?</caption>", rep, body, flags=re.S)

    def resumo(s, n=110):
        s = html.unescape(re.sub(r"<[^>]+>", "", s)).strip()
        s = re.sub(r"\s+", " ", s)
        return html.escape(s if len(s) <= n else s[:n].rsplit(" ", 1)[0] + "…")
    lf = "\n".join(f'<li><a href="#{i}"><b>Figura {n}</b> · {resumo(t)}</a></li>' for i, n, t in figs)
    lt = "\n".join(f'<li><a href="#{i}"><b>Tabela {n}</b> · {resumo(t)}</a></li>' for i, n, t in tabs)
    return body.replace("<!--LISTA_FIG-->", lf).replace("<!--LISTA_TAB-->", lt), len(figs), len(tabs)


def indexar(body):
    pats = []
    for k, t in enumerate(TERMOS):
        alts = t.split("|")
        rx = re.compile(r"(?<![\wÀ-ÿ])(" + "|".join(re.escape(a) for a in alts) + r")(?![\wÀ-ÿ])", 0 if all(len(a) <= 4 for a in alts) else re.I)
        pats.append((alts[0], rx))
    hits = {a: [] for a, _ in pats}
    parts = re.split(r"(<[^>]+>)", body)
    cap, depth, skip_tag, n = 0, 0, None, 0
    seen = set()
    stop = False
    for i, p in enumerate(parts):
        if p.startswith("<"):
            if "lists-h" in p:
                stop = True
            if p.startswith("<h2") and "refs-h" not in p and "notoc" not in p:
                cap += 1
            if skip_tag is None:
                m = SKIP_OPEN.match(p)
                if m:
                    skip_tag = m.group(1).split()[0].lower(); depth = 1
            else:
                if p.lower().startswith("<" + skip_tag): depth += 1
                elif p.lower().startswith("</" + skip_tag): depth -= 1
                if depth == 0: skip_tag = None
            continue
        if stop or skip_tag or cap == 0 or not p.strip():
            continue
        for name, rx in pats:
            if (name, cap) in seen:
                continue
            m = rx.search(p)
            if not m:
                continue
            seen.add((name, cap)); n += 1
            aid = f"ix-{n}"
            p = p[:m.start()] + f'<span id="{aid}"></span>' + p[m.start():]
            hits[name].append(aid)
        parts[i] = p
    body = "".join(parts)
    rows = []
    for name in sorted(hits, key=lambda s: s.lower().replace("í", "i").replace("â", "a").replace("á", "a")):
        if not hits[name]:
            continue
        refs = ", ".join(f'<a href="#{a}"></a>' for a in hits[name][:12])
        rows.append(f"<p><b>{html.escape(name)}</b> {refs}</p>")
    return body.replace("<!--INDICE-->", "\n".join(rows)), sum(1 for v in hits.values() if v)


def linkar(body, toc):
    """Transforma 'Capítulo N' / 'Cap. N' do texto corrido em links internos."""
    ids = {}
    for tag, hid, label in toc:
        m = re.match(r"Capítulo (\d+) · ", label)
        if tag == "h2" and m:
            ids[m.group(1)] = hid
    rx = re.compile(r"\b(Capítulos?|Caps?\.) (\d+)")
    parts = re.split(r"(<[^>]+>)", body)
    skip, n = 0, 0
    for i, p in enumerate(parts):
        if p.startswith("<"):
            low = p.lower()
            if re.match(r"<(h1|h2|h3|a|nav)\b", low): skip += 1
            elif re.match(r"</(h1|h2|h3|a|nav)>", low): skip = max(0, skip - 1)
            continue
        if skip:
            continue
        def rep(m):
            nonlocal n
            hid = ids.get(m.group(2))
            if not hid:
                return m.group(0)
            n += 1
            return f'<a class="xref" href="#{hid}">{m.group(0)}</a>'
        parts[i] = rx.sub(rep, p)
    return "".join(parts), n
