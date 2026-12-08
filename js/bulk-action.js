/* =====================================================================================
   GEAPBulkAction — ONE bulk-action pattern for dossiers (bulk-v1, 2026-12-03; user OK 2026-12-03)
   US-400 97363 arhivare · US-424 98139 distribuire · US-425 98140 redistribuire · US-426 98141 / US-427 98142 radiere ·
   US-428 98143 / US-429 98144 redeschidere · US-430 98145 transfer administrativ (Push Case). components.md › „Bulk action”.

   1. Selection: the host list's row checkboxes (shell `workplaceState.selected`, selection order kept = „primul dosar
      selectat”) → the library selection bar (js/selection-bar.js) shows the actions the role may run, „Arhivează (3)”;
      destructive ones red. A host registers itself: (window.GEAPBulkHosts ||= []).push({ id, active(reg), rows(),
      actions(rows) → [{ key, label, icon, danger, attrs, reason, run(rows) }], unit: [one, many] }).
   2. ONE dialog (the library #case-action-modal through GEAPRegistre.openModal), steps:
        form     — title, lead, „Dosare selectate” table (Nr. dosar + columns), the action's fields, Anulează · <submit>
        warning  — „Următoarele dosare nu corespund condițiilor acțiunii și nu participă la acțiune.” + Nr. dosar · Motiv,
                   Renunță (nothing changes) · Continuă
        none     — „Niciunul dintre dosarele selectate nu corespunde condițiilor acțiunii.” + the reasons, Închide
        result   — „Au fost … N dosare.” + Nr. dosar · Rezultat (ok label / Eroare + why), Închide
      All eligible → runs at once (no warning). All succeeded → the success toast + „Vezi rezultatul” (the result step).
      open(cfg) renders the form step; proceed(cfg, values) starts after a form the host drew itself (the shell's case
      form for distribution / redistribution — its specialist picker is reused 1:1).
      cfg: { key, title, subtitle, lead, items: [{ id, nr, serviciu, … }], columns: [[label, (item) → html]], fieldsHtml,
             noteHtml, size: "lg", bind(root), read(root) → values | null, check(item, values, items) → "" | reason,
             run(item, values) → "" | error, submitLabel, submitIcon, danger, okLabel, successText(n), tone,
             resultTitle, after(results, values), demoReason, resultLink (false = toast without „Vezi rezultatul”),
             words: { one, many, col, list, selOne, selMany, warning, none, leftOne, leftMany, out, each, check } — the item noun
             (default dossiers; bulk-431 acts: „Acte selectate”, „Act”, „Următoarele acte nu corespund …”),
             back (true = „Renunță” in the warning returns to the form, the values kept — the host's bind redraws them),
             noneReasons (false = the none step shows only the message + „Închide”, no table) }
      trf-adm-v1 (2026-12-08, PO GEAP 16995:109663 on US-430): the transfer uses back + noneReasons: false.
   3. Every item is processed separately (an error never stops the others) and logged by the host's run (Jurnal + audit).
   Direct calls: #bulk/<slug> → the host list when the role has the right, else „Acces interzis” (hosts give `routes`).
   Demo switches: ?bulk-neeligibil=<id,…> (changed meanwhile → the action's demoReason) · ?bulk-eroare=<id,…> (the
   operation fails for these → „Eroare” in the result) · ?bulk-fara-drept=<id,…> (an authority without the right).
   ===================================================================================== */
