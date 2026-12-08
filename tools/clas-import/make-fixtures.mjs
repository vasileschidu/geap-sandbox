/* US-436 demo fixtures for the classifier value import (cls-imp-* states): real .xlsx files (minimal OOXML zip,
   deflate) + CSV twins. Run: node tools/clas-import/make-fixtures.mjs → data/classifiers/import-demo/ */
import { deflateRawSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../data/classifiers/import-demo");
mkdirSync(OUT, { recursive: true });

const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

function zip(files) {
  const locals = [], centrals = []; let offset = 0;
  for (const [name, text] of files) {
    const data = Buffer.from(text, "utf8"), comp = deflateRawSync(data), nameBuf = Buffer.from(name, "utf8"), crc = crc32(data);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(8, 8);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nameBuf.length, 26);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8); ch.writeUInt16LE(8, 10);
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(nameBuf.length, 28); ch.writeUInt32LE(offset, 42);
    locals.push(lh, nameBuf, comp); centrals.push(ch, nameBuf); offset += 30 + nameBuf.length + comp.length;
  }
  const cd = Buffer.concat(centrals), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const colName = (i) => { let s = ""; i += 1; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
const serial = (iso) => Math.round((Date.UTC(...iso.split("-").map((x, i) => (i === 1 ? x - 1 : +x))) - Date.UTC(1899, 11, 30)) / 86400000);
const D = (iso) => ({ date: iso });

/* sheets: [{ name, hidden, rows: { [rowNumber]: [cell…] } }]; a cell = string | number | { date } | null */
function xlsx(sheets) {
  const strings = [], idx = new Map();
  const si = (s) => { if (!idx.has(s)) { idx.set(s, strings.length); strings.push(s); } return idx.get(s); };
  const sheetXml = (sh) => {
    const rows = Object.entries(sh.rows).map(([r, cells]) => `<row r="${r}">${cells.map((v, i) => {
      if (v == null || v === "") return "";
      const ref = `${colName(i)}${r}`;
      if (typeof v === "number") return `<c r="${ref}"><v>${v}</v></c>`;
      if (v.date) return `<c r="${ref}" s="1"><v>${serial(v.date)}</v></c>`;
      return `<c r="${ref}" t="s"><v>${si(v)}</v></c>`;
    }).join("")}</row>`).join("");
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows}</sheetData></worksheet>`;
  };
  const sheetFiles = sheets.map((sh, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(sh)]);
  return zip([
    ["[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ["_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((sh, i) => `<sheet name="${esc(sh.name)}" sheetId="${i + 1}"${sh.hidden ? ' state="hidden"' : ""} r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/><Relationship Id="rId${sheets.length + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd.mm.yyyy"/></numFmts><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="164" applyNumberFormat="1"/></cellXfs></styleSheet>`],
    ...sheetFiles,
    ["xl/sharedStrings.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${strings.length}" uniqueCount="${strings.length}">${strings.map((s) => `<si><t xml:space="preserve">${esc(s)}</t></si>`).join("")}</sst>`]
  ]);
}

const HEAD = ["ID", "Denumire RO", "Denumire RU", "Denumire EN", "Activ", "Activ de la", "Activ până la", "Culoare afișare", "Stare finală"];
/* 3 created (suspendat, retras, contestat) · 3 updated (depus, inExaminare, arhivat) · 1 inactivated (arhivat) */
const DATA = [
  ["depus", "Depusă", "Подана", "Submitted", "Activ", "2026-01-01", "", "info", "Nu"],
  ["inExaminare", "În examinare", "На рассмотрении", "Under review", "Activ", "2026-01-01", "", "info", "Nu"],
  ["suspendat", "Suspendat", "Приостановлено", "Suspended", "Activ", "2027-01-01", "", "warn", "Nu"],
  ["retras", "Retras de solicitant", "Отозвано заявителем", "Withdrawn", "Activ", "2027-01-01", "", "neutral", "Da"],
  ["contestat", "Contestat", "Оспорено", "Appealed", "Activ", "2027-01-01", "", "warn", "Nu"],
  ["arhivat", "Arhivat", "Архивировано", "Archived", "Inactiv", "2026-01-01", "2026-12-31", "neutral", "Da"]
];
const asCells = (row) => row.map((v, i) => (i === 5 || i === 6) && v ? D(v) : v);

