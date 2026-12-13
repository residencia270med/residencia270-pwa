"""Detecta itens idênticos/quase idênticos entre aplicações (ex.: ENAMED 2025 x Revalida 2025/2).
Saída: 05_AUDITORIA_QUESTOES/ITENS_IDENTICOS.csv"""
import json, re, sys, difflib, csv
from config import EXAMES, path
def norm(s): return re.sub(r'[^a-z0-9]','',s.lower())
def key(r): return norm(re.sub(r'^\s*ANULADA\s*','',r['enunciado']))[:600]
data={}
for e in EXAMES:
    try: data[e['id']]=json.load(open(path('03_EXTRACAO_DOS_PDFS/'+e['id']+'.json')))
    except Exception: pass
ids=list(data); out=[]
for i,a in enumerate(ids):
    for b in ids[i+1:]:
        for ra in data[a]:
            ka=key(ra)
            if len(ka)<80: continue
            for rb in data[b]:
                kb=key(rb)
                if abs(len(ka)-len(kb))>200 or ka[:40]!=kb[:40] and ka[-40:]!=kb[-40:]: continue
                r=difflib.SequenceMatcher(None,ka,kb).ratio()
                if r>0.85: out.append([a,ra['numero'],b,rb['numero'],round(r,3)])
w=csv.writer(open(path('05_AUDITORIA_QUESTOES/ITENS_IDENTICOS.csv'),'w',newline=''))
w.writerow(['exame_a','numero_a','exame_b','numero_b','similaridade']); w.writerows(out)
for o in out: print(*o)
print(len(out))
