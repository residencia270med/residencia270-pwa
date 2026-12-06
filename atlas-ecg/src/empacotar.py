"""Monta o ZIP final de entrega em dist/."""
import os
import zipfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
DIST = os.path.join(ROOT, "dist")
ZIP = os.path.join(DIST, "Medcore_Manual_ECG_Vol1.zip")
TOP = "Medcore_Manual_ECG_Vol1"

with zipfile.ZipFile(ZIP, "w", zipfile.ZIP_DEFLATED) as z:
    for f in ("Medcore_Manual_de_Eletrocardiografia_Vol1.pdf", "Referencias_Medcore_ECG.md", "Referencias_Medcore_ECG.csv",
              "Relatorio_Qualidade_Medcore_ECG.md", "Relatorio_Qualidade_Medcore_ECG.pdf"):
        z.write(os.path.join(DIST, f), f"{TOP}/{f}")
    z.write(os.path.join(ROOT, "docs", "CHANGELOG_VOL1_2a_RODADA.md"), f"{TOP}/CHANGELOG_VOL1_2a_RODADA.md")
    z.write(os.path.join(ROOT, "README.md"), f"{TOP}/fonte_editavel/README.md")
    for base, sub in ((os.path.join(ROOT, "src"), "src"), (os.path.join(ROOT, "build", "fig"), "figuras_svg"),
                      (os.path.join(ROOT, "data", "ptbxl"), "data/ptbxl")):
        for dp, dn, fn in os.walk(base):
            dn[:] = [d for d in dn if d != "__pycache__"]
            for f in fn:
                if f.endswith(".pyc"):
                    continue
                p = os.path.join(dp, f)
                z.write(p, f"{TOP}/fonte_editavel/{sub}/{os.path.relpath(p, base)}")
    z.write(os.path.join(ROOT, "build", "validacao_figuras.json"), f"{TOP}/fonte_editavel/validacao_figuras.json")
print(ZIP, f"{os.path.getsize(ZIP)/1e6:.1f} MB")
