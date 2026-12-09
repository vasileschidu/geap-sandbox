/* Import din Excel / CSV în grila editabilă (grid-imp-v1, 2026-12-08) — Azure US-432 (98440) · US-433 (98441) ·
   US-434 (98442) · US-435 (98443). components.md › „Grid import (Excel / CSV)”.

   ONE dialog for every editable grid that has the import enabled in the Form Designer (`def.import`, js/form-builder.js
   gridFo): FO request form, BO dossier act project (case drawer), builder Previzualizare. js/fo-grid.js draws the
   „Importă din Excel/CSV” button above the rows and calls GEAPGridImport.open(ctl, opener); the rows go back through
   ctl.importRows(rows, mode) — the same row shape as rows typed by hand.

   The dialog = library modal (`.modal-overlay > .modal.modal--md`, created here once) swapping its content (never a
   second dialog — the replace confirmation is a step of the same dialog):
     upload   [Mod import, only when the grid has saved rows] · the FO picker drop zone (`.e-permits-fo-doc-modal__drop`)
              + captions · grey note „Antetele așteptate”
     reading  the upload picker's document card `is-uploading` „Se verifică…” (US-433 AC-23)
     error    the document card `is-error` + the FO field error under it (AC-02…05, 09, 21, 22); × = another file
     ready    the document card (size · sheet · header row · rows) + „Corespondența coloanelor” (collapsed „N din N coloane ale
              grilei recunoscute” when every required grid column is matched — AC-04/18, unknown file columns = „Nu se folosește”
              quietly (AC-06); else the table file column → grid column select, AC-17 / AC-19) · footer Anulează · Verifică · Importă (aria-disabled until a clean check)
     checked  + the result: success „Gata de import: N rânduri” · ignored total rows · warnings / the error notice with the
              first 10 errors „Rândul r, coloana „c”: …” + „încă N erori” (US-434 AC-19…21)
     confirm  „Cele N rânduri existente vor fi înlocuite cu M rânduri din fișier. Continui?” (AC-24) — Anulează = back
   The file is read in the browser (real .csv + .xlsx reader below: zip central directory + DecompressionStream, sheets,
   shared strings, styles → number formats, formulas) and never stored. Copy speaks „tu” (project rule): the AC texts
   „Verificați / Salvați-l / Folosiți / Indicați / Completați / Continuați” read „Verifică / Salvează-l / Folosește /
   Indică / Completează / Continui”.

   Demo: assets/demo/grid-import/* (tools/grid-import/make-fixtures.py) through GEAPGridImport.demo(ctl, step). */
