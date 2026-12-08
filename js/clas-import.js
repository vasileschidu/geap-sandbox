/* ---- Clasificatoare › Valori › „Importă valori” (US-175 dialog + US-436 Excel, clas-imp-v1) ----------------------
   ONE dialog (#clas-modal, modal--lg) that swaps its content:
     upload  → library upload block (dropzone) · „Excel (.xlsx) sau CSV (UTF-8) · maximum 10 MB și 5000 de rânduri” ·
               „Descarcă modelul CSV”; footer Anulează · Validează (off until a file)
     loading → the upload picker's document card „Se citește fișierul…”
     error   → the document card in its error state + the field error (wrong type AC-03, unreadable .xlsx AC-04,
               not UTF-8, empty, > 5000 rows, > 10 MB AC-10); footer Anulează · Alege alt fișier
     map     → the document card (× = another file) · Excel: what was read (sheet, header row, ignored hidden sheets /
               blank / total rows — AC-05…07) · „Maparea câmpurilor” table (field · column from the file · Mapat /
               Nemapat) · after „Validează”: error (required not mapped), warning list „Rândul N: …” (10 + „și încă N”)
               or success „N rânduri gata de import” → footer Importă; „Importul nu a putut fi finalizat.” on failure
     result  → „Rezultatul importului”: Create · Actualizate · Inactivate · Eșuate; Închide
   CSV and .xlsx go through the same table → mapping → validation → UPSERT (AC-08 / AC-09). Every finished (or failed)
   import is logged in the classifier's Jurnal and in the Jurnal de audit (AC-11).
   The shell hands over its helpers once: GEAPClasImport.init(ctx); the toolbar button / route call open(). */
