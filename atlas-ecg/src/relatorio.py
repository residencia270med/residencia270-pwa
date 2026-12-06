"""Gera o Relatório de Qualidade (MD + PDF) a partir dos artefatos do build."""
import json
import os
import re
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
BUILD, DIST = os.path.join(ROOT, "build"), os.path.join(ROOT, "dist")
PDF = os.path.join(DIST, "Medcore_Manual_de_Eletrocardiografia_Vol1.pdf")


def stats():
    h = open(os.path.join(BUILD, "atlas.html"), encoding="utf-8").read()
    val = json.load(open(os.path.join(BUILD, "validacao_figuras.json"), encoding="utf-8"))
    pages = int(re.search(r"Pages:\s+(\d+)", subprocess.run(["pdfinfo", PDF], capture_output=True, text=True).stdout).group(1))
    return dict(
        pages=pages, figures=len(re.findall(r"<figure", h)), tables=len(re.findall(r"<table", h)),
        boxes=len(re.findall(r'class="box ', h)), flows=sorted(set(re.findall(r"fig/(fluxo_\w+)\.svg", h))),
        cases=len(re.findall(r'class="case"', h)), chapters=len(re.findall(r'<span class="cn">Capítulo', h)),
        svg=len(os.listdir(os.path.join(BUILD, "fig"))), val=val, real=len(set(re.findall(r'fig/(real_\w+)\.svg', h))),
        nchk=sum(len(x["verificacoes"]) for x in val), ok=sum(v["ok"] for x in val for v in x["verificacoes"]))


