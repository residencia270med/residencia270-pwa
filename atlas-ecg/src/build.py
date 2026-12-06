"""Montagem do Atlas: gera figuras, compõe o HTML (sumário automático) e produz o PDF com WeasyPrint.

Uso:  python3 build.py            (gera tudo)
      python3 build.py --no-figs  (reaproveita figuras já geradas)
"""
from __future__ import annotations

import html
import os
import re
import shutil
import subprocess
import sys
import unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
BUILD = os.path.join(ROOT, "build")
CONTENT = os.path.join(HERE, "content")
DIST = os.path.join(ROOT, "dist")


def slug(s):
    s = unicodedata.normalize("NFKD", re.sub(r"<[^>]+>", "", s)).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:60]


def assemble():
    parts = sorted(f for f in os.listdir(CONTENT) if f.endswith(".html"))
    body = "\n".join(open(os.path.join(CONTENT, f), encoding="utf-8").read() for f in parts)
    toc, used = [], set()
    body = re.sub(r'<div class="kicker">(Parte [IVXL]+)</div>\s*<h1>', r'<div class="kicker">\1</div>\n<h1 data-kicker="\1">', body)

    def keep_small(m):  # tabelas curtas não se partem (evita título órfão no pé da página)
        t = m.group(0)
        if t.count("<tr") <= 16 and 'class="' not in t[:12]:
            t = '<div class="tkeep">' + t + "</div>"
        return t
    body = re.sub(r"<table.*?</table>", keep_small, body, flags=re.S)

    def add_id(m):
        tag, attrs, inner = m.group(1), m.group(2) or "", m.group(3)
        if "notoc" in attrs:
            return m.group(0)
        hid = slug(inner) or "s"
        base, k = hid, 2
        while hid in used:
            hid = f"{base}-{k}"
            k += 1
        used.add(hid)
        label = re.sub(r'<span class="cn">(.*?)</span>', r"\1 · ", inner)
        label = re.sub(r"<[^>]+>", "", label)
        km = re.search(r'data-kicker="([^"]+)"', attrs)
        if km:
            label = f"{km.group(1)} · {label}"
        toc.append((tag, hid, label))
        dt = f' data-t="{html.escape(re.sub(r"<[^>]+>", "", re.sub(r'<span class="cn">.*?</span>', "", inner)).strip())}"' if tag == "h2" else ""
        return f'<{tag} id="{hid}"{dt}{attrs}>{inner}</{tag}>'

    body = re.sub(r"<(h1|h2|h3)((?:\s[^>]*)?)>(.*?)</\1>", add_id, body, flags=re.S)
    import indice
    body, nf, nt = indice.numerar(body)
    body, ni = indice.indexar(body)
    print(f"listas: {nf} figuras, {nt} tabelas; índice: {ni} termos")
    body, nl = indice.linkar(body, toc)
    print(f"remissões internas: {nl}")
    items = []
    for tag, hid, label in toc:
        if tag == "h3":
            continue
        cls = {"h1": "toc-part", "h2": "toc-chap"}[tag]
        items.append(f'<li class="{cls}"><a href="#{hid}">{html.escape(label)}</a></li>')
    toc_html = '<nav class="toc"><h2 class="notoc toc-title" notoc>Sumário</h2><ul>' + "\n".join(items) + "</ul></nav>"
    body = body.replace("<!--TOC-->", toc_html)
    tpl = open(os.path.join(HERE, "template.html"), encoding="utf-8").read()
    return tpl.replace("<!--BODY-->", body), toc


def main():
    if "--no-figs" not in sys.argv:
        for script in ("figures_ecg.py", "diagrams.py", "flows.py", "ilustracoes.py"):
            subprocess.run([sys.executable, os.path.join(HERE, script)], check=True)
    subprocess.run([sys.executable, os.path.join(HERE, "referencias.py")], check=True)
    doc, toc = assemble()
    os.makedirs(BUILD, exist_ok=True)
    shutil.copy(os.path.join(HERE, "style.css"), os.path.join(BUILD, "style.css"))
    shutil.copytree(os.path.join(HERE, "assets"), os.path.join(BUILD, "assets"), dirs_exist_ok=True)
    out_html = os.path.join(BUILD, "atlas.html")
    with open(out_html, "w", encoding="utf-8") as f:
        f.write(doc)
    from weasyprint import HTML
    os.makedirs(DIST, exist_ok=True)
    pdf = os.path.join(DIST, "Medcore_Manual_de_Eletrocardiografia_Vol1.pdf")
    HTML(out_html, base_url=BUILD).write_pdf(pdf, pdf_variant=None)
    print("PDF:", pdf, f"{os.path.getsize(pdf)/1e6:.1f} MB", "| títulos no sumário:", sum(1 for t in toc if t[0] != "h3"))


if __name__ == "__main__":
    main()
