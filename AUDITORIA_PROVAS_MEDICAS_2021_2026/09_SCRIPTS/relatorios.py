"""Gera os relatórios PDF a partir da base consolidada e das tabelas de 06_ANALISE_ESTATISTICA.

  RELATORIO_GERAL_ENARE_ENAMED_REVALIDA_2021_2026.pdf  (relatório estatístico completo + fichas de todos os temas)
  RELATORIO_ENARE_2021_2026.pdf
  RELATORIO_ENAMED_2025_2026.pdf
  RELATORIO_REVALIDA_2022_2026.pdf
  RANKING_TEMAS_MAIS_COBRADOS_2021_2026.pdf
Todos os números vêm dos CSV gerados por analise.py (nenhum valor digitado à mão).
"""
import os, datetime
import pandas as pd
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer, Table, TableStyle, Image,
                                PageBreak, KeepTogether, NextPageTemplate, CondPageBreak)
from reportlab.platypus.tableofcontents import TableOfContents
from config import path, EXAMES as CFG
import analise as A

pdfmetrics.registerFont(TTFont("DV", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"))
pdfmetrics.registerFont(TTFont("DVB", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"))
pdfmetrics.registerFont(TTFont("DVI", "/usr/share/fonts/truetype/freefont/FreeSansOblique.ttf"))
from reportlab.lib.fonts import addMapping
addMapping("DV", 0, 0, "DV"); addMapping("DV", 1, 0, "DVB"); addMapping("DV", 0, 1, "DVI"); addMapping("DV", 1, 1, "DVB")

NAVY = colors.HexColor("#1f3a5f"); INK = colors.HexColor("#191919"); INK2 = colors.HexColor("#555555")
LINE = colors.HexColor("#d9d9d9"); ZEBRA = colors.HexColor("#f5f7fa")
COR_EX = {k: colors.HexColor(v) for k, v in A.COR_EXAME.items()}
COR_AR = {k: colors.HexColor(v) for k, v in A.COR_AREA.items()}
COR_PRI = {"1 - Muito alta": colors.HexColor("#c62828"), "2 - Alta": colors.HexColor("#e08a00"),
           "3 - Intermediária": colors.HexColor("#257de0"), "4 - Complementar": colors.HexColor("#8a8a8a")}

st = {
    "body": ParagraphStyle("body", fontName="DV", fontSize=9.2, leading=13, textColor=INK, spaceAfter=5),
    "small": ParagraphStyle("small", fontName="DV", fontSize=7.6, leading=10, textColor=INK2),
    "cell": ParagraphStyle("cell", fontName="DV", fontSize=7.4, leading=9.2, textColor=INK),
    "cellb": ParagraphStyle("cellb", fontName="DVB", fontSize=7.4, leading=9.2, textColor=INK),
    "hcell": ParagraphStyle("hcell", fontName="DVB", fontSize=7.4, leading=9.2, textColor=colors.white),
    "h1": ParagraphStyle("h1", fontName="DVB", fontSize=16, leading=20, textColor=NAVY, spaceBefore=4, spaceAfter=8),
    "h2": ParagraphStyle("h2", fontName="DVB", fontSize=12, leading=15, textColor=NAVY, spaceBefore=10, spaceAfter=5),
    "h3": ParagraphStyle("h3", fontName="DVB", fontSize=10, leading=13, textColor=INK, spaceBefore=8, spaceAfter=3),
    "cap": ParagraphStyle("cap", fontName="DVI", fontSize=7.6, leading=10, textColor=INK2, spaceAfter=8),
    "toc1": ParagraphStyle("toc1", fontName="DVB", fontSize=9.5, leading=14, leftIndent=0),
    "toc2": ParagraphStyle("toc2", fontName="DV", fontSize=8.5, leading=11.5, leftIndent=14),
    "box": ParagraphStyle("box", fontName="DV", fontSize=8.8, leading=12.5, textColor=INK),
}
LINKS = {
    "INEP — ENAMED (provas e gabaritos)": "https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enamed",
    "INEP — Revalida (provas e gabaritos)": "https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/revalida/provas-e-gabaritos",
    "HU Brasil / Ebserh — ENARE": "https://www.gov.br/ebserh/pt-br/ensino-e-pesquisa/exame-nacional-de-residencia-enare",
}


def P(t, s="body"):
    return Paragraph(str(t), st[s])


def link(t, url):
    return f'<a href="{url}" color="#1f5fbf"><u>{t}</u></a>'


class Doc(BaseDocTemplate):
    def __init__(self, fn, titulo, **kw):
        super().__init__(fn, pagesize=A4, leftMargin=1.8 * cm, rightMargin=1.8 * cm, topMargin=2.0 * cm,
                         bottomMargin=1.8 * cm, title=titulo, author="Auditoria de provas — base reprodutível",
                         **kw)
        self.titulo = titulo
        fr = Frame(self.leftMargin, self.bottomMargin, self.width, self.height, id="f")
        self.addPageTemplates([PageTemplate("capa", [fr], onPage=self._capa),
                               PageTemplate("corpo", [fr], onPage=self._corpo)])

    def _capa(self, c, d):
        c.saveState(); c.setFillColor(NAVY); c.rect(0, A4[1] - 9 * cm, A4[0], 9 * cm, fill=1, stroke=0)
        x = 0
        for e in ["ENARE", "ENAMED", "REVALIDA"]:
            c.setFillColor(COR_EX[e]); c.rect(x, A4[1] - 9.25 * cm, A4[0] / 3, 0.25 * cm, fill=1, stroke=0); x += A4[0] / 3
        c.restoreState()

    def _corpo(self, c, d):
        c.saveState(); c.setFont("DV", 7.2); c.setFillColor(INK2)
        c.drawString(self.leftMargin, A4[1] - 1.2 * cm, self.titulo)
        c.drawRightString(A4[0] - self.rightMargin, A4[1] - 1.2 * cm, "ENARE · ENAMED · REVALIDA — 2021–2026")
        c.setStrokeColor(LINE); c.line(self.leftMargin, A4[1] - 1.35 * cm, A4[0] - self.rightMargin, A4[1] - 1.35 * cm)
        c.drawString(self.leftMargin, 1.0 * cm, "Fonte: base consolidada 04_BASES_DE_DADOS (cálculos em 09_SCRIPTS/analise.py)")
        c.drawRightString(A4[0] - self.rightMargin, 1.0 * cm, f"Página {d.page}")
        c.restoreState()

    def afterFlowable(self, f):
        if isinstance(f, Paragraph) and f.style.name in ("h1", "h2"):
            lvl = 0 if f.style.name == "h1" else 1
            key = f"k{id(f)}"
            self.canv.bookmarkPage(key); self.canv.addOutlineEntry(f.getPlainText(), key, level=lvl, closed=lvl > 0)
            self.notify("TOCEntry", (lvl, f.getPlainText(), self.page, key))


def tabela(df, larguras, cab=None, zebra=True, cor_cab=NAVY, negrito_col0=False, fonte=None):
    cab = cab or list(df.columns)
    dados = [[P(c, "hcell") for c in cab]]
    for _, r in df.iterrows():
        dados.append([P("" if pd.isna(v) else v, "cellb" if (negrito_col0 and j == 0) else "cell")
                      for j, v in enumerate(r.values)])
    larguras = [w * cm if w < 40 else w for w in larguras]
    W = sum(larguras); fator = (A4[0] - 3.6 * cm) / W if W > (A4[0] - 3.6 * cm) else 1
    t = Table(dados, colWidths=[w * fator for w in larguras], repeatRows=1)
    s = [("BACKGROUND", (0, 0), (-1, 0), cor_cab), ("VALIGN", (0, 0), (-1, -1), "TOP"),
         ("LINEBELOW", (0, 0), (-1, -1), 0.3, LINE), ("TOPPADDING", (0, 0), (-1, -1), 2.2),
         ("BOTTOMPADDING", (0, 0), (-1, -1), 2.2), ("LEFTPADDING", (0, 0), (-1, -1), 3),
         ("RIGHTPADDING", (0, 0), (-1, -1), 3)]
    if zebra:
        for i in range(2, len(dados), 2): s.append(("BACKGROUND", (0, i), (-1, i), ZEBRA))
    t.setStyle(TableStyle(s))
    return t


def figura(arq, legenda, largura=17):
    im = Image(os.path.join(A.GR, arq)); r = im.imageHeight / im.imageWidth
    w = min(largura * cm, A4[0] - 3.6 * cm); h = w * r
    if h > 21 * cm: h = 21 * cm; w = h / r
    im.drawWidth, im.drawHeight = w, h
    return KeepTogether([im, P(legenda, "cap")])


def caixa(texto, cor=NAVY):
    t = Table([[P(texto, "box")]], colWidths=[A4[0] - 3.6 * cm])
    t.setStyle(TableStyle([("BOX", (0, 0), (-1, -1), 0.8, cor), ("LEFTPADDING", (0, 0), (-1, -1), 8),
                           ("RIGHTPADDING", (0, 0), (-1, -1), 8), ("TOPPADDING", (0, 0), (-1, -1), 6),
                           ("BOTTOMPADDING", (0, 0), (-1, -1), 6), ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#f4f7fb"))]))
    return t


def capa(titulo, subtitulo, linhas):
    out = [Spacer(1, 1.2 * cm),
           Paragraph(titulo, ParagraphStyle("ct", fontName="DVB", fontSize=22, leading=27, textColor=colors.white)),
           Spacer(1, 0.3 * cm),
           Paragraph(subtitulo, ParagraphStyle("cs", fontName="DV", fontSize=11.5, leading=15, textColor=colors.white)),
           Spacer(1, 4.2 * cm)]
    for l in linhas:
        out.append(Paragraph(l, ParagraphStyle("cl", fontName="DV", fontSize=9.5, leading=14, textColor=INK)))
    out.append(Spacer(1, 0.6 * cm))
    out.append(Paragraph(f"Gerado em {datetime.date.today():%d/%m/%Y} a partir da base estruturada "
                         "(1 linha = 1 questão, com rastreabilidade até o PDF original).", st["small"]))
    return out


def sumario():
    toc = TableOfContents(); toc.levelStyles = [st["toc1"], st["toc2"]]
    return [NextPageTemplate("corpo"), PageBreak(), P("Sumário", "h1"), toc, PageBreak()]


# ------------------------------------------------------------------ dados
def dados():
    d = A.carregar()
    L = lambda n: pd.read_csv(os.path.join(A.OUT, n))
    return dict(d=d, rp=L("01_resumo_por_prova.csv"), areas=L("02_areas.csv"), ap=L("03_areas_por_prova_pct_validas.csv"),
                ay=L("04_areas_por_ano_pct_validas.csv"), esp=L("05_especialidades.csv"),
                T=L("06_temas_ranking_prioridade.csv"), S=L("07_subtemas_diagnosticos.csv"),
                rk=L("09_rankings_por_exame_e_area.csv"), rke=L("10_rankings_por_especialidade.csv"),
                cp=L("11_competencias_por_exame_pct.csv"), nv=L("12_nivel_cognitivo_por_exame_pct.csv"),
                H=L("14_tema_por_aplicacao_validas.csv"))


def universos(D):
    d = D["d"]; P_ = d[d.consolidado_principal]; V = P_[P_.valida]; U = V[V.conta_como_item_unico]
    return P_, V, U


def f1(x):
    return f"{x:.1f}".replace(".", ",")


# ------------------------------------------------------------------ blocos reutilizáveis
def bloco_metodologia(D):
    d = D["d"]; P_, V, U = universos(D)
    s = [P("Metodologia", "h1"),
         P("<b>Unidade de análise.</b> Cada linha da base é uma questão aplicada, identificada por prova e número "
           "(ex.: ENAMED_2026_Q037), com página do PDF, texto integral do enunciado e das alternativas, gabarito "
           "preliminar/definitivo, status (válida, anulada, excluída do cálculo) e classificação."),
         P("<b>Classificação.</b> Todas as questões foram lidas e classificadas individualmente em: grande área "
           "(Clínica Médica, Cirurgia, Ginecologia e Obstetrícia, Pediatria, Medicina Preventiva e Social), "
           "especialidade, tema, subtema (o que exatamente a questão pede), diagnóstico/condição central, "
           "competência avaliada, nível cognitivo e complexidade. Sinônimos entre lotes foram unificados em "
           "09_SCRIPTS/normalizacao.py; o rótulo original permanece na base (colunas *_original)."),
         P("<b>Universos e denominadores.</b> Os percentuais nunca misturam denominadores:"),
         tabela(pd.DataFrame([
             ["APLICADAS", "Consolidado principal (15 aplicações; reaplicação do ENAMED 2026 fora)", len(P_)],
             ["VÁLIDAS", "APLICADAS sem anuladas e sem itens excluídos do cálculo oficial", len(V)],
             ["ÚNICAS", "VÁLIDAS contando 1 vez os 50 itens idênticos do ENAMED 2025 e do Revalida 2025/2", len(U)],
             ["Reaplicação", "ENAMED 2026 reaplicação, analisada à parte", int(d.reaplicacao.sum())]]),
             [2.6 * cm, 11.4 * cm, 2.4 * cm], ["Universo", "Definição", "Questões"], negrito_col0=True),
         Spacer(1, 6),
         P("Percentual = questões do recorte ÷ total de questões do denominador indicado × 100. Exemplo: "
           "percentual de um tema no consolidado = itens únicos válidos do tema ÷ "
           f"{len(U)} × 100."),
         P("<b>Aplicações compartilhadas.</b> O ENAMED 2026 e o Revalida 2026/2 são a mesma prova, com o mesmo "
           "caderno e o mesmo gabarito, e entram uma única vez, como ENAMED 2026. O ENAMED 2025 e o Revalida 2025/2 "
           "têm as questões 1 a 50 idênticas (detecção automática por similaridade textual, "
           "05_AUDITORIA_QUESTOES/ITENS_IDENTICOS.csv). Na análise por exame cada prova conta seus próprios itens; "
           "no consolidado, esses itens contam uma vez. A nota do ENAMED é usada no ENARE (acesso direto) desde o "
           "ciclo 2025/2026, mas a prova aparece uma única vez, como ENAMED."),
         P("<b>Escore de prioridade (0–100), com foco no ENAMED.</b> O ENAMED é elaborado pelo INEP, a mesma "
           "banca do Revalida. Por isso o padrão INEP (ENAMED + Revalida, 11 aplicações) tem peso maior. "
           "Fórmula: 30% frequência INEP (raiz do nº de itens ÷ máximo) + 25% recorrência (aplicações INEP com o "
           "tema ÷ 11) + 20% presença recente (aplicações INEP de 2025–2026 com o tema ÷ 5) + 10% presença nos "
           "três exames + 10% frequência global (inclui ENARE) + 5% proporção de questões de raciocínio clínico "
           "(diagnóstico, exame ou conduta), usada como indicador de relevância prática. "
           "Faixas: ≥55 muito alta; 42–54,9 alta; 28–41,9 intermediária; &lt;28 complementar. "
           "Frequência histórica não é previsão: o escore ordena o estudo e não garante cobrança."),
         P("<b>Tendência.</b> Compara a participação do tema nas provas INEP de 2022–2023 com a de 2025–2026. Com "
           "menos de 4 itens nos dois períodos somados, o resultado é marcado como “dados insuficientes”. Essa "
           "comparação é descritiva, sem teste estatístico, porque há poucas aplicações por ano."),
         ]
    return s


def bloco_inventario(D, filtro=None):
    rp = D["rp"].copy()
    if filtro: rp = rp[rp.exame == filtro]
    cfg = {e["id"]: e for e in CFG}
    rows = []
    for _, r in rp.iterrows():
        e = cfg[r.exame_id]
        fonte = link("prova", e["url_prova"]) if e.get("url_prova") else "cópia do Drive"
        if e.get("url_gabarito"): fonte += " · " + link("gabarito", e["url_gabarito"])
        rows.append([A.rotulo(r.exame_id), e.get("data", "")[:22], e.get("banca", ""), int(r.aplicadas), int(r.anuladas),
                     int(r.excluidas_calculo), int(r.validas), int(r.com_figura),
                     "PENDENTE" if r.gabarito_pendente else "oficial", fonte])
    df = pd.DataFrame(rows)
    return [P("Inventário das provas e quantidade de questões", "h1"),
            P("Cada aplicação foi identificada pelo cabeçalho do próprio caderno. Os nomes dos arquivos do Drive "
              "estavam deslocados em um ano. Há um único tipo de caderno por aplicação, sem duplicação. Os links "
              "levam ao documento oficial quando ele existe."),
            tabela(df, [2.6, 2.4, 2.4, 1.3, 1.3, 1.3, 1.2, 1.2, 1.6, 2.6],
                   ["Prova", "Data", "Banca", "Aplic.", "Anul.", "Excl.", "Válid.", "Fig.", "Gabarito", "Fontes"]),
            P("Aplic. = aplicadas; Anul. = anuladas; Excl. = válidas excluídas do cálculo oficial (modelo TRI do INEP); "
              "Fig. = questões com figura/imagem. Gabarito PENDENTE = fonte não oficial (ver Pendências).", "cap")]


def bloco_areas(D, exame=None):
    P_, V, U = universos(D)
    sub = V[V.exame == exame] if exame else U
    den = len(sub)
    t = sub.area.value_counts().reindex(A.AREAS).fillna(0).astype(int)
    df = pd.DataFrame({"Grande área": [A.AREA_NOME[a] for a in A.AREAS], "Questões": t.values,
                       "%": [f1(100 * v / den) for v in t.values]})
    out = [P("Distribuição por grande área", "h1"),
           P(f"Denominador: {den} questões {'válidas do ' + exame if exame else 'únicas válidas do consolidado'}."),
           KeepTogether(tabela(df, [7, 3, 3]))]
    ids = sorted(sub.exame_id.unique())
    out.append(Spacer(1, 6))
    ap = D["ap"][D["ap"].exame_id.isin(ids)]
    df2 = ap.assign(exame_id=ap.exame_id.map(A.rotulo))[["exame_id", "validas"] + A.AREAS]
    df2[A.AREAS] = df2[A.AREAS].map(f1)
    out += [P("Por prova (% das questões válidas de cada prova)", "h2"),
            KeepTogether(tabela(df2, [4, 2, 2, 2, 2, 2, 2], ["Prova", "Válidas", "CM %", "CIR %", "GO %", "PED %", "PREV %"]))]
    if not exame:
        out += [Spacer(1, 6), figura("g01_areas_por_prova.png", "Figura — Participação de cada grande área por prova "
                                     "(% das questões válidas de cada prova)."),
                figura("g02_areas_por_ano.png", "Figura — Grandes áreas por ano de aplicação (% das válidas do ano; "
                                                "anos com várias aplicações somados).", 15)]
    return out


def bloco_especialidades(D, exame=None, n=45):
    P_, V, U = universos(D)
    sub = V[V.exame == exame] if exame else U
    den = len(sub)
    e = sub.groupby(["area", "especialidade"]).size().rename("n").reset_index().sort_values("n", ascending=False).head(n)
    e["pct"] = (100 * e.n / den).map(f1); e["area"] = e.area.map(A.AREA_NOME)
    out = [P("Distribuição por especialidade", "h1"),
           P(f"Denominador: {den} questões {'válidas do ' + exame if exame else 'únicas válidas'}. "
             f"Mostradas as {min(n, len(e))} especialidades mais frequentes; a lista completa está na planilha."),
           tabela(e[["especialidade", "area", "n", "pct"]], [6, 5, 2, 2], ["Especialidade", "Grande área", "Questões", "%"])]
    if not exame:
        out.append(figura("g09_especialidades.png", "Figura — 25 especialidades mais frequentes (itens únicos válidos)."))
    return out


def bloco_ranking_temas(D, n=80):
    T = D["T"].sort_values(["n", "n_provas"], ascending=False).head(n).copy()
    T["pct"] = T.pct_unicas.map(f1)
    T["area"] = T.area.map(A.AREA_NOME)
    df = T[["tema", "area", "n_ENARE", "n_ENAMED", "n_REVALIDA", "n", "pct", "n_provas", "n_anos"]]
    return [P("Ranking dos temas mais cobrados", "h1"),
            P("Total e % = itens únicos válidos do consolidado. As colunas por exame contam as questões válidas "
              "de cada exame, então os 50 itens compartilhados entre o ENAMED 2025 e o Revalida 2025/2 aparecem "
              "nas duas colunas. Provas = número de aplicações, entre as 15, em que o tema apareceu. Anos = número "
              "de anos distintos."),
            tabela(df, [5.2, 3.2, 1.3, 1.4, 1.6, 1.2, 1.2, 1.3, 1.1],
                   ["Tema", "Grande área", "ENARE", "ENAMED", "REVALIDA", "Total", "%", "Provas", "Anos"], negrito_col0=True),
            Spacer(1, 6), figura("g03_top30_temas.png", "Figura — 30 temas mais frequentes, com a cor da grande área.")]


def bloco_subtemas(D, n=70):
    S = D["S"].head(n).copy(); S["area"] = S.area.map(A.AREA_NOME); S["pct"] = S.pct_unicas.map(f1)
    return [P("Ranking dos subtemas (diagnósticos e condições)", "h1"),
            P("Este é o nível mais específico: o diagnóstico ou a condição central da questão. Ele mostra, por "
              "exemplo, que dentro de “Síndromes hipertensivas da gestação” o que se repete é a pré-eclâmpsia com "
              "sinais de gravidade. Denominador: itens únicos válidos."),
            tabela(S[["diagnostico", "tema", "area", "n", "pct", "provas"]], [4.2, 4, 2.6, 1.1, 1.1, 5],
                   ["Diagnóstico/condição", "Tema", "Área", "N", "%", "Provas em que apareceu"], negrito_col0=True)]


def bloco_comparacao(D):
    T = D["T"].copy()
    top = T.sort_values("n", ascending=False).head(45)
    df = top.assign(**{e: top[f"n_{e}"].astype(str) + " (" + top[f"pct_{e}"].map(f1) + "%)" for e in A.EXAMES})
    df = df[["tema"] + A.EXAMES + ["sobreposicao_3_exames"]]
    tres = T[T.n_exames_distintos == 3]
    car = []
    for e in A.EXAMES:
        outros = [o for o in A.EXAMES if o != e]
        c = T[(T[f"n_{e}"] >= 2) & (T[[f"n_{o}" for o in outros]].sum(axis=1) == 0)].sort_values(f"n_{e}", ascending=False)
        car.append(f"<b>{e}:</b> " + (", ".join(f"{r.tema} ({r[f'n_{e}']})" for _, r in c.head(12).iterrows()) or "—"))
    cp = D["cp"].set_index("competencia_nome"); nv = D["nv"].set_index("nivel_cognitivo_nome")
    frase = []
    for e in A.EXAMES:
        if e in cp.columns:
            c3 = cp[e].sort_values(ascending=False).head(3)
            frase.append(f"<b>{e}</b>: " + "; ".join(f"{k} {f1(v)}%" for k, v in c3.items()) +
                         f". Memorização {f1(nv.loc['Memorização', e])}%, aplicação {f1(nv.loc['Aplicação', e])}%.")
    return [P("Comparação entre ENARE, ENAMED e REVALIDA", "h1"),
            P(f"<b>{len(tres)} temas</b> aparecem nos três exames, de um total de {len(T)} temas distintos. "
              "A matriz abaixo mostra os 45 temas mais frequentes, com o número de questões válidas e o % das "
              "válidas de cada exame."),
            tabela(df, [6, 3, 3, 3, 2.2], ["Tema", "ENARE", "ENAMED", "REVALIDA", "Nos 3?"], negrito_col0=True),
            P("Temas característicos de um único exame (≥2 questões nele e nenhuma nos outros)", "h2")] + \
           [P(x) for x in car] + \
           [P("Competências e nível cognitivo", "h2"), *[P(x) for x in frase],
            P("O ENARE (Ebserh: AOCP até 2023, FGV em 2024) tem proporção maior de questões conceituais e de "
              "memorização, como classificações, epônimos e conceitos de fisiopatologia. O INEP (Revalida e "
              "ENAMED) concentra questões de aplicação: casos clínicos que pedem diagnóstico e conduta no "
              "contexto do SUS e da APS. A diferença aparece nos gráficos abaixo e é calculada sobre as questões "
              "válidas de cada exame."),
            figura("g05_competencias_por_exame.png", "Figura — Competência avaliada (% das válidas de cada exame)."),
            figura("g06_nivel_cognitivo.png", "Figura — Nível cognitivo predominante (% das válidas de cada exame).", 13),
            figura("g04_heatmap_temas_aplicacoes.png", "Figura — Mapa de calor: questões válidas por tema e aplicação "
                   "(40 temas de maior prioridade). As linhas verticais separam ENARE, Revalida e ENAMED.")]


def bloco_tendencias(D):
    T = D["T"]
    up = T[T.tendencia_INEP == "aumento"].sort_values("pct_INEP_2025_2026", ascending=False)
    dn = T[T.tendencia_INEP == "redução"].sort_values("pct_INEP_2022_2023", ascending=False)
    fmt = lambda df: pd.DataFrame({"Tema": df.tema, "2022–23 %": df.pct_INEP_2022_2023.map(f1),
                                   "2025–26 %": df.pct_INEP_2025_2026.map(f1), "Anos": df.anos})
    cons = T[(T.n_anos >= 5)].sort_values(["n_anos", "n"], ascending=False)
    return [P("Tendências temporais", "h1"),
            P("Base: questões únicas e válidas do padrão INEP. A participação de cada tema em 2022–2023 é "
              "comparada com 2025–2026. São só 4 a 5 aplicações por período, então trate os resultados como "
              "sinais de mudança no perfil, não como tendência estatística."),
            figura("g07_competencias_INEP_tempo.png", "Figura — Perfil de competências nas provas INEP por ano "
                   "(% das válidas INEP do ano)."),
            P(f"Temas com participação maior em 2025–2026 ({len(up)})", "h2"),
            tabela(fmt(up.head(40)), [7, 2.5, 2.5, 5], negrito_col0=True),
            P(f"Temas com participação menor em 2025–2026 ({len(dn)})", "h2"),
            tabela(fmt(dn.head(30)), [7, 2.5, 2.5, 5], negrito_col0=True),
            P(f"Temas presentes em 5 ou 6 anos distintos ({len(cons)}): recorrência contínua", "h2"),
            P(", ".join(f"{r.tema} ({r.n_anos} anos)" for _, r in cons.iterrows()))]


def bloco_prioridades(D):
    T = D["T"]
    out = [P("Matriz de prioridades de estudo (foco ENAMED)", "h1"),
           P("Cada faixa reúne temas com escore semelhante. O escore combina frequência no padrão INEP, "
             "recorrência entre aplicações, presença recente (2025–2026), presença nos três exames, frequência "
             "global e proporção de questões de raciocínio clínico. A fórmula está na Metodologia."),
           figura("g08_matriz_prioridade.png", "Figura — Cada ponto é um tema: aplicações INEP em que apareceu (eixo x) × "
                  "número de questões INEP (eixo y). A cor indica a faixa de prioridade.")]
    for faixa in ["1 - Muito alta", "2 - Alta"]:
        sub = T[T.prioridade == faixa]
        df = pd.DataFrame({"#": sub.rank_prioridade, "Tema": sub.tema, "Área": sub.area,
                           "Escore": sub.score_prioridade.map(f1), "N INEP": sub.n_INEP,
                           "Provas INEP (de 11)": sub.provas_INEP, "Recentes (de 5)": sub.provas_INEP_recentes,
                           "Total 3 exames": sub.n, "Tendência": sub.tendencia_INEP})
        out += [P(f"Prioridade {faixa[4:].lower()} ({len(sub)} temas)", "h2"),
                tabela(df, [0.9, 5.4, 1.3, 1.4, 1.4, 1.9, 1.8, 1.7, 2.6], cor_cab=COR_PRI[faixa], negrito_col0=False)]
    sub = T[T.prioridade == "3 - Intermediária"]
    out += [P(f"Prioridade intermediária ({len(sub)} temas)", "h2"),
            P(", ".join(f"{r.tema} ({r.n})" for _, r in sub.iterrows()))]
    out += [P("Prioridades por grande área", "h2")]
    for a in A.AREAS:
        s = T[(T.area == a) & T.prioridade.isin(["1 - Muito alta", "2 - Alta"])]
        out.append(P(f"<b>{A.AREA_NOME[a]}:</b> " + ", ".join(f"{r.tema} ({r.score_prioridade:.0f})" for _, r in s.iterrows())))
    out += [P("Prioridades por especialidade (temas de prioridade muito alta e alta)", "h2")]
    s = T[T.prioridade.isin(["1 - Muito alta", "2 - Alta"])].groupby("especialidade").tema.apply(lambda x: ", ".join(x))
    out.append(tabela(pd.DataFrame({"Especialidade": s.index, "Temas": s.values}), [4.5, 12.5], negrito_col0=True))
    return out


def fichas(D, exame=None, min_n=2, titulo="Fichas dos temas: repetições e formas de cobrança"):
    """Para cada tema, lista TODAS as questões (prova + número) com subtema, diagnóstico e competência."""
    P_, V, U = universos(D)
    base = V[V.exame == exame] if exame else U
    T = D["T"].set_index("tema")
    out = [P(titulo, "h1"),
           P("Cada ficha mostra quantas vezes o tema apareceu, em quais provas e anos, e de que forma foi cobrado: "
             "o subtema exato, o diagnóstico central e a competência exigida. Os temas estão agrupados por grande "
             "área e ordenados pelo escore de prioridade. A coluna Gab. traz o gabarito definitivo; “ANULADA” "
             "indica questão anulada e excluída das contagens." if not exame else
             "Cada ficha lista as questões deste exame no tema, com o subtema, o diagnóstico central e a competência "
             "exigida. Os temas estão ordenados pelo número de questões no exame.")]
    for a in A.AREAS:
        sa = base[base.area == a]
        cnt = sa.tema.value_counts()
        temas = cnt[cnt >= min_n].index.tolist()
        temas.sort(key=lambda t: (-(T.loc[t, "score_prioridade"] if t in T.index else 0) if not exame else -cnt[t], t))
        out += [CondPageBreak(6 * cm), P(f"{A.AREA_NOME[a]}", "h2"),
                P(f"{len(sa)} questões; {sa.tema.nunique()} temas; {len(temas)} temas com ≥{min_n} questões.", "small")]
        for t in temas:
            q = sa[sa.tema == t].sort_values(["ano_aplicacao", "exame_id", "numero"])
            comp = q.competencia_nome.value_counts()
            cab = (f"<b>{t}</b>  ·  {len(q)} questões  ·  {q.exame_id.nunique()} provas  ·  anos "
                   f"{', '.join(map(str, sorted(q.ano_aplicacao.unique())))}")
            if t in T.index:
                r = T.loc[t]
                meta = (f"Prioridade ENAMED: <b>{r.prioridade[4:]}</b> (escore {f1(r.score_prioridade)}; INEP {r.n_INEP} "
                        f"questões em {r.provas_INEP}/11 aplicações; tendência {r.tendencia_INEP}). ")
            else:
                meta = "Tema sem questão válida no consolidado de itens únicos (fora do escore de prioridade). "
            meta += "Formas de cobrança: " + "; ".join(f"{k} {v}" for k, v in comp.items()) + "."
            rows = pd.DataFrame({"Prova · Q": q.exame_id.map(A.rotulo) + " · Q" + q.numero.astype(str),
                                 "Subtema (o que foi pedido)": q.subtema, "Diagnóstico/condição": q.diagnostico.fillna(""),
                                 "Competência": q.competencia_nome, "Gab.": q.gabarito_definitivo.fillna("")})
            tb = tabela(rows, [3.3, 6.6, 3.6, 2.6, 1.1], cor_cab=COR_AR[a])
            out.append(KeepTogether([P(cab, "h3"), P(meta, "small"), Spacer(1, 2), tb]) if len(q) <= 12
                       else KeepTogether([P(cab, "h3"), P(meta, "small")]))
            if len(q) > 12: out.append(tb)
        um = cnt[cnt < min_n].index.tolist()
        if um:
            out.append(P(f"<b>Temas com 1 questão ({len(um)}):</b> " + "; ".join(
                f"{t} ({A.rotulo(sa[sa.tema == t].exame_id.iloc[0])} Q{sa[sa.tema == t].numero.iloc[0]})" for t in sorted(um)),
                "small"))
    return out


def bloco_anuladas(D, exame=None):
    d = D["d"]; x = d[(d.anulada | d.excluida_calculo_oficial)]
    if exame: x = x[x.exame == exame]
    x = x.sort_values(["exame_id", "numero"])
    df = pd.DataFrame({"Prova · Q": x.exame_id.map(A.rotulo) + " · Q" + x.numero.astype(str), "Status": x.status.str.replace("_", " "),
                       "Tema": x.tema, "Gab. prelim.": x.gabarito_preliminar.fillna(""),
                       "Gab. def.": x.gabarito_definitivo.fillna(""), "Fonte": x.tipo_fonte})
    return [P("Questões anuladas e excluídas do cálculo", "h1"),
            P(f"{int(x.anulada.sum())} anuladas e {int(x.excluida_calculo_oficial.sum())} excluídas do cálculo "
              "oficial. Todas estão identificadas pelo documento oficial. Elas permanecem classificadas por tema, "
              "porque mostram o que a banca quis cobrar, mas não entram nos denominadores de questões válidas."),
            tabela(df, [3.3, 4.6, 4.4, 1.5, 1.5, 3.4])]


def bloco_pendencias():
    pend = pd.read_csv(path("11_PENDENCIAS/PENDENCIAS_DOCUMENTAIS.csv"))
    return [P("Limitações e pendências documentais", "h1"),
            P("Os problemas documentais estão listados abaixo e repetidos na aba “Pendências documentais” da "
              "planilha."),
            tabela(pend, [3.5, 7.5, 6], negrito_col0=True)]


def bloco_referencias():
    linhas = [P("Referências e links oficiais", "h1")]
    for k, v in LINKS.items(): linhas.append(P(f"{k}: {link(v, v)}", "small"))
    for e in CFG:
        if e.get("url_prova"):
            linhas.append(P(f"{A.rotulo(e['id'])}: {link('caderno', e['url_prova'])}" +
                            (f" · {link('gabarito', e['url_gabarito'])}" if e.get("url_gabarito") else ""), "small"))
    linhas.append(P("Arquivos locais: 01_PROVAS_ORIGINAIS (cadernos), 02_GABARITOS_E_RECURSOS (gabaritos), "
                    "04_BASES_DE_DADOS (base), 06_ANALISE_ESTATISTICA (tabelas), 09_SCRIPTS (código).", "small"))
    return linhas


# ------------------------------------------------------------------ documentos
def gerar(nome, titulo, sub, linhas_capa, corpo):
    os.makedirs(path("07_RELATORIOS_PDF"), exist_ok=True)
    fn = path(f"07_RELATORIOS_PDF/{nome}")
    doc = Doc(fn, titulo)
    doc.multiBuild(capa(titulo, sub, linhas_capa) + sumario() + corpo)
    print(nome, doc.page, "páginas")


def geral(D):
    P_, V, U = universos(D); T = D["T"]
    mt = T[T.prioridade == "1 - Muito alta"]
    resumo = [P("Resumo executivo", "h1"),
              caixa(f"<b>Base:</b> {len(D['d'])} questões de 16 aplicações (4 ENARE, 9 Revalida, 2 ENAMED e a "
                    f"reaplicação do ENAMED 2026), todas classificadas uma a uma. O consolidado principal tem "
                    f"{len(P_)} questões aplicadas, {len(V)} válidas e {len(U)} itens únicos válidos, distribuídos "
                    f"em {len(T)} temas.<br/><br/>"
                    f"<b>Para o ENAMED:</b> {len(mt)} temas formam a prioridade muito alta. Juntos, somam "
                    f"{int(mt.n_INEP.sum())} das {int(T.n_INEP.sum())} questões INEP únicas e válidas "
                    f"({f1(100 * mt.n_INEP.sum() / T.n_INEP.sum())}%). Os dez primeiros: "
                    + ", ".join(mt.tema.head(10)) + ".", COR_PRI["1 - Muito alta"]),
              Spacer(1, 8),
              P("Como usar este relatório", "h2"),
              P("1) Leia primeiro a Matriz de prioridades para definir a ordem de estudo. 2) Para cada tema, "
                "abra a Ficha no anexo: ela lista as questões já cobradas, com o subtema exato e a competência "
                "exigida, e cada questão pode ser consultada na planilha pela coluna id_questao. 3) Use os rankings "
                "de subtemas para saber o que estudar dentro de cada tema."),
              P("Objetivos", "h2"),
              P("Mapear o que foi cobrado no ENARE (2021/2022 a 2024/2025), no ENAMED (2025 e 2026) e no Revalida "
                "(2022/1 a 2026/1): grande área, especialidade, tema, subtema, competência e nível cognitivo. A "
                "partir disso, medir repetições e tendências e montar uma lista de prioridades de estudo justificada, "
                "com foco no ENAMED.")]
    corpo = (resumo + bloco_metodologia(D) + bloco_inventario(D) + bloco_areas(D) + bloco_especialidades(D) +
             bloco_ranking_temas(D) + bloco_subtemas(D) + bloco_comparacao(D) + bloco_tendencias(D) +
             bloco_prioridades(D) + bloco_anuladas(D) + bloco_pendencias() + bloco_referencias() +
             [PageBreak()] + fichas(D, titulo="Anexo — Fichas dos temas: repetições e formas de cobrança"))
    gerar("RELATORIO_GERAL_ENARE_ENAMED_REVALIDA_2021_2026.pdf", "Relatório Geral — ENARE, ENAMED e REVALIDA",
          "Auditoria estatística questão a questão · 2021–2026 · foco em preparação para o ENAMED",
          [f"Aplicações analisadas: 16 · Questões: {len(D['d'])} · Itens únicos válidos do consolidado: {len(U)}",
           "Grandes áreas · especialidades · temas · subtemas · competências · tendências · prioridades"], corpo)


def por_exame(D, exame, nome, titulo, periodo):
    P_, V, U = universos(D); sub = V[V.exame == exame]
    rk = D["rk"][D["rk"].recorte == exame].copy(); rk["pct"] = rk.pct.map(f1)
    T = D["T"]
    intro = [P(f"Visão geral do {exame}", "h1"),
             caixa(f"{sub.exame_id.nunique()} aplicações · {len(P_[P_.exame == exame])} questões aplicadas · "
                   f"{len(sub)} válidas · {sub.tema.nunique()} temas distintos. Todos os percentuais deste "
                   f"relatório usam como denominador as questões válidas do {exame} ({len(sub)}), salvo indicação "
                   "em contrário.")]
    if exame == "ENAMED":
        intro.append(P("O ENAMED 2026 é a mesma prova do Revalida 2026/2 e aparece aqui uma única vez. A reaplicação "
                       "do ENAMED 2026 é analisada no fim, em seção própria. Como o ENAMED é elaborado pelo INEP, "
                       "o relatório do Revalida, da mesma banca, complementa esta análise."))
    if exame == "ENARE":
        intro.append(P("O ENARE teve prova própria até o ciclo 2024/2025. A partir de 2025/2026, o acesso direto "
                       "usa a nota do ENAMED, que tem relatório próprio."))
    corpo = intro + bloco_inventario(D, exame) + bloco_areas(D, exame) + bloco_especialidades(D, exame, 40)
    corpo += [P(f"Temas mais cobrados no {exame}", "h1"),
              tabela(rk[["rank", "tema", "n", "pct"]], [1.2, 10, 2, 2], ["#", "Tema", "Questões", "% válidas"])]
    s = sub[sub.diagnostico.fillna("") != ""].diagnostico.value_counts()
    s = s[s >= 2]
    if len(s):
        corpo += [P("Diagnósticos e condições que se repetem", "h2"),
                  P("; ".join(f"{k} ({v})" for k, v in s.items()))]
    cp = sub.competencia_nome.value_counts(); nv = sub.nivel_cognitivo_nome.value_counts()
    corpo += [P("Competências e nível cognitivo", "h2"),
              tabela(pd.DataFrame({"Competência": cp.index, "Questões": cp.values,
                                   "%": (100 * cp / len(sub)).map(f1).values}), [8, 3, 3]),
              Spacer(1, 4),
              tabela(pd.DataFrame({"Nível cognitivo": nv.index, "Questões": nv.values,
                                   "%": (100 * nv / len(sub)).map(f1).values}), [8, 3, 3])]
    if exame == "ENAMED":
        mt = T[T.prioridade.isin(["1 - Muito alta", "2 - Alta"])]
        corpo += [P("Prioridades para o ENAMED (padrão INEP: ENAMED + Revalida)", "h1"),
                  tabela(pd.DataFrame({"#": mt.rank_prioridade, "Tema": mt.tema, "Área": mt.area,
                                       "Faixa": mt.prioridade.str[4:], "No ENAMED": mt.n_ENAMED,
                                       "INEP (11 aplic.)": mt.n_INEP, "Tendência": mt.tendencia_INEP}),
                         [1, 6, 1.4, 2.4, 2, 2.4, 2.6], negrito_col0=False)]
        d = D["d"]; re_ = d[d.reaplicacao & d.valida]
        rv = re_.area.value_counts().reindex(A.AREAS).fillna(0).astype(int)
        corpo += [P("Reaplicação do ENAMED 2026 (análise separada)", "h1"),
                  P(f"{int(d.reaplicacao.sum())} questões aplicadas, {len(re_)} válidas. Ela não entra no "
                    "consolidado principal, mas é um bom simulado adicional do padrão INEP."),
                  tabela(pd.DataFrame({"Área": [A.AREA_NOME[a] for a in A.AREAS], "Válidas": rv.values,
                                       "%": (100 * rv / len(re_)).map(f1).values}), [7, 3, 3]),
                  P("Temas da reaplicação: " + "; ".join(f"{k} ({v})" for k, v in re_.tema.value_counts().items()),
                    "small")]
    corpo += bloco_anuladas(D, exame) + [PageBreak()] + fichas(D, exame, min_n=1,
                                                               titulo=f"Fichas dos temas do {exame}")
    gerar(nome, titulo, f"Análise exclusiva do {exame} · {periodo}",
          [f"Aplicações: {sub.exame_id.nunique()} · Questões válidas: {len(sub)}"], corpo)


def ranking(D):
    P_, V, U = universos(D); T = D["T"]; rk = D["rk"]; rke = D["rke"]
    corpo = [P("Ranking geral", "h1"),
             P(f"Denominador: {len(U)} itens únicos válidos (15 aplicações).")]
    g = T.sort_values(["n", "n_provas"], ascending=False).head(120)
    corpo.append(tabela(pd.DataFrame({"#": g.rank_frequencia_geral, "Tema": g.tema, "Área": g.area, "N": g.n,
                                      "%": g.pct_unicas.map(f1), "ENARE": g.n_ENARE, "ENAMED": g.n_ENAMED,
                                      "REVALIDA": g.n_REVALIDA, "Provas": g.n_provas, "Anos": g.anos}),
                        [1, 5.4, 1.3, 1, 1.1, 1.3, 1.4, 1.6, 1.3, 3.6], negrito_col0=False))
    corpo.append(figura("g03_top30_temas.png", "Figura — 30 temas mais frequentes."))
    for e in A.EXAMES:
        r = rk[rk.recorte == e]
        corpo += [P(f"Ranking — {e}", "h1"), P(f"Denominador: {int(r.denominador.iloc[0])} questões válidas do {e}."),
                  tabela(r.assign(pct=r.pct.map(f1))[["rank", "tema", "n", "pct"]], [1.2, 10, 2, 2],
                         ["#", "Tema", "Questões", "%"])]
    corpo.append(P("Ranking por grande área", "h1"))
    for a in A.AREAS:
        r = rk[rk.recorte == A.AREA_NOME[a]]
        corpo += [P(A.AREA_NOME[a], "h2"), P(f"Denominador: {int(r.denominador.iloc[0])} itens únicos válidos da área.", "small"),
                  tabela(r.assign(pct=r.pct.map(f1))[["rank", "tema", "n", "pct"]], [1.2, 10, 2, 2],
                         ["#", "Tema", "Questões", "% da área"], cor_cab=COR_AR[a])]
    corpo.append(P("Ranking por especialidade", "h1"))
    for (ar, es), r in rke.groupby(["area", "especialidade"], sort=False):
        if r.denominador.iloc[0] < 5: continue
        corpo.append(KeepTogether([P(f"{es} <font size=8 color='#666666'>({ar}; {int(r.denominador.iloc[0])} questões)</font>", "h3"),
                                   P("; ".join(f"{x.tema} {x.n} ({f1(x.pct)}%)" for x in r.itertuples()), "small")]))
    corpo += [CondPageBreak(14 * cm), P("Evolução temporal", "h1"),
              figura("g04_heatmap_temas_aplicacoes.png", "Figura — Questões válidas por tema e aplicação."),
              P("Variação no padrão INEP (2022–2023 → 2025–2026)", "h2"),
              tabela(T[T.tendencia_INEP.isin(["aumento", "redução"])].sort_values("tendencia_INEP")[
                         ["tema", "pct_INEP_2022_2023", "pct_INEP_2025_2026", "tendencia_INEP"]].assign(
                  pct_INEP_2022_2023=lambda x: x.pct_INEP_2022_2023.map(f1),
                  pct_INEP_2025_2026=lambda x: x.pct_INEP_2025_2026.map(f1)),
                  [8, 3, 3, 3], ["Tema", "2022–23 %", "2025–26 %", "Tendência"])]
    gerar("RANKING_TEMAS_MAIS_COBRADOS_2021_2026.pdf", "Ranking dos Temas Mais Cobrados",
          "ENARE · ENAMED · REVALIDA — 2021–2026", ["Ranking geral, por exame, por grande área e por especialidade; "
                                                    "frequência absoluta, percentual e evolução temporal"], corpo)


def main(quais=("geral", "enare", "enamed", "revalida", "ranking")):
    D = dados()
    if "geral" in quais: geral(D)
    if "enare" in quais: por_exame(D, "ENARE", "RELATORIO_ENARE_2021_2026.pdf", "Relatório ENARE", "ciclos 2021/2022 a 2024/2025")
    if "enamed" in quais: por_exame(D, "ENAMED", "RELATORIO_ENAMED_2025_2026.pdf", "Relatório ENAMED", "2025 e 2026 (+ reaplicação)")
    if "revalida" in quais: por_exame(D, "REVALIDA", "RELATORIO_REVALIDA_2022_2026.pdf", "Relatório REVALIDA", "2022/1 a 2026/1 (1ª etapa)")
    if "ranking" in quais: ranking(D)


if __name__ == "__main__":
    import sys
    main(sys.argv[1:] or ("geral", "enare", "enamed", "revalida", "ranking"))
