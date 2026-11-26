# Gör om den granskade frågefilen (Privat/August FC/Frågor att granska.md) till fragor.js.
# Kör: python3 verktyg/bygg-fragor.py "<sökväg till md-filen>" fragor.js
# Raderna ser ut så här:  12. Fråga? → ✅ rätt svar · ❌ fel 1, fel 2 (nivå)
import json, re, sys
src, ut = sys.argv[1], sys.argv[2]
AMNEN = {"Kroppen": "kroppen", "Fotboll": "fotboll", "Världen": "varlden"}
PREFIX = {"kroppen": "k", "fotboll": "f", "varlden": "v"}
FLAGGA = re.compile(r"[\U0001F1E6-\U0001F1FF]{2}")
rad_re = re.compile(r"^(\d+)\. (.+?) → ✅ (.+?) · ❌ (.+) \((\d)\)\s*$")
fragor = {k: [] for k in PREFIX}
amne = None
for rad in open(src, encoding="utf-8"):
    rad = rad.rstrip("\n")
    if rad.startswith("## "):
        amne = next((v for k, v in AMNEN.items() if k in rad), None)
        continue
    m = rad_re.match(rad)
    if not m or not amne:
        if re.match(r"^\d+\. ", rad): sys.exit("Kunde inte läsa raden: " + rad)
        continue
    nr, q, ratt, fel, niva = m.groups()
    fel = [f.strip() for f in (fel.split(" / ") if " / " in fel else fel.split(", "))]
    if len(fel) != 2: sys.exit("Inte två fel svar: " + rad)
    ratt = ratt.strip()
    if ratt == "Brasilien (5)": ratt = "Brasilien"  # siffran avslöjar svaret
    f = {"id": PREFIX[amne] + nr, "q": q.strip(), "ratt": ratt, "fel": fel, "niva": int(niva)}
    fl = FLAGGA.search(q)
    if fl:
        f["flagga"] = fl.group(0)
        f["q"] = FLAGGA.sub("", q).replace("flaggan ?", "flaggan?").replace("  ", " ").strip()
    fragor[amne].append(f)
for k, v in fragor.items():
    ids = [f["id"] for f in v]
    if len(ids) != len(set(ids)): sys.exit("Dubbla nummer i " + k)
with open(ut, "w", encoding="utf-8") as fil:
    fil.write("// Quizfrågorna i August FC. SKAPAD AV verktyg/bygg-fragor.py ur den granskade frågefilen. Ändra i frågefilen, inte här.\n")
    fil.write("(function (root) {\n  root.FRAGOR = " + json.dumps(fragor, ensure_ascii=False, indent=1) + ";\n})(typeof window !== \"undefined\" ? window : globalThis);\n")
print({k: len(v) for k, v in fragor.items()})
