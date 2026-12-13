"""Gera BASE_COMPLETA_QUESTOES_2021_2026.xlsx (14 abas) a partir da base consolidada e das tabelas de análise."""
import os
import pandas as pd
from openpyxl import load_workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter
from config import path, EXAMES as CFG
import analise as A

OUT = path("04_BASES_DE_DADOS/BASE_COMPLETA_QUESTOES_2021_2026.xlsx")
L = lambda n: pd.read_csv(os.path.join(A.OUT, n))

COLS_Q = ["id_questao", "exame", "exame_id", "ano_aplicacao", "numero", "area_nome", "especialidade", "tema", "subtema",
          "diagnostico", "competencia_nome", "nivel_cognitivo_nome", "complexidade_nome", "gabarito_definitivo", "status",
          "anulada", "excluida_calculo_oficial", "gabarito_pendente_validacao", "item_identico_a", "conta_como_item_unico",
          "consolidado_principal", "tem_figura", "paginas_pdf", "arquivo_prova", "enunciado", "alt_A", "alt_B", "alt_C",
          "alt_D", "alt_E"]
LARG = {"enunciado": 80, "subtema": 45, "tema": 32, "diagnostico": 30, "especialidade": 24, "arquivo_prova": 40,
        "Descrição": 70, "Tratamento / impacto": 55, "observacao": 50, "fonte_gabarito": 45, "provas": 50, "anos": 22,
        "competencias": 45}


def main():
    d = A.carregar()
    inv = []
    rp = L("01_resumo_por_prova.csv").set_index("exame_id")
    for e in CFG:
        r = rp.loc[e["id"]] if e["id"] in rp.index else None
        inv.append({"exame_id": e["id"], "exame": e["exame"], "ciclo": e["ciclo"], "data": e.get("data"),
                    "banca": e.get("banca"), "caderno": e.get("caderno"), "alternativas": e.get("n_alt"),
                    "reaplicacao": e.get("reaplicacao", False),
                    "questoes_aplicadas": int((d.exame_id == e["id"]).sum()),
                    "anuladas": int(d[d.exame_id == e["id"]].anulada.sum()),
                    "excluidas_calculo": int(d[d.exame_id == e["id"]].excluida_calculo_oficial.sum()),
                    "validas": int(d[d.exame_id == e["id"]].valida.sum()),
                    "arquivo_prova": e.get("prova"), "arquivo_gabarito": e.get("gabarito_pdf"),
                    "url_prova_oficial": e.get("url_prova"), "url_gabarito_oficial": e.get("url_gabarito"),
                    "observacao": e.get("nota_arquivo")})
    q = d[COLS_Q]
    gab = d[["id_questao", "exame_id", "numero", "gabarito_preliminar", "gabarito_definitivo", "status",
             "alteracao_pos_recurso", "excluida_calculo", "gabarito_oficial", "gabarito_pendente_validacao",
             "fonte_gabarito", "tipo_fonte", "observacao"]]
    anul = d[d.anulada | d.excluida_calculo_oficial][["id_questao", "exame_id", "numero", "status", "area_nome", "tema",
                                                       "subtema", "gabarito_preliminar", "gabarito_definitivo",
                                                       "fonte_gabarito", "observacao"]]
    sub = L("08_subtemas_detalhados_por_tema.csv") if os.path.exists(os.path.join(A.OUT, "08_subtemas_detalhados_por_tema.csv")) else L("07_subtemas_diagnosticos.csv")
    abas = [
        ("Inventário", pd.DataFrame(inv)),
        ("ENARE", q[q.exame == "ENARE"]),
        ("ENAMED", q[q.exame == "ENAMED"]),
        ("REVALIDA", q[q.exame == "REVALIDA"]),
        ("Todas as questões", q),
        ("Gabaritos", gab),
        ("Questões anuladas", anul),
        ("Frequência por grande área", pd.concat([L("02_areas.csv"), pd.DataFrame([{}]),
                                                   L("03_areas_por_prova_pct_validas.csv"), pd.DataFrame([{}]),
                                                   L("04_areas_por_ano_pct_validas.csv")], ignore_index=True)),
        ("Frequência por especialidade", L("05_especialidades.csv")),
        ("Frequência por tema", L("06_temas_ranking_prioridade.csv").sort_values("rank_frequencia_geral")),
        ("Frequência por subtema", pd.concat([L("07_subtemas_diagnosticos.csv").assign(nivel="diagnóstico"),
                                              sub.assign(nivel="subtema detalhado")] if sub is not None else [], ignore_index=True)),
        ("Comparação entre exames", L("06_temas_ranking_prioridade.csv")[
            ["tema", "area", "n_ENARE", "pct_ENARE", "provas_ENARE", "n_ENAMED", "pct_ENAMED", "provas_ENAMED",
             "n_REVALIDA", "pct_REVALIDA", "provas_REVALIDA", "n_exames_distintos", "sobreposicao_3_exames"]]
         .sort_values(["n_exames_distintos", "tema"], ascending=[False, True])),
        ("Matriz de prioridades", L("06_temas_ranking_prioridade.csv")[
            ["rank_prioridade", "prioridade", "score_prioridade", "tema", "area", "especialidade", "n_INEP",
             "provas_INEP", "provas_INEP_recentes", "n_exames_distintos", "n", "pct_unicas", "pct_raciocinio_clinico",
             "tendencia_INEP", "pct_INEP_2022_2023", "pct_INEP_2025_2026", "anos", "provas", "competencias"]]),
        ("Pendências documentais", pd.read_csv(path("11_PENDENCIAS/PENDENCIAS_DOCUMENTAIS.csv"))),
    ]
    with pd.ExcelWriter(OUT, engine="openpyxl") as w:
        for nome, df in abas:
            df.to_excel(w, sheet_name=nome[:31], index=False)
    wb = load_workbook(OUT)
    hdr = PatternFill("solid", fgColor="1F3A5F"); pri = {"1 - Muito alta": "F8D0D0", "2 - Alta": "FCE8C0",
                                                          "3 - Intermediária": "D6E6FA"}
    for ws in wb.worksheets:
        ws.freeze_panes = "B2"; ws.auto_filter.ref = ws.dimensions
        for c in ws[1]:
            c.font = Font(bold=True, color="FFFFFF"); c.fill = hdr
            c.alignment = Alignment(wrap_text=True, vertical="center")
        ws.row_dimensions[1].height = 32
        for j, c in enumerate(ws[1], 1):
            nome = str(c.value)
            larg = LARG.get(nome, 34 if nome.startswith("alt_") else max(10, min(28, len(nome) + 3)))
            ws.column_dimensions[get_column_letter(j)].width = larg
            if larg >= 30:
                for cell in ws.iter_cols(min_col=j, max_col=j, min_row=2):
                    for x in cell: x.alignment = Alignment(wrap_text=True, vertical="top")
        if ws.title == "Matriz de prioridades":
            for row in ws.iter_rows(min_row=2):
                cor = pri.get(row[1].value)
                if cor:
                    for x in row: x.fill = PatternFill("solid", fgColor=cor)
    wb.save(OUT)
    print(OUT, [(n, len(df)) for n, df in abas])


if __name__ == "__main__":
    main()