(function () {
  "use strict";
  if (window.GEAPBulkAction) return;

  const params = new URLSearchParams(window.location.search);
  const G = () => window.GEAPRegistre || {};
  const A = () => window.GEAPShellApi || {};
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const icon = (name, size = 20, cls = "icon") => `<svg class="${cls}" width="${size}" height="${size}" aria-hidden="true"><use href="assets/icons/sprite.svg#icon-${name}"></use></svg>`;
  const tag = (label, tone) => window.GEAPTag?.html(label, tone) || esc(label);
  const idsOf = (key) => String(params.get(key) || "").split(",").map((s) => s.trim()).filter(Boolean);
  const demo = {
    ineligible: (id) => idsOf("bulk-neeligibil").includes(id),
    error: (id) => idsOf("bulk-eroare").includes(id),
    noRight: (id) => idsOf("bulk-fara-drept").includes(id)
  };
  /* „1 dosar” · „3 dosare” · „20 de dosare” */
  const count = (n, one, many) => `${n} ${n === 1 ? one : n % 100 >= 20 || (n % 100 === 0 && n) ? `de ${many}` : many}`;
  /* the success sentence of the stories („Au fost arhivate <N> dosare.”), singular for one: „A fost arhivat 1 dosar.” */
  const doneText = (n, verb) => (n === 1 ? `A fost ${verb} 1 dosar.` : `Au fost ${verb.replace(/t$/, "te")} ${count(n, "dosar", "dosare")}.`);
  const MSG = {
    warning: "Următoarele dosare nu corespund condițiilor acțiunii și nu participă la acțiune.",
    none: "Niciunul dintre dosarele selectate nu corespunde condițiilor acțiunii.",
    noRight: "Dreptul nu este acordat pentru autoritatea dosarului",
    failed: "Eroare tehnică la salvare. Încearcă din nou."
  };
  /* the object the items are (bulk-431: acts as well as dossiers) — cfg.words overrides any of these */
  const WORDS = {
    one: "dosar", many: "dosare", col: "Nr. dosar", list: "Dosare selectate", selOne: "dosar selectat", selMany: "dosare selectate",
    warning: MSG.warning, none: MSG.none, leftOne: "Un dosar a rămas neschimbat.", leftMany: ["dosar a rămas neschimbat", "dosare au rămas neschimbate"],
    out: "Dosarele care nu participă", each: "Rezultatul fiecărui dosar",
    /* bulk-check-title-v1 (2026-12-08, PO on GEAP 17017:119645): the warning / none step = the eligibility check, never the
       question of the form again („Confirmi …?” after „Confirmă” read as if the action had already run) */
    check: "Verificarea dosarelor selectate"
  };
  const words = () => ({ ...WORDS, ...(S?.cfg?.words || {}) });

  /* ---------------------------------------------------------------- the dialog */
  const MODAL = "#case-action-modal";
  const root = () => document.querySelector(MODAL);
  let S = null; /* { cfg, step, values, ok: items, bad: [{ it, why }], results: [{ it, err }] } */

  const btn = (label, attrs, cls = "btn-neutral", iconName = "") => `<button class="btn ${cls} btn-rounded" type="button" ${attrs}>${iconName ? icon(iconName, 20, "icon small") : ""}<span>${esc(label)}</span></button>`;
  const nrCell = (item) => A().renderListCode?.(item.nr) || esc(item.nr);
  /* the tables = the env-sync dialog table (library table classes inside the dialog) */
  function table(caption, head, rowsHtml) {
    return `<div class="e-permits-workplace__table-wrap e-permits-rpt-table-wrap e-permits-bulk__table">
      <table class="e-permits-workplace__table e-permits-reg-table__table e-permits-rpt-table">
        <caption class="u-visually-hidden">${esc(caption)}</caption>
        <thead><tr>${head.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>`;
  }
  const section = (title, meta, inner) => `
    <section class="e-permits-dosar-profil__section e-permits-bulk__section">
      <div class="e-permits-dosar-profil__section-heading">
        <h3 class="e-permits-dosar-profil__section-title">${esc(title)}</h3>
        ${meta ? `<span class="e-permits-dosar-profil__section-meta">${esc(meta)}</span>` : ""}
      </div>
      ${inner}
    </section>`;
  const textCell = (text) => `<span data-cell-tooltip="${esc(text)}">${esc(text || "—")}</span>`;
  /* the selected dossiers: Nr. dosar + the host's columns (default Serviciu) — also used inside the shell's case form */
  function listHtml(items, { columns = null, title = "", w = WORDS } = {}) {
    const cols = columns || [["Serviciu", (it) => textCell(it.serviciu)]];
    const head = title || w.list;
    const rows = items.map((it) => `<tr><td>${nrCell(it)}</td>${cols.map(([, cell]) => `<td>${cell(it)}</td>`).join("")}</tr>`).join("");
    return section(head, count(items.length, w.one, w.many), table(head, [w.col, ...cols.map(([label]) => label)], rows));
  }
  const reasonsHtml = (bad) => { const w = words(); return table(w.out, [w.col, "Motiv"], bad.map(({ it, why }) => `<tr><td>${nrCell(it)}</td><td>${textCell(why)}</td></tr>`).join("")); };

  function render(step, { back = false } = {}) {
    S.step = step;
    const c = S.cfg;
    let title = c.title;
    let body = "";
    let footer = "";
    const w = words();
    if (step === "form") {
      body = `${c.lead ? `<p class="e-permits-passport__lead">${c.lead}</p>` : ""}
        ${listHtml(c.items, { columns: c.columns, w })}
        ${c.noteHtml || ""}
        ${c.fieldsHtml || ""}`;
      footer = btn("Anulează", "data-case-close") + btn(c.submitLabel, "data-bulk-submit", c.danger ? "btn-destructive" : "btn-primary", c.submitIcon || "");
    } else if (step === "warning") {
      title = w.check;
      body = `<p class="e-permits-passport__lead">${esc(w.warning)}</p>
        ${reasonsHtml(S.bad)}
        ${A().renderInfoNote?.(`Participă la acțiune: <strong>${esc(count(S.ok.length, w.one, w.many))}</strong> din ${esc(count(c.items.length, w.selOne, w.selMany))}.`) || ""}`;
      footer = btn("Renunță", "data-bulk-close") + btn("Continuă", "data-bulk-continue", c.danger ? "btn-destructive" : "btn-primary");
    } else if (step === "none") {
      title = w.check;
      body = `${A().renderNotice?.("warning", esc(w.none), { role: "alert" }) || `<p>${esc(w.none)}</p>`}
        ${c.noneReasons === false ? "" : reasonsHtml(S.bad)}`;
      footer = btn("Închide", "data-bulk-close");
    } else {
      const done = S.results.filter((r) => !r.err).length;
      const failed = S.results.length - done;
      title = c.resultTitle || c.title;
      const rows = S.results.map(({ it, err }) => `<tr><td>${nrCell(it)}</td><td>${err
        ? `<span class="e-permits-workplace__date-stack"><span>${tag("Eroare", "danger")}</span><span class="e-permits-workplace__date-meta" data-cell-tooltip="${esc(err)}">${esc(err)}</span></span>`
        : tag(c.okLabel, "success")}</td></tr>`).join("");
      body = `<p class="e-permits-passport__lead">${esc(done ? c.successText(done) : "Nicio operație nu a reușit.")}${failed ? ` ${esc(failed === 1 ? w.leftOne : `${count(failed, w.leftMany[0], w.leftMany[1])}.`)}` : ""}</p>
        ${section(w.each, `${done} ${done === 1 ? "reușită" : "reușite"} · ${failed} ${failed === 1 ? "nereușită" : "nereușite"}`, table(w.each, [w.col, "Rezultat"], rows))}`;
      footer = btn("Închide", "data-bulk-close");
    }
    G().openModal?.({ kind: "bulk", title, subtitle: step === "form" ? c.subtitle || "" : "", body, footer: `<div class="modal-buttons">${footer}</div>` });
    const box = root()?.querySelector(".modal");
    const lg = step === "form" && c.size === "lg";
    box?.classList.toggle("modal--lg", lg);
    box?.classList.toggle("modal--md", !lg);
    const scroller = root()?.querySelector(".modal-content");
    if (scroller) scroller.scrollTop = 0;
    if (step === "form") c.bind?.(root());
    requestAnimationFrame(() => {
      const target = step === "form" && back
        ? root()?.querySelector("[data-bulk-submit]")
        : step === "form"
        ? (c.focus && root()?.querySelector(c.focus)) || root()?.querySelector("[data-bulk-submit]")
        : root()?.querySelector("[data-bulk-continue], [data-bulk-close]");
      target?.focus({ preventScroll: true });
    });
  }

  function evaluate() {
    const c = S.cfg;
    const judged = c.items.map((it) => ({ it, why: demo.ineligible(it.id) ? c.demoReason || MSG.none : demo.noRight(it.id) ? MSG.noRight : c.check?.(it, S.values, c.items) || "" }));
    S.ok = judged.filter((j) => !j.why).map((j) => j.it);
    S.bad = judged.filter((j) => j.why);
    if (!S.ok.length) { render("none"); return; }
    if (S.bad.length) { render("warning"); return; }
    execute();
  }
  function execute() {
    const c = S.cfg;
    S.results = S.ok.map((it) => {
      if (demo.error(it.id)) return { it, err: MSG.failed };
      try { return { it, err: c.run(it, S.values) || "" }; } catch (error) { console.warn(error); return { it, err: MSG.failed }; }
    });
    G().save?.();
    c.after?.(S.results, S.values);
    const done = S.results.filter((r) => !r.err).length;
    if (done === S.results.length) {
      G().closeModal?.();
      const keep = S;
      window.GEAPToast?.show({
        type: c.tone || "success",
        message: c.successText(done),
        action: c.resultLink === false ? undefined : { label: "Vezi rezultatul", onClick: () => { S = keep; render("result"); } },
        key: "bulk-result"
      });
      return;
    }
    render("result");
  }

  function open(cfg) {
    if (!cfg?.items?.length) return;
    S = { cfg, values: null };
    render("form");
  }
  function proceed(cfg, values) {
    if (!cfg?.items?.length) return;
    S = { cfg, values: values || {} };
    evaluate();
  }

  document.addEventListener("click", (event) => {
    const t = event.target;
    if (!S || !t.closest?.(MODAL)) return;
    if (t.closest("[data-bulk-submit]")) {
      const values = S.cfg.read ? S.cfg.read(root()) : {};
      if (values === null || values === undefined) return;
      S.values = values;
      evaluate();
      return;
    }
    if (t.closest("[data-bulk-continue]")) { execute(); return; }
    /* trf-adm-v1: „Renunță” of the warning goes back to the form (values kept) when the host asks for it */
    if (t.closest("[data-bulk-close]") && S.step === "warning" && S.cfg.back) { render("form", { back: true }); return; }
    if (t.closest("[data-bulk-close]")) G().closeModal?.();
  });

  /* ---------------------------------------------------------------- the selection bar host */
  const hosts = () => window.GEAPBulkHosts || [];
  const regEl = () => document.querySelector("[data-workplace]");
  const selectedIds = () => [...(A().workplaceState?.selected || [])];
  /* the selected rows of the open list, in the order they were selected */
  function selectedRows() {
    const byId = new Map((A().workplaceState?.rows || []).map((r) => [r.id, r]));
    return selectedIds().map((id) => byId.get(id)).filter(Boolean);
  }
  const barOf = (reg, id) => reg?.querySelector(`[data-bulk-bar="${id}"]`);
  function ensureBars(reg) {
    const toolbar = reg?.querySelector("[data-workplace-toolbar]");
    if (!toolbar || !window.GEAPSelectionBar) return;
    hosts().forEach((h) => {
      if (barOf(reg, h.id)) return;
      toolbar.insertAdjacentHTML("afterend", window.GEAPSelectionBar.html({ label: h.label || "Dosare selectate", actionsHtml: "" }).replace("data-selection-bar>", `data-selection-bar data-bulk-bar="${h.id}">`));
    });
  }
  const actionHtml = (a, n) => `<button class="btn ${a.danger ? "btn-destructive" : "btn-neutral"} btn-sm" type="button" data-bulk-action="${esc(a.key)}"${a.reason ? ` aria-disabled="true" data-tooltip-reason="${esc(a.reason)}"` : ""} ${a.attrs || ""}>${a.icon ? icon(a.icon, 16) : ""}<span>${esc(`${a.label} (${n})`)}</span></button>`;
  function sync() {
    const reg = regEl();
    if (!reg) return;
    ensureBars(reg);
    hosts().forEach((h) => {
      const bar = barOf(reg, h.id);
      if (!bar) return;
      const on = !reg.hidden && h.active(reg);
      const rows = on ? (h.rows ? h.rows() : selectedRows()) : [];
      const actions = rows.length ? h.actions(rows) : [];
      const n = actions.length ? rows.length : 0;
      if (n) {
        const html = actions.map((a) => actionHtml(a, n)).join("");
        const box = bar.querySelector(".e-permits-selection-bar__actions");
        if (box && box.dataset.html !== html) { box.innerHTML = html; box.dataset.html = html; }
      }
      const [one, many] = h.unit || ["dosar selectat", "dosare selectate"];
      window.GEAPSelectionBar.set(bar, { count: n, text: count(n, one, many) });
    });
  }
  let queued = false;
  const queue = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; sync(); }); };
  function observe() {
    const reg = regEl();
    if (!reg || reg.dataset.bulkObserved) return Boolean(reg);
    reg.dataset.bulkObserved = "1";
    new MutationObserver(queue).observe(reg, { attributes: true, attributeFilter: ["data-registry-kind", "hidden"] });
    const tbody = reg.querySelector("[data-workplace-rows]");
    if (tbody) new MutationObserver(queue).observe(tbody, { childList: true });
    return true;
  }
  const boot = () => { if (!observe()) setTimeout(boot, 300); else queue(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  document.addEventListener("change", (event) => { if (event.target.closest?.("[data-workplace-select-row], [data-workplace-select-all]")) queue(); });
  function clearSelection() {
    A().workplaceState?.selected.clear();
    A().renderWorkplace?.();
    queue();
    document.querySelector("[data-workplace-select-all]")?.focus();
  }
  const activeHost = () => { const reg = regEl(); return reg && !reg.hidden ? hosts().find((h) => h.active(reg)) : null; };
  document.addEventListener("click", (event) => {
    const bar = event.target.closest?.("[data-bulk-bar]");
    if (!bar) return;
    if (event.target.closest("[data-selection-clear]")) { clearSelection(); return; }
    const b = event.target.closest("[data-bulk-action]");
    if (!b || b.getAttribute("aria-disabled") === "true") return;
    const h = hosts().find((x) => x.id === bar.dataset.bulkBar);
    const rows = h?.rows ? h.rows() : selectedRows();
    const a = h?.actions(rows).find((x) => x.key === b.dataset.bulkAction);
    a?.run?.(rows);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !activeHost() || !selectedIds().length) return;
    if (document.querySelector(".modal-overlay.is-active, .drawer-overlay:not([hidden]), [data-stack-menu]:not([hidden])")) return;
    clearSelection();
  });
  /* after a run: the selection is cleared and the list redrawn by the host; the bar follows */
  function done() {
    A().workplaceState?.selected.clear();
    queue();
  }

  /* ---------------------------------------------------------------- direct calls #bulk/<slug> */
  window.GEAPShellRoutes = window.GEAPShellRoutes || [];
  window.GEAPShellRoutes.push((hash) => {
    const m = hash.match(/^#bulk\/([a-z-]+)$/);
    if (!m) return false;
    const route = hosts().flatMap((h) => h.routes || []).find((r) => r.slug === m[1]);
    Promise.resolve(G().load?.()).then(() => {
      if (route && route.allowed()) { window.location.hash = route.list; return; }
      document.querySelectorAll("[data-nav-item].is-active").forEach((link) => { link.classList.remove("is-active"); link.removeAttribute("aria-current"); });
      G().showPage?.(route?.page || "Acces interzis", window.GEAPEmptyState?.render({ title: "Acces interzis", text: route?.denied || "Rolul tău nu are permisiunea pentru această acțiune. Permisiunea se acordă de Administratorul central, per rol.", icon: "lock" }) || "Acces interzis");
    });
    return true;
  });

  window.GEAPBulkAction = { open, proceed, listHtml, count, doneText, demo, MSG, sync: queue, done, selectedRows };
})();
