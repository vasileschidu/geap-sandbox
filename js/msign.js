/* =====================================================================================================================
   MSign web — sign documents you upload (msign-upload-v1, 2026-12-03; spec docs/msign/MSign-MUD-alignment.md)
   msign.html + this file + css/msign.css. ONE in-page state machine; everything is simulated (uploads with progress,
   validation by file name / size, phone confirmations with a 5:00 countdown, MoldSign Desktop detection).
   Every part is an existing GEAP / FO component: FO page frame + stepper + mobile step bar + step footer, the FO picker
   drop zone, the shared document card (Uploaded / Uploading / Error), FO fields + field errors, inline notices
   (.message--subtle), FO delivery option cards (radio variant) for methods / certificates, Small tags (GEAPTag),
   the library modal (leave warning, „Nu ai semnătură electronică?”), the empty state (waiting / searching / expired),
   the library primary „Semnează” (no MSign badge inside MSign). New parts (components.md › „MSign web — sign uploaded documents”): middle-truncated file
   name, signature list on a document card, verification code + timer, numbered checklist, XML preview box.

   Layout (msign-v6, 2026-12-04): 2 steps in the slim centred FO column, the drawer step strip (2 steps) left on its edge,
   no divider; phones = the FO mobile step bar. Step 1 „Documente” = upload hero (empty) / GEAP document cards +
   „Adaugă documente” + „Continuă”. Step 2 „Semnare” = one summary row („3 documente · 6,4 MB”, names, „Modifică” → step
   1, documents kept) + „Alege metoda de semnare” (3 duotone tiles; phones only the mobile signature) + the chosen method's part
   inline + „Semnează” (library primary). After sending, the signing modal (v9a) opens over the unchanged page: one code
   + 5:00 per document, one document graphic, success moment, errors with „Înapoi la metode” / „Încearcă din nou”.
   Errors / refusals = inline notice above the tiles with retry. Integration lands on step 2 with the preview (no
   strip). Then the result screen. No Rezumat (the summary row replaces it).

   Demo states — msign.html?state=<id> (ids kept; v6: ms-01* = step 1, ms-02* / a* / b* / 11* / anim = step 2):
     Documents           ms-01a empty · ms-01b uploading + validating · ms-01c list ready + „Continuă” (2 ready +
                         1 already signed, 3 signatures, one INVALID) · ms-01d mixed errors (Continuă disabled + why) ·
                         ms-01e more than 10 documents · ms-01f network error · ms-01h „Semnături existente” dialog ·
                         ms-01g dragging files over the page
     Step 2 Semnare      ms-02a summary (card stack of 3) + tiles, none chosen · ms-02g one document · ms-02h ten documents (stack) · ms-02i the stack open · ms-02b USB token chosen (= certificates being searched) · ms-02c phone: only
                         mobile signature, open · ms-02d integration PDF preview · ms-02e integration XML preview ·
                         ms-02f „Nu ai semnătură electronică?” dialog
       mobile form       ms-a1a form · ms-a1b field errors · ms-a1c sending · ms-a1d no mobile signature ·
                         ms-a1e IDNP ≠ owner · ms-a1f operator unavailable · ms-a1g network error
       signing modal     (v9a–v9c — non-closable library modal, one document graphic + its code as the hero, test strip
                         „ms-sim”) ms-a2a one document · ms-a2b „2 din 5” · ms-a2c last 60 s · ms-a2f no connection ·
                         ms-a2i phone confirmed (signature + check) · ms-a2d refused (one) · ms-a2e timed out · ms-11a
                         refused 3 din 5 · ms-a2g / ms-a2h success moment
       viewer            ms-01i a document opened from its card (step 1) · ms-10e a signed document (result)
       token / card      ms-b1 searching (token) · ms-b1c searching (ID card guidance) · ms-b2a certificates · ms-b2b the
                         card's certificate · ms-b3a MoldSign Desktop not found · ms-b3b / ms-b3c no certificates ·
                         ms-b4a waiting in MoldSign Desktop (modal) · ms-b4b cancelled there (modal)
       not signed        ms-11a refused · ms-11b failed (modal) · ms-11c certificate can't be used (inline)
     Signing             ms-anim last code → „Telefon: Confirmă” → success in the modal → result („Redă animația”)
     Result              ms-10a signed (download each + „Descarcă tot”) · ms-10b multiple-downloads prompt ·
                         ms-10c download failed, retry · ms-10d leave warning dialog
     Session             ms-e19 session expired (no step)
   Live entry: msign.html (empty upload) · msign.html?integration=pdf|xml (lands on Semnează).
   Live test values (A1): IDNP 2003004005008 is valid (any 13 digits with a valid check digit work); phone 60000001 =
   no mobile signature · 60000002 = IDNP ≠ owner · 60000003 = operator unavailable · any other 0 6x / 7x = success.
   Upload by file name: not .pdf = E01 · > 25 MB = E02 · 11th+ document = E03 · name with „deteriorat” / „parola” = E04
   · name with „semnat” = already signed (3 signatures).
   ===================================================================================================================== */
