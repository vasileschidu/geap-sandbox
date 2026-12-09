#!/usr/bin/env python3
"""Demo files for the editable-grid import (US-432…435, grid-imp-v1).

Writes REAL .xlsx files (hand-built SpreadsheetML in a zip — no openpyxl) and .csv files into
assets/demo/grid-import/. The prototype reads them with its own browser reader (js/grid-import.js),
so the demo states run the same code path as a file the user drops.

  silva.xlsx   = „Autorizație_ÎS_ÎS_Silva_Centru__Ungheni_PP_30_01_v2.xlsx” replica (US-435 AC-04…AC-07, AC-11/12):
                 header row 1 (real headers, Nr.Crt. + 10 grid columns, no header over L / M; synthetic values), 215 data rows 2–216, row 172 has a formula
                 in M, row 217 „Total ÎS ÎS Silva - Centru, Ungheni:” with SUM formulas.
  soroca.xlsx  = „Autorizație_ÎS_ÎS_Soroca_diverse_2025_21_11_2025.xlsx” replica (AC-08/09/12): 44 rows, total row 46,
                 formatted empty rows 47–74.
  titlu.xlsx   = a hidden first sheet + a visible sheet with a title above the header (header in row 4) (US-433 AC-07/08).
  conducatori.csv / conducatori-en.csv / piste-erori.csv / piste-win1250.csv / fara-antet.csv / gol.csv (FO, service 118).
Run: python3 tools/grid-import/make-fixtures.py
"""
import os, zipfile
from xml.sax.saxutils import escape

OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "demo", "grid-import")
os.makedirs(OUT, exist_ok=True)

def col_letter(i):
    s = ""
    i += 1
    while i:
        i, r = divmod(i - 1, 26)
        s = chr(65 + r) + s
    return s