(function () {
  const MAX_BYTES = 10 * 1024 * 1024;
  const MAX_ROWS = 5000;
  const HEADER_SCAN = 20;
  const ERRORS_SHOWN = 10;
  /* columns a file cannot fill (US-432 assumptions): address, file / MDocs, person / company looked up in a registry,
     contact, subdivision, nested grid / sub-form, period; content-only parts have no value at all */
  const NOT_IMPORTABLE = ["address", "cascade-address", "address-pattern", "file", "mdocs", "idnp", "idno", "contact", "contact-person", "subdivision", "grid", "subform", "period", "hidden", "calc"];
  const NO_VALUE = ["info", "callout", "separator"];
  const TOTAL_FORMULA = /\b(SUM|SUBTOTAL|AVERAGE|COUNT|MIN|MAX)\s*\(/i;

  const esc = (value) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const icon = (id, size = 20) => `<svg class="icon" width="${size}" height="${size}" aria-hidden="true"><use href="assets/icons/sprite.svg#${id}"></use></svg>`;
  const ui = () => window.GEAPUi || {};
  const isDemo = () => Boolean(document.documentElement.dataset.demoLink);
  const plural = (n, one, many) => `${n} ${n === 1 ? one : n % 100 === 0 || n % 100 >= 20 ? `de ${many}` : many}`;
  const quoteList = (list) => list.map((text) => `„${text}”`).join(", ");
  const sizeLabel = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
  const lcFirst = (text) => { const t = String(text || "").trim(); return t ? t[0].toLocaleLowerCase("ro") + t.slice(1) : t; };
  const dot = (text) => (/[.!?]$/.test(text) ? text : `${text}.`);
  const fill = (text, ...vars) => String(text).replace(/\{(\d)\}/g, (all, i) => (vars[i] != null ? vars[i] : all));

  /* ================================================================== names: one comparison rule (US-432 / US-433 AC-10)
     case, diacritics, „â” = „î”, punctuation and repeated spaces never matter */
  const norm = (text) => String(text ?? "").replace(/[îÎâÂ]/g, "a").normalize("NFD").replace(/[̀-ͯ]/g, "").toLocaleLowerCase("ro").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  /* „Denumiri alternative pentru import”: one per line or separated by „;”; ends trimmed, empty lines dropped (US-432 AC-07) */
  const parseAliases = (text) => (Array.isArray(text) ? text : String(text || "").split(/[\n;]/)).map((item) => String(item).trim()).filter(Boolean);
  const isImportable = (col) => !NOT_IMPORTABLE.includes(col?.type) && !NO_VALUE.includes(col?.type);
  /* every name a header may use for a column: Field key, the label in RO / RU / EN, the alternative names */
  const namesOf = (col) => [col.key, col.label, ...(col.labels ? Object.values(col.labels) : []), ...parseAliases(col.aliases)].map(norm).filter(Boolean);

  /* ================================================================== reading a file */
  const extOf = (name) => (String(name || "").match(/\.([a-z0-9]+)$/i)?.[1] || "").toLowerCase();
  async function readFile(file) {
    const ext = extOf(file.name);
    if (!["xlsx", "csv"].includes(ext)) return { error: "Sunt acceptate doar fișiere .xlsx și .csv." };
    if (file.size > MAX_BYTES) return { error: "Fișierul depășește 10 MB." };
    const buffer = await file.arrayBuffer();
    if (ext === "csv") {
      let text;
      try { text = new TextDecoder("utf-8", { fatal: true }).decode(buffer); } catch { return { error: "Fișierul CSV nu este în codificarea UTF-8. Salvează-l ca „CSV UTF-8”." }; }
      return { book: readCsv(text.replace(/^﻿/, "")) };
    }
    try { return { book: await readXlsx(buffer) }; } catch { return { error: "Fișierul nu poate fi citit. Verifică să nu fie protejat cu parolă sau deteriorat." }; }
  }

  /* CSV (UTF-8): the separator „;” or „,” is the one that splits the first lines most evenly (US-433 AC-06); quotes per RFC 4180 */
  function splitCsv(text, sep) {
    const rows = [];
    let row = [];
    let cell = "";
    let quoted = false;
    for (let i = 0; i < text.length; i += 1) {
      const c = text[i];
      if (quoted) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i += 1; } else if (c === '"') quoted = false; else cell += c;
      } else if (c === '"') quoted = true;
      else if (c === sep) { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i += 1;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else cell += c;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  function readCsv(text) {
    const sample = text.split(/\r?\n/).filter((line) => line.trim()).slice(0, 20).join("\n");
    const score = (sep) => { const counts = splitCsv(sample, sep).map((row) => row.length); return counts.length ? Math.min(...counts) * 10 - (Math.max(...counts) - Math.min(...counts)) : 0; };
    const sep = score(";") >= score(",") && score(";") > 10 ? ";" : ",";
    const rows = splitCsv(text, sep).map((cells, i) => ({ r: i + 1, cells: cells.map((v) => (v === "" ? null : { v, t: "s" })) }));
    return { kind: "csv", sep, sheets: [{ name: "", hidden: false, rows }] };
  }

  /* XLSX: the zip's central directory → the parts we need, inflated with the browser's DecompressionStream */
  async function unzip(buffer) {
    const view = new DataView(buffer);
    let eocd = -1;
    for (let i = buffer.byteLength - 22; i >= Math.max(0, buffer.byteLength - 65557); i -= 1) if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error("not a zip");
    const count = view.getUint16(eocd + 10, true);
    let at = view.getUint32(eocd + 16, true);
    const files = new Map();
    const decoder = new TextDecoder();
    for (let n = 0; n < count; n += 1) {
      if (view.getUint32(at, true) !== 0x02014b50) throw new Error("bad directory");
      const method = view.getUint16(at + 10, true);
      const size = view.getUint32(at + 20, true);
      const nameLength = view.getUint16(at + 28, true);
      const extra = view.getUint16(at + 30, true);
      const comment = view.getUint16(at + 32, true);
      const local = view.getUint32(at + 42, true);
      const name = decoder.decode(new Uint8Array(buffer, at + 46, nameLength));
      files.set(name, { method, size, local });
      at += 46 + nameLength + extra + comment;
    }
    return {
      has: (name) => files.has(name),
      async text(name) {
        const entry = files.get(name);
        if (!entry) return "";
        const start = entry.local + 30 + view.getUint16(entry.local + 26, true) + view.getUint16(entry.local + 28, true);
        const raw = new Uint8Array(buffer, start, entry.size);
        if (entry.method === 0) return decoder.decode(raw);
        if (entry.method !== 8) throw new Error("compression");
        const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
        return new Response(stream).text();
      },
    };
  }
  const xml = (text) => { const doc = new DOMParser().parseFromString(text, "application/xml"); if (doc.querySelector("parsererror")) throw new Error("xml"); return doc; };
  const tags = (node, name) => [...node.getElementsByTagName(name)];
  const BUILTIN_FORMATS = { 1: "0", 2: "0.00", 3: "#,##0", 4: "#,##0.00", 9: "0%", 10: "0.00%", 14: "dd.mm.yyyy", 15: "d-mmm-yy", 16: "d-mmm", 17: "mmm-yy", 22: "m/d/yy h:mm" };
  const isDateFormat = (code) => /^(1[4-9]|2[0-2]|4[5-7])$/.test(String(code?.id)) || /[dy]/i.test(String(code?.code || "").replace(/"[^"]*"|\[[^\]]*\]/g, ""));
  const colIndex = (ref) => { const letters = String(ref).match(/^[A-Z]+/)?.[0] || "A"; return [...letters].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1; };
  async function readXlsx(buffer) {
    const zip = await unzip(buffer);
    if (!zip.has("xl/workbook.xml")) throw new Error("not a workbook");
    const book = xml(await zip.text("xl/workbook.xml"));
    const rels = zip.has("xl/_rels/workbook.xml.rels") ? xml(await zip.text("xl/_rels/workbook.xml.rels")) : null;
    const targets = new Map((rels ? tags(rels, "Relationship") : []).map((rel) => [rel.getAttribute("Id"), rel.getAttribute("Target")]));
    const shared = zip.has("xl/sharedStrings.xml") ? tags(xml(await zip.text("xl/sharedStrings.xml")), "si").map((si) => tags(si, "t").map((t) => t.textContent).join("")) : [];
    let formats = [];
    if (zip.has("xl/styles.xml")) {
      const styles = xml(await zip.text("xl/styles.xml"));
      const custom = new Map(tags(styles, "numFmt").map((f) => [f.getAttribute("numFmtId"), f.getAttribute("formatCode")]));
      const xfs = tags(styles, "cellXfs")[0];
      formats = xfs ? tags(xfs, "xf").map((xf) => { const id = xf.getAttribute("numFmtId") || "0"; return { id, code: custom.get(id) || BUILTIN_FORMATS[id] || "" }; }) : [];
    }
    const sheets = [];
    for (const sheet of tags(book, "sheet")) {
      const target = targets.get(sheet.getAttribute("r:id")) || "";
      const path = target.startsWith("/") ? target.slice(1) : `xl/${target.replace(/^\.\//, "")}`;
      if (!zip.has(path)) continue;
      const doc = xml(await zip.text(path));
      const rows = tags(doc, "row").map((rowNode) => {
        const cells = [];
        tags(rowNode, "c").forEach((c) => {
          const i = colIndex(c.getAttribute("r") || "A1");
          const type = c.getAttribute("t") || "n";
          const f = c.getElementsByTagName("f")[0]?.textContent || null;
          const raw = c.getElementsByTagName("v")[0]?.textContent;
          const fmt = formats[Number(c.getAttribute("s") || 0)] || null;
          let cell = null;
          if (type === "s") cell = { v: shared[Number(raw)] ?? "", t: "s" };
          else if (type === "inlineStr") cell = { v: tags(c, "t").map((t) => t.textContent).join(""), t: "s" };
          else if (type === "str") cell = { v: raw ?? "", t: "s" };
          else if (type === "b") cell = { v: raw === "1", t: "b" };
          else if (type === "e") cell = { v: raw ?? "#ERR", t: "s" };
          else if (type === "d") cell = { v: raw ?? "", t: "date" };
          else if (raw != null && raw !== "") cell = { v: Number(raw), t: isDateFormat(fmt) ? "serial" : "n", fmt: fmt?.code || "" };
          if (cell) cell.f = f;
          else if (f) cell = { v: null, t: "n", f };
          cells[i] = cell;
        });
        return { r: Number(rowNode.getAttribute("r")) || 0, cells };
      });
      sheets.push({ name: sheet.getAttribute("name") || "", hidden: ["hidden", "veryHidden"].includes(sheet.getAttribute("state")), rows });
    }
    return { kind: "xlsx", sheets };
  }

  /* ================================================================== recognising the table (US-433) */
  const letter = (i) => { let s = ""; let n = i + 1; while (n) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); } return s; };
  const blank = (cell) => !cell || cell.v == null || (typeof cell.v === "string" && !cell.v.trim());
  const headerText = (cell) => (blank(cell) ? "" : String(cell.v).replace(/\s+/g, " ").trim());
  function columnsOf(def) {
    const all = (def.columns || []).filter((col) => !NO_VALUE.includes(col.type));
    return { all, importable: all.filter(isImportable), manual: all.filter((col) => !isImportable(col)) };
  }
  function matchHeader(text, cols, taken) {
    const n = norm(text);
    if (!n) return null;
    return cols.find((col) => !taken.has(col.key) && namesOf(col).includes(n)) || null;
  }
  /* the first visible sheet whose first 20 rows hold a header row: ≥ half of the grid's columns + every required one */
  function recognise(book, def) {
    const { importable } = columnsOf(def);
    const required = importable.filter((col) => col.required);
    const need = Math.max(1, Math.ceil(importable.length / 2));
    for (const sheet of book.sheets.filter((item) => !item.hidden)) {
      for (const row of sheet.rows.filter((item) => item.r >= 1 && item.r <= HEADER_SCAN)) {
        const taken = new Set();
        const hits = [];
        row.cells.forEach((cell, i) => {
          const col = matchHeader(headerText(cell), importable, taken);
          if (col) { taken.add(col.key); hits.push([i, col.key]); }
        });
        if (hits.length < need || !required.every((col) => taken.has(col.key))) continue;
        const dataRows = sheet.rows.filter((item) => item.r > row.r);
        const width = Math.max(row.cells.length, ...dataRows.map((item) => item.cells.length));
        const map = new Map(hits);
        const cols = [];
        for (let i = 0; i < width; i += 1) {
          const header = headerText(row.cells[i]);
          const hasData = dataRows.some((item) => !blank(item.cells[i]));
          if (header || hasData) cols.push({ index: i, letter: letter(i), header, hasData, key: map.get(i) || "" });
        }
        return { sheet, headerRow: row.r, cols };
      }
    }
    return null;
  }
  /* rows to import with the current correspondence: empty rows dropped silently (AC-15), total rows ignored (AC-13 /
     AC-16 — a formula only in an unused column is an ordinary row, AC-14) */
  function rowsOf(rec) {
    const used = rec.cols.filter((col) => col.key);
    const data = [];
    const ignored = [];
    rec.sheet.rows.filter((row) => row.r > rec.headerRow).forEach((row) => {
      if (used.every((col) => blank(row.cells[col.index]))) return;
      if (used.some((col) => TOTAL_FORMULA.test(row.cells[col.index]?.f || ""))) { ignored.push(row.r); return; }
      data.push(row);
    });
    return { data, ignored };
  }
  const limitOf = (def, mode, existing) => { const max = Number(def.rules?.max) || 0; return max ? Math.max(0, max - (mode === "append" ? existing : 0)) : MAX_ROWS; };

  /* ================================================================== values (US-434) */
  /* text: ends trimmed, repeated spaces → one, line breaks inside the cell kept (AC-14) */
  const cleanText = (text) => String(text).split(/\r?\n/).map((line) => line.replace(/[ \t ]+/g, " ").trim()).join("\n").trim();
  /* an Excel number in a text column reads as Excel with Romanian settings: 5 → „5”, 0.6 → „0,6”, 3 with „0.0” → „3,0” (AC-03) */
  function roNumber(value, fmt = "") {
    const fixed = String(fmt).match(/0\.(0+)/);
    if (fixed) return value.toFixed(fixed[1].length).replace(".", ",");
    if (Number.isInteger(value)) return String(value);
    return String(Number(value.toPrecision(15))).replace(".", ",");
  }
  const pad = (n) => String(n).padStart(2, "0");
  const realDate = (y, m, d) => { const date = new Date(Date.UTC(y, m - 1, d)); return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? `${y}-${pad(m)}-${pad(d)}` : ""; };
  const fromSerial = (serial) => { const date = new Date(Date.UTC(1899, 11, 30) + Math.round(serial) * 86400000); return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`; };
  const YES = ["da", "yes", "true", "1", "x", "да"];
  const NO = ["nu", "no", "false", "0", "нет", ""];
  const optionList = (col) => (col.meta?.length ? col.meta.map((m) => ({ label: m.label, code: m.code, id: m.id, names: [m.label, m.code, m.id, m.name, ...(m.labels ? Object.values(m.labels) : [])], parent: m.parent, off: m.isValid === false }))
    : col.radio?.length ? col.radio.map((o) => ({ label: o.label, code: o.value, names: [o.value, o.label] }))
      : (col.options || []).map((o) => (typeof o === "string" ? { label: o, names: [o] } : { label: o.label, code: o.code, names: [o.code, o.label], parent: o.parent })));

  /* one cell → { value } | { error } (the message without the „Rândul r, coloana …” prefix) */
  function convert(col, cell, values, ctl) {
    const empty = blank(cell);
    switch (col.type) {
      case "number":
      case "money": {
        if (empty) return { value: "" };
        let n;
        if (cell.t === "n" || cell.t === "serial") n = cell.v;
        else {
          const text = String(cell.v).replace(/[\s ]+/g, "");
          if (!/^-?\d+(?:[.,]\d+)?$/.test(text)) return { error: "nu este un număr." };
          n = Number(text.replace(",", "."));
        }
        return { value: String(n) };
      }
      case "date": {
        if (empty) return { value: "" };
        if (cell.t === "serial" || cell.t === "n") return { value: fromSerial(cell.v) };
        const text = String(cell.v).trim();
        const ro = text.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
        const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
        const value = ro ? realDate(Number(ro[3]), Number(ro[2]), Number(ro[1])) : iso ? realDate(Number(iso[1]), Number(iso[2]), Number(iso[3])) : "";
        return value ? { value } : { error: "data nu este recunoscută. Folosește formatul zz.ll.aaaa." };
      }
      case "checkbox": {
        const text = empty ? "" : cell.t === "b" ? (cell.v ? "true" : "false") : norm(cell.v);
        if (YES.includes(text)) return { value: true };
        if (NO.includes(text)) return { value: false };
        return { error: "valoarea trebuie să fie „da” sau „nu”." };
      }
      case "select":
      case "radio":
      case "segment":
      case "combobox":
      case "multiselect":
      case "checklist": {
        const multi = ["multiselect", "checklist"].includes(col.type);
        if (empty) return { value: multi ? [] : "" };
        let options = optionList(col).filter((o) => !o.off);
        /* cascade (AC-12 / AC-13): only the parent's values in this row (a column) or of the form field */
        if (col.parent) {
          const parent = ctl?.parentValue ? ctl.parentValue(col, values) : "";
          if (!parent && col.parent.kind !== "column") return { stop: fill("Completează mai întâi câmpul „{0}”.", col.parent.label || "") };
          options = parent ? options.filter((o) => !o.parent || o.parent === parent) : [];
        }
        const texts = multi ? String(cell.v).split(";").map((t) => t.trim()).filter(Boolean) : [cell.t === "n" ? roNumber(cell.v) : String(cell.v).trim()];
        const out = [];
        for (const text of texts) {
          const n = norm(text);
          const found = options.filter((o) => o.names.some((name) => name != null && norm(name) === n));
          if (found.length > 1) return { error: fill("valoarea „{0}” corespunde mai multor înregistrări. Indică codul.", text) };
          if (!found.length) return { error: fill("valoarea „{0}” nu există în clasificator.", text) };
          out.push(col.type === "combobox" ? found[0].code : ["radio", "segment"].includes(col.type) ? (found[0].code ?? found[0].label) : found[0].label);
        }
        return { value: multi ? out : out[0] };
      }
      default: {
        if (empty) return { value: "" };
        const text = cell.t === "n" ? roNumber(cell.v, cell.fmt) : cell.t === "serial" ? fromSerial(cell.v).split("-").reverse().join(".") : cell.t === "b" ? (cell.v ? "Da" : "Nu") : cleanText(cell.v);
        const max = Number(col.maxLength) || 0;
        if (max && text.length > max) return { error: fill("textul depășește {0} caractere.", max) };
        return { value: text };
      }
    }
  }

  /* „Verifică”: every row converted and checked with the manual rules; all or nothing (AC-18) */
  function verify(S) {
    const { def, ctl, rec } = S;
    const { importable, manual } = columnsOf(def);
    const byKey = new Map(rec.cols.filter((c) => c.key).map((c) => [c.key, c]));
    const missing = importable.filter((col) => col.required && !byKey.has(col.key));
    if (missing.length) return { missing: missing.map((col) => fill("Coloana obligatorie „{0}” nu a fost găsită în fișier.", col.label)) };
    const { data, ignored } = rowsOf(rec);
    const check = window.GEAPFoRepeat?.checkValue || (() => "");
    const errors = [];
    const rows = [];
    const keyCol = def.rules?.key ? importable.find((col) => col.key === def.rules.key) : null;
    const seen = new Map();
    if (keyCol && S.mode === "append") (ctl.savedValues?.() || []).forEach((values, i) => { const k = norm(values[keyCol.key]); if (k) seen.set(k, { grid: i + 1 }); });
    let stop = "";
    for (const row of data) {
      const values = {};
      for (const col of importable) {
        const source = byKey.get(col.key);
        const result = source ? convert(col, row.cells[source.index], values, ctl) : { value: col.type === "multiselect" ? [] : col.type === "checkbox" ? false : "" };
        if (result.stop) { stop = result.stop; break; }
        let message = result.error || "";
        if (!message) {
          values[col.key] = result.value;
          const manualMessage = check(col, result.value);
          if (manualMessage) message = dot(lcFirst(manualMessage));
        }
        if (!message && keyCol === col && result.value !== "" && result.value != null) {
          const k = norm(result.value);
          const first = seen.get(k);
          if (first) message = first.grid ? fill("valoarea se repetă în rândul {0} al grilei.", first.grid) : fill("valoarea se repetă în rândul {0}.", first.r);
          else seen.set(k, { r: row.r });
        }
        if (message) errors.push(`Rândul ${row.r}, coloana „${col.label}”: ${message}`);
      }
      if (stop) break;
      rows.push(values);
    }
    if (stop) return { stop };
    const warnings = [];
    if (manual.length) warnings.push(fill("Coloanele {0} nu se importă și se completează manual.", quoteList(manual.map((col) => col.label))));
    const unmapped = importable.filter((col) => !col.required && !byKey.has(col.key));
    if (unmapped.length) warnings.push(fill(unmapped.length === 1 ? "Coloana {0} nu are corespondent în fișier și rămâne goală." : "Coloanele {0} nu au corespondent în fișier și rămân goale.", quoteList(unmapped.map((col) => col.label))));
    return { rows: errors.length ? [] : rows, count: rows.length, errors, ignored, warnings };
  }

  /* ================================================================== the dialog */
  let S = null;
  let overlay = null;
  const MODES = [["replace", "Înlocuiește toate rândurile"], ["append", "Adaugă la rândurile existente"]];

  function modal() {
    if (overlay) return overlay;
    overlay = document.createElement("div");
    overlay.className = "modal-overlay e-permits-confirm-overlay e-permits-gimp";
    overlay.id = "grid-import-modal";
    overlay.setAttribute("aria-hidden", "true");
    overlay.innerHTML = `
      <div class="modal modal--md e-permits-passport__modal e-permits-case-modal" role="dialog" aria-modal="true" tabindex="-1" aria-labelledby="gimp-title" aria-describedby="gimp-subtitle">
        <button type="button" class="modal-close" aria-label="Închide" data-gimp-close><span class="d-inline-flex"><svg class="icon small" aria-hidden="true"><use href="assets/icons/sprite.svg#icon-cross-large"></use></svg></span></button>
        <div class="modal--header">
          <h2 class="modal--header-title" id="gimp-title">Importă din Excel/CSV</h2>
          <p class="e-permits-passport__modal-subtitle" id="gimp-subtitle" data-gimp-subtitle></p>
        </div>
        <div class="modal-content e-permits-gimp__body" data-gimp-body></div>
        <div class="modal--footer" data-gimp-footer></div>
        <p class="u-visually-hidden" role="status" aria-live="polite" data-gimp-live></p>
      </div>`;
    document.body.appendChild(overlay);
    overlay.addEventListener("click", onClick);
    overlay.addEventListener("change", onChange);
    ["dragenter", "dragover"].forEach((type) => overlay.addEventListener(type, (event) => {
      const zone = event.target.closest?.("[data-gimp-zone]");
      if (!zone) return;
      event.preventDefault();
      zone.classList.add("is-dragover");
    }));
    ["dragleave", "drop"].forEach((type) => overlay.addEventListener(type, (event) => {
      const zone = event.target.closest?.("[data-gimp-zone]");
      if (!zone) return;
      event.preventDefault();
      zone.classList.remove("is-dragover");
      const file = type === "drop" ? event.dataTransfer?.files?.[0] : null;
      if (file) take(file);
    }));
    /* Esc = Anulează everywhere (the confirm step: back to the result) — before the library handler closes */
    overlay.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !S) return;
      if (document.querySelector(".e-permits-fo-select.is-open")) return;
      event.preventDefault();
      event.stopPropagation();
      if (S.phase === "confirm") { S.phase = "checked"; render({ focus: "[data-gimp-import]" }); return; }
      close();
    });
    return overlay;
  }
  const live = (text) => { const node = overlay?.querySelector("[data-gimp-live]"); if (!node) return; node.textContent = ""; window.setTimeout(() => { node.textContent = text; }, 30); };

  function open(ctl, opener) {
    if (!ctl) return;
    const def = ctl.def || {};
    S = { ctl, def, opener: opener || document.activeElement, mode: "replace", phase: "upload", file: null, error: "", rec: null, result: null, mapOpen: false, token: 0 };
    modal();
    overlay.querySelector("[data-gimp-subtitle]").textContent = def.label || "";
    render();
    window.__modal?.open?.("#grid-import-modal");
    /* grid-imp-dlg-v2 (user 2026-12-09): the dialog itself takes the focus on open (as #clas-modal) — the drop zone and
       its link stay default until real keyboard focus; Tab goes on from the top */
    window.setTimeout(() => overlay.querySelector(".modal")?.focus({ preventScroll: true }), 40);
  }
  /* Închide / Anulează / Esc / the scrim: the grid stays as it was (US-434 AC-28); the file and the correspondence are lost */
  function close() {
    if (!overlay) return;
    window.__modal?.close?.("#grid-import-modal");
    const back = S?.opener;
    S = null;
    window.setTimeout(() => { if (back?.isConnected) back.focus({ preventScroll: true }); }, 0);
  }

  /* a new file always restarts the recognition (US-433 AC-24) */
  async function take(file) {
    if (!S) return;
    const token = (S.token += 1);
    Object.assign(S, { phase: "reading", file: { name: file.name, size: file.size }, error: "", rec: null, result: null, mapOpen: false });
    render();
    live("Se verifică fișierul…");
    const started = Date.now();
    const read = await readFile(file);
    /* the „Se verifică…” card stays readable a moment, as the FO upload */
    const wait = Math.max(0, 450 - (Date.now() - started));
    if (wait && !S?.hold) await new Promise((resolve) => window.setTimeout(resolve, wait));
    if (!S || token !== S.token || S.hold) return;
    if (read.error) return fail(read.error);
    const rec = recognise(read.book, S.def);
    if (!rec) {
      const names = columnsOf(S.def).importable.map((col) => col.label);
      return fail(fill("Nu am găsit tabelul. Primul rând al tabelului trebuie să conțină antetele: {0}.", names.join(", ")));
    }
    const { data } = rowsOf(rec);
    if (!data.length) return fail("Fișierul nu conține rânduri de date.");
    const limit = limitOf(S.def, S.mode, S.ctl.savedCount?.() || 0);
    if (data.length > limit) return fail(fill("Fișierul are {0} rânduri, iar grila permite cel mult {1}.", data.length, limit));
    S.rec = rec;
    S.phase = "ready";
    S.mapOpen = !allRecognised();
    render({ focus: "[data-gimp-verdict]" });
    live(`${recognisedText()}. Apasă Verifică.`);
  }
  function fail(message) {
    Object.assign(S, { phase: "error", error: message, rec: null });
    render({ focus: "[data-gimp-remove]" });
    live(message);
  }
  /* US-435 AC-04/06: only the GRID columns are counted; file columns that match nothing (Nr.Crt., unnamed L / M) are set to
     „Nu se folosește” quietly — the warning appears only while a required grid column has no file column (AC-19/20) */
  const allRecognised = () => { const used = new Set((S.rec?.cols || []).map((col) => col.key).filter(Boolean)); return columnsOf(S.def).importable.filter((col) => col.required).every((col) => used.has(col.key)); };
  const recognisedText = () => { const grid = columnsOf(S.def).importable; const used = new Set((S.rec?.cols || []).map((col) => col.key).filter(Boolean)); return `${grid.filter((col) => used.has(col.key)).length} din ${grid.length} coloane ale grilei recunoscute`; };

  /* gimp-verify-load-v1 (2026-12-09): „Verifică” is not instant — a simulated server wait 1000–1500 ms (the RAP rap-load-v1
     precedent): button = library .btn-primary.btn-loading + aria-busy, verdict = info „Se verifică N rânduri…”; changing the
     file / correspondence / mode cancels it. Demo links answer at 0 ms; ?gimpdelay=hold freezes, ?gimpdelay=<ms> sets it */
  const verifyDelay = () => {
    const param = new URLSearchParams(location.search).get("gimpdelay");
    if (param === "hold") return Infinity;
    if (param && !Number.isNaN(Number(param))) return Number(param);
    return isDemo() ? 0 : 1000 + Math.round(Math.random() * 500);
  };
  function startVerify() {
    if (!S?.rec || S.phase === "verifying") return;
    const ms = verifyDelay();
    if (!ms) { runVerify(); return; }
    S.vtoken = (S.vtoken || 0) + 1;
    const vtoken = S.vtoken;
    S.result = null;
    S.phase = "verifying";
    render({ focus: "[data-gimp-verify]" });
    live(`Se verifică ${plural(rowsOf(S.rec).data.length, "rând", "rânduri")}…`);
    if (ms === Infinity) return;
    window.setTimeout(() => { if (S && S.vtoken === vtoken && S.phase === "verifying") runVerify(); }, ms);
  }
  function runVerify() {
    if (!S?.rec) return;
    const result = verify(S);
    S.result = result;
    S.phase = "checked";
    if (result.missing) { S.mapOpen = true; render({ focus: "[data-gimp-verdict]" }); live(result.missing.join(" ")); return; }
    if (result.stop) { render({ focus: "[data-gimp-verdict]" }); live(result.stop); return; }
    render({ focus: "[data-gimp-verdict]" });
    live(result.errors.length ? `${plural(result.errors.length, "eroare", "erori")}. Niciun rând nu se importă.` : `Gata de import: ${plural(result.count, "rând", "rânduri")}.`);
  }
  const ready = () => Boolean(S?.result && !S.result.missing && !S.result.stop && !S.result.errors.length && S.result.count);
  function runImport() {
    if (!ready()) return;
    const existing = S.ctl.savedCount?.() || 0;
    if (S.mode === "replace" && existing && S.phase !== "confirm") { S.phase = "confirm"; render({ focus: "[data-gimp-confirm-cancel]" }); return; }
    const n = S.ctl.importRows(S.result.rows, existing ? S.mode : "replace");
    const ctl = S.ctl;
    close();
    const message = `Au fost importate ${plural(n, "rând", "rânduri")}.`;
    if (window.GEAPToast?.show) window.GEAPToast.show({ type: "success", message, duration: isDemo() ? 0 : 5000, key: "grid-import" });
    else ui().showShellToast?.(message, "success");
    window.setTimeout(() => ctl.root?.querySelector("[data-fo-grid-import]")?.focus({ preventScroll: true }), 30);
  }
  /* changing the file, the correspondence or the mode switches „Importă” off until a new check (US-434 AC-22) */
  const invalidate = () => { if (S.phase === "verifying") { S.vtoken = (S.vtoken || 0) + 1; S.phase = "ready"; } if (S.result) { S.result = null; S.phase = S.rec ? "ready" : S.phase; } };

  function onClick(event) {
    if (!S) return;
    const t = event.target;
    if (t === overlay || t.closest("[data-gimp-close]")) { close(); return; }
    if (t.closest("[data-gimp-choose]")) { event.preventDefault(); overlay.querySelector("[data-gimp-file]")?.click(); return; }
    if (t.closest("[data-gimp-remove]")) { S.token += 1; Object.assign(S, { phase: "upload", file: null, error: "", rec: null, result: null }); render({ focus: "[data-gimp-choose]" }); live("Fișierul a fost eliminat."); return; }
    const toggle = t.closest("[data-gimp-map-toggle]");
    if (toggle) {
      S.mapOpen = !S.mapOpen;
      toggle.setAttribute("aria-expanded", String(S.mapOpen));
      toggle.setAttribute("aria-label", `${S.mapOpen ? "Ascunde" : "Vezi"} corespondența: ${recognisedText()}`);
      overlay.querySelector("#gimp-map").hidden = !S.mapOpen;
      toggle.closest(".e-permits-gimp__map-box")?.classList.toggle("is-open", S.mapOpen);
      return;
    }
    const verifyButton = t.closest("[data-gimp-verify]");
    if (verifyButton) { if (verifyButton.getAttribute("aria-disabled") !== "true" && !verifyButton.hasAttribute("aria-busy")) startVerify(); return; }
    const importButton = t.closest("[data-gimp-import], [data-gimp-confirm-ok]");
    if (importButton) { if (importButton.getAttribute("aria-disabled") !== "true") runImport(); return; }
    if (t.closest("[data-gimp-confirm-cancel]")) { S.phase = "checked"; render({ focus: "[data-gimp-import]" }); }
  }
  function onChange(event) {
    if (!S) return;
    const el = event.target;
    if (el.matches("[data-gimp-file]") && el.files?.[0]) { const file = el.files[0]; el.value = ""; take(file); return; }
    if (el.matches("input[name='gimp-mode']")) { S.mode = el.value; invalidate(); render({ focus: `input[name='gimp-mode'][value='${el.value}']` }); return; }
    if (el.matches("select[data-gimp-map]")) {
      const col = S.rec?.cols.find((item) => String(item.index) === el.dataset.gimpMap);
      if (!col) return;
      const key = el.value;
      /* one file column ↔ one grid column (AC-19): the grid column leaves the row that had it */
      const other = key ? S.rec.cols.find((item) => item !== col && item.key === key) : null;
      if (other) other.key = "";
      col.key = key;
      invalidate();
      render({ focus: `#gimp-map-${col.index}` });
      live(other ? `„${labelOf(key)}” a fost mutată de la coloana ${other.letter}.` : key ? `Coloana ${col.letter} → „${labelOf(key)}”.` : `Coloana ${col.letter} nu se folosește.`);
    }
  }
  const labelOf = (key) => (S.def.columns || []).find((col) => col.key === key)?.label || key;

  /* ---- markup */
  const fileCard = (state) => {
    const f = S.file;
    const meta = state === "reading" ? [sizeLabel(f.size), "Se verifică…"]
      : state === "ready" ? [sizeLabel(f.size), ...(S.rec.sheet.name ? [`Foaia „${S.rec.sheet.name}”`] : []), `antetul în rândul ${S.rec.headerRow}`, plural(rowsOf(S.rec).data.length, "rând de date", "rânduri de date")]
        : [sizeLabel(f.size)];
    const lead = state === "reading"
      ? '<span class="e-permits-fo-lib-item__icon e-permits-fo-file-item__spinner" aria-hidden="true"><span class="spinner spinner--small spinner--brand"></span></span>'
      : '<img class="e-permits-fo-lib-item__icon" src="assets/icons/document-uploaded.svg" width="24" height="24" alt="">';
    const remove = state === "reading" ? "" : `<button class="btn btn-strict btn-sm btn-icon-only e-permits-fo-document-remove" type="button" aria-label="Elimină fișierul ${esc(f.name)}" data-tooltip-label="Elimină fișierul" data-gimp-remove>${icon("icon-cross-large", 16)}</button>`;
    return `
      <div class="e-permits-fo-file-item ${state === "reading" ? "is-uploading" : state === "error" ? "is-error" : "is-uploaded"} e-permits-gimp__file">
        ${lead}
        <div class="e-permits-fo-lib-item__content">
          <div class="e-permits-fo-lib-item__title-row e-permits-fo-doc-title-row"><span class="e-permits-fo-lib-item__title" data-cell-tooltip>${esc(f.name)}</span></div>
          <div class="e-permits-fo-lib-item__meta e-permits-fo-doc-meta"${state === "reading" ? ' role="status"' : ""}><span class="e-permits-fo-doc-meta__line">${meta.map((part) => `<span class="e-permits-fo-doc-meta__part">${esc(part)}</span>`).join("")}</span></div>
        </div>
        ${remove}
      </div>`;
  };
  const errorLine = (message, attrs = "") => `<p class="message message--inline message--error e-permits-fo-field__error e-permits-gimp__error" role="alert" ${attrs}>${icon("icon-circle-error-filled")}<span>${esc(message)}</span></p>`;
  function uploadHtml() {
    const expected = columnsOf(S.def).importable.map((col) => col.label);
    return `
      <p class="e-permits-case-form__lead e-permits-gimp__lead">Primul rând al tabelului conține antetele: ${esc(expected.join(", "))}. Poate fi și sub un titlu, în primele 20 de rânduri.</p>
      <div class="e-permits-fo-doc-modal__drop e-permits-gimp__drop">
        <label class="e-permits-fo-doc-modal__drop-zone" data-gimp-zone>
          <input type="file" accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" hidden data-gimp-file>
          <div class="e-permits-fo-doc-modal__drop-icon">${icon("icon-cloud-upload", 24)}</div>
          <div class="e-permits-fo-doc-modal__drop-text">
            <span>Trage fișierul aici sau</span>
            <button class="link link-primary link-lg e-permits-fo-doc-modal__drop-link" type="button" data-gimp-choose>alege de pe dispozitiv</button>
          </div>
          <button class="btn btn-secondary btn-md e-permits-fo-doc-modal__device" type="button" data-gimp-choose>${icon("icon-upload")}Încarcă fișierul</button>
        </label>
        <div class="e-permits-fo-doc-modal__drop-captions">
          <span>Un fișier .xlsx sau .csv (UTF-8)</span>
          <span>Mărime maximă: 10 MB</span>
        </div>
      </div>`;
  }
  /* grid-imp-dlg-v2 (user 2026-12-09 „separate containers, as in other places” — the classifier import, cls-imp-03):
     heading „Corespondența coloanelor” → 8 → ONE bordered container (the dosar-profil table frame: border 1, r8): a
     disclosure row on top (AC-18: „N din N coloane recunoscute” + Vezi / Ascunde, white, grey hover, chevron) and the
     table under it (Coloana din fișier · Coloana grilei); the container's own border closes the table above the footer */
  function mappingHtml() {
    const cols = S.rec.cols;
    const { importable } = columnsOf(S.def);
    const summary = recognisedText();
    const rows = cols.map((col) => {
      const options = `<option value=""${col.key ? "" : " selected"}>Nu se folosește</option>${importable.map((item) => `<option value="${esc(item.key)}"${item.key === col.key ? " selected" : ""}>${esc(item.label)}</option>`).join("")}`;
      const select = ui().renderFoSelectControl?.({ id: `gimp-map-${col.index}`, attrs: `data-gimp-map="${col.index}"`, optionsHtml: options, label: `Coloana grilei pentru ${col.header || `coloana ${col.letter}`}` }) || "";
      return `<tr><td><span class="e-permits-workplace__date-stack"><span data-cell-tooltip>${esc(col.header || `Coloana ${col.letter}`)}</span><span class="e-permits-workplace__date-meta">${esc(col.header ? `Coloana ${col.letter}` : "Fără antet")}</span></span></td><td>${select}</td></tr>`;
    }).join("");
    return `
      <section class="e-permits-gimp__section" aria-labelledby="gimp-map-title">
        <h3 class="e-permits-gimp__label" id="gimp-map-title">Corespondența coloanelor</h3>
        <div class="e-permits-dosar-profil__table-scroll e-permits-gimp__map-box${S.mapOpen ? " is-open" : ""}">
          <button class="e-permits-stack__group-toggle e-permits-gimp__map-toggle" type="button" aria-expanded="${S.mapOpen}" aria-controls="gimp-map" aria-label="${S.mapOpen ? "Ascunde" : "Vezi"} corespondența: ${esc(summary)}" data-gimp-map-toggle>
            <span class="e-permits-stack__group-name">${esc(summary)}</span>${icon("icon-chevron-bottom").replace('class="icon"', 'class="icon e-permits-stack__group-chevron"')}
          </button>
          <div class="e-permits-gimp__map" id="gimp-map"${S.mapOpen ? "" : " hidden"}>
            <table class="e-permits-dosar-profil__table e-permits-gimp-table">
              <caption class="u-visually-hidden">Corespondența coloanelor din fișier cu coloanele grilei</caption>
              <thead><tr><th scope="col">Coloana din fișier</th><th scope="col">Coloana grilei</th></tr></thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        </div>
      </section>`;
  }
  const noticeList = (tone, iconName, title, items, more = "", attrs = "", bold = false) => `
    <div class="message message--subtle banner--${tone} e-permits-gimp__notice" role="${tone === "error" ? "alert" : "status"}" ${attrs}>
      <span class="banner__icon">${icon(`icon-${iconName}`)}</span>
      <div class="banner__content">
        <p class="banner__text">${bold ? `<strong>${esc(title)}</strong>` : esc(title)}</p>
        ${items.length ? `<ul class="e-permits-gimp__list">${items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>` : ""}
        ${more ? `<p class="banner__text">${esc(more)}</p>` : ""}
      </div>
    </div>`;
  /* grid-imp-dlg-v2: ONE verdict under the file card that evolves (cls-imp 03 → 04a): recognised → the AC-18 count ·
     a required column missing → error · checked → „Gata de import: N rânduri” (US-434 AC-21) or the errors (first 10 +
     „încă N erori”, AC-19) · a stop → error. Ignored total rows (info) and warnings (warning) follow it. */
  const VERDICT = 'data-gimp-verdict tabindex="-1"';
  function verdictHtml() {
    const r = S.result;
    if (S.phase === "verifying") return noticeList("info", "circle-info-filled", `Se verifică ${plural(rowsOf(S.rec).data.length, "rând", "rânduri")}…`, [], "", VERDICT, true);
    if (r?.missing) return noticeList("error", "circle-error-filled", r.missing.length === 1 ? r.missing[0] : "Coloane obligatorii lipsă:", r.missing.length === 1 ? [] : r.missing, "", VERDICT, true);
    if (r?.stop) return noticeList("error", "circle-error-filled", r.stop, [], "", VERDICT, true);
    if (r?.errors.length) {
      const rest = r.errors.length - ERRORS_SHOWN;
      return noticeList("warning", "warning-filled", `${plural(r.errors.length, "eroare", "erori")} în fișier. Niciun rând nu se importă: corectează fișierul și încarcă-l din nou.`, r.errors.slice(0, ERRORS_SHOWN), rest > 0 ? `încă ${plural(rest, "eroare", "erori")}` : "", VERDICT, true);
    }
    if (r) return noticeList("success", "circle-checkmark-filled", `Gata de import: ${plural(r.count, "rând", "rânduri")}`, [], "", VERDICT, true);
    /* before the check: the AC-18 count lives on the correspondence row — the verdict says only what to do next */
    return allRecognised()
      ? noticeList("success", "circle-checkmark-filled", "Tabelul a fost recunoscut.", [], "Apasă „Verifică” ca să verifici valorile.", VERDICT, true)
      : noticeList("info", "circle-info-filled", "Unele coloane nu au fost recunoscute.", [], "Alege în corespondență coloana grilei pentru ele, apoi apasă „Verifică”.", VERDICT, true);
  }
  function resultHtml() {
    const r = S.result;
    if (!r || r.missing || r.stop) return "";
    const parts = [];
    if (r.ignored.length) parts.push(noticeList("info", "circle-info-filled", r.ignored.length === 1 ? fill("Rândul {0} a fost ignorat: rând de total.", r.ignored[0]) : "Rânduri ignorate:", r.ignored.length === 1 ? [] : r.ignored.map((n) => fill("Rândul {0} a fost ignorat: rând de total.", n))));
    if (r.warnings.length) parts.push(noticeList("warning", "warning-filled", r.warnings.length === 1 ? r.warnings[0] : "Atenție:", r.warnings.length === 1 ? [] : r.warnings));
    return parts.join("");
  }
  /* grid-imp-mode-v2 (user 2026-12-09 „radio text is huge, nicer, one row”; research docs/research/grid-import-hierarchy.md):
     the count lives IN the options („Înlocuiește cele 3 rânduri” / „Adaugă după cele 3 rânduri”) — no loose hint line;
     library radio Small (20, 14/20) side by side on desktop, stacked 48 · 16/24 rows on phones; legend 16/24 medium */
  function modeHtml() {
    const existing = S.ctl.savedCount?.() || 0;
    if (!existing) return "";
    const rows = existing === 1 ? "rândul existent" : `cele ${plural(existing, "rând", "rânduri")}`;
    const labels = { replace: `Înlocuiește ${rows}`, append: `Adaugă după ${rows}` };
    const html = window.GEAPFormRender?.fieldHtml?.({ id: "gimp-mode", type: "radio", label: "Mod import", required: true, orientation: "horizontal", value: S.mode, options: MODES.map(([value]) => ({ value, label: labels[value] })) }) || "";
    return html.replace(/name="[^"]*"/g, 'name="gimp-mode"').replace(/radio radio--medium/g, "radio radio--small").replace('class="e-permits-fo-choice ', 'class="e-permits-fo-choice e-permits-gimp__mode ');
  }
  function render({ focus = "" } = {}) {
    if (!S || !overlay) return;
    const body = overlay.querySelector("[data-gimp-body]");
    const footer = overlay.querySelector("[data-gimp-footer]");
    const scroll = body.scrollTop;
    let html = "";
    if (S.phase === "confirm") {
      const existing = S.ctl.savedCount?.() || 0;
      const incoming = plural(S.result.count, "rând", "rânduri");
      const text = existing === 1 ? fill("Rândul existent va fi înlocuit cu {0} din fișier. Continui?", incoming) : fill("Cele {0} existente vor fi înlocuite cu {1} din fișier. Continui?", plural(existing, "rând", "rânduri"), incoming);
      html = `<p class="e-permits-case-form__lead e-permits-gimp__lead" id="gimp-confirm-text">${esc(text)}</p>`;
      footer.innerHTML = `<div class="modal-buttons"><button class="btn btn-neutral btn-rounded" type="button" data-gimp-confirm-cancel>Anulează</button><button class="btn btn-destructive btn-rounded" type="button" data-gimp-confirm-ok>Înlocuiește rândurile</button></div>`;
    } else {
      const parts = [modeHtml()];
      if (S.phase === "upload") parts.push(uploadHtml());
      else if (S.phase === "reading") parts.push(`<div class="e-permits-gimp__file-wrap">${fileCard("reading")}</div>`);
      else if (S.phase === "error") parts.push(`<div class="e-permits-fo-doc-error e-permits-gimp__file-wrap">${fileCard("error")}${errorLine(S.error, 'data-gimp-file-error')}</div>`);
      else {
        /* the file card + its result = ONE group (16 apart, user 2026-12-09); the verdict stack (`__notices`: the shared
           alert-stack margin stays out) keeps notices 16 apart; 24 only before the next section */
        parts.push(`<div class="e-permits-gimp__file-group"><div class="e-permits-gimp__file-wrap">${fileCard("ready")}</div><div class="e-permits-gimp__notices">${verdictHtml()}${resultHtml()}</div></div>`);
        parts.push(mappingHtml());
      }
      html = parts.filter(Boolean).join("");
      const canVerify = Boolean(S.rec) && S.phase !== "reading";
      const verifyReason = S.phase === "reading" ? "Se verifică fișierul." : "Încarcă mai întâi fișierul.";
      const importReason = !S.rec ? "Încarcă mai întâi fișierul." : !S.result ? "Apasă mai întâi „Verifică”." : "Fișierul are erori: corectează-l și încarcă-l din nou.";
      /* grid-imp-dlg-v2 (as cls-imp): ONE primary — „Verifică” until a clean check, then „Importă” in its place; any
         change of file / correspondence / mode brings „Verifică” back (US-434 AC-21 / AC-22) */
      footer.innerHTML = `<div class="modal-buttons">
        <button class="btn btn-neutral btn-rounded" type="button" data-gimp-close>Anulează</button>
        ${ready()
          ? '<button class="btn btn-primary btn-rounded" type="button" data-gimp-import>Importă</button>'
          : S.phase === "verifying"
            ? '<button class="btn btn-primary btn-rounded btn-loading" type="button" aria-busy="true" aria-label="Se verifică" data-gimp-verify>Verifică</button>'
            : `<button class="btn btn-primary btn-rounded" type="button"${canVerify ? "" : ` aria-disabled="true" data-tooltip-reason="${esc(verifyReason)}"`} data-gimp-verify>Verifică</button>`}
      </div>`;
    }
    body.innerHTML = `<div class="e-permits-gimp__stack">${html}</div>`;
    overlay.querySelector(".modal").setAttribute("aria-describedby", S.phase === "confirm" ? "gimp-confirm-text" : "gimp-subtitle");
    overlay.querySelector("[data-gimp-subtitle]").hidden = S.phase === "confirm";
    overlay.querySelector("#gimp-title").textContent = S.phase === "confirm" ? "Înlocuiești rândurile?" : "Importă din Excel/CSV";
    body.scrollTop = scroll;
    if (focus) window.requestAnimationFrame(() => overlay.querySelector(focus)?.focus({ preventScroll: false }));
  }

  /* ================================================================== the Form Designer side (US-432) */
  /* checks of a grid whose import is on, on Form Designer columns ({ type, required, label, aliases }) —
     { blocking: [{ col, prop, message }], manual: [labels] } */
  function designerChecks(columns) {
    const blocking = [];
    const cols = columns.filter((col) => !NO_VALUE.includes(col.type));
    cols.forEach((col) => {
      const aliases = parseAliases(col.aliases);
      if (aliases.length > 10 || aliases.some((name) => name.length > 200)) blocking.push({ col, prop: "importAliases", message: `Coloana „${col.label}”: cel mult 10 denumiri alternative, fiecare de cel mult 200 de caractere.` });
    });
    const requiredManual = cols.filter((col) => col.required && !isImportable(col));
    if (requiredManual.length) blocking.push({ col: null, prop: "importEnabled", message: fill("Importul nu poate fi activat: coloanele obligatorii {0} nu se pot completa din fișier.", quoteList(requiredManual.map((col) => col.label))) });
    const seen = new Map();
    cols.filter(isImportable).forEach((col) => parseAliases(col.aliases).forEach((name) => {
      const n = norm(name);
      if (!n) return;
      const owner = seen.get(n);
      if (owner && owner.col !== col) blocking.push({ col, prop: "importAliases", message: fill("Denumirea alternativă „{0}” este folosită la coloanele {1} și {2}.", name, `„${owner.col.label}”`, `„${col.label}”`) });
      else if (!owner) seen.set(n, { col });
    }));
    return { blocking, manual: cols.filter((col) => !col.required && !isImportable(col)).map((col) => col.label) };
  }

  /* ================================================================== US-435: the act project of 031000615 */
  const num = (key, label, extra = {}) => ({ key, label, type: "number", width: "s", required: true, ...extra });
  const txt = (key, label, extra = {}) => ({ key, label, type: "text", width: "s", required: true, ...extra });
  const FOREST_ACT = {
    form: "ForestVegetationCutting.ActProject",
    service: "Autorizație pentru tăieri ale vegetației forestiere",
    code: "031000615",
    grids: [
      {
        id: "act-taieri-fond", type: "grid", key: "TaieriFondForestier", import: true, required: true, span: 12,
        label: "Tăieri în fondul forestier și în vegetația forestieră din afara fondului forestier",
        hint: "Câte un rând pentru fiecare parchet. Poți importa tabelul primit de la întreprinderea silvică.",
        columns: [
          txt("NrParcelei", "Nr. Parcelei"), txt("NrSubparcelei", "Nr. Subparcelei"), txt("NrParchetului", "Nr. Parchetului", { required: false }),
          num("Suprafata", "Suprafața (ha)", { decimals: 2, unit: "ha" }), txt("CompozitiaArboretului", "Compoziția arboretului", { width: "m" }),
          txt("Consistenta", "Consistența"), num("VarstaArboretului", "Vârsta arboretului (ani)", { unit: "ani" }),
          txt("NaturaProdusului", "Natura produsului", { width: "l" }), txt("Tratament", "Tratament / Tipul tăierii", { width: "l" }),
          num("Volumul", "Volumul masei lemnoase ce urmează a fi extrasă (m3)", { width: "m", decimals: 1, unit: "m³" }),
        ],
        rules: { pageSize: 10 },
        texts: { row: "Parchet", add: "Adaugă parchet", empty: "Niciun parchet. Adaugă un rând sau importă tabelul din Excel/CSV." },
      },
      {
        id: "act-taieri-verzi", type: "grid", key: "TaieriSpatiiVerzi", import: true, required: false, span: 12,
        label: "Tăieri în spațiile verzi ale localităților urbane și rurale",
        columns: [
          txt("Localitatea", "Localitatea", { width: "m" }), txt("Amplasamentul", "Amplasamentul", { width: "l" }), txt("Specia", "Specia"),
          num("NrArbori", "Nr. de arbori"), num("Diametrul", "Diametrul (cm)", { required: false, unit: "cm" }),
          txt("TipulTaierii", "Tipul tăierii", { width: "m" }), num("VolumulVerzi", "Volumul (m3)", { required: false, decimals: 1, unit: "m³" }),
        ],
        rules: { pageSize: 10 },
        texts: { row: "Rând", add: "Adaugă rând", empty: "Niciun rând. Adaugă un rând sau importă tabelul din Excel/CSV." },
      },
    ],
  };

  /* ================================================================== demo (grid-imp-* states) */
  const DEMO_FILES = {
    silva: ["silva.xlsx", "Autorizație_ÎS_ÎS_Silva_Centru__Ungheni_PP_30_01_v2.xlsx"],
    soroca: ["soroca.xlsx", "Autorizație_ÎS_ÎS_Soroca_diverse_2025_21_11_2025.xlsx"],
    titlu: ["titlu.xlsx", "Parchete_Cimislia_2026.xlsx"],
    conducatori: ["conducatori.csv", "conducatori.csv"],
    "conducatori-en": ["conducatori-en.csv", "managers.csv"],
    "piste-erori": ["piste-erori.csv", "distante-declarate.csv"],
    win1250: ["piste-win1250.csv", "distante-declarate.csv"],
    "fara-antet": ["fara-antet.csv", "export.csv"],
    gol: ["gol.csv", "conducatori.csv"],
  };
  async function demoFile(kind) {
    if (kind === "pdf") return new File(["%PDF-1.7 demo"], "tabel-parchete.pdf", { type: "application/pdf" });
    if (kind === "mare") return new File([new Uint8Array(MAX_BYTES + 512 * 1024)], "parchete-2026.xlsx");
    if (kind === "deteriorat") return new File([new Uint8Array([208, 207, 17, 224, 161, 177, 26, 225, 0, 0, 0, 0])], "parchete-parola.xlsx");
    if (kind === "prea-multe") {
      const lines = ["Funcția;Nume;Prenume;Telefon;E-mail", ...Array.from({ length: 5200 }, (_, i) => `Conducător ${i + 1};Nume${i};Prenume${i};+373 22 000 ${String(i).padStart(3, "0")};n${i}@aeroport.md`)];
      return new File([lines.join("\n")], "conducatori-toti.csv", { type: "text/csv" });
    }
    const [path, name] = DEMO_FILES[kind] || DEMO_FILES.silva;
    const blob = await (await fetch(`assets/demo/grid-import/${path}`, { cache: "no-store" })).blob();
    return new File([blob], name);
  }
  async function demo(ctl, { file = "", opener = null, hold = false, verify: check = false, map = null, mode = "" } = {}) {
    open(ctl, opener || ctl.root?.querySelector("[data-fo-grid-import]"));
    if (mode) { S.mode = mode; render(); }
    if (!file) return;
    const picked = await demoFile(file);
    if (hold) {
      S.hold = true;
      Object.assign(S, { phase: "reading", file: { name: picked.name, size: picked.size } });
      render();
      return;
    }
    await take(picked);
    if (map && S.rec) {
      Object.entries(map).forEach(([letterName, key]) => { const col = S.rec.cols.find((item) => item.letter === letterName); if (col) col.key = key; });
      S.mapOpen = true;
      render();
    }
    if (check === "hold") { S.vtoken = (S.vtoken || 0) + 1; S.result = null; S.phase = "verifying"; render(); return; }
    if (check) runVerify();
  }

  window.GEAPGridImport = {
    open, close, readFile, recognise, verify: (state) => verify(state), rowsOf, norm, parseAliases, isImportable,
    designerChecks, NOT_IMPORTABLE, FOREST_ACT,
    demo, demoFile, take: (file) => take(file), runVerify, runImport,
    state: () => S,
  };
})();
