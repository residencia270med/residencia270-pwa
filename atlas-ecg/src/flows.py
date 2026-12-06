"""Fluxogramas clínicos (Graphviz → SVG), com estilo visual unificado.

Convenções de cor:  azul = pergunta/decisão · cinza = passo/ação · vermelho = alerta/emergência ·
verde = conclusão/encaminhamento rotineiro · âmbar = atenção/investigação dirigida.
"""
from __future__ import annotations

import os
import subprocess
import textwrap

OUT = os.path.join(os.path.dirname(__file__), "..", "build", "fig")
os.makedirs(OUT, exist_ok=True)

STY = {
    "start": 'fillcolor="#1b2a41", fontcolor="white", color="#1b2a41"',
    "q": 'fillcolor="#e3f2fd", color="#1565c0", fontcolor="#0d2b52"',
    "a": 'fillcolor="#f4f6f9", color="#8a97a8", fontcolor="#1b2a41"',
    "red": 'fillcolor="#fdecea", color="#c62828", fontcolor="#7f1010", penwidth=1.6',
    "ok": 'fillcolor="#e8f5e9", color="#2e7d32", fontcolor="#174a1b"',
    "warn": 'fillcolor="#fff4e0", color="#ef6c00", fontcolor="#6b3500"',
}


# Siglas por extenso nos fluxogramas (o livro evita siglas fora das tabelas).
import re as _re
_EXT = [("IAMCSST", "infarto com supra de ST"), ("BAVT", "bloqueio AV total"), ("BAV", "bloqueio AV"),
        ("TVNS", "taquicardia ventricular não sustentada"), ("TV", "taquicardia ventricular"),
        ("TSV", "taquicardia supraventricular"), ("TRAV", "reentrada atrioventricular"), ("TRN", "reentrada nodal"),
        ("IAM", "infarto"), ("BRE", "bloqueio de ramo esquerdo"), ("BRD", "bloqueio de ramo direito"),
        ("BR", "bloqueio de ramo"), ("BDAS", "bloqueio divisional anterossuperior"),
        ("BDPI", "bloqueio divisional posteroinferior"), ("FC", "frequência"), ("FA", "fibrilação atrial"),
        ("MP", "marca-passo"), ("TEP", "embolia pulmonar"), ("CVE", "cardioversão elétrica"),
        ("HVE", "hipertrofia ventricular esquerda"), ("HVD", "hipertrofia ventricular direita"),
        ("ICP", "angioplastia"), ("PCR", "parada cardíaca"), ("SCA", "síndrome coronariana aguda"),
        ("ICA", "insuficiência cardíaca aguda"), ("TAM", "taquicardia atrial multifocal"),
        ("CAVD", "cardiomiopatia arritmogênica do ventrículo direito"), ("CMH", "cardiomiopatia hipertrófica"),
        ("HSA", "hemorragia subaracnóidea"), ("AVC", "acidente vascular cerebral"), ("PA", "pressão arterial"),
        ("BB", "betabloqueador"), ("BCC", "bloqueador de canal de cálcio"), ("FEVE", "fração de ejeção"),
        ("TCE", "trauma craniano"), ("DA", "descendente anterior"), ("SQTL", "síndrome do QT longo"),
        ("RM", "ressonância"), ("VCI", "veia cava inferior"), ("VE", "ventrículo esquerdo"), ("VD", "ventrículo direito"),
        ("TC", "tomografia")]
_EXT_RE = _re.compile(r"(?<![\w])(" + "|".join(k for k, _ in _EXT) + r")(?![\w])")
_EXT_D = dict(_EXT)


def extenso(s):
    return _EXT_RE.sub(lambda m: _EXT_D[m.group(1)], s)


def wrap(s, w=34):
    s0, s = s, extenso(s)
    if s0[:1].isupper() and s[:1].islower():
        s = s[0].upper() + s[1:]
    out = []
    for para in s.split("\n"):
        out += textwrap.wrap(para, w) or [""]
    return "\\n".join(out)


