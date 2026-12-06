"""Fonte única das referências do Atlas: gera o capítulo HTML e os arquivos de referências (MD/CSV).

status: "Crossref" = DOI conferido na API Crossref; "Site oficial" = conferido na página da sociedade;
        "Editora" = livro conferido em catálogo de editora; observações registram limitações.
"""
import csv
import html
import os

REFS = [
    (1, "Samesima N, God EG, Kruse JCL, et al.", "Diretriz da Sociedade Brasileira de Cardiologia sobre a Análise e Emissão de Laudos Eletrocardiográficos – 2022", "Arq Bras Cardiol. 2022", "SBC", 2022, "10.36660/abc.20220623", "", "Crossref", ""),
    (2, "Mills NL, Newby LK, et al.", "Fifth Universal Definition of Myocardial Infarction", "Glob Heart. 2026;21(1):64 · J Am Coll Cardiol. 2026;88:1314-1368", "ESC/ACC/AHA/WHF", 2026, "10.5334/gh.1578 · 10.1016/j.jacc.2026.07.025", "", "Crossref",
     "Publicação simultânea também no Eur Heart J e Circulation; os DOIs dessas versões não foram conferidos. Divergência interna do documento sobre limiar etário em V2–V3 (texto vs. tabela) registrada no Capítulo 10."),
    (3, "Thygesen K, Alpert JS, Jaffe AS, et al.", "Fourth Universal Definition of Myocardial Infarction (2018)", "Circulation. 2018;138(20)", "ESC/ACC/AHA/WHF", 2018, "10.1161/CIR.0000000000000617", "", "Crossref", ""),
    (4, "Rao SV, O'Donoghue ML, Ruel M, et al.", "2025 ACC/AHA/ACEP/NAEMSP/SCAI Guideline for the Management of Patients With Acute Coronary Syndromes", "Circulation. 2025;151 · J Am Coll Cardiol. 2025;85(22):2135-2237", "ACC/AHA", 2025, "10.1161/CIR.0000000000001309 · 10.1016/j.jacc.2024.11.009", "", "Crossref", "Paginação da versão Circulation não retornada pela Crossref."),
    (5, "Byrne RA, Rossello X, Coughlan JJ, et al.", "2023 ESC Guidelines for the management of acute coronary syndromes", "Eur Heart J. 2023;44:3720-3826", "ESC", 2023, "10.1093/eurheartj/ehad191", "", "Crossref", ""),
    (6, "American Heart Association", "2025 American Heart Association Guidelines for Cardiopulmonary Resuscitation and Emergency Cardiovascular Care – Part 9: Adult Advanced Life Support", "Circulation. 2025", "AHA", 2025, "", "https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-advanced-life-support", "Site oficial",
     "DOI e paginação não conferidos; doses e energias citadas conforme página oficial da AHA."),
    (7, "Kusumoto FM, Schoenfeld MH, Barrett C, et al.", "2018 ACC/AHA/HRS Guideline on the Evaluation and Management of Patients With Bradycardia and Cardiac Conduction Delay", "Circulation. 2019;140(8)", "ACC/AHA/HRS", 2018, "10.1161/CIR.0000000000000628", "", "Crossref", ""),
    (8, "Glikson M, Nielsen JC, Kronborg MB, et al.", "2021 ESC Guidelines on cardiac pacing and cardiac resynchronization therapy", "Eur Heart J. 2021;42:3427-3520", "ESC", 2021, "10.1093/eurheartj/ehab364", "", "Crossref", ""),
    (9, "Page RL, Joglar JA, Caldwell MA, et al.", "2015 ACC/AHA/HRS Guideline for the Management of Adult Patients With Supraventricular Tachycardia", "Circulation. 2016;133(14)", "ACC/AHA/HRS", 2015, "10.1161/CIR.0000000000000311", "", "Crossref", ""),
    (10, "Brugada J, Katritsis DG, Arbelo E, et al.", "2019 ESC Guidelines for the management of patients with supraventricular tachycardia", "Eur Heart J. 2020;41:655-720", "ESC", 2019, "10.1093/eurheartj/ehz467", "", "Crossref", ""),
    (11, "Joglar JA, Chung MK, Armbruster AL, et al.", "2023 ACC/AHA/ACCP/HRS Guideline for the Diagnosis and Management of Atrial Fibrillation", "Circulation. 2024;149(1)", "ACC/AHA/ACCP/HRS", 2023, "10.1161/CIR.0000000000001193", "", "Crossref", ""),
    (12, "Van Gelder IC, Rienstra M, Bunting KV, et al.", "2024 ESC Guidelines for the management of atrial fibrillation", "Eur Heart J. 2024;45:3314-3414", "ESC/EACTS", 2024, "10.1093/eurheartj/ehae176", "", "Crossref", ""),
    (13, "Zeppenfeld K, Tfelt-Hansen J, de Riva M, et al.", "2022 ESC Guidelines for the management of patients with ventricular arrhythmias and the prevention of sudden cardiac death", "Eur Heart J. 2022;43:3997-4126", "ESC", 2022, "10.1093/eurheartj/ehac262", "", "Crossref", ""),
    (14, "Al-Khatib SM, Stevenson WG, Ackerman MJ, et al.", "2017 AHA/ACC/HRS Guideline for Management of Patients With Ventricular Arrhythmias and the Prevention of Sudden Cardiac Death", "Circulation. 2018;138(13)", "AHA/ACC/HRS", 2017, "10.1161/CIR.0000000000000549", "", "Crossref", ""),
    (15, "Mason JW, Hancock EW, Gettes LS, et al.", "Recommendations for the standardization and interpretation of the electrocardiogram. Part II: Electrocardiography diagnostic statement list", "J Am Coll Cardiol. 2007;49:1128-1135", "AHA/ACC/HRS", 2007, "10.1016/j.jacc.2007.01.025", "", "Crossref", ""),
    (16, "Surawicz B, Childers R, Deal BJ, Gettes LS.", "AHA/ACCF/HRS Recommendations for the Standardization and Interpretation of the Electrocardiogram. Part III: Intraventricular Conduction Disturbances", "J Am Coll Cardiol. 2009;53:976-981", "AHA/ACCF/HRS", 2009, "10.1016/j.jacc.2008.12.013", "", "Crossref", ""),
    (17, "Rautaharju PM, Surawicz B, Gettes LS.", "Part IV: The ST Segment, T and U Waves, and the QT Interval", "J Am Coll Cardiol. 2009;53:982-991", "AHA/ACCF/HRS", 2009, "10.1016/j.jacc.2008.12.014", "", "Crossref", ""),
    (18, "Hancock EW, Deal BJ, Mirvis DM, et al.", "Part V: Electrocardiogram Changes Associated With Cardiac Chamber Hypertrophy", "J Am Coll Cardiol. 2009;53:992-1002", "AHA/ACCF/HRS", 2009, "10.1016/j.jacc.2008.12.015", "", "Crossref", ""),
    (19, "Wagner GS, Macfarlane P, Wellens H, et al.", "Part VI: Acute Ischemia/Infarction", "J Am Coll Cardiol. 2009;53:1003-1011", "AHA/ACCF/HRS", 2009, "10.1016/j.jacc.2008.12.016", "", "Crossref", ""),
    (20, "Sgarbossa EB, Pinski SL, Barbagelata A, et al.", "Electrocardiographic diagnosis of evolving acute myocardial infarction in the presence of left bundle-branch block", "N Engl J Med. 1996;334:481-487", "—", 1996, "10.1056/NEJM199602223340801", "", "Crossref", ""),
    (21, "Smith SW, Dodd KW, Henry TD, et al.", "Diagnosis of ST-elevation myocardial infarction in the presence of left bundle branch block with the ST-elevation to S-wave ratio in a modified Sgarbossa rule", "Ann Emerg Med. 2012;60:766-776", "—", 2012, "10.1016/j.annemergmed.2012.07.119", "", "Crossref", ""),
    (22, "Di Marco A, Rodriguez M, Cinca J, et al.", "New Electrocardiographic Algorithm for the Diagnosis of Acute Myocardial Infarction in Patients With Left Bundle Branch Block (Barcelona)", "J Am Heart Assoc. 2020;9:e015573", "—", 2020, "10.1161/JAHA.119.015573", "", "Crossref", ""),
    (23, "de Zwaan C, Bär FW, Wellens HJ.", "Characteristic electrocardiographic pattern indicating a critical stenosis high in left anterior descending coronary artery in patients admitted because of impending myocardial infarction", "Am Heart J. 1982;103:730-736", "—", 1982, "10.1016/0002-8703(82)90480-X", "", "Crossref", ""),
    (24, "de Winter RJ, Verouden NJ, Wellens HJ, Wilde AA.", "A new ECG sign of proximal LAD occlusion", "N Engl J Med. 2008;359:2071-2073", "—", 2008, "10.1056/NEJMc0804737", "", "Crossref", ""),
    (25, "Pendell Meyers H, Bracey A, Lee D, et al.", "Accuracy of OMI ECG findings versus STEMI criteria for diagnosis of acute coronary occlusion myocardial infarction", "Int J Cardiol Heart Vasc. 2021;33:100767", "—", 2021, "10.1016/j.ijcha.2021.100767", "", "Crossref", ""),
    (26, "Aslanger EK, Yıldırımtürk Ö, Şimşek B, et al.", "A new electrocardiographic pattern indicating inferior myocardial infarction", "J Electrocardiol. 2020;61:41-46", "—", 2020, "10.1016/j.jelectrocard.2020.04.008", "", "Crossref", ""),
    (27, "Macfarlane PW, Antzelevitch C, Haissaguerre M, et al.", "The Early Repolarization Pattern: A Consensus Paper", "J Am Coll Cardiol. 2015;66:470-477", "—", 2015, "10.1016/j.jacc.2015.05.033", "", "Crossref", ""),
    (28, "Antzelevitch C, Yan GX, Ackerman MJ, et al.", "J-Wave syndromes expert consensus conference report", "Europace. 2016 (publicação online, euw235)", "HRS/EHRA/APHRS/SOLAECE", 2016, "10.1093/europace/euw235", "", "Crossref", ""),
    (29, "Priori SG, Wilde AA, Horie M, et al.", "HRS/EHRA/APHRS Expert Consensus Statement on the Diagnosis and Management of Patients with Inherited Primary Arrhythmia Syndromes", "Heart Rhythm. 2013;10:1932-1963", "HRS/EHRA/APHRS", 2013, "10.1016/j.hrthm.2013.05.014", "", "Crossref", ""),
    (30, "Brugada P, Brugada J, Mont L, et al.", "A new approach to the differential diagnosis of a regular tachycardia with a wide QRS complex", "Circulation. 1991;83:1649-1659", "—", 1991, "10.1161/01.CIR.83.5.1649", "", "Crossref", ""),
    (31, "Vereckei A, Duray G, Szénási G, et al.", "New algorithm using only lead aVR for differential diagnosis of wide QRS complex tachycardia", "Heart Rhythm. 2008;5:89-98", "—", 2008, "10.1016/j.hrthm.2007.09.020", "", "Crossref", ""),
    (32, "Arbelo E, Protonotarios A, Gimeno JR, et al.", "2023 ESC Guidelines for the management of cardiomyopathies", "Eur Heart J. 2023;44:3503-3626", "ESC", 2023, "10.1093/eurheartj/ehad194", "", "Crossref", ""),
    (33, "Ommen SR, Ho CY, Asif IM, et al.", "2024 AHA/ACC/AMSSM/HRS/PACES/SCMR Guideline for the Management of Hypertrophic Cardiomyopathy", "Circulation. 2024;149(23)", "AHA/ACC", 2024, "10.1161/CIR.0000000000001250", "", "Crossref", ""),
    (34, "Marcus FI, McKenna WJ, Sherrill D, et al.", "Diagnosis of arrhythmogenic right ventricular cardiomyopathy/dysplasia: proposed modification of the Task Force Criteria", "Circulation. 2010;121:1533-1541", "—", 2010, "10.1161/CIRCULATIONAHA.108.840827", "", "Crossref", ""),
    (35, "Corrado D, Perazzolo Marra M, Zorzi A, et al.", "Diagnosis of arrhythmogenic cardiomyopathy: The Padua criteria", "Int J Cardiol. 2020;319:106-114", "—", 2020, "10.1016/j.ijcard.2020.06.005", "", "Crossref", ""),
    (36, "Schulz-Menger J, Collini V, Gröschel J, et al.", "2025 ESC Guidelines for the management of myocarditis and pericarditis", "Eur Heart J. 2025;46:3952-4041", "ESC", 2025, "10.1093/eurheartj/ehaf192", "", "Crossref", ""),
    (37, "Konstantinides SV, Meyer G, Becattini C, et al.", "2019 ESC Guidelines for the diagnosis and management of acute pulmonary embolism", "Eur Heart J. 2020;41:543-603", "ESC/ERS", 2019, "10.1093/eurheartj/ehz405", "", "Crossref", ""),
    (38, "Humbert M, Kovacs G, Hoeper MM, et al.", "2022 ESC/ERS Guidelines for the diagnosis and treatment of pulmonary hypertension", "Eur Heart J. 2022;43:3618-3731", "ESC/ERS", 2022, "10.1093/eurheartj/ehac237", "", "Crossref", ""),
    (39, "Drew BJ, Ackerman MJ, Funk M, et al.", "Prevention of torsade de pointes in hospital settings: a scientific statement from the AHA and ACCF", "Circulation. 2010;121:1047-1060", "AHA/ACCF", 2010, "10.1161/CIRCULATIONAHA.109.192704", "", "Crossref", ""),
    (40, "Sharma S, Drezner JA, Baggish A, et al.", "International Recommendations for Electrocardiographic Interpretation in Athletes", "J Am Coll Cardiol. 2017;69:1057-1075", "—", 2017, "10.1016/j.jacc.2017.01.015", "", "Crossref", ""),
    (41, "Gulati M, Levy PD, Mukherjee D, et al.", "2021 AHA/ACC/ASE/CHEST/SAEM/SCCT/SCMR Guideline for the Evaluation and Diagnosis of Chest Pain", "Circulation. 2021;144(22)", "AHA/ACC", 2021, "10.1161/CIR.0000000000001029", "", "Crossref", ""),
    (42, "Shen WK, Sheldon RS, Benditt DG, et al.", "2017 ACC/AHA/HRS Guideline for the Evaluation and Management of Patients With Syncope", "Circulation. 2017;136(5)", "ACC/AHA/HRS", 2017, "10.1161/CIR.0000000000000499", "", "Crossref", ""),
    (43, "Brignole M, Moya A, de Lange FJ, et al.", "2018 ESC Guidelines for the diagnosis and management of syncope", "Eur Heart J. 2018;39:1883-1948", "ESC", 2018, "10.1093/eurheartj/ehy037", "", "Crossref", ""),
    (44, "Strauss DG, Selvester RH, Wagner GS.", "Defining left bundle branch block in the era of cardiac resynchronization therapy", "Am J Cardiol. 2011;107:927-934", "—", 2011, "10.1016/j.amjcard.2010.11.010", "", "Crossref", ""),
    (45, "Peguero JG, Lo Presti S, Perez J, et al.", "Electrocardiographic Criteria for the Diagnosis of Left Ventricular Hypertrophy", "J Am Coll Cardiol. 2017;69:1694-1703", "—", 2017, "10.1016/j.jacc.2017.01.037", "", "Crossref", ""),
    (46, "Goldberger AL, Goldberger ZD, Shvilkin A.", "Goldberger's Clinical Electrocardiography: A Simplified Approach. 10th ed.", "Philadelphia: Elsevier; 2023. ISBN 978-0-323-82475-0", "Livro", 2023, "", "", "Editora", ""),
    (47, "Strauss DG, Schocken DD, et al.", "Marriott's Practical Electrocardiography. 13th ed.", "Philadelphia: Wolters Kluwer; 2021. ISBN 978-1-4963-9745-4", "Livro", 2021, "", "", "Editora", ""),
    (48, "Ghorayeb N, Stein R, Daher DJ, et al.", "Atualização da Diretriz em Cardiologia do Esporte e do Exercício da Sociedade Brasileira de Cardiologia e da Sociedade Brasileira de Medicina do Exercício e Esporte – 2019", "Arq Bras Cardiol. 2019", "SBC/SBMEE", 2019, "10.5935/abc.20190048", "", "Crossref", "Volume/páginas não retornados pela Crossref; não reproduzidos."),
    (49, "Wagner P, Strodthoff N, Bousseljot R, Samek W, Schaeffter T.", "PTB-XL, a large publicly available electrocardiography dataset (version 1.0.3)", "PhysioNet. 2022", "PhysioNet", 2022, "10.13026/kfzx-aw45", "https://physionet.org/content/ptb-xl/1.0.3/", "Site oficial",
     "Licença CC BY 4.0 conferida na página do projeto. Fonte dos painéis C (ECG real). DOI DataCite (não Crossref). O artigo descritivo em Scientific Data não teve o DOI conferido e não é citado."),
    (50, "Strodthoff N, Mehari T, Nagel C, et al.", "PTB-XL+, a comprehensive electrocardiographic feature dataset", "Sci Data. 2023;10:279 · PhysioNet, versão 1.0.1 (DOI 10.13026/g6h6-7g88)", "PhysioNet", 2023, "10.1038/s41597-023-02153-8", "https://physionet.org/content/ptb-xl-plus/1.0.1/", "Crossref",
     "Licença CC BY 4.0. Fonte das medidas automáticas (algoritmo GE 12SL) citadas nas legendas dos painéis C."),
    (51, "Goldberger AL, Amaral LAN, Glass L, et al.", "PhysioBank, PhysioToolkit, and PhysioNet: components of a new research resource for complex physiologic signals", "Circulation. 2000;101(23):e215-e220", "—", 2000, "10.1161/01.CIR.101.23.e215", "", "Crossref", "Citação padrão exigida pela PhysioNet."),
    (52, "Bernstein AD, Daubert JC, Fletcher RD, et al.", "The revised NASPE/BPEG generic code for antibradycardia, adaptive-rate, and multisite pacing", "Pacing Clin Electrophysiol. 2002;25(2):260-264", "NASPE/BPEG", 2002, "10.1046/j.1460-9592.2002.00260.x", "", "Crossref", "Código citado também pela SBC 2022 (ref. 180 da diretriz)."),
    (53, "Nademanee K, Wilde AA, Ackerman MJ, et al.", "Contemporary Perspectives on J-Wave Syndromes: An Expert Consensus Statement", "J Arrhythm. 2026;42(1):e70284", "Consenso JWS 2026", 2026, "10.1002/joa3.70284", "", "Europe PMC (texto integral, PMC12928126)", "Consenso internacional organizado pela APHRS; atualiza o consenso de 2016 e a diretriz ESC 2022. Fonte do escore de Shanghai modificado (Brugada e repolarização precoce) citado no Capítulo 30."),
    (54, "Corrado D, Anastasakis A, Basso C, et al.", "Proposed diagnostic criteria for arrhythmogenic cardiomyopathy: European Task Force consensus report", "Int J Cardiol. 2024;395:131447", "ETF 2024", 2024, "10.1016/j.ijcard.2023.131447", "", "Europe PMC (metadados); critérios conferidos na revisão de Graziano et al., Rev Cardiovasc Med 2024;25:348 (PMC11440389)", "O texto integral do artigo original não foi acessado; os critérios eletrocardiográficos foram conferidos na tabela reproduzida pela revisão citada."),
    (55, "Finocchiaro G, Zorzi A, Abela M, et al.", "Abnormal electrocardiogram findings in athletes: a consensus statement of the European Association of Preventive Cardiology of the European Society of Cardiology", "Eur Heart J. 2026;47:152-169", "EAPC 2026", 2026, "10.1093/eurheartj/ehaf646", "", "Europe PMC (texto integral, PMC12777699)", "Orienta a investigação de achados de significado incerto; não substitui os critérios internacionais de 2017 [40]. A revisão desses critérios (cúpula internacional de 2025, “IC25”) não tinha documento final publicado até dezembro de 2026."),
    (56, "Silva PGMB, Soeiro AM, Ornelas CE, et al.", "Diretriz Brasileira de Avaliação e Diagnóstico da Dor Torácica na Unidade de Emergência – 2025", "Arq Bras Cardiol. 2025;122(9):e20250620", "SBC 2025 dor torácica", 2025, "10.36660/abc.20250620", "", "Europe PMC (texto integral, PMC12981354)", "Fonte dos limites para derivações complementares (V7–V9, V3R–V4R: ≥ 0,5 mm em 2 contíguas) e da repetição do ECG a cada 10–20 min."),
]


