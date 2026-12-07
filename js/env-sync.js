/* =====================================================================================
   Setări › Sincronizarea mediilor (env-sync-v1, 2026-11-18) — Feature 97187 „Sincronizarea obiectelor între medii”,
   US-346 (97188) list · US-347 (97189) one object · US-348 (97190) batch · US-351 (97191) blocking / skipping ·
   US-352 (97192) object history · US-353 (97193) batch activity + audit. Data: data/env-sync.json.

   NO new engine — the list is the BO registry (`window.GEAPShellRegistries.sincronizare`, menu
   `shellView: "sincronizare-registry"`, nav id `sincronizarea-mediilor`, Administrator central only):
     · status tabs „Toate divergențele” · „DEV ≠ STAGING” · „STAGING ≠ PROD” with counts (AC-09…11), Filtrare = facet
       „Tip obiect” (only the types in the list, AC-12), search name + type (AC-13), the row checkbox column (US-348 AC-02/03);
     · secondary „Sincronizează selecția (N)” + primary „Sincronizează tot ce este afișat (N)” (aria-disabled + reason at 0);
     · columns Obiect (+ the last sync under the name, AC-16) · Tip · DEV · STAGING (tinted, „aici lucrezi”) · PROD
       (NEW part: the version cell ▲ / ▼ / „—” + „lipsește” / „schiță”) · DEV ⇄ STAGING · STAGING ⇄ PROD (NEW part: the
       direction button with the step type — or the block reason — under it, „sincronizat” when equal);
     · the row opens the object history (US-352) = the ONE drawer `--lg`;
     · „Revizuirea sincronizării” = the library dialog (`GEAPRegistre.openModal`, kind `sync`): scope, the three
       direction radios (fixed when opened from a row button), the steps table with „Motiv propriu (opțional)”, the
       skipped objects box, the required batch reason, the user's identity; confirm → steps run, blocked ones skipped,
       one PROMOTE audit event per step (correlation id = batch id), success toast with the batch id;
     · „Activitate” = the last status tab, after a divider, history icon, no count (env-sync-activity-tab-v1, 2026-11-19):
       collapsible group rows per batch (newest open), each a table Ce · Sensul · Versiunea · De ce, in the table's place;
       the header toolbar keeps its slot (v2): its search filters the batches (text kept per view), „Vezi în Audit &
       Logging” replaces „Sincronizează tot”; a name opens the history; the audit button opens the batch's audit record.
   Demo switch ?sincronizare= gol (no divergence) · fara-permisiune · pachet[,dev|,prod|,ciorna] (PROPOSAL for the PO,
   env-pkg-v10 2026-12-02, AGE concept DEC-075: each screen sees only its own environment; objects move forward by an
   exported JSON file, imported as a draft, assigned and published there — see „Package transfer” below).
   Route #sincronizarea-mediilor.
   ===================================================================================== */