# styles: 0 general · 1 "0.0" (custom 164) · 2 "0.00" (builtin 2) · 3 bordered empty (formatted, no value)
STYLES = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="1"><numFmt numFmtId="164" formatCode="0.0"/></numFmts>
<fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="2"><border/><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="2" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/></cellXfs>
</styleSheet>"""

def cell_xml(ref, cell):
    """cell = None | str | int/float | dict(v=…, f=…, s=…)"""
    if cell is None:
        return ""
    if not isinstance(cell, dict):
        cell = {"v": cell}
    v, f, s = cell.get("v"), cell.get("f"), cell.get("s", 0)
    sa = f' s="{s}"' if s else ""
    if v is None and not f:
        return f'<c r="{ref}"{sa}/>'
    if isinstance(v, str):
        if f:
            return f'<c r="{ref}"{sa} t="str"><f>{escape(f)}</f><v>{escape(v)}</v></c>'
        return f'<c r="{ref}"{sa} t="inlineStr"><is><t xml:space="preserve">{escape(v)}</t></is></c>'
    fx = f"<f>{escape(f)}</f>" if f else ""
    return f'<c r="{ref}"{sa}>{fx}<v>{repr(float(v)) if isinstance(v, float) else v}</v></c>'

def sheet_xml(rows):
    """rows = {row_number: [cells…]}"""
    out = []
    for r in sorted(rows):
        cells = "".join(cell_xml(f"{col_letter(i)}{r}", c) for i, c in enumerate(rows[r]))
        out.append(f'<row r="{r}">{cells}</row>')
    return ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
            '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'
            + "".join(out) + "</sheetData></worksheet>")

def write_xlsx(name, sheets):
    """sheets = [(sheet_name, hidden, rows)]"""
    path = os.path.join(OUT, name)
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
            '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            '<Default Extension="xml" ContentType="application/xml"/>'
            '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
            '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
            + "".join(f'<Override PartName="/xl/worksheets/sheet{i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' for i in range(len(sheets)))
            + "</Types>")
        z.writestr("_rels/.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>')
        z.writestr("xl/workbook.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
            '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'
            + "".join(f'<sheet name="{escape(n)}" sheetId="{i+1}"{" state=\"hidden\"" if h else ""} r:id="rId{i+1}"/>' for i, (n, h, _) in enumerate(sheets))
            + "</sheets></workbook>")
        z.writestr("xl/_rels/workbook.xml.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            + "".join(f'<Relationship Id="rId{i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet{i+1}.xml"/>' for i in range(len(sheets)))
            + f'<Relationship Id="rId{len(sheets)+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
            + "</Relationships>")
        z.writestr("xl/styles.xml", STYLES)
        for i, (_, _, rows) in enumerate(sheets):
            z.writestr(f"xl/worksheets/sheet{i+1}.xml", sheet_xml(rows))
    print("wrote", path)

HEAD = ["Nr.Crt.", "Nr. Parcelei", "Nr. Subparcelei", "Nr. Parchetului", "Suprafața (ha)", "Compoziția arboretului",
        "Consistența", "Vîrsta arboretului (ani)", "Natura produsului", "Tratament / Tipul tăierii",
        "Volumul masei lemnoase ce urmează a fi extrasă (m3)"]
SUBP = "ABCDEFGHIKLMNOPRS"
COMP = ["CA9CA1", "ST7FR2CA1", "FR6ST3PL1", "CA8ST2", "SC10", "PLA7ST3", "ST10", "CA6FR4"]
NATURA = ["Ocolul silvic Valea Mare principale", "Ocolul silvic Ungheni secundare", "Ocolul silvic Cornești igienă",
          "Produse accidentale I", "Ocolul silvic Pârlița conservare", "Produse secundare"]
TRAT = ["Tăieri progresive", "Tăieri de igienă", "Rărituri", "Curățiri", "Tăieri de Conservare", "Tăieri rase"]

def forest_rows(n, start_parcel, seed, *, extra_cols=True, fancy=None, formula_row=None):
    rows = {1: HEAD + ([None, None] if extra_cols else [])}
    area_sum = 0.0
    vol_sum = 0.0
    for i in range(n):
        r = i + 2
        k = (i * 7 + seed) % 97
        area = round(0.3 + (k % 23) * 0.15, 2)
        vol = round(12 + (k % 41) * 6.5, 1)
        area_sum += area
        vol_sum += vol
        parchet = None if i % 9 == 4 else f"{(i % 12) + 1}"
        row = [i + 1, start_parcel + i // 4, SUBP[i % len(SUBP)], parchet, {"v": area, "s": 2},
               COMP[k % len(COMP)], {"v": round(0.4 + (k % 5) * 0.1, 1)}, 40 + (k % 9) * 10,
               NATURA[k % len(NATURA)], TRAT[k % len(TRAT)], {"v": vol, "s": 1}]
        if extra_cols:
            row += ["verificat" if i % 15 == 0 else None, None]
        if fancy and r in fancy:
            for idx, value in fancy[r].items():
                row[idx] = value
        if formula_row == r:
            row[12] = {"v": round(vol * 1.1, 2), "f": f"K{r}*1.1"}
        rows[r] = row
    return rows, round(area_sum, 2), round(vol_sum, 1)

# ---- Silva: 215 data rows (2–216), total row 217
fancy = {2: {1: 5, 2: "H", 6: {"v": 0.6}, 8: "Ocolul silvic Valea Mare principale"},
         12: {9: "  Tăieri   de Conservare "}}
rows, a_sum, v_sum = forest_rows(215, 5, 3, fancy=fancy, formula_row=172)
# the real file: „Tratament <58 spaces> Tipul tăierii”; L has no header; only M172 carries a formula (SUM of the rows above)
rows[1][9] = "Tratament" + " " * 58 + "Tipul tăierii"
rows[172][12] = {"v": 11743, "f": "SUM(K2:K171)"}
for r in range(2, 217):
    if r != 172:
        rows[r][12] = None
rows[217] = ["Total ÎS ÎS Silva - Centru, Ungheni:", None, None, None, {"v": a_sum, "f": "SUM(E2:E216)", "s": 2},
             None, None, None, None, None, {"v": v_sum, "f": "SUM(K2:K216)", "s": 1}, None, None]
# used range down to row 531: bordered empty rows (print area 1:256) then plain empty cells
for r in range(218, 532):
    rows[r] = [{"v": None, "s": 3} for _ in range(11)] if r <= 256 else [{"v": None} for _ in range(11)]
write_xlsx("silva.xlsx", [("ÎS ÎS Silva - Centru, Unghen PP", False, rows)])
print("  silva sums", a_sum, v_sum)

# ---- Soroca: 44 data rows (2–45), total row 46, formatted empty rows 47–74 (no L / M columns)
fancy = {2: {9: " Lucrări  de igienizare"}}
rows, a_sum, v_sum = forest_rows(44, 12, 11, extra_cols=False, fancy=fancy)
rows[46] = ["Total ÎS Soroca:", None, None, None, {"v": a_sum, "f": "SUM(E2:E45)", "s": 2}, None, None, None, None,
            None, {"v": v_sum, "f": "SUM(K2:K45)", "s": 1}]
for r in range(47, 75):
    rows[r] = [{"v": None, "s": 3} for _ in range(11)]
write_xlsx("soroca.xlsx", [("Foaie1", False, rows)])
print("  soroca sums", a_sum, v_sum)

# ---- title above the header + a hidden first sheet
hidden, _, _ = forest_rows(3, 90, 5, extra_cols=False)
visible, _, _ = forest_rows(6, 30, 17, extra_cols=False)
shifted = {1: ["Lista parchetelor pentru anul 2026"], 2: ["ÎS Silva-Sud, Ocolul silvic Cimișlia"], 3: []}
for r, cells in visible.items():
    shifted[r + 3] = cells
write_xlsx("titlu.xlsx", [("Calcule", True, hidden), ("Parchete", False, shifted)])

def write_text(name, text, encoding="utf-8"):
    path = os.path.join(OUT, name)
    with open(path, "wb") as fh:
        fh.write(text.encode(encoding))
    print("wrote", path)

# ---- FO service 118: „Conducătorul responsabil și conducătorii nominalizați” (aliases: Funcția, Telefon, E-mail)
write_text("conducatori.csv", "﻿Funcția;Nume;Prenume;Telefon;E-mail\n"
    "Conducător responsabil;Rusu;Andrei;+373 22 525 100;andrei.rusu@aeroport.md\n"
    "Conducător operațiuni aerodrom;Ceban;Maria;+373 22 525 111;maria.ceban@aeroport.md\n"
    "Conducător   întreținere;Lungu;Victor;+373 22 525 122;victor.lungu@aeroport.md\n"
    ";;;;\n"
    "Conducător siguranță;Popa;Elena;+373 22 525 133;elena.popa@aeroport.md\n")
# English labels, comma separator, quoted values (US-433 AC-06 / AC-11)
write_text("conducatori-en.csv", "Position,Last name,First name,Phone,Email\n"
    "\"Accountable manager\",Rusu,Andrei,\"+373 22 525 100\",andrei.rusu@aeroport.md\n"
    "\"Aerodrome operations, deputy\",Ceban,Maria,\"+373 22 525 111\",maria.ceban@aeroport.md\n")
# „Distanțe declarate” with mistakes (US-434: number, list, Da/Nu, required, duplicate key not set → 13 errors)
lines = ["Pistă;TORA;TODA;ASDA;LDA;PCN;Balizaj de apropiere;Tipul de apropiere;RVR minim;Platformă de întoarcere pistă"]
data = [
    ["08", "3 590", "3 590", "3 590", "3 590", "59/F/A/X/T", "CAT I", "ILS CAT I", "550", "da"],
    ["26", "3.590,5", "3590", "3590", "3590", "", "CAT 4", "ILS", "550", "poate"],
    ["", "abc", "3590", "", "3590", "", "", "", "", ""],
    ["09", "1 200", "1 200", "1 200", "1 200", "", "Simplificat", "Vizuală", "-", "nu"],
    ["27", "1 200", "1200", "x", "1200", "", "Fără", "RNP", "", "x"],
    ["10", "", "", "", "", "", "", "", "", ""],
    ["28", "900", "900", "900", "900", "", "CAT II", "ILS CAT II", "300", "yes"],
]
for row in data:
    lines.append(";".join(row))
write_text("piste-erori.csv", "\n".join(lines) + "\n")
# the same table saved as „CSV (Windows)”, not UTF-8 (US-433 AC-05)
write_text("piste-win1250.csv", "Pistă;TORA;TODA;ASDA;LDA\n08;3590;3590;3590;3590\nŢărm;1;1;1;1\n", "cp1250")
# no recognisable header (US-433 AC-09) · header only (AC-21)
write_text("fara-antet.csv", "Coloana 1;Coloana 2;Coloana 3\nA;B;C\n")
write_text("gol.csv", "Funcția;Nume;Prenume;Telefon;E-mail\n;;;;\n")