/* 1 · the good workbook: hidden sheet first, title above the header (row 3), blank rows, a total row, a later sheet */
writeFileSync(path.join(OUT, "statusuri-dosar.xlsx"), xlsx([
  { name: "Instrucțiuni", hidden: true, rows: { 1: ["Completează foaia „Valori”. Nu modifica antetul."], 2: ["ID", "Denumire RO"], 3: ["exemplu", "Exemplu"] } },
  { name: "Valori", rows: { 1: ["Statusuri de dosar — lista ANSP, decembrie 2026"], 3: HEAD, 4: asCells(DATA[0]), 5: asCells(DATA[1]), 6: asCells(DATA[2]), 8: asCells(DATA[3]), 9: asCells(DATA[4]), 10: asCells(DATA[5]), 12: ["Total", "6 statusuri"] } },
  { name: "Arhivă 2025", rows: { 1: HEAD, 2: ["vechi", "Status vechi", "", "", "Inactiv", D("2025-01-01")] } }
]));
/* 1b · the CSV twin (same data, AC-08) */
const csvDate = (iso) => (iso ? iso.split("-").reverse().join(".") : "");
writeFileSync(path.join(OUT, "statusuri-dosar.csv"), `﻿${[HEAD, ...DATA.map((r) => r.map((v, i) => (i === 5 || i === 6 ? csvDate(v) : v)))].map((r) => r.join(";")).join("\r\n")}\r\n`);

/* 2 · other header names → manual mapping (Cod, Stare, Data început are not field names) */
writeFileSync(path.join(OUT, "statusuri-alt-antet.xlsx"), xlsx([
  { name: "Foaie1", rows: { 1: ["Cod", "Denumire RO", "Denumire RU", "Denumire EN", "Stare", "Data început", "Culoare afișare"], 2: ["suspendat", "Suspendat", "Приостановлено", "Suspended", "Activ", D("2027-01-01"), "warn"], 3: ["retras", "Retras de solicitant", "Отозвано заявителем", "Withdrawn", "Activ", D("2027-01-01"), "neutral"], 4: ["contestat", "Contestat", "Оспорено", "Appealed", "Activ", D("2027-01-01"), "warn"] } }
]));

/* 3 · 13 row errors (10 shown + „și încă 3”) */
const LONG = "Status cu o denumire foarte lungă ".repeat(7).trim();
writeFileSync(path.join(OUT, "statusuri-erori.xlsx"), xlsx([
  { name: "Valori", rows: {
    1: HEAD,
    2: ["", "Fără cod", "", "", "Activ", D("2027-01-01")],
    3: ["suspendat", "Suspendat", "", "", "Activ", D("2027-01-01")],
    4: ["suspendat", "Suspendat (copie)", "", "", "Activ", D("2027-01-01")],
    5: ["retras", "", "", "", "Activ", D("2027-01-01")],
    6: ["contestat", "Contestat", "", "", "Da", D("2027-01-01")],
    7: ["redeschis", "Redeschis", "", "", "Activ", "31.02.2027"],
    8: ["expirat", "Expirat", "", "", "Activ", D("2027-03-01"), D("2027-01-01")],
    9: ["lung", LONG, "", "", "Activ", D("2027-01-01")],
    10: ["revocat", "Revocat", "", "", "", D("2027-01-01")],
    11: ["anulat", "Anulat", "", "", "activ?", D("2027-01-01")],
    12: ["prelungit", "Prelungit", "", "", "Activ", "ieri"],
    13: ["suspendat", "Suspendat (a treia)", "", "", "Activ", D("2027-01-01")],
    14: ["restabilit", "Restabilit", "", "", "Activ", ""],
    15: ["corectat", "Corectat", "", "", "Activ", D("2027-05-01"), D("2027-04-30")]
  } }
]));

/* 4 · header only → „Fișierul nu conține rânduri de date.” */
writeFileSync(path.join(OUT, "statusuri-gol.xlsx"), xlsx([{ name: "Valori", rows: { 1: ["Statusuri de dosar"], 2: HEAD, 4: ["Total", "0"] } }]));

/* 5 · 5001 data rows → the 5000-row limit */
const big = { 1: HEAD };
for (let i = 1; i <= 5001; i++) big[i + 1] = [`s${i}`, `Status ${i}`, "", "", "Activ", D("2027-01-01")];
writeFileSync(path.join(OUT, "statusuri-5001.xlsx"), xlsx([{ name: "Valori", rows: big }]));

/* 6 · password protected (an encrypted OOXML file is an OLE compound file, not a zip) and damaged (cut zip) */
writeFileSync(path.join(OUT, "statusuri-protejat.xlsx"), Buffer.concat([Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]), Buffer.alloc(4088, 0x20)]));
writeFileSync(path.join(OUT, "statusuri-deteriorat.xlsx"), xlsx([{ name: "Valori", rows: { 1: HEAD } }]).subarray(0, 300));

/* 7 · CSV saved in Windows-1250 (ș = 0xBA, ț = 0xFE) → not UTF-8 */
writeFileSync(path.join(OUT, "statusuri-ansi.csv"), Buffer.from("ID;Denumire RO;Activ;Activ de la\r\nsuspendat;Suspendat \xBAi \xFEinut;Activ;01.01.2027\r\n", "latin1"));
console.log("fixtures →", OUT);