(function () {
  "use strict";

  const A = () => window.GEAPShellApi || {};
  const G = () => window.GEAPRegistre || {};
  const E = () => window.GEAPEmptyState;
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const icon = (name, size = 20) => `<svg class="icon${size === 16 ? " small" : ""}" width="${size}" height="${size}" aria-hidden="true"><use href="assets/icons/sprite.svg#icon-${name}"></use></svg>`;
  const tag = (label, tone = "neutral") => window.GEAPTag?.html(label, tone) || A().renderTag?.(label, tone) || esc(label);
  const fold = (s) => String(s || "").normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("ro");
  const pad = (n) => String(n).padStart(2, "0");
  const nowIso = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const MONTHS = ["ianuarie", "februarie", "martie", "aprilie", "mai", "iunie", "iulie", "august", "septembrie", "octombrie", "noiembrie", "decembrie"];
  const longDate = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ""); return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : ""; };
  const timeOf = (iso) => String(iso || "").slice(11, 16);
  /* Romanian counts: 1 modificare · 2–19 modificări · 20+ de modificări */
  const plural = (n, one, many) => `${n} ${n === 1 ? one : n % 100 >= 20 || (n % 100 === 0 && n) ? `de ${many}` : many}`;

  const KIND = "sincronizare";
  const NAV = "sincronizarea-mediilor";
  const TITLE = "Sincronizarea mediilor";
  const ACT = "activity";
  const SEARCH_LIST = "Caută după denumire sau tip";
  const SEARCH_ACT = "Caută după lot, obiect, motiv sau autor";
  /* the AC texts in the „tu” tone (components.md › Ton: tu) — the stories say „Nu aveți …”, „Lucrați …”, „aici lucrați”,
     „publicați-o” (deviations listed for the PO) */
  const DENIED = "Nu ai permisiunea de a accesa această pagină.";
  const DRAFT_BLOCK = "Versiune în schiță: publică-o mai întâi";
  const REASON_REQUIRED = "Motivul lotului este obligatoriu.";
  const EMPTY_ALL = "Nicio divergență. DEV, STAGING și PROD conțin aceeași versiune a fiecărui obiect.";
  const NO_MATCH = "Nicio potrivire găsită.";
  const NO_STEPS = "Nu există nimic de sincronizat pe sensul ales.";
  const ENV_LABEL = { dev: "DEV", staging: "STAGING", prod: "PROD" };
  const PAIRS = { ds: { a: "dev", b: "staging", label: "DEV ⇄ STAGING" }, sp: { a: "staging", b: "prod", label: "STAGING ⇄ PROD" } };
  const MODES = [
    ["both", "Ambele sensuri", "Aduce cele trei medii la versiunea cea mai mare, prin STAGING."],
    ["ds", "Doar DEV ⇄ STAGING", "Doar pașii dintre DEV și STAGING."],
    ["sp", "Doar STAGING ⇄ PROD", "Doar pașii dintre STAGING și PROD."]
  ];
  const STEP_TYPE = { staging: "preluare în STAGING", dev: "propagare în DEV", prod: "promovare în PROD" };
  const arrow = (from, to) => `${ENV_LABEL[from]} → ${ENV_LABEL[to]}`;

  /* ---------------------------------------------------------------- demo switches + who */
  const params = new URLSearchParams(window.location.search);
  const demo = new Set(String(params.get("sincronizare") || "").split(",").map((s) => s.trim()).filter(Boolean));
  /* env-pkg-v1 (PROPOSAL, user 2026-12-02: the dev team rules out a direct link between environments) — every move = an
     export package (.json) downloaded in the source + uploaded in the target; the direct sync actions become export / import */
  const PKG = demo.has("pachet");
  const HERE = PKG ? (demo.has("prod") ? "prod" : demo.has("dev") ? "dev" : "staging") : "staging";
  /* the step note under a direction button: the step type today, the package step in the proposal */
  const noteOf = (st) => (!PKG ? st.type : st.to === HERE ? `import din ${ENV_LABEL[st.from]}` : `export pentru ${ENV_LABEL[st.to]}`);
  function who() {
    const a = A().currentAssignment?.() || {};
    const central = a.roleId === "central-admin";
    return {
      has: central && !demo.has("fara-permisiune"),
      name: A().currentUserName?.() || "Anastasia Cojocaru",
      role: a.roleLabel || "Administrator central",
      domain: central ? "Global" : a.instanceLabel || a.authorityShort || "—"
    };
  }

  /* ---------------------------------------------------------------- data */
  const S = { data: null, loading: null, open: null, selectedFor: null };
  function load() {
    if (S.data) return Promise.resolve(S.data);
    if (!S.loading) {
      S.loading = fetch("data/env-sync.json?v=env-sync-v1").then((r) => r.json()).then((json) => {
        /* AC-15 demo: every object already at the same version everywhere */
        if (demo.has("gol")) json.objects.forEach((o) => { const top = Math.max(...["dev", "staging", "prod"].map((e) => o[e]?.v || 0)); ["dev", "staging", "prod"].forEach((e) => { o[e] = { v: top }; }); delete o.gate; });
        S.data = json;
        S.open = new Set(json.batches[0] ? [json.batches[0].id] : []);
        return json;
      }).catch(() => { S.data = { env: "STAGING", objects: [], batches: [] }; S.open = new Set(); return S.data; });
    }
    return S.loading;
  }
  const objects = () => S.data?.objects || [];
  const batches = () => S.data?.batches || [];
  const objOf = (id) => objects().find((o) => o.id === id) || null;
  const vnum = (e) => (e ? e.v : null);
  const diverges = (o, pair) => vnum(o[PAIRS[pair].a]) !== vnum(o[PAIRS[pair].b]);
  const inList = (o) => diverges(o, "ds") || diverges(o, "sp");

  /* one pair of an object: the higher version goes over the lower (US-347 AC-03…06); blocked by a draft in the source
     (US-351 AC-02/03) or by the module's failed gate on that pair (AC-05/06); null = equal („sincronizat”, AC-07) */
  function pairStep(o, pair, state = o) {
    const { a, b } = PAIRS[pair];
    const va = vnum(state[a]);
    const vb = vnum(state[b]);
    if (va === vb) return null;
    const from = (va ?? -1) > (vb ?? -1) ? a : b;
    const to = from === a ? b : a;
    const blocked = state[from]?.draft ? DRAFT_BLOCK : o.gate?.pair === pair ? o.gate.message : "";
    return { object: o.id, pair, from, to, before: vnum(state[to]), after: vnum(state[from]), type: STEP_TYPE[to], blocked };
  }
  /* the batch plan (US-348 AC-08…12): „Ambele sensuri” goes through STAGING — PROD first when PROD holds the highest
     version (AC-09), else DEV ⇄ STAGING first; a blocked pair is skipped and the next pair is judged on what is there */
  function plan(list, mode) {
    const steps = [];
    const skipped = [];
    list.forEach((o) => {
      const state = { dev: o.dev && { ...o.dev }, staging: o.staging && { ...o.staging }, prod: o.prod && { ...o.prod } };
      const top = Math.max(...["dev", "staging", "prod"].map((e) => vnum(state[e]) ?? -1));
      const prodFirst = vnum(state.prod) === top && vnum(state.staging) !== top && vnum(state.dev) !== top;
      const order = (prodFirst ? ["sp", "ds"] : ["ds", "sp"]).filter((p) => mode === "both" || mode === p);
      order.forEach((pair) => {
        const st = pairStep(o, pair, state);
        if (!st) return;
        if (st.blocked) { skipped.push(st); return; }
        steps.push(st);
        state[st.to] = { v: st.after };
      });
    });
    return { steps, skipped };
  }

  /* ---------------------------------------------------------------- history (US-352) — from the batches */
  function stepsOf(id) {
    const out = [];
    batches().forEach((b) => b.steps.forEach((s) => { if (s.object === id) out.push({ ...s, batch: b }); }));
    return out.sort((x, y) => y.batch.at.localeCompare(x.batch.at));
  }
  /* an export changes nothing in the target until it is imported there — not a sync (env-pkg-v1) */
  const lastSync = (id) => stepsOf(id).find((s) => !s.skipped && s.batch.kind !== "export") || null;
  const reasonOf = (s) => s.ownReason || s.batch.reason;

  /* ---------------------------------------------------------------- cells */
  /* NEW part — the version cell (components.md › „Sincronizarea mediilor”): ▲ the highest, ▼ a lower one (AC-05),
     „—” + „lipsește” (AC-06), Small tag „schiță” (AC-07) */
  function versionHtml(o, env) {
    const e = o[env];
    if (!e) return '<span class="e-permits-sync-ver is-missing"><span class="e-permits-sync-ver__num">—</span><span class="e-permits-sync-ver__meta">lipsește</span></span>';
    const top = Math.max(...["dev", "staging", "prod"].map((k) => vnum(o[k]) ?? -1));
    const high = e.v === top;
    const mark = inList(o) ? `<span class="e-permits-sync-ver__mark" aria-hidden="true">${high ? "▲" : "▼"}</span><span class="u-visually-hidden">, ${high ? "versiunea cea mai mare" : "versiune mai mică"}</span>` : "";
    return `<span class="e-permits-sync-ver${inList(o) ? (high ? " is-high" : " is-low") : ""}"><span class="e-permits-sync-ver__num">v${e.v}${mark}</span>${e.draft ? tag("schiță", "warning") : ""}</span>`;
  }
  /* NEW part — the direction cell: the button names source → target, the step type under it (US-347 AC-02);
     blocked = aria-disabled + the reason under it (US-351 AC-03/04/06); equal = „sincronizat”, no button (AC-07) */
  function directionHtml(o, pair) {
    const st = pairStep(o, pair);
    if (!st) return `<span class="e-permits-sync-dir__done">${icon("checkmark-small", 16)}<span>sincronizat</span></span>`;
    const label = arrow(st.from, st.to);
    const blocked = Boolean(st.blocked);
    const id = `sync-why-${esc(o.id)}-${pair}`;
    return `
      <span class="e-permits-sync-dir${blocked ? " is-blocked" : ""}">
        <button class="btn btn-neutral btn-sm e-permits-sync-dir__btn" type="button" data-sync-step="${esc(o.id)}" data-sync-pair="${pair}"${blocked ? ` aria-disabled="true" aria-describedby="${id}"` : ""} aria-label="${esc(`${label}, ${st.type}: ${o.name}`)}">${esc(label)}</button>
        <span class="e-permits-sync-dir__note" id="${id}">${esc(blocked ? st.blocked : noteOf(st))}</span>
      </span>`;
  }
  /* env-sync-panel-v3 (user 2026-11-19: „an actionable panel, not simple details”; GitHub merge box / Vercel promote =
     look & feel; v2 grey Alert cards → user: no grey, ONE bordered container with dividers): the BO STACKED LIST, one
     row per pair — lead = the status glyph 20 (the dashboard alert lead `.e-permits-dsh-alert__icon--{tone}`), title =
     the state in words (source first, „DEV are v7, STAGING are v6”), meta = what changes („STAGING trece de la v6 la
     v7.”), action right = the table's direction label („DEV → STAGING”); waiting = clock glyph (time-filled): ONE labelled `btn-primary` = the first unblocked step
     toward the highest version, another pending step `btn-secondary`; blocked (draft / failed gate) = warning glyph,
     the button aria-disabled + described by the reason under it; the action = the table's direction cell (button +
     step-type note 4 under it); equal = positive glyph „… sunt la zi” + the success Small tag „sincronizat” in the action slot.
     Rows are not clickable (no hover); a button click closes the drawer → the single-object review. */
  const verOr = (v) => (v == null ? "—" : `v${v}`);
  const LEAD = { info: "time-filled", warning: "warning-filled", success: "circle-checkmark-filled" };
  function pairItem(o, pair, primary) {
    const { a, b } = PAIRS[pair];
    const st = pairStep(o, pair);
    const id = `sync-pc-${esc(o.id)}-${pair}`;
    const item = (tone, title, meta, actionsHtml = "") => ({
      plainTitle: title, title: esc(title), meta: [meta], actionsHtml,
      leadHtml: `<span class="e-permits-dsh-alert__icon e-permits-dsh-alert__icon--${tone}" aria-hidden="true">${icon(LEAD[tone])}</span>`
    });
    if (!st) return item("success", `${ENV_LABEL[a]} și ${ENV_LABEL[b]} sunt la zi`, esc(`Ambele au ${verOr(vnum(o[a]))}. Nimic de sincronizat.`), tag("sincronizat", "success"));
    const has = (env) => (o[env] ? `${ENV_LABEL[env]} are ${verOr(vnum(o[env]))}` : `${ENV_LABEL[env]} nu are obiectul`);
    const blocked = Boolean(st.blocked);
    const label = arrow(st.from, st.to);
    /* the table's direction cell 1:1 (`.e-permits-sync-dir` › button + `__note` = step type, or the block reason) */
    const btn = `<span class="e-permits-sync-dir${blocked ? " is-blocked" : ""}">
        <button class="btn ${primary ? "btn-primary" : "btn-secondary"} btn-sm e-permits-sync-dir__btn" type="button" data-sync-step="${esc(o.id)}" data-sync-pair="${pair}"${blocked ? ` aria-disabled="true" aria-describedby="${id}-why"` : ""} aria-label="${esc(`${label}, ${st.type}`)}">${esc(label)}</button>
        <span class="e-permits-sync-dir__note" id="${id}-why">${esc(blocked ? st.blocked : noteOf(st))}</span>
      </span>`;
    const meta = esc(st.before == null ? `${ENV_LABEL[st.to]} primește obiectul în v${st.after}.` : `${ENV_LABEL[st.to]} trece de la v${st.before} la v${st.after}.`);
    return item(blocked ? "warning" : "info", `${has(st.from)}, ${has(st.to)}`, meta, btn);
  }
  function panelActions(o) {
    const first = plan([o], "both").steps[0]?.pair;
    return A().renderStackedList?.("Sincronizare", [{ label: "", items: ["ds", "sp"].map((pair) => pairItem(o, pair, pair === first)) }], { className: "e-permits-sync-panel" }) || "";
  }
  function lastSyncLine(o) {
    const s = lastSync(o.id);
    const text = s
      ? `${arrow(s.from, s.to)} · v${s.before ?? "—"} → v${s.after} · ${s.batch.user} · ${longDate(s.batch.at)}, ${timeOf(s.batch.at)}`.replace("v— →", "— →")
      : "Nicio sincronizare înregistrată";
    return `<span class="e-permits-sync-name__meta" data-cell-tooltip="${esc(text)}">${esc(text)}</span>`;
  }

  /* ---------------------------------------------------------------- the registry (US-346) */
  const rowOf = (o) => ({ id: o.id, name: o.name, type: o.type, o });
  function registryDb() {
    const me = who();
    if (PKG) return pkgRegistryDb(me);
    return {
      kind: KIND,
      fixedWidths: true,
      fieldCount: 7,
      pageSizes: [25, 50, 100],
      columns: {
        obiect: { label: "Obiect", width: 288, sortable: true, fill: true },
        tip: { label: "Tip", width: 144, sortable: true },
        dev: { label: "DEV", width: 96 },
        staging: { label: "STAGING", width: 168 },
        prod: { label: "PROD", width: 96 },
        ds: { label: "DEV ⇄ STAGING", width: 184 },
        sp: { label: "STAGING ⇄ PROD", width: 184 }
      },
      views: {
        [KIND]: {
          title: TITLE,
          searchPlaceholder: SEARCH_LIST,
          columns: ["obiect", "tip", "dev", "staging", "prod", "ds", "sp"],
          tabs: [
            { id: "all", label: "Toate divergențele", filter: "pair:all" },
            { id: "ds", label: "DEV ≠ STAGING", filter: "pair:ds" },
            { id: "sp", label: "STAGING ≠ PROD", filter: "pair:sp" },
            /* env-sync-activity-tab-v1 (user 2026-11-19: the panel under the list was not seen): the batch history = a
               VIEW tab in the same bar, set apart by the divider + the history icon, no count (a log is not a to-do) */
            { divider: true },
            { id: ACT, label: "Activitate", filter: "view:activity", icon: "history", count: false }
          ],
          defaultTab: "all",
          toolbarLabel: "Filtrare obiecte",
          emptyMessage: EMPTY_ALL
        }
      },
      runtimeRows: me.has ? objects().filter(inList).map(rowOf) : []
    };
  }
  window.GEAPShellRegistries = window.GEAPShellRegistries || {};
  window.GEAPShellRegistries[KIND] = {
    build: registryDb,
    get facets() { return [{ key: "tip", label: "Tip obiect", get: (row) => row.type }]; },
    searchText: (row) => [row.name, row.type, row.id].join(" "),
    sortValue: (row, key) => (key === "tip" ? row.type : row.name),
    filterToken: (row, token) => (token === "view:activity" ? false : PKG ? pkgFilter(row, token) : token === "pair:ds" ? diverges(row.o, "ds") : token === "pair:sp" ? diverges(row.o, "sp") : true),
    renderCell: (row, key) => {
      const o = row.o;
      if (PKG) {
        switch (key) {
          case "obiect": return `<span class="e-permits-sync-name"><span class="e-permits-sync-name__title" data-cell-tooltip="${esc(o.name)}">${esc(o.name)}</span><span class="e-permits-sync-name__meta">${esc(o.id)}</span></span>`;
          case "tip": return `<span data-cell-tooltip="${esc(o.type)}">${esc(o.type)}</span>`;
          case "versiune": return pkgVersionHtml(o);
          case "stare": return pkgStateHtml(o);
          case "actiuni": return pkgActionsHtml(o);
          default: return "";
        }
      }
      switch (key) {
        case "obiect": return `<span class="e-permits-sync-name"><span class="e-permits-sync-name__title">${esc(o.name)}</span>${lastSyncLine(o)}</span>`;
        case "tip": return `<span data-cell-tooltip="${esc(o.type)}">${esc(o.type)}</span>`;
        case "dev": case "staging": case "prod": return versionHtml(o, key);
        case "ds": case "sp": return directionHtml(o, key);
        default: return "";
      }
    },
    openRow: (id) => { if (!PKG) openHistory(id); },
    rowLabel: (row) => (PKG ? "" : `${row.type} ${row.name} — deschide istoricul sincronizărilor`),
    /* env-pkg-v10: only a published, validated version can be exported — the rest = the locked library checkbox + reason */
    rowSelectable: (row) => (PKG ? !blockReason(row.o) : true),
    rowSelectReason: (row) => (PKG ? `Nu se poate exporta: ${blockReason(row.o)}` : ""),
    emptyHtml: ({ query, filtered }) => {
      if (onActivity()) return ""; /* the table is hidden on the activity tab */
      /* env-sync-boxed-v1: the BOXED empty state (normal size, never bare), as every list (components.md › Empty state) */
      if (!who().has) return E()?.render({ title: DENIED, icon: "lock" });
      if (query || filtered) return E()?.noResults?.(NO_MATCH, { text: "Caută după denumirea sau tipul obiectului ori schimbă filtrele." });
      if (PKG) { const t = A().workplaceState?.tabKey; return E()?.render({ title: t === "drafts" ? `Nicio schiță importată în ${ENV_LABEL[HERE]}.` : t === "blocked" ? "Niciun obiect blocat la export." : `Nu există obiecte în ${ENV_LABEL[HERE]}.`, icon: "checkmark-large" }); }
      /* AC-15 — on a pair tab with nothing there, the same calm message for that pair */
      const tab = A().workplaceState?.tabKey;
      return E()?.render({ title: tab === "ds" ? "Nicio divergență între DEV și STAGING." : tab === "sp" ? "Nicio divergență între STAGING și PROD." : EMPTY_ALL, icon: "checkmark-large" });
    },
    exportState: () => ({ hidden: true })
  };

  const onActivity = () => A().workplaceState?.tabKey === ACT;
  const listEl = () => document.querySelector(`[data-workplace][data-registry-kind="${KIND}"]`);
  const listOpen = () => { const reg = listEl(); return Boolean(reg && !reg.hidden && !reg.closest("[hidden]")); };
  function refreshList() {
    const st = A().workplaceState;
    if (!listOpen() || !st) return;
    st.rows = registryDb().runtimeRows;
    /* US-348 AC-20: objects that converged leave the list AND the selection */
    const ids = new Set(st.rows.map((r) => r.id));
    [...st.selected].forEach((id) => { if (!ids.has(id)) st.selected.delete(id); });
    A().renderWorkplace?.();
    syncChrome();
  }

  /* ---------------------------------------------------------------- page chrome: intro, header tag, bulk buttons, activity */
  const visibleRows = () => (A().getVisibleRows?.() || []);
  const selectedRows = () => { const sel = A().workplaceState?.selected || new Set(); return visibleRows().filter((r) => sel.has(r.id)); };
  function ensureChrome() {
    const reg = document.querySelector("[data-workplace]");
    if (!reg) return;
    if (!reg.querySelector("[data-sync-intro]")) {
      reg.insertAdjacentHTML("afterbegin", `<div class="e-permits-cal-intro e-permits-sync-intro" data-sync-intro>
        <div class="e-permits-cal-intro__notes" data-sync-intro-notes>${introNotice()}</div>
      </div>`);
    }
    const anchor = reg.querySelector("[data-workplace-add-product]");
    if (anchor && !reg.querySelector("[data-sync-tool]")) {
      anchor.insertAdjacentHTML("beforebegin", `
        <button class="btn btn-secondary btn-sm e-permits-workplace__primary-action e-permits-sync-tool" type="button" data-sync-tool data-sync-scope="all" hidden>${icon("refresh", 16)}<span>Sincronizează tot</span></button>
        <button class="btn btn-neutral btn-sm e-permits-workplace__primary-action e-permits-sync-audit" type="button" data-sync-audit hidden>Vezi în Audit &amp; Logging</button>
        ${PKG ? pkgMenuHtml() : ""}`);
    }
    /* selection-bar-v1 (PO 2026-11-19): ≥ 1 selected row → the selection bar takes the toolbar's place */
    const toolbar = reg.querySelector("[data-workplace-toolbar]");
    if (toolbar && !reg.querySelector("[data-sync-selection]") && window.GEAPSelectionBar) {
      toolbar.insertAdjacentHTML("afterend", window.GEAPSelectionBar.html({
        label: "Obiecte selectate",
        actionsHtml: PKG
          ? `<button class="btn btn-primary btn-sm" type="button" data-sync-pkg-export="selected" data-sync-bar-action>${icon("export", 16)}<span>Exportă</span></button>`
          : `<button class="btn btn-primary btn-sm" type="button" data-sync-scope="selected" data-sync-bar-action>${icon("refresh", 16)}<span>Sincronizează</span></button>`
      }).replace("data-selection-bar>", "data-selection-bar data-sync-selection>"));
    }
    /* env-sync-activity-tab-v2 (user 2026-11-19: „the header jumps, the search goes down”): on „Activitate” the SAME header
       toolbar stays in its slot (search = the batches, „Vezi în Audit & Logging” in the action's place); the batches take
       the table's place: tabs → 24 → cards */
    if (!reg.querySelector("[data-sync-activity]")) reg.insertAdjacentHTML("beforeend", '<section class="e-permits-sync-activity" data-sync-activity aria-label="Activitatea de sincronizare" hidden><div class="e-permits-sync-activity__body" data-sync-act-list></div></section>');
  }
  function syncChrome() {
    ensureChrome();
    const reg = listEl();
    if (!reg) return;
    const me = who();
    const act = me.has && onActivity();
    /* env-sync-activity-tab-v1: the page state lives on the container as `data-sync-tab` (the tab buttons carry
       `data-workplace-tab` — never one attribute for a state holder and its controls) */
    reg.dataset.syncTab = act ? ACT : "list";
    const audit = reg.querySelector("[data-sync-audit]");
    if (audit) audit.hidden = !act || !batches().length || PKG;
    const search = reg.querySelector("[data-workplace-search]");
    if (search) search.placeholder = act ? (PKG ? "Caută după acțiune, obiect, motiv, autor sau fișier" : SEARCH_ACT) : SEARCH_LIST;
    reg.querySelector("[data-sync-intro]").hidden = !me.has;
    /* AC-08: the STAGING header carries „aici lucrezi” */
    const th = reg.querySelector('th[data-column="staging"] .e-permits-workplace__th-content');
    if (th && !th.querySelector(".e-permits-sync-here")) th.insertAdjacentHTML("beforeend", '<span class="e-permits-sync-here"><span class="status-tag status-tag--brand is-strong status-tag--small">aici lucrezi</span></span>'); /* env-sync-here-v2 (PO): the strong blue library tag */
    /* selection-bar-v1 (PO 2026-11-19; US-348 AC-04 / AC-05 reworded): nothing selected = „Sincronizează tot (N)” in the
       toolbar (N = rows after tab / filter / search, inactive with the reason at 0); ≥ 1 selected = the selection bar
       „N obiecte selectate” · „Anulează selecția” · primary „Sincronizează (N)” */
    const tool = reg.querySelector("[data-sync-tool]");
    const nSel = me.has ? selectedRows().length : 0;
    if (tool) {
      tool.hidden = !me.has || act || PKG;
      const nAll = visibleRows().length;
      tool.querySelector("span").textContent = `Sincronizează tot (${nAll})`;
      if (nAll) { tool.removeAttribute("aria-disabled"); delete tool.dataset.tooltipReason; } else { tool.setAttribute("aria-disabled", "true"); tool.dataset.tooltipReason = "Lista afișată este goală."; }
    }
    const pkg = reg.querySelector("[data-sync-pkg]");
    if (pkg) pkg.hidden = !me.has || act;
    const bar = reg.querySelector("[data-sync-selection]");
    if (bar) {
      bar.querySelector("[data-sync-bar-action] span").textContent = `${PKG ? "Exportă" : "Sincronizează"} (${nSel})`;
      window.GEAPSelectionBar?.set(bar, { count: nSel, text: nSel === 1 ? "1 obiect selectat" : plural(nSel, "obiect selectat", "obiecte selectate") });
    }
    renderActivity();
  }
  let chromeQueued = false;
  const queueChrome = () => { if (chromeQueued) return; chromeQueued = true; requestAnimationFrame(() => { chromeQueued = false; if (listOpen()) syncChrome(); }); };
  const observeRegistry = () => {
    const reg = document.querySelector("[data-workplace]");
    if (!reg || reg.dataset.syncObserved) return;
    reg.dataset.syncObserved = "1";
    new MutationObserver(() => { if (reg.dataset.registryKind !== KIND) window.GEAPSelectionBar?.set(reg.querySelector("[data-sync-selection]"), { count: 0 }); if (reg.dataset.registryKind === KIND) load().then(() => { if (!A().workplaceState?.rows?.length && registryDb().runtimeRows.length && who().has) refreshList(); else queueChrome(); }); }).observe(reg, { attributes: true, attributeFilter: ["data-registry-kind"] });
    const tbody = reg.querySelector("[data-workplace-rows]");
    if (tbody) new MutationObserver(() => { if (reg.dataset.registryKind === KIND) queueChrome(); }).observe(tbody, { childList: true });
  };
  document.addEventListener("change", (event) => {
    if (event.target.closest?.("[data-workplace-select-row], [data-workplace-select-all]") && listOpen()) queueChrome();
  });

  /* ---------------------------------------------------------------- activity (US-353) */
  function batchHead(b) {
    const done = b.steps.filter((s) => !s.skipped).length;
    const skipped = b.steps.length - done;
    const own = b.steps.filter((s) => s.ownReason).length;
    return `
      <span class="e-permits-sync-batch">
        <span class="e-permits-sync-batch__line">
          <span class="e-permits-stack__group-name">Lotul ${esc(b.id)}</span>
          <span class="badge badge--lg badge--outlined-neutral e-permits-stack__group-count" aria-label="${esc(plural(done, "modificare", "modificări"))}">${done}</span>
          ${skipped ? tag(`${skipped} ${skipped === 1 ? "omis" : "omise"}`, "warning") : ""}
          ${b.kind ? tag(b.kind === "export" ? "Export" : "Import", "neutral") : ""}
        </span>
        ${b.file ? `<span class="e-permits-sync-batch__meta">${esc(`Fișier de export: ${b.file} · ${b.kind === "export" ? `pentru ${ENV_LABEL[b.target]}` : `din ${ENV_LABEL[b.source]}`}`)}</span>` : ""}
        <span class="e-permits-sync-batch__meta">${esc(`${longDate(b.at)}, ${timeOf(b.at)} · ${b.user}, ${b.role} · ${b.domain} · ${plural(done, "modificare", "modificări")}${skipped ? `, ${plural(skipped, "omitere", "omiteri")}` : ""}`)}</span>
        <span class="e-permits-sync-batch__meta">${esc(`Motiv: ${b.reason}${own ? ` · ${plural(own, "motiv propriu", "motive proprii")}` : ""}`)}</span>
      </span>`;
  }
  function batchTable(b) {
    const rows = b.steps.map((s) => {
      const o = objOf(s.object);
      /* env-sync-rowopen-v1 (user 2026-11-19): the WHOLE row opens the object panel = the registry row that is the action
         (`tr[data-workplace-row-open]`: pointer, band, Enter / Space, focus ring in the cells); the name is plain text */
      const name = o ? `<span>${esc(o.name)}</span><span class="e-permits-workplace__date-meta">${esc(o.type)}</span>` : esc(s.object);
      const open = o ? ` tabindex="0" data-workplace-row-open data-sync-history="${esc(o.id)}" aria-label="${esc(`${o.type} · ${o.name}, deschide istoricul`)}"` : "";
      const why = s.skipped ? `${s.skipped} (${PAIRS[s.pair].label})` : reasonOf({ ...s, batch: b });
      return `<tr${open}>
        <td><span class="e-permits-workplace__date-stack">${name}</span></td>
        <td>${s.skipped ? `<span class="e-permits-workplace__date-stack"><span>${tag("Omis", "warning")}</span><span class="e-permits-workplace__date-meta">${esc(PAIRS[s.pair].label)}</span></span>` : `<span class="e-permits-workplace__date-stack"><span>${esc(arrow(s.from, s.to))}</span><span class="e-permits-workplace__date-meta">${esc(b.kind === "export" ? "export în fișier" : b.kind === "import" ? "import din fișier" : STEP_TYPE[s.to])}</span></span>`}</td>
        <td>${s.skipped ? '<span class="e-permits-workplace__dash">—</span>' : esc(`${s.before == null ? "—" : `v${s.before}`} → v${s.after}`)}</td>
        <td><span class="e-permits-sync-why">${esc(why)}</span></td>
      </tr>`;
    }).join("");
    /* env-sync-rap-table-v1 (PO 2026-11-19): every steps table = the RAP flat table (the BO port: .e-permits-rpt-table-wrap +
       .e-permits-rpt-table, rap-table-flat-v1) — no outer border / radius, tertiary header band, row dividers */
    return `<div class="e-permits-workplace__table-wrap e-permits-rpt-table-wrap e-permits-sync-batch__table">
      <table class="e-permits-workplace__table e-permits-reg-table__table e-permits-rpt-table e-permits-sync-table">
        <caption class="u-visually-hidden">Pașii lotului ${esc(b.id)}</caption>
        <thead><tr><th scope="col">Ce</th><th scope="col">Sensul</th><th scope="col">Versiunea</th><th scope="col">De ce</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
  }
  /* env-sync-activity-tab-v1: the toolbar search filters the batches (id, reason, author, the objects' names / types,
     own reasons, omission reasons); a matching batch opens, so the hit is in view */
  function batchMatches(b, query) {
    const terms = fold(query).trim().split(/\s+/).filter(Boolean);
    if (!terms.length) return true;
    const hay = fold([b.id, b.reason, b.user, b.role, b.domain, longDate(b.at),
      ...b.steps.flatMap((s) => { const o = objOf(s.object); return [o?.name, o?.type, s.object, s.ownReason, s.skipped]; })].join(" "));
    return terms.every((t) => hay.includes(t));
  }
  function renderActivity() {
    const host = listEl()?.querySelector("[data-sync-activity]");
    if (!host) return;
    const out = host.querySelector("[data-sync-act-list]");
    if (!who().has || !onActivity()) { host.hidden = true; out.innerHTML = ""; return; }
    host.hidden = false;
    const query = A().workplaceState?.query || ""; /* on this tab the shared search holds the activity text */
    if (PKG) { out.innerHTML = trailHtml(query); return; }
    const all = batches();
    const list = all.filter((b) => batchMatches(b, query));
    const isOpen = (b) => S.open.has(b.id) || (query.trim() && !S.closed?.has(b.id));
    let body;
    if (!all.length) body = E()?.render({ title: "Nicio sincronizare înregistrată", text: "Loturile apar aici după prima sincronizare.", icon: "history" }) || "";
    else if (!list.length) body = E()?.noResults?.(NO_MATCH, { text: "Caută după lot, obiect, motiv sau autor." }) || esc(NO_MATCH);
    else body = `<div class="e-permits-stack e-permits-sync-activity__list">${list.map((b) => {
        const open = isOpen(b);
        return `<div class="e-permits-stack__group${open ? " is-open" : " is-collapsed"}">
          <h3 class="e-permits-stack__group-label e-permits-stack__group-label--toggle">
            <button class="e-permits-stack__group-toggle e-permits-sync-batch__toggle" type="button" data-sync-batch="${esc(b.id)}" aria-expanded="${open}">
              ${batchHead(b)}
              ${icon("chevron-bottom", 16).replace('class="icon small"', 'class="icon small e-permits-stack__group-chevron"')}
            </button>
          </h3>
          ${open ? batchTable(b) : ""}
        </div>`;
      }).join("")}</div>`;
    out.innerHTML = body;
  }

  /* ---------------------------------------------------------------- the review dialog (US-347 / US-348 / US-351) */
  let D = null;
  const counter = (n) => (n === 1 ? "Sincronizează 1 modificare" : `Sincronizează ${plural(n, "modificare", "modificări")}`);
  function openReview(scope, ids, pair = "") {
    const list = ids.map(objOf).filter(Boolean);
    if (!list.length) return;
    D = { scope, ids: list.map((o) => o.id), mode: pair || "both", fixed: Boolean(pair), reason: "", own: {}, error: "" };
    renderReview({ focus: true });
  }
  function renderReview({ focus = false } = {}) {
    if (D.kind === "export") { renderExport({ focus }); return; }
    if (D.kind === "import") { renderImportReview({ focus }); return; }
    if (D.kind === "assign") { renderAssign({ focus }); return; }
    if (D.kind === "publish") { renderPublish({ focus }); return; }
    const me = who();
    const list = D.ids.map(objOf).filter(Boolean);
    const { steps, skipped } = plan(list, D.mode);
    const scopeText = D.scope === "all" ? `Toate cele ${plural(list.length, "obiect afișat", "obiecte afișate")} (se aplică filtrele)`.replace("cele 1 obiect afișat", "cel 1 obiect afișat")
      : D.scope === "single" ? `1 obiect: ${list[0].type} · ${list[0].name}` : plural(list.length, "obiect selectat", "obiecte selectate");
    const firstOf = new Set();
    const stepRows = steps.map((s, i) => {
      const o = objOf(s.object);
      const first = !firstOf.has(s.object);
      firstOf.add(s.object);
      const own = first
        ? `<div class="e-permits-fo-input e-permits-sync-own"><input id="sync-own-${esc(o.id)}" type="text" maxlength="500" value="${esc(D.own[o.id] || "")}" placeholder="Motivul lotului se aplică" aria-label="${esc(`Motiv propriu (opțional) pentru ${o.name}`)}" data-sync-own="${esc(o.id)}"></div>`
        : '<span class="e-permits-workplace__date-meta">același obiect</span>';
      return `<tr>
        <td>${i + 1}</td>
        <td><span class="e-permits-workplace__date-stack"><span data-cell-tooltip="${esc(o.name)}">${esc(o.name)}</span><span class="e-permits-workplace__date-meta">${esc(o.type)}</span></span></td>
        <td><span class="e-permits-workplace__date-stack"><span>${esc(arrow(s.from, s.to))}</span><span class="e-permits-workplace__date-meta">${esc(s.type)}</span></span></td>
        <td>${esc(`${s.before == null ? "—" : `v${s.before}`} → v${s.after}`)}</td>
        <td>${own}</td>
      </tr>`;
    }).join("");
    const stepsHtml = steps.length
      ? `<div class="e-permits-workplace__table-wrap e-permits-rpt-table-wrap e-permits-sync-plan">
          <table class="e-permits-workplace__table e-permits-reg-table__table e-permits-rpt-table e-permits-sync-table e-permits-sync-table--steps">
            <caption class="u-visually-hidden">Pașii sincronizării</caption>
            <thead><tr><th scope="col">Nr.</th><th scope="col">Obiect</th><th scope="col">Sens</th><th scope="col">Versiuni</th><th scope="col">Motiv propriu (opțional)</th></tr></thead>
            <tbody>${stepRows}</tbody>
          </table>
        </div>`
      : E()?.render({ title: NO_STEPS, icon: "checkmark-large", compact: true }) || esc(NO_STEPS);
    const skippedHtml = skipped.length
      ? A().renderNotice?.("warning", `<strong>${esc(skipped.length === 1 ? "1 obiect omis" : `${plural(skipped.length, "obiect omis", "obiecte omise")}`)}.</strong> Nu intră în pași; omiterea se înregistrează în activitate.${skipped.map((s) => `<span class="e-permits-sync-skipped__item"><strong>${esc(objOf(s.object).name)}</strong> · ${esc(PAIRS[s.pair].label)} · ${esc(s.blocked)}</span>`).join("")}`, { className: "e-permits-sync-skipped-note" }) || ""
      : "";
    /* sync-mode-cards-v1 (user 2026-11-30: „in one row, as radio cards”): the three directions = the library radio option
       cards of the widget-type gallery (`.e-permits-fo-delivery-option--radio.e-permits-wid-type`, no glyph tile), 3 in a row */
    const radios = MODES.map(([value, label, hint]) => {
      const on = D.mode === value;
      return `
      <label class="e-permits-fo-delivery-option e-permits-fo-delivery-option--radio e-permits-wid-type e-permits-sync-mode${on ? " is-selected" : ""}${D.fixed ? " is-disabled" : ""}">
        <input class="e-permits-fo-delivery-option__input" type="radio" name="sync-mode" value="${value}"${on ? " checked" : ""}${D.fixed ? " disabled" : ""} aria-describedby="sync-mode-${value}-desc" data-sync-mode>
        <span class="e-permits-fo-delivery-option__content">
          <span class="e-permits-fo-delivery-option__copy">
            <span class="e-permits-fo-delivery-option__title-row"><span class="e-permits-fo-delivery-option__title">${esc(label)}</span></span>
            <span class="e-permits-fo-delivery-option__description" id="sync-mode-${value}-desc">${esc(hint)}</span>
          </span>
        </span>
        <span class="radio radio--small e-permits-fo-delivery-option__radio" aria-hidden="true"><span class="radio-custom"></span></span>
      </label>`;
    }).join("");
    const n = (D.reason || "").length;
    const body = `
      <div class="e-permits-case-form e-permits-sync-review">
        <p class="e-permits-case-form__lead"><strong>${esc(scopeText)}.</strong> Versiunea mai mare se mută peste cea mai mică; mediul sursă rămâne neschimbat. Sincronizarea nu se anulează după confirmare.</p>
        <div class="e-permits-sync-review__modes">
          <span class="e-permits-sync-review__label" id="sync-mode-label">Sensuri</span>
          <div class="e-permits-sync-modes" role="radiogroup" aria-labelledby="sync-mode-label">${radios}</div>
          ${D.fixed ? `<p class="e-permits-fo-field__hint">Sensul este fixat de butonul de pe rând: ${esc(PAIRS[D.mode].label)}.</p>` : ""}
        </div>
        <div class="e-permits-sync-review__plan">
          <h3 class="e-permits-sync-review__label">Pași (${steps.length})</h3>
          ${stepsHtml}
        </div>
        ${skippedHtml}
        <div class="e-permits-fo-field">
          <label for="sync-reason">Motivul lotului${A().requiredMark?.() || ""}</label>
          <div class="e-permits-fo-textarea${D.error ? " is-error" : ""}"><textarea id="sync-reason" rows="3" maxlength="500" aria-required="true" aria-describedby="${D.error ? "sync-reason-error " : ""}sync-reason-hint"${D.error ? ' aria-invalid="true"' : ""} spellcheck="true" data-sync-reason>${esc(D.reason)}</textarea></div>
          ${D.error ? window.GEAPConfigPublish?.errorHtml?.("sync-reason", D.error) || "" : ""}
          <p class="e-permits-fo-field__hint e-permits-ntpl-count" id="sync-reason-hint"><span>Se aplică tuturor pașilor; un motiv propriu îl înlocuiește doar pentru obiectul lui.</span><span class="e-permits-ntpl-count__value" data-sync-count>${n}/500</span></p>
        </div>
        <p class="e-permits-case-form__lead e-permits-sync-review__who">Pașii se înregistrează în Jurnalul de audit în numele tău: <strong>${esc(me.name)}</strong>, ${esc(me.role)}, domeniul ${esc(me.domain)}.</p>
      </div>`;
    const ok = steps.length
      ? `<button class="btn btn-primary btn-rounded" type="button" data-sync-confirm><span>${esc(counter(steps.length))}</span></button>`
      : `<button class="btn btn-primary btn-rounded" type="button" aria-disabled="true" data-tooltip-reason="${esc(NO_STEPS)}" data-sync-confirm><span>${esc(counter(0))}</span></button>`;
    /* sync-review-height-v1: a direction pick re-renders the body — keep the reader's scroll position */
    const scroller = document.querySelector("#case-action-modal.is-active .modal-content");
    const keepTop = scroller ? scroller.scrollTop : 0;
    G().openModal?.({ title: "Revizuirea sincronizării", body, footer: `<div class="modal-buttons"><button class="btn btn-neutral btn-rounded" type="button" data-case-close>Anulează</button>${ok}</div>`, kind: "sync" });
    if (scroller) scroller.scrollTop = keepTop;
    if (focus) requestAnimationFrame(() => document.querySelector(D.fixed ? "#sync-reason" : "#case-action-modal [data-sync-mode]:checked")?.focus());
  }
  function confirmReview() {
    if (!D) return;
    if (D.kind === "export") { confirmExport(); return; }
    if (D.kind === "import") { confirmImport(); return; }
    if (D.kind === "assign") { confirmAssign(); return; }
    if (D.kind === "publish") { confirmPublish(); return; }
    const list = D.ids.map(objOf).filter(Boolean);
    const { steps, skipped } = plan(list, D.mode);
    if (!steps.length) return;
    const reason = String(D.reason || "").trim();
    if (!reason) {
      D.error = REASON_REQUIRED;
      renderReview();
      requestAnimationFrame(() => document.querySelector("#sync-reason")?.focus());
      return;
    }
    const me = who();
    const at = nowIso();
    const nextNo = Math.max(0, ...batches().map((b) => Number(b.id.slice(2)) || 0)) + 1;
    const id = `B-${String(nextNo).padStart(4, "0")}`;
    const batch = { id, at, user: me.name, role: me.role, domain: me.domain, reason, steps: [] };
    /* US-347 AC-14 / 15: the target gets the source's version, published; the source does not change */
    steps.forEach((s) => {
      const o = objOf(s.object);
      o[s.to] = { v: s.after };
      const own = String(D.own[o.id] || "").trim();
      batch.steps.push({ object: o.id, pair: s.pair, from: s.from, to: s.to, before: s.before, after: s.after, ...(own ? { ownReason: own } : {}) });
    });
    skipped.forEach((s) => batch.steps.push({ object: s.object, pair: s.pair, from: s.from, to: s.to, skipped: s.blocked }));
    S.data.batches.unshift(batch);
    /* US-353 AC-13…17: one PROMOTE audit event per step, correlation id = the batch id; a skip is recorded too (US-351 AC-15) */
    batch.steps.forEach((s, i) => {
      const o = objOf(s.object);
      const related = batch.steps.filter((x) => x !== s).map((x, k) => ({ offset: k + 1, type: `PROMOTE · ${objOf(x.object)?.name || x.object}`, user: me.name, status: x.skipped ? "Eșuat" : "Reușit", module: "AdminPortal" }));
      s.audit = window.GEAPEventTimeline?.log?.({
        at: `${at}:${pad(i)}`, user: me.name, role: me.role, type: "PROMOTE", status: s.skipped ? "Eșuat" : "Reușit",
        detail: s.skipped ? `Omis · ${o.type} ${o.name} · ${PAIRS[s.pair].label} · ${s.skipped}` : `${o.type} ${o.name} · ${arrow(s.from, s.to)} (${STEP_TYPE[s.to]}) · ${s.before == null ? "—" : `v${s.before}`} → v${s.after} · Motiv: ${s.ownReason || reason} · ${me.role}, ${me.domain}`
      }, { module: "AdminPortal", objectType: o.type, objectId: o.id, objectVersion: s.skipped ? "" : `v${s.after}`, correlation: id, related });
    });
    S.open = new Set([id]);
    const done = steps.length;
    D = null;
    G().closeModal?.();
    refreshList();
    const message = `${done === 1 ? "S-a sincronizat 1 modificare" : `S-au sincronizat ${plural(done, "modificare", "modificări")}`}. Lotul ${id}${skipped.length ? `; ${skipped.length === 1 ? "1 obiect omis" : plural(skipped.length, "obiect omis", "obiecte omise")}` : ""}.`;
    /* env-sync-activity-tab-v1: „Vezi lotul” → the Activitate tab, search cleared, this batch open at the top */
    const toBatch = () => goToBatch(id);
    if (window.GEAPToast?.show) window.GEAPToast.show({ type: "success", title: "Sincronizare efectuată", message, action: { label: "Vezi lotul", onClick: toBatch } });
    else A().showShellToast?.(message, "success", "Sincronizare efectuată");
  }

  function goToBatch(id) {
    S.open = new Set([id]);
    S.closed = new Set();
    S.actQuery = "";
    if (onActivity()) { const st = A().workplaceState; if (st) st.query = ""; A().renderWorkplace?.(); }
    else listEl()?.querySelector(`[data-workplace-tab="${ACT}"]`)?.click();
    syncChrome();
    const btn = listEl()?.querySelector(`[data-sync-batch="${id}"]`);
    const surface = document.querySelector(".e-permits-shell__canvas-surface");
    if (surface) surface.scrollTop = 0; /* the new batch is the first one, under the tabs */
    btn?.focus({ preventScroll: true });
  }

  /* ================================================================ Package transfer — PROPOSAL for the PO (env-pkg-v10, 2026-12-02)
     Aligned with the AGE technical concept „MMIP v2 Environment Promotion Pipeline” (DEC-075, GEAP.Wiki): NO link between
     environments — each screen sees ONLY its own environment (?sincronizare=pachet[,dev|,prod]; default STAGING).
       · list = the objects of THIS environment: Obiect · Tip · Versiune aici · Stare (Publicat / Schiță importată /
         Schiță / Blocat + reason) · actions on an imported draft („Setează atribuirile…”, „Publică aici…”);
       · forward only DEV → STAGING → PROD: no import in DEV, no export from PROD (menu items aria-disabled + reason);
       · export = published + validated versions only (a draft / failed module gate = locked checkbox + reason, US-351
         style); ONE file with the selected objects; „Semnează” + „Criptează” (checked); Motiv → audit EXPORT here;
       · import (STAGING / PROD) = ONE dialog: Încarcă → Se verifică → Verifică importul: four SEPARATE checks (format ·
         vine din mediul anterior · semnătură validă / lipsă = warning / invalidă = blocks · decriptat / necriptat), per object
         Nou aici / Versiune mai nouă / Aceeași sau mai veche (reimport / revenire); „Importă ca schiță”, Motiv → PROMOTE;
       · the imported version waits as a SCHIȚĂ: „Setează atribuirile în <ENV>” (source reference → this environment's
         role / user, nothing stored for other environments) → UPDATE; „Publică aici” (only when all are set) → PUBLISH;
       · Activitate = this environment's audit trail only (Când · Acțiune · Ce · De ce · Cine · Fișier). */
  const SCHEMA = 4;
  const PREV = { staging: "dev", prod: "staging" };
  const NEXT = { dev: "staging", staging: "prod" };
  const HOST = { dev: "egov.md", staging: "egov.md", prod: "gov.md" };
  const ROLE_OF_ENV = { dev: "mediul de lucru și testare", staging: "testarea de acceptanță", prod: "mediul live" };
  const FILE_TYPE = "Poți încărca doar un fișier .json exportat din GEAP.";
  const NO_IMPORT = "DEV este primul mediu: aici creezi obiectele, nu le imporți.";
  const NO_EXPORT = "PROD este ultimul mediu: din el nu se exportă.";
  /* the references an object carries (roles / users of the environment it comes from) — the target assigns its own */
  const REFS = {
    "PRC-0009": [["rol", "specialist"], ["rol", "sef"], ["utilizator", "semnatar"]],
    "PRC-0004": [["rol", "specialist"]],
    "PRC-0015": [["rol", "sef"]],
    "NTF-0014": [["rol", "operator"]],
    "NTF-0008": [["rol", "operator"]],
    "JOB-0002": [["utilizator", "semnatar"]]
  };
  const REF_LABEL = {
    dev: { specialist: "Specialist avizare (test)", sef: "Șef de secție (test)", operator: "Operator ghișeu (test)", semnatar: "Ion Rusu (cont de test)" },
    staging: { specialist: "Specialist avizare", sef: "Șef de secție avizare", operator: "Operator ghișeu", semnatar: "Victor Munteanu" },
    prod: { specialist: "Specialist avizare — Chișinău", sef: "Șef de secție avizare", operator: "Operator ghișeu", semnatar: "Mihai Lungu" }
  };
  const OPTIONS = {
    staging: { rol: ["Specialist avizare", "Șef de secție avizare", "Operator ghișeu", "Specialist cadastru"], utilizator: ["Victor Munteanu", "Ana Ciobanu", "Elena Rotaru"] },
    prod: { rol: ["Specialist avizare — Chișinău", "Specialist avizare — Bălți", "Șef de secție avizare", "Operator ghișeu"], utilizator: ["Mihai Lungu", "Natalia Ceban"] }
  };
  const KIND_LABEL = { rol: "Rol", utilizator: "Utilizator" };
  const refsOf = (id, env) => (REFS[id] || []).map(([kind, key]) => ({ kind, key, label: REF_LABEL[env]?.[key] || key }));
  const refCount = (n) => (n === 1 ? "1 atribuire" : plural(n, "atribuire", "atribuiri"));

  /* each environment's own audit trail + imported drafts (seed; the prototype keeps them in memory) */
  const ADMIN = { who: "Ion Rusu", role: "Administrator central" };
  const T = {
    trail: {
      dev: [
        { at: "2026-12-02T10:40", action: "EXPORT", pkg: "PKG-0150", what: "Formular · Cerere de autorizație sanitară de funcționare v7 și încă 3 obiecte", meta: "pentru STAGING · semnat, criptat", why: "Formularul nou și procesul de avizare, pentru testarea de acceptanță", ...ADMIN },
        { at: "2026-11-28T13:40", action: "EXPORT", pkg: "PKG-0147", what: "Formular · Cerere de reperfectare a autorizației v4 și Șablon · Notă de plată v6", meta: "pentru STAGING · semnat, criptat", why: "Lansarea de noiembrie pentru autorizațiile sanitare", ...ADMIN }
      ],
      staging: [
        { at: "2026-12-01T16:20", action: "EXPORT", pkg: "PKG-0144", what: "Tarif · Taxa pentru eliberarea autorizației v3", meta: "pentru PROD · semnat, criptat", why: "Revenire la tariful aprobat (v3)", ...ADMIN },
        { at: "2026-11-30T17:20", action: "EXPORT", pkg: "PKG-0149", what: "Formular · Cerere de reperfectare a autorizației v4 și Șablon · Notă de plată v6", meta: "pentru PROD · semnat, criptat", why: "Lansarea de noiembrie, acceptată la testare", ...ADMIN },
        { at: "2026-11-28T15:12", action: "PUBLISH", pkg: "PKG-0147", what: "Șablon · Notă de plată v6", meta: "înlocuiește v5", why: "Rechizitele bancare corectate", ...ADMIN },
        { at: "2026-11-28T15:10", action: "UPDATE", pkg: "PKG-0147", what: "Atribuiri: Șablon · Notă de plată, schiță v6", meta: "1 din 1 setate", why: "Atribuirile din STAGING", ...ADMIN },
        { at: "2026-11-28T14:05", action: "PROMOTE", pkg: "PKG-0147", what: "Formular · Cerere de reperfectare a autorizației v4 și Șablon · Notă de plată v6", meta: "din DEV · semnătură validă · decriptat · 2 schițe", why: "Lansarea de noiembrie pentru autorizațiile sanitare", ...ADMIN }
      ],
      prod: [
        { at: "2026-12-01T16:40", action: "PROMOTE", pkg: "PKG-0144", rollback: true, what: "Tarif · Taxa pentru eliberarea autorizației v3", meta: "din STAGING · semnătură validă · decriptat · revenire de la v4", why: "Tariful v4 a fost calculat greșit; revenim la v3", ...ADMIN },
        { at: "2026-12-01T09:20", action: "PUBLISH", pkg: "PKG-0149", what: "Formular · Cerere de reperfectare a autorizației v4", meta: "înlocuiește v3", why: "Lansarea de noiembrie", ...ADMIN },
        { at: "2026-12-01T09:15", action: "UPDATE", pkg: "PKG-0149", what: "Atribuiri: Șablon · Notă de plată, schiță v6", meta: "1 din 1 setate", why: "Atribuirile din PROD", ...ADMIN },
        { at: "2026-11-30T18:02", action: "PROMOTE", pkg: "PKG-0149", what: "Formular · Cerere de reperfectare a autorizației v4 și Șablon · Notă de plată v6", meta: "din STAGING · semnătură validă · decriptat · 2 schițe", why: "Lansarea de noiembrie, acceptată la testare", ...ADMIN }
      ]
    },
    /* PROD: the rollback file PKG-0144 waits as a draft (Tarif v3 over v4) */
    drafts: { dev: {}, staging: {}, prod: { "TRF-0021": { v: 3, from: "staging", pkg: "PKG-0144", sig: "valid", refs: [] } } }
  };
  const draftOf = (id) => T.drafts[HERE]?.[id] || null;
  const unset = (d) => d.refs.filter((r) => !r.value).length;
  const trail = () => T.trail[HERE] || [];
  const logTrail = (event) => {
    const me = who();
    const e = { at: nowIso(), who: me.name, role: me.role, ...event };
    trail().unshift(e);
    window.GEAPEventTimeline?.log?.({ at: e.at, user: e.who, role: e.role, type: e.action, status: "Reușit", detail: `${ENV_LABEL[HERE]} · ${e.what} · ${e.meta} · Motiv: ${e.why}${e.pkg ? ` · ${e.pkg}` : ""}` }, { module: "AdminPortal", objectType: "Promovare între medii", objectId: e.pkg || "", correlation: e.pkg || "" });
    return e;
  };
  const nextPkgId = () => `PKG-${String(Math.max(150, ...Object.values(T.trail).flat().map((e) => Number(String(e.pkg || "").slice(4)) || 0)) + 1).padStart(4, "0")}`;

  /* what blocks an export of this object from here (US-351 style): a draft, a failed module gate, a waiting imported draft */
  function blockReason(o) {
    if (!NEXT[HERE]) return "";
    const here = o[HERE];
    if (!here) return "Nu există o versiune publicată aici";
    if (here.draft) return "Versiune în schiță: publică-o înainte de export";
    if (draftOf(o.id)) return "Are o schiță importată: publică-o înainte de export";
    if (o.gate?.pair === (HERE === "dev" ? "ds" : "sp")) return o.gate.message;
    return "";
  }
  const pkgRows = () => objects().filter((o) => o[HERE] || draftOf(o.id)).map(rowOf);

  /* ---------------------------------------------------------------- list cells */
  const stackCell = (top, meta) => `<span class="e-permits-workplace__date-stack"><span>${top}</span>${meta ? `<span class="e-permits-workplace__date-meta" data-cell-tooltip="${esc(meta)}">${esc(meta)}</span>` : ""}</span>`;
  function pkgVersionHtml(o) {
    const here = o[HERE];
    const d = draftOf(o.id);
    return stackCell(here ? esc(`v${here.v}`) : '<span class="e-permits-workplace__dash">—</span>', d ? `schiță v${d.v}` : "");
  }
  function pkgStateHtml(o) {
    const d = draftOf(o.id);
    if (d) {
      const left = unset(d);
      const asg = !d.refs.length ? "fără atribuiri" : left ? `${left} de setat` : "atribuiri setate";
      return stackCell(tag("Schiță importată", "brand"), `v${d.v} din ${ENV_LABEL[d.from]} · ${d.pkg} · ${asg}`);
    }
    const why = blockReason(o);
    if (why) return stackCell(tag(o[HERE]?.draft ? "Schiță" : "Blocat", o[HERE]?.draft ? "neutral" : "warning"), why);
    return tag("Publicat", "success");
  }
  function pkgActionsHtml(o) {
    const d = draftOf(o.id);
    if (!d) return "";
    const left = unset(d);
    const why = left ? `Setează mai întâi ${left === 1 ? "atribuirea rămasă" : `cele ${left} atribuiri rămase`}.` : "";
    const name = `${o.type} ${o.name}`;
    return `<span class="e-permits-workplace__row-actions e-permits-sync-row-actions">
      ${d.refs.length ? `<button class="btn btn-neutral btn-sm" type="button" data-sync-assign="${esc(o.id)}" aria-label="${esc(`Setează atribuirile: ${name}`)}">Setează atribuirile…</button>` : ""}
      <button class="btn btn-neutral btn-sm" type="button" data-sync-publish="${esc(o.id)}" aria-label="${esc(`Publică aici: ${name}`)}"${why ? ` aria-disabled="true" data-tooltip-reason="${esc(why)}" aria-description="${esc(why)}"` : ""}>Publică aici…</button>
    </span>`;
  }
  function pkgRegistryDb(me) {
    const canExport = Boolean(NEXT[HERE]);
    return {
      kind: KIND,
      fixedWidths: true,
      fieldCount: 5,
      pageSizes: [25, 50, 100],
      columns: {
        obiect: { label: "Obiect", width: 256, sortable: true, fill: true },
        tip: { label: "Tip", width: 144, sortable: true },
        versiune: { label: "Versiune aici", width: 112 },
        stare: { label: "Stare", width: 320 },
        actiuni: { label: "", width: 288, pin: "end" }
      },
      views: {
        [KIND]: {
          title: TITLE,
          searchPlaceholder: SEARCH_LIST,
          columns: ["obiect", "tip", "versiune", "stare", "actiuni"],
          ...(canExport ? {} : { selectable: false }),
          tabs: [
            { id: "all", label: "Toate obiectele", filter: "pkg:all" },
            ...(PREV[HERE] ? [{ id: "drafts", label: "Schițe importate", filter: "pkg:drafts" }] : []),
            ...(canExport ? [{ id: "blocked", label: "Blocate la export", filter: "pkg:blocked" }] : []),
            { divider: true },
            { id: ACT, label: "Activitate", filter: "view:activity", icon: "history", count: false }
          ],
          defaultTab: "all",
          toolbarLabel: "Filtrare obiecte",
          emptyMessage: `Nu există obiecte în ${ENV_LABEL[HERE]}.`
        }
      },
      runtimeRows: me.has ? pkgRows() : []
    };
  }
  const pkgFilter = (row, token) => (token === "pkg:drafts" ? Boolean(draftOf(row.o.id)) : token === "pkg:blocked" ? Boolean(blockReason(row.o)) && !draftOf(row.o.id) : true);

  /* the environment band: the library notice with the strong Small tag of the environment (DEV / STAGING = egov.md, PROD = gov.md) */
  function introNotice() {
    const N = A().renderNotice;
    if (!N) return "";
    if (!PKG) return N("info", "<strong>Lucrezi în mediul STAGING.</strong> DEV și PROD se compară cu el.", { icon: "circle-info-filled" });
    const chip = `<span class="status-tag status-tag--${HERE === "prod" ? "accent" : "brand"} is-strong status-tag--small e-permits-sync-env">${esc(`${ENV_LABEL[HERE]} · ${HOST[HERE]}`)}</span>`;
    const tail = HERE === "dev" ? "Aici creezi și validezi obiectele, apoi le exporți pentru STAGING. În DEV nu se importă."
      : HERE === "staging" ? "Obiectele vin din DEV printr-un fișier de export și pleacă spre PROD tot printr-un fișier."
        : "Obiectele vin doar din STAGING, printr-un fișier de export, și se publică aici după ce setezi atribuirile. Din PROD nu se exportă.";
    return N(HERE === "prod" ? "warning" : "info", `${chip} <strong>Lucrezi în ${ENV_LABEL[HERE]}, ${esc(ROLE_OF_ENV[HERE])}.</strong> Ecranul vede doar acest mediu, fără legătură cu celelalte. ${esc(tail)}`, HERE === "prod" ? {} : { icon: "circle-info-filled" });
  }
  /* the Servicii „Sincronizare ⌄” markup 1:1 (e-permits-acte-permisive.html [data-workplace-sync-service]); an item that does
     not apply to this environment = aria-disabled + the library tooltip (reason) */
  const menuItem = (attr, iconName, label, reason) => `<li role="none"><button class="e-permits-fo-intent-menu__item" type="button" role="menuitem" ${attr}${reason ? ` aria-disabled="true" data-tooltip-reason="${esc(reason)}" aria-description="${esc(reason)}"` : ""}>${icon(iconName)}<span>${esc(label)}</span></button></li>`;
  const pkgMenuHtml = () => `
        <div class="e-permits-stack__menu-wrap e-permits-workplace__primary-action e-permits-sync-pkg" data-sync-pkg hidden>
          <button class="btn btn-secondary btn-sm" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="sync-pkg-menu" data-stack-menu-trigger>
            <span>Export / import</span>
            ${icon("chevron-bottom", 16)}
          </button>
          <ul class="e-permits-fo-intent-menu e-permits-stack__menu" id="sync-pkg-menu" role="menu" aria-label="Export și import" hidden data-stack-menu data-stack-menu-fixed>
            ${menuItem('data-sync-pkg-export="all"', "export", "Exportă fișier", NEXT[HERE] ? "" : NO_EXPORT)}
            ${menuItem("data-sync-pkg-import", "upload", "Importă fișier", PREV[HERE] ? "" : NO_IMPORT)}
          </ul>
        </div>`;

  /* integrity: the prototype has no crypto — a deterministic digest stands for the SHA-256 checksum / the signature;
     the encryption is only declared (the key handling is an open question in the concept) */
  function digest(value) {
    const text = JSON.stringify(value);
    let out = "";
    for (let seed = 0; seed < 8; seed += 1) {
      let h = 0x811c9dc5 ^ seed;
      for (let i = 0; i < text.length; i += 1) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
      out += h.toString(16).padStart(8, "0");
    }
    return out;
  }
  function packageOf({ packageId, source, at, user, items, signed = true, encrypted = true, schema = SCHEMA }) {
    const body = { format: "geap-package", schema, packageId, sourceEnvironment: ENV_LABEL[source], exportedAt: at, exportedBy: user, objects: items };
    const checksum = { alg: "SHA-256", value: digest(body) };
    return {
      ...body, checksum,
      ...(signed ? { signature: { alg: "RSA-SHA256", by: `GEAP ${ENV_LABEL[source]}`, value: digest({ packageId, sum: checksum.value }).slice(0, 64) } } : {}),
      ...(encrypted ? { encryption: { alg: "AES-256-GCM", for: ENV_LABEL[NEXT[source]] } } : {})
    };
  }
  /* ASCII only, explicit: source → target, date, package id (user 2026-12-02 + concept packageId) */
  const fileName = (source, at, pkgId) => `geap-export_${ENV_LABEL[source]}-catre-${ENV_LABEL[NEXT[source]]}_${String(at).slice(0, 10)}_${pkgId}.json`;
  const sizeLabel = (bytes) => `${Math.max(1, Math.round(bytes / 1024))} KB`;
  /* the file = the shared document card of the upload picker (grey „uploaded” icon, name 1 line + tooltip, meta parts) */
  const fileCardHtml = (name, metaParts, { error = false, actionHtml = "" } = {}) => `
        <div class="e-permits-fo-file-item ${error ? "is-error" : "is-uploaded"} e-permits-sync-file">
          <img class="e-permits-fo-lib-item__icon" src="assets/icons/document-uploaded.svg" width="24" height="24" alt="">
          <div class="e-permits-fo-lib-item__content">
            <div class="e-permits-fo-lib-item__title-row e-permits-fo-doc-title-row"><span class="e-permits-fo-lib-item__title" data-cell-tooltip>${esc(name)}</span></div>
            <div class="e-permits-fo-lib-item__meta e-permits-fo-doc-meta"><span class="e-permits-fo-doc-meta__line">${metaParts.map((part) => `<span class="e-permits-fo-doc-meta__part">${esc(part)}</span>`).join("")}</span></div>
          </div>
          ${actionHtml}
        </div>`;
  const objCell = (o) => `<span class="e-permits-workplace__date-stack"><span data-cell-tooltip="${esc(o.name)}">${esc(o.name)}</span><span class="e-permits-workplace__date-meta">${esc(o.type)}</span></span>`;
  const planTable = (caption, head, rows, mod) => `<div class="e-permits-workplace__table-wrap e-permits-rpt-table-wrap e-permits-sync-plan">
      <table class="e-permits-workplace__table e-permits-reg-table__table e-permits-rpt-table e-permits-sync-table e-permits-sync-table--${mod}">
        <caption class="u-visually-hidden">${esc(caption)}</caption>
        <thead><tr>${head.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
  function reasonFieldHtml(label, hint) {
    const n = (D.reason || "").length;
    return `<div class="e-permits-fo-field">
          <label for="sync-reason">${esc(label)}${A().requiredMark?.() || ""}</label>
          <div class="e-permits-fo-textarea${D.error ? " is-error" : ""}"><textarea id="sync-reason" rows="3" maxlength="500" aria-required="true" aria-describedby="${D.error ? "sync-reason-error " : ""}sync-reason-hint"${D.error ? ' aria-invalid="true"' : ""} spellcheck="true" data-sync-reason>${esc(D.reason)}</textarea></div>
          ${D.error ? window.GEAPConfigPublish?.errorHtml?.("sync-reason", D.error) || "" : ""}
          <p class="e-permits-fo-field__hint e-permits-ntpl-count" id="sync-reason-hint"><span>${esc(hint)}</span><span class="e-permits-ntpl-count__value" data-sync-count>${n}/500</span></p>
        </div>`;
  }
  const whoHtml = (action) => { const me = who(); return `<p class="e-permits-case-form__lead e-permits-sync-review__who">Se înregistrează ca ${esc(action)} în jurnalul de audit al ${ENV_LABEL[HERE]}, în numele tău: <strong>${esc(me.name)}</strong>, ${esc(me.role)}.</p>`; };
  const openDialog = (title, body, okLabel, enabled, offReason, focusSel, kind = "sync") => {
    const ok = `<button class="btn btn-primary btn-rounded" type="button"${enabled ? "" : ` aria-disabled="true" data-tooltip-reason="${esc(offReason)}"`} data-sync-confirm><span>${esc(okLabel)}</span></button>`;
    const scroller = document.querySelector("#case-action-modal.is-active .modal-content");
    const keepTop = scroller ? scroller.scrollTop : 0;
    G().openModal?.({ title, subtitle: "", body, footer: `<div class="modal-buttons"><button class="btn btn-neutral btn-rounded" type="button" data-case-close>Anulează</button>${ok}</div>`, kind });
    if (scroller) scroller.scrollTop = keepTop;
    if (focusSel) requestAnimationFrame(() => document.querySelector(focusSel)?.focus({ preventScroll: true }));
  };
  const needReason = (message = "Motivul este obligatoriu.") => {
    if (String(D.reason || "").trim()) return false;
    D.error = message;
    renderReview();
    requestAnimationFrame(() => document.querySelector("#sync-reason")?.focus());
    return true;
  };
  const toast = (title, message, action) => {
    if (window.GEAPToast?.show) window.GEAPToast.show({ type: "success", title, message, ...(action ? { action } : {}) });
    else A().showShellToast?.(message, "success", title);
  };
  const goToTab = (id) => {
    const btn = listEl()?.querySelector(`[data-workplace-tab="${id}"]`);
    if (btn && btn.getAttribute("aria-selected") !== "true") btn.click();
    syncChrome();
    const surface = document.querySelector(".e-permits-shell__canvas-surface");
    if (surface) surface.scrollTop = 0;
  };

  /* ---------------------------------------------------------------- export (source = this environment, forward only) */
  function openExport(ids) {
    const list = ids.map(objOf).filter(Boolean);
    if (!list.length || !NEXT[HERE]) return;
    D = { kind: "export", ids: list.map((o) => o.id), sign: true, encrypt: true, reason: "", error: "" };
    renderReview({ focus: true });
  }
  const exportLabel = (n) => (n === 1 ? "Exportă 1 obiect" : `Exportă ${plural(n, "obiect", "obiecte")}`);
  function renderExport({ focus = false } = {}) {
    const list = D.ids.map(objOf).filter(Boolean);
    const items = list.filter((o) => !blockReason(o));
    const excluded = list.filter((o) => blockReason(o));
    const TG = ENV_LABEL[NEXT[HERE]];
    const rows = items.map((o, i) => {
      const n = refsOf(o.id, HERE).length;
      return `<tr><td>${i + 1}</td><td>${objCell(o)}</td><td>v${o[HERE].v}</td><td>${n ? esc(refCount(n)) : '<span class="e-permits-workplace__dash">—</span>'}</td></tr>`;
    }).join("");
    const none = "Niciun obiect ales nu se poate exporta.";
    const protect = [
      A().renderCheckOption?.({ label: "Semnează fișierul (îl protejează de modificări)", checked: D.sign, attrs: 'data-sync-protect="sign"' }) || "",
      A().renderCheckOption?.({ label: "Criptează fișierul", checked: D.encrypt, attrs: 'data-sync-protect="encrypt"' }) || ""
    ].join("");
    const meta = ["Se descarcă la confirmare", D.sign ? "Semnat" : "Nesemnat", D.encrypt ? `Criptat pentru ${TG}` : "Necriptat"];
    const body = `
      <div class="e-permits-case-form e-permits-sync-review">
        <p class="e-permits-case-form__lead"><strong>${esc(list.length === 1 ? `1 obiect: ${list[0].type} · ${list[0].name}` : plural(list.length, "obiect ales", "obiecte alese"))}.</strong> Un singur fișier conține versiunea publicată din ${ENV_LABEL[HERE]} a fiecărui obiect. ${esc(TG)} nu se schimbă până nu imporți fișierul acolo.</p>
        <div class="e-permits-sync-review__plan">
          <h3 class="e-permits-sync-review__label">Obiecte în fișier (${items.length})</h3>
          ${items.length ? planTable("Obiectele din fișier", ["Nr.", "Obiect", "Versiune", `Atribuiri de setat în ${TG}`], rows, "export") : E()?.render({ title: none, icon: "lock", compact: true }) || esc(none)}
        </div>
        ${excluded.length ? A().renderNotice?.("warning", `<strong>${esc(excluded.length === 1 ? "1 obiect nu intră în fișier" : `${plural(excluded.length, "obiect nu intră", "obiecte nu intră")} în fișier`)}.</strong> Se exportă doar versiunile publicate și validate.${excluded.map((o) => `<span class="e-permits-sync-skipped__item"><strong>${esc(o.name)}</strong> · ${esc(blockReason(o))}</span>`).join("")}`, { className: "e-permits-sync-skipped-note" }) || "" : ""}
        ${items.length ? `<div class="e-permits-sync-review__plan">
          <h3 class="e-permits-sync-review__label">Fișier de export</h3>
          <div class="e-permits-sync-protect">${protect}</div>
          ${fileCardHtml(fileName(HERE, nowIso(), nextPkgId()), meta)}
        </div>` : ""}
        ${reasonFieldHtml("Motiv", "Ajunge în fișier și în jurnalul de audit.")}
        ${whoHtml("EXPORT")}
      </div>`;
    openDialog(`Exportă fișier pentru ${TG}`, body, exportLabel(items.length), items.length, none, focus ? "#sync-reason" : "");
  }
  function download(name, payload) {
    try {
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch { /* headless */ }
  }
  const namesOf = (list) => (list.length === 1 ? list[0] : list.length === 2 ? `${list[0]} și ${list[1]}` : `${list[0]} și încă ${plural(list.length - 1, "obiect", "obiecte")}`);
  function confirmExport() {
    const items = D.ids.map(objOf).filter((o) => o && !blockReason(o));
    if (!items.length || needReason()) return;
    const me = who();
    const at = nowIso();
    const pkgId = nextPkgId();
    const file = fileName(HERE, at, pkgId);
    download(file, packageOf({ packageId: pkgId, source: HERE, at, user: me.name, signed: D.sign, encrypted: D.encrypt, items: items.map((o) => ({ id: o.id, type: o.type, name: o.name, v: o[HERE].v, references: refsOf(o.id, HERE).map(({ kind, label }) => ({ kind, label })) })) }));
    logTrail({ action: "EXPORT", pkg: pkgId, what: namesOf(items.map((o) => `${o.type} · ${o.name} v${o[HERE].v}`)), meta: `pentru ${ENV_LABEL[NEXT[HERE]]} · ${D.sign ? "semnat" : "nesemnat"}, ${D.encrypt ? "criptat" : "necriptat"}`, why: String(D.reason).trim() });
    const n = items.length;
    D = null;
    G().closeModal?.();
    A().workplaceState?.selected?.clear();
    refreshList();
    toast("Fișier exportat", `Am exportat ${n === 1 ? "1 obiect" : plural(n, "obiect", "obiecte")} în ${file}. Importă fișierul în ${ENV_LABEL[NEXT[HERE]]}.`, { label: "Vezi în Activitate", onClick: () => goToTab(ACT) });
  }

  /* ---------------------------------------------------------------- import (target = this environment) */
  /* import-steps-v1: ONE dialog whose content swaps by step — „Încarcă” (drop zone only) → loading (the picker's uploading
     card, footer off) → „Verifică importul”. A blocking check keeps step 1: the card in its error state + the field error,
     the four checks (the failed one red, the rest „Neverificat”) and „Detalii tehnice” (closed, copy) */
  const P = { file: "", size: 0, error: "", checks: null, details: null, open: false, over: false, loading: false };
  const CHECK_MS = 1200;
  function openImport() {
    if (!PREV[HERE]) return;
    Object.assign(P, { file: "", size: 0, error: "", checks: null, details: null, open: false, over: false, loading: false });
    D = null;
    renderImport();
  }
  function startCheck(text, name) {
    Object.assign(P, { file: name, size: text.length, error: "", checks: null, details: null, open: false, loading: true });
    renderImport();
    if (!demo.has("verificare")) setTimeout(() => readPackage(text, name), CHECK_MS); /* sync-imp-01b holds the loading step */
  }
  const CHECK_NAMES = ["Format", "Proveniență", "Semnătură", "Criptare"];
  /* the four separate checks, in order; the first blocking one stops the rest („Neverificat”) */
  function verify(pkg) {
    const out = [];
    let error = "";
    const add = (tone, label) => out.push([tone, label]);
    const stop = (message) => { error = message; };
    if (!pkg || pkg.format !== "geap-package" || !Array.isArray(pkg.objects) || pkg.schema !== SCHEMA) {
      add("danger", pkg?.schema ? `Format neacceptat (versiunea ${pkg.schema})` : "Format neacceptat");
      stop(`Formatul fișierului nu este acceptat${pkg?.schema ? ` (versiunea ${pkg.schema}; acest mediu acceptă ${SCHEMA})` : ""}. Exportă-l din nou din ${ENV_LABEL[PREV[HERE]]}.`);
    } else add("success", "Format acceptat");
    const src = String(pkg?.sourceEnvironment || "").toLowerCase();
    if (!error) {
      if (src !== PREV[HERE]) { add("danger", `Vine din ${pkg.sourceEnvironment || "alt mediu"}`); stop(`Fișierul vine din ${pkg.sourceEnvironment || "alt mediu"}. ${ENV_LABEL[HERE]} acceptă doar fișiere exportate din ${ENV_LABEL[PREV[HERE]]}: obiectele avansează DEV → STAGING → PROD.`); }
      else add("success", `Vine din ${ENV_LABEL[src]}, mediul anterior`);
    }
    let sig = "none";
    if (!error) {
      const { checksum, signature, encryption, ...body } = pkg;
      void encryption;
      if (!signature) add("warning", "Semnătură lipsă");
      else if (checksum?.value === digest(body) && signature.value === digest({ packageId: body.packageId, sum: checksum.value }).slice(0, 64)) { sig = "valid"; add("success", "Semnătură validă"); }
      else { sig = "invalid"; add("danger", "Semnătură invalidă"); stop("Semnătura nu este validă: fișierul a fost modificat după export. Importul este refuzat; exportă fișierul din nou."); }
    }
    let enc = "none";
    if (!error) {
      if (!pkg.encryption) add("neutral", "Necriptat");
      else if (String(pkg.encryption.for).toLowerCase() === HERE) { enc = "ok"; add("success", `Decriptat cu cheia ${ENV_LABEL[HERE]}`); }
      else { add("danger", `Nu se poate decripta cu cheia ${ENV_LABEL[HERE]}`); stop(`Fișierul este criptat pentru ${pkg.encryption.for}, nu se poate decripta cu cheia ${ENV_LABEL[HERE]}.`); }
    }
    while (out.length < 4) add("neutral", "Neverificat");
    return { checks: out.map(([tone, label], i) => [CHECK_NAMES[i], tag(label, tone)]), error, sig, enc, src };
  }
  function techRows(pkg, res) {
    const sum = pkg?.checksum?.value ? `${pkg.checksum.value.slice(0, 16)}…` : "—";
    return [["Fișier", P.file], ["ID fișier", pkg?.packageId || "—"], ["Mediu sursă", pkg?.sourceEnvironment || "—"], ["Mediul acesta", ENV_LABEL[HERE]],
      ["Versiune format", `${pkg?.schema ?? "—"} · acceptată ${SCHEMA}`], ["Semnătură", pkg?.signature ? `${pkg.signature.alg}, ${res.sig === "invalid" ? "nu corespunde" : "verificată"}` : "lipsă"],
      ["Criptare", pkg?.encryption ? `${pkg.encryption.alg}, pentru ${pkg.encryption.for}` : "fără"], ["Sumă de control", sum]];
  }
  function readPackage(text, name) {
    Object.assign(P, { file: name, size: text.length, error: "", checks: null, details: null, open: false, loading: false });
    if (!/\.json$/i.test(name)) { P.error = FILE_TYPE; renderImport(); return; }
    let pkg = null;
    try { pkg = JSON.parse(text); } catch { pkg = null; }
    const res = verify(pkg);
    if (res.error) { P.error = res.error; P.checks = res.checks; P.details = techRows(pkg, res); renderImport(); return; }
    D = { kind: "import", pkg, res, file: name, size: text.length, reason: "", error: "" };
    renderReview({ focus: true });
  }
  /* label / value rows straight on the dialog's white — the details-card rows without their grey card (one level) */
  const rowsHtml = (rows, { raw = false } = {}) => `<div class="e-permits-dosar-profil__card e-permits-sync-rows">${rows.map(([k, v]) => `<div class="e-permits-dosar-profil__row"><span class="e-permits-dosar-profil__row-label">${esc(k)}</span><span class="e-permits-dosar-profil__row-value">${raw ? v : esc(v)}</span></div>`).join("")}</div>`;
  const checksHtml = (checks) => `<div class="e-permits-sync-review__plan"><h3 class="e-permits-sync-review__label">Verificări</h3>${rowsHtml(checks, { raw: true })}</div>`;
  function techHtml() {
    if (!P.details) return "";
    const text = P.details.map(([k, v]) => `${k}: ${v}`).join("\n");
    const copy = window.GEAPCopyValue?.html?.(text, { label: "Copiază detaliile tehnice", text: "Copiază detaliile" }) || "";
    return `<div class="e-permits-sync-tech">
      <button class="btn btn-text-primary btn-sm e-permits-sync-tech__toggle" type="button" aria-expanded="${P.open}" aria-controls="sync-tech-body" data-sync-tech>
        <span>Detalii tehnice</span>${icon(P.open ? "chevron-top" : "chevron-bottom", 16)}
      </button>
      ${P.open ? `<div class="e-permits-sync-tech__body" id="sync-tech-body">
        ${rowsHtml(P.details)}
        <div class="e-permits-sync-tech__copy">${copy}</div>
      </div>` : ""}
    </div>`;
  }
  const loadingCardHtml = (name) => `
        <div class="e-permits-fo-file-item is-uploading e-permits-sync-file">
          <span class="e-permits-fo-lib-item__icon e-permits-fo-file-item__spinner" aria-hidden="true"><span class="spinner spinner--small spinner--brand"></span></span>
          <div class="e-permits-fo-lib-item__content">
            <div class="e-permits-fo-lib-item__title-row e-permits-fo-doc-title-row"><span class="e-permits-fo-lib-item__title" data-cell-tooltip>${esc(name)}</span></div>
            <div class="e-permits-fo-lib-item__meta e-permits-fo-doc-meta" role="status"><span class="e-permits-fo-doc-meta__line"><span class="e-permits-fo-doc-meta__part">${esc(sizeLabel(P.size))}</span><span class="e-permits-fo-doc-meta__part">Se verifică fișierul…</span></span></div>
          </div>
        </div>`;
  function renderImport({ focus = "" } = {}) {
    const input = '<input type="file" accept=".json,application/json" hidden data-sync-import-file>';
    let body;
    let next = "";
    if (P.loading) {
      body = `<div class="e-permits-sync-import">${loadingCardHtml(P.file)}${input}</div>`;
      next = '<button class="btn btn-primary btn-rounded" type="button" aria-disabled="true" data-tooltip-reason="Se verifică fișierul.">Alege alt fișier</button>';
    } else if (P.error) {
      body = `<div class="e-permits-sync-import">
          <div class="e-permits-fo-doc-error">
            ${fileCardHtml(P.file, [sizeLabel(P.size)], { error: true })}
            ${window.GEAPConfigPublish?.errorHtml?.("sync-import", P.error) || ""}
          </div>
          ${P.checks ? checksHtml(P.checks) : ""}
          ${techHtml()}
          ${input}
        </div>`;
      next = '<button class="btn btn-primary btn-rounded" type="button" data-sync-file-pick>Alege alt fișier</button>';
    } else {
      body = `
        <div class="upload-block e-permits-tpg-upload">
          <div class="dropzone${P.over ? " dropzone--active" : ""}" tabindex="0" role="button" aria-label="Alege fișierul de export" aria-describedby="sync-import-types" data-sync-drop>
            <div class="dropzone__content">
              <span class="e-permits-tpg-upload__icon" aria-hidden="true">${icon("cloud-upload", 24)}</span>
              <p>Trage fișierul aici sau <span class="dropzone__link">alege fișierul</span></p>
            </div>
            ${input}
          </div>
          <div class="dropzone__details upload-block__info" id="sync-import-types"><p>${esc(`Un singur fișier de export .json, din ${ENV_LABEL[PREV[HERE]]}`)}</p></div>
        </div>`;
    }
    G().openModal?.({
      kind: "sync-import",
      title: `Importă fișier în ${ENV_LABEL[HERE]}`,
      subtitle: "",
      body,
      footer: `<div class="modal-buttons"><button class="btn btn-neutral btn-rounded" type="button"${P.loading ? ' aria-disabled="true" data-tooltip-reason="Se verifică fișierul."' : ""} data-case-close>Anulează</button>${next}</div>`
    });
    if (focus) requestAnimationFrame(() => document.querySelector(focus)?.focus({ preventScroll: true }));
  }
  /* per object: Nou aici (missing here) · Versiune mai nouă · Aceeași sau mai veche (reimport / revenire = rollback) */
  const ARRIVAL = { new: ["Nou aici", "success"], newer: ["Versiune mai nouă", "brand"], older: ["Aceeași sau mai veche", "neutral"] };
  function importRows(pkg) {
    return pkg.objects.map((x) => {
      const o = objOf(x.id) || { id: x.id, type: x.type, name: x.name };
      const here = o[HERE] || null;
      const status = !here ? "new" : x.v > here.v ? "newer" : "older";
      const note = status === "older" ? (x.v === here.v ? `Reimport v${x.v}` : `Revenire la v${x.v}`) : status === "newer" ? `înlocuiește v${here.v}` : "";
      return { o, x, here, status, note, refs: x.references || [] };
    });
  }
  function renderImportReview({ focus = false } = {}) {
    const { pkg, res } = D;
    const rows = importRows(pkg);
    const change = '<button class="btn btn-text-primary btn-sm" type="button" data-sync-file-change>Schimbă fișierul</button>';
    const table = planTable("Obiectele din fișier", ["Nr.", "Obiect", "Aici acum", "Din fișier", "Atribuiri de setat", "Sosire"], rows.map((r, i) => {
      const [label, tone] = ARRIVAL[r.status];
      return `<tr><td>${i + 1}</td><td>${objCell(r.o)}</td><td>${r.here ? `v${r.here.v}` : '<span class="e-permits-workplace__dash">—</span>'}</td><td>v${r.x.v}</td><td>${r.refs.length ? esc(refCount(r.refs.length)) : '<span class="e-permits-workplace__dash">—</span>'}</td><td>${stackCell(tag(label, tone), r.note)}</td></tr>`;
    }).join(""), "import");
    const meta = [pkg.packageId, `din ${pkg.sourceEnvironment}`, `${longDate(pkg.exportedAt)}, ${timeOf(pkg.exportedAt)}`, pkg.exportedBy];
    const body = `
      <div class="e-permits-case-form e-permits-sync-review">
        ${fileCardHtml(D.file, meta, { actionHtml: change })}
        ${checksHtml(res.checks)}
        ${res.sig === "none" ? A().renderNotice?.("warning", `<strong>Fișierul nu este semnat.</strong> O modificare făcută după export nu poate fi detectată. Îl poți importa; verifică de la cine l-ai primit.`) || "" : ""}
        <div class="e-permits-sync-review__plan">
          <h3 class="e-permits-sync-review__label">Ce se importă (${rows.length})</h3>
          ${table}
        </div>
        ${A().renderNotice?.("info", `<strong>Obiectele ajung ca schițe în ${ENV_LABEL[HERE]}.</strong> Le publici aici după ce setezi atribuirile cu rolurile și utilizatorii din ${ENV_LABEL[HERE]}.`, { icon: "circle-info-filled" }) || ""}
        ${reasonFieldHtml("Motiv", "Se înregistrează la import, în jurnalul acestui mediu.")}
        ${whoHtml("PROMOTE")}
      </div>`;
    openDialog("Verifică importul", body, "Importă ca schiță", true, "", focus ? "#sync-reason" : "");
  }
  /* the import itself: one draft per object + one PROMOTE in this environment's trail (also the demo seed) */
  function applyImport(pkg, res, reason) {
    const rows = importRows(pkg);
    rows.forEach((r) => { T.drafts[HERE][r.o.id] = { v: r.x.v, from: res.src, pkg: pkg.packageId, sig: res.sig, refs: r.refs.map((ref) => ({ ...ref, value: "" })) }; });
    const rollback = rows.some((r) => r.here && r.x.v < r.here.v);
    logTrail({ action: "PROMOTE", pkg: pkg.packageId, rollback, what: namesOf(rows.map((r) => `${r.o.type} · ${r.o.name} v${r.x.v}`)), meta: `din ${pkg.sourceEnvironment} · ${res.sig === "valid" ? "semnătură validă" : "nesemnat"} · ${res.enc === "ok" ? "decriptat" : "necriptat"} · ${plural(rows.length, "schiță", "schițe")}`, why: reason });
    return rows.length;
  }
  function confirmImport() {
    if (needReason()) return;
    const n = applyImport(D.pkg, D.res, String(D.reason).trim());
    D = null;
    G().closeModal?.();
    refreshList();
    toast("Fișier importat", `Am importat ${n === 1 ? "1 obiect" : plural(n, "obiect", "obiecte")} ca schițe în ${ENV_LABEL[HERE]}. Setează atribuirile și publică-le aici.`, { label: "Vezi schițele", onClick: () => goToTab("drafts") });
  }

  /* ---------------------------------------------------------------- after the import: assignments + publish here */
  function openAssign(id) {
    const o = objOf(id);
    const d = draftOf(id);
    if (!o || !d) return;
    D = { kind: "assign", id, values: d.refs.map((r) => r.value || ""), reason: "", error: "" };
    renderReview({ focus: true });
  }
  function renderAssign({ focus = false } = {}) {
    const o = objOf(D.id);
    const d = draftOf(D.id);
    const opts = OPTIONS[HERE] || { rol: [], utilizator: [] };
    const fields = d.refs.map((r, i) => {
      const id = `sync-asg-${i}`;
      const optionsHtml = `<option value=""${D.values[i] ? "" : " selected"}>Alege…</option>${(opts[r.kind] || []).map((v) => `<option value="${esc(v)}"${D.values[i] === v ? " selected" : ""}>${esc(v)}</option>`).join("")}`;
      return `<div class="e-permits-fo-field">
          <label for="${id}">${esc(`${KIND_LABEL[r.kind]} din ${ENV_LABEL[d.from]}: ${r.label}`)}</label>
          ${A().renderFoSelectControl?.({ id, attrs: `data-sync-asg="${i}"`, optionsHtml }) || ""}
          <p class="e-permits-fo-field__hint">${esc(`Alege ${r.kind === "rol" ? "rolul" : "utilizatorul"} din ${ENV_LABEL[HERE]} care îl înlocuiește.`)}</p>
        </div>`;
    }).join("");
    const set = D.values.filter(Boolean).length;
    const changed = D.values.some((v, i) => v !== (d.refs[i].value || ""));
    const body = `
      <div class="e-permits-case-form e-permits-sync-review">
        <p class="e-permits-case-form__lead"><strong>${esc(`${o.type} · ${o.name}, schiță v${d.v}`)}.</strong> Schița face trimitere la roluri și utilizatori din ${ENV_LABEL[d.from]}, care nu există aici. Alege corespondentul din ${ENV_LABEL[HERE]} pentru fiecare. Alegerea nu se păstrează pentru alte medii.</p>
        <p class="e-permits-sync-review__label" data-sync-asg-count>${esc(`${set} din ${d.refs.length} setate`)}</p>
        <div class="e-permits-sync-asg">${fields}</div>
        ${whoHtml("UPDATE")}
      </div>`;
    openDialog(`Setează atribuirile în ${ENV_LABEL[HERE]}`, body, "Salvează atribuirile", changed, "Nu ai schimbat nicio atribuire.", focus ? "#sync-asg-0" : "", "sync-form");
  }
  function confirmAssign() {
    const o = objOf(D.id);
    const d = draftOf(D.id);
    d.refs.forEach((r, i) => { r.value = D.values[i] || ""; });
    const set = d.refs.filter((r) => r.value).length;
    logTrail({ action: "UPDATE", pkg: d.pkg, what: `Atribuiri: ${o.type} · ${o.name}, schiță v${d.v}`, meta: `${set} din ${d.refs.length} setate`, why: `Atribuirile din ${ENV_LABEL[HERE]}` });
    const left = d.refs.length - set;
    D = null;
    G().closeModal?.();
    refreshList();
    toast("Atribuiri salvate", left ? `Mai ai ${left === 1 ? "o atribuire" : plural(left, "atribuire", "atribuiri")} de setat înainte de publicare.` : `Poți publica schița v${d.v} în ${ENV_LABEL[HERE]}.`);
  }
  function openPublish(id) {
    const o = objOf(id);
    const d = draftOf(id);
    if (!o || !d || unset(d)) return;
    D = { kind: "publish", id, reason: "", error: "" };
    renderReview({ focus: true });
  }
  function renderPublish({ focus = false } = {}) {
    const o = objOf(D.id);
    const d = draftOf(D.id);
    const here = o[HERE];
    const body = `
      <div class="e-permits-case-form e-permits-sync-review">
        <p class="e-permits-case-form__lead"><strong>${esc(`${o.type} · ${o.name}`)}.</strong> ${esc(here ? `Schița v${d.v} devine versiunea publicată în ${ENV_LABEL[HERE]}; v${here.v} rămâne în istoric.` : `Schița v${d.v} devine prima versiune publicată în ${ENV_LABEL[HERE]}.`)}</p>
        ${rowsHtml([["Vine din", `${ENV_LABEL[d.from]}, fișierul ${d.pkg}`], ["Semnătură", d.sig === "valid" ? "validă" : "lipsă"], ["Atribuiri", d.refs.length ? `${d.refs.length} din ${d.refs.length} setate` : "nu are"]])}
        ${reasonFieldHtml("Motiv", "Se înregistrează în istoricul versiunii.")}
        ${whoHtml("PUBLISH")}
      </div>`;
    openDialog(`Publică în ${ENV_LABEL[HERE]}`, body, "Publică", true, "", focus ? "#sync-reason" : "", "sync-form");
  }
  function confirmPublish() {
    if (needReason()) return;
    const o = objOf(D.id);
    const d = draftOf(D.id);
    const before = o[HERE]?.v;
    o[HERE] = { v: d.v };
    delete T.drafts[HERE][o.id];
    logTrail({ action: "PUBLISH", pkg: d.pkg, what: `${o.type} · ${o.name} v${d.v}`, meta: before ? `înlocuiește v${before}` : "prima versiune aici", why: String(D.reason).trim() });
    D = null;
    G().closeModal?.();
    refreshList();
    toast("Versiune publicată", `${o.type} · ${o.name} v${d.v} este publicat în ${ENV_LABEL[HERE]}.`, { label: "Vezi în Activitate", onClick: () => goToTab(ACT) });
  }

  /* ---------------------------------------------------------------- Activitate = this environment's audit trail */
  function trailMatches(e, query) {
    const terms = fold(query).trim().split(/\s+/).filter(Boolean);
    const hay = fold([e.action, e.what, e.meta, e.why, e.who, e.role, e.pkg, longDate(e.at)].join(" "));
    return terms.every((t) => hay.includes(t));
  }
  function trailHtml(query) {
    const all = trail();
    const list = all.filter((e) => trailMatches(e, query));
    if (!all.length) return E()?.render({ title: `Nicio acțiune în ${ENV_LABEL[HERE]}.`, text: "Exporturile, importurile și publicările apar aici.", icon: "history" }) || "";
    if (!list.length) return E()?.noResults?.(NO_MATCH, { text: "Caută după acțiune, obiect, motiv, autor sau fișier." }) || esc(NO_MATCH);
    const rows = list.map((e) => `<tr>
        <td>${stackCell(esc(longDate(e.at)), timeOf(e.at))}</td>
        <td>${tag(e.action, "neutral")}</td>
        <td><span class="e-permits-workplace__date-stack"><span class="e-permits-sync-what"><span class="e-permits-sync-what__text" data-cell-tooltip="${esc(e.what)}">${esc(e.what)}</span>${e.rollback ? tag("Revenire", "neutral") : ""}</span><span class="e-permits-workplace__date-meta" data-cell-tooltip="${esc(e.meta)}">${esc(e.meta)}</span></span></td>
        <td><span class="e-permits-sync-why">${esc(e.why)}</span></td>
        <td>${stackCell(esc(e.who), e.role)}</td>
        <td>${e.pkg ? esc(e.pkg) : '<span class="e-permits-workplace__dash">—</span>'}</td>
      </tr>`).join("");
    return `<div class="e-permits-workplace__table-wrap e-permits-rpt-table-wrap e-permits-sync-trail">
      <table class="e-permits-workplace__table e-permits-reg-table__table e-permits-rpt-table e-permits-sync-table e-permits-sync-table--trail">
        <caption class="u-visually-hidden">${esc(`Jurnalul de audit al ${ENV_LABEL[HERE]}, de la cea mai recentă acțiune`)}</caption>
        <thead><tr><th scope="col">Când</th><th scope="col">Acțiune</th><th scope="col">Ce</th><th scope="col">De ce</th><th scope="col">Cine</th><th scope="col">Fișier</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
  }

  function pkgClick(t) {
    const exp = t.closest("[data-sync-pkg-export]");
    if (exp && listOpen()) {
      if (exp.getAttribute("aria-disabled") === "true") return true;
      const ids = exp.dataset.syncPkgExport === "selected" ? selectedRows().map((r) => r.id) : visibleRows().map((r) => r.id);
      openExport(ids);
      return true;
    }
    const imp = t.closest("[data-sync-pkg-import]");
    if (imp && listOpen()) { if (imp.getAttribute("aria-disabled") !== "true") openImport(); return true; }
    const asg = t.closest("[data-sync-assign]");
    if (asg) { openAssign(asg.dataset.syncAssign); return true; }
    const pub = t.closest("[data-sync-publish]");
    if (pub) { if (pub.getAttribute("aria-disabled") !== "true") openPublish(pub.dataset.syncPublish); return true; }
    if (t.closest("[data-sync-drop]")) { document.querySelector("[data-sync-import-file]")?.click(); return true; }
    if (t.closest("[data-sync-file-change]")) { openImport(); requestAnimationFrame(() => document.querySelector("[data-sync-drop]")?.focus({ preventScroll: true })); return true; }
    if (t.closest("[data-sync-file-pick]")) { document.querySelector("[data-sync-import-file]")?.click(); return true; }
    if (t.closest("[data-sync-tech]")) { P.open = !P.open; renderImport({ focus: "[data-sync-tech]" }); return true; }
    return false;
  }
  if (PKG) {
    /* the loading step's „Anulează” and the menu items that do not apply here are off (aria-disabled): the shared modal
       close / menu close must not run */
    document.addEventListener("click", (event) => {
      if (event.target.closest?.("#case-action-modal [data-case-close][aria-disabled='true'], #sync-pkg-menu [aria-disabled='true']")) { event.preventDefault(); event.stopImmediatePropagation(); }
    }, true);
    document.addEventListener("keydown", (event) => {
      const zone = event.target instanceof Element && event.target.closest("[data-sync-drop]");
      if (zone && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); document.querySelector("[data-sync-import-file]")?.click(); }
    });
    ["dragenter", "dragover"].forEach((type) => document.addEventListener(type, (event) => {
      const zone = event.target instanceof Element && event.target.closest("[data-sync-drop]");
      if (!zone) return;
      event.preventDefault();
      zone.classList.add("dropzone--active");
    }));
    ["dragleave", "drop"].forEach((type) => document.addEventListener(type, (event) => {
      const zone = event.target instanceof Element && event.target.closest("[data-sync-drop]");
      if (!zone) return;
      event.preventDefault();
      zone.classList.remove("dropzone--active");
      const file = type === "drop" ? event.dataTransfer?.files?.[0] : null;
      if (file) file.text().then((text) => startCheck(text, file.name));
    }));
    document.addEventListener("change", (event) => {
      const el = event.target;
      if (!(el instanceof Element)) return;
      if (el.matches("[data-sync-import-file]") && el.files?.[0]) { const file = el.files[0]; el.value = ""; file.text().then((text) => startCheck(text, file.name)); return; }
      if (el.matches("[data-sync-protect]") && D?.kind === "export") { D[el.dataset.syncProtect] = el.checked; renderReview(); document.querySelector(`#case-action-modal [data-sync-protect="${el.dataset.syncProtect}"]`)?.focus({ preventScroll: true }); return; }
      if (el.matches("select[data-sync-asg]") && D?.kind === "assign") { const i = Number(el.dataset.syncAsg); D.values[i] = el.value; renderReview(); document.querySelector(`#sync-asg-${i}`)?.focus({ preventScroll: true }); }
    });
  }
  /* demo files (sync-imp-*): ok = DEV → STAGING signed + encrypted, mixed arrivals · unsigned · tampered (signed, edited
     after export) · pdf. In PROD the same DEV file = wrong source environment */
  function demoFile(kind) {
    const base = { packageId: "PKG-0150", source: "dev", at: "2026-12-02T10:40", user: "Ion Rusu" };
    const items = (list) => list.map(([id, v]) => { const o = objOf(id); return { id, type: o?.type || "Formular", name: o?.name || id, v, references: refsOf(id, "dev").map(({ kind: k, label }) => ({ kind: k, label })) }; });
    const name = fileName("dev", base.at, base.packageId);
    if (kind === "pdf") return { name: name.replace(".json", ".pdf"), text: "%PDF-1.7" };
    const all = items([["FRM-0012", 7], ["PRC-0009", 9], ["CNT-0003", 2], ["SET-0006", 2]]);
    if (kind === "unsigned") return { name, text: JSON.stringify(packageOf({ ...base, items: all.slice(0, 2), signed: false, encrypted: false })) };
    const p = packageOf({ ...base, items: all });
    if (kind === "tampered") p.objects[0].v = 8; /* edited after export → the signature no longer matches */
    return { name, text: JSON.stringify(p) };
  }
  /* demo switch ?sincronizare=pachet,ciorna: STAGING already holds the PKG-0150 drafts (the assignment / publish states) */
  if (PKG && demo.has("ciorna") && HERE === "staging") {
    const seed = () => { const { text } = demoFile("ok"); const pkg = JSON.parse(text); applyImport(pkg, verify(pkg), "Formularul nou și procesul de avizare, pentru testarea de acceptanță"); trail()[0].at = "2026-12-02T11:05"; trail()[0].who = ADMIN.who; };
    load().then(seed);
  }

  /* ---------------------------------------------------------------- the history drawer (US-352) */
  let drawer = null;
  function ensureDrawer() {
    if (drawer) return drawer;
    document.body.insertAdjacentHTML("beforeend", `
      <div class="drawer-overlay" data-sync-drawer hidden>
        <button class="drawer-overlay__scrim" type="button" aria-label="Închide" data-sync-close></button>
        <aside class="drawer drawer--lg" role="dialog" aria-modal="true" aria-labelledby="sync-h-title" tabindex="-1">
          <header class="drawer__header">
            <div class="drawer__heading">
              <h2 class="drawer__title" id="sync-h-title" data-sync-h-title></h2>
              <p class="drawer__subtitle">Istoricul sincronizărilor</p>
            </div>
            <button class="modal-close" type="button" aria-label="Închide" data-sync-close>${icon("cross-large", 16)}</button>
          </header>
          <div class="drawer__body" data-sync-h-body></div>
          <footer class="drawer__footer"><div class="modal-buttons"><button class="btn btn-neutral btn-rounded" type="button" data-sync-close>Închide</button></div></footer>
        </aside>
      </div>`);
    drawer = document.querySelector("[data-sync-drawer]");
    return drawer;
  }
  function openHistory(id) {
    const o = objOf(id);
    if (!o) return;
    if (!who().has) return;
    const el = ensureDrawer();
    el.querySelector("[data-sync-h-title]").textContent = `${o.type} · ${o.name}`;
    const list = stepsOf(id);
    const ver = (env) => (o[env] ? `v${o[env].v}${o[env].draft ? ` ${tag("schiță", "warning")}` : ""}` : '<span class="e-permits-workplace__dash">—</span> <span class="e-permits-sync-ver__meta">lipsește</span>');
    const rows = list.map((s) => `<tr>
      <td><span class="e-permits-workplace__date-stack"><span>${esc(longDate(s.batch.at))}</span><span class="e-permits-workplace__date-meta">${esc(timeOf(s.batch.at))}</span></span></td>
      <td><span class="e-permits-workplace__date-stack"><span>${esc(s.batch.user)}</span><span class="e-permits-workplace__date-meta">${esc(`${s.batch.role} · ${s.batch.domain}`)}</span></span></td>
      <td>${s.skipped ? `<span class="e-permits-workplace__date-stack"><span>${tag("Omis", "warning")}</span><span class="e-permits-workplace__date-meta">${esc(PAIRS[s.pair].label)}</span></span>` : `<span class="e-permits-workplace__date-stack"><span>${esc(`${arrow(s.from, s.to)} · ${s.before == null ? "—" : `v${s.before}`} → v${s.after}`)}</span><span class="e-permits-workplace__date-meta">${esc(s.batch.kind === "export" ? "export în fișier" : s.batch.kind === "import" ? "import din fișier" : STEP_TYPE[s.to])}</span></span>`}</td>
      <td><span class="e-permits-sync-why">${esc(s.skipped ? `${s.skipped} (${PAIRS[s.pair].label})` : reasonOf(s))}</span></td>
      <td>${esc(s.batch.id)}</td>
    </tr>`).join("");
    el.querySelector("[data-sync-h-body]").innerHTML = `
      ${inList(o) ? panelActions(o) : ""}
      ${A().renderPassportBlock?.("Versiuni curente", [["DEV", ver("dev")], ["STAGING", ver("staging")], ["PROD", ver("prod")]]) || ""}
      <section class="e-permits-dosar-profil__section">
        <div class="e-permits-dosar-profil__section-heading"><h2 class="e-permits-dosar-profil__section-title">Pași</h2>${list.length ? `<div class="e-permits-passport__heading-tools"><span class="e-permits-dosar-profil__section-meta">${esc(`${plural(list.length, "pas", "pași")} · cele mai noi primele`)}</span></div>` : ""}</div>
        ${list.length ? `<div class="e-permits-workplace__table-wrap e-permits-rpt-table-wrap e-permits-sync-history">
          <table class="e-permits-workplace__table e-permits-reg-table__table e-permits-rpt-table e-permits-sync-table e-permits-sync-table--history">
            <caption class="u-visually-hidden">Pașii de sincronizare ai obiectului, de la cel mai recent</caption>
            <thead><tr><th scope="col">Când</th><th scope="col">Cine</th><th scope="col">Ce</th><th scope="col">De ce</th><th scope="col">Lot</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>` : E()?.render({ title: "Nicio sincronizare înregistrată pentru acest obiect.", icon: "history", compact: true }) || ""}
      </section>`;
    el.querySelector("[data-sync-h-body]").scrollTop = 0;
    if (window.GEAPDrawer?.open) window.GEAPDrawer.open(el, { focus: el.querySelector(".drawer") }); else { el.hidden = false; }
  }
  const closeHistory = () => { if (!drawer) return; if (window.GEAPDrawer?.close) window.GEAPDrawer.close(drawer); else drawer.hidden = true; };

  /* „Vezi în Audit & Logging” (US-353 AC-18): the prototype has no Audit & Logging page — the batch's audit record opens
     (the shell's audit event detail: correlation id = batch id, the batch's other PROMOTE events under it) */
  function openAudit() {
    const b = batches().find((x) => S.open.has(x.id)) || batches()[0];
    if (!b) return;
    const me = who();
    const s = b.steps[0];
    const o = objOf(s.object);
    const record = s.audit || window.GEAPEventTimeline?.log?.({
      at: b.at, user: b.user, role: b.role, type: b.kind ? b.kind.toUpperCase() : "PROMOTE", status: s.skipped ? "Eșuat" : "Reușit",
      detail: `${o.type} ${o.name} · ${arrow(s.from, s.to)} · Motiv: ${s.ownReason || b.reason}`
    }, { module: "AdminPortal", objectType: o.type, objectId: o.id, objectVersion: s.after ? `v${s.after}` : "", correlation: b.id, related: b.steps.slice(1).map((x, k) => ({ offset: k + 1, type: `PROMOTE · ${objOf(x.object)?.name || x.object}`, user: b.user, status: x.skipped ? "Eșuat" : "Reușit", module: "AdminPortal" })) });
    if (!record) return;
    s.audit = record;
    const action = b.kind ? b.kind.toUpperCase() : "PROMOTE";
    A().openAuditEventDetail?.(record, { title: action, general: [["Acțiune", action], ["Lot (ID corelare)", esc(b.id)], ["Obiect", esc(`${o.type} · ${o.name} (${o.id})`)], ["Actor", esc(`${b.user}, ${b.role}, ${b.domain}`)]] });
    void me;
  }

  /* ---------------------------------------------------------------- events */
  document.addEventListener("click", (event) => {
    const t = event.target;
    if (!t.closest) return;
    if (PKG && pkgClick(t)) return;
    const scope = t.closest("[data-sync-scope]");
    if (scope && listOpen()) {
      if (scope.getAttribute("aria-disabled") === "true") return;
      if (scope.dataset.syncScope === "selected") openReview("selected", selectedRows().map((r) => r.id));
      else openReview("all", visibleRows().map((r) => r.id));
      return;
    }
    const stepBtn = t.closest("[data-sync-step]");
    if (stepBtn) {
      if (stepBtn.getAttribute("aria-disabled") === "true") return;
      /* from the object panel: the panel closes first (no dialog over a drawer), then the same review as the row (sync-03) */
      if (stepBtn.closest("[data-sync-drawer]")) closeHistory();
      openReview("single", [stepBtn.dataset.syncStep], stepBtn.dataset.syncPair);
      return;
    }
    const hist = t.closest("[data-sync-history]");
    if (hist) { openHistory(hist.dataset.syncHistory); return; }
    const toggle = t.closest("[data-sync-batch]");
    if (toggle) {
      const id = toggle.dataset.syncBatch;
      const wasOpen = toggle.getAttribute("aria-expanded") === "true";
      S.closed = S.closed || new Set();
      if (wasOpen) { S.open.delete(id); S.closed.add(id); } else { S.open.add(id); S.closed.delete(id); }
      renderActivity();
      document.querySelector(`[data-sync-batch="${id}"]`)?.focus({ preventScroll: true });
      return;
    }
    if (t.closest("[data-sync-audit]")) { openAudit(); return; }
    if (t.closest("[data-sync-selection] [data-selection-clear]")) { clearSelection(); return; }
    if (t.closest("[data-sync-close]")) { closeHistory(); return; }
    if (t.closest("[data-sync-confirm]") && D) {
      if (t.closest("[aria-disabled='true']")) return;
      confirmReview();
    }
  });
  /* „Anulează selecția” / Esc: the selection is cleared, the toolbar returns, the focus goes to the header checkbox */
  function clearSelection() {
    const st = A().workplaceState;
    if (!st) return;
    st.selected.clear();
    A().renderWorkplace?.();
    syncChrome();
    requestAnimationFrame(() => listEl()?.querySelector("[data-workplace-select-all]")?.focus({ preventScroll: true }));
  }
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !listOpen() || listEl()?.querySelector("[data-sync-selection]")?.hidden !== false) return;
    if (document.querySelector(".modal-overlay.is-active, [data-sync-drawer]:not([hidden]), [data-stack-menu]:not([hidden]), .e-permits-filter-sheet[aria-hidden='false']")) return;
    if (!listEl().contains(document.activeElement) && document.activeElement !== document.body) return;
    event.preventDefault();
    clearSelection();
  });
  document.addEventListener("change", (event) => {
    const r = event.target.closest?.("[data-sync-mode]");
    if (r && D && !D.fixed) { D.mode = r.value; renderReview(); document.querySelector(`#case-action-modal [data-sync-mode][value="${r.value}"]`)?.focus(); }
  });
  /* env-sync-activity-tab-v2: ONE search field, a separate text per view — the list keeps its search while you look at
     the activity and gets it back on return (a batch query would empty the list). The swap runs in the CAPTURE phase,
     before the engine's tab handler renders with the query */
  document.addEventListener("click", (event) => {
    const tabBtn = event.target.closest?.(`[data-registry-kind="${KIND}"] [data-workplace-tab]`);
    const st = A().workplaceState;
    if (!tabBtn || !st) return;
    const from = st.tabKey === ACT;
    const to = tabBtn.dataset.workplaceTab === ACT;
    if (from === to) return;
    if (to) { S.listQuery = st.query; st.query = S.actQuery || ""; }
    else { S.actQuery = st.query; st.query = S.listQuery || ""; }
  }, true);
  document.addEventListener("input", (event) => {
    const t = event.target;
    if (!D || !t.closest?.("#case-action-modal")) return;
    if (t.matches("[data-sync-reason]")) {
      D.reason = t.value;
      const c = document.querySelector("[data-sync-count]");
      if (c) c.textContent = `${t.value.length}/500`;
      if (D.error && t.value.trim()) {
        D.error = "";
        t.removeAttribute("aria-invalid");
        t.closest(".e-permits-fo-textarea")?.classList.remove("is-error");
        document.querySelector("#sync-reason-error")?.remove();
        t.setAttribute("aria-describedby", "sync-reason-hint");
      }
    }
    if (t.matches("[data-sync-own]")) D.own[t.dataset.syncOwn] = t.value;
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && drawer && !drawer.hidden && !document.querySelector(".modal-overlay.is-active")) { event.preventDefault(); closeHistory(); }
  });

  /* ================================================================ routes + denied (AC-01, AC-18) */
  function showDenied() {
    document.querySelectorAll("[data-nav-item].is-active").forEach((link) => { link.classList.remove("is-active"); link.removeAttribute("aria-current"); });
    G().showPage?.(TITLE, E()?.render({ title: DENIED, text: "Ecranul „Sincronizarea mediilor” este disponibil doar Administratorului central.", icon: "lock" }) || DENIED);
    const me = who();
    window.GEAPEventTimeline?.log?.({ at: nowIso(), user: me.name, role: me.role, type: "Acces ecran Sincronizarea mediilor", status: "Refuzat", detail: "Acces refuzat: rolul nu este Administrator central." }, { module: "AdminPortal", objectType: "Ecran", objectId: NAV });
  }
  window.GEAPShellRoutes = window.GEAPShellRoutes || [];
  window.GEAPShellRoutes.push((h) => {
    if (h !== `#${NAV}`) return false;
    const nav = document.querySelector(`[data-nav-item][data-nav-id="${NAV}"]`);
    load().then(() => { if (nav && who().has) nav.click(); else showDenied(); });
    return true;
  });
  /* env-sync-clip-v1 (PO bug 2026-11-18, batch table „cut”): `.e-permits-shell__content` is overflow: hidden, but
     scrollIntoView / focus() still scroll it — the whole canvas then sits higher and its lower part (the activity panel)
     is cut off. On this page the shift goes to the real scroller (the canvas surface) and the hidden one stays at 0. */
  const keepContentAtTop = () => {
    const content = document.querySelector(".e-permits-shell__content");
    if (!content || content.dataset.syncScrollGuard) return;
    content.dataset.syncScrollGuard = "1";
    content.addEventListener("scroll", () => {
      if (!content.scrollTop || !listOpen() || getComputedStyle(content).overflowY !== "hidden") return;
      const shift = content.scrollTop;
      content.scrollTop = 0;
      const surface = content.querySelector(".e-permits-shell__canvas-surface");
      if (surface) surface.scrollTop += shift;
    });
  };
  const boot = () => {
    keepContentAtTop();
    load();
    observeRegistry();
    new MutationObserver(() => observeRegistry()).observe(document.body, { childList: true, subtree: false });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true }); else boot();

  /* ---------------------------------------------------------------- for the demo states */
  window.GEAPEnvSync = { load, plan, objects, batches, openHistory, openReview, refreshList, perms: who, demoFile, openImport, openExport };
})();
