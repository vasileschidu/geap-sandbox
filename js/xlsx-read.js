/* GEAPXlsx — read a spreadsheet file in the browser, no library (US-436, clas-imp-v1).
   Shared helper: any import (classifier values, editable grid…) can reuse it; it knows nothing about the caller.

     await GEAPXlsx.read(arrayBuffer)  → { sheets: [{ name, hidden, rows: [{ r, cells: [string…] }] }] }
                                         throws Error("unreadable") for a password-protected / damaged / non-OOXML file
     GEAPXlsx.csvTable(text)           → { sheets: [{ name: "CSV", hidden: false, rows }] } (BOM off, „;” or „,” auto,
                                         quotes; the first line is the header — CSV behaviour of US-175, unchanged)
     GEAPXlsx.detect(book, opts)       → the table: { sheet, headerRow, headers, rows, skipped: { hidden, blank, total } }
                                         or null. Rules (US-433 assumption, US-436 AC-05…07): first VISIBLE sheet where
                                         a header row is found in its first 20 rows (the row with most cells matching
                                         `opts.isKnown(text)`; none matched → the first row with ≥ 2 filled text cells);
                                         hidden sheets ignored; blank rows and total rows („Total…”) dropped.
                                         `opts.firstRowHeader` (CSV) = the header is line 1.

   .xlsx = a zip (central directory → entries, deflate via the native DecompressionStream). Date cells (date number
   formats) come back as ISO „yyyy-mm-dd”; numbers as their text; booleans „TRUE” / „FALSE”. */