def html_chapter():
    out = ['<h2 class="refs-h">Referências bibliográficas</h2>',
           '<p class="intro">Lista numerada na ordem de citação. A coluna de verificação indica como cada referência foi conferida durante a produção (novembro–dezembro de 2026). '
           'Nenhuma referência foi incluída sem conferência de existência; limitações estão anotadas.</p>', '<ol class="reflist">']
    for n, au, ti, src, soc, yr, doi, url, st, note in REFS:
        link = ""
        if doi:
            parts = [d.strip() for d in doi.split("·")]
            link = " " + " · ".join(f'doi:<a href="https://doi.org/{html.escape(d)}">{html.escape(d)}</a>' for d in parts)
        if url:
            link += f' <a href="{html.escape(url)}">{html.escape(url)}</a>'
        extra = f' <span class="vs">[{st}{"; " + html.escape(note) if note else ""}]</span>'
        out.append(f'<li value="{n}">{html.escape(au)} {html.escape(ti)}. <i>{html.escape(src)}</i>.{link}.{extra}</li>')
    out.append("</ol>")
    out.append('''<div class="box evid"><span class="bt">Atualização bibliográfica até dezembro de 2026: o que foi verificado</span><ul>
<li><b>Incorporado:</b> Quinta Definição Universal de IAM (2026) [2]; consenso internacional de síndromes de onda J (2026) [53]; critérios da força-tarefa europeia de cardiomiopatia arritmogênica (2024) [54]; consenso europeu sobre achados anormais no ECG de atletas (2026) [55]; Diretriz Brasileira de Dor Torácica na Emergência (SBC 2025) [56]; diretrizes AHA 2025 de RCP/ACE [6]; ACC/AHA 2025 de SCA [4]; ESC 2025 de miocardite e pericardite [36]; ESC 2024 de FA [12]; AHA/ACC 2024 de CMH [33].</li>
<li><b>Pesquisado sem documento novo pertinente ao ECG:</b> não foram identificadas, até dezembro de 2026, novas diretrizes ACC/AHA/HRS ou ESC específicas de bradicardia, taquicardia supraventricular/pré-excitação, síncope ou arritmias ventriculares posteriores às citadas (a diretriz de TSV vigente continua sendo a ESC 2019 [10] e a ACC/AHA/HRS 2015 [9]); as diretrizes ESC publicadas em 2026 (insuficiência cardíaca, doença renal, reabilitação) não alteram critérios eletrocardiográficos abordados aqui.</li>
<li><b>SBC:</b> a diretriz de laudos eletrocardiográficos de 2022 [1] permanece a referência nacional vigente para os critérios de laudo; não foi localizada atualização posterior. Para a dor torácica na emergência, foi incorporada a diretriz brasileira de 2025 [56].</li>
<li><b>Limitações:</b> o acesso integral a alguns documentos foi parcial (resumos, páginas oficiais e metadados Crossref); onde houve dúvida, o texto descreve a recomendação de forma conservadora e indica a fonte.</li>
</ul></div>''')
    return "\n".join(out)


