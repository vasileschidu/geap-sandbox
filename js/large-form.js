/* ==========================================================================
   GEAPLargeForm — large request forms (large-form-v1, Azure Issue 97090; first example: service 118
   „Certificat de operator de aerodrom/heliport”). components.md › „Large request form”.

   A service switches it on in its FO flow schema (data/acte-permisive.json): „Detalii solicitare” (step 2) gets
   `pages: [{ id, label, title, sections: [{ id, title, fields }] }]` instead of `sections`. The FO
   (js/e-permits-acte-permisive.js) shows every page as a step of the FO stepper; this module is the ONE data
   model of the submitted answers, shared by:
     · FO „Verificare și semnare” — one summary section per form section, „Editează” jumps to its page;
     · BO dossier › „Detalii solicitare” — the same sections, read-only.
   Both draw the sections with the shared configured-fields renderer GEAPActView.fieldsHtml (BO details card;
   a grid = records-v1: each row a block with all its values, never a table).

   API
     groups(pages, raw)       → [{ page, id, title, items }] — raw(field) = the answer (grid: [{ colKey: value }])
     display(field, value)    → the text a single answer reads like („3 590 m”, „Da”, „+373 22 525 111”)
     flow(id)                 → Promise of the FO flow schema (extends resolved) — BO reads labels from it
     decorate(rows)           → the seeded BO dossier becomes a 118 request (SEED, idempotent)
     boHtml(row, section)     → the BO sections of a decorated dossier ("" for other dossiers)
   ========================================================================== */
(() => {
  "use strict";

  const esc = (value) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const isEmpty = (value) => value == null || value === "" || (Array.isArray(value) && !value.length);

  /* ---------------------------------------------------------------- answers → text */
  function display(field, value) {
    if (isEmpty(value)) return "";
    switch (field.type) {
      case "radio":
      case "segment": return (field.options || []).find((option) => option.value === value)?.label || String(value);
      case "number":
      case "money": return `${String(value).replace(".", ",")}${field.unit ? ` ${field.unit}` : ""}`;
      case "phone": {
        const digits = String(value).replace(/\s+/g, "");
        return digits.startsWith("+") ? digits : `${field.countryCode || "+373"} ${digits.replace(/^(\d{2})(\d{3})(\d+)$/, "$1 $2 $3")}`;
      }
      default: return Array.isArray(value) ? value.join(", ") : String(value);
    }
  }

  /* one grid cell: the FO grid's own formatter (units, radio labels, dates) */
  const cellText = (col, value) => (window.GEAPFoRepeat?.formatValue ? window.GEAPFoRepeat.formatValue(col, value) : (isEmpty(value) ? "" : String(value)));

  /* the answers of every section, in the form's order; a grid = { label, columns, rows } for fieldsHtml */
  function groups(pages, raw) {
    return (pages || []).flatMap((page, pageIndex) => (page.sections || []).map((section) => ({
      page: pageIndex,
      pageLabel: page.label,
      id: section.id,
      title: section.title || page.title || page.label,
      items: (section.fields || []).filter((field) => !["info", "callout", "separator", "hidden"].includes(field.type)).map((field) => {
        const value = raw(field);
        if (field.type !== "grid") return { label: field.label, value: display(field, value) };
        const columns = field.columns || [];
        return {
          label: field.label,
          columns: columns.map((col) => ({ label: col.label, type: col.type === "number" ? "number" : "text" })),
          rows: (Array.isArray(value) ? value : []).map((row) => columns.map((col) => cellText(col, row?.[col.key]))),
          ...(field.review?.titleColumns ? { titleColumns: field.review.titleColumns } : {}),
          ...(field.review && "numbered" in field.review ? { numbered: field.review.numbered } : {})
        };
      })
    })));
  }

  /* ---------------------------------------------------------------- the flow schema (BO reads labels from it) */
  const flows = new Map();
  function flow(id) {
    if (!flows.has(id)) {
      flows.set(id, fetch("data/acte-permisive.json", { cache: "no-store" }).then((response) => response.json()).then((data) => {
        const list = data.frontOfficeFlows || [];
        const own = list.find((item) => item.id === id);
        const base = own?.extends && list.find((item) => item.id === own.extends);
        if (!own || !base) return own || null;
        const steps = new Map((own.steps || []).map((step) => [Number(step.index), step]));
        return { ...base, ...own, steps: (base.steps || []).map((step) => steps.get(Number(step.index)) || step) };
      }).catch(() => null));
    }
    return flows.get(id);
  }
  const pagesOf = (schema) => schema?.steps?.find((step) => Number(step.index) === 2)?.pages || null;

  /* ---------------------------------------------------------------- BO: the seeded 118 request */
  /* one generated dossier (in examination, not used by other demo states) becomes the filed 118 request; its answers
     = the flow's demo values (`largeFormDemo.values`), so FO Verificare and the BO show the same data */
  const SEED = {
    id: "D-2026-004587",
    flow: "118-full-flow",
    serviciu: "Certificat de operator de aerodrom/heliport",
    numeSolicitant: "Victor Munteanu",
    companie: "Î.S. „Aeroportul Internațional Chișinău”",
    /* = the FO 118 applicant (data/acte-permisive.json `subjectsAdd` pj-aeroport-chisinau, representative Victor Munteanu) */
    phone: "+37322525111",
    email: "v.munteanu@airport.md"
  };
  function decorate(rows) {
    const row = (rows || []).find((item) => item.id === SEED.id);
    if (!row || row.largeForm) return;
    Object.assign(row, { serviciu: SEED.serviciu, numeSolicitant: SEED.numeSolicitant, companie: SEED.companie, tipDosar: "Eliberare", largeForm: { flow: SEED.flow }, contactTelefon: SEED.phone, contactEmail: SEED.email });
    flow(SEED.flow);
  }

  /* the BO sections (one per form section). The schema loads once; until then a placeholder that fills itself. */
  let pendingSeq = 0;
  function boHtml(row, section) {
    if (!row?.largeForm || !window.GEAPActView) return "";
    const render = (schema) => {
      const pages = pagesOf(schema);
      const values = schema?.largeFormDemo?.values || {};
      if (!pages) return "";
      return groups(pages, (field) => values[field.id]).map((group) => window.GEAPActView.fieldsHtml([{ title: group.title, items: group.items }], { section })).join("");
    };
    const known = flows.get(row.largeForm.flow);
    const id = `lf-bo-${++pendingSeq}`;
    (known || flow(row.largeForm.flow)).then((schema) => {
      const node = document.getElementById(id);
      if (node) node.outerHTML = render(schema);
    });
    return `<div id="${id}" data-lf-pending></div>`;
  }

  /* the shell may have built its dossiers before this deferred module ran: decorate them now (idempotent) */
  const early = window.GEAPShellApi?.dossierStore?.();
  if (early?.runtimeRows) decorate(early.runtimeRows);

  window.GEAPLargeForm = { groups, display, flow, decorate, boHtml, SEED };
})();