def flow(name, nodes, edges, rankdir="TB", width=34, extra="", ranks=(), clusters=()):
    lines = [f'digraph G {{ rankdir={rankdir}; nodesep=0.28; ranksep=0.32; splines=ortho; bgcolor="transparent";',
             'node [shape=box, style="rounded,filled", fontname="Inter", fontsize=10.5, margin="0.14,0.07", penwidth=1.1];',
             'edge [fontname="Inter", fontsize=9, color="#5b6b80", arrowsize=0.7, fontcolor="#33415c"];', extra]
    for nid, kind, text, *w in nodes:
        lines.append(f'{nid} [label="{wrap(text, w[0] if w else width)}", {STY[kind]}];')
    for e in edges:
        a, b = e[0], e[1]
        lab = f' [xlabel="{extenso(e[2])}"]' if len(e) > 2 and e[2] else ""
        lines.append(f"{a} -> {b}{lab};")
    for r in ranks:
        lines.append("{rank=same; " + "; ".join(r) + ";}")
    for i, (lab, ids) in enumerate(clusters):
        lines.append(f'subgraph cluster_{i} {{ label="{lab}"; labeljust=l; fontname="Inter"; fontsize=10; fontcolor="#1d3557"; style="rounded,dashed"; color="#9aa9bd"; ' + "; ".join(ids) + "; }")
    lines.append("}")
    dot = "\n".join(lines)
    src = os.path.join(OUT, name + ".dot")
    with open(src, "w") as f:
        f.write(dot)
    subprocess.run(["dot", "-Tsvg", src, "-o", os.path.join(OUT, name + ".svg")], check=True)
    if os.environ.get("PREVIEW"):
        subprocess.run(["dot", "-Tpng", "-Gdpi=80", src, "-o", os.path.join(os.environ["PREVIEW"], name + ".png")], check=True)
    os.remove(src)