(function () {
  "use strict";

  const root = document.querySelector("[data-ms-root]");
  if (!root) return;
  const panel = root.querySelector("[data-ms-panel]");
  const stepperEl = root.querySelector("[data-ms-stepper]");
  const progressEl = root.querySelector("[data-ms-progress]");
  const live = root.querySelector("[data-ms-live]");
  const fileInput = document.querySelector("[data-ms-file]");
  const SPRITE = "assets/icons/sprite.svg";
  const MAX_DOCS = 10;
  const MAX_MB = 25;
  const MB = 1024 * 1024;
  const VALID_SECONDS = 300;

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const icon = (id, size = 20, cls = "") => `<svg class="icon${cls ? ` ${cls}` : ""}" width="${size}" height="${size}" aria-hidden="true"><use href="${SPRITE}#icon-${id}"></use></svg>`;
  const tag = (label, tone, opts) => window.GEAPTag ? window.GEAPTag.html(label, tone, opts) : esc(label);
  const isPhone = () => S.forcePhone || window.matchMedia("(max-width: 760px)").matches;
  const plural = (n, one, many) => (n === 1 ? `1 ${one}` : `${n} ${n >= 20 ? "de " : ""}${many}`);
  const sizeLabel = (bytes) => {
    if (bytes < MB) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / MB).toFixed(1).replace(".", ",")} MB`;
  };
  const clock = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;
  const MONTHS = ["ianuarie", "februarie", "martie", "aprilie", "mai", "iunie", "iulie", "august", "septembrie", "octombrie", "noiembrie", "decembrie"];
  const longDate = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  const time = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  const announce = (text) => { const el = document.querySelector("#ms-sign.is-active [data-ms-sign-live]") || live; if (!el) return; el.textContent = ""; window.setTimeout(() => { el.textContent = text; }, 60); };
  const signedName = (name) => name.replace(/(\.pdf)?$/i, "_semnat.pdf");

  /* IDNP: 13 digits, check digit = Σ(digit × 7, 3, 1 repeated over the first 12) mod 10 */
  const idnpValid = (v) => {
    if (!/^\d{13}$/.test(v)) return false;
    let sum = 0;
    for (let i = 0; i < 12; i += 1) sum += Number(v[i]) * [7, 3, 1][i % 3];
    return sum % 10 === Number(v[12]);
  };
  const phoneDigits = (v) => String(v || "").replace(/[\s-]/g, "").replace(/^\+?373/, "").replace(/^0/, "");

  /* ------------------------------------------------------------------------------------------------ demo data */
  const SIGS = [
    { name: "Ion Popescu", at: new Date(2026, 11, 2, 10, 14), valid: true },
    { name: "Maria Rusu", org: "SRL „Global Trader”", idno: "1012600000002", at: new Date(2026, 11, 2, 11, 2), valid: true },
    { name: "Vasile Ciobanu", at: new Date(2026, 11, 2, 15, 40), valid: false }
  ];
  let seq = 0;
  const doc = (name, mb, extra = {}) => ({ id: `d${(seq += 1)}`, name, size: Math.round(mb * MB), status: "ready", progress: 100, ...extra });
  const READY_SET = () => [
    doc("contract-prestari-servicii-2026.pdf", 1.2),
    doc("anexa-1-specificatie-tehnica-si-calendarul-de-livrare-actualizat-decembrie.pdf", 3.4),
    doc("acord-de-colaborare-semnat.pdf", 0.8, { status: "signed", sigs: SIGS })
  ];
  const CERTS_TOKEN = [
    { id: "c-org", name: "Ion Popescu", org: "SRL „Global Trader”" },
    { id: "c-old", name: "Ion Popescu", expired: "A expirat pe 14 martie 2026. Nu se mai poate folosi." }
  ];
  const CERTS_CARD = [
    { id: "c-card", name: "Ion Popescu", card: true },
    { id: "c-org", name: "Ion Popescu", org: "SRL „Global Trader”" }
  ];
  const XML_SAMPLE = `<?xml version="1.0" encoding="UTF-8"?>
<Cerere xmlns="urn:md:geap:cerere:1.0">
  <Numar>C004575/2026</Numar>
  <Data>2026-12-03</Data>
  <Serviciu>Autorizație sanitară de funcționare</Serviciu>
  <Solicitant>
    <Denumire>FARMACIA FAMILIEI S.R.L.</Denumire>
    <IDNO>1003600122384</IDNO>
    <Adresa>mun. Chișinău, str. Alba Iulia 20</Adresa>
  </Solicitant>
  <Reprezentant>
    <Nume>Ion Moraru</Nume>
    <IDNP>2003004005008</IDNP>
  </Reprezentant>
  <Obiect>
    <Denumire>Farmacia „Familia” nr. 3</Denumire>
    <Suprafata unitate="m2">142.5</Suprafata>
  </Obiect>
</Cerere>`;

  /* ------------------------------------------------------------------------------------------------ state */
  /* tiles: big duotone EVO App icons (multi-colour <img>, never recoloured) + one line „what you need · where you sign” */
  const METHODS = {
    mobile: { title: "Semnătură mobilă", short: "semnătura mobilă", img: "sim-signature-duotone", line: "Cartelă SIM cu semnătură mobilă · confirmi pe telefon" },
    token: { title: "Token USB", short: "tokenul USB", img: "stick-signature-duotone", line: "Token conectat la calculator · semnezi în MoldSign Desktop" },
    card: { title: "Buletin de identitate", short: "buletinul de identitate", img: "id-signature-duotone", line: "Buletin cu cip și cititor de carduri · semnezi în MoldSign Desktop" }
  };
  const methodImg = (k, size = 48) => `<img class="ms-method-img" src="assets/images/msign/${METHODS[k].img}.svg" width="${size}" height="${size}" alt="">`;
  const fresh = () => ({
    screen: "upload", docs: [], net: false, integration: null, method: null, forcePhone: false, hold: false, signing: false,
    a1: { idnp: "", phone: "", errors: {}, loading: false, problem: null },
    a2: { code: "4821", codes: null, left: VALID_SECONDS, index: 0, offline: false, phase: null },
    b: { certs: [], selected: null, b3: "desktop" },
    done: { downloaded: new Set(), failed: new Set(), prompt: false, at: new Date() },
    fail: { reason: "refused", index: 0 }
  });
  let S = fresh();
  const timers = new Set();
  const later = (fn, ms) => { const t = window.setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
  const clearTimers = () => { timers.forEach((t) => window.clearTimeout(t)); timers.clear(); window.clearInterval(S.tick); };
  const isDemo = () => Boolean(document.documentElement.dataset.demoLink);

  /* ------------------------------------------------------------------------------------------------ documents */
  const signable = () => (S.integration ? [S.integration.doc] : S.docs).filter((d) => d.status === "ready" || d.status === "signed");
  const busy = () => S.docs.some((d) => d.status === "uploading" || d.status === "validating");
  const blocked = () => S.docs.filter((d) => d.status === "error");
  /* E03: the documents past the 10th signable one carry the count error (recomputed on every change) */
  function applyCount() {
    let n = 0;
    S.docs.forEach((d) => {
      if (d.status === "error" && d.error === "count") { d.status = d.base || "ready"; delete d.error; }
      if (d.status === "ready" || d.status === "signed" || d.status === "uploading" || d.status === "validating") {
        n += 1;
        if (n > MAX_DOCS && (d.status === "ready" || d.status === "signed")) { d.base = d.status; d.status = "error"; d.error = "count"; }
      }
    });
  }
  const ERR = {
    type: "Nu este un fișier PDF. Poți semna doar documente PDF.",
    size: `Fișierul are peste ${MAX_MB} MB. Poți încărca fișiere de cel mult ${MAX_MB} MB.`,
    count: `Poți semna cel mult ${MAX_DOCS} documente odată. Elimină documentele în plus.`,
    damaged: "Fișierul nu poate fi citit. Poate fi deteriorat sau protejat cu parolă.",
    network: "Încărcarea s-a întrerupt. Verifică conexiunea și reîncearcă."
  };
  function verdict(d) {
    if (!/\.pdf$/i.test(d.name)) return { status: "error", error: "type" };
    if (d.size > MAX_MB * MB) return { status: "error", error: "size" };
    if (/deteriorat|parola|damaged/i.test(d.name)) return { status: "error", error: "damaged" };
    if (/semnat/i.test(d.name)) return { status: "signed", sigs: SIGS };
    return { status: "ready" };
  }
  function addFiles(files) {
    [...files].forEach((f) => {
      const d = { id: `d${(seq += 1)}`, name: f.name, size: f.size, status: "uploading", progress: 0 };
      S.docs.push(d);
      runUpload(d);
    });
    applyCount();
    announce(`Se încarcă ${plural(files.length, "document", "documente")}.`);
    render();
  }
  function runUpload(d) {
    /* type / size are known at once — no upload for files that can never be signed */
    const early = verdict(d);
    if (early.error === "type" || early.error === "size") { Object.assign(d, early, { progress: 100 }); return; }
    const step = () => {
      if (!S.docs.includes(d) || d.status !== "uploading") return;
      if (S.net) { d.status = "error"; d.error = "network"; render(); return; }
      d.progress = Math.min(100, d.progress + 18 + Math.round(Math.random() * 14));
      if (d.progress >= 100) {
        d.status = "validating";
        render();
        later(() => {
          if (!S.docs.includes(d)) return;
          Object.assign(d, verdict(d));
          applyCount();
          announce(d.status === "error" ? `${d.name}: ${ERR[d.error]}` : `${d.name} este gata de semnat.`);
          render();
        }, 900);
        return;
      }
      updateUploadRow(d);
      later(step, 260);
    };
    later(step, 200);
  }
  /* progress ticks only touch the row (no full redraw → focus and hover stay put) */
  function updateUploadRow(d) {
    const row = panel.querySelector(`[data-ms-doc="${d.id}"]`);
    if (!row) return render();
    const bar = row.querySelector("[role=progressbar]");
    bar?.setAttribute("aria-valuenow", String(d.progress));
    const fill = row.querySelector(".e-permits-fo-file-item__progress-bar");
    if (fill) fill.style.width = `${d.progress}%`;
    const pct = row.querySelector("[data-ms-pct]");
    if (pct) pct.textContent = `Se încarcă ${d.progress}%`;
  }

  /* ------------------------------------------------------------------------------------------------ parts */
  /* file names = ONE line (user 2026-12-08): the start ellipsises, the extension („.pdf”) always stays at the end; the
     full name in the library cell tooltip when it is really cut (data-cell-tooltip on the clipped part) */
  function nameHtml(name, cls = "") {
    const dot = name.lastIndexOf(".");
    const cut = dot > 0 && name.length - dot <= 6 ? dot : name.length;
    const start = name.slice(0, cut);
    const end = name.slice(cut);
    return `<span class="ms-name${cls ? ` ${cls}` : ""}"><span class="ms-name__start" data-cell-tooltip="${esc(name)}">${esc(start)}</span>${end ? `<span class="ms-name__end">${esc(end)}</span>` : ""}</span>`;
  }
  /* file meta = size · FORMAT (user 2026-12-04: „2,4 MB · PDF”; format = the extension in capitals, XML for XML) */
  const fmt = (name) => (/\.([a-z0-9]+)$/i.exec(name)?.[1] || "").toUpperCase();
  const fileMeta = (d, bytes = d.size) => [esc(sizeLabel(bytes)), esc(fmt(d.name))];
  const metaHtml = (parts) => `<div class="e-permits-fo-lib-item__meta e-permits-fo-doc-meta"><span class="e-permits-fo-doc-meta__line">${parts.filter(Boolean).map((p) => `<span class="e-permits-fo-doc-meta__part">${p}</span>`).join("")}</span></div>`;
  const removeBtn = (d, label) => `<button class="btn btn-strict btn-sm btn-icon-only e-permits-fo-document-remove" type="button" aria-label="${esc(label)} ${esc(d.name)}" data-ms-remove="${d.id}">${icon("cross-large", 16)}</button>`;

  /* signatures already on a document = the shared event timeline (GEAPEventTimeline.listHtml, the BO Jurnal / Cabinet
     Istoric), in signing order: „Semnat de …” · date, time · organisation + IDNO; valid = green check, invalid = red
     marker + „Semnătură nevalidă” as the title (v9c, no tag); > 3 = the first 2 + „Arată toate (N)” */
  const isoLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T${time(d)}`;
  /* the dialog body: every earlier signature on the shared timeline */
  function sigsHtml(d) {
    const list = d.sigs || [];
    if (!list.length || !window.GEAPEventTimeline) return "";
    /* v9c (user): an invalid row must not read „Semnat de …” — line 1 „Semnătură nevalidă” (danger, red marker, no tag:
       it repeated line 1 and got cut), line 2 „<name> · <date, time>” */
    const events = list.map((s) => (s.valid
      ? { type: `Semnat de ${s.name}`, at: isoLocal(s.at), user: s.org ? `${s.org}, IDNO ${s.idno}` : "", tone: "success", status: "Validă" }
      : { type: "Semnătură nevalidă", user: s.name, role: `${longDate(s.at)}, ${time(s.at)}`, context: s.org ? [`${s.org}, IDNO ${s.idno}`] : null, tone: "danger", status: "Semnătură nevalidă", statusTag: false }));
    return window.GEAPEventTimeline.listHtml(events);
  }
  const invalidCount = (d) => (d.sigs || []).filter((x) => !x.valid).length;
  /* signed = the GEAP FO_DOC_SIGNED_TAG 1:1 (js/e-permits-acte-permisive.js): blue subtle Small tag + signature icon */
  const FO_DOC_SIGNED_TAG = '<span class="status-tag status-tag--brand is-subtle status-tag--small e-permits-fo-doc-tag"><svg class="icon" aria-hidden="true"><use href="assets/icons/sprite.svg#icon-signature"></use></svg>Semnat electronic</span>';

  /* v9c: the name opens the document = the FO `foDocNameHtml(doc, { open: true })` 1:1 — a real button „Deschide <name>”
     (library strict link + `.stretched-link`: the whole card is the hit area, card hover / focus ring from
     e-permits-acte-permisive.css doc-card-hover-v1; × / actions / „3 semnături” stay above it) */
  const docNameBtn = (d, name) => `<button class="link link-strict link-sm link-no-underline stretched-link e-permits-fo-lib-item__title e-permits-fo-doc-name" type="button" aria-haspopup="dialog" aria-label="Deschide ${esc(name)}" data-ms-view="${d.id}">${nameHtml(name)}</button>`;

  /* the shared document card (Uploaded / Uploading / Error) — FO picker rows 1:1 */
  function docCard(d, { removable = true, action = "", meta = null, signed = false, sigs = false, signing = false, open = true } = {}) {
    const removeLabel = d.status === "uploading" ? "Anulează încărcarea" : "Elimină";
    const rm = removable ? removeBtn(d, removeLabel) : "";
    if (d.status === "uploading" || d.status === "validating") {
      const up = d.status === "uploading";
      return `<div class="e-permits-fo-file-item is-uploading ms-doc" data-ms-doc="${d.id}">
          <span class="e-permits-fo-lib-item__icon e-permits-fo-file-item__spinner" aria-hidden="true"><span class="spinner spinner--small spinner--brand"></span></span>
          <div class="e-permits-fo-lib-item__content">
            <div class="e-permits-fo-lib-item__title-row e-permits-fo-doc-title-row"><span class="e-permits-fo-lib-item__title">${nameHtml(d.name)}</span></div>
            ${metaHtml([...fileMeta(d), up ? `<span data-ms-pct>Se încarcă ${d.progress}%</span>` : "Se verifică documentul…"])}
          </div>
          ${rm}
          ${up ? `<span class="e-permits-fo-file-item__progress" role="progressbar" aria-label="Încărcare ${esc(d.name)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${d.progress}"><span class="e-permits-fo-file-item__progress-bar ms-progress-fill" data-ms-fill="${d.progress}"></span></span>` : ""}
        </div>`;
    }
    if (d.status === "error") {
      /* network: the page notice carries „Reîncearcă” for every interrupted file (the card keeps only its ×) */
      const retry = "";
      return `<div class="e-permits-fo-doc-error ms-doc-wrap" data-ms-doc="${d.id}">
          <div class="e-permits-fo-file-item is-error ms-doc">
            <img class="e-permits-fo-lib-item__icon" src="assets/icons/document-uploaded.svg" width="24" height="24" alt="">
            <div class="e-permits-fo-lib-item__content">
              <div class="e-permits-fo-lib-item__title-row e-permits-fo-doc-title-row"><span class="e-permits-fo-lib-item__title">${nameHtml(d.name)}</span></div>
              ${metaHtml(fileMeta(d))}
            </div>
            ${retry}${removable ? removeBtn(d, "Elimină fișierul respins") : ""}
          </div>
          <span class="message message--inline message--error e-permits-fo-field__error" id="ms-err-${d.id}">${icon("circle-error-filled", 20)}<span>${esc(ERR[d.error])}</span></span>
        </div>`;
    }
    /* the GEAP document card 1:1 (FO foDocContentHtml / BO renderDosarDocItem / Cabinet docRowHtml): icon 24, title row
       (name + FO_DOC_SIGNED_TAG „Semnat electronic” beside it), meta line size · status · „3 semnături” link (opens
       „Semnături existente”) · „1 nevalidă” in danger text */
    /* tags only when something differs (user 2026-12-04): „Semnat electronic”, errors; a ready document has none */
    const isSigned = signed || d.status === "signed";
    const name = signed ? signedName(d.name) : d.name;
    const n = d.sigs?.length || 0;
    const bad = invalidCount(d);
    const sigParts = sigs && n
      ? [`<button class="link link-primary link-sm ms-link-btn ms-sigs-link" type="button" aria-haspopup="dialog" aria-label="${esc(plural(n, "semnătură existentă", "semnături existente"))} pe ${esc(d.name)}" data-ms-sigs="${d.id}">${esc(plural(n, "semnătură", "semnături"))}</button>`,
        bad ? `<span class="ms-sigs-invalid">${bad === 1 ? "1 nevalidă" : `${bad} nevalide`}</span>` : ""]
      : [];
    /* signing (msign-v5 animation): a signature stroke draws over the icon, then „Se semnează…” turns into the blue
       „Semnat electronic” tag (both stacked in one grid cell, CSS swaps them) */
    if (signing) {
      return `<div class="e-permits-fo-file-item is-uploaded ms-doc ms-doc--signing" data-ms-doc="${d.id}">
          <span class="e-permits-fo-lib-item__icon ms-sign-icon" aria-hidden="true">
            <img src="assets/icons/document-uploaded.svg" width="24" height="24" alt="">
            <svg class="ms-sign-stroke" viewBox="0 0 24 24" focusable="false"><path pathLength="1" d="M3.5 17.5c1.6-2.6 2.8-4.4 3.6-4.4 1 0 .2 3.6 1.3 3.6 1 0 2-3.4 3.1-3.4.9 0 .6 2.2 1.5 2.2.8 0 1.6-1.2 2.4-1.2.7 0 1 .9 1.8.9h3.3"/></svg>
          </span>
          <div class="e-permits-fo-lib-item__content">
            <div class="e-permits-fo-lib-item__title-row e-permits-fo-doc-title-row">
              <span class="e-permits-fo-lib-item__title">${nameHtml(d.name)}</span>
              <span class="e-permits-fo-doc-tags ms-sign-tags"><span class="ms-sign-tags__wait">${tag("Se semnează…", "neutral")}</span><span class="ms-sign-tags__done">${FO_DOC_SIGNED_TAG}</span></span>
            </div>
            ${metaHtml(fileMeta(d))}
          </div>
        </div>`;
    }
    const card = `<div class="e-permits-fo-file-item is-uploaded ms-doc" data-ms-doc="${d.id}">
        <img class="e-permits-fo-lib-item__icon" src="assets/icons/${signed ? "document-generated" : "document-uploaded"}.svg" width="24" height="24" alt="">
        <div class="e-permits-fo-lib-item__content">
          <div class="e-permits-fo-lib-item__title-row e-permits-fo-doc-title-row">
            ${open ? docNameBtn(d, name) : `<span class="e-permits-fo-lib-item__title" data-cell-tooltip>${esc(name)}</span>`}
            ${isSigned ? `<span class="e-permits-fo-doc-tags">${FO_DOC_SIGNED_TAG}</span>` : ""}
          </div>
          ${metaHtml([...(meta || fileMeta(d)), ...sigParts])}
        </div>
        ${action}${rm}
      </div>`;
    return card;
  }
  const notice = (tone, html, { role = "status", cls = "", iconId } = {}) => {
    const ICONS = { info: "circle-info-filled", success: "circle-checkmark-filled", warning: "warning-filled", error: "circle-error-filled" };
    return `<div class="message message--subtle banner--${tone}${cls ? ` ${cls}` : ""}" role="${role}">
      <span class="banner__icon">${icon(iconId || ICONS[tone], 20)}</span>
      <div class="banner__content"><p class="banner__text">${html}</p></div>
    </div>`;
  };
  const header = (title, lead = "") => `<header class="e-permits-fo-form__header"><h1 id="ms-title" tabindex="-1">${esc(title)}</h1>${lead ? `<p class="ms-lead">${lead}</p>` : ""}</header>`;
  const section = (title, body, { id = "", cls = "" } = {}) => `<section class="ms-section${cls ? ` ${cls}` : ""}"${id ? ` aria-labelledby="${id}"` : ""}>${title ? `<h2 class="ms-section__title"${id ? ` id="${id}"` : ""}>${esc(title)}</h2>` : ""}${body}</section>`;
  /* „Înainte” = the FO next button (mirrored arrow after the label); any other icon leads its label (library order) */
  const next = (label, attrs, { reason = "", iconId = "arrow-left", cls = "" } = {}) => {
    const arrow = iconId === "arrow-left";
    const dis = reason ? ` aria-disabled="true" data-tooltip-reason="${esc(reason)}"` : "";
    return `<button class="btn btn-primary${arrow ? " e-permits-fo-next" : ""}${cls ? ` ${cls}` : ""}" type="button" ${attrs}${dis}>${!arrow && iconId ? icon(iconId, 20) : ""}<span>${esc(label)}</span>${arrow ? icon(iconId, 20) : ""}</button>`;
  };
  /* „Semnează” / retries = the library primary button, the same size as „Continuă” (FO footer Large), label only. The
     MSign Badge Button is the ENTRY into MSign from another service (GEAP / FO); inside MSign it does not apply. */
  const msignBtn = (label, attrs, reason = "") => `<button class="btn btn-primary" type="button" ${attrs}${reason ? ` aria-disabled="true" data-tooltip-reason="${esc(reason)}"` : ""}><span>${esc(label)}</span></button>`;
  const footer = (left, right) => `<footer class="e-permits-fo-form__footer e-permits-fo-form__footer--actions-only ms-footer-actions">
      <div class="e-permits-fo-form__actions${left ? " e-permits-fo-form__actions--with-draft" : ""}">${left || ""}<div class="e-permits-fo-form__actions-primary">${right || ""}</div></div>
    </footer>`;

  /* ------------------------------------------------------------------------------------------------ screens */
  /* method tiles: the FO option card (radio variant) as a tile — duotone icon 48 on top, title, one line; 3 equal
     columns (stacked when the row is too narrow); phones: only the mobile signature, already chosen (MS-02: token + ID
     card hidden in a mobile browser; disabled tiles tried 2026-12-07, back to hidden) */
  function methodsHtml() {
    const phone = isPhone();
    const keys = phone ? ["mobile"] : ["mobile", "token", "card"];
    const sel = phone ? "mobile" : S.method;
    const tiles = keys.map((k) => {
      const m = METHODS[k];
      return `<div class="ms-method-wrap e-permits-hover-surface"><label class="e-permits-fo-delivery-option e-permits-fo-delivery-option--radio ms-method${sel === k ? " is-selected" : ""}">
          <input class="e-permits-fo-delivery-option__input" type="radio" name="ms-method" value="${k}"${sel === k ? " checked" : ""} aria-describedby="ms-method-${k}-line" data-ms-method>
          <span class="e-permits-fo-delivery-option__content">
            <span class="ms-method__icon" aria-hidden="true">${methodImg(k, phone ? 24 : 28)}</span>
            <span class="e-permits-fo-delivery-option__copy">
              <span class="e-permits-fo-delivery-option__title-row"><span class="e-permits-fo-delivery-option__title">${esc(m.title)}</span></span>
              <span class="e-permits-fo-delivery-option__description" id="ms-method-${k}-line">${esc(phone ? "Pe telefon poți semna doar cu semnătura mobilă." : m.line)}</span>
            </span>
          </span>
          ${phone
            /* phones (user 2026-12-08): the only method = nothing to toggle, so a blue check instead of the radio */
            ? `<span class="e-permits-fo-delivery-option__radio ms-method__check" aria-hidden="true">${icon("circle-checkmark-filled", 20)}</span>`
            : '<span class="radio radio--small e-permits-fo-delivery-option__radio" aria-hidden="true"><span class="radio-custom"></span></span>'}
        </label></div>`;
    }).join("");
    /* phones (user 2026-12-08): the one tile stays (selected, check), no „Alege metoda de semnare” heading; its line says
       why it is the only one (the hanging note was dropped to save space), then the link */
    if (phone) return `<section class="ms-section ms-methods-phone" aria-label="Metoda de semnare">
        <fieldset class="ms-options ms-methods is-single">
          <legend class="u-visually-hidden">Metoda de semnare</legend>
          ${tiles}
        </fieldset>
        <button class="link link-primary link-md ms-link-btn" type="button" aria-haspopup="dialog" data-ms-nosig>Nu ai semnătură electronică?</button>
      </section>`;
    return section("", `
        <div class="ms-section__head">
          <h2 class="ms-section__title" id="ms-method-title">Alege metoda de semnare</h2>
          <button class="link link-primary link-md ms-link-btn" type="button" aria-haspopup="dialog" data-ms-nosig>Nu ai semnătură electronică?</button>
        </div>
        <fieldset class="ms-options ms-methods${phone ? " is-single" : ""}">
          <legend class="u-visually-hidden">Metoda de semnare</legend>
          ${tiles}
        </fieldset>
`, { id: "ms-method-title" });
  }

  function fieldErr(id, msg) {
    return msg ? `<span class="message message--inline message--error e-permits-fo-field__error" id="${id}-error">${icon("circle-error-filled", 20)}<span>${esc(msg)}</span></span>` : "";
  }
  const A1_PROBLEMS = {
    nomobile: ["error", "<strong>Acest număr nu are semnătură mobilă activată.</strong> Verifică numărul sau alege altă metodă de semnare."],
    mismatch: ["error", "<strong>IDNP-ul nu corespunde titularului acestui număr.</strong> Verifică IDNP-ul și numărul de telefon."],
    operator: ["warning", "<strong>Operatorul de telefonie mobilă nu răspunde acum.</strong> Încearcă din nou peste câteva minute sau alege altă metodă."],
    network: ["error", "<strong>Nu există conexiune la internet.</strong> Datele introduse se păstrează. Reîncearcă când revine conexiunea."]
  };
  function a1Check(field) {
    const a = S.a1;
    if (field === "idnp") {
      const v = a.idnp;
      a.errors.idnp = !v ? "Introdu IDNP-ul." : "";
    }
    if (field === "phone") {
      const v = phoneDigits(a.phone);
      a.errors.phone = !v ? "Introdu numărul de telefon." : "";
    }
  }
  /* demo (2026-12-07): any non-empty IDNP and phone go through — only „required” is checked */
  const a1Ok = () => !!S.a1.idnp && !!phoneDigits(S.a1.phone);
  /* phone field = the FO full-flow field (.e-permits-fo-phone) with a FIXED 🇲🇩 +373 prefix (v8g, user: only Moldovan
     numbers can sign with mobile signature — no code list, no chevron) */
  const PHONE_CODES = [{ flag: "🇲🇩", code: "+373" }]; /* Moldova only: mobile signature = Moldovan SIM */
  const codeOf = () => PHONE_CODES.find((c) => c.code === S.a1.country) || PHONE_CODES[0];
  const dialOf = () => codeOf().code;
  /* as you type, same mask as the FO field: +373 = „69 123 456” (8 digits max, pasted „+37369123456” / „069123456”
     normalised), other codes groups of 3 */
  const fmtPhone = (raw, code) => {
    let d = String(raw || "").replace(/\D/g, "");
    if (code === "+373") {
      if (d.startsWith("373") && d.length > 8) d = d.slice(3);
      if (d.startsWith("0") && d.length === 9) d = d.slice(1);
      d = d.slice(0, 8);
      return [d.slice(0, 2), d.slice(2, 5), d.slice(5)].filter(Boolean).join(" ");
    }
    return d.slice(0, 12).replace(/(\d{3})(?=\d)/g, "$1 ");
  };
  const maskPhoneInput = (input) => {
    const before = input.value;
    const caret = input.selectionStart ?? before.length;
    const digitsBefore = before.slice(0, caret).replace(/\D/g, "").length;
    const out = fmtPhone(before, dialOf());
    if (out === before) return;
    const dropped = before.replace(/\D/g, "").length - out.replace(/\D/g, "").length;
    let target = Math.max(0, digitsBefore - (caret >= before.length ? dropped : 0));
    input.value = out;
    let pos = 0;
    while (target > 0 && pos < out.length) { if (/\d/.test(out[pos])) target -= 1; pos += 1; }
    if (document.activeElement === input) input.setSelectionRange(pos, pos);
  };

  /* the chosen method's part, full width BELOW the tiles (one open at a time) */
  const panelSection = (title, body) => `<section class="ms-section ms-method-panel" aria-labelledby="ms-panel-title"><h2 class="ms-section__title" id="ms-panel-title" tabindex="-1">${esc(title)}</h2>${body}</section>`;
  function panelMobile() {
    const a = S.a1;
    const p = a.problem && A1_PROBLEMS[a.problem];
    const retry = a.problem === "network" ? `<button class="btn btn-outline-strict btn-md" type="button" data-ms-next="a1">${icon("rotate-arrow", 20)}<span>Reîncearcă</span></button>` : "";
    const idnpErr = a.errors.idnp;
    const phoneErr = a.errors.phone;
    const dis = a.loading ? " disabled" : "";
    const cc = codeOf();
    return panelSection("Datele semnăturii mobile", `
        ${p ? `<div class="ms-problem">${notice(p[0], p[1], { role: "alert" })}${retry}</div>` : ""}
        <div class="ms-fields">
          <div class="e-permits-fo-field">
            <div class="e-permits-fo-field__label-counter">
              <label for="ms-idnp">IDNP <span class="e-permits-fo-required" aria-label="obligatoriu">${icon("asterisk", 12)}</span></label>
              <span class="e-permits-fo-field__counter" aria-hidden="true">${a.idnp.length}/13</span>
            </div>
            <div class="e-permits-fo-input${idnpErr ? " is-error" : ""}${a.loading ? " is-disabled" : ""}">
              <input id="ms-idnp" type="text" inputmode="numeric" maxlength="13" placeholder="Introdu IDNP" autocomplete="off" value="${esc(a.idnp)}" aria-required="true"${idnpErr ? ' aria-invalid="true" aria-describedby="ms-idnp-error"' : ' aria-describedby="ms-idnp-hint"'}${dis} data-ms-a1="idnp">
            </div>
            ${idnpErr ? fieldErr("ms-idnp", idnpErr) : '<p class="e-permits-fo-field__hint" id="ms-idnp-hint">13 cifre, de pe buletinul de identitate</p>'}
          </div>
          <div class="e-permits-fo-field">
            <label for="ms-phone">Număr de telefon <span class="e-permits-fo-required" aria-label="obligatoriu">${icon("asterisk", 12)}</span></label>
            <div class="e-permits-fo-phone e-permits-fo-phone--editable${phoneErr ? " is-error" : ""}${a.loading ? " is-disabled" : ""}" data-ms-phone-code>
              <span class="e-permits-fo-phone__prefix e-permits-fo-phone__prefix--static"><span aria-hidden="true">🇲🇩</span><span>+373</span></span>
              <input id="ms-phone" type="tel" inputmode="tel" placeholder="60 999 999" autocomplete="tel-national" value="${esc(a.phone)}" aria-required="true"${phoneErr ? ' aria-invalid="true" aria-describedby="ms-phone-error"' : ' aria-describedby="ms-phone-hint"'}${dis} data-ms-a1="phone">
            </div>
            ${phoneErr ? fieldErr("ms-phone", phoneErr) : '<p class="e-permits-fo-field__hint" id="ms-phone-hint">Numărul cartelei SIM cu semnătura mobilă</p>'}
          </div>
        </div>`);
  }
  const cardChecklist = () => `
        <ol class="ms-checklist">
          <li><span class="ms-checklist__n" aria-hidden="true">1</span><span>Conectează cititorul de carduri la calculator.</span></li>
          <li><span class="ms-checklist__n" aria-hidden="true">2</span><span>Introdu buletinul în cititor, cu cipul auriu în față și spre interiorul cititorului.</span></li>
          <li><span class="ms-checklist__n" aria-hidden="true">3</span><span>Lasă buletinul în cititor până la finalul semnării.</span></li>
        </ol>`;
  /* ms-insert-v1 (user 2026-12-08): while the certificates are searched, the token / ID card methods show a looping
     „how to” scene instead of the spinner (v4: no hand — the device moves on its own), loop until the device is found. The empty-state box (dashed, centred) + title / line stay; reduced motion = the inserted
     still frame. Colours = tokens via classes in css/msign.css (.ms-insert…). */
  /* ms-insert-v4: the EVO ID card artwork (assets/evo/id-card-front.png, 480², card turned ~8° on white) mapped flat onto
     the rect x y w h — affine from its measured corners (top-left 27.2,125.1 · top edge 386.1,−54.7 · left edge 33.2,230.6) */
  function cardMatrix(x, y, w, h) {
    const tl = [27.2, 125.1], a = [386.1, -54.7], b = [33.2, 230.6];
    const det = a[0] * b[1] - b[0] * a[1];
    const m = [w * b[1] / det, -h * a[1] / det, -w * b[0] / det, h * a[0] / det];
    const e = x - (m[0] * tl[0] + m[2] * tl[1]);
    const f = y - (m[1] * tl[0] + m[3] * tl[1]);
    return `matrix(${[...m, e, f].map((v) => +v.toFixed(5)).join(" ")})`;
  }
  function insertArt(card) {
    /* ms-insert-v4 (user 2026-12-09 „in the style of the signing documents, no hand, senior level”): top view in the
       signing sheet's language — the computer's side edge = the grey sheet (secondary fill, soft shadow, fading out
       to the left like the A4 sheet fades at its top) with its USB port; ONE thing moves on one axis:
       token = white USB-A token (metal plug with the two square holes, green LED, blue mark, keyring hole) slides into
       the port, the LED blinks, it slides back; card = white swivel reader (round button, LED, slot) plugged in,
       turned 90°, the EVO ID card (assets/evo/id-card-front.png, straightened + clipped to the card corners) slides
       into its slot chip end first, the LED lights, it slides out. Research: docs/msign/insert-illustration-research.md.
       Colours = tokens via classes (css/msign.css .ms-ins-*). */
    const p = card ? "msc" : "mst";
    const edge = card ? 136 : 180; /* the computer's side edge (port centre y 100) */
    const ring = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
    const defs = `<defs>
          <linearGradient id="${p}-slab" x1="0" y1="0" x2="0" y2="1"><stop class="ms-ins-s-slab1" offset="0"/><stop class="ms-ins-s-slab2" offset="1"/></linearGradient>
          <linearGradient id="${p}-white" x1="0" y1="0" x2="0" y2="1"><stop class="ms-ins-s-white1" offset="0"/><stop class="ms-ins-s-white2" offset="1"/></linearGradient>
          <linearGradient id="${p}-metal" x1="0" y1="0" x2="0" y2="1"><stop class="ms-ins-s-metal1" offset="0"/><stop class="ms-ins-s-metal2" offset="0.45"/><stop class="ms-ins-s-metal1" offset="1"/></linearGradient>
          <linearGradient id="${p}-brand" x1="0" y1="0" x2="1" y2="1"><stop class="ms-ins-s-brand1" offset="0"/><stop class="ms-ins-s-brand2" offset="1"/></linearGradient>
          <linearGradient id="${p}-fade" gradientUnits="userSpaceOnUse" x1="8" y1="0" x2="${edge - 60}" y2="0"><stop class="ms-ins-s-mask0" offset="0"/><stop class="ms-ins-s-mask1" offset="1"/></linearGradient>
          <linearGradient id="${p}-fadev" gradientUnits="userSpaceOnUse" x1="0" y1="200" x2="0" y2="160"><stop class="ms-ins-s-mask0" offset="0"/><stop class="ms-ins-s-mask1" offset="1"/></linearGradient>
          <mask id="${p}-m" maskUnits="userSpaceOnUse" x="0" y="0" width="360" height="200"><rect x="0" y="0" width="360" height="200" fill="url(#${p}-fade)"/></mask>
          <mask id="${p}-mv" maskUnits="userSpaceOnUse" x="0" y="0" width="360" height="200"><rect x="0" y="0" width="360" height="200" fill="url(#${p}-fadev)"/></mask>
          <filter id="${p}-sh" x="-30%" y="-40%" width="160%" height="190%"><feDropShadow class="ms-ins-sh1" dx="0" dy="1" stdDeviation="1.2" result="a"/><feDropShadow class="ms-ins-sh2" in="SourceGraphic" dx="0" dy="6" stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="a"/></feMerge></filter>
          ${card ? `<clipPath id="${p}-cc"><rect x="164" y="57" width="138" height="87" rx="6"/></clipPath>` : ""}
        </defs>`;
    /* the computer's corner: the grey sheet, only its top-right corner shows (fades out left + down) with the USB-A port */
    const computer = `<g mask="url(#${p}-m)"><g mask="url(#${p}-mv)">
          <g filter="url(#${p}-sh)"><rect fill="url(#${p}-slab)" class="ms-ins-slab" x="${edge - 240}" y="34" width="240" height="220" rx="20"/></g>
          <rect class="ms-ins-deck" x="${edge - 236}" y="58" width="204" height="180" rx="12"/>
          <path class="ms-ins-bevel" d="M${edge - 2.5} 56V196"/>
        </g></g>
        <rect class="ms-ins-port" x="${edge - 3}" y="90" width="6" height="20" rx="2"/>`;
    /* USB-A plug (tip at x 0, centre y 0): metal shell + the two square holes */
    const plug = (x) => `<rect fill="url(#${p}-metal)" class="ms-ins-metal" x="${x}" y="-8" width="32" height="16" rx="1.5"/>
            <rect class="ms-ins-hole" x="${x + 6}" y="-5.5" width="4.5" height="4" rx="0.8"/><rect class="ms-ins-hole" x="${x + 6}" y="1.5" width="4.5" height="4" rx="0.8"/>`;
    /* reduced motion: the inserted still frame (css) */
    const led = (cx, cy) => `<circle class="ms-insert__glow" cx="${cx}" cy="${cy}" r="7"/><circle class="ms-insert__led" cx="${cx}" cy="${cy}" r="2.8"/>`;
    const scene = card
      ? `${defs}
        <g class="ms-insert__move">
          <g filter="url(#${p}-sh)"><g clip-path="url(#${p}-cc)">
            <image href="assets/evo/id-card-front.png" width="480" height="480" preserveAspectRatio="none" transform="${cardMatrix(164, 57, 138, 87)}"/>
          </g></g>
          <rect class="ms-ins-cardline" x="164.5" y="57.5" width="137" height="86" rx="5.5"/>
        </g>
        <g transform="translate(${edge - 30} 100)">${plug(0)}</g>
        ${computer}
        <g filter="url(#${p}-sh)"><rect fill="url(#${p}-white)" class="ms-ins-body" x="${edge}" y="40" width="48" height="120" rx="16"/></g>
        <circle class="ms-ins-btn" fill="url(#${p}-white)" cx="${edge + 22}" cy="68" r="9.5"/><circle class="ms-ins-btn-in" cx="${edge + 22}" cy="68" r="4"/>
        <rect class="ms-ins-slot" x="${edge + 39.5}" y="54" width="2" height="92" rx="1"/>
        ${led(edge + 22, 134)}`
      : `${defs}
        <g transform="translate(${edge - 32.2} 100) scale(1.15)"><g class="ms-insert__move">
          ${plug(0)}
          <g filter="url(#${p}-sh)"><path fill="url(#${p}-white)" class="ms-ins-body" fill-rule="evenodd" d="M31 -12H38C45 -12 45 -18 54 -18H112A12 12 0 0 1 124 -6V6A12 12 0 0 1 112 18H54C45 18 45 12 38 12H31A3 3 0 0 1 28 9V-9A3 3 0 0 1 31 -12Z${ring(111, 0, 4.5)}"/></g>
          <path class="ms-ins-keyring" d="${ring(111, 0, 4.5)}"/>
          <rect class="ms-ins-grip" x="70" y="-10" width="30" height="20" rx="10"/>
          <rect fill="url(#${p}-brand)" x="77" y="-2.5" width="16" height="5" rx="2.5"/>
          ${led(60, 0)}
        </g></g>
        ${computer}`;
    const title = card ? "Introdu buletinul în cititor" : "Conectează tokenul la calculator";
    const text = card ? "Cu cipul auriu spre interior. Căutăm certificatele automat." : "Căutăm certificatele automat, imediat ce îl conectezi.";
    return `<div class="e-permits-empty ms-insert${card ? " ms-insert--card" : ""}" role="status">
        <svg class="ms-insert__art" viewBox="0 0 360 200" aria-hidden="true" focusable="false">${scene}</svg>
        <p class="e-permits-empty__title">${title}</p>
        <p class="e-permits-empty__text">${text}</p>
      </div>`;
  }
  function panelSearch() {
    const card = S.method === "card";
    return panelSection("Certificatele tale", `
        ${insertArt(card)}
        <div class="ms-sim ms-sim--inline" role="group" aria-label="Simulare prototip"><span class="ms-sim__label">Test prototip</span><button class="btn btn-neutral btn-sm ms-sim__btn" type="button" data-ms-sim="plug">${card ? "Introdu buletinul" : "Conectează tokenul"}</button><button class="btn btn-neutral btn-sm ms-sim__btn" type="button" data-ms-sim="nocerts">Fără certificate</button><button class="btn btn-neutral btn-sm ms-sim__btn" type="button" data-ms-sim="nodesktop">MoldSign Desktop oprit</button></div>
        ${card ? `<h3 class="ms-subtitle">Pregătește buletinul</h3>${cardChecklist()}` : ""}`);
  }
  function certsHtml() {
    const B = S.b;
    return `<fieldset class="ms-options">
        <legend class="u-visually-hidden">Certificatele găsite</legend>
        ${B.certs.map((c) => {
          const dis = Boolean(c.expired);
          const sel = B.selected === c.id;
          return `<label class="e-permits-fo-delivery-option e-permits-fo-delivery-option--radio${sel ? " is-selected" : ""}${dis ? " is-disabled" : ""}">
              <input class="e-permits-fo-delivery-option__input" type="radio" name="ms-cert" value="${c.id}"${sel ? " checked" : ""}${dis ? ` disabled aria-describedby="ms-cert-${c.id}-why"` : ""} data-ms-cert>
              <span class="e-permits-fo-delivery-option__content">
                <span class="e-permits-fo-delivery-option__glyph" aria-hidden="true">${icon(c.card ? "id-card" : "signature", 24)}</span>
                <span class="e-permits-fo-delivery-option__copy">
                  <span class="e-permits-fo-delivery-option__title-row"><span class="e-permits-fo-delivery-option__title">${esc(c.name)}</span>${c.card ? tag("De pe buletin", "brand") : ""}${dis ? tag("Expirat", "danger") : ""}</span>
                  ${c.org ? `<span class="e-permits-fo-delivery-option__description">${esc(c.org)}</span>` : ""}
                  ${dis ? `<span class="e-permits-fo-delivery-option__description" id="ms-cert-${c.id}-why">${esc(c.expired)}</span>` : ""}
                </span>
              </span>
              <span class="radio radio--small e-permits-fo-delivery-option__radio" aria-hidden="true"><span class="radio-custom"></span></span>
            </label>`;
        }).join("")}
      </fieldset>
      <div class="ms-inline-actions">
        <button class="btn btn-neutral btn-md" type="button" data-ms-search-again>${icon("rotate-arrow", 20)}<span>Caută din nou</span></button>
        <button class="link link-primary link-md ms-link-btn" type="button" data-ms-b3="nocerts">Nu găsești certificatul?</button>
      </div>`;
  }
  const panelCerts = () => panelSection(`Certificate găsite (${S.b.certs.length})`, certsHtml());
  function panelTrouble() {
    const card = S.method === "card";
    if (S.b.b3 === "desktop") {
      return panelSection("MoldSign Desktop nu răspunde", `
          <p class="ms-text">Nu găsim aplicația MoldSign Desktop pe acest calculator. Poate nu este instalată sau nu este pornită.</p>
          <ol class="ms-checklist">
            <li><span class="ms-checklist__n" aria-hidden="true">1</span><span>Dacă ai MoldSign Desktop, pornește aplicația.</span></li>
            <li><span class="ms-checklist__n" aria-hidden="true">2</span><span>Dacă nu o ai, descarc-o și instaleaz-o.</span></li>
            <li><span class="ms-checklist__n" aria-hidden="true">3</span><span>Revino aici și apasă „Verifică din nou”.</span></li>
          </ol>
          <div class="ms-inline-actions">
            <a class="btn btn-secondary btn-md" href="#" data-ms-noop>${icon("export", 20)}<span>Descarcă MoldSign Desktop</span></a>
            <a class="btn btn-text-primary btn-md" href="#" data-ms-noop><span>Cum îl instalezi</span>${icon("external-link", 20)}</a>
          </div>`);
    }
    const items = card
      ? ["Conectează cititorul de carduri și introdu buletinul, cu cipul spre interior.", "Pornește aplicația MoldSign Desktop.", "Verifică dacă driverele cititorului de carduri sunt instalate.", "Încearcă alt port USB, apoi verifică din nou."]
      : ["Conectează tokenul la calculator.", "Pornește aplicația MoldSign Desktop.", "Verifică dacă driverele tokenului sunt instalate.", "Încearcă alt port USB, apoi verifică din nou."];
    return panelSection("Nu am găsit niciun certificat", `
        <p class="ms-text">MoldSign Desktop funcționează, dar nu vede ${card ? "buletinul" : "tokenul"}. Verifică, pe rând:</p>
        <ol class="ms-checklist">${items.map((t, i) => `<li><span class="ms-checklist__n" aria-hidden="true">${i + 1}</span><span>${esc(t)}</span></li>`).join("")}</ol>
        <p class="ms-help"><a class="link link-primary link-md" href="https://evo.gov.md/semnatura" target="_blank" rel="noopener">Ajutor pentru semnătura electronică${icon("external-link", 16)}</a></p>`);
  }

  /* ------------------------------------------------------------------------------------------------ the 2 steps */
  /* msign-v6 (user: with many documents one page gets too long): step 1 „Documente” = upload + the document list +
     „Continuă”; step 2 „Semnare” = one summary row of the documents („3 documente · Modifică”) + „Alege metoda de semnare” + the
     chosen method's part inline + „Semnează”; once sent, the waiting block replaces tiles + action and the documents
     open as a list with their per-document state (A2 „2 din 5”, the signing animation). Then the result screen. */
  const waiting = () => ["a2", "b4"].includes(S.screen);
  const locked = () => waiting() || S.signing;
  const limitsHtml = () => `<p class="ms-limits" id="ms-limits">PDF · până la ${MAX_MB} MB fiecare · maximum ${MAX_DOCS} documente</p>`;

  /* empty: the upload hero in a soft grey panel — the page's first action; drag & drop = the whole page */
  function heroHtml() {
    const phone = isPhone();
    return `<section class="ms-hero-panel${S.dragover ? " is-dragover" : ""}" aria-labelledby="ms-hero-title" data-ms-hero>
        <div class="ms-hero">
          <span class="ms-hero__icon" aria-hidden="true">${icon("cloud-upload", 32)}</span>
          <h2 class="ms-hero__title" id="ms-hero-title">Alege documentele de semnat</h2>
          <p class="ms-lead">Le semnezi pe toate odată, cu semnătura ta electronică.</p>
          <button class="btn btn-primary btn-lg btn-pill ms-hero__btn" type="button" aria-describedby="ms-limits" data-ms-choose>${icon("upload", 20)}<span>Alege documentele</span></button>
          <div class="ms-hero__notes">${limitsHtml()}${phone ? "" : '<p class="ms-hero__hint">sau trage-le aici</p>'}</div>
        </div>
        ${phone ? "" : `<div class="ms-hero-panel__drop" aria-hidden="true">${icon("cloud-upload", 32)}<span>Eliberează ca să încarci</span></div>`}
      </section>`;
  }

  /* per-document state while the phone confirms one by one („2 din 5”) */
  function a2Meta(d, k) {
    const i = S.a2.index;
    return [...fileMeta(d), k < i ? tag("Confirmat", "success") : k === i ? tag("Se confirmă acum", "brand") : tag("Urmează", "neutral")];
  }

  function integrationBlock() {
    {
      const it = S.integration;
      const d = it.doc;
      const preview = it.kind === "xml"
        ? `<div class="ms-xml" id="ms-preview" tabindex="0" role="region" aria-label="Previzualizare ${esc(d.name)}"><pre class="ms-xml__text">${esc(XML_SAMPLE)}</pre></div>`
        : `<div class="e-permits-doc-peek__canvas ms-preview" id="ms-preview" tabindex="-1" data-ms-preview role="img" aria-label="Previzualizare ${esc(d.name)}"></div>`;
      return section("Documentul de semnat", `${docCard(d, { removable: false, sigs: true, meta: [...fileMeta(d), `Trimis de ${esc(it.system)}`] })}${preview}`, { id: "ms-docs-title" });
    }
  }
  /* step 1: the upload hero (empty) or the list of GEAP document cards + „Adaugă documente” */
  function docsBlock() {
    if (!S.docs.length) return heroHtml();
    const lock = false;
    const bad = blocked();
    const counted = S.docs.filter((d) => d.status !== "error" || d.error === "count").length;
    const summary = bad.length && !busy()
      ? notice("error", `<strong>${bad.length === 1 ? "Un document nu poate fi semnat." : `${bad.length} documente nu pot fi semnate.`}</strong> Elimină-${bad.length === 1 ? "l" : "le"} ca să continui. Celelalte rămân în listă.`, { role: "alert" })
      : "";
    const net = S.net ? `<div class="ms-net">${notice("error", "<strong>Nu există conexiune la internet.</strong> Documentele deja încărcate se păstrează. Reîncearcă când revine conexiunea.", { role: "alert" })}<button class="btn btn-outline-strict btn-md" type="button" data-ms-net-retry>${icon("rotate-arrow", 20)}<span>Reîncearcă</span></button></div>` : "";
    const docs = S.docs;
    const cards = docs.map((d) => docCard(d, { removable: true, sigs: true })).join("");
    return `<section class="ms-section ms-upload" aria-labelledby="ms-docs-title">
        <div class="ms-section__head">
          <h2 class="ms-section__title" id="ms-docs-title">Documente</h2>
          <span class="ms-count">${counted > MAX_DOCS ? `${counted} · cel mult ${MAX_DOCS}` : `${counted} din ${MAX_DOCS}`}</span>
        </div>
        ${net}${summary}
        <div class="ms-docs">${cards}</div>
        ${lock ? "" : `<div class="ms-add-row"><button class="btn btn-secondary btn-md btn-pill ms-add" type="button" aria-describedby="ms-limits" data-ms-choose>${icon("plus-large", 20)}<span>Adaugă documente</span></button>${limitsHtml()}</div>`}
      </section>`;
  }

  /* step 2: the documents as ONE row in the GEAP card shape — document icon · „3 documente” · the names (one line) —
     with „Modifică” (back to step 1, documents kept) until the request is sent; while the phone confirms several
     documents, and during the signing animation, the documents open as a list with their state */
  function signDocsBlock() {
    if (S.integration) return integrationBlock();
    const docs = signable();
    const n = docs.length;
    /* „Editează” = the documented review-step action (text-neutral Small + pen, never a blue „Modifică”) */
    /* phones (user 2026-12-07): icon-only pen on the RIGHT of the name row (as the result card's „Descarcă”) */
    const edit = locked() ? "" : isPhone()
      ? `<button class="btn btn-text-neutral btn-icon-only ms-doc__action ms-doc__action--icon" type="button" aria-label="Editează documentele" data-tooltip-hint="Editează" data-ms-go="upload">${icon("edit", 20)}</button>`
      : `<button class="btn btn-text-neutral btn-sm ms-doc__action" type="button" aria-label="Editează documentele" data-ms-go="upload">${icon("edit", 16)}<span>Editează</span></button>`;
    if (n === 1) return `<section class="ms-section" aria-label="Documentul de semnat">${docCard(docs[0], { removable: false, sigs: true, action: edit })}</section>`;
    /* several = ONE summary card on top (the FO „Date solicitant” card shape: lead folder icon · „3 documente · 5,4 MB” ·
       the names clamped to 2 lines · aggregated signatures · „Editează” on the right) with 1–2 faded layers peeking under it
       and „Vezi toate”; open = the summary stays as the header and the document cards (no „Editează”) come in under it,
       staggered; „Restrânge” folds it back */
    const open = S.stackOpen;
    const layers = Math.min(n - 1, 2);
    const total = docs.reduce((t, d) => t + (d.size || 0), 0);
    const names = docs.map((d) => d.name).join(", ");
    const summaryCard = `<div class="e-permits-fo-file-item is-uploaded ms-doc ms-doc--summary">
        <img class="e-permits-fo-lib-item__icon" src="assets/icons/folder-documents.svg" width="24" height="24" alt="">
        <div class="e-permits-fo-lib-item__content">
          <div class="e-permits-fo-lib-item__title-row e-permits-fo-doc-title-row"><span class="e-permits-fo-lib-item__title">${esc(plural(n, "document", "documente"))} · ${esc(sizeLabel(total))}</span></div>
          <p class="ms-doc__names" data-cell-tooltip>${esc(names)}</p>
        </div>
        ${edit}
      </div>`;
    const toggle = `<button class="btn btn-text-neutral btn-sm ms-cardstack__toggle" type="button" aria-expanded="${open ? "true" : "false"}" aria-controls="ms-stack-list" data-ms-stack>${open ? "Restrânge" : `Vezi toate (${n})`}${icon(open ? "chevron-top" : "chevron-bottom", 16)}</button>`;
    return `<section class="ms-section ms-cardstack${open ? " is-open" : ""}${S.stackAnim ? " is-animating" : ""}" aria-label="Documentele de semnat (${n})">
        <div class="ms-cardstack__deck ms-cardstack__deck--${open ? "open" : layers}" id="ms-stack-list">
          <div class="ms-cardstack__top">${summaryCard}</div>
          ${open
            ? `<div class="ms-docs">${docs.map((d) => `<div class="ms-cardstack__item">${docCard(d, { removable: false, sigs: true })}</div>`).join("")}</div>`
            : Array.from({ length: layers }, (_, i) => `<span class="ms-cardstack__peek ms-cardstack__peek--${i + 1}" aria-hidden="true" data-ms-stack></span>`).join("")}
        </div>
        ${toggle}
      </section>`;
  }

  /* the action area: tiles + the chosen part + „Semnează” — or the waiting block — or the signing status */
  function docsReason() {
    if (S.integration) return "";
    if (!S.docs.length) return "Încarcă cel puțin un document.";
    if (busy()) return "Așteaptă să se încarce și să se verifice documentele.";
    if (blocked().length) return "Elimină documentele care nu pot fi semnate.";
    if (!signable().length) return "Încarcă cel puțin un document PDF.";
    return "";
  }
  function failHtml() {
    const f = FAIL[S.fail.reason];
    return `<div class="ms-problem">${notice(S.fail.reason === "timeout" ? "warning" : "error", `${f.msg(signable().length, S.fail.index)} Documentele tale sunt păstrate.`, { role: "alert" })}</div>`;
  }
  function actionHtml() {
    const sc = view();
    const isFail = sc === "fail"; /* inline only for „cert” — every other failure is shown in the signing modal */
    const showTiles = Boolean(S.integration || signable().length);
    const why = docsReason();
    /* empty page = the upload hero only; documents but none signable yet = only the disabled „Semnează” + its reason */
    if (!showTiles) return S.docs.length ? footer("", msignBtn("Semnează", "data-ms-next=none", why)) : "";
    const part = sc === "a1" || (isFail && S.method === "mobile") ? panelMobile()
      : sc === "b1" ? panelSearch()
        : sc === "b2" || (isFail && S.b.certs.length) ? panelCerts()
          : sc === "b3" ? panelTrouble() : "";
    let primary;
    if (isFail && S.fail.reason !== "cert") primary = msignBtn(S.method === "mobile" ? "Trimite din nou" : "Încearcă din nou", "data-ms-retry-sign");
    else if (sc === "a1" || (isFail && S.method === "mobile")) {
      primary = S.a1.loading
        ? `<button class="btn btn-primary ms-loading" type="button" aria-disabled="true" aria-busy="true"><span class="spinner spinner--small spinner--white" aria-hidden="true"></span><span>Se trimite cererea…</span></button>`
        : msignBtn("Semnează", "data-ms-next=a1", why || (a1Ok() ? "" : "Completează IDNP-ul și numărul de telefon."));
    } else if (sc === "b3") primary = next("Verifică din nou", "data-ms-search-again", { iconId: "rotate-arrow" });
    else if (sc === "b2" || isFail) primary = msignBtn("Semnează", "data-ms-next=b2", why || (S.b.selected ? "" : "Alege un certificat."));
    else primary = msignBtn("Semnează", "data-ms-next=none", why || (sc === "b1" ? "Așteaptă să găsim certificatele." : "Alege cum semnezi."));
    /* v10i (Ramona): no all-or-nothing line above „Semnează” — step 1 says „Le semnezi pe toate odată”, failures explain it */
    return `${isFail ? failHtml() : ""}
      ${methodsHtml()}
      ${part}
      ${footer("", primary)}`;
  }

  function screenDocs() {
    const why = docsReason();
    return `${header("Încarcă documentele", "Adaugă documentele PDF pe care vrei să le semnezi. Le semnezi pe toate odată.")}
      ${docsBlock()}
      ${S.docs.length ? footer("", next("Continuă", "data-ms-next=upload", { reason: why })) : ""}`;
  }
  function screenSign() {
    const one = S.integration || signable().length === 1;
    const lead = S.integration
      ? `${esc(S.integration.system)} ți-a trimis un document spre semnare. Verifică-l, apoi semnează-l.`
      : isPhone() ? "Completează datele semnăturii mobile și confirmă semnarea." : "Alege cum semnezi și confirmă semnarea.";
    return `${header(one ? "Semnează documentul" : "Semnează documentele", lead)}
      ${signDocsBlock()}
      ${actionHtml()}`;
  }

  /* ------------------------------------------------------------------------------------------------ signing modal */
  /* msign-v9a (user 2026-12-07: „a nice modal that cannot be closed, code one by one, a carousel of the documents”;
     research: Dropbox Sign „Preparing your signed document” = compact centred modal, no ×; Microsoft Authenticator /
     Surfshark = the code is the hero; Whop / PandaDoc bulk upload = counter + one overall bar + per-file state; Gamma
     import = done check · current ring · pending grey; EVO App V2 Onboarding WEB-05b 44115:1580 code box + WEB-04
     44070:9737 green success check). The library modal (`.modal-overlay > .modal.modal--md`: header · content · footer)
     WITHOUT `.modal-close`; opened by this script, never by js/modal.js (so no Esc / scrim close), focus trapped, the
     page behind `inert`. Modes: a2 (phone, one code per document) · b4 (MoldSign Desktop) · fail (refused / timed out /
     cancelled / failed — the only exits: „Înapoi la metode” · „Încearcă din nou”) · signing (success moment → result).
     Under the dialog: the prototype-only test strip `.ms-sim` (the reviewer drives the phone / MoldSign Desktop). */
  const MODAL_FAILS = ["refused", "timeout", "cancelled", "failed"];
  const DEMO_CODES = ["4821", "7350", "1946", "6203", "3578", "9012", "2684", "5139", "8427", "0765"];
  const newCodes = (n) => Array.from({ length: n }, () => String(1000 + Math.floor(Math.random() * 9000)));
  const codeAt = (i) => (S.a2.codes && S.a2.codes[i]) || (i === 0 ? S.a2.code : DEMO_CODES[i % DEMO_CODES.length]);
  const modalMode = () => (S.signing ? "signing"
    : S.screen === "a2" ? "a2"
      : S.screen === "b4" ? "b4"
        : S.screen === "fail" && MODAL_FAILS.includes(S.fail.reason) ? "fail" : null);
  /* the page behind the dialog = the step as it was before „Semnează” (method part open, nothing changes under it) */
  const behind = () => (S.method === "mobile" ? "a1" : S.b.certs.length ? "b2" : "method");

  const sm = document.createElement("div");
  sm.className = "modal-overlay ms-sign-overlay";
  sm.id = "ms-sign";
  sm.setAttribute("aria-hidden", "true");
  sm.innerHTML = `<div class="modal modal--md ms-sign-modal" role="dialog" aria-modal="true" tabindex="-1" aria-labelledby="ms-sign-title" data-ms-sign-modal></div>
    <div class="ms-sim" role="group" aria-label="Simulare prototip" data-ms-sim-strip hidden></div>
    <p class="sr-only" aria-live="polite" data-ms-sign-live></p>`;
  document.body.append(sm);
  const smModal = sm.querySelector("[data-ms-sign-modal]");
  const smSim = sm.querySelector("[data-ms-sim-strip]");
  const smLive = sm.querySelector("[data-ms-sign-live]");
  const smOpen = () => sm.classList.contains("is-active");


  /* v9e (user, EVO-WEB 3.0 „Card” 23111:59892): the modal illustration = a light-grey tile with stacked paper sheets —
     the front sheet = the current document (skeleton text lines + a status line at its bottom), 1–2 sheets behind it
     offset up-left = the documents still to sign, a neutral Small tag under it („Documentul 2 din 5 · name”). Phone
     confirm: the EVO-WEB signature (23111:59882, assets/images/msign-signature-stroke.svg, inlined) draws across the
     sheet, the status turns green „Semnat”, the sheet slides out to the right, the next one comes forward. */
  const SKELETON = [[30, 20, 36], [14, 40, 24], [18, 14, 16, 34], [36, 18, 26], [16, 24, 30, 20], [28, 44], [40]];
  /* EVO-WEB 23111:59882 (updated): hand stroke + a 0/1 data trail (outlined glyphs — an illustration, not text) */
  const SIG_DEFS = `<svg class="ms-ill__defs" aria-hidden="true" focusable="false"><defs><linearGradient id="ms-sig-g" x1="263.957" y1="53.1435" x2="97.5313" y2="53.1435" gradientUnits="userSpaceOnUse"><stop class="ms-ill__stop-violet"/><stop class="ms-ill__stop-brand" offset="1"/></linearGradient><path id="ms-sig-b0" d="M305.7 78.09C305.274 78.09 304.905 78.009 304.593 77.847C304.281 77.685 304.038 77.457 303.864 77.163C303.696 76.869 303.612 76.524 303.612 76.128V73.302C303.612 72.906 303.696 72.561 303.864 72.267C304.038 71.973 304.281 71.745 304.593 71.583C304.905 71.421 305.274 71.34 305.7 71.34C306.132 71.34 306.501 71.421 306.807 71.583C307.119 71.745 307.359 71.973 307.527 72.267C307.701 72.561 307.788 72.906 307.788 73.302V76.128C307.788 76.524 307.701 76.869 307.527 77.163C307.359 77.457 307.119 77.685 306.807 77.847C306.495 78.009 306.126 78.09 305.7 78.09ZM305.7 77.118C306.012 77.118 306.261 77.028 306.447 76.848C306.633 76.668 306.726 76.428 306.726 76.128V73.302C306.726 73.002 306.633 72.762 306.447 72.582C306.261 72.402 306.012 72.312 305.7 72.312C305.388 72.312 305.139 72.402 304.953 72.582C304.767 72.762 304.674 73.002 304.674 73.302V76.128C304.674 76.428 304.767 76.668 304.953 76.848C305.139 77.028 305.388 77.118 305.7 77.118ZM305.7 75.3C305.526 75.3 305.382 75.243 305.268 75.129C305.16 75.015 305.106 74.868 305.106 74.688C305.106 74.508 305.16 74.364 305.268 74.256C305.376 74.148 305.52 74.094 305.7 74.094C305.88 74.094 306.024 74.148 306.132 74.256C306.24 74.364 306.294 74.508 306.294 74.688C306.294 74.868 306.24 75.015 306.132 75.129C306.024 75.243 305.88 75.3 305.7 75.3Z"/><path id="ms-sig-b1" d="M309.152 78V77.01H310.862V72.429L309.143 73.707V72.519L310.655 71.43H311.987V77.01H313.364V78H309.152Z" transform="translate(-5.531 0)"/></defs></svg>`;
  const SIG_SVG = `<svg class="ms-ill__sig" viewBox="100 0 308 96" fill="none" focusable="false" aria-hidden="true"><g class="ms-ill__sig-strokes" stroke="url(#ms-sig-g)"><path class="ms-ill__sig-main" pathLength="1" stroke-width="2.68" style="--ms-seg-o:0.0;--ms-seg-l:0.008" d="M105.50 75.00 L107.74 74.99 L109.64 74.95"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="3.04" style="--ms-seg-o:0.008;--ms-seg-l:0.008" d="M109.64 74.95 L109.96 74.95 L112.15 74.88 L113.77 74.81"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="3.38" style="--ms-seg-o:0.016;--ms-seg-l:0.008" d="M113.77 74.81 L114.31 74.79 L116.45 74.67 L117.90 74.57"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="3.71" style="--ms-seg-o:0.024;--ms-seg-l:0.008" d="M117.90 74.57 L118.56 74.53 L120.64 74.36 L122.02 74.23"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="4.03" style="--ms-seg-o:0.032;--ms-seg-l:0.008" d="M122.02 74.23 L122.70 74.17 L124.73 73.95 L126.13 73.78"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="4.33" style="--ms-seg-o:0.04;--ms-seg-l:0.008" d="M126.13 73.78 L126.74 73.71 L128.72 73.45 L130.23 73.23"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="4.63" style="--ms-seg-o:0.048;--ms-seg-l:0.008" d="M130.23 73.23 L130.68 73.17 L132.61 72.86 L134.31 72.57"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="4.91" style="--ms-seg-o:0.056;--ms-seg-l:0.008" d="M134.31 72.57 L134.51 72.53 L136.39 72.18 L138.24 71.81 L138.37 71.79"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="5.18" style="--ms-seg-o:0.064;--ms-seg-l:0.008" d="M138.37 71.79 L140.07 71.42 L141.87 71.02 L142.41 70.89"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="5.43" style="--ms-seg-o:0.072;--ms-seg-l:0.008" d="M142.41 70.89 L143.65 70.59 L145.40 70.14 L146.42 69.86"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="5.68" style="--ms-seg-o:0.08;--ms-seg-l:0.008" d="M146.42 69.86 L147.12 69.67 L148.83 69.19 L150.39 68.72"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="5.91" style="--ms-seg-o:0.088;--ms-seg-l:0.008" d="M150.39 68.72 L150.50 68.69 L152.15 68.17 L153.78 67.63 L154.33 67.45"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="6.13" style="--ms-seg-o:0.096;--ms-seg-l:0.008" d="M154.33 67.45 L155.38 67.08 L156.96 66.51 L158.22 66.04"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="6.34" style="--ms-seg-o:0.104;--ms-seg-l:0.008" d="M158.22 66.04 L158.51 65.93 L160.03 65.33 L161.54 64.72 L162.05 64.50"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="6.53" style="--ms-seg-o:0.112;--ms-seg-l:0.008" d="M162.05 64.50 L163.01 64.09 L164.47 63.45 L165.84 62.83"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="6.72" style="--ms-seg-o:0.12;--ms-seg-l:0.008" d="M165.84 62.83 L165.89 62.80 L167.30 62.14 L168.68 61.46 L169.55 61.01"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="6.89" style="--ms-seg-o:0.128;--ms-seg-l:0.008" d="M169.55 61.01 L170.03 60.77 L171.36 60.07 L172.67 59.35 L173.20 59.06"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="7.05" style="--ms-seg-o:0.136;--ms-seg-l:0.008" d="M173.20 59.06 L173.95 58.63 L175.21 57.90 L176.44 57.15 L176.76 56.96"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="7.19" style="--ms-seg-o:0.144;--ms-seg-l:0.008" d="M176.76 56.96 L177.65 56.40 L178.84 55.64 L180.00 54.87 L180.23 54.71"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="7.33" style="--ms-seg-o:0.152;--ms-seg-l:0.008" d="M180.23 54.71 L181.14 54.09 L182.26 53.31 L183.35 52.52 L183.61 52.32"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="7.45" style="--ms-seg-o:0.16;--ms-seg-l:0.008" d="M183.61 52.32 L184.41 51.72 L185.46 50.91 L186.48 50.10 L186.87 49.78"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="7.56" style="--ms-seg-o:0.168;--ms-seg-l:0.008" d="M186.87 49.78 L187.48 49.29 L188.45 48.47 L189.40 47.64 L190.01 47.09"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="7.66" style="--ms-seg-o:0.176;--ms-seg-l:0.008" d="M190.01 47.09 L190.33 46.81 L191.23 45.98 L192.11 45.15 L192.97 44.31 L193.02 44.26"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="7.74" style="--ms-seg-o:0.184;--ms-seg-l:0.008" d="M193.02 44.26 L193.80 43.47 L194.61 42.63 L195.40 41.78 L195.87 41.26"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="7.82" style="--ms-seg-o:0.192;--ms-seg-l:0.008" d="M195.87 41.26 L196.17 40.94 L196.91 40.09 L197.63 39.25 L198.32 38.40 L198.56 38.11"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="7.88" style="--ms-seg-o:0.2;--ms-seg-l:0.008" d="M198.56 38.11 L199.00 37.56 L199.65 36.72 L200.28 35.88 L200.89 35.04 L201.04 34.81"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="7.93" style="--ms-seg-o:0.208;--ms-seg-l:0.008" d="M201.04 34.81 L201.47 34.20 L202.03 33.37 L202.57 32.54 L203.09 31.72 L203.31 31.35"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="7.96" style="--ms-seg-o:0.216;--ms-seg-l:0.008" d="M203.31 31.35 L203.58 30.90 L204.06 30.08 L204.51 29.27 L204.94 28.46 L205.31 27.73"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="7.99" style="--ms-seg-o:0.224;--ms-seg-l:0.008" d="M205.31 27.73 L205.34 27.66 L205.73 26.87 L206.09 26.09 L206.43 25.31 L206.75 24.54 L206.98 23.95"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="8.0" style="--ms-seg-o:0.232;--ms-seg-l:0.008" d="M206.98 23.95 L207.05 23.78 L207.33 23.02 L207.58 22.28 L207.82 21.54 L208.03 20.82 L208.22 20.11 L208.24 20.02"/><path class="ms-ill__sig-main" pathLength="1" stroke-width="8" style="--ms-seg-o:0.24;--ms-seg-l:0.76" d="M208.24 20.02 L208.39 19.40 L208.54 18.71 L208.66 18.03 L208.77 17.36 L208.85 16.71 L208.92 16.07 L208.96 15.44 L208.98 14.83 L208.98 14.23 L208.96 13.64 L208.92 13.07 L208.86 12.52 L208.78 11.98 L208.68 11.46 L208.55 10.96 L208.41 10.47 L208.25 10.00 L208.06 9.55 L207.86 9.12 L207.63 8.71 L207.39 8.32 L207.12 7.95 L206.84 7.59 L206.53 7.26 L206.21 6.96 L205.86 6.67 L205.50 6.40 L205.11 6.16 L204.71 5.94 L204.29 5.75 L203.84 5.58 L203.38 5.43 L202.90 5.31 L202.21 5.18 L201.52 5.08 L200.84 5.02 L200.15 5.00 L199.47 5.01 L198.78 5.06 L198.10 5.14 L197.42 5.25 L196.74 5.40 L196.07 5.58 L195.39 5.79 L194.72 6.03 L194.05 6.30 L193.38 6.60 L192.72 6.94 L192.05 7.30 L191.40 7.68 L190.74 8.10 L190.09 8.54 L189.44 9.01 L188.80 9.51 L188.16 10.03 L187.53 10.58 L186.90 11.15 L186.27 11.74 L185.66 12.36 L185.04 12.99 L184.43 13.66 L183.83 14.34 L183.23 15.04 L182.64 15.76 L182.06 16.50 L181.48 17.27 L180.91 18.04 L180.34 18.84 L179.78 19.66 L179.23 20.49 L178.69 21.33 L178.16 22.20 L177.63 23.07 L177.11 23.96 L176.60 24.87 L176.09 25.79 L175.60 26.72 L175.12 27.66 L174.64 28.61 L174.17 29.58 L173.71 30.55 L173.27 31.54 L172.83 32.53 L172.40 33.53 L171.98 34.54 L171.58 35.56 L171.18 36.58 L170.79 37.61 L170.42 38.64 L170.05 39.68 L169.70 40.73 L169.36 41.77 L169.03 42.83 L168.71 43.88 L168.41 44.94 L168.12 45.99 L167.84 47.05 L167.57 48.11 L167.32 49.17 L167.08 50.22 L166.85 51.28 L166.64 52.33 L166.44 53.38 L166.25 54.43 L166.08 55.47 L165.92 56.51 L165.78 57.55 L165.65 58.58 L165.54 59.60 L165.44 60.61 L165.36 61.62 L165.29 62.62 L165.24 63.62 L165.20 64.60 L165.18 65.57 L165.18 66.53 L165.19 67.49 L165.23 68.43 L165.27 69.36 L165.34 70.27 L165.42 71.18 L165.52 72.07 L165.64 72.94 L165.77 73.80 L165.92 74.65 L166.10 75.48 L166.29 76.29 L166.50 77.08 L166.72 77.86 L166.97 78.62 L167.24 79.36 L167.52 80.08 L167.83 80.78 L168.15 81.46 L168.50 82.12 L168.87 82.75 L169.25 83.37 L169.66 83.96 L170.09 84.52 L170.54 85.07 L171.01 85.58 L171.50 86.08 L172.01 86.54 L172.55 86.98 L173.11 87.40 L173.69 87.78 L174.29 88.14 L174.91 88.47 L175.56 88.77 L176.23 89.03 L176.93 89.27 L177.64 89.48 L178.38 89.65 L179.08 89.78 L179.80 89.88 L180.53 89.95 L181.27 89.99 L182.04 90.00 L182.81 89.98 L183.60 89.94 L184.40 89.86 L185.22 89.76 L186.05 89.63 L186.89 89.48 L187.75 89.30 L188.61 89.09 L189.49 88.86 L190.37 88.61 L191.27 88.33 L192.18 88.03 L193.09 87.70 L194.02 87.35 L194.95 86.98 L195.89 86.59 L196.84 86.18 L197.80 85.75 L198.76 85.29 L199.73 84.82 L200.70 84.33 L201.68 83.82 L202.67 83.29 L203.66 82.74 L204.65 82.18 L205.65 81.60 L206.65 81.01 L207.65 80.39 L208.65 79.77 L209.66 79.12 L210.67 78.47 L211.68 77.80 L212.69 77.11 L213.69 76.42 L214.70 75.71 L215.71 74.99 L216.72 74.26 L217.72 73.51 L218.72 72.76 L219.72 72.00 L220.72 71.23 L221.71 70.44 L222.70 69.65 L223.68 68.85 L224.66 68.05 L225.64 67.24 L226.61 66.42 L227.57 65.59 L228.52 64.76 L229.47 63.92 L230.41 63.08 L231.35 62.24 L232.27 61.39 L233.19 60.53 L234.09 59.68 L234.99 58.82 L235.88 57.96 L236.75 57.10 L237.62 56.24 L238.47 55.38 L239.31 54.52 L240.14 53.65 L240.95 52.79 L241.76 51.94 L242.55 51.08 L243.32 50.23 L244.08 49.37 L244.83 48.53 L245.56 47.68 L246.27 46.84 L246.97 46.01 L247.65 45.18 L248.31 44.36 L248.96 43.54 L249.58 42.73 L250.19 41.93 L250.78 41.14 L251.35 40.35 L251.90 39.57 L252.43 38.80 L252.94 38.05 L253.43 37.30 L253.89 36.56 L254.34 35.83 L254.76 35.12 L255.16 34.42 L255.53 33.73 L255.88 33.05 L256.21 32.39 L256.51 31.74 L256.79 31.10 L257.04 30.48 L257.26 29.88 L257.46 29.29 L257.63 28.72 L257.78 28.16 L257.89 27.63 L257.98 27.11 L258.04 26.60 L258.07 26.12 L258.07 25.66 L258.04 25.22 L257.98 24.79 L257.88 24.39 L257.76 24.01 L257.61 23.65 L257.42 23.31 L257.20 23.00 L256.94 22.71 L256.66 22.44 L256.34 22.20 L255.98 21.98 L255.59 21.79 L255.16 21.62 L254.70 21.48 L254.22 21.36 L253.72 21.28 L253.22 21.22 L252.71 21.19 L252.19 21.19 L251.67 21.21 L251.13 21.26 L250.59 21.34 L250.05 21.44 L249.50 21.56 L248.94 21.71 L248.38 21.89 L247.81 22.09 L247.24 22.31 L246.66 22.55 L246.08 22.82 L245.50 23.10 L244.92 23.41 L244.33 23.74 L243.74 24.09 L243.15 24.46 L242.56 24.84 L241.97 25.25 L241.37 25.67 L240.78 26.12 L240.19 26.58 L239.60 27.05 L239.01 27.55 L238.42 28.06 L237.83 28.58 L237.25 29.12 L236.67 29.68 L236.09 30.24 L235.51 30.83 L234.94 31.42 L234.38 32.03 L233.82 32.65 L233.26 33.28 L232.71 33.93 L232.16 34.58 L231.63 35.24 L231.09 35.92 L230.57 36.60 L230.05 37.30 L229.54 38.00 L229.04 38.71 L228.55 39.42 L228.07 40.15 L227.59 40.88 L227.13 41.62 L226.68 42.36 L226.23 43.11 L225.80 43.86 L225.38 44.62 L224.97 45.38 L224.58 46.14 L224.19 46.91 L223.82 47.68 L223.47 48.45 L223.12 49.23 L222.80 50.00 L222.48 50.78 L222.18 51.55 L221.90 52.33 L221.63 53.10 L221.38 53.87 L221.14 54.65 L220.93 55.42 L220.72 56.18 L220.54 56.94 L220.38 57.70 L220.23 58.46 L220.10 59.21 L220.00 59.96 L219.91 60.70 L219.84 61.43 L219.79 62.16 L219.76 62.88 L219.76 63.60 L219.78 64.30 L219.81 65.00 L219.88 65.69 L219.96 66.37 L220.07 67.04 L220.20 67.70 L220.35 68.35 L220.53 68.99 L220.74 69.62 L220.97 70.24 L221.22 70.84 L221.50 71.43 L221.81 72.01 L222.15 72.57 L222.51 73.12 L222.90 73.65 L223.31 74.17 L223.76 74.67 L224.23 75.16 L224.74 75.63 L225.27 76.08 L225.84 76.52 L226.43 76.94 L227.05 77.33 L227.71 77.71 L228.40 78.08 L229.12 78.42 L229.87 78.74 L230.65 79.04 L231.47 79.31 L232.32 79.57 L233.21 79.80 L234.13 80.02 L235.08 80.21 L236.07 80.37 L237.10 80.51 L238.16 80.63 L239.25 80.72 L240.39 80.78 L241.56 80.82 L242.77 80.84 L243.37 80.84 L243.96 80.83 L244.54 80.83 L245.12 80.82 L245.69 80.81 L246.24 80.79 L246.79 80.78 L247.33 80.76 L247.87 80.74 L248.40 80.72 L248.91 80.69 L249.43 80.67 L249.93 80.64 L250.43 80.61 L250.92 80.57 L251.41 80.54 L251.89 80.50 L252.36 80.47 L252.83 80.43 L253.29 80.38 L253.75 80.34 L254.20 80.30 L254.65 80.25 L255.09 80.20 L255.53 80.15 L255.96 80.10 L256.39 80.05 L256.81 79.99 L257.23 79.94 L257.65 79.88 L258.07 79.83 L258.48 79.77 L258.88 79.71 L259.29 79.64 L259.69 79.58 L260.09 79.52 L260.49 79.45 L260.89 79.39 L261.28 79.32 L261.67 79.25 L262.06 79.19 L262.45 79.12 L262.84 79.05 L263.23 78.98 L263.62 78.91 L264.00 78.83 L264.39 78.76 L264.77 78.69 L265.16 78.61 L265.55 78.54 L265.93 78.47 L266.32 78.39 L266.71 78.32 L267.10 78.24 L267.49 78.17 L267.88 78.09 L268.28 78.01 L268.67 77.94 L269.07 77.86 L269.47 77.78 L269.87 77.71 L270.28 77.63 L270.69 77.56 L271.10 77.48 L271.51 77.40 L271.93 77.33 L272.35 77.25 L272.78 77.18 L273.21 77.10 L273.64 77.03 L274.08 76.95 L274.52 76.88 L274.97 76.81 L275.42 76.74 L275.88 76.66 L276.34 76.59 L276.81 76.52 L277.28 76.45 L277.76 76.38 L278.25 76.32 L278.74 76.25 L279.24 76.18 L279.75 76.12 L280.26 76.05 L280.78 75.99 L281.31 75.92 L281.84 75.86 L282.39 75.80 L282.94 75.74 L283.50 75.69 L284.06 75.63 L284.64 75.57 L285.22 75.52 L285.82 75.47 L286.42 75.42 L287.03 75.37 L287.65 75.32 L288.28 75.27 L288.92 75.23 L289.57 75.18 L290.23 75.14 L290.91 75.10 L291.59 75.07 L292.28 75.03 L292.98 74.99 L293.70 74.96 L294.43 74.93 L295.16 74.90 L295.91 74.88 L296.68 74.85 L297.45 74.83 L298.24 74.81 L299.04 74.79 L299.85 74.78 L300.67 74.76 L301.51 74.75 L302.36 74.74 L303.23 74.74 L304.11 74.73 L305.00 74.73"/></g><g class="ms-ill__bits" transform="translate(6.4 0)"><use href="#ms-sig-b0" x="0.000"/><use href="#ms-sig-b1" x="5.396"/><use href="#ms-sig-b0" x="10.793"/><use href="#ms-sig-b1" x="16.189"/><use href="#ms-sig-b0" x="21.586"/><use href="#ms-sig-b1" x="26.982"/><use href="#ms-sig-b1" x="32.379"/><use href="#ms-sig-b0" x="37.775"/><use href="#ms-sig-b1" x="43.172"/><use href="#ms-sig-b0" x="48.569"/><use href="#ms-sig-b1" x="53.965"/><use href="#ms-sig-b1" x="59.361"/><use href="#ms-sig-b0" x="64.758"/><use href="#ms-sig-b1" x="70.154"/><use href="#ms-sig-b0" x="75.551"/><use href="#ms-sig-b1" x="80.947"/><use href="#ms-sig-b0" x="86.344"/><use href="#ms-sig-b1" x="91.740"/></g></svg>`;

  const ILL_STATUS = {
    wait: { cls: "wait", label: "Se așteaptă semnătura", icon: "", loader: true },
    desktop: { cls: "wait", label: "Se semnează în MoldSign Desktop", icon: "", loader: true },
    signed: { cls: "signed", label: "Semnat", icon: icon("circle-checkmark-filled", 16) },
    refused: { cls: "error", label: "Refuzat", icon: icon("circle-error-filled", 16) },
    timeout: { cls: "warning", label: "Neconfirmat", icon: icon("warning-filled", 16) }
  };
  /* v9e (user): the signature REPLACES the loader in one spot on the sheet — waiting = the brand loader there; confirm =
     the loader fades and the signature draws in its place (never both at once) */
  const LOADER = '<span class="ms-ill__loader"><span class="spinner spinner--medium spinner--brand" aria-hidden="true"></span></span>';
  /* v9e (user): ONE pending stack — front = the document being signed (file name = tooltip), layers = still to sign,
     „2 din 5” quiet under it. After „Semnat” the front sheet moves up and fades out, the next one comes forward. */
  function illustrationHtml(k, { phase = "", status = "wait" } = {}) {
    const docs = signable();
    const n = docs.length;
    const i = Math.min(k, n - 1);
    const d = docs[i];
    const behind = Math.min(n - i - 1, 2);
    const signing = phase === "signing" || phase === "leaving";
    const st = signing ? null : ILL_STATUS[status];
    /* v9g (user: the v9e bottom row, v9f no-jump kept): ONE fixed-height slot, every variant absolutely layered —
       waiting = loader above „Se așteaptă semnătura”; confirm = only the loader gives way, the signature draws in its
       spot while the text stays; then the status line rolls (old up + out, green „✓ Semnat” up from below) */
    const slot = (x, signing = false) => {
      const wait = `<span class="ms-ill__wait">${x.loader ? "" : x.icon}<span class="ms-ill__text ms-ill__text--${x.cls}">${esc(x.label)}</span></span>`;
      const done = signing ? `<span class="ms-ill__done">${ILL_STATUS.signed.icon}<span class="ms-ill__text ms-ill__text--signed">${esc(ILL_STATUS.signed.label)}</span></span>` : "";
      return `<span class="ms-ill__slot">${x.loader ? `<span class="ms-ill__spin">${LOADER}</span>` : ""}${signing ? SIG_SVG : ""}<span class="ms-ill__line">${wait}${done}</span></span>`;
    };
    const lines = SKELETON.map((row) => `<span class="ms-ill__row">${row.map((w) => `<span class="ms-ill__bar ms-ill__bar--${w}"></span>`).join("")}</span>`).join("");
    const label = `${n > 1 ? `Documentul ${i + 1} din ${n} · ` : ""}${d.name}`;
    return `<div class="ms-ill${phase ? ` is-${phase}` : ""}" role="img" aria-label="${esc(`${label}. ${signing ? "Semnat" : st.label}.`)}">
        ${SIG_DEFS}
        ${Array.from({ length: behind }, (_, j) => {
          const b = behind - j;
          /* signing: the next sheet already carries its waiting content (hidden) so it can rise into the front spot */
          return b === 1 && signing
            ? `<span class="ms-ill__sheet ms-ill__sheet--back-1 ms-ill__sheet--next" aria-hidden="true"><span class="ms-ill__lines">${lines}</span>${slot(ILL_STATUS.wait)}</span>`
            : `<span class="ms-ill__sheet ms-ill__sheet--back-${b}" aria-hidden="true"></span>`;
        }).join("")}
        <span class="ms-ill__sheet ms-ill__sheet--front" aria-hidden="true" data-tooltip-text="${esc(d.name)}">
          <span class="ms-ill__lines">${lines}</span>
          ${slot(signing ? ILL_STATUS.wait : st, signing)}
        </span>
        ${n > 1 ? `<span class="ms-ill__count" aria-hidden="true">Documentul ${i + 1} din ${n}</span>` : ""}
      </div>`;
  }
  /* the code = the focal element (v9c, user: live msign.gov.md hierarchy — title · code · one waiting indicator ·
     instructions · „don't leave”): one large brand-subtle tile per digit (Onest, tabular), the timer of the current
     document under it, then two quiet lines */
  function codeHtml() {
    const a = S.a2;
    const low = a.left <= 60;
    const code = codeAt(a.index);
    const entering = a.phase === "entering";
    const prev = entering && a.index > 0 ? codeAt(a.index - 1) : "";
    /* v9e: a new code rolls in — each tile: the old digit slides up and out, the new one slides up in (odometer),
       staggered 60, 350 each, + a short brand-tint pulse; reduced motion = instant swap + the pulse */
    const tile = (c, j) => prev
      ? `<span class="ms-code2__digit" aria-hidden="true"><span class="ms-code2__roll"><span>${esc(prev[j] || "")}</span><span>${esc(c)}</span></span></span>`
      : `<span class="ms-code2__digit" aria-hidden="true">${esc(c)}</span>`;
    return `<div class="ms-code2${low ? " is-low" : ""}${entering ? " is-entering" : ""}${prev ? " is-rolling" : ""}">
        <p class="ms-code2__digits"><span class="sr-only">Codul de verificare: ${code.split("").join(" ")}</span>${code.split("").map(tile).join("")}</p>
        <p class="ms-code2__timer" role="timer" aria-live="off"><span class="ms-code2__clock">${RING}<span>Codul expiră în <strong data-ms-clock>${clock(a.left)}</strong></span></span></p>
      </div>`;
  }
  /* v9e (EVO app countdown): a 20px ring, grey track + brand arc that depletes from 12 o'clock over the code's 5:00;
     the last 60 s arc + time turn warning; it refills with a short ease when the next document's code arrives */
  const RING = `<span class="ms-ring" aria-hidden="true" data-ms-ring><svg class="ms-ring__svg" viewBox="0 0 20 20" focusable="false"><circle class="ms-ring__track" cx="10" cy="10" r="8.75"/><circle class="ms-ring__arc" cx="10" cy="10" r="8.75" pathLength="1"/></svg></span>`;
  const ringPart = () => Math.max(0, Math.min(1, S.a2.left / VALID_SECONDS)).toFixed(4);
  function syncRing(refill) {
    const ring = sm.querySelector("[data-ms-ring]");
    if (!ring) return;
    if (!refill) { ring.style.setProperty("--ms-ring-p", ringPart()); return; }
    ring.style.setProperty("--ms-ring-p", "0");
    ring.classList.add("is-refill");
    void ring.getBoundingClientRect();
    ring.style.setProperty("--ms-ring-p", ringPart());
    later(() => ring.classList.remove("is-refill"), 450);
  }
  /* EVO web card (WEB-05b / WEB-04, user): everything centred in the content — icon · title (+ one line) · code · lines */
  const modalHead = (title, sub = "") => `<div class="ms-sign-titles"><h2 class="ms-sign-title" id="ms-sign-title" tabindex="-1">${esc(title)}</h2>${sub ? `<p class="ms-sign-sub">${sub}</p>` : ""}</div>`;

  function modalA2() {
    const n = signable().length;
    const a = S.a2;
    const i = Math.min(a.index, n - 1);
    return `<div class="modal-content ms-sign-body">
        ${illustrationHtml(i, { phase: a.phase || "" })}
        ${modalHead("Confirmă semnătura pe telefon", "Introdu PIN-ul pe telefon doar dacă vezi același cod.")}
        ${a.offline ? notice("warning", "<strong>Conexiunea s-a întrerupt.</strong> Verificăm din nou automat. Nu închide pagina.", { role: "status" }) : ""}
        ${a.left <= 60 && !a.offline ? notice("warning", "<strong>Mai ai mai puțin de un minut.</strong> Confirmă pe telefon înainte să expire codul.") : ""}
        ${codeHtml()}
      </div>
      ${a.offline ? `<div class="modal--footer"><div class="modal-buttons"><button class="btn btn-neutral btn-rounded" type="button" data-ms-sign-back>Înapoi la metode</button></div></div>` : ""}`;
  }
  function modalB4() {
    const n = signable().length;
    const card = S.method === "card";
    return `<div class="modal-content ms-sign-body">
        ${illustrationHtml(0, { status: "desktop" })}
        ${modalHead("Continuă în MoldSign Desktop")}
        <p class="ms-sign-lead">${card ? "Introdu acolo PIN-ul de semnare primit odată cu buletinul." : "Introdu acolo PIN-ul tokenului."}</p>
      </div>`;
  }
  function modalFail() {
    const f = FAIL[S.fail.reason];
    const n = signable().length;
    const phone = S.method === "mobile" && (S.fail.reason === "refused" || S.fail.reason === "timeout");
    return `<div class="modal-content ms-sign-body">
        ${phone ? illustrationHtml(S.fail.index, { status: S.fail.reason === "timeout" ? "timeout" : "refused" }) : ""}
        ${modalHead(f.title)}
        ${notice(S.fail.reason === "timeout" ? "warning" : "error", `${f.msg(n, S.fail.index)} ${n === 1 ? "Documentul tău este păstrat." : "Documentele tale sunt păstrate."}`, { role: "alert" })}
      </div>
      <div class="modal--footer"><div class="modal-buttons">
        <button class="btn btn-neutral btn-rounded" type="button" data-ms-sign-back>Înapoi la metode</button>
        <button class="btn btn-primary btn-rounded" type="button" data-ms-retry-sign>${icon("rotate-arrow", 20)}<span>Încearcă din nou</span></button>
      </div></div>`;
  }
  /* success (EVO WEB-04): the green check, title + one line; a short pause, then the result */
  function modalSigning() {
    const n = signable().length;
    const title = n === 1 ? "Documentul a fost semnat" : "Documentele au fost semnate";
    return `<h2 class="sr-only" id="ms-sign-title" tabindex="-1">${title}</h2>
      <div class="modal-content ms-sign-body ms-sign-done">
        <div class="ms-sign-done__hero">
          <img class="ms-sign-done__check" src="assets/images/success-check-3d.png" width="120" height="120" alt="">
          <p class="ms-sign-done__title" aria-hidden="true">${title}</p>
          <p class="ms-sign-done__text">${n === 1 ? "Poți descărca documentul semnat." : "Poți descărca documentele semnate."}</p>
        </div>
      </div>`;
  }
  /* prototype only — the reviewer plays the phone / MoldSign Desktop (one class prefix `ms-sim`, restyled later to the
     EVO onboarding test marker) */
  function simHtml(mode) {
    const b = (label, act) => `<button class="btn btn-neutral btn-sm ms-sim__btn" type="button" data-ms-sim="${act}">${esc(label)}</button>`;
    const head = '<span class="ms-sim__label">Test prototip</span>';
    if (mode === "a2") return `${head}${b(signable().length > 1 && S.a2.index + 1 >= signable().length ? "Telefon: Confirmă (ultimul)" : "Telefon: Confirmă", "confirm")}${b("Refuză", "refuse")}${b("Expiră timpul", "timeout")}${b(S.a2.offline ? "Revine conexiunea" : "Fără conexiune", "offline")}`;
    if (mode === "b4") return `${head}${b("MoldSign: Semnează", "desktop-sign")}${b("Anulează în MoldSign", "desktop-cancel")}${b("Eroare la semnare", "desktop-fail")}`;
    return "";
  }

  /* focus trap + Esc swallowed while open (capture: runs before every other key handler) */
  document.addEventListener("keydown", (e) => {
    if (!smOpen()) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (e.key !== "Tab") return;
    const items = [...sm.querySelectorAll("button:not([disabled]), a[href], [tabindex]:not([tabindex^='-'])")].filter((el) => el.offsetParent !== null);
    if (!items.length) { e.preventDefault(); smModal.focus(); return; }
    const first = items[0], last = items[items.length - 1];
    const inside = sm.contains(document.activeElement) && items.includes(document.activeElement);
    if (e.shiftKey && (!inside || document.activeElement === first)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (!inside || document.activeElement === last)) { e.preventDefault(); first.focus(); }
  }, true);
  /* a click on the scrim does nothing (stops js/modal.js or any other overlay handler) */
  window.addEventListener("click", (e) => { if (smOpen() && e.target === sm) { e.preventDefault(); e.stopPropagation(); } }, true);

  const pageParts = () => [...document.body.children].filter((el) => el !== sm && el.tagName !== "SCRIPT");
  function renderSignModal() {
    const mode = modalMode();
    if (!mode) {
      if (!smOpen()) return false;
      sm.classList.remove("is-active");
      smModal.classList.remove("is-active");
      sm.setAttribute("aria-hidden", "true");
      sm.dataset.mode = "";
      pageParts().forEach((el) => { el.inert = false; });
      document.body.classList.remove("modal-open");
      return true; /* just closed: the page focuses its changed part */
    }
    const simFocus = document.activeElement?.closest?.("[data-ms-sim]")?.dataset.msSim;
    const wasOpen = smOpen();
    const modeChanged = sm.dataset.mode !== mode;
    smModal.innerHTML = mode === "a2" ? modalA2() : mode === "b4" ? modalB4() : mode === "fail" ? modalFail() : modalSigning();
    smModal.classList.toggle("ms-sign-modal--done", mode === "signing");
    const sim = simHtml(mode);
    smSim.innerHTML = sim;
    smSim.hidden = !sim;
    sm.style.setProperty("--ms-sim-h", sim ? `${Math.ceil(smSim.getBoundingClientRect().height)}px` : "0px");
    syncRing(S.a2.phase === "entering" && S.a2.index > 0);
    if (S.a2.phase === "entering") S.a2.phase = null; /* one-shot: the next document came in */
    if (!wasOpen) {
      sm.classList.add("is-active");
      smModal.classList.add("is-active");
      sm.setAttribute("aria-hidden", "false");
      pageParts().forEach((el) => { el.inert = true; });
      document.body.classList.add("modal-open");
    }
    if (!wasOpen || modeChanged) smModal.querySelector("#ms-sign-title")?.focus({ preventScroll: true });
    else if (simFocus) (smSim.querySelector(`[data-ms-sim="${simFocus}"]`) || smModal.querySelector("#ms-sign-title"))?.focus({ preventScroll: true, focusVisible: false });
    sm.dataset.mode = mode;
    return false;
  }


  function screenDone() {
    const docs = signable();
    const D = S.done;
    const all = docs.every((d) => D.downloaded.has(d.id));
    const cards = docs.map((d) => {
      const failed = D.failed.has(d.id);
      const got = D.downloaded.has(d.id);
      /* v9h (user): phones = the library icon-only Large (48, icon 20) on the right of the card, label in aria-label */
      const btn = isPhone()
        ? `<button class="btn ${failed ? "btn-outline-strict" : "btn-secondary"} btn-icon-only ms-doc__action ms-doc__action--icon" type="button" aria-label="${failed ? "Reîncearcă descărcarea" : "Descarcă"} ${esc(signedName(d.name))}" data-ms-download="${d.id}">${icon(failed ? "rotate-arrow" : "export", 20)}</button>`
        : `<button class="btn ${failed ? "btn-outline-strict" : "btn-secondary"} btn-sm ms-doc__action" type="button" aria-label="${failed ? "Reîncearcă descărcarea" : "Descarcă"} ${esc(signedName(d.name))}" data-ms-download="${d.id}">${icon(failed ? "rotate-arrow" : "export", 16)}<span>${failed ? "Reîncearcă" : "Descarcă"}</span></button>`;
      const card = docCard(d, { removable: false, signed: true, sigs: true, action: btn, meta: fileMeta(d, d.size + 48 * 1024) });
      return failed ? `<div class="e-permits-fo-doc-error ms-doc-wrap">${card.replace("is-uploaded", "is-uploaded is-error")}<span class="message message--inline message--error e-permits-fo-field__error">${icon("circle-error-filled", 20)}<span>Documentul nu s-a descărcat. Reîncearcă.</span></span></div>` : card;
    }).join("");
    /* phones (user 2026-12-08): the check sits small on the title row so the documents come up sooner (css .ms-done-head) */
    return `<div class="ms-done-head"><img class="ms-done-check" src="assets/images/success-check-3d.png" width="120" height="120" alt="">
      ${header(docs.length === 1 ? "Documentul este semnat" : "Documentele sunt semnate", `Ai semnat ${esc(plural(docs.length, "document", "documente"))} cu ${esc(METHODS[S.method || "mobile"].short)}.`)}</div>
      ${all ? "" : notice("warning", "<strong>Descarcă documentele acum.</strong> MSign nu le păstrează: după ce pleci de pe pagină, nu le mai poți descărca.", { cls: "ms-keep" })}
      ${D.prompt ? notice("info", "<strong>Browserul poate cere permisiunea să descarce mai multe fișiere.</strong> Alege „Permite”. Dacă nu pornesc toate, descarcă-le pe rând, cu butonul de lângă fiecare.") : ""}
      <section class="ms-section" aria-labelledby="ms-signed-title">
        <div class="ms-section__head">
          <h2 class="ms-section__title" id="ms-signed-title">Documente semnate (${docs.length})</h2>
          ${docs.length > 1 ? `<button class="btn btn-primary btn-md" type="button" data-ms-download-all>${icon("export", 20)}<span>Descarcă tot</span></button>` : ""}
        </div>
        <div class="ms-docs">${cards}</div>
      </section>
      ${footer("", `<button class="btn btn-neutral" type="button" data-ms-again>Semnează alte documente</button>`)}`;
  }

  const FAIL = {
    refused: { title: "Semnarea nu s-a finalizat", msg: (n, i) => n > 1 ? `<strong>Ai refuzat documentul ${i + 1} din ${n} pe telefon.</strong> Se semnează toate documentele sau niciunul, așa că niciun document nu a fost semnat.` : "<strong>Ai refuzat semnarea pe telefon.</strong> Documentul nu a fost semnat." },
    cancelled: { title: "Semnarea nu s-a finalizat", msg: () => "<strong>Ai anulat semnarea în MoldSign Desktop.</strong> Niciun document nu a fost semnat." },
    timeout: { title: "Timpul a expirat", msg: () => "<strong>Nu ai confirmat pe telefon în 5 minute.</strong> Cererea a expirat și niciun document nu a fost semnat." },
    failed: { title: "Semnarea nu a reușit", msg: () => "<strong>A apărut o eroare la semnare.</strong> Niciun document nu a fost semnat. Încearcă din nou peste câteva minute." },
    cert: { title: "Certificatul nu poate fi folosit", msg: () => "<strong>Certificatul a expirat, a fost revocat sau nu este calificat pentru semnătură.</strong> Niciun document nu a fost semnat. Alege alt certificat sau altă metodă." }
  };
  function screenExpired() {
    return `${header("Sesiunea a expirat")}
      ${window.GEAPEmptyState.render({ icon: "time", title: "Ai stat prea mult timp fără activitate", text: "Pentru siguranță, MSign a închis sesiunea și a șters documentele încărcate. Documentele semnate și nedescărcate s-au șters și ele.", actionHtml: '<button class="btn btn-primary btn-md" type="button" data-ms-restart>Începe din nou</button>' })}`;
  }

  /* ------------------------------------------------------------------------------------------------ chrome */
  /* phones sign only with the mobile signature: any step-2 part shows its form (without changing the state, so a
     resize back to desktop shows the chosen method again) */
  const view = () => {
    const sc = modalMode() ? behind() : S.screen; /* v9a: under the signing modal the page stays as it was */
    return ["method", "b1", "b2", "b3"].includes(sc) && isPhone() ? "a1" : sc;
  };
  /* every screen before the result is the same page; only the result and the expired session replace it */
  const onStep2 = (sc) => !["upload", "done", "expired"].includes(sc);
  const onPage = onStep2;
  const screenOf = (sc) => (sc === "done" ? screenDone : sc === "expired" ? screenExpired : sc === "upload" ? screenDocs : screenSign);

  /* the drawer step strip (renderStepStrip markup 1:1) with 2 steps, left in the slim column, no divider; phones = the
     FO mobile step bar „Pasul n din 2”. Kept (not title-only) because step 2 has a way back („Modifică”) and the strip
     says there is one more step after the documents. Integration (no step 1) and result / expired: no strip. */
  /* steps (v7w, user 2026-12-07): Încarcă · Semnează · Descarcă in the library number circles 1 · 2 · 3 (icons tried twice, rejected);
     a completed step = the check; the result shows the strip with „Descarcă” current */
  const STEPS = ["Încarcă", "Semnează", "Descarcă"];
  const stepOf = () => (S.screen === "expired" || (S.integration && S.screen !== "done") ? 0 : S.screen === "upload" ? 1 : S.screen === "done" ? 3 : 2);
  function renderStepper() {
    const cur = stepOf();
    stepperEl.hidden = !cur;
    progressEl.hidden = !cur;
    if (!cur) return;
    stepperEl.innerHTML = `
    <ol class="e-permits-steps-strip__list">
      ${STEPS.map((label, i) => {
        const n = i + 1, active = n === cur, done = n < cur;
        const state = active ? "current" : done ? "completed" : "incomplete";
        const back = done && n === 1 && !locked() && S.screen !== "done";
        const inner = `<span class="e-permits-steps-strip__circle">${(done ? icon("checkmark-small", 16) : n)}</span><span class="e-permits-steps-strip__label">${esc(label)}</span>`;
        return `<li class="e-permits-steps-strip__step is-${state}"${active ? ' aria-current="step"' : ""}>
          ${i ? '<span class="e-permits-steps-strip__line" aria-hidden="true"></span>' : ""}
          ${back ? `<button class="e-permits-steps-strip__cell" type="button" data-ms-go="upload" aria-label="Pasul ${n}: ${esc(label)} (completat)">${inner}</button>` : `<span class="e-permits-steps-strip__cell">${inner}</span>`}
        </li>`;
      }).join("")}
    </ol>`;
    progressEl.querySelector("[data-ms-progress-label]").textContent = STEPS[cur - 1];
    progressEl.querySelector("[data-ms-progress-count]").textContent = `Pasul ${cur} din ${STEPS.length}`;
    progressEl.style.setProperty("--fo-mobile-progress-current", String(cur));
    progressEl.style.setProperty("--fo-mobile-progress-total", String(STEPS.length));
  }
  let lastScreen = "";
  function render({ focus = false } = {}) {
    const active = document.activeElement;
    const keep = active && panel.contains(active) && active.id ? `#${active.id}` : null;
    /* the mobile signature's form is the open part of its tile */
    if (S.screen === "method" && S.method === "mobile") S.screen = "a1";
    renderStepper();
    panel.innerHTML = screenOf(view())() + demoBar();
    panel.querySelectorAll("[data-ms-fill]").forEach((el) => { el.style.width = `${el.dataset.msFill}%`; });
    const prev = panel.querySelector("[data-ms-preview]");
    if (prev && window.GEAPDocPreview?.mdocsHtml) {
      prev.innerHTML = window.GEAPDocPreview.mdocsHtml({ type: "cerere", number: "C004575/2026", date: "2026-12-03", request: { number: "C004575/2026", date: "2026-12-03", type: "Eliberare", service: "Autorizație sanitară de funcționare" },
        parties: [{ role: "Solicitant", name: "FARMACIA FAMILIEI S.R.L.", lines: ["IDNO 1003600122384", "mun. Chișinău, str. Alba Iulia 20"] }, { role: "Reprezentant", name: "Ion Moraru", lines: ["IDNP 2003004005008"] }],
        groups: [{ title: "Serviciul solicitat", rows: [["Serviciul", "Autorizație sanitară de funcționare"], ["Tipul solicitării", "Eliberare"], ["Canal de depunere", "EVO · Front Office"]] }, { title: "Obiectul activității", columns: 2, rows: [["Obiectul", "Farmacia „Familia” nr. 3"], ["Adresa", "mun. Chișinău, str. Alba Iulia 20"], ["Suprafața totală", "142,5 m²"], ["Regimul de lucru", "Luni – Duminică, 08:00 – 21:00"]] }] });
      window.GEAPDocPreview.fit?.(prev);
    }
    const closed = renderSignModal();
    if (modalMode()) { lastScreen = S.screen; return; }
    if ((closed && onPage(S.screen)) || (lastScreen && lastScreen !== S.screen && onPage(lastScreen) && onPage(S.screen))) {
      /* a part of the page changed in place (form → code, search → certificates, error …): focus that part, the page
         stays put */
      const target = panel.querySelector(".ms-problem [role=alert]") || panel.querySelector("#ms-panel-title") || panel.querySelector("[data-ms-method]:checked");
      target?.focus({ preventScroll: true });
      target?.scrollIntoView?.({ block: "nearest" });
    } else if (focus || closed || (lastScreen && lastScreen !== S.screen)) {
      panel.querySelector("#ms-title")?.focus({ preventScroll: true });
      if (lastScreen && !isDemo()) window.scrollTo({ top: 0 });
    } else if (keep) {
      const el = panel.querySelector(keep);
      if (el) { el.focus({ preventScroll: true }); if (el.setSelectionRange && el.value != null) { try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) { /* tel */ } } }
    }
    lastScreen = S.screen;
  }
  function go(screen) {
    window.clearInterval(S.tick);
    S.hold = false; /* a demo state freezes its screen; the first real step makes the prototype live again */
    S.screen = screen;
    if (screen !== "done") { window.clearTimeout(S.signTimer); S.signing = false; }
    if (screen === "b1") startSearch();
    if (screen === "a2") startA2();
    if (screen === "b4") startB4();
    render({ focus: true });
  }

  /* ------------------------------------------------------------------------------------------------ simulations */
  /* ms-insert-v2 (user 2026-12-08): the search no longer finishes by itself — the insert scene loops until the reviewer
     „plugs in” the token / ID card from the prototype test strip under it (deviceFound) */
  function startSearch() { /* waits for the test strip */ }
  function deviceFound() {
    if (S.screen !== "b1") return;
    S.b.certs = S.method === "card" ? CERTS_CARD : CERTS_TOKEN;
    const usable = S.b.certs.filter((c) => !c.expired);
    S.b.selected = usable.length === 1 ? usable[0].id : null;
    announce(`Am găsit ${plural(S.b.certs.length, "certificat", "certificate")}.`);
    go("b2");
  }
  function startTimer() {
    window.clearInterval(S.tick);
    S.tick = window.setInterval(() => {
      if (S.screen !== "a2") { window.clearInterval(S.tick); return; }
      S.a2.left -= 1;
      const el = sm.querySelector("[data-ms-clock]");
      if (el) el.textContent = clock(S.a2.left);
      syncRing(false);
      if (S.a2.left === 60) { announce("Mai ai un minut ca să confirmi pe telefon."); render(); }
      /* the code of the CURRENT document expires (v9a: one code + 5:00 per document) */
      if (S.a2.left <= 0) { window.clearInterval(S.tick); S.fail = { reason: "timeout", index: S.a2.index }; announce("Timpul a expirat. Niciun document nu a fost semnat."); go("fail"); }
    }, 1000);
  }
  /* v9a (user): no auto-advance — the reviewer confirms / refuses with the test strip under the dialog; the timer of
     the current document still counts down (and times out at 0:00) */
  function startA2() {
    S.a2.left = S.a2.left || VALID_SECONDS;
    startTimer();
  }
  function startB4() { /* MoldSign Desktop answers through the test strip */ }
  /* the phone confirmed the current document (v9c): the signature draws over the document and the check replaces the
     loader (900) → the document leaves upwards (300) → the next one comes in from below with its loader, new code and
     a fresh 5:00. Last document → the success moment. Reduced motion: instant swaps. Timings mirror css/msign.css. */
  const SIGN_DRAW = 1400; /* loader out 150 · ONE pen gesture 700 · status rolls to „✓ Semnat” 900–1260 · pause 150 (css/msign.css v9g) */
  const SIGN_LEAVE = 520; /* the sheet slides right + turns 7° + fades 360; the next one comes forward 200 → 500 */
  function phoneConfirm() {
    const n = signable().length;
    if (S.a2.offline || S.a2.phase === "signing" || S.a2.phase === "leaving") return;
    const done = S.a2.index;
    const last = done + 1 >= n;
    announce(n === 1 ? "Documentul a fost confirmat." : `Documentul ${done + 1} din ${n} a fost confirmat.`);
    const next = () => {
      S.a2.index = done + 1;
      S.a2.left = VALID_SECONDS;
      S.a2.phase = reducedMotion() ? null : "entering";
      announce(`Cod nou pentru documentul ${done + 2} din ${n}: ${codeAt(done + 1).split("").join(" ")}.`);
      render();
      startTimer();
    };
    if (reducedMotion()) { if (last) finish(); else next(); return; }
    window.clearInterval(S.tick);
    S.a2.phase = "signing";
    render();
    later(() => {
      if (S.screen !== "a2") return;
      if (last) { S.a2.phase = null; finish(); return; }
      /* leaving = a class on the same illustration (no re-render, the drawn signature stays): the sheet moves up, the
         next one rises from the stack into the front spot (css/msign.css v9e) */
      S.a2.phase = "leaving";
      sm.querySelector(".ms-ill")?.classList.add("is-leaving");
      later(() => { if (S.screen === "a2") next(); }, SIGN_LEAVE);
    }, SIGN_DRAW);
  }
  function failSigning(reason) {
    clearTimers();
    S.fail = { reason, index: S.a2.index };
    announce(reason === "timeout" ? "Timpul a expirat. Niciun document nu a fost semnat." : "Semnarea nu s-a finalizat. Niciun document nu a fost semnat.");
    go("fail");
  }
  /* „documents becoming signed” (msign-v5): every card gets a signature stroke over its icon and its tag turns into
     „Semnat electronic”, staggered; then the result. Reduced motion = straight to the result. The timings mirror the
     CSS (css/msign.css · signing animation): stagger 120, stroke 600, tag pop 250, then a calm pause. */
  const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  /* success moment inside the modal (v9a, EVO WEB-04): the green check pops in and draws (CSS: --motion-duration-base +
     --motion-duration-slow), every card shows the check; the result follows after a calm pause. Reduced motion: the
     same moment without animation. */
  const SUCCESS_PAUSE = 1800;
  function finish() {
    clearTimers();
    S.done = { downloaded: new Set(), failed: new Set(), prompt: false, at: new Date() };
    const n = signable().length;
    S.signing = true;
    lastScreen = S.screen;
    announce(`Ai semnat ${plural(n, "document", "documente")}.`);
    render();
    S.signTimer = window.setTimeout(() => {
      S.signing = false;
      go("done");
    }, SUCCESS_PAUSE);
  }
  /* demo only (ms-anim): from the last document's code → „Telefon: Confirmă” → success → result */
  function replayAnim() {
    window.clearTimeout(S.signTimer);
    S.signing = false;
    S.screen = "a2";
    S.hold = true;
    S.a2 = { ...S.a2, index: Math.max(0, signable().length - 1), left: 212, offline: false };
    lastScreen = "a2";
    render();
    window.setTimeout(phoneConfirm, 900);
  }
  const demoBar = () => (document.documentElement.dataset.demoLink === "ms-anim"
    ? `<div class="ms-demo-bar" role="group" aria-label="Demo"><button class="btn btn-neutral btn-sm" type="button" data-ms-replay>${icon("rotate-arrow", 16)}<span>Redă animația</span></button></div>`
    : "");

  /* downloads: one file each (no ZIP); the PDF is a stand-in */
  function download(d) {
    if (S.done.failed.has(d.id) && S.done.retryFails) { S.done.retryFails = false; }
    S.done.failed.delete(d.id);
    try {
      const blob = new Blob([`%PDF-1.7\n% MSign prototype — ${signedName(d.name)}\n`], { type: "application/pdf" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = signedName(d.name);
      if (!isDemo()) a.click();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (e) { /* the browser blocked it */ }
    S.done.downloaded.add(d.id);
    announce(`${signedName(d.name)} descărcat.`);
  }

  /* ------------------------------------------------------------------------------------------------ dialogs */
  const dialog = document.getElementById("ms-dialog");
  function openDialog(title, body, buttons, subtitleHtml = "") {
    if (!dialog) return;
    dialog.querySelector("[data-ms-dialog-title]").textContent = title;
    const sub = dialog.querySelector("[data-ms-dialog-subtitle]");
    if (sub) { sub.innerHTML = subtitleHtml; sub.hidden = !subtitleHtml; }
    dialog.querySelector("[data-ms-dialog-body]").innerHTML = body;
    dialog.querySelector("[data-ms-dialog-footer]").innerHTML = buttons;
    if (window.__modal?.open) window.__modal.open("#ms-dialog");
    else { dialog.classList.add("is-active"); dialog.querySelector(".modal").classList.add("is-active"); dialog.setAttribute("aria-hidden", "false"); }
    window.requestAnimationFrame(() => dialog.querySelector(".modal")?.focus({ preventScroll: true }));
  }
  function closeDialog() {
    if (!dialog) return;
    if (window.__modal?.close) window.__modal.close("#ms-dialog");
    else { dialog.classList.remove("is-active"); dialog.querySelector(".modal").classList.remove("is-active"); dialog.setAttribute("aria-hidden", "true"); }
  }
  /* document viewer (v9c) = the FO #fo-certificate-modal doc view 1:1: the A4 page of the file (foDocPageHtml markup —
     the file itself is not in the prototype, so the page shows the type and what is known about it) + the signature
     card when signed; footer Închide · Descarcă */
  const viewer = document.getElementById("ms-doc-viewer");
  let viewing = null;
  function docPageHtml(doc) {
    const rows = [["Fișier", doc.fisier], ["Dimensiune", doc.size], [`${doc.verb} la`, doc.at], [doc.semnat ? "Semnat de" : "Încărcat de", doc.de]]
      .filter(([, value]) => value)
      .map(([label, value]) => `<tr><td>${esc(label)}</td><td>${esc(value)}</td></tr>`).join("");
    return `
        <div class="e-permits-dtpl__page e-permits-doc-peek__page e-permits-doc-page" data-doc-cont="${esc(doc.tip)} · continuare">
          <div class="e-permits-dtpl__surface e-permits-doc-page__surface">
            <h1>${esc(doc.tip)}</h1>
            <p>${esc(doc.lead)}</p>
            <table><colgroup><col class="e-permits-doc-page__label-col"><col></colgroup><tbody>${rows}</tbody></table>
            <p class="e-permits-doc-page__footer">${esc(doc.source)} · <span data-doc-page-label>Pagina 1 din 1</span></p>
          </div>
        </div>`;
  }
  function openViewer(d) {
    if (!viewer || !d) return;
    const signedNow = S.screen === "done";
    const name = signedNow ? signedName(d.name) : d.name;
    const at = signedNow ? S.done.at : new Date();
    const doc = {
      tip: name, fisier: name, size: sizeLabel(signedNow ? d.size + 48 * 1024 : d.size), at: `${longDate(at)}, ${time(at)}`,
      verb: signedNow ? "Semnat" : S.integration ? "Primit" : "Încărcat", de: signedNow ? "MSign" : "",
      semnat: signedNow || d.status === "signed",
      lead: S.integration ? `Document trimis spre semnare de ${S.integration.system}` : signedNow ? "Copia semnată electronic, cu semnătura ta inclusă" : "Copia documentului, încărcată de pe dispozitiv",
      source: S.integration ? S.integration.system : signedNow ? "MSign" : "Încărcat de pe dispozitiv"
    };
    viewing = d;
    viewer.querySelector("[data-ms-viewer-title]").textContent = name;
    viewer.querySelector("[data-ms-viewer-body]").innerHTML = `
          <div class="e-permits-doc-peek__canvas e-permits-detail-modal__preview" data-ms-viewer-canvas role="document" aria-label="${esc(name)}">${docPageHtml(doc)}</div>
          ${doc.semnat && window.GEAPDocPreview?.signatureHtml ? window.GEAPDocPreview.signatureHtml({ by: signedNow ? "" : (d.sigs?.[0]?.name || ""), at: doc.at }) : ""}`;
    window.__modal?.open?.("#ms-doc-viewer");
    const canvas = viewer.querySelector("[data-ms-viewer-canvas]");
    window.GEAPDocPreview?.paginate?.(canvas);
    window.requestAnimationFrame(() => window.GEAPDocPreview?.fit?.(canvas));
    viewer.querySelector(".modal")?.focus({ preventScroll: true }); /* as the FO A4 viewer: the dialog, not the × */
  }
  function openNoSig() {
    openDialog("Nu ai semnătură electronică?", `
      <div class="ms-dialog-body">
        <p class="ms-dialog-text">Ca să semnezi în MSign ai nevoie de una dintre aceste semnături electronice:</p>
        <ul class="ms-dialog-list">
          <li><strong>Semnătura mobilă</strong> — o activezi la operatorul tău de telefonie mobilă, pe o cartelă SIM.</li>
          <li><strong>Token USB</strong> — îl primești de la un prestator de servicii de certificare.</li>
          <li><strong>Buletinul de identitate</strong> — dacă are semnătură electronică pe cip. Mai ai nevoie de un cititor de carduri.</li>
        </ul>
      </div>`,
      `<button class="btn btn-neutral btn-rounded" type="button" data-close>Închide</button><a class="btn btn-primary btn-rounded" href="https://evo.gov.md/acasa/semnatura-electronica" target="_blank" rel="noopener"><span>Află cum o obții</span>${icon("external-link", 20)}</a>`);
  }
  /* „Semnături existente”: the earlier signatures of one document on the shared timeline (not on the page) */
  const docById = (id) => [...S.docs, ...(S.integration ? [S.integration.doc] : [])].find((x) => x.id === id);
  function openSigs(d) {
    if (!d?.sigs?.length) return;
    const done = S.screen === "done";
    openDialog("Semnături existente", `
      <div class="ms-dialog-body">
        ${sigsHtml(d)}
        <p class="ms-dialog-text">${done ? "Semnătura ta s-a adăugat după acestea." : "Semnătura ta se adaugă după acestea."}</p>
      </div>`,
      `<button class="btn btn-primary btn-rounded" type="button" data-close>Închide</button>`,
      nameHtml(done ? signedName(d.name) : d.name));
  }
  function leaveCheck(then) {
    const left = signable().filter((d) => !S.done.downloaded.has(d.id));
    if (S.screen !== "done" || !left.length) { then(); return; }
    S.afterLeave = then;
    openDialog("Pleci fără să descarci documentele?", `<div class="ms-dialog-body"><p class="ms-dialog-text">${left.length === 1 ? "Un document semnat nu este descărcat." : `${left.length} documente semnate nu sunt descărcate.`} MSign nu le păstrează: după ce pleci, nu le mai poți descărca.</p></div>`,
      `<button class="btn btn-destructive btn-rounded" type="button" data-ms-leave>Pleacă oricum</button><button class="btn btn-primary btn-rounded" type="button" data-ms-leave-download>${icon("export", 20)}<span>Descarcă tot</span></button>`);
  }
  function restart() {
    clearTimers();
    const keepPhone = S.forcePhone;
    S = fresh();
    S.forcePhone = keepPhone;
    go("upload");
  }

  /* mobile signature: send the request; the code + timer then replace the action area on the same page */
  function sendMobile() {
    S.method = "mobile";
    S.hold = false;
    S.a1.problem = null; S.a1.loading = true; render();
    later(() => {
      S.a1.loading = false;
      const p = phoneDigits(S.a1.phone);
      const problem = p === "60000001" ? "nomobile" : p === "60000002" ? "mismatch" : p === "60000003" ? "operator" : !navigator.onLine ? "network" : null;
      if (problem) { S.a1.problem = problem; render(); panel.querySelector("[role=alert]")?.focus?.(); announce(A1_PROBLEMS[problem][1].replace(/<[^>]+>/g, "")); return; }
      const codes = newCodes(signable().length);
      S.a2 = { code: codes[0], codes, left: VALID_SECONDS, index: 0, offline: false, phase: null };
      go("a2");
    }, 1400);
  }

  /* ------------------------------------------------------------------------------------------------ events */
  /* phone main menu (the EVO header's full-screen panel): ☰ opens, × / Esc / a link closes; focus stays inside */
  const menu = document.querySelector("[data-ms-menu]");
  const menuOpen = document.querySelector("[data-ms-menu-open]");
  const setMenu = (open) => {
    menu.hidden = !open;
    menuOpen.setAttribute("aria-expanded", String(open));
    document.documentElement.classList.toggle("is-evo-panel-open", open);
    if (open) menu.querySelector("[data-ms-menu-close]").focus();
    else menuOpen.focus();
  };
  menuOpen.addEventListener("click", () => setMenu(true));
  menu.querySelector("[data-ms-menu-close]").addEventListener("click", () => setMenu(false));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  menu.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.stopPropagation(); setMenu(false); return; }
    if (e.key !== "Tab") return;
    const items = [...menu.querySelectorAll("a[href], button")];
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  document.addEventListener("click", (e) => {
    /* footer buttons are injected after js/modal.js bound its [data-close] triggers */
    if (e.target.closest("[data-ms-dialog-footer] [data-close]")) { closeDialog(); return; }
    const t = e.target.closest("[data-ms-noop], [data-ms-home], [data-ms-choose], [data-ms-remove], [data-ms-retry], [data-ms-net-retry], [data-ms-next], [data-ms-go], [data-ms-sigs], [data-ms-nosig], [data-ms-b3], [data-ms-search-again], [data-ms-cancel-a2], [data-ms-download], [data-ms-download-all], [data-ms-again], [data-ms-leave], [data-ms-leave-download], [data-ms-retry-sign], [data-ms-restart], [data-ms-other-method], [data-ms-replay], [data-ms-stack], [data-ms-sim], [data-ms-sign-back], [data-ms-view], [data-ms-viewer-download]");
    if (!t) return;
    if (t.getAttribute("aria-disabled") === "true") { e.preventDefault(); return; }
    const ds = t.dataset;
    if ("msNoop" in ds) { e.preventDefault(); return; }
    if ("msHome" in ds) { e.preventDefault(); leaveCheck(restart); return; }
    if ("msChoose" in ds) { e.stopPropagation(); fileInput.value = ""; fileInput.click(); return; }
    if (ds.msRemove) {
      const i = S.docs.findIndex((d) => d.id === ds.msRemove);
      const removed = S.docs.splice(i, 1)[0];
      applyCount();
      announce(`${removed?.name || "Documentul"} eliminat.`);
      render();
      const nextRemove = panel.querySelectorAll("[data-ms-remove]")[Math.min(i, panel.querySelectorAll("[data-ms-remove]").length - 1)];
      (nextRemove || panel.querySelector("[data-ms-choose]:not([hidden])"))?.focus({ preventScroll: true });
      return;
    }
    if (ds.msRetry) { const d = S.docs.find((x) => x.id === ds.msRetry); if (d) { S.net = false; d.status = "uploading"; d.progress = 0; delete d.error; runUpload(d); render(); } return; }
    if ("msNetRetry" in ds) { S.net = false; S.docs.filter((d) => d.error === "network").forEach((d) => { d.status = "uploading"; d.progress = 0; delete d.error; runUpload(d); }); render(); return; }
    if (ds.msSigs) { openSigs(docById(ds.msSigs)); return; }
    if (ds.msView) { openViewer(docById(ds.msView)); return; }
    if ("msViewerDownload" in ds) {
      const d = viewing;
      if (!d) return;
      if (S.screen === "done") { download(d); render(); }
      else { try { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["%PDF-1.7\n"], { type: "application/pdf" })); a.download = d.name; if (!isDemo()) a.click(); } catch (err) { /* blocked */ } announce(`${d.name} descărcat.`); }
      return;
    }
    if ("msNosig" in ds) { openNoSig(); return; }
    if (ds.msB3) { S.b.b3 = ds.msB3; go("b3"); return; }
    if ("msSearchAgain" in ds) { S.b.selected = null; go("b1"); return; }
    if ("msCancelA2" in ds) { clearTimers(); S.a2 = { ...S.a2, index: 0, left: VALID_SECONDS }; go("a1"); return; }
    /* retry after a refusal / timeout / error: sends the same request again from the same spot */
    if ("msRetrySign" in ds) {
      /* the dialog stays open: mobile = a new request (new codes, from the first document), desktop = MoldSign again */
      S.hold = false; S.fail = fresh().fail;
      if (S.method === "mobile") { const codes = newCodes(signable().length); S.a2 = { code: codes[0], codes, left: VALID_SECONDS, index: 0, offline: false, phase: reducedMotion() ? null : "entering" }; go("a2"); }
      else go("b4");
      return;
    }
    /* „Înapoi la metode”: closes the dialog, back to the method + its part (form data / certificate kept) */
    if ("msSignBack" in ds) { clearTimers(); S.fail = fresh().fail; S.a2 = { ...S.a2, index: 0, left: VALID_SECONDS, offline: false }; go(S.method === "mobile" ? "a1" : S.b.certs.length ? "b2" : "method"); return; }
    /* prototype test strip (ms-sim): the reviewer plays the phone / MoldSign Desktop */
    if (ds.msSim) {
      const act = ds.msSim;
      if (act === "confirm") phoneConfirm();
      else if (act === "refuse") failSigning("refused");
      else if (act === "timeout") failSigning("timeout");
      else if (act === "offline") { S.a2.offline = !S.a2.offline; announce(S.a2.offline ? "Conexiunea s-a întrerupt." : "Conexiunea a revenit."); render(); }
      else if (act === "plug") deviceFound();
      else if (act === "nocerts" || act === "nodesktop") { S.b.b3 = act === "nocerts" ? "nocerts" : "desktop"; go("b3"); }
      else if (act === "desktop-sign") finish();
      else if (act === "desktop-cancel") failSigning("cancelled");
      else if (act === "desktop-fail") failSigning("failed");
      return;
    }
    if ("msRestart" in ds) { restart(); return; }
    if ("msOtherMethod" in ds) { S.method = null; S.fail = fresh().fail; go("method"); return; }
    if ("msReplay" in ds) { replayAnim(); return; }
    if ("msStack" in ds) { S.stackOpen = !S.stackOpen; S.stackAnim = S.stackOpen; render(); S.stackAnim = false; panel.querySelector(".ms-cardstack__toggle")?.focus({ preventScroll: true, focusVisible: e.detail === 0 }); return; }
    if (ds.msDownload) { const d = signable().find((x) => x.id === ds.msDownload); if (d) { download(d); render(); panel.querySelector(`[data-ms-download="${d.id}"]`)?.focus({ preventScroll: true }); } return; }
    if ("msDownloadAll" in ds || "msLeaveDownload" in ds) {
      if ("msLeaveDownload" in ds) closeDialog();
      S.done.prompt = true;
      signable().forEach((d, i) => window.setTimeout(() => { download(d); render(); }, i * 400));
      render();
      return;
    }
    if ("msAgain" in ds) { leaveCheck(restart); return; }
    if ("msLeave" in ds) { closeDialog(); const fn = S.afterLeave; S.afterLeave = null; fn?.(); return; }
    if (ds.msGo) { if (ds.msGo === "b2" && S.screen === "b4") clearTimers(); go(ds.msGo); return; }
    if (ds.msNext) {
      if (ds.msNext === "upload") { go(S.method === "mobile" ? "a1" : S.method && S.b.certs.length ? "b2" : "method"); return; }
      if (ds.msNext === "a1") {
        a1Check("idnp"); a1Check("phone");
        if (!a1Ok()) { render(); panel.querySelector("[aria-invalid=true]")?.focus(); return; }
        sendMobile();
        return;
      }
      if (ds.msNext === "b2") { go("b4"); }
    }
  });
  /* selection motion: the redraw replaces the DOM, so the library radio's own transition never runs — the picked
     option replays it (ring + dot grow in) and the part that opens below fades up; CSS only, reduced-motion = none */
  function pickMotion(input, part) {
    const opt = input?.closest(".e-permits-fo-delivery-option");
    [opt, part].forEach((el) => {
      if (!el) return;
      el.classList.add("ms-pick");
      const done = (e) => { if (e.target !== el) return; el.classList.remove("ms-pick"); el.removeEventListener("animationend", done); };
      el.addEventListener("animationend", done);
    });
  }
  document.addEventListener("change", (e) => {
    if (e.target === fileInput && fileInput.files?.length) { addFiles(fileInput.files); return; }
    /* one tile open at a time; switching keeps the documents and the mobile form's data */
    if (e.target.matches("[data-ms-method]")) {
      clearTimers();
      S.hold = false;
      S.method = e.target.value;
      if (S.method === "mobile") S.screen = "a1";
      else { S.b = { ...fresh().b }; S.screen = "b1"; startSearch(); }
      lastScreen = S.screen;
      render();
      const picked = panel.querySelector(`[data-ms-method][value="${S.method}"]`);
      pickMotion(picked, panel.querySelector(".ms-method-panel"));
      picked?.focus({ preventScroll: true });
      return;
    }
    if (e.target.matches("[data-ms-cert]")) {
      S.b.selected = e.target.value;
      render();
      const picked = panel.querySelector(`[data-ms-cert][value="${S.b.selected}"]`);
      pickMotion(picked);
      picked?.focus({ preventScroll: true });
    }
  });
  document.addEventListener("keydown", (e) => {
    const num = e.target.closest?.("#ms-phone");
    /* backspace right after a space removes the digit before it */
    if (num && e.key === "Backspace" && num.selectionStart === num.selectionEnd && num.selectionStart > 0 && num.value[num.selectionStart - 1] === " ") {
      e.preventDefault();
      const at = num.selectionStart;
      num.value = num.value.slice(0, at - 2) + num.value.slice(at - 1);
      num.setSelectionRange(at - 2, at - 2);
      num.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
  });
  document.addEventListener("input", (e) => {
    const f = e.target.dataset?.msA1;
    if (!f) return;
    if (f === "idnp") e.target.value = e.target.value.replace(/\D/g, "").slice(0, 13);
    if (f === "phone") maskPhoneInput(e.target);
    S.a1[f] = e.target.value;
    if (S.a1.errors[f]) a1Check(f);
    const counter = panel.querySelector(".e-permits-fo-field__counter");
    if (f === "idnp" && counter) counter.textContent = `${S.a1.idnp.length}/13`;
    /* only the primary button follows the typing (a full redraw would drop the caret) */
    const btn = panel.querySelector("[data-ms-next=a1]");
    if (btn) {
      if (a1Ok()) { btn.removeAttribute("aria-disabled"); btn.removeAttribute("data-tooltip-reason"); }
      else { btn.setAttribute("aria-disabled", "true"); btn.setAttribute("data-tooltip-reason", "Completează IDNP-ul și numărul de telefon."); }
    }
    if (S.a1.errors[f] === "") render();
  });
  /* inline errors „as completed” = on leaving the field */
  document.addEventListener("focusout", (e) => {
    const f = e.target.dataset?.msA1;
    if (!f || !S.a1[f]) return;
    const before = S.a1.errors[f] || "";
    a1Check(f);
    if ((S.a1.errors[f] || "") !== before) window.setTimeout(render, 0);
  });
  /* drag & drop (desktop, step 1): the whole page accepts files; a soft brand overlay over the step only while dragging */
  const dropOverlay = root.querySelector("[data-ms-drop-overlay]");
  let dragDepth = 0;
  const canDrop = (e) => S.screen === "upload" && !isPhone() && [...(e.dataTransfer?.types || [])].includes("Files");
  /* empty step: the grey hero panel itself shows the drop state (dashed brand border only while dragging); with
     documents listed: the overlay over the step column */
  const setDrag = (on) => {
    S.dragover = on;
    root.classList.toggle("is-dragover", on);
    const hero = panel.querySelector("[data-ms-hero]");
    hero?.classList.toggle("is-dragover", on);
    if (dropOverlay) dropOverlay.hidden = !on || Boolean(hero);
  };
  document.addEventListener("dragenter", (e) => { if (!canDrop(e)) return; e.preventDefault(); dragDepth += 1; setDrag(true); });
  document.addEventListener("dragover", (e) => { if (!canDrop(e)) return; e.preventDefault(); });
  document.addEventListener("dragleave", (e) => { if (!S.dragover) return; dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) setDrag(false); });
  document.addEventListener("drop", (e) => {
    if (!canDrop(e)) return;
    e.preventDefault();
    dragDepth = 0;
    setDrag(false);
    if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
  });
  window.addEventListener("offline", () => { if (S.screen === "upload" && busy()) { S.net = true; render(); } if (S.screen === "a2") { S.a2.offline = true; render(); } });
  window.addEventListener("online", () => { if (S.screen === "a2" && S.a2.offline) { S.a2.offline = false; render(); } });
  /* leaving with signed documents not downloaded: the browser's own dialog (never in demo links — tools navigate away) */
  window.addEventListener("beforeunload", (e) => {
    if (isDemo() || S.screen !== "done") return;
    if (signable().some((d) => !S.done.downloaded.has(d.id))) { e.preventDefault(); e.returnValue = ""; }
  });
  window.matchMedia("(max-width: 760px)").addEventListener?.("change", () => render());

  /* ------------------------------------------------------------------------------------------------ demo states */
  const many = (n) => Array.from({ length: n }, (_, i) => doc(`document-${String(i + 1).padStart(2, "0")}-contract-${["vanzare", "locatiune", "prestari", "colaborare"][i % 4]}.pdf`, 0.4 + (i % 5) * 0.6));
  const withDocs = (extra = {}) => ({ docs: READY_SET(), ...extra });
  const integ = (kind) => ({
    integration: { system: "SIA GEAP", kind, doc: doc(kind === "xml" ? "cerere-C004575-2026.xml" : "cerere-autorizatie-sanitara-C004575-2026.pdf", kind === "xml" ? 0.02 : 0.3) }
  });
  const fiveDocs = () => [...READY_SET(), doc("proces-verbal-receptie.pdf", 0.6), doc("factura-fiscala-AB123456.pdf", 0.2)];
  const DEMO = {
    "ms-01a": {},
    "ms-01b": { docs: [doc("contract-prestari-servicii-2026.pdf", 1.2), doc("anexa-2-lista-echipamentelor.pdf", 6.8, { status: "validating" }), doc("raport-tehnic-final-decembrie-2026.pdf", 14.2, { status: "uploading", progress: 62 })] },
    "ms-01c": withDocs(),
    "ms-01d": { docs: [doc("contract-prestari-servicii-2026.pdf", 1.2), doc("scan-buletin.jpg", 2.1, { status: "error", error: "type" }), doc("raport-anual-2025.pdf", 31.5, { status: "error", error: "size" }), doc("contract-vechi-deteriorat.pdf", 0.9, { status: "error", error: "damaged" })] },
    "ms-01e": { docs: many(12) },
    "ms-01g": { after: () => setDrag(true) },
    "ms-01h": withDocs({ after: () => openSigs(S.docs.find((d) => d.sigs?.length)) }),
    "ms-01f": { net: true, docs: [doc("contract-prestari-servicii-2026.pdf", 1.2), doc("acord-de-colaborare-semnat.pdf", 0.8, { status: "signed", sigs: SIGS }), doc("raport-tehnic-final-decembrie-2026.pdf", 14.2, { status: "error", error: "network" })] },
    "ms-02a": withDocs({ screen: "method" }),
    "ms-02g": { docs: [doc("contract-prestari-servicii-2026.pdf", 1.2)], screen: "method" },
    "ms-02h": { docs: many(10), screen: "method" },
    "ms-02i": { docs: many(10), screen: "method", stackOpen: true },
    "ms-02b": withDocs({ screen: "b1", method: "token" }),
    "ms-02c": withDocs({ screen: "method", forcePhone: true, method: "mobile" }),
    "ms-02d": { screen: "method", ...integ("pdf") },
    "ms-02e": { screen: "method", ...integ("xml") },
    "ms-02f": withDocs({ screen: "method", after: openNoSig }),
    "ms-a1a": withDocs({ screen: "a1", method: "mobile" }),
    "ms-a1b": withDocs({ screen: "a1", method: "mobile", a1: { idnp: "2003004005006", phone: "22 123", errors: { idnp: "IDNP-ul nu este valid. Verifică cifrele.", phone: "Introdu un număr mobil valid: 8 cifre după +373, de ex. 69 123 456." }, loading: false, problem: null } }),
    "ms-a1c": withDocs({ screen: "a1", method: "mobile", a1: { idnp: "2003004005008", phone: "69 123 456", errors: {}, loading: true, problem: null } }),
    "ms-a1d": withDocs({ screen: "a1", method: "mobile", a1: { idnp: "2003004005008", phone: "60 000 001", errors: {}, loading: false, problem: "nomobile" } }),
    "ms-a1e": withDocs({ screen: "a1", method: "mobile", a1: { idnp: "2003004005008", phone: "60 000 002", errors: {}, loading: false, problem: "mismatch" } }),
    "ms-a1f": withDocs({ screen: "a1", method: "mobile", a1: { idnp: "2003004005008", phone: "60 000 003", errors: {}, loading: false, problem: "operator" } }),
    "ms-a1g": withDocs({ screen: "a1", method: "mobile", a1: { idnp: "2003004005008", phone: "69 123 456", errors: {}, loading: false, problem: "network" } }),
    "ms-a2a": { docs: [doc("contract-prestari-servicii-2026.pdf", 1.2)], screen: "a2", method: "mobile", a1: { idnp: "2003004005008", phone: "69123456", errors: {} }, a2: { code: "4821", left: VALID_SECONDS, index: 0 } },
    "ms-a2b": { docs: fiveDocs(), screen: "a2", method: "mobile", a1: { idnp: "2003004005008", phone: "69123456", errors: {} }, a2: { code: "4821", left: 212, index: 1 } },
    "ms-a2c": { docs: fiveDocs(), screen: "a2", method: "mobile", a1: { idnp: "2003004005008", phone: "69123456", errors: {} }, a2: { code: "4821", left: 47, index: 3 } },
    "ms-a2d": { docs: [doc("contract-prestari-servicii-2026.pdf", 1.2)], screen: "fail", method: "mobile", fail: { reason: "refused", index: 0 } },
    "ms-a2e": withDocs({ screen: "fail", method: "mobile", a1: { idnp: "2003004005008", phone: "69123456", errors: {} }, fail: { reason: "timeout", index: 1 } }),
    "ms-a2f": { docs: fiveDocs(), screen: "a2", method: "mobile", a1: { idnp: "2003004005008", phone: "69123456", errors: {} }, a2: { code: "4821", left: 168, index: 2, offline: true } },
    /* v9a success moment inside the signing modal (held; live it moves on to the result after a short pause) */
    "ms-a2g": { docs: fiveDocs(), screen: "a2", method: "mobile", a1: { idnp: "2003004005008", phone: "69123456", errors: {} }, a2: { code: "4821", left: 212, index: 4 }, signing: true },
    "ms-a2h": { docs: [doc("contract-prestari-servicii-2026.pdf", 1.2)], screen: "a2", method: "mobile", a1: { idnp: "2003004005008", phone: "69123456", errors: {} }, a2: { code: "4821", left: 212, index: 0 }, signing: true },
    "ms-a2i": { docs: fiveDocs(), screen: "a2", method: "mobile", a1: { idnp: "2003004005008", phone: "69123456", errors: {} }, a2: { code: "4821", left: 96, index: 1, phase: "signing" } },
    /* v9c: a document opened from its card (step 1 · result) */
    "ms-01i": withDocs({ screen: "upload", after: () => openViewer(S.docs[0]) }),
    "ms-10e": withDocs({ screen: "done", method: "mobile", downloaded: 1, after: () => openViewer(signable()[0]) }),
    "ms-b1": withDocs({ screen: "b1", method: "token" }),
    "ms-b1c": withDocs({ screen: "b1", method: "card" }),
    "ms-b2a": withDocs({ screen: "b2", method: "token", b: { certs: CERTS_TOKEN, selected: "c-org", b3: "desktop" } }),
    "ms-b2b": withDocs({ screen: "b2", method: "card", b: { certs: CERTS_CARD, selected: "c-card", b3: "desktop" } }),
    "ms-b3a": withDocs({ screen: "b3", method: "token", b: { certs: [], selected: null, b3: "desktop" } }),
    "ms-b3b": withDocs({ screen: "b3", method: "token", b: { certs: [], selected: null, b3: "nocerts" } }),
    "ms-b3c": withDocs({ screen: "b3", method: "card", b: { certs: [], selected: null, b3: "nocerts" } }),
    "ms-b4a": withDocs({ screen: "b4", method: "card", b: { certs: CERTS_CARD, selected: "c-card", b3: "desktop" } }),
    "ms-b4b": withDocs({ screen: "fail", method: "token", b: { certs: CERTS_TOKEN, selected: "c-org", b3: "desktop" }, fail: { reason: "cancelled", index: 0 } }),
    "ms-10a": withDocs({ screen: "done", method: "mobile" }),
    "ms-10b": withDocs({ screen: "done", method: "token", downloaded: 1, prompt: true }),
    "ms-10c": withDocs({ screen: "done", method: "mobile", downloaded: 1, failed: 1 }),
    "ms-10d": withDocs({ screen: "done", method: "mobile", downloaded: 1, after: () => leaveCheck(restart) }),
    "ms-11a": { docs: fiveDocs(), screen: "fail", method: "mobile", fail: { reason: "refused", index: 2 } },
    "ms-11b": withDocs({ screen: "fail", method: "token", b: { certs: CERTS_TOKEN, selected: "c-org", b3: "desktop" }, fail: { reason: "failed", index: 0 } }),
    "ms-11c": withDocs({ screen: "fail", method: "token", b: { certs: CERTS_TOKEN, selected: "c-org", b3: "desktop" }, fail: { reason: "cert", index: 0 } }),
    "ms-e19": withDocs({ screen: "expired", method: "mobile" }),
    /* „documents becoming signed”: the phone confirmed → the animation → the result; „Redă animația” replays it */
    "ms-anim": withDocs({ screen: "a2", method: "mobile", a1: { idnp: "2003004005008", phone: "69123456", errors: {} }, a2: { code: "4821", left: 212, index: 2 }, after: () => window.setTimeout(phoneConfirm, 900) })
  };

  function boot() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("state");
    const st = id && DEMO[id];
    if (st) {
      document.documentElement.dataset.demoLink = id;
      const { after, downloaded = 0, failed = 0, prompt = false, ...rest } = st;
      S = { ...fresh(), ...rest, hold: true };
      S.a1 = { ...fresh().a1, ...(rest.a1 || {}) };
      S.a2 = { ...fresh().a2, ...(rest.a2 || {}) };
      S.b = { ...fresh().b, ...(rest.b || {}) };
      const docs = signable();
      S.done = { downloaded: new Set(docs.slice(0, downloaded).map((d) => d.id)), failed: new Set(docs.slice(downloaded, downloaded + failed).map((d) => d.id)), prompt, at: new Date(2026, 11, 3, 14, 32) };
      applyCount();
      render();
      if (S.screen === "a2") startTimer();
      if (after) after();
      document.documentElement.dataset.demoState = id;
      return;
    }
    if (id) console.warn(`[msign] Unknown state "${id}"`);
    const kind = params.get("integration");
    if (kind === "pdf" || kind === "xml") Object.assign(S, { screen: "method" }, integ(kind));
    render();
    document.documentElement.dataset.demoState = "live";
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
