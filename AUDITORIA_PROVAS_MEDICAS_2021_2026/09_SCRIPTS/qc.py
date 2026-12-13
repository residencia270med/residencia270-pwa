"""Controle de qualidade da base consolidada e das estatísticas. Sai com código 1 se alguma verificação falhar."""
import os, sys
import pandas as pd
from config import path
import analise as A

d = A.carregar(); g = pd.read_csv(path("05_AUDITORIA_QUESTOES/AUDITORIA_GABARITOS.csv"))
T = pd.read_csv(os.path.join(A.OUT, "06_temas_ranking_prioridade.csv"))
ap = pd.read_csv(os.path.join(A.OUT, "03_areas_por_prova_pct_validas.csv"))
P_ = d[d.consolidado_principal]; V = P_[P_.valida]; U = V[V.conta_como_item_unico]
checks = [
    ("16 aplicações × 100 questões", d.groupby("exame_id").size().eq(100).all() and d.exame_id.nunique() == 16),
    ("id_questao único", d.id_questao.is_unique),
    ("Toda questão tem área, especialidade, tema, subtema e competência",
     d[["area", "especialidade", "tema", "subtema", "competencia"]].notna().all().all()),
    ("Áreas só nos 5 códigos", d.area.isin(A.AREAS).all()),
    ("Enunciado não vazio", (d.enunciado.fillna("").str.len() > 20).all()),
    ("Toda questão aponta para arquivo de prova existente",
     d.arquivo_prova.map(lambda f: os.path.exists(path(f))).all()),
    ("Status da base = AUDITORIA_GABARITOS", (d.set_index(["exame_id", "numero"]).status.sort_index()
                                              == g.set_index(["exame_id", "numero"]).status.sort_index()).all()),
    ("Anulada ⇔ status ANULADA", (d.anulada == d.status.eq("ANULADA")).all()),
    ("Gabarito não oficial ⇒ pendente de validação", (~d.gabarito_oficial <= d.gabarito_pendente_validacao).all()),
    ("Consolidado principal = 1500 (sem reaplicação)", len(P_) == 1500 and not P_.reaplicacao.any()),
    ("Únicas = válidas − itens idênticos", len(U) == len(V) - (~V.conta_como_item_unico).sum()),
    ("Soma de temas (n) = itens únicos válidos", T.n.sum() == len(U)),
    ("Soma de n por exame = válidas por exame", all(T[f"n_{e}"].sum() == (V.exame == e).sum() for e in A.EXAMES)),
    ("% por área de cada prova soma 100 (±0,5)", (ap[A.AREAS].sum(axis=1) - 100).abs().le(0.5).all()),
    ("Faixas de prioridade monotônicas no escore",
     T.groupby("prioridade").score_prioridade.agg(["min", "max"]).sort_index().pipe(
         lambda x: (x["min"].values[:-1] >= x["max"].values[1:]).all())),
]
ok = True
for nome, r in checks:
    print(("OK   " if r else "FALHA"), nome); ok &= bool(r)
print(f"\nResumo: {len(d)} questões | aplicadas {len(P_)} | válidas {len(V)} | únicas {len(U)} | temas {len(T)}")
sys.exit(0 if ok else 1)