def main():
    # 1 — leitura sistemática
    steps = ["1. Identificação, qualidade técnica, calibração (10 mm/mV, 25 mm/s) e eletrodos",
             "2. Frequência cardíaca", "3. Ritmo: regular? P antes de cada QRS? QRS após cada P?",
             "4. Ondas P: morfologia, eixo (positiva em DII, negativa em aVR) e relação P–QRS",
             "5. Intervalo PR (120–200 ms)", "6. QRS: duração, amplitude, morfologia",
             "7. Eixo elétrico (DI, aVF, DII)", "8. QT/QTc (comparar com RR; Bazett/Fridericia)",
             "9. Progressão de R (V1→V6) e ondas Q patológicas", "10. Segmento ST e onda T (derivações contíguas, recíprocas)",
             "11. Outros achados (U, J, épsilon, delta, espículas) e comparação com ECG prévio",
             "12. Síntese: laudo descritivo → hipóteses → correlação clínica → conduta"]
    nodes = [("s", "start", "ECG de 12 derivações em mãos", 40)] + [(f"n{i}", "a" if i < 11 else "ok", t, 46) for i, t in enumerate(steps)]
    nodes.append(("al", "red", "A qualquer momento: paciente instável, supra de ST/equivalente, bradi ou taquiarritmia grave → acionar emergência ANTES de terminar o laudo", 40))
    edges = [("s", "n0")] + [(f"n{i}", f"n{i+1}") for i in range(11)] + [("s", "al")]
    blocos = [("TÉCNICA", ["n0"]), ("RITMO E ÁTRIOS", ["n1", "n2", "n3", "n4"]), ("VENTRÍCULOS", ["n5", "n6", "n7", "n8"]),
              ("REPOLARIZAÇÃO", ["n9"]), ("SÍNTESE", ["n10", "n11"])]
    flow("fluxo_leitura", nodes, edges, clusters=blocos)

    # 2 — eixo
    flow("fluxo_eixo", [
        ("s", "start", "Olhar o QRS (área líquida) em DI e aVF"),
        ("q1", "q", "DI positivo?"), ("q2", "q", "aVF positivo?"), ("q3", "q", "aVF positivo?"),
        ("n", "ok", "Eixo normal (0° a +90°)"), ("d2", "q", "DII positivo?"),
        ("n2", "ok", "Normal (0° a −30°)"), ("le", "warn", "Desvio para a esquerda (−30° a −90°): BDAS? IAM inferior? marca-passo? HVE?"),
        ("rd", "warn", "Desvio para a direita (+90° a +180°): HVD/cor pulmonale? BDPI? IAM lateral? biotipo/jovem? troca de eletrodos?"),
        ("ex", "red", "Eixo extremo (−90° a ±180°): TV? hipercalemia grave? troca de eletrodos? cardiopatia congênita?"),
        ("ref", "a", "Refinar: derivação isoelétrica (QRS bifásico de menor área) → eixo é perpendicular a ela, no sentido da derivação mais positiva"),
    ], [("s", "q1"), ("q1", "q2", "sim"), ("q1", "q3", "não"), ("q2", "n", "sim"), ("q2", "d2", "não"), ("d2", "n2", "sim"), ("d2", "le", "não"),
        ("q3", "rd", "sim"), ("q3", "ex", "não"), ("n", "ref"), ("n2", "ref")], width=30)

    # 3 — supra de ST
    flow("fluxo_supra", [
        ("s", "start", "Supradesnivelamento de ST (ponto J) em ≥ 2 derivações contíguas"),
        ("q0", "q", "Clínica compatível com isquemia (dor, equivalentes, instabilidade)?"),
        ("q1", "q", "Atinge critérios de IAMCSST (≥1 mm; V2–V3: ≥2 mm H ≥40a, ≥2,5 mm H <40a, ≥1,5 mm M) com recíproca/morfologia convexa?"),
        ("stemi", "red", "IAMCSST / oclusão coronária aguda: reperfusão imediata (ICP primária ou fibrinólise), AAS, anticoagulação"),
        ("q2", "q", "Confundidores? BRE, ritmo de MP, HVE, padrão de Brugada, aneurisma de VE"),
        ("sg", "warn", "BRE/MP: Sgarbossa modificado (Smith) / Barcelona; HVE: comparar ECG prévio, ecocardiograma"),
        ("q3", "q", "Padrão difuso côncavo, infra de PR, sem recíproca (exceto aVR/V1)?"),
        ("peri", "warn", "Pericardite / miopericardite: ausculta, eco, troponina, PCR"),
        ("q4", "q", "Jovem, assintomático, entalhe J, supra < 2 mm, estável em ECGs seriados?"),
        ("rp", "ok", "Repolarização precoce provável (diagnóstico de exclusão)"),
        ("ser", "red", "Dúvida persiste com sintomas: ECGs seriados a cada 10–20 min, comparar com prévio, troponina, eco à beira-leito, discutir com hemodinâmica"),
    ], [("s", "q0"), ("q0", "q1", "sim"), ("q1", "stemi", "sim"), ("q1", "q2", "limítrofe/não"), ("q0", "q2", "não/incerto"),
        ("q2", "sg", "sim"), ("q2", "q3", "não"), ("q3", "peri", "sim"), ("q3", "q4", "não"), ("q4", "rp", "sim"), ("q4", "ser", "não"), ("sg", "ser")], width=30)

    # 4 — infra de ST e T invertida
    flow("fluxo_infra_t", [
        ("s", "start", "Infradesnivelamento de ST e/ou inversão de T"),
        ("q0", "q", "Infra máximo em V1–V4 (horizontal) com R ampla e T positiva?"),
        ("post", "red", "Suspeitar IAM posterior (equivalente de oclusão): registrar V7–V9"),
        ("q1", "q", "Infra difuso (≥ 6–8 derivações) + supra em aVR?"),
        ("avr", "red", "Isquemia subendocárdica difusa: TCE/multiarterial OU supply–demand (choque, anemia, taquiarritmia); estabilizar e estratificar"),
        ("q2", "q", "QRS alterado? (BRE/BRD, HVE com strain, pré-excitação, MP) ou digital?"),
        ("sec", "a", "Alteração secundária provável — comparar com prévio; procurar desproporção ou concordância"),
        ("q3", "q", "Sintomas isquêmicos ou alteração dinâmica?"),
        ("sca", "red", "SCA sem supra possível: troponina ultrassensível seriada (0/1 h ou 0/2 h), ECGs seriados, risco (GRACE/HEART)"),
        ("q4", "q", "T negativa profunda V2–V3 em paciente sem dor após episódio anginoso?"),
        ("wel", "red", "Wellens: estenose crítica proximal da DA — NÃO fazer teste de esforço; cateterismo precoce"),
        ("oth", "warn", "Outras: CMH (apical), CAVD, TEP, AVC/HSA, pós-taquicardia, memória cardíaca, hipocalemia, variante normal (V1; jovens)"),
    ], [("s", "q0"), ("q0", "post", "sim"), ("q0", "q1", "não"), ("q1", "avr", "sim"), ("q1", "q2", "não"), ("q2", "sec", "sim"), ("q2", "q3", "não"),
        ("q3", "sca", "sim"), ("q3", "q4", "não"), ("sca", "q4"), ("q4", "wel", "sim"), ("q4", "oth", "não")], width=30)

    # 5 — bradicardia (princípios AHA ACLS 2025)
    flow("fluxo_bradi", [
        ("s", "start", "FC < 50 bpm com repercussão suspeita"),
        ("a1", "a", "ABC, O2 se SpO2 < 90%, monitor, acesso IV, ECG de 12 derivações, PA; buscar causas (fármacos, K+, isquemia, hipoxemia, hipotireoidismo, hipotermia)"),
        ("q1", "q", "Sinais de má perfusão? hipotensão, alteração mental, choque, dor isquêmica, ICA"),
        ("obs", "ok", "Monitorar, tratar causa, consulta especializada (avaliar BAV avançado/MP)"),
        ("atr", "red", "Atropina 1 mg IV a cada 3–5 min (máx. 3 mg)"),
        ("q2", "q", "Resposta inadequada? (esperar pouca resposta em BAV infra-hissiano/transplante)"),
        ("pace", "red", "Marca-passo transcutâneo e/ou infusão de dopamina (5–20 mcg/kg/min) ou epinefrina (2–10 mcg/min)"),
        ("exp", "red", "Especialista: marca-passo transvenoso; tratar causa reversível"),
    ], [("s", "a1"), ("a1", "q1"), ("q1", "obs", "não"), ("q1", "atr", "sim"), ("atr", "q2"), ("q2", "pace", "sim"), ("pace", "exp")], width=32)

    # 6 — bloqueios AV
    flow("fluxo_bav", [
        ("s", "start", "Todas as P são seguidas de QRS?"),
        ("q1", "q", "PR > 200 ms constante?"), ("b1", "ok", "BAV de 1º grau"), ("nl", "ok", "Condução AV normal"),
        ("q2", "q", "Há P conduzidas (relação P–QRS fixa em algum momento)?"),
        ("b3", "red", "BAV total: PP e RR regulares e independentes; frequência atrial > ventricular"),
        ("q3", "q", "Condução 2:1?"),
        ("b21", "warn", "BAV 2:1 — não classificável como Mobitz I/II; QRS largo, ausência de melhora com atropina/esforço sugerem infra-hissiano"),
        ("q4", "q", "≥ 2 P consecutivas bloqueadas?"), ("bav", "red", "BAV avançado (alto grau)"),
        ("q5", "q", "PR aumenta progressivamente antes da P bloqueada e o PR após a pausa é o mais curto?"),
        ("m1", "ok", "Mobitz I (Wenckebach) — geralmente nodal"), ("m2", "red", "Mobitz II — PR constante; infra-nodal; risco de BAVT"),
    ], [("s", "q1", "sim"), ("q1", "b1", "sim"), ("q1", "nl", "não"), ("s", "q2", "não"), ("q2", "b3", "não"), ("q2", "q3", "sim"),
        ("q3", "b21", "sim"), ("q3", "q4", "não"), ("q4", "bav", "sim"), ("q4", "q5", "não"), ("q5", "m1", "sim"), ("q5", "m2", "não")], width=28)

    # 7 — taquicardia: estabilidade + 3 perguntas
    flow("fluxo_taqui_geral", [
        ("s", "start", "Taquicardia (geralmente FC ≥ 150 bpm quando causa de instabilidade)"),
        ("q0", "q", "Instável? hipotensão, alteração mental aguda, choque, dor isquêmica, ICA"),
        ("cv", "red", "Cardioversão elétrica sincronizada imediata (sedação se possível). Sem pulso → protocolo de PCR"),
        ("q1", "q", "QRS estreito (< 120 ms)?"),
        ("qr", "q", "Regular?"), ("qr2", "q", "Regular?"),
        ("nr", "a", "TSV regular: taquicardia sinusal, TRN, TRAV, taquicardia atrial, flutter 2:1"),
        ("ni", "a", "Estreita irregular: FA, flutter com condução variável, TAM"),
        ("wr", "warn", "Largo regular: TV até prova em contrário; TSV com aberrância/pré-excitação"),
        ("wi", "red", "Largo irregular: FA pré-excitada, FA com BR, TV polimórfica/torsades"),
    ], [("s", "q0"), ("q0", "cv", "sim"), ("q0", "q1", "não"), ("q1", "qr", "sim"), ("q1", "qr2", "não"), ("qr", "nr", "sim"), ("qr", "ni", "não"),
        ("qr2", "wr", "sim"), ("qr2", "wi", "não")], width=30)

    # 8 — QRS estreito
    flow("fluxo_qrs_estreito", [
        ("s", "start", "Taquicardia de QRS estreito, estável"),
        ("q1", "q", "Regular?"),
        ("irr", "a", "Irregular: FA / flutter variável / TAM → controle de FC, anticoagulação conforme risco, tratar causa"),
        ("q2", "q", "Ondas P visíveis? relação P:QRS?"),
        ("sin", "ok", "P sinusal 1:1 e início gradual → taquicardia sinusal: TRATAR A CAUSA (febre, dor, hipovolemia, anemia, TEP, sepse)"),
        ("flu", "warn", "Ondas F ~300/min (FC ~150): flutter 2:1"),
        ("vag", "a", "Sem P visível ou P retrógrada: manobra vagal (Valsalva modificada) → adenosina 6 mg IV rápida + flush; se necessário 12 mg"),
        ("q3", "q", "Reverteu?"),
        ("re", "ok", "Provável reentrada (TRN/TRAV): ECG pós-reversão (pré-excitação?), encaminhar"),
        ("un", "warn", "Revela flutter/taquicardia atrial (bloqueio AV transitório) ou não reverteu: BB/BCC não di-hidropiridínico (se FEVE preservada, sem pré-excitação) ou CVE"),
    ], [("s", "q1"), ("q1", "irr", "não"), ("q1", "q2", "sim"), ("q2", "sin"), ("q2", "flu"), ("q2", "vag"),
        ("vag", "q3"), ("q3", "re", "sim"), ("q3", "un", "não")], width=30)

    # 9 — QRS largo
    flow("fluxo_qrs_largo", [
        ("s", "start", "Taquicardia de QRS largo (≥ 120 ms)"),
        ("q0", "q", "Instável?"), ("cv", "red", "CVE sincronizada (TV monomórfica); TV polimórfica sem pulso/instável → desfibrilação"),
        ("q1", "q", "Cardiopatia estrutural / IAM prévio / FEVE reduzida?"),
        ("tv", "red", "TV até prova em contrário (valor preditivo positivo > 90%)"),
        ("q2", "q", "Dissociação AV, captura/fusão, concordância precordial, eixo noroeste, RS > 100 ms (Brugada), R inicial em aVR (Vereckei)?"),
        ("q3", "q", "QRS idêntico a BR prévio conhecido ou padrão típico de BRD/BRE?"),
        ("svt", "warn", "TSV com aberrância possível — ainda assim, na dúvida, tratar como TV"),
        ("trt", "a", "Estável e regular/monomórfica: amiodarona 150 mg IV em 10 min ou procainamida; adenosina só se regular e monomórfica; evitar verapamil/diltiazem; preparar CVE"),
        ("irr", "red", "Irregular e muito rápida com QRS variável: FA pré-excitada → NÃO dar bloqueador do nó AV (adenosina, BB, BCC, digoxina, amiodarona IV); procainamida/ibutilida ou CVE"),
    ], [("s", "q0"), ("q0", "cv", "sim"), ("q0", "q1", "não"), ("q1", "tv", "sim"), ("q1", "q2", "não"), ("q2", "tv", "sim"), ("q2", "q3", "não"),
        ("q3", "svt", "sim"), ("q3", "tv", "não"), ("tv", "trt"), ("svt", "trt"), ("s", "irr")], width=30)

    # 10 — regular vs irregular
    flow("fluxo_regularidade", [
        ("s", "start", "Avaliar regularidade (régua/papel: marcar 3 RR consecutivos)"),
        ("q1", "q", "RR regular?"), ("q2", "q", "Irregularidade organizada (padrão que se repete)?"),
        ("reg", "a", "Regular: sinusal, juncional, flutter com condução fixa, TRN/TRAV, TV, BAVT (RR regular com P dissociadas)"),
        ("org", "a", "Regularmente irregular: extrassístoles (bigeminismo/trigeminismo), Wenckebach (agrupamento), flutter com condução alternante, bloqueio SA"),
        ("q3", "q", "Ondas P identificáveis?"),
        ("af", "warn", "Irregularmente irregular sem P: FA (ondas f) — se QRS largo e muito rápido: pré-excitação?"),
        ("mat", "a", "P de ≥ 3 morfologias: TAM / marca-passo atrial migratório; P sinusal com variação fásica: arritmia sinusal"),
    ], [("s", "q1"), ("q1", "reg", "sim"), ("q1", "q2", "não"), ("q2", "org", "sim"), ("q2", "q3", "não"), ("q3", "af", "não"), ("q3", "mat", "sim")], width=32)

    # 11 — QT prolongado
    flow("fluxo_qt", [
        ("s", "start", "QT aparentemente longo"),
        ("m", "a", "Medir em DII/V5 (maior QT), método da tangente; excluir onda U; QRS largo → considerar JT/correções específicas; FC 60–100 → Bazett aceitável; extremos → Fridericia/Framingham"),
        ("q1", "q", "QTc > 500 ms ou aumento > 60 ms do basal?"),
        ("hi", "red", "Alto risco de torsades: monitorização, suspender fármacos que prolongam QT, corrigir K+ (meta ≥ 4,0) e Mg2+, evitar bradicardia"),
        ("q2", "q", "Causa adquirida? fármacos (antiarrítmicos, macrolídeos, quinolonas, antipsicóticos, ondansetrona, metadona), hipocalemia, hipomagnesemia, hipocalcemia, bradicardia, isquemia, AVC/HSA, hipotermia, hipotireoidismo"),
        ("acq", "warn", "Corrigir/suspender e repetir ECG"),
        ("q3", "q", "Persiste sem causa, síncope, PCR abortada ou história familiar de morte súbita?"),
        ("lqts", "red", "Investigar SQTL congênita: escore de Schwartz, ECG de familiares, Holter, teste de esforço (QT na recuperação), teste genético; especialista"),
        ("ok", "ok", "Reavaliar periodicamente; orientar lista de fármacos a evitar"),
    ], [("s", "m"), ("m", "q1"), ("q1", "hi", "sim"), ("q1", "q2", "não"), ("hi", "q2"), ("q2", "acq", "sim"), ("q2", "q3", "não"), ("acq", "q3"),
        ("q3", "lqts", "sim"), ("q3", "ok", "não")], width=34)

    # 12 — assintomático
    flow("fluxo_assintomatico", [
        ("s", "start", "ECG alterado em pessoa assintomática (rotina, pré-operatório, atleta)"),
        ("q0", "q", "Achado de alto risco? (BAVT, Mobitz II, pausas > 3 s em vigília, TV, pré-excitação, Brugada tipo 1, QTc ≥ 500 ms, QT curto, ondas épsilon, supra de ST agudo)"),
        ("urg", "red", "Avaliação no mesmo dia/urgência; monitorização conforme achado"),
        ("q1", "q", "Variante comum/benigna? (bradicardia sinusal em atleta, BAV 1º, Wenckebach noturno, BRD incompleto, repolarização precoce, aumento de voltagem isolado em jovem)"),
        ("ben", "ok", "Documentar e comparar com ECGs futuros; sem investigação adicional se exame clínico normal"),
        ("q2", "q", "Achado intermediário? (BRE, BRD completo, BDAS, desvio de eixo, sobrecarga atrial, Q patológica, T invertida além de V2, extrassístoles frequentes)"),
        ("inv", "warn", "Investigação dirigida: história familiar, exame físico, ecocardiograma; Holter; teste de esforço; RM cardíaca se T invertida lateral/ inferolateral"),
    ], [("s", "q0"), ("q0", "urg", "sim"), ("q0", "q1", "não"), ("q1", "ben", "sim"), ("q1", "q2", "não"), ("q2", "inv", "sim"), ("q2", "ben", "não")], width=36)

    # 13 — integração sintomas
    flow("fluxo_sintomas", [
        ("s", "start", "Sintoma de possível origem cardíaca"),
        ("a", "a", "1. Avaliação inicial: ABC, sinais vitais, SpO2, glicemia, monitor"),
        ("q1", "q", "2. Sinais de gravidade? (hipotensão, choque, rebaixamento, dor contínua, dispneia grave, arritmia instável)"),
        ("e", "red", "Sala de emergência: tratar o que ameaça a vida em paralelo ao ECG"),
        ("b", "a", "3. ECG de 12 derivações em até 10 min — leitura sistemática"),
        ("c", "a", "4. Padrão predominante: isquemia/oclusão · arritmia · condução · repolarização · sobrecarga · metabólico"),
        ("d", "a", "5. Diagnóstico diferencial ponderado pela probabilidade pré-teste (idade, fatores de risco, contexto)"),
        ("f", "warn", "6. Monitorização e exames: troponina seriada, eletrólitos, eco, Holter/monitor de eventos, imagem dirigida"),
        ("g", "ok", "7. Destino: intervenção urgente · internação monitorizada · ambulatório com retorno seguro"),
        ("n", "warn", "ECG normal NÃO exclui SCA, TEP, dissecção de aorta, arritmia paroxística ou canalopatias intermitentes"),
    ], [("s", "a"), ("a", "q1"), ("q1", "e", "sim"), ("q1", "b", "não"), ("e", "b"), ("b", "c"), ("c", "d"), ("d", "f"), ("f", "g"), ("b", "n")], width=36)

    # 14 — dor torácica
    flow("fluxo_dor_toracica", [
        ("s", "start", "Dor torácica / equivalente anginoso"),
        ("ecg", "a", "ECG em ≤ 10 min do primeiro contato; repetir se dor recorrente ou ECG inicial não diagnóstico"),
        ("q1", "q", "Supra de ST ou equivalente de oclusão (posterior, de Winter, T hiperagudas, Sgarbossa+)?"),
        ("st", "red", "Estratégia de reperfusão imediata (ICP primária; fibrinólise se ICP não disponível em tempo)"),
        ("q2", "q", "Instabilidade hemodinâmica, dor refratária, arritmia grave, ICA, complicação mecânica?"),
        ("inv", "red", "Muito alto risco: cateterismo imediato (< 2 h)"),
        ("trop", "a", "Troponina ultrassensível em algoritmo 0/1 h ou 0/2 h + ECGs seriados"),
        ("q3", "q", "Delta/valores elevados compatíveis com IAM?"),
        ("nst", "warn", "IAM sem supra: estratificação de risco; estratégia invasiva precoce (< 24 h) se alto risco"),
        ("q4", "q", "Zona intermediária / alta probabilidade clínica?"),
        ("obs", "warn", "Observação, troponina adicional, imagem (angio-TC coronária, eco, teste funcional); considerar diferenciais (TEP, dissecção, pericardite)"),
        ("low", "ok", "Baixo risco: alta com seguimento ambulatorial; investigar causa não cardíaca"),
    ], [("s", "ecg"), ("ecg", "q1"), ("q1", "st", "sim"), ("q1", "q2", "não"), ("q2", "inv", "sim"), ("q2", "trop", "não"), ("trop", "q3"),
        ("q3", "nst", "sim"), ("q3", "q4", "não"), ("q4", "obs", "sim"), ("q4", "low", "não")], width=30)

    # 15 — síncope
    flow("fluxo_sincope", [
        ("s", "start", "Síncope / pré-síncope"),
        ("a", "a", "História detalhada (pródromos, posição, esforço, palpitações, trauma), exame, PA ortostática, ECG"),
        ("q1", "q", "ECG de alto risco? Mobitz II, BAVT, bloqueio de ramo alternante, bradi < 40 ou pausas > 3 s, TV sustentada ou não, pré-excitação, QT longo/curto, Brugada tipo 1, CAVD, IAM agudo, disfunção de MP"),
        ("hi", "red", "Internação com monitorização contínua; tratamento específico"),
        ("q2", "q", "Síncope ao esforço, em decúbito, precedida de palpitação, cardiopatia estrutural, história familiar de morte súbita precoce?"),
        ("mid", "warn", "Avaliação cardiológica prioritária: eco, monitorização prolongada (Holter, looper, monitor implantável), teste de esforço"),
        ("low", "ok", "Reflexa/ortostática provável: orientação, seguimento"),
    ], [("s", "a"), ("a", "q1"), ("q1", "hi", "sim"), ("q1", "q2", "não"), ("q2", "mid", "sim"), ("q2", "low", "não")], width=36)

    # 16 — palpitações
    flow("fluxo_palpitacoes", [
        ("s", "start", "Palpitações"),
        ("q0", "q", "Em curso no momento do atendimento?"),
        ("now", "a", "ECG de 12 derivações DURANTE o sintoma (registro mais valioso) → aplicar algoritmo de taquicardia"),
        ("base", "a", "ECG basal: pré-excitação? QT? Brugada? extrassístoles? sobrecargas? BAV?"),
        ("q1", "q", "Sinais de alarme? síncope, dor, dispneia, cardiopatia, história familiar de morte súbita"),
        ("al", "red", "Investigação prioritária e monitorização"),
        ("mon", "warn", "Correlacionar sintoma–ritmo: Holter 24–48 h (sintomas diários), monitor de eventos/looper (semanais), monitor implantável (raros)"),
        ("lab", "a", "TSH, eletrólitos, hemograma, cafeína/álcool/estimulantes, ansiedade (diagnóstico de exclusão)"),
    ], [("s", "q0"), ("q0", "now", "sim"), ("q0", "base", "não"), ("base", "q1"), ("q1", "al", "sim"), ("q1", "mon", "não"), ("mon", "lab")], width=34)

    # 17 — dispneia / hipotensão / choque
    flow("fluxo_choque", [
        ("s", "start", "Dispneia, hipotensão ou choque"),
        ("a", "a", "Monitor, ECG imediato, ultrassom à beira do leito (função de VE/VD, derrame, VCI), lactato, gasometria, troponina, BNP, K+"),
        ("q1", "q", "Arritmia como causa? (FC < 50 ou > 150 com instabilidade)"),
        ("arr", "red", "Tratar arritmia: CVE sincronizada / marca-passo — algoritmos de bradi e taqui"),
        ("q2", "q", "Isquemia/oclusão no ECG?"),
        ("cs", "red", "Choque cardiogênico por SCA: revascularização urgente"),
        ("q3", "q", "Padrão de sobrecarga de VD (taqui, S1Q3T3, T negativa V1–V4, BRD novo, supra aVR)?"),
        ("tep", "red", "TEP de alto risco possível: eco/angio-TC; considerar trombólise"),
        ("q4", "q", "Baixa voltagem + taquicardia ± alternância elétrica?"),
        ("tam", "red", "Tamponamento: eco imediato e pericardiocentese"),
        ("oth", "warn", "Outros: hipercalemia (T apiculada/QRS largo), intoxicações (QRS largo, QT longo), sepse (taquicardia sinusal)"),
    ], [("s", "a"), ("a", "q1"), ("q1", "arr", "sim"), ("q1", "q2", "não"), ("q2", "cs", "sim"), ("q2", "q3", "não"), ("q3", "tep", "sim"), ("q3", "q4", "não"),
        ("q4", "tam", "sim"), ("q4", "oth", "não")], width=32)

    # 18 — baixa voltagem e QRS largo (raciocínio por achado)
    flow("fluxo_qrs_largo_ritmo_sinusal", [
        ("s", "start", "QRS ≥ 120 ms em ritmo supraventricular (não taquicárdico)"),
        ("q1", "q", "Espícula de marca-passo precedendo o QRS?"), ("mp", "a", "Ritmo de marca-passo (avaliar captura e sensibilidade)"),
        ("q2", "q", "PR curto + onda delta?"), ("wpw", "warn", "Pré-excitação ventricular"),
        ("q3", "q", "Morfologia típica de BRD ou BRE?"), ("br", "a", "Bloqueio de ramo: novo? sintomas? avaliar isquemia (Sgarbossa) e cardiopatia estrutural"),
        ("q4", "q", "Contexto metabólico/tóxico? (K+ alto, antidepressivo tricíclico, antiarrítmico classe I, cocaína)"),
        ("tox", "red", "Emergência: cálcio IV (hipercalemia), bicarbonato de sódio (bloqueio de canais de Na+), monitorização"),
        ("ivcd", "warn", "Distúrbio de condução intraventricular inespecífico: cardiomiopatia? fibrose? eco"),
    ], [("s", "q1"), ("q1", "mp", "sim"), ("q1", "q2", "não"), ("q2", "wpw", "sim"), ("q2", "q3", "não"), ("q3", "br", "sim"), ("q3", "q4", "não"),
        ("q4", "tox", "sim"), ("q4", "ivcd", "não")], width=32)
    print("fluxos ok")


if __name__ == "__main__":
    main()