(function () {
  "use strict";

  const MAX_BYTES = 10 * 1024 * 1024;
  const MAX_ROWS = 5000;
  const REQUIRED = ["cod", "denRo", "activ", "activDeLa"];
  const MSG = {
    type: "Sunt acceptate doar fișiere .xlsx și .csv.",
    unreadable: "Fișierul nu poate fi citit. Verifică dacă nu este protejat cu parolă sau deteriorat.",
    utf8: "Fișierul nu este salvat în UTF-8. Salvează-l în UTF-8 și încearcă din nou.",
    empty: "Fișierul nu conține rânduri de date.",
    rows: "Fișierul depășește limita de 5000 de rânduri.",
    size: "Fișierul nu a putut fi citit. Dimensiunea maximă: 10 MB.",
    mapping: "Mapează toate câmpurile obligatorii înainte de a valida fișierul.",
    failed: "Importul nu a putut fi finalizat.",
    id: "Coloana Id lipsește sau nu conține un număr întreg.",
    dup: "Id duplicat în fișier.",
    req: "Completează coloanele obligatorii.",
    date: "Data nu este validă.",
    status: "Statutul nu este valid.",
    len: "O valoare depășește lungimea permisă.",
    order: "Data de sfârșit nu poate fi înaintea datei de început."
  };

  let ctx = null;
  let S = null;

  const esc = (v) => ctx.esc(String(v ?? ""));
  const icon = (name, size = 20) => `<svg class="icon" width="${size}" height="${size}" aria-hidden="true"><use href="assets/icons/sprite.svg#icon-${name}"></use></svg>`;
  const off = (reason) => (reason ? ` aria-disabled="true" data-tooltip-reason="${esc(reason)}"` : "");
  const sizeLabel = (bytes) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
  const kindOf = (name) => (/\.xlsx$/i.test(name) ? "xlsx" : /\.csv$/i.test(name) ? "csv" : "");
  const KIND_LABEL = { xlsx: "Excel", csv: "CSV" };
  const demoFails = () => new URLSearchParams(location.search).get("clasimport") === "eroare";

  const classifier = () => ctx.getClassifier(ctx.currentId());
  const fieldsOf = (c) => ctx.clasCore.fieldsOf(c, ctx.fieldTypes()).filter((f) => !f.derivat || f.id === "parinte");
  const norm = (v) => ctx.clasCore.normName(String(v || ""));

  /* ---------------------------------------------------------------- markup */
  const fileCard = (metaParts, { error = false, loading = false, removable = false } = {}) => `
      <div class="e-permits-fo-file-item ${loading ? "is-uploading" : error ? "is-error" : "is-uploaded"} e-permits-sync-file">
        ${loading
          ? '<span class="e-permits-fo-lib-item__icon e-permits-fo-file-item__spinner" aria-hidden="true"><span class="spinner spinner--small spinner--brand"></span></span>'
          : '<img class="e-permits-fo-lib-item__icon" src="assets/icons/document-uploaded.svg" width="24" height="24" alt="">'}
        <div class="e-permits-fo-lib-item__content">
          <div class="e-permits-fo-lib-item__title-row e-permits-fo-doc-title-row"><span class="e-permits-fo-lib-item__title" data-cell-tooltip="${esc(S.file.name)}">${esc(S.file.name)}</span></div>
          <div class="e-permits-fo-lib-item__meta e-permits-fo-doc-meta"${loading ? ' role="status"' : ""}><span class="e-permits-fo-doc-meta__line">${metaParts.filter(Boolean).map((p) => `<span class="e-permits-fo-doc-meta__part">${esc(p)}</span>`).join("")}</span></div>
        </div>
        ${removable ? `<button class="btn btn-strict btn-sm btn-icon-only e-permits-fo-document-remove" type="button" aria-label="Elimină fișierul ${esc(S.file.name)}" data-clas-imp-remove>${icon("cross-large-16", 16)}</button>` : ""}
      </div>`;
  const fileInput = '<input type="file" accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" hidden data-clas-imp-file>';
  const fieldError = (msg) => `<span class="message message--inline message--error e-permits-fo-field__error" id="clas-imp-error" role="alert">${icon("circle-error-filled")}<span>${esc(msg)}</span></span>`;

  function uploadBody() {
    return `<div class="e-permits-case-form e-permits-clas-imp">
      <p class="e-permits-case-form__lead">Fișierul trebuie să conțină un rând de antet cu câmpurile clasificatorului. Valorile cu un Id existent se actualizează, cele noi se adaugă; nimic nu se șterge.</p>
      <div class="upload-block e-permits-tpg-upload">
        <span class="upload-block__label" id="clas-imp-label">Fișier cu valori${ctx.requiredMark()}</span>
        <div class="dropzone${S.over ? " dropzone--active" : ""}" tabindex="0" role="button" aria-labelledby="clas-imp-label" aria-describedby="clas-imp-types" data-clas-imp-drop>
          <div class="dropzone__content">
            <span class="e-permits-tpg-upload__icon" aria-hidden="true">${icon("cloud-upload", 24)}</span>
            <p>Trage fișierul aici sau <span class="dropzone__link">alege fișierul</span></p>
          </div>
          ${fileInput}
        </div>
        <div class="dropzone__details upload-block__info" id="clas-imp-types"><p>Excel (.xlsx) sau CSV (UTF-8) · maximum 10 MB și 5000 de rânduri</p></div>
      </div>
      <div class="e-permits-clas-imp__template"><button class="btn btn-text-primary btn-sm" type="button" data-clas-import-template>${icon("export", 16)}<span>Descarcă modelul CSV</span></button></div>
    </div>`;
  }

  function errorBody() {
    return `<div class="e-permits-sync-import e-permits-clas-imp">
      <div class="e-permits-fo-doc-error">
        ${fileCard([KIND_LABEL[S.file.kind] || S.file.name.split(".").pop().toUpperCase(), sizeLabel(S.file.size)], { error: true })}
        ${fieldError(S.error)}
      </div>
      ${fileInput}
    </div>`;
  }

  function readNote() {
    const t = S.table;
    if (S.file.kind !== "xlsx") return "";
    const ignored = [
      ...t.skipped.hidden.map((n) => `foaia ascunsă „${esc(n)}”`),
      t.skipped.blank ? ctx.plural(t.skipped.blank, "rând gol", "rânduri goale") : "",
      t.skipped.total ? ctx.plural(t.skipped.total, "rând de total", "rânduri de total") : ""
    ].filter(Boolean);
    return ctx.renderNotice("info", `Am citit foaia <strong>„${esc(t.sheet)}”</strong>, cu antetul pe rândul ${t.headerRow}.${ignored.length ? ` Nu se importă: ${ignored.join(", ")}.` : ""}`);
  }

  function headerOptions() {
    const seen = {};
    return S.table.headers.map((h, i) => {
      const label = h || `Coloana ${i + 1}`;
      seen[label] = (seen[label] || 0) + 1;
      return [String(i), seen[label] > 1 ? `${label} (${i + 1})` : label];
    }).filter(([i]) => S.table.headers[Number(i)]);
  }

  function mapTable(c) {
    const opts = headerOptions();
    const rows = fieldsOf(c).map((f) => {
      const v = S.mapping[f.id] ?? "";
      const req = REQUIRED.includes(f.id);
      const err = S.mapError && req && v === "";
      const select = ctx.renderFoSelectControl({
        id: `clas-imp-map-${f.id}`,
        attrs: `data-clas-imp-map="${esc(f.id)}"`,
        label: `Coloana din fișier pentru ${f.id === "cod" ? "Id" : f.label}`,
        error: err,
        optionsHtml: [["", "Nemapat"], ...opts].map(([val, l]) => `<option value="${esc(val)}"${v === val ? " selected" : ""}>${esc(l)}</option>`).join("")
      });
      return `<tr>
        <td class="e-permits-clas-imp__field">${esc(f.id === "cod" ? "Id" : f.label)}${req ? ctx.requiredMark() : ""}</td>
        <td>${select}</td>
        <td>${v === "" ? ctx.renderTag("Nemapat", "neutral") : ctx.renderTag("Mapat", "success")}</td>
      </tr>`;
    }).join("");
    return `<div class="e-permits-clas-imp__section">
        <h3 class="e-permits-sync-review__label" id="clas-imp-map-title">Maparea câmpurilor</h3>
        <div class="e-permits-dosar-profil__table-scroll e-permits-clas-imp__map-wrap">
          <table class="e-permits-dosar-profil__table e-permits-clas-imp__map" aria-labelledby="clas-imp-map-title">
            <thead><tr><th scope="col">Câmp</th><th scope="col">Coloana din fișier</th><th scope="col">Statut</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;
  }

  function verdict() {
    if (S.sysError) return ctx.renderNotice("error", `<strong>${esc(MSG.failed)}</strong> Nicio valoare nu a fost modificată. Încearcă din nou.`, { role: "alert" });
    if (S.mapError) return ctx.renderNotice("error", esc(MSG.mapping), { role: "alert" });
    const v = S.validated;
    if (!v) return "";
    if (v.errors.length) {
      const shown = v.errors.slice(0, 10);
      const more = v.errors.length - shown.length;
      return `<div class="message message--subtle banner--warning e-permits-clas-imp__errors" role="alert">
        <span class="banner__icon">${icon("warning-filled")}</span>
        <div class="banner__content">
          <p class="banner__text"><strong>${ctx.plural(v.errors.length, "eroare", "erori")} în fișier.</strong> Corectează fișierul, apoi încarcă-l din nou cu × de pe card.</p>
          <ul class="e-permits-clas-imp__error-list" role="list">${shown.map((e) => `<li>Rândul ${e.r}: ${esc(e.msg)}</li>`).join("")}${more ? `<li>și încă ${more}</li>` : ""}</ul>
        </div>
      </div>`;
    }
    return ctx.renderNotice("success", `<strong>${ctx.plural(v.count, "rând gata de import", "rânduri gata de import")}</strong>`);
  }

  function mapBody(c) {
    const t = S.table;
    return `<div class="e-permits-case-form e-permits-clas-imp">
      ${fileCard([KIND_LABEL[S.file.kind], sizeLabel(S.file.size), ctx.plural(t.rows.length, "rând de date", "rânduri de date")], { removable: true })}
      ${verdict()}
      ${readNote()}
      ${mapTable(c)}
      ${fileInput}
    </div>`;
  }

  function resultBody() {
    const r = S.result;
    const row = (name, n, tone, meta = "") => `<li class="e-permits-case-form__fee"><span class="e-permits-case-form__fee-copy"><span class="e-permits-case-form__fee-name">${name}</span>${meta ? `<span class="e-permits-case-form__fee-meta">${meta}</span>` : ""}</span>${ctx.renderTag(String(n), n ? tone : "neutral")}</li>`;
    return `<div class="e-permits-case-form e-permits-clas-imp">
      <p class="e-permits-case-form__lead">Din <strong>${esc(S.file.name)}</strong> (${KIND_LABEL[S.file.kind]}).</p>
      <ul class="e-permits-case-form__fees" role="list">
        ${row("Create", r.created, "success")}
        ${row("Actualizate", r.updated, "info")}
        ${row("Inactivate", r.inactivated, "warning", "Rânduri cu Activ = Inactiv")}
        ${row("Eșuate", r.failed, "danger")}
      </ul>
      ${ctx.renderInfoNote(`Valorile sunt în schița clasificatorului (${ctx.plural(r.total, "valoare", "valori")} acum). Publică-l ca să le vadă consumatorii.`)}
    </div>`;
  }

  const cancelBtn = '<button class="btn btn-neutral btn-rounded" type="button" data-clas-modal-cancel>Anulează</button>';
  function footer() {
    if (S.step === "result") return '<button class="btn btn-primary btn-rounded" type="button" data-clas-modal-cancel>Închide</button>';
    if (S.step === "loading") return `${cancelBtn}<button class="btn btn-primary btn-rounded" type="button"${off("Se citește fișierul.")}>Validează</button>`;
    if (S.step === "error") return `${cancelBtn}<button class="btn btn-primary btn-rounded" type="button" data-clas-imp-pick>Alege alt fișier</button>`;
    if (S.step === "map" && S.validated && !S.validated.errors.length && !S.sysError) return `${cancelBtn}<button class="btn btn-primary btn-rounded" type="button" data-clas-imp-apply>Importă</button>`;
    if (S.step === "map" && S.sysError) return `${cancelBtn}<button class="btn btn-primary btn-rounded" type="button" data-clas-imp-apply>Încearcă din nou</button>`;
    if (S.step === "map") return `${cancelBtn}<button class="btn btn-primary btn-rounded" type="button" data-clas-imp-validate>Validează</button>`;
    return `${cancelBtn}<button class="btn btn-primary btn-rounded" type="button"${off("Alege mai întâi un fișier .xlsx sau .csv.")}>Validează</button>`;
  }

  function render({ focus = "" } = {}) {
    const c = classifier();
    if (!S || !c) return;
    const body = S.step === "upload" ? uploadBody()
      : S.step === "loading" ? `<div class="e-permits-sync-import e-permits-clas-imp">${fileCard([KIND_LABEL[S.file.kind], sizeLabel(S.file.size), "Se citește fișierul…"], { loading: true })}${fileInput}</div>`
      : S.step === "error" ? errorBody()
      : S.step === "result" ? resultBody()
      : mapBody(c);
    ctx.closeFoSelect();
    ctx.modalEl.querySelector("[data-clas-modal-title]").textContent = S.step === "result" ? "Rezultatul importului" : "Importă valori";
    const keep = S.step === "map" && !S.validated && !S.mapError && !S.sysError ? ctx.bodyEl.scrollTop : 0;
    ctx.bodyEl.innerHTML = body;
    /* a verdict (under the file card) is always in view; a mapping change keeps the scroll */
    ctx.bodyEl.scrollTop = keep;
    ctx.modalEl.querySelector("[data-clas-modal-buttons]").innerHTML = footer();
    if (focus) requestAnimationFrame(() => ctx.modalEl.querySelector(focus)?.focus({ preventScroll: true }));
  }

  /* ---------------------------------------------------------------- open */
  function open() {
    const c = classifier();
    if (!c) return;
    /* AC-01: the button AND the direct call need the import permission (Classifiers.Value.Import) */
    if (!ctx.canImport(c)) { ctx.toast("Acces interzis.", "error", "Importă valori"); return; }
    S = { step: "upload", file: null, error: "", table: null, mapping: {}, validated: null, mapError: false, sysError: false, result: null, over: false };
    ctx.openModal("Importă valori", c.denumire, "", "", { kind: "import" });
    render();
  }

  /* ---------------------------------------------------------------- read */
  async function take(file) {
    if (!S || !file) return;
    const c = classifier();
    S.file = { name: file.name, size: file.size, kind: kindOf(file.name) };
    S.table = null; S.mapping = {}; S.validated = null; S.mapError = false; S.sysError = false; S.error = "";
    const reject = (msg) => { S.step = "error"; S.error = msg; render({ focus: "[data-clas-imp-pick]" }); };
    /* AC-03 type, AC-10 size (before reading) */
    if (!S.file.kind) return reject(MSG.type);
    if (file.size > MAX_BYTES) return reject(MSG.size);
    S.step = "loading"; render();
    const fields = fieldsOf(c);
    const known = new Set(fields.flatMap((f) => [norm(f.label), norm(f.id), f.id === "cod" ? "id" : ""]).filter(Boolean));
    let book;
    try {
      const buffer = await file.arrayBuffer();
      if (S.file.kind === "xlsx") book = await window.GEAPXlsx.read(buffer);
      else {
        let text;
        /* US-175 AC-04: CSV must be UTF-8 */
        try { text = new TextDecoder("utf-8", { fatal: true }).decode(buffer); } catch { return reject(MSG.utf8); }
        book = window.GEAPXlsx.csvTable(text);
      }
    } catch {
      return reject(MSG.unreadable);
    }
    if (!S || S.file.name !== file.name) return;
    const table = window.GEAPXlsx.detect(book, { isKnown: (txt) => known.has(norm(txt)), firstRowHeader: S.file.kind === "csv" });
    if (!table || !table.rows.length) return reject(MSG.empty);
    if (table.rows.length > MAX_ROWS) return reject(MSG.rows);
    S.table = table;
    /* US-175 AC-05: same names map themselves */
    fields.forEach((f) => {
      const names = new Set([norm(f.label), norm(f.id), f.id === "cod" ? "id" : ""].filter(Boolean));
      const i = table.headers.findIndex((h) => h && names.has(norm(h)));
      S.mapping[f.id] = i >= 0 ? String(i) : "";
    });
    S.step = "map";
    render({ focus: "[data-clas-imp-validate]" });
  }

  /* ---------------------------------------------------------------- validate (dry run) */
  const pad = (n) => String(n).padStart(2, "0");
  function toIso(raw) {
    const v = String(raw || "").trim();
    if (!v) return "";
    let y, m, d;
    let x = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (x) [, y, m, d] = x.map(Number);
    else if ((x = v.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/))) { d = Number(x[1]); m = Number(x[2]); y = Number(x[3]); }
    else if (/^\d{5}$/.test(v)) return new Date(Date.UTC(1899, 11, 30) + Number(v) * 86400000).toISOString().slice(0, 10);
    else return null;
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
    return `${y}-${pad(m)}-${pad(d)}`;
  }
  function rowsOf(c) {
    const fields = fieldsOf(c);
    return S.table.rows.map((row) => {
      const o = { r: row.r };
      fields.forEach((f) => { const i = S.mapping[f.id]; o[f.id] = i === "" || i == null ? "" : String(row.cells[Number(i)] ?? "").trim(); });
      return o;
    });
  }
  function validate() {
    const c = classifier();
    S.sysError = false;
    S.mapError = REQUIRED.some((k) => (S.mapping[k] ?? "") === "");
    S.validated = null;
    if (S.mapError) { render({ focus: `#clas-imp-map-${REQUIRED.find((k) => (S.mapping[k] ?? "") === "")}` }); return; }
    const defs = ctx.fieldTypes().defaults;
    const limit = Number(c.limitaDenumiri || defs.limitaDenumiri || 200);
    const intIds = (c.idFormat || defs.idFormat) === "INT" && (c.valori || []).every((v) => /^\d+$/.test(v.cod));
    const errors = [];
    const seen = new Set();
    const rows = rowsOf(c);
    rows.forEach((o) => {
      const add = (msg) => { if (!errors.some((e) => e.r === o.r && e.msg === msg)) errors.push({ r: o.r, msg }); };
      if (!o.cod || (intIds && !/^\d+$/.test(o.cod))) add(MSG.id);
      else if (seen.has(o.cod)) add(MSG.dup);
      if (o.cod) seen.add(o.cod);
      if (!o.denRo || !o.activ || !o.activDeLa) add(MSG.req);
      if (o.activ && !/^(activ|inactiv)$/i.test(o.activ)) add(MSG.status);
      const start = o.activDeLa ? toIso(o.activDeLa) : "";
      const end = o.activPanaLa ? toIso(o.activPanaLa) : "";
      if (start === null || end === null) add(MSG.date);
      if ([o.denRo, o.denRu, o.denEn].some((t) => t && t.length > limit)) add(MSG.len);
      if (start && end && end < start) add(MSG.order);
    });
    S.validated = { errors, count: rows.length };
    render({ focus: errors.length ? "[data-clas-imp-remove]" : "[data-clas-imp-apply]" });
  }

  /* ---------------------------------------------------------------- import (all or nothing) */
  function audit(c, status, detail) {
    window.GEAPEventTimeline?.log?.({ at: ctx.nowIso(), user: ctx.userName(), role: ctx.roleLabel(), type: "Import valori clasificator", status, detail }, { module: "AdminPortal", authority: c.autoritate || "", objectType: "Clasificator", objectId: c.id, objectVersion: c.versiune || "", related: [] });
  }
  function apply() {
    const c = classifier();
    if (!S?.validated || S.validated.errors.length && !S.sysError) return;
    const kind = KIND_LABEL[S.file.kind];
    /* US-175 AC-12: a system error changes nothing */
    if (demoFails()) {
      S.sysError = true;
      c.jurnal = [{ at: ctx.nowIso(), user: ctx.userName(), type: "Import valori", status: "Eșuat", detail: `${S.file.name} (${kind}): ${MSG.failed}` }, ...(c.jurnal || [])];
      audit(c, "Eșuat", `${S.file.name} (${kind}) · ${MSG.failed}`);
      render({ focus: "[data-clas-imp-apply]" });
      return;
    }
    const fields = fieldsOf(c);
    const extraDefs = (c.campuriExtra || []);
    const rows = rowsOf(c);
    /* counts first: the journal line is built before the draft is mutated */
    const known = new Set((c.valori || []).map((v) => v.cod));
    const updated = rows.filter((o) => known.has(o.cod)).length;
    const created = rows.length - updated;
    const inactivated = rows.filter((o) => !/^activ$/i.test(o.activ)).length;
    const next = ctx.clasEdit(c, (x) => {
      const by = new Map(x.valori.map((v) => [v.cod, v]));
      const before = x.valori.length;
      rows.forEach((o) => {
        const extra = {};
        extraDefs.forEach((f) => {
          const raw = o[f.id];
          if (raw == null || raw === "") return;
          extra[f.id] = f.tip === "Boolean" ? /^(da|true|1|yes)$/i.test(raw) : f.tip === "Număr" && !Number.isNaN(Number(raw)) ? Number(raw) : raw;
        });
        const activ = /^activ$/i.test(o.activ);
        const base = { cod: o.cod, denRo: o.denRo, denRu: o.denRu || null, denEn: o.denEn || null, activ, activDeLa: toIso(o.activDeLa), activPanaLa: toIso(o.activPanaLa) || null, autoInactivat: false };
        if (fields.some((f) => f.id === "parinte")) base.parinte = o.parinte || null;
        const old = by.get(o.cod);
        if (old) Object.assign(old, base, { extra: { ...(old.extra || {}), ...extra } });
        else x.valori.push({ parinte: null, ...base, extra, sursa: "import" });
      });
      x.nrValori = Math.max(x.nrValori || 0, before) + created;
    }, ["Import valori", `Din ${S.file.name} (${kind}): ${ctx.plural(created, "valoare creată", "valori create")}, ${ctx.plural(updated, "actualizată", "actualizate")}, ${ctx.plural(inactivated, "inactivată", "inactivate")}.`]);
    audit(next || c, "Reușit", `${S.file.name} (${kind}) · create ${created} · actualizate ${updated} · inactivate ${inactivated}`);
    S.result = { created, updated, inactivated, failed: 0, total: (next || c).nrValori };
    S.step = "result";
    ctx.refresh();
    render({ focus: "[data-clas-modal-cancel]" });
  }

  /* ---------------------------------------------------------------- events */
  function pick() { ctx.modalEl.querySelector("[data-clas-imp-file]")?.click(); }
  function bind() {
    const m = ctx.modalEl;
    m.addEventListener("click", (event) => {
      if (!S || ctx.state()?.kind !== "import") return;
      const t = event.target;
      if (t.closest('[aria-disabled="true"]')) { event.preventDefault(); return; }
      if (t.closest("[data-clas-imp-drop]") && !t.closest("input")) { pick(); return; }
      if (t.closest("[data-clas-imp-pick]")) { pick(); return; }
      if (t.closest("[data-clas-imp-remove]")) { S.step = "upload"; S.file = null; S.table = null; S.validated = null; S.mapError = false; S.sysError = false; render({ focus: "[data-clas-imp-drop]" }); return; }
      if (t.closest("[data-clas-imp-validate]")) { validate(); return; }
      if (t.closest("[data-clas-imp-apply]")) apply();
    });
    m.addEventListener("keydown", (event) => {
      if (!S || !event.target.closest?.("[data-clas-imp-drop]") || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault(); pick();
    });
    m.addEventListener("change", (event) => {
      if (!S || ctx.state()?.kind !== "import") return;
      const input = event.target.closest("[data-clas-imp-file]");
      if (input?.files?.[0]) { take(input.files[0]); return; }
      const sel = event.target.closest("select[data-clas-imp-map]");
      if (sel) {
        S.mapping[sel.dataset.clasImpMap] = sel.value;
        /* a changed mapping needs a new validation */
        S.validated = null; S.sysError = false;
        if (S.mapError && REQUIRED.every((k) => (S.mapping[k] ?? "") !== "")) S.mapError = false;
        render({ focus: `#clas-imp-map-${sel.dataset.clasImpMap}` });
      }
    });
    const zone = (event) => event.target.closest?.("[data-clas-imp-drop]");
    m.addEventListener("dragover", (event) => {
      if (!S || !zone(event)) return;
      event.preventDefault();
      if (!S.over) { S.over = true; zone(event).classList.add("dropzone--active"); }
    });
    m.addEventListener("dragleave", (event) => {
      if (!S || !zone(event) || zone(event).contains(event.relatedTarget)) return;
      S.over = false; zone(event).classList.remove("dropzone--active");
    });
    m.addEventListener("drop", (event) => {
      if (!S || !zone(event)) return;
      event.preventDefault(); S.over = false;
      const f = event.dataTransfer?.files?.[0];
      if (f) take(f);
    });
  }

  function init(context) {
    if (ctx) return;
    ctx = context;
    if (ctx.modalEl) bind();
  }

  window.GEAPClasImport = { init, open, take, isOpen: () => Boolean(S) && ctx?.state()?.kind === "import", _state: () => S };
})();