(function () {
  "use strict";

  const td = new TextDecoder("utf-8");
  const fail = () => { throw new Error("unreadable"); };

  async function inflateRaw(bytes) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  function openZip(buffer) {
    const u8 = new Uint8Array(buffer);
    const dv = new DataView(buffer);
    if (u8.length < 22 || dv.getUint32(0, true) !== 0x04034b50) fail();
    let eocd = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i -= 1) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) fail();
    const count = dv.getUint16(eocd + 10, true);
    let p = dv.getUint32(eocd + 16, true);
    const entries = new Map();
    for (let n = 0; n < count; n += 1) {
      if (p + 46 > u8.length || dv.getUint32(p, true) !== 0x02014b50) fail();
      const nameLen = dv.getUint16(p + 28, true);
      const name = td.decode(u8.subarray(p + 46, p + 46 + nameLen));
      entries.set(name, { flags: dv.getUint16(p + 8, true), method: dv.getUint16(p + 10, true), size: dv.getUint32(p + 20, true), local: dv.getUint32(p + 42, true) });
      p += 46 + nameLen + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
    }
    return {
      async text(name) {
        const e = entries.get(name);
        if (!e) return null;
        if (e.flags & 1) fail();
        const start = e.local + 30 + dv.getUint16(e.local + 26, true) + dv.getUint16(e.local + 28, true);
        const data = u8.subarray(start, start + e.size);
        if (data.length < e.size) fail();
        const raw = e.method === 0 ? data : e.method === 8 ? await inflateRaw(data) : fail();
        return td.decode(raw);
      }
    };
  }

  const xml = (text) => {
    const doc = new DOMParser().parseFromString(text || "", "application/xml");
    if (doc.getElementsByTagName("parsererror").length) fail();
    return doc;
  };
  const kids = (node, tag) => Array.from(node.getElementsByTagNameNS("*", tag));
  const colIndex = (ref) => {
    const letters = String(ref || "").replace(/[0-9]/g, "");
    let n = 0;
    for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
    return n - 1;
  };
  const BUILTIN_DATES = new Set([14, 15, 16, 17, 22, 27, 30, 36, 45, 46, 47, 50, 57]);
  const serialToIso = (n) => {
    const d = new Date(Date.UTC(1899, 11, 30) + Math.round(Number(n)) * 86400000);
    return Number.isNaN(d.getTime()) ? String(n) : d.toISOString().slice(0, 10);
  };
  const resolveTarget = (target) => {
    const t = String(target || "").replace(/^\//, "");
    return t.startsWith("xl/") ? t : `xl/${t}`;
  };

  async function read(buffer) {
    try {
      const zip = openZip(buffer);
      const wbText = await zip.text("xl/workbook.xml");
      if (!wbText) fail();
      const wb = xml(wbText);
      const rels = new Map();
      const relText = await zip.text("xl/_rels/workbook.xml.rels");
      if (relText) kids(xml(relText), "Relationship").forEach((r) => rels.set(r.getAttribute("Id"), r.getAttribute("Target")));
      const shared = [];
      const sstText = await zip.text("xl/sharedStrings.xml");
      if (sstText) kids(xml(sstText), "si").forEach((si) => shared.push(kids(si, "t").map((t) => t.textContent).join("")));
      const dateStyles = new Set();
      const stText = await zip.text("xl/styles.xml");
      if (stText) {
        const st = xml(stText);
        const custom = new Map(kids(st, "numFmt").map((f) => [Number(f.getAttribute("numFmtId")), f.getAttribute("formatCode") || ""]));
        const xfsRoot = kids(st, "cellXfs")[0];
        if (xfsRoot) kids(xfsRoot, "xf").forEach((xf, i) => {
          const id = Number(xf.getAttribute("numFmtId") || 0);
          const code = (custom.get(id) || "").replace(/"[^"]*"|\[[^\]]*\]/g, "");
          if (BUILTIN_DATES.has(id) || (custom.has(id) && /[dy]/i.test(code) && !/[h]/i.test(code))) dateStyles.add(i);
        });
      }
      const sheets = [];
      for (const sh of kids(wb, "sheet")) {
        const rid = sh.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id") || sh.getAttribute("r:id");
        const target = rels.get(rid);
        const text = target ? await zip.text(resolveTarget(target)) : null;
        const rows = [];
        if (text) {
          kids(xml(text), "row").forEach((row, ri) => {
            const cells = [];
            kids(row, "c").forEach((c, ci) => {
              const t = c.getAttribute("t");
              const ref = c.getAttribute("r");
              const idx = ref ? colIndex(ref) : ci;
              const v = kids(c, "v")[0]?.textContent ?? "";
              let value;
              if (t === "s") value = shared[Number(v)] ?? "";
              else if (t === "inlineStr") value = kids(c, "t").map((x) => x.textContent).join("");
              else if (t === "b") value = v === "1" ? "TRUE" : "FALSE";
              else if (t === "str" || t === "e") value = v;
              else value = v !== "" && dateStyles.has(Number(c.getAttribute("s") || 0)) ? serialToIso(v) : v;
              cells[idx] = String(value).trim();
            });
            for (let i = 0; i < cells.length; i += 1) if (cells[i] == null) cells[i] = "";
            rows.push({ r: Number(row.getAttribute("r")) || ri + 1, cells });
          });
        }
        sheets.push({ name: sh.getAttribute("name") || "", hidden: /hidden/i.test(sh.getAttribute("state") || ""), rows });
      }
      if (!sheets.length) fail();
      return { sheets };
    } catch (error) {
      throw new Error("unreadable");
    }
  }

  function csvLine(line, sep) {
    const out = [];
    let cur = "", q = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i += 1; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"') q = true;
      else if (ch === sep) { out.push(cur); cur = ""; }
      else cur += ch;
    }
    out.push(cur);
    return out.map((x) => x.trim());
  }
  function csvTable(text) {
    const lines = String(text || "").replace(/^﻿/, "").split(/\r?\n/);
    const first = lines.find((l) => l.trim()) || "";
    const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ";" : ",";
    const rows = [];
    lines.forEach((l, i) => { if (l.trim()) rows.push({ r: i + 1, cells: csvLine(l, sep) }); });
    return { sheets: [{ name: "CSV", hidden: false, rows }] };
  }

  const isBlank = (row) => !row.cells.some((c) => String(c || "").trim());
  const TOTAL = /^(total|totaluri|total general|subtotal|sum[aă]|în total)\b/i;
  const isTotal = (row) => TOTAL.test(String(row.cells.find((c) => String(c || "").trim()) || "").trim());

  function detect(book, { isKnown = () => false, firstRowHeader = false, scanRows = 20 } = {}) {
    const visible = book.sheets.filter((s) => !s.hidden);
    const hidden = book.sheets.filter((s) => s.hidden).map((s) => s.name);
    const pick = (sheet) => {
      const top = sheet.rows.filter((row) => row.r <= scanRows && !isBlank(row));
      if (!top.length) return null;
      if (firstRowHeader) return top[0];
      let best = null, bestScore = 0;
      top.forEach((row) => {
        const score = row.cells.filter((c) => c && isKnown(c)).length;
        if (score > bestScore) { best = row; bestScore = score; }
      });
      return best ? { row: best, matched: true } : { row: top.find((row) => row.cells.filter((c) => c && Number.isNaN(Number(c))).length >= 2) || null, matched: false };
    };
    let chosen = null;
    for (const sheet of visible) {
      const found = firstRowHeader ? { row: pick(sheet), matched: true } : pick(sheet);
      if (found?.row && found.matched) { chosen = { sheet, header: found.row }; break; }
      if (found?.row && !chosen) chosen = { sheet, header: found.row, weak: true };
    }
    if (!chosen) return null;
    const { sheet, header } = chosen;
    const width = header.cells.length;
    const skipped = { hidden, blank: 0, total: 0, otherSheets: visible.filter((s) => s !== sheet).map((s) => s.name) };
    const rows = [];
    const lastRow = sheet.rows.reduce((m, row) => Math.max(m, row.r), header.r);
    const byNumber = new Map(sheet.rows.map((row) => [row.r, row]));
    for (let r = header.r + 1; r <= lastRow; r += 1) {
      const row = byNumber.get(r) || { r, cells: [] };
      if (isBlank(row)) continue;
      if (isTotal(row)) { skipped.total += 1; continue; }
      rows.push({ r, cells: Array.from({ length: width }, (_, i) => String(row.cells[i] ?? "").trim()) });
    }
    /* trailing blanks after the last data / total row are not „rows” to the user */
    const lastUsed = Math.max(header.r, ...sheet.rows.filter((x) => !isBlank(x)).map((x) => x.r));
    for (let r = header.r + 1; r < lastUsed; r += 1) { const row = byNumber.get(r); if (!row || isBlank(row)) skipped.blank += 1; }
    return { sheet: sheet.name, headerRow: header.r, headers: header.cells.map((c) => String(c || "").trim()), rows, skipped, weak: Boolean(chosen.weak) };
  }

  window.GEAPXlsx = { read, csvTable, detect };
})();
