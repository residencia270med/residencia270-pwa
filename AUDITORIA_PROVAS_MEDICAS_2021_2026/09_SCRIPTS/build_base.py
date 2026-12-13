"""Monta a base consolidada questão a questão (1 linha = 1 questão aplicada).

Entradas
  03_EXTRACAO_DOS_PDFS/<exame>.json              texto extraído (enunciado, alternativas, páginas)
  05_AUDITORIA_QUESTOES/classificacao/<exame>.tsv classificação manual (área, especialidade, tema, ...)
  05_AUDITORIA_QUESTOES/AUDITORIA_GABARITOS.csv   gabaritos e status (anulada/excluída)
  05_AUDITORIA_QUESTOES/ITENS_IDENTICOS.csv       itens idênticos entre aplicações
Saídas
  04_BASES_DE_DADOS/BASE_CONSOLIDADA_QUESTOES.csv / .json
"""
import json, re, os
import pandas as pd
from config import EXAMES, path
import normalizacao as N

COLS = ["num", "area", "especialidade", "tema", "subtema", "competencia", "nivel", "complexidade", "diagnostico"]
AREA_NOME = {"CM": "Clínica Médica", "CIR": "Cirurgia", "GO": "Ginecologia e Obstetrícia",
             "PED": "Pediatria", "PREV": "Medicina Preventiva e Social"}
COMP_NOME = {"DX": "Diagnóstico", "EX": "Escolha de exame/confirmação", "IE": "Interpretação de exame",
             "CD": "Conduta/tratamento", "EM": "Conduta de urgência", "PR": "Prevenção/rastreamento/imunização",
             "EP": "Epidemiologia/bioestatística", "ET": "Ética/legislação/comunicação",
             "GS": "Gestão/SUS/APS/vigilância", "FS": "Conceito/fisiopatologia", "PG": "Gravidade/prognóstico"}
NIVEL_NOME = {"M": "Memorização", "I": "Interpretação", "A": "Aplicação", "G": "Integração"}
CPLX_NOME = {"B": "Baixa", "I": "Intermediária", "A": "Alta"}


def norm_diag(d):
    d = re.sub(r"\s*\((provável|OCR parcial)\)", "", str(d or "")).strip()
    return d[:1].upper() + d[1:] if d else ""


