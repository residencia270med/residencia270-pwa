"""Análise estatística a partir da base consolidada (nenhuma frequência é calculada à mão).

Universos e denominadores (nunca misturados):
  APLICADAS  : todas as questões do consolidado principal (sem reaplicação), incluindo anuladas.
  VALIDAS    : APLICADAS menos anuladas e menos itens excluídos do cálculo oficial.
  UNICAS     : VALIDAS contando uma única vez os itens idênticos aplicados no mesmo dia em dois exames
               (ENAMED 2025 x Revalida 2025/2, Q1–50). É o denominador do consolidado geral.
Percentual = questões do recorte / total de questões do denominador declarado × 100.

Saídas: 06_ANALISE_ESTATISTICA/*.csv e 08_GRAFICOS/*.png
"""
import os
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from config import path

OUT = path("06_ANALISE_ESTATISTICA"); GR = path("08_GRAFICOS")
os.makedirs(OUT, exist_ok=True); os.makedirs(GR, exist_ok=True)

COR_EXAME = {"ENARE": "#257de0", "ENAMED": "#f47230", "REVALIDA": "#00b894"}
AREAS = ["CM", "CIR", "GO", "PED", "PREV"]
AREA_NOME = {"CM": "Clínica Médica", "CIR": "Cirurgia", "GO": "Ginecologia e Obstetrícia", "PED": "Pediatria",
             "PREV": "Preventiva"}
COR_AREA = {"CM": "#257de0", "CIR": "#f47230", "GO": "#00b894", "PED": "#f2a600", "PREV": "#ee7fac"}
EXAMES = ["ENARE", "ENAMED", "REVALIDA"]
INK, INK2, GRID = "#191919", "#666666", "#e6e6e6"
plt.rcParams.update({"font.size": 9, "axes.edgecolor": "#bbbbbb", "axes.labelcolor": INK2, "xtick.color": INK2,
                     "ytick.color": INK2, "axes.spines.top": False, "axes.spines.right": False,
                     "axes.grid": True, "grid.color": GRID, "grid.linewidth": 0.6, "axes.axisbelow": True,
                     "figure.dpi": 100, "savefig.dpi": 200, "savefig.bbox": "tight"})

RECENTES_INEP = ["REVALIDA_2025-1", "REVALIDA_2025-2", "ENAMED_2025", "ENAMED_2026", "REVALIDA_2026-1"]


def rotulo(eid):
    return (eid.replace("_REAPLICACAO", " reaplic.").replace("REVALIDA_", "Revalida ").replace("ENAMED_", "ENAMED ")
            .replace("ENARE_", "ENARE ").replace("-", "/"))


def carregar():
    d = pd.read_csv(path("04_BASES_DE_DADOS/BASE_CONSOLIDADA_QUESTOES.csv"), dtype={"gabarito_definitivo": str})
    d["valida"] = ~d.anulada & ~d.excluida_calculo_oficial
    return d


def pct(n, den):
    if np.isscalar(den) and not den:
        return np.nan
    return np.round(100 * n / den, 1)


def salvar(df, nome):
    df.to_csv(os.path.join(OUT, nome), index=False, encoding="utf-8-sig")
    return df


