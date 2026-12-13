"""Exporta da auditoria os dados usados pelo app de cronograma (enamed/dados.js).

Nada é digitado à mão: temas, prioridades, subtemas vêm da base consolidada
e de 06_ANALISE_ESTATISTICA/06_temas_ranking_prioridade.csv.
"""
import json, os, datetime, re
import pandas as pd
from config import path
import analise as A

DEST = os.path.join(os.path.dirname(path("x")), "..", "enamed", "dados.js")
TIER = {"1 - Muito alta": "Ouro", "2 - Alta": "Prata", "3 - Intermediária": "Bronze", "4 - Complementar": "Complementar"}


def main():
    d = A.carregar()
    T = pd.read_csv(os.path.join(A.OUT, "06_temas_ranking_prioridade.csv")).sort_values("rank_prioridade")
    temas = []
    idx = {}
    for i, r in enumerate(T.itertuples()):
        idx[r.tema] = i
        temas.append(dict(id=i, t=r.tema, a=r.area, e=r.especialidade, p=TIER[r.prioridade], s=round(r.score_prioridade, 1),
                          rk=int(r.rank_prioridade), n=int(r.n), ni=int(r.n_INEP), pi=int(r.provas_INEP),
                          pr=int(r.provas_INEP_recentes), ne=int(r.n_ENARE), nm=int(r.n_ENAMED), nr=int(r.n_REVALIDA),
                          tr=r.tendencia_INEP, an=r.anos, c=r.competencias))
    # temas que só aparecem em itens fora do consolidado de únicos (ex.: reaplicação) ganham entrada complementar
    for t, g in d.groupby("tema"):
        if t not in idx:
            idx[t] = len(temas)
            temas.append(dict(id=idx[t], t=t, a=g.area.iloc[0], e=g.especialidade.iloc[0], p="Complementar", s=0, rk=999,
                              n=0, ni=0, pi=0, pr=0, ne=0, nm=0, nr=0, tr="fora do consolidado", an="", c=""))
    # subtemas de conteúdo: "tópico: foco" -> agrupa por tópico, junta os focos (pontos-chave)
    def limpa(x):
        return re.sub(r"\s*\((OCR parcial|provável)\)", "", str(x or "")).strip(" .;")
    for t in temas:
        g = d[(d.tema == t["t"])]
        grupos = {}
        for sub in g.subtema.map(limpa):
            if not sub: continue
            top, _, foco = sub.partition(":")
            top = top.strip(); foco = foco.strip()
            k = top.lower()
            e = grupos.setdefault(k, {"nome": top[0].upper() + top[1:], "n": 0, "focos": []})
            e["n"] += 1
            for f in re.split(r";|, e | e (?=[a-záéíóú])", foco) if foco else []:
                f = f.strip(" ,.")
                if f and f.lower() not in [x.lower() for x in e["focos"]]: e["focos"].append(f)
        t["sub"] = [[e["nome"], e["n"], e["focos"]] for e in sorted(grupos.values(), key=lambda e: (-e["n"], e["nome"]))]
    # peso de cada área no padrão INEP recente (para equilibrar o cronograma)
    rec = d[d.exame_id.isin(A.RECENTES_INEP) & d.valida]
    peso = rec.area.value_counts(normalize=True).round(3).to_dict()
    meta = dict(gerado=datetime.date.today().isoformat(), n_questoes=len(d), n_temas=len(temas),
                peso_area_inep_recente=peso, areas=A.AREA_NOME)
    os.makedirs(os.path.dirname(DEST), exist_ok=True)
    with open(DEST, "w", encoding="utf-8") as f:
        f.write("// Gerado por AUDITORIA_PROVAS_MEDICAS_2021_2026/09_SCRIPTS/dados_app.py — não editar à mão\n")
        f.write("const META=" + json.dumps(meta, ensure_ascii=False) + ";\n")
        f.write("const TEMAS=" + json.dumps(temas, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print(os.path.abspath(DEST), os.path.getsize(DEST), "bytes;", len(temas), "temas; peso", peso)


if __name__ == "__main__":
    main()