def main():
    gab = pd.read_csv(path("05_AUDITORIA_QUESTOES/AUDITORIA_GABARITOS.csv"), dtype=str).fillna("")
    gab["numero"] = gab["numero"].astype(int)
    iguais = pd.read_csv(path("05_AUDITORIA_QUESTOES/ITENS_IDENTICOS.csv"))
    rows = []
    for e in EXAMES:
        q = {r["numero"]: r for r in json.load(open(path(f"03_EXTRACAO_DOS_PDFS/{e['id']}.json")))}
        c = pd.read_csv(path(f"05_AUDITORIA_QUESTOES/classificacao/{e['id']}.tsv"), sep="|", header=None,
                        names=COLS, dtype=str, keep_default_na=False)
        assert len(c) == 100 and sorted(c.num.astype(int)) == list(range(1, 101)), e["id"]
        for _, r in c.iterrows():
            n = int(r.num); x = q[n]; alt = x.get("alternativas", {})
            rows.append(dict(
                id_questao=f"{e['id']}_Q{n:03d}", exame_id=e["id"], exame=e["exame"], ciclo=e["ciclo"],
                ano_aplicacao=e["ano_aplicacao"], data_aplicacao=e.get("data", ""), banca=e.get("banca", ""),
                caderno=e.get("caderno", ""), reaplicacao=bool(e.get("reaplicacao", False)), numero=n,
                area=r.area, area_nome=AREA_NOME[r.area],
                especialidade=N.esp(r.area, r.especialidade), especialidade_original=r.especialidade,
                tema=N.tema(r.area, r.tema), tema_original=r.tema, subtema=r.subtema,
                diagnostico=norm_diag(r.diagnostico),
                competencia=r.competencia, competencia_nome=COMP_NOME[r.competencia],
                nivel_cognitivo=r.nivel, nivel_cognitivo_nome=NIVEL_NOME[r.nivel],
                complexidade=r.complexidade, complexidade_nome=CPLX_NOME[r.complexidade],
                enunciado=re.sub(r"\s+", " ", x.get("enunciado", "")).strip(),
                **{f"alt_{k}": re.sub(r"\s+", " ", alt.get(k, "")).strip() for k in "ABCDE"},
                n_alternativas=e.get("n_alt"), tem_figura=bool(x.get("tem_figura")),
                paginas_pdf=",".join(map(str, x.get("paginas", []))),
                arquivo_prova=e.get("prova", ""), fonte_texto=x.get("fonte_texto", "texto nativo do PDF"),
            ))
    df = pd.DataFrame(rows)
    # Correção de segmentação do OCR (Revalida 2022/1): o enunciado caiu em alt_A e as alternativas C/D ficaram
    # fundidas. Reorganização apenas posicional do texto (conferida no PDF original, página 7); nenhum texto alterado.
    for i in df.index[(df.enunciado == "") & df.fonte_texto.str.contains("OCR")]:
        alts = [df.at[i, f"alt_{k}"] for k in "ABCDE" if df.at[i, f"alt_{k}"]]
        partes = []
        for t in alts[1:]:
            partes += [x.strip() for x in re.split(r"\s[O©®]\s(?=[a-záéíóú])", t) if x.strip()]
        df.at[i, "enunciado"] = alts[0]
        for k, t in zip("ABCDE", partes + [""] * 5):
            df.at[i, f"alt_{k}"] = t
        df.at[i, "fonte_texto"] += " (segmentação corrigida manualmente)"
    df = df.merge(gab.rename(columns={"numero": "numero"}), on=["exame_id", "numero"], how="left", validate="1:1")
    df["anulada"] = df.status.eq("ANULADA")
    df["excluida_calculo_oficial"] = df.status.str.contains("EXCLUIDA")
    df["gabarito_oficial"] = df.tipo_fonte.str.startswith("OFICIAL") | df.tipo_fonte.str.contains("definitivo FGV")
    df["gabarito_pendente_validacao"] = df.tipo_fonte.str.startswith("NÃO OFICIAL")
    # Itens idênticos (aplicações com itens em comum) e reutilizados
    df["item_identico_a"] = ""
    df["conta_como_item_unico"] = True
    for _, r in iguais.iterrows():
        a = f"{r.exame_a}_Q{int(r.numero_a):03d}"; b = f"{r.exame_b}_Q{int(r.numero_b):03d}"
        df.loc[df.id_questao == a, "item_identico_a"] = b
        df.loc[df.id_questao == b, "item_identico_a"] = a
        if {r.exame_a, r.exame_b} == {"ENAMED_2025", "REVALIDA_2025-2"}:
            # mesmo item aplicado no mesmo dia em dois exames: conta 1 vez no consolidado de itens únicos
            # Mantém a cópia do ENAMED; se ela não for válida (anulada/excluída) e a do Revalida for, mantém a do Revalida.
            ia, ib = (a, b) if r.exame_a == "ENAMED_2025" else (b, a)
            va = not (df.loc[df.id_questao == ia, "anulada"].iloc[0] or df.loc[df.id_questao == ia, "excluida_calculo_oficial"].iloc[0])
            vb = not (df.loc[df.id_questao == ib, "anulada"].iloc[0] or df.loc[df.id_questao == ib, "excluida_calculo_oficial"].iloc[0])
            df.loc[df.id_questao == (ia if (vb and not va) else ib), "conta_como_item_unico"] = False
    df["consolidado_principal"] = ~df.reaplicacao
    df["finalidade"] = df.exame_id.map({
        "ENAMED_2025": "ENAMED 2025 (nota usada no ENARE 2025/2026 acesso direto)",
        "ENAMED_2026": "ENAMED 2026 = Revalida 2026/2 (aplicação unificada; nota usada no ENARE 2026/2027)",
        "ENAMED_2026_REAPLICACAO": "Reaplicação do ENAMED 2026 (análise separada)",
    }).fillna(df.exame.map({"ENARE": "Seleção para residência (ENARE, prova própria)",
                             "REVALIDA": "Revalidação de diploma (Revalida, 1ª etapa)"}))
    os.makedirs(path("04_BASES_DE_DADOS"), exist_ok=True)
    df.to_csv(path("04_BASES_DE_DADOS/BASE_CONSOLIDADA_QUESTOES.csv"), index=False, encoding="utf-8-sig")
    df.to_json(path("04_BASES_DE_DADOS/BASE_CONSOLIDADA_QUESTOES.json"), orient="records", force_ascii=False, indent=1)
    print(df.shape, df.anulada.sum(), (~df.conta_como_item_unico).sum(), df.reaplicacao.sum())
    return df


if __name__ == "__main__":
    main()