def main():
    d = carregar()
    P = d[d.consolidado_principal]                 # 15 aplicações, sem reaplicação
    V = P[P.valida]
    U = V[V.conta_como_item_unico]
    apps = P.drop_duplicates("exame_id")[["exame_id", "exame", "ano_aplicacao"]].reset_index(drop=True)
    n_apps = len(apps)

    # ---------------- Resumo por prova
    rp = d.groupby("exame_id").agg(exame=("exame", "first"), ciclo=("ciclo", "first"), ano=("ano_aplicacao", "first"),
                                   aplicadas=("numero", "size"), anuladas=("anulada", "sum"),
                                   excluidas_calculo=("excluida_calculo_oficial", "sum"), validas=("valida", "sum"),
                                   com_figura=("tem_figura", "sum"),
                                   gabarito_pendente=("gabarito_pendente_validacao", "sum"),
                                   reaplicacao=("reaplicacao", "first")).reset_index()
    for a in AREAS:
        rp[f"n_{a}"] = rp.exame_id.map(d[d.area == a].groupby("exame_id").size()).fillna(0).astype(int)
        rp[f"pct_{a}"] = pct(rp[f"n_{a}"], rp.aplicadas)
    salvar(rp, "01_resumo_por_prova.csv")

    # ---------------- Áreas
    linhas = []
    for nome, sub, den_nome in [("Consolidado (itens únicos válidos)", U, "UNICAS"),
                                ("Consolidado (aplicadas, incl. anuladas)", P, "APLICADAS")] + \
                               [(f"{e} (válidas)", V[V.exame == e], "VALIDAS") for e in EXAMES]:
        den = len(sub)
        for a in AREAS:
            n = int((sub.area == a).sum())
            linhas.append(dict(recorte=nome, denominador=den_nome, total=den, area=AREA_NOME[a], n=n, pct=pct(n, den)))
    areas = salvar(pd.DataFrame(linhas), "02_areas.csv")
    ap = V.groupby(["exame_id", "area"]).size().unstack(fill_value=0)[AREAS]
    ap_pct = (ap.div(ap.sum(1), axis=0) * 100).round(1)
    ap_pct.insert(0, "validas", ap.sum(1)); salvar(ap_pct.reset_index(), "03_areas_por_prova_pct_validas.csv")
    ay = V.groupby(["ano_aplicacao", "area"]).size().unstack(fill_value=0)[AREAS]
    ay_pct = (ay.div(ay.sum(1), axis=0) * 100).round(1); ay_pct.insert(0, "validas", ay.sum(1))
    salvar(ay_pct.reset_index(), "04_areas_por_ano_pct_validas.csv")

    # ---------------- Especialidades
    esp = U.groupby(["area", "especialidade"]).size().rename("n").reset_index()
    esp["pct_unicas"] = pct(esp.n, len(U))
    for e in EXAMES:
        sub = V[V.exame == e]
        esp[f"n_{e}"] = esp.set_index(["area", "especialidade"]).index.map(
            sub.groupby(["area", "especialidade"]).size()).fillna(0).astype(int)
        esp[f"pct_{e}"] = pct(esp[f"n_{e}"], len(sub))
    esp = salvar(esp.sort_values("n", ascending=False), "05_especialidades.csv")

    # ---------------- Temas: frequência, recorrência, comparação
    def agrega(sub, chave):
        g = sub.groupby(chave)
        t = g.agg(n=("id_questao", "size"), n_provas=("exame_id", "nunique"), n_anos=("ano_aplicacao", "nunique"),
                  anos=("ano_aplicacao", lambda s: ", ".join(map(str, sorted(set(s))))),
                  provas=("exame_id", lambda s: "; ".join(rotulo(x) for x in sorted(set(s)))))
        return t
    T = agrega(U, ["area", "especialidade", "tema"]) if False else None
    # tema é a unidade de ranking; área/especialidade predominantes
    base_t = U.groupby("tema").agg(area=("area", lambda s: s.mode().iloc[0]),
                                   especialidade=("especialidade", lambda s: s.mode().iloc[0]))
    T = base_t.join(agrega(U, "tema"))
    T["pct_unicas"] = pct(T.n, len(U))
    T["n_aplicadas_incl_anuladas"] = P[P.conta_como_item_unico].groupby("tema").size().reindex(T.index).fillna(0).astype(int)
    for e in EXAMES:
        sub = V[V.exame == e]
        T[f"n_{e}"] = sub.groupby("tema").size().reindex(T.index).fillna(0).astype(int)
        T[f"pct_{e}"] = pct(T[f"n_{e}"], len(sub))
        T[f"provas_{e}"] = sub.groupby("tema").exame_id.nunique().reindex(T.index).fillna(0).astype(int)
    T["n_exames_distintos"] = (T[[f"n_{e}" for e in EXAMES]] > 0).sum(1)
    T["sobreposicao_3_exames"] = np.where(T.n_exames_distintos == 3, "Sim", "Não")
    # padrão INEP (ENAMED + Revalida) — foco do estudante
    I = V[V.exame.isin(["ENAMED", "REVALIDA"]) & V.conta_como_item_unico]
    n_apps_inep = I.exame_id.nunique()
    T["n_INEP"] = I.groupby("tema").size().reindex(T.index).fillna(0).astype(int)
    T["provas_INEP"] = I.groupby("tema").exame_id.nunique().reindex(T.index).fillna(0).astype(int)
    T["pct_INEP"] = pct(T.n_INEP, len(I))
    R = I[I.exame_id.isin(RECENTES_INEP)]
    T["provas_INEP_recentes"] = R.groupby("tema").exame_id.nunique().reindex(T.index).fillna(0).astype(int)
    # tendência (INEP): 2022–2023 vs 2025–2026, em % das válidas de cada período
    ant = I[I.ano_aplicacao.isin([2022, 2023])]; rec = I[I.ano_aplicacao.isin([2025, 2026])]
    T["pct_INEP_2022_2023"] = pct(ant.groupby("tema").size().reindex(T.index).fillna(0), len(ant))
    T["pct_INEP_2025_2026"] = pct(rec.groupby("tema").size().reindex(T.index).fillna(0), len(rec))
    na = ant.groupby("tema").size().reindex(T.index).fillna(0); nr = rec.groupby("tema").size().reindex(T.index).fillna(0)
    dif = T.pct_INEP_2025_2026 - T.pct_INEP_2022_2023

    def tend(i):
        if na[i] + nr[i] < 4: return "dados insuficientes"
        if dif[i] >= 0.5: return "aumento"
        if dif[i] <= -0.5: return "redução"
        return "estável"
    T["tendencia_INEP"] = [tend(i) for i in T.index]
    # competências
    comp = U.groupby(["tema", "competencia_nome"]).size().unstack(fill_value=0)
    T["competencias"] = [", ".join(f"{c} {int(v)}" for c, v in comp.loc[i].sort_values(ascending=False).items() if v)
                         for i in T.index]
    pratica = U[U.competencia.isin(["CD", "EM", "DX", "EX", "IE"])].groupby("tema").size().reindex(T.index).fillna(0)
    T["pct_raciocinio_clinico"] = pct(pratica, T.n)

    # ---------------- Matriz de prioridades (foco ENAMED)
    f = (T.n_INEP / T.n_INEP.max()).clip(0, 1) ** 0.5               # frequência no padrão INEP (raiz: reduz dominância)
    r = T.provas_INEP / n_apps_inep                                   # recorrência entre aplicações INEP
    c = T.provas_INEP_recentes / len(RECENTES_INEP)                   # presença nas 5 aplicações INEP de 2025–2026
    x = T.n_exames_distintos / 3                                      # presença nos três exames
    g = (T.n / T.n.max()) ** 0.5                                      # frequência global (inclui ENARE)
    k = T.pct_raciocinio_clinico.fillna(0) / 100                      # proxy de relevância prática (conduta/diagnóstico)
    T["score_prioridade"] = (100 * (0.30 * f + 0.25 * r + 0.20 * c + 0.10 * x + 0.10 * g + 0.05 * k)).round(1)
    q = T.score_prioridade

    def faixa(s, nI, pr):
        # faixas por escore (monotônicas); limiares escolhidos para separar ~30 / ~60 / ~120 temas
        if s >= 55: return "1 - Muito alta"
        if s >= 42: return "2 - Alta"
        if s >= 28: return "3 - Intermediária"
        return "4 - Complementar"
    T["prioridade"] = [faixa(s, nI, pr) for s, nI, pr in zip(q, T.n_INEP, T.provas_INEP)]
    T = T.sort_values(["score_prioridade", "n"], ascending=False).reset_index()
    T.insert(0, "rank_prioridade", range(1, len(T) + 1))
    T["rank_frequencia_geral"] = T.n.rank(method="min", ascending=False).astype(int)
    salvar(T, "06_temas_ranking_prioridade.csv")

    # ---------------- Subtemas / diagnósticos (nível mais específico)
    S = U[U.diagnostico.fillna("") != ""].groupby("diagnostico").agg(
        area=("area", lambda s: s.mode().iloc[0]), tema=("tema", lambda s: s.mode().iloc[0]),
        n=("id_questao", "size"), n_provas=("exame_id", "nunique"),
        provas=("exame_id", lambda s: "; ".join(rotulo(x) for x in sorted(set(s))))).reset_index()
    S["pct_unicas"] = pct(S.n, len(U))
    S = salvar(S.sort_values(["n", "n_provas"], ascending=False), "07_subtemas_diagnosticos.csv")
    # subtemas detalhados (lista completa: forma como cada tema foi cobrado)
    det = U.sort_values(["tema", "ano_aplicacao"])[["tema", "area", "especialidade", "exame_id", "numero", "subtema",
                                                    "diagnostico", "competencia_nome", "nivel_cognitivo_nome",
                                                    "gabarito_definitivo", "status"]]
    salvar(det, "08_subtemas_detalhados_por_tema.csv")

    # ---------------- Rankings por exame / área / especialidade
    rk = []
    for e in EXAMES:
        sub = V[V.exame == e]; den = len(sub)
        for i, (t, n) in enumerate(sub.tema.value_counts().head(40).items(), 1):
            rk.append(dict(recorte=e, rank=i, tema=t, n=n, denominador=den, pct=pct(n, den)))
    for a in AREAS:
        sub = U[U.area == a]; den = len(sub)
        for i, (t, n) in enumerate(sub.tema.value_counts().head(30).items(), 1):
            rk.append(dict(recorte=AREA_NOME[a], rank=i, tema=t, n=n, denominador=den, pct=pct(n, den)))
    salvar(pd.DataFrame(rk), "09_rankings_por_exame_e_area.csv")
    rke = []
    for (a, s), sub in U.groupby(["area", "especialidade"]):
        den = len(sub)
        for i, (t, n) in enumerate(sub.tema.value_counts().items(), 1):
            rke.append(dict(area=AREA_NOME[a], especialidade=s, rank=i, tema=t, n=n, denominador=den, pct=pct(n, den)))
    salvar(pd.DataFrame(rke), "10_rankings_por_especialidade.csv")

    # ---------------- Competências e nível cognitivo por exame
    cp = V.groupby(["exame", "competencia_nome"]).size().unstack(fill_value=0)
    cp = (cp.div(cp.sum(1), axis=0) * 100).round(1).T; salvar(cp.reset_index(), "11_competencias_por_exame_pct.csv")
    nv = V.groupby(["exame", "nivel_cognitivo_nome"]).size().unstack(fill_value=0)
    nv = (nv.div(nv.sum(1), axis=0) * 100).round(1).T; salvar(nv.reset_index(), "12_nivel_cognitivo_por_exame_pct.csv")
    cy = V[V.exame.isin(["ENAMED", "REVALIDA"])].groupby(["ano_aplicacao", "competencia"]).size().unstack(fill_value=0)
    cy = (cy.div(cy.sum(1), axis=0) * 100).round(1); salvar(cy.reset_index(), "13_competencias_INEP_por_ano_pct.csv")

    # ---------------- Heatmap tema x aplicação (top 40 prioridade)
    ordem = ["ENARE_2021-2022", "ENARE_2022-2023", "ENARE_2023-2024", "ENARE_2024-2025", "REVALIDA_2022-1",
             "REVALIDA_2022-2", "REVALIDA_2023-1", "REVALIDA_2023-2", "REVALIDA_2024-1", "REVALIDA_2024-2",
             "REVALIDA_2025-1", "REVALIDA_2025-2", "ENAMED_2025", "REVALIDA_2026-1", "ENAMED_2026"]
    H = V.groupby(["tema", "exame_id"]).size().unstack(fill_value=0).reindex(columns=ordem, fill_value=0)
    salvar(H.reset_index(), "14_tema_por_aplicacao_validas.csv")

    # ---------------- Gráficos
    graficos(V, U, T, H, ordem, ap_pct, ay_pct, cp, nv, cy)
    print("questões:", len(d), "| principal:", len(P), "| válidas:", len(V), "| únicas:", len(U),
          "| temas:", len(T), "| INEP únicas:", len(I))
    print(T.prioridade.value_counts().sort_index())
    return d, T