def write_files(dist):
    os.makedirs(dist, exist_ok=True)
    md = ["# Referências — MEDCORE Manual de Eletrocardiografia, Volume I", "",
          "Lista numerada na ordem de citação no manual. Coluna *Verificação*: Crossref = DOI conferido na API Crossref; Site oficial = conferido na página da sociedade; Editora = livro conferido em catálogo.", "",
          "| Nº | Autores / Sociedade | Título | Fonte | Ano | DOI / URL | Verificação | Observações |", "|---|---|---|---|---|---|---|---|"]
    for n, au, ti, src, soc, yr, doi, url, st, note in REFS:
        md.append(f"| {n} | {au} ({soc}) | {ti} | {src} | {yr} | {doi or url} | {st} | {note} |")
    open(os.path.join(dist, "Referencias_Medcore_ECG.md"), "w", encoding="utf-8").write("\n".join(md) + "\n")
    with open(os.path.join(dist, "Referencias_Medcore_ECG.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["numero", "autores", "titulo", "fonte", "sociedade", "ano", "doi", "url", "verificacao", "observacoes"])
        for r in REFS:
            w.writerow(r)


if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    open(os.path.join(here, "content", "12_referencias.html"), "w", encoding="utf-8").write(html_chapter())
    write_files(os.path.join(here, "..", "dist"))
    print("ok", len(REFS))