def report(s):
    L = []
    a = L.append
    a("# Relatório de Qualidade — MEDCORE Manual de Eletrocardiografia, Volume I\n")
    a("Versão: dezembro de 2026 · Atualização bibliográfica: até novembro de 2026\n")
    a("## 1. Síntese\n")
    a(f"- PDF final: **{s['pages']} páginas**, A4, sumário clicável (links internos com número de página) e marcadores (bookmarks) por parte, capítulo e seção.")
    a(f"- **{s['chapters']} capítulos** em 11 partes + referências; **{s['figures']} figuras** no texto ({s['svg']} arquivos vetoriais SVG gerados); **{s['tables']} tabelas**; **{s['boxes']} quadros** padronizados (pontos-chave, alerta, erro frequente, raciocínio clínico, evidência, dica de plantão, analogia, laudo).")
    a(f"- **{s['real']} ECGs reais** do PTB-XL (CC BY 4.0) como painéis C e exercícios; listas de figuras e tabelas, índice remissivo, pergunta-guia em 40 capítulos e remissões internas clicáveis.")
    a(f"- **{len(s['flows'])} fluxogramas** (mínimo exigido: 12); **{s['cases']} casos clínicos** com a estrutura completa (cenário, ECG, pergunta, raciocínio, diagnóstico, conduta, erro comum).")
    a(f"- Auditoria automática dos traçados: **{s['ok']}/{s['nchk']} verificações aprovadas** em {len(s['val'])} figuras com critérios mensuráveis.\n")
    a("## 2. Checklist do comando\n")
    items = [
        ("Parte I — ECG normal (fundamentos, derivações, papel, medidas, ondas e intervalos, método de 12 passos + fluxograma)", "Concluído (Caps. 1–5)"),
        ("Parte II — Eixo elétrico (hexaxial, faixas, quadrantes, DII, isoelétrica, exemplos angulares, associações; achado × hipótese × confirmação)", "Concluído (Cap. 6)"),
        ("Parte III — Alterações por componente (P, PR, QRS, ST, T, QT/QTc) com critérios, causas, diferenciais e risco", "Concluído (Caps. 7–12)"),
        ("Parte IV — SCA (IAMCSST por sexo/idade, oclusão sem supra, posterior, VD, aVR, Wellens, de Winter, T hiperaguda, BRE/Sgarbossa/Smith/Barcelona, marca-passo, imitadores, territórios com limitações, algoritmo)", "Concluído (Caps. 13–18)"),
        ("Parte V — Bradiarritmias e condução (com reversíveis, nível do bloqueio, instabilidade, condutas AHA 2025)", "Concluído (Caps. 19–22)"),
        ("Parte VI — Taquiarritmias (estreito/largo, regular/irregular, estável/instável; TV × TSV com limitações; 'na dúvida, TV')", "Concluído (Caps. 23–27)"),
        ("Parte VII — Outras condições (específico × sugestivo × inespecífico)", "Concluído (Caps. 28–34; 32 marca-passo/CDI e 34 pediátrico novos na 2ª rodada)"),
        ("Parte VIII — Diagnóstico diferencial por achado", "Concluído (Cap. 35)"),
        ("Parte IX — Algoritmos de 7 passos integrados a sintomas; 'ECG normal não exclui doença'", "Concluído (Caps. 36–40; 40 hospital geral novo na 2ª rodada)"),
        ("Parte X — Casos clínicos de dificuldade crescente", "Concluído (16 casos, Caps. 41–43)"),
        ("Atlas de consulta rápida", "Concluído (Parte XI)"),
        ("≥ 12 fluxogramas obrigatórios", f"Concluído ({len(s['flows'])})"),
        ("Padrão A (sem marcação) / B (anotado) / C (ECG real)", "Painel C com ECG real do PTB-XL em 14 padrões; sem registro adequado no PTB-XL: TV, hipercalemia, pericardite, repolarização precoce, Brugada (declarado no livro)"),
        ("Revisão comparativa com o Manual de Eletrocardiografia Cardiopapers e o guia (2ª rodada)", "Concluída: só técnicas, formatos e lacunas de conteúdo, redigidos de forma original e conferidos na SBC 2022 e demais fontes; ver CHANGELOG"),
        ("Exercícios com gabarito (Treine o olhar + Apêndice B)", "Concluído nas Partes III–VI (7 exercícios); Parte VII sem bloco de exercícios"),
        ("Listas de figuras/tabelas, índice remissivo, pergunta-guia, remissões internas", "Concluído"),
        ("Infográfico de abertura por Parte", "Não realizado nesta rodada"),
        ("Capa e contracapa MEDCORE (arte fornecida pelo autor), folha de rosto, sumário clicável, cabeçalhos, paginação, numeração de figuras/tabelas, quadros", "Concluído"),
        ("Referências com DOI/URL e status de verificação", "Concluído (52 referências; arquivo separado MD/CSV)"),
        ("Código-fonte editável", "Concluído (pasta src/, reconstrução com `python3 src/build.py`)"),
    ]
    a("| Requisito | Situação |\n|---|---|")
    for k, v in items:
        a(f"| {k} | {v} |")
    a("\n## 3. Ilustrações\n")
    a("A maior parte dos traçados é **sintética**, gerada por um motor vetorcardiográfico próprio (dipolo 3D projetado nas derivações pelas leis de Einthoven e Goldberger), em papel padrão (25 mm/s, 10 mm/mV, calibração de 1 mV, layout 3×4 + DII longo). Cada figura traz o selo **SINTÉTICO** (ou **SINTÉTICO · AUDITADO** quando passou por verificação numérica) e diagramas anatômicos/conceituais trazem **ESQUEMÁTICO**. Os **ECGs reais** vêm do PTB-XL v1.0.3 (PhysioNet, CC BY 4.0), com atribuição no rodapé de cada traçado (nº do registro, licença e processamento aplicado: só correção da linha de base por mediana móvel) e selo **REAL · PTB-XL nº · CC BY 4.0**; cada um passa por três checagens automáticas (anotação do padrão = 100, FC medida × GE 12SL, medida 12SL que define o padrão). Nenhuma figura, traçado, texto ou analogia do material Cardiopapers foi reproduzido. As 7 ilustrações anatômicas e didáticas do Capítulo 1 em diante (coração com o sistema de condução, sequência de ativação batimento a batimento, cargas na célula, analogia da ambulância, pessoa com as derivações, nomenclatura do QRS e potencial de ação com os íons) são desenhos vetoriais originais gerados por `src/ilustracoes.py`; seguem ideias didáticas comuns ao ensino de ECG, sem copiar nenhum desenho.\n")
    a("Fluxogramas: " + ", ".join(s["flows"]) + ".\n")
    a("### Auditoria automática por figura\n")
    a("| Figura | Critérios verificados | Resultado |\n|---|---|---|")
    for x in s["val"]:
        crit = "; ".join(v["criterio"] for v in x["verificacoes"])
        res = "✔" if all(v["ok"] for v in x["verificacoes"]) else "✘"
        a(f"| {x['figura']} | {crit} | {res} |")
    a("\nMedidas automáticas: FC, PR, QRS (limiar de 4% da magnitude vetorial), QT, QTc (Bazett), eixo (áreas líquidas em DI e aVF), amplitudes R/S, desvio de ST no ponto J e em J+60 ms, Sokolow-Lyon e Cornell. Detalhes em `build/validacao_figuras.json` (regenerado a cada build).\n")
    a("## 4. Revisões científicas realizadas\n")
    for t in [
        "Incorporação da **Quinta Definição Universal de IAM (2026)**: limiares de supra mantidos; nova definição de onda Q (≥ 40 ms e/ou ≥ 25% da R); classificação primária/secundária/relacionada a procedimento; equivalentes de oclusão (posterior, de Winter, Wellens, T hiperaguda, Aslanger, 'bandeira sul-africana'); percentil 99 sexo-específico; registro de inconsistência interna texto × tabela sobre o limiar etário em V2–V3.",
        "Condutas de emergência alinhadas às **diretrizes AHA 2025** (atropina 1 mg até 3 mg; dopamina 5–20 mcg/kg/min; epinefrina 2–10 mcg/min; CVE: FA ≥ 200 J; TV monomórfica 100 J; adenosina).",
        "SCA: ACC/AHA 2025 e ESC 2023 (BRE não é equivalente automático de IAMCSST; estratégia invasiva < 2 h / < 24 h).",
        "FA: ACC/AHA/ACCP/HRS 2023 e ESC 2024 (CHA₂DS₂-VA). Miocardite/pericardite: ESC 2025. Cardiomiopatias: ESC 2023, AHA/ACC 2024 (CMH), Pádua 2020 (CAVD).",
        "Todos os DOIs citados (47, em 45 referências) foram conferidos na API Crossref (autor, ano, volume); paginações não retornadas pela Crossref foram omitidas em vez de reproduzidas de memória.",
        "Uma menção a uma diretriz brasileira de FA de 2025 foi **removida** por não ter sido possível confirmar seus metadados (DOI).",
        "**2ª rodada (dezembro de 2026)** — conferidos no texto integral da Diretriz SBC 2022: cores dos cabos e troca de eletrodos (2.1.2.x), filtros (2.1.1), ritmo sinusal (3.1.1–3.1.2), arritmia sinusal (3.2.3.1), sinais de SAD (6.1.2), Romhilt-Estes, Sokolow, Cornell, Peguero (6.1.4.x), SVD e critério de Seattle (6.1.5.x), extrassístoles (5.1.4.3.1), marca-passo (seção 14), ECG pediátrico (Tabela 13.2). Divergência interna da SBC sobre QTc pediátrico (440 × 460 ms) apresentada no texto, sem resolução arbitrária.",
        "Novas referências: [49] PTB-XL, [50] PTB-XL+, [51] Goldberger 2000 (PhysioNet), [52] Bernstein 2002 (código NBG) — DOIs conferidos.",
        "Correção de critério no relatório de contraste: a definição de Q patológica do MEDCORE (5ª DUIM, ≥ 40 ms e/ou ≥ 25% da R) foi mantida; nenhum critério foi rebaixado para o de outra fonte.",
        "Revisão de coerência figura × texto: legendas e casos reescritos quando o traçado não exibia claramente o que o texto afirmava (ex.: dissociação AV no caso 8).",
    ]:
        a(f"- {t}")
    a("\n## 5. Limitações\n")
    for t in [
        "Traçados sintéticos são idealizados; os painéis C do PTB-XL cobrem 14 padrões. Para TV, hipercalemia, pericardite, repolarização precoce e Brugada não foi encontrado registro do PTB-XL com anotação inequívoca, e não há painel C.",
        "Comportamento do marca-passo sob ímã: omitido por falta de fonte verificada nesta rodada.",
        "Não há correlação com imagem (eco, ressonância, cineangiografia) nas figuras.",
        "Acesso ao Manual Cardiopapers: lido no Google Drive do usuário apenas para contraste; o arquivo não foi copiado para o repositório nem para o pacote.",
        "Medidas automáticas GE 12SL citadas nas legendas reais são as publicadas no PTB-XL+; onde a medida própria divergiu da afirmação do laudo automático (baixa voltagem, exercício VI.1), o livro mostra os números e não endossa o laudo.",
        "Acesso integral a alguns documentos foi parcial (resumos, páginas oficiais, metadados). Não verificados: DOI/paginação da Parte 9 (SAV adulto) das diretrizes AHA 2025 (citada pela página oficial); DOIs das versões Eur Heart J e Circulation da Quinta Definição Universal; paginações de várias diretrizes publicadas em Circulation.",
        "Não foi identificada diretriz eletrocardiográfica da SBC posterior à de 2022; não foram identificadas novas diretrizes ACC/AHA/HRS/ESC de bradicardia, síncope, arritmias ventriculares ou canalopatias publicadas até novembro de 2026. Se publicadas após a data de corte, não estão contempladas.",
        "Percentuais de sensibilidade/especificidade citados são faixas aproximadas da literatura e variam conforme a população estudada.",
        "Material educacional: doses e condutas devem ser conferidas nos documentos originais e protocolos institucionais.",
    ]:
        a(f"- {t}")
    a("\n## 6. Conteúdo do pacote\n")
    a("- `Medcore_Manual_de_Eletrocardiografia_Vol1.pdf` — manual final, com capa e contracapa MEDCORE.\n- `Referencias_Medcore_ECG.md` / `.csv` — referências com DOI/URL e status de verificação.\n- `Relatorio_Qualidade_Medcore_ECG.md` / `.pdf` — este relatório.\n- `fonte_editavel/` — código-fonte (HTML/CSS do texto, motor de ECG em Python, diagramas, fluxogramas Graphviz, script de build) e figuras SVG.\n")
    return "\n".join(L)