def barh(ax, labels, vals, cor, fmt="{:.0f}"):
    y = np.arange(len(labels))[::-1]
    ax.barh(y, vals, color=cor, height=0.62)
    ax.set_yticks(y, labels); ax.grid(axis="y", visible=False)
    for yy, v in zip(y, vals):
        ax.text(v + max(vals) * 0.01, yy, fmt.format(v), va="center", fontsize=7.5, color=INK)


def graficos(V, U, T, H, ordem, ap_pct, ay_pct, cp, nv, cy):
    # 1. Áreas por aplicação (barras empilhadas 100%)
    fig, ax = plt.subplots(figsize=(8.2, 4.6))
    idx = [o for o in ordem if o in ap_pct.index]; left = np.zeros(len(idx))
    for a in AREAS:
        v = ap_pct.loc[idx, a].values
        ax.barh(range(len(idx))[::-1], v, left=left, color=COR_AREA[a], height=0.7, label=AREA_NOME[a],
                edgecolor="white", linewidth=1.2)
        for i, (l, vv) in enumerate(zip(left, v)):
            if vv >= 9: ax.text(l + vv / 2, len(idx) - 1 - i, f"{vv:.0f}", ha="center", va="center", fontsize=7,
                                color=INK)
        left += v
    ax.set_yticks(range(len(idx))[::-1], [rotulo(i) for i in idx]); ax.set_xlim(0, 100)
    ax.set_xlabel("% das questões válidas da prova"); ax.grid(axis="y", visible=False)
    ax.legend(ncol=5, loc="upper center", bbox_to_anchor=(0.5, 1.09), frameon=False, fontsize=7.5)
    fig.savefig(os.path.join(GR, "g01_areas_por_prova.png")); plt.close(fig)

    # 2. Áreas por ano (linhas)
    fig, ax = plt.subplots(figsize=(7.5, 3.6))
    for a in AREAS:
        ax.plot(ay_pct.index, ay_pct[a], color=COR_AREA[a], lw=2, marker="o", ms=5)
        ax.text(ay_pct.index[-1] + 0.08, ay_pct[a].iloc[-1], AREA_NOME[a], va="center", fontsize=7.5, color=INK)
    ax.set_xticks(ay_pct.index); ax.set_ylabel("% das válidas do ano"); ax.set_xlim(ay_pct.index[0] - 0.2,
                                                                                      ay_pct.index[-1] + 1.3)
    fig.savefig(os.path.join(GR, "g02_areas_por_ano.png")); plt.close(fig)

    # 3. Top 30 temas (itens únicos) — barras com cor da área
    top = T.sort_values("n", ascending=False).head(30)
    fig, ax = plt.subplots(figsize=(7.8, 7.4))
    y = np.arange(len(top))[::-1]
    ax.barh(y, top.n, color=[COR_AREA[a] for a in top.area], height=0.66)
    ax.set_yticks(y, top.tema); ax.grid(axis="y", visible=False)
    for yy, (n, p) in zip(y, zip(top.n, top.pct_unicas)):
        ax.text(n + 0.3, yy, f"{n} ({p:.1f}%)", va="center", fontsize=7, color=INK)
    from matplotlib.patches import Patch
    ax.legend(handles=[Patch(color=COR_AREA[a], label=AREA_NOME[a]) for a in AREAS], ncol=3, frameon=False,
              fontsize=7.5, loc="lower right")
    ax.set_xlabel("questões (itens únicos válidos, 15 aplicações)")
    fig.savefig(os.path.join(GR, "g03_top30_temas.png")); plt.close(fig)

    # 4. Heatmap top 40 por prioridade x aplicação
    t40 = T.head(40).tema.tolist(); M = H.reindex(t40).fillna(0)
    fig, ax = plt.subplots(figsize=(8.6, 9.6))
    from matplotlib.colors import LinearSegmentedColormap
    cmap = LinearSegmentedColormap.from_list("seq", ["#ffffff", "#cfe3f9", "#7fb2ee", "#257de0", "#0b3f80"])
    ax.imshow(M.values, aspect="auto", cmap=cmap, vmin=0, vmax=max(3, M.values.max()))
    ax.set_xticks(range(len(ordem)), [rotulo(o) for o in ordem], rotation=60, ha="right", fontsize=7)
    ax.set_yticks(range(len(t40)), t40, fontsize=7.2); ax.grid(False)
    for i in range(M.shape[0]):
        for j in range(M.shape[1]):
            v = int(M.values[i, j])
            if v: ax.text(j, i, v, ha="center", va="center", fontsize=6.5, color="white" if v >= 2 else INK)
    for xx in (3.5, 11.5): ax.axvline(xx, color="#999999", lw=0.8)
    ax.set_title("Nº de questões válidas por tema e aplicação (40 temas de maior prioridade)", fontsize=9, color=INK)
    fig.savefig(os.path.join(GR, "g04_heatmap_temas_aplicacoes.png")); plt.close(fig)

    # 5. Competências por exame (barras agrupadas)
    fig, ax = plt.subplots(figsize=(8, 4.2))
    cats = cp.mean(1).sort_values(ascending=False).index.tolist(); x = np.arange(len(cats)); w = 0.26
    for i, e in enumerate(EXAMES):
        if e in cp.columns:
            ax.bar(x + (i - 1) * w, cp.loc[cats, e], w * 0.92, color=COR_EXAME[e], label=e)
    ax.set_xticks(x, cats, rotation=35, ha="right", fontsize=7.5); ax.set_ylabel("% das válidas do exame")
    ax.legend(frameon=False, ncol=3); ax.grid(axis="x", visible=False)
    fig.savefig(os.path.join(GR, "g05_competencias_por_exame.png")); plt.close(fig)

    # 6. Nível cognitivo por exame
    fig, ax = plt.subplots(figsize=(6.5, 3.2))
    cats = ["Memorização", "Interpretação", "Aplicação"]; x = np.arange(len(cats))
    for i, e in enumerate(EXAMES):
        ax.bar(x + (i - 1) * w, nv.reindex(cats)[e].fillna(0), w * 0.92, color=COR_EXAME[e], label=e)
    ax.set_xticks(x, cats); ax.set_ylabel("% das válidas"); ax.legend(frameon=False, ncol=3)
    ax.grid(axis="x", visible=False)
    fig.savefig(os.path.join(GR, "g06_nivel_cognitivo.png")); plt.close(fig)

    # 7. Conduta/diagnóstico/exame ao longo do tempo (INEP)
    fig, ax = plt.subplots(figsize=(7.2, 3.4))
    grupos = {"Conduta (CD+EM)": ["CD", "EM"], "Diagnóstico (DX)": ["DX"], "Exames (EX+IE)": ["EX", "IE"],
              "SUS/ética/epidemiologia": ["GS", "ET", "EP"]}
    cores = ["#257de0", "#f47230", "#00b894", "#f2a600"]
    for (g, cs), cor in zip(grupos.items(), cores):
        s = cy.reindex(columns=cs).fillna(0).sum(axis=1)
        ax.plot(s.index, s.values, color=cor, lw=2, marker="o", ms=5)
        ax.text(s.index[-1] + 0.08, s.values[-1], g, va="center", fontsize=7.5, color=INK)
    ax.set_xticks(cy.index); ax.set_ylabel("% das válidas INEP no ano"); ax.set_xlim(cy.index[0] - .2, cy.index[-1] + 1.6)
    fig.savefig(os.path.join(GR, "g07_competencias_INEP_tempo.png")); plt.close(fig)

    # 8. Matriz frequência x recorrência (INEP)
    fig, ax = plt.subplots(figsize=(7.4, 5.2))
    cor_p = {"1 - Muito alta": "#ec4647", "2 - Alta": "#f2a600", "3 - Intermediária": "#257de0",
             "4 - Complementar": "#cfcfcf"}
    for p, sub in T.groupby("prioridade"):
        ax.scatter(sub.provas_INEP + np.random.default_rng(1).uniform(-.18, .18, len(sub)), sub.n_INEP,
                   s=22, color=cor_p[p], label=p, edgecolor="white", linewidth=0.6)
    for _, r in T.head(14).iterrows():
        ax.annotate(r.tema, (r.provas_INEP, r.n_INEP), fontsize=6.3, xytext=(4, 2), textcoords="offset points",
                    color=INK)
    ax.set_xlabel("nº de aplicações INEP (ENAMED+Revalida, 11) em que o tema apareceu")
    ax.set_ylabel("nº de questões INEP (itens únicos válidos)"); ax.legend(frameon=False, fontsize=7.5)
    fig.savefig(os.path.join(GR, "g08_matriz_prioridade.png")); plt.close(fig)

    # 9. Especialidades top 25
    e25 = U.groupby(["especialidade", "area"]).size().rename("n").reset_index().sort_values("n", ascending=False).head(25)
    fig, ax = plt.subplots(figsize=(7.4, 6))
    y = np.arange(len(e25))[::-1]
    ax.barh(y, e25.n, color=[COR_AREA[a] for a in e25.area], height=0.66); ax.set_yticks(y, e25.especialidade)
    ax.grid(axis="y", visible=False)
    for yy, n in zip(y, e25.n): ax.text(n + 0.5, yy, f"{n} ({100 * n / len(U):.1f}%)", va="center", fontsize=7)
    ax.set_xlabel("questões (itens únicos válidos)")
    fig.savefig(os.path.join(GR, "g09_especialidades.png")); plt.close(fig)


if __name__ == "__main__":
    main()