def md_to_pdf(md, out):
    import html as H
    rows, body, in_table = [], [], False
    for line in md.split("\n"):
        if line.startswith("|"):
            if set(line.replace("|", "").strip()) <= set("-"):
                continue
            cells = [c.strip() for c in line.strip("|").split("|")]
            tag = "th" if not in_table else "td"
            if not in_table:
                body.append("<table>")
                in_table = True
            body.append("<tr>" + "".join(f"<{tag}>{inline(c)}</{tag}>" for c in cells) + "</tr>")
            continue
        if in_table:
            body.append("</table>")
            in_table = False
        if line.startswith("### "):
            body.append(f"<h3>{inline(line[4:])}</h3>")
        elif line.startswith("## "):
            body.append(f"<h2>{inline(line[3:])}</h2>")
        elif line.startswith("# "):
            body.append(f"<h1>{inline(line[2:])}</h1>")
        elif line.startswith("- "):
            body.append(f"<li>{inline(line[2:])}</li>")
        elif line.strip():
            body.append(f"<p>{inline(line)}</p>")
    if in_table:
        body.append("</table>")
    css = """@page{size:A4;margin:16mm;@bottom-center{content:counter(page);font:8pt Inter}} body{font:9pt/1.45 Inter,sans-serif;color:#1f2933}
h1{font-size:18pt;color:#1b2a41;border-bottom:.6mm solid #b3261e;padding-bottom:2mm} h2{font-size:12.5pt;color:#1b2a41;margin-top:6mm} h3{font-size:10.5pt}
table{border-collapse:collapse;width:100%;font-size:7.6pt;margin:2mm 0} th{background:#1b2a41;color:#fff;text-align:left;padding:1mm 1.5mm} td{border-bottom:.2mm solid #d5dce6;padding:.8mm 1.5mm;vertical-align:top}
li{margin:.6mm 0 .6mm 4mm} code{font-size:8pt;background:#eef1f6;padding:0 1mm}"""
    from weasyprint import HTML
    HTML(string=f"<html lang='pt-BR'><head><meta charset='utf-8'><style>{css}</style></head><body>{''.join(body)}</body></html>").write_pdf(out)


def inline(t):
    import html as H
    t = H.escape(t)
    t = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", t)
    t = re.sub(r"`(.+?)`", r"<code>\1</code>", t)
    return t


if __name__ == "__main__":
    md = report(stats())
    open(os.path.join(DIST, "Relatorio_Qualidade_Medcore_ECG.md"), "w", encoding="utf-8").write(md)
    md_to_pdf(md, os.path.join(DIST, "Relatorio_Qualidade_Medcore_ECG.pdf"))
    print("relatório ok")
