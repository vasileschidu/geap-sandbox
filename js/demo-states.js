/* Demo states: one entry per Figma screen, opened with ?state=<id> (js/demo-links.js).
   An entry names the role (as), the page / tab (hash) and the clicks that bring up
   the screen (run). Ids = <Figma page prefix>-<screen id>: svc- Servicii · dos-
   Dosare · wp- Workplace · shell- Application Shell · trf- Tarife · ntpl- Șabloane
   de notificare · flt- Filtrare avansată · fo- Requestor.
   Keep each run to the user's own clicks (selectors from the page, not internals). */
(function () {
  const ADMIN = "ansp-central-admin";
  const SVC = "003000023"; /* Notificare în comerț: RSSP + eAPL, every tab filled */
  const BIO = "003000519"; /* Înregistrarea produselor biocide: conditional taxes */
  const svc = (tab, run, code = SVC) => ({ flow: "back-office", as: ADMIN, hash: `#serviciu/${code}/${tab}`, run });
  /* Dosare (Figma „↳ BO -> Dosare · stări și roluri”): the story dossier in every status / role.
     ?stare= sets its status for the demo (applyDemoCaseState in the shell). */
  const SPEC = "ansp-specialist-chisinau", SUP = "ansp-supervisor-chisinau", DIR = "ansp-director-chisinau", LOCAL = "ansp-local-admin";
  const DOS = "D-2026-004575";
  const dos = (as, stare, tab = "general", extra = {}, run) => ({ flow: "back-office", as, params: { stare, ...extra }, hash: `#dosar/${DOS}/${tab}`, ready: ".e-permits-trajectory, .e-permits-dosar-profil__section", run });
  /* another dossier, in its own seeded status (no ?stare=) */
  const dosOf = (id, as, tab = "general") => ({ flow: "back-office", as, hash: `#dosar/${id}/${tab}`, ready: ".e-permits-trajectory, .e-permits-dosar-profil__section" });
  /* any dossier document list (insotitoare | documente | acte): the KEYBOARD path of the row whose title contains
     `text` (no „👁 Detalii” button since no-lone-detalii-v1 — the focused row + Enter); docRow clicks the row itself
     (→ the same modal) */
  const docEye = (text, kind = "insotitoare") => async (h) => {
    const row = await h.scroll(`.e-permits-stack__item[data-dosar-detail-row^="${kind}"]`, text);
    row.focus(); row.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); await h.wait(500);
  };
  /* docRow: the whole row opens the document modal (no ⋮ on document rows since 2026-10-20) */
  const docRow = (text, kind) => async (h) => {
    const row = await h.scroll(`.e-permits-stack__item[data-dosar-detail-row^="${kind}"]`, text);
    row.click(); await h.wait(500);
  };
  const dosList = (as) => ({ flow: "back-office", as, ready: "tr[data-workplace-row], .e-permits-workplace" });
  /* US-295: the header menu / the „Redistribuie” dialog / a finished manual redistribution; the Supervisor's list */
  const redistMenu = async (h) => { await h.click(".e-permits-case-actions__trigger"); await h.find("#case-actions-menu:not([hidden])"); };
  const redistOpen = async (h) => { await redistMenu(h); await h.click("[data-case-action='redistribuie']"); await h.find("#case-action-modal.is-active [data-case-choice]"); };
  /* dist-picker-v1: „Specialist desemnat” / „Responsabil nou” = the searchable two-line list — open it, pick by id */
  const comboOpen = async (h) => { await h.click("#case-action-modal #case-specialist"); await h.find("#case-specialist-menu:not([hidden]) .e-permits-fo-caem__option"); await h.wait(250); };
  const comboPick = async (h, id) => {
    await comboOpen(h);
    const opt = await h.find(`#case-specialist-menu .e-permits-fo-caem__option[data-code="${id}"]`);
    opt.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true })); await h.wait(400);
  };
  /* US-114 Distribuirea dosarului (manuală): the header „Distribuie” → the form */
  const distOpen = async (h) => { await redistMenu(h); await h.click("[data-case-action='distribuie']"); await h.find("#case-action-modal.is-active #case-instructiuni"); await h.wait(250); };
  const redistDone = async (h) => {
    await redistOpen(h);
    await comboPick(h, "sp2");
    await h.fill("#case-motiv", "Elena Caragia este în concediu medical până la 15 august.");
    await h.click("#case-action-modal [data-case-submit]"); await h.find(".toast");
  };
  const subList = (run) => ({ flow: "back-office", as: SUP, hash: "#subdivision-cases", ready: "tr[data-workplace-row], .e-permits-workplace .e-permits-empty", run });
  /* dist-actions-v1: US-296 „Refuză dosarul” (dialog / done with a reason) · US-297 a case of Mihai Grosu moved by the
     revocation of his role · US-325 a distribution report opened from „Distribuire” */
  const refOpen = async (h) => { await redistMenu(h); await h.click("[data-case-action='refuza']"); await h.find("#case-action-modal.is-active #case-motiv"); };
  const refDone = async (h) => {
    await refOpen(h);
    await h.fill("#case-motiv", "Am fost implicată în consultanța acordată acestei companii (conflict de interese).");
    await h.click("#case-action-modal [data-case-submit]"); await h.find(".toast");
  };
  const nedistCase = (tab, extra = {}, run) => ({ flow: "back-office", as: SUP, params: { transfer: "revocare", ...extra }, hash: `#dosar/D-2026-004566/${tab}`, ready: ".e-permits-trajectory, .e-permits-dosar-profil__section", run });
  const drepOpen = (id) => async (h) => { await h.click(`[data-dist-report-row="${id}"]`); await h.find("[data-case-drawer]:not([hidden]) .e-permits-dist-report__candidates"); await h.wait(250); };
  const drepScroll = (id) => async (h) => { await drepOpen(id)(h); (await h.find("[data-case-drawer] .e-permits-dist-report__candidates")).scrollIntoView({ block: "start" }); await h.wait(200); };
  /* absences-dist-v1 (js/absences.js): US-312…316 absences · US-291 Distribuire tab · US-289 policy · US-294 team load */
  /* calendar-views-v3: „today” is the real date in the product; the demo states pin it (deterministic screenshots) */
  const PIN = (params) => ({ today: "2026-10-26", ...(params || {}) });
  const absUser = (as, user, tab, run, params) => ({ flow: "back-office", as, params: PIN(params), hash: `#utilizator/${user}/${tab}`, ready: "[data-user-profile-tabs] .tab-button.active", run: async (h) => { await h.find("[data-abs-root], [data-user-profile-panel] .e-permits-empty, [data-user-profile-panel] .e-permits-dosar-profil__section"); await h.wait(200); if (run) await run(h); } });
  const absMine = (as, tab, run) => ({ flow: "back-office", as, params: PIN(), hash: `#profilul-meu/${tab}`, ready: "#abs-my-panel [data-abs-root], #abs-my-panel .e-permits-empty", run });
  const absList = (as, run, params) => ({ flow: "back-office", as, params: PIN(params), hash: "#absente", ready: "[data-registry-kind='absente'] tr[data-workplace-row], [data-registry-kind='absente'] .e-permits-empty:not(:has(.spinner))", run });
  const absTeam = (as, run, params) => ({ flow: "back-office", as, params: PIN(params), hash: "#incarcarea-echipei", ready: "[data-registry-kind='echipa'] tr[data-workplace-row], [data-registry-kind='echipa'] .e-permits-empty:not(:has(.spinner))", run });
  const absPol = (as, tab, run, params) => ({ flow: "back-office", as, params, hash: `#distribuire/${tab}`, ready: "#abs-pol-panel > *, [data-dosar-profil-panel] .e-permits-empty", run });
  const absModal = "#case-action-modal.is-active";
  /* calendar-views-v1: the „Calendar” (timeline) view of „Absențele echipei” (+ the period: week / month) */
  const absTimeline = (scale = "") => async (h) => {
    await h.click('[data-view-switch="absente"] [data-view-value="timeline"]');
    await h.find("[data-abs-board] .e-permits-abs-tl, [data-abs-board] .e-permits-empty");
    if (scale) { await h.click(`[data-abs-board] [data-view-switch="abs-scale"] [data-view-value="${scale}"]`); await h.wait(300); }
  };
  const absAdd = async (h) => { await h.click("[data-abs-add]"); await h.find(`${absModal} #abs-type`); };
  const absFill = async (h, { type, from, to, reason } = {}) => {
    if (type) await h.choose(`${absModal} select[data-abs-field="type"]`, type);
    if (from != null) await h.fill("#abs-from", from);
    if (to != null) await h.fill("#abs-to", to);
    if (reason != null) await h.fill("#abs-reason", reason);
  };
  const absSave = async (h) => { await h.click(`${absModal} [data-abs-save]`); await h.wait(300); };
  const absRowMenu = (i = 0) => async (h) => { await h.nth("[data-abs-root] .e-permits-stack__item [data-stack-menu-trigger]", i); };
  const distEditOpen = async (h) => { await h.click("[data-abs-dist-edit]"); await h.find(`${absModal} #abs-norm`); };
  const teamMenu = (name) => async (h) => { const row = [...document.querySelectorAll("[data-registry-kind='echipa'] tr[data-workplace-row]")].find((r) => r.textContent.includes(name)); row?.scrollIntoView({ block: "center", inline: "end" }); await h.wait(200); row?.querySelector("[data-stack-menu-trigger]")?.click(); await h.wait(400); };
  /* role-context-v1 (US-82): the account menu → „Schimbă rolul” (→ the dialog, or first the unsaved-edits warning) */
  const ctxMenuItem = async (h) => { await h.click("[data-user-menu] .e-permits-shell__user-trigger"); await h.click("[data-ctx-switch-open]"); };
  const ctxOpen = async (h) => { await ctxMenuItem(h); await h.find("#ctx-switch-modal.is-active [data-ctx-card]"); await h.wait(300); };
  /* Setări: jump to a section from the section list */
  const cfgNav = (key) => async (h) => { await h.click(`[data-cfg2-nav="${key}"]`); await h.wait(500); };
  const bio = (tab, run) => svc(tab, run, BIO);
  /* Tipuri solicitări: a request type's drawer on the Avizare tab */
  const rtAviz = (id) => async (h) => { await h.click(`[data-passport-configure-rt="${id}"]`); await h.click('[data-rt-tab="avizare"]'); };
  /* Documente: open a document; a row's ⋮ action */
  /* the row (first in DOM order) — read-only rows have no button since no-lone-detalii-v1; the row opens the same drawer */
  const docOpen = (id) => async (h) => { await h.click(`[data-doc-row="${id}"], [data-doc-open="${id}"]`); await h.wait(300); };
  const docMenu = (id, action) => async (h) => {
    /* the menu item is hidden until ⋮ opens: find the row by its visible „Editează” */
    const open = await h.find(`[data-doc-open="${id}"]`);
    open.closest(".e-permits-stack__item").querySelector("[data-stack-menu-trigger]").click();
    await h.wait(300); await h.click(`[data-doc-action="${action}"][data-doc-id="${id}"]`);
  };
  /* Publicare în RAP with the whole request form (100 fields): summary + picker modal */
  const SAN = "003000118"; /* Autorizație sanitară pentru funcționare */
  const rapBig = (run) => svc("settings", async (h) => { await cfgNav("rap")(h); if (run) await run(h); }, SAN);
  const rapOpen = async (h) => { await h.click("[data-cfg-rap-open]"); };
  /* Subdiviziuni de examinare: open the picker; tick a whole raion through the search, or
     single subdivisions in the list (the clicks a person makes, without the per-click pause) */
  const subdivOpen = async (h) => { await cfgNav("exam")(h); await h.click("[data-cfg-subdiv-open]"); };
  const subdivRaion = async (h, raion) => { await h.fill("[data-cfg-subdiv-search]", raion, { leave: false }); await h.click(`[data-cfg-subdiv-group="${raion}"] [data-cfg-subdiv-all]`); };
  const subdivTick = (raion, from, to) => { for (let n = from; n <= to; n += 1) document.querySelector(`[data-cfg-subdiv-item][value="Primăria ${raion} · UAT ${String(n).padStart(2, "0")}"]`)?.click(); };
  /* the 134 of 02p2 / 02p4: own 2 + Anenii Noi 3/16 + Briceni all + Cahul UAT 05 + Orhei all +
     Soroca 12/38 + Ungheni 5/35 + mun. Chișinău all + mun. Bălți all */
  const subdivPick134 = async (h) => {
    for (const raion of ["Briceni", "Orhei", "mun. Chișinău", "mun. Bălți"]) await subdivRaion(h, raion);
    await h.fill("[data-cfg-subdiv-search]", "", { leave: false });
    subdivTick("Anenii Noi", 1, 3); subdivTick("Cahul", 5, 5); subdivTick("Soroca", 1, 12); subdivTick("Ungheni", 1, 5);
    await h.wait(300);
  };

  /* shared click paths */
  const openTax = (taxId) => async (h) => { await h.click(`[data-pay-edit="${taxId}"]`); };
  const applyOneTariff = async (h) => {
    /* „Aplică ca atare” lives in the row's ⋮ (uniform row actions, 2026-10-09) */
    (await h.find("[data-tax-configure]")).closest(".e-permits-stack__item, tr").querySelector("[data-stack-menu-trigger]").click();
    await h.wait(300);
    await h.click("[data-tax-apply]");
    await h.click("[data-service-confirm-ok]").catch(() => {});
    await h.hash(`#serviciu/${SVC}/general`);
  };
  const rowMenu = (listSelector, index = 0) => async (h) => {
    await h.find(`${listSelector} [data-stack-menu-trigger]`);
    await h.nth(`${listSelector} [data-stack-menu-trigger]`, index);
  };
  const ntplWizard = async (h) => {
    await h.click("[data-ntpl-new]");
    await h.fill("#ntpl-c-name", "Cerere suspendată — lipsă documente");
    await h.click('[data-ntpl-c-choice][data-value="copy"]');
    await h.choose('[data-ntpl-c-select="copyFrom"]');
  };
  const ntplWizardStep = (step) => async (h) => {
    await ntplWizard(h);
    await h.click("[data-ntpl-c-next]");
    if (step === 2) return;
    await h.click("[data-ntpl-c-rule-add]");
    await h.click("[data-ntpl-c-next]");
    await h.fill("#ntpl-c-subject", "Cererea {{CaseNumber}} a fost suspendată").catch(() => {});
    await h.fill("#ntpl-c-body", "Stimate {{ApplicantName}},\n\nCererea {{CaseNumber}} a fost suspendată: lipsesc documente. Le puteți încărca din Cabinetul personal.").catch(() => {});
    await h.fill("#ntpl-c-plain", "SIA GEAP: cererea {{CaseNumber}} a fost suspendată. Încărcați documentele lipsă.").catch(() => {});
    if (step === 3) return;
    await h.click("[data-ntpl-c-next]");
    if (step === 4) return;
    await h.click("[data-ntpl-c-done]");
  };
  const ntplClone = async (h) => { await h.click("[data-ntpl-clone]"); };
  /* the constructor opens from the preview's footer („Deschide constructorul”) */
  const dtplOpenNth = (index) => async (h) => { await h.nth("[data-dtpl-preview]", index); await h.click("[data-tpl-preview-builder]"); };
  const dtplBuilder = dtplOpenNth(0);
  /* unsaved-review-v1: the status in a page header (not the copy in a save bar) */
  const CHANGES_HEAD = (key) => `.e-permits-page-header [data-profile-changes="${key}"]`;
  const TOP = () => { let el = [...document.querySelectorAll(".e-permits-page-header__title")].find((x) => x.getClientRects().length); while ((el = el?.parentElement)) if (el.scrollTop) el.scrollTop = 0; window.scrollTo(0, 0); };
  const cfg2ThreeChanges = async (h) => {
    /* the section list is hidden on phones: jump only when it shows */
    const nav = async (key) => { const el = document.querySelector(`[data-cfg2-nav="${key}"]`); if (el?.getClientRects().length) { el.click(); await h.wait(500); } };
    await nav("suspension");
    await h.click('[data-cfg-switch="suspEditable"]'); await h.wait(300);
    await h.fill("#cfg-payTerm", "15"); await h.wait(200);
    await nav("deps");
    await h.click("[data-cfg2-dep-remove]"); await h.wait(300);
    TOP(); await h.wait(200);
  };
  /* US-290: the exam section (the section list is hidden on phones → scroll there) + a few overrides */
  const distNav = async (h) => { const el = document.querySelector('[data-cfg2-nav="exam"]'); if (el?.getClientRects().length) { el.click(); await h.wait(500); } else await h.scroll("#cfg2-exam"); };
  const distEdit = async (h) => {
    await distNav(h);
    await h.choose('select[data-cfg-dp="competent"]', "nu");
    await h.fill("#cfg-dp-window", "4"); await h.fill("#cfg-dp-baseHours", "10"); await h.fill("#cfg-dp-f_aviz", "2");
    await h.scroll("[data-cfg-dp-field='competent']");
  };
  const ntplTwoEdits = async (h) => {
    const subject = await h.find('[data-ntplp-text="subject"]');
    await h.fill('[data-ntplp-text="subject"]', `${subject.value} — actualizat`, { leave: false });
    await h.fill('[data-ntplp-text="plain"]', "Cererea a fost aprobată. Detalii în cabinet.", { leave: false });
    document.activeElement?.blur(); TOP(); await h.wait(200);
  };
  const dtplTwoEdits = async (h) => {
    await dtplOpenNth(1)(h);
    const surface = await h.find("[data-dtpl-surface]");
    surface.focus();
    const range = document.createRange();
    range.selectNodeContents(surface.querySelector("h1") || surface);
    range.collapse(false);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    document.execCommand("insertText", false, " MOTIVATĂ");
    await h.click('[data-dtpl-token="{{CaseNumber}}"]');
    await h.click('[data-dtpl-view="test"]');
    const json = await h.find("[data-dtpl-json]");
    await h.fill("[data-dtpl-json]", json.value.replace(/: "[^"]*"/, ': "Valoare de test 2026"'), { leave: false });
    await h.click('[data-dtpl-view="template"]');
  };

  /* Utilizatori › profil click paths */
  const usr = (tab, run) => ({ flow: "back-office", as: ADMIN, hash: `#utilizator/user-1/${tab}`, run });
  const headerMenu = async (h) => { await h.click("[data-user-profile] .e-permits-page-header__actions [data-stack-menu-trigger]"); };
  /* a toast from an in-between step is not part of the target screen */
  const clearToasts = async (h) => { document.querySelectorAll(".toast").forEach((toast) => window.GEAPToast?.dismiss?.(toast)); await h.wait(450); };
  const deactivate = async (h) => { await headerMenu(h); await h.click("[data-user-profile-status-toggle]"); await h.click("[data-service-confirm-ok]"); await h.wait(600); await clearToasts(h); };
  const editFunction = async (h) => { await h.fill("#user-geap-function", "Specialist principal", { leave: false }); };
  const rowMenu0 = async (h) => { await h.nth("[data-user-profile] .e-permits-stack__item [data-stack-menu-trigger]", 0); };
  const comboFilled = async (h) => {
    await h.click("[data-combo-add-open]");
    await h.choose('[data-combo-field="role"]', "Supervizor");
    await h.choose('[data-combo-field="authority"]', "ansp");
    await h.wait(300);
    const sub = document.querySelector('[data-combo-field="subdivision"]');
    const select = sub.tagName === "SELECT" ? sub : sub.querySelector("select");
    await h.choose('[data-combo-field="subdivision"]', [...select.options].map((o) => o.value).filter(Boolean)[1]);
  };
  /* 2026-10-24 (users-new-flow-v1) · Utilizatori › „Adaugă utilizator” drawer, step by step (Figma User Management
     board, „new user” column). The drawer re-renders on every step, so each helper waits for its own element. */
  const usrNew = (run) => ({ flow: "back-office", as: ADMIN, hash: "#users", ready: "[data-workplace-add-user]:not([hidden])", run });
  const UC = "[data-user-create]";
  const ucOpen = async (h) => { await h.click("[data-workplace-add-user]"); await h.find(`${UC} #user-create-idnp`); };
  const ucLookup = async (h, idnp) => { await h.fill(`${UC} #user-create-idnp`, idnp, { leave: false }); await h.click(`${UC} [data-user-lookup]`); };
  const ucFound = async (h) => { await ucOpen(h); await ucLookup(h, "2005003318852"); await h.find(`${UC} #user-create-functie`); };
  /* users-new-2steps-v1: step 1 „Date utilizator” (lookup + Funcția) → „Continuă” → step 2 „Atribuire roluri” */
  const ucStep2 = async (h) => {
    await ucFound(h);
    await h.fill(`${UC} #user-create-functie`, "Specialist principal", { leave: false });
    await h.click(`${UC} [data-user-create-next]`);
    await h.find(`${UC} [data-user-combinations]`);
  };
  const ucCombo = async (h) => { await ucStep2(h); await h.click(`${UC} [data-user-combination-open]`); await h.find(`${UC} #user-combo-role`); };
  const ucComboFilled = async (h) => {
    await ucCombo(h);
    await h.choose(`${UC} select[name="roleId"]`, "specialist");
    await h.choose(`${UC} select[name="authorityId"]`, "ansp");
    await h.choose(`${UC} select[name="subdivisionId"]`, "ansp-central");
  };
  const ucReady = async (h) => {
    await ucComboFilled(h);
    await h.click(`${UC} [data-user-combination-confirm]`);
    await h.find(`${UC} .e-permits-user-create__combo-card`);
  };
  const ucBlur = () => { document.activeElement?.blur?.(); };
  const twoWithdrawn = async (h) => { await h.nth("[data-perm-switch]", 0); await h.wait(300); await h.nth("[data-perm-switch]", 5); await h.wait(300); };
  const avizare = async (h) => {
    await h.click('[data-perm-group="avizare"]');
    for (const id of ["av1", "av2", "av3"]) { await h.click(`[data-perm-switch="${id}"]`); await h.wait(300); }
  };

  /* Administrare › Tarife (Figma page "BO -> Tarife") */
  const trf = (run) => ({ flow: "back-office", as: ADMIN, run: async (h) => { await h.click('[data-nav-id="tariffs"]'); if (run) await run(h); } });
  const newTariff = async (h) => { await h.click("[data-workplace-add-tariff]"); };
  /* step 1 „Detalii” filled, then Continuă → step 2 „Sumă și formulă” */
  const tariffStep2 = async (h) => { await newTariff(h); await h.fill("#tariff-name", "Taxă pe suprafață comercială"); await h.choose('[data-tariff-select="type"]', "Taxă de examinare"); await h.click("[data-tariff-next]"); };
  const editTariff = (id) => async (h) => { await h.click(`[data-tariff-edit="${id}"]`); };

  /* Șabloane de notificare (Figma page "BO -> Șabloane de notificare"): template AprobareNIAC */
  const ntpl = (tab, run) => ({ flow: "back-office", as: ADMIN, hash: `#sablon/AprobareNIAC/${tab}`, run });
  /* the Figma diff = RO subject + short text changed */
  const ntplEdit = async (h) => {
    await h.fill("#ntplp-subject-ro", "Cererea {{CaseNumber}} a fost aprobată");
    await h.fill("#ntplp-plain", "SIA GEAP: cererea {{CaseNumber}} a fost aprobată. Detalii în Cabinetul personal.");
  };
  const ntplPublishOpen = async (h) => { await ntplEdit(h); await h.click("[data-ntpl-publish]"); };
  /* the publish modal (templates and services share it): „La o dată anume” + a date */
  const pickPublishDate = async (h, iso) => {
    await h.click('[data-ntpl-publish-when="scheduled"]');
    const picker = await h.find("[data-ntpl-publish-date]");
    picker.dataset.selected = iso;
    picker.dispatchEvent(new Event("change", { bubbles: true }));
    await h.wait(450);
  };
  /* the service publishes a tariff change for 15 Oct 2026 (Programat) */
  const publishScheduled = async (h) => {
    await applyOneTariff(h);
    await h.click("[data-service-publish]");
    await pickPublishDate(h, "2026-10-15");
    await h.fill("#ntpl-publish-modal textarea", "Taxă de examinare actualizată conform HG nr. 112/2026.", { leave: false });
    await h.click("#ntpl-publish-modal .modal--footer .btn-primary");
    await h.wait(600);
    await clearToasts(h);
  };
  const ntplScheduled = async (h) => { await ntplPublishOpen(h); await pickPublishDate(h, "2026-10-15"); };

  /* Administrare › Clasificatoare (Figma page "BO -> Clasificatoare") */
  const LOCAL_ADMIN = "ansp-local-admin";
  const clf = (hash, run, as = ADMIN) => ({ flow: "back-office", as, hash, run });
  const clfProfile = (id, tab, run, as) => clf(`#clasificator/${id}/${tab}`, run, as);
  const clfNew = async (h) => { await h.click("[data-workplace-add-classifier]"); };
  const clfStep1 = async (h) => {
    await clfNew(h);
    await h.fill("#clas-c-name", "Motive de suspendare — ANSP");
    await h.choose('select[data-clas-create="familie"]');
  };
  /* US-436 / US-175 „Importă valori” (clas-imp-v1): cl-statut › Valori; fixtures in data/classifiers/import-demo
     (tools/clas-import/make-fixtures.mjs) go through the real file input → GEAPXlsx */
  const clsImp = (run, as, params) => ({ ...clfProfile("cl-statut", "valori", run, as), ...(params ? { params } : {}) });
  const clsImpOpen = async (h) => { await h.click("[data-clas-import]"); await h.wait(350); };
  const clsImpFile = async (h, file) => {
    await clsImpOpen(h);
    const input = document.querySelector("#clas-modal [data-clas-imp-file]");
    const list = new DataTransfer();
    list.items.add(file);
    input.files = list.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await h.find("#clas-modal [data-clas-imp-remove], #clas-modal .e-permits-fo-file-item.is-error");
    await h.wait(200);
  };
  const clsImpFixture = (name) => async (h) => {
    const blob = await (await fetch(`data/classifiers/import-demo/${name}`, { cache: "no-store" })).blob();
    await clsImpFile(h, new File([blob], name, { type: name.endsWith(".csv") ? "text/csv" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  };
  const clsImpThen = (name, ...steps) => async (h) => { await clsImpFixture(name)(h); for (const step of steps) { await h.click(step); await h.wait(300); } };
  const clfStep = (n) => async (h) => { await clfStep1(h); for (let i = 1; i < n; i += 1) await h.click("[data-clas-create-next]"); };
  /* a saved value edit opens the draft over the published classifier */
  const clfDraft = async (h) => {
    await h.nth("[data-clas-grid-edit]", 0);
    await h.fill("#clas-v-ro", "Depus (în așteptare)");
    await h.click("[data-clas-value-save]");
    await h.wait(500);
    await clearToasts(h);
  };

  /* post-process helpers: the EVO Cabinet page, the intent screen and the
     FOD2 wizard opened straight on a step (?pp=<type>&act=<id>) */
  const PP_FO = "e-permits-acte-permisive.html";
  /* US-25 S4: the Cabinet „Suplinire informații” link of the suspended „Terasa Nistru” request (pj-global-trader) */
  const supplementS4 = (hash, params = {}, run) => ({ page: PP_FO, flow: "full", hash, params: { solicitant: "pj-global-trader", suplinire: "GEAP-2026-009-04466", ...params }, ready: "#fo-supplement-title", run });
  /* one facet of the shared facet filter (js/facet-filter.js): desktop = its chip (→ popover); phones (≤760) = the
     icon-only „Filtre” in the search row (phone-toolbar-v2, `data-filter-all`; no facet chips) → the all-filters sheet with THAT facet's section
     open and the others folded (so a value click can only hit this facet) */
  const ffFacet = async (h, facet) => {
    if (!window.matchMedia("(max-width: 760px)").matches) {
      /* a facet behind „Mai multe” (cfg inlineMax): the menu first */
      if (!document.querySelector(`[data-filter-facet="${facet}"]`) && document.querySelector("[data-filter-more]")) { await h.click("[data-filter-more]"); await h.click(`[data-filter-more-facet="${facet}"]`); return; }
      await h.click(`[data-filter-facet="${facet}"]`); return;
    }
    const SHEET = '.e-permits-filter-sheet.is-all[aria-hidden="false"]';
    if (!document.querySelector(SHEET)) { await h.click("[data-filter-all]"); await h.find(`${SHEET} .bottom-sheet__panel`); await h.wait(400); }
    document.querySelectorAll(`${SHEET} [data-sheet-toggle][aria-expanded="true"]`).forEach((t) => { if (t.dataset.sheetToggle !== facet) t.click(); });
    const toggle = document.querySelector(`${SHEET} [data-sheet-toggle="${facet}"]`);
    if (toggle?.getAttribute("aria-expanded") !== "true") await h.click(`${SHEET} [data-sheet-toggle="${facet}"]`);
    toggle?.scrollIntoView({ block: "start" });
    await h.wait(150);
  };
  const ppCab = (run) => ({ page: "cabinet-evo/index.html", ready: "[data-cab-card]", run });
  /* an act row may sit on page 2 (12 acts since type-first-v1, 2026-10-21): page on until it is there, then scroll to it */
  const cabFind = async (h, id) => {
    for (let page = 2; !document.querySelector(`[data-cab-card="${id}"]`) && document.querySelector(`[data-cab-page="${page}"]`) && page < 6; page += 1) await h.click(`[data-cab-page="${page}"]`);
    await h.scroll(`[data-cab-card="${id}"]`);
  };
  /* the act post-process menu (js/act-row.js): the anchored dropdown item at every width (action-menu-v1 — the phone
     action sheet is gone); kept as a helper so the states read the same */
  const actMenuPick = (itemSel) => async (h) => { await h.click(itemSel); };
  /* a request header action (profile-phone-v1): the button itself, or — when the phone row moved it into the „⋯”
     (priority+) — the same action from that menu */
  const smHeadAct = async (h, action) => {
    await h.find("[data-sm-profile] [data-cab-profile-header] .e-permits-page-header__actions");
    await h.wait(300);
    const sel = `[data-sm-profile] [data-cab-profile-header] .e-permits-page-header__actions > [data-sm-action="${action}"]`;
    const own = [...document.querySelectorAll(sel)].find((el) => el.getClientRects().length);
    if (own) { await h.click(sel); return; }
    await h.click("[data-sm-profile] .cab-act-header__overflow [data-cab-menu-trigger]");
    await h.click(`#sm-header-more [data-sm-action="${action}"]`);
  };
  /* the acts list „Filtre” (js/facet-filter.js): desktop = button → bar → popover → Confirmă → Aplică;
     phones (≤760) = chip → bottom sheet → „Arată N rezultate” (the RAP helpers) */
  const cabPhone = () => window.matchMedia("(max-width: 760px)").matches;
  const cabOpen = async (h) => { if (!cabPhone()) await h.click("[data-cab-filter-toggle]"); };
  const cabPick = (facet, values) => async (h) => {
    await cabOpen(h);
    await ffFacet(h, facet);
    for (const value of values) await h.click(`[data-filter-option][value="${value}"]`);
    await h.click(cabPhone() ? "[data-sheet-apply]" : "[data-filter-confirm]");
    if (cabPhone()) await h.wait(400);
  };
  const cabCommit = async (h) => { if (!cabPhone()) await h.click("[data-filter-commit]"); };
  const ppIntent = (run) => ({ page: PP_FO, flow: "full", hash: "#intent", ready: "[data-fo-intent-act], [data-fo-intent-empty]", run });
  const ppFo = (type, act, step = 1, run) => ({
    page: PP_FO,
    flow: "full",
    params: { pp: type, act },
    hash: step === 1 ? "#request" : `#request-step-${step}`,
    ready: "body[data-fo-postprocess] [data-fo-step-panel]:not([hidden]) h1",
    run: async (h) => { await clearToasts(h); if (run) await run(h); }
  });
  /* primary request, service 09 (Figma FO · 09, columns F0–F8) */
  /* „Configurare flux” (FO test panel): pick a value, opening the panel first */
  const cfgPick = async (h, group, value) => {
    if (document.querySelector("[data-fo-testcfg-panel]")?.hidden) await h.click("[data-fo-testcfg-toggle]");
    await h.click(`[data-fo-testcfg-group='${group}'] [data-fo-testcfg-value='${value}']`);
    await h.wait(1600);
  };
  /* step 3 with an MDocs document (field 1), an uploaded PDF (field 2) and a typed step-2 answer */
  const cfgDocs = async (h) => {
    const name = document.querySelector("[data-fo-step-panel='2'] #fo-object-name");
    if (name) name.value = "Cafeneaua „La Izvor”";
    await h.click("[data-fo-step-panel='3'] [data-fo-open-doc-modal]"); await h.wait(300); await h.click("[data-fo-doc-modal-list] .e-permits-fo-lib-item"); await h.click("[data-fo-doc-modal-submit]:not(:disabled)"); await h.wait(300);
    await h.click("[data-fo-step-panel='3'] [data-fo-doc-field]:nth-of-type(2) [data-fo-open-doc-modal]"); await h.wait(300);
    await h.click('[data-fo-doc-tab="upload"]');
    const input = document.querySelector("[data-fo-doc-file-input]");
    const files = new DataTransfer();
    files.items.add(new File(["%PDF-1.4"], "planul-incaperilor-parter.pdf", { type: "application/pdf" }));
    input.files = files.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await h.wait(200); await h.click("[data-fo-doc-modal-submit]:not(:disabled)"); await h.wait(300);
  };
  /* doc-upload-v1 · a file of a given size (real bytes: the size check reads File.size) and the picker's upload path */
  const duFile = (name, mb, type = "application/pdf") => new File([new Uint8Array(Math.round(mb * 1048576))], name, { type });
  const duPick = async (h, fieldSel, file) => {
    await h.click(`[data-fo-step-panel='3'] ${fieldSel} [data-fo-open-doc-modal]`); await h.wait(300);
    const tab = document.querySelector('[data-fo-doc-tab="upload"]');
    if (tab && tab.getBoundingClientRect().height) tab.click();
    const input = document.querySelector("[data-fo-doc-file-input]");
    const files = new DataTransfer();
    files.items.add(file);
    input.files = files.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await h.wait(200); await h.click("[data-fo-doc-modal-submit]:not(:disabled)"); await h.wait(300);
  };
  /* upload-modal-v1 (2026-11-06) · the picker on „Încarcă fișier” for a field, then files picked from the device */
  const upOpen = async (h, fieldSel) => {
    await h.click(`[data-fo-step-panel='3'] ${fieldSel} [data-fo-open-doc-modal]`); await h.wait(300);
    const tab = document.querySelector('[data-fo-doc-tab="upload"]');
    if (tab && tab.getBoundingClientRect().height) { tab.click(); await h.wait(350); }
  };
  const upPick = async (h, files) => {
    const input = document.querySelector("[data-fo-doc-file-input]");
    const list = new DataTransfer();
    files.forEach((f) => list.items.add(f));
    input.files = list.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await h.wait(150);
  };
  const upDone = (h, n) => h.find(`[data-fo-doc-upload-preview] .is-uploaded[data-fo-modal-file]${n > 1 ? `:nth-of-type(${n})` : ""}`);
  const upHygiene = "[data-fo-doc-field='hygiene-certificates']";
  const upCert = (name) => duFile(name, 0.6);
  /* field 1 uploaded (after its progress) + field 3 from MDocs: both predefined → the file × (file-remove-x-v1) */
  const duAttached = async (h) => {
    await duPick(h, "[data-fo-doc-field='property-deed']", duFile("contract-locatiune.pdf", 1.8));
    await h.find("[data-fo-step-panel='3'] [data-fo-doc-field='property-deed'] [data-fo-doc]");
    await h.click("[data-fo-step-panel='3'] [data-fo-doc-field='state-registry-extract'] [data-fo-open-doc-modal]"); await h.wait(300);
    await h.click("[data-fo-doc-modal-list] .e-permits-fo-lib-item"); await h.click("[data-fo-doc-modal-submit]:not(:disabled)"); await h.wait(300);
    document.activeElement?.blur?.();
  };
  /* one „Alte documente” card, named, with an uploaded file or an MDocs document */
  const duOther = async (h, kind) => {
    await h.click("[data-fo-step-panel='3'] [data-fo-add-other-doc]"); await h.wait(300);
    await h.fill("[data-fo-step-panel='3'] [data-fo-other-doc-name]", "Certificat de conformitate");
    const field = "[data-fo-other-doc-card] [data-fo-doc-field]";
    if (kind === "mdocs") {
      await h.click(`[data-fo-step-panel='3'] ${field} [data-fo-open-doc-modal]`); await h.wait(300);
      await h.click("[data-fo-doc-modal-list] .e-permits-fo-lib-item"); await h.click("[data-fo-doc-modal-submit]:not(:disabled)"); await h.wait(300);
    } else {
      await duPick(h, field, duFile("certificat-conformitate.pdf", 0.9));
      await h.find(`[data-fo-step-panel='3'] ${field} [data-fo-doc]`);
    }
    await h.scroll("[data-fo-step-panel='3'] [data-fo-other-doc-card]");
  };
  /* other-doc-saved-v1: the card with a description too (edit look), then saved */
  const duOtherEdit = async (h) => {
    await duOther(h, "upload");
    await h.fill("[data-fo-step-panel='3'] [data-fo-other-doc-desc]", "Certificatul de conformitate a echipamentului frigorific.");
    await h.scroll("[data-fo-step-panel='3'] [data-fo-other-doc-card]");
    document.activeElement?.blur?.();
  };
  const duOtherSaved = async (h) => {
    await duOtherEdit(h);
    await h.click("[data-fo-step-panel='3'] [data-fo-other-doc-card] [data-fo-save-other-doc]"); await h.wait(200);
    await h.scroll("[data-fo-step-panel='3'] [data-fo-other-doc-card]");
    document.activeElement?.blur?.();
  };
  const foReq = (step, params = {}, run) => ({
    page: PP_FO, flow: "full", params,
    hash: step === 1 ? "#request" : `#request-step-${step}`,
    ready: "[data-fo-step-panel]:not([hidden]) h1",
    run: async (h) => { await clearToasts(h); if (run) await run(h); }
  });
  /* EVO Cabinet › Solicitările mele (sm-) and the catalog (cat-): one page, ?view=… ;
     ?as=<subject> = perspective, other params = returns from FOD2 / MPay and error demos */
  const CAB = "cabinet-evo/index.html";
  const SM_READY = "[data-sm-card], [data-sm-profile], .cab-state";
  const sm = (run, params = {}, hash = "") => ({ page: CAB, params: { view: "solicitari", ...params }, hash, ready: SM_READY, run });
  const smDosar = (id, run, params = {}) => sm(run, params, `#dosar/${id}`);
  /* a request row may sit on page 2+ (19 requests since 2026-10-20): page on until it is there, then scroll to it */
  const smFind = async (h, id) => {
    for (let page = 2; !document.querySelector(`[data-sm-card="${id}"]`) && document.querySelector(`[data-sm-page="${page}"]`) && page < 6; page += 1) await h.click(`[data-sm-page="${page}"]`);
    await h.scroll(`[data-sm-card="${id}"]`);
  };
  /* phones: open the sort sheet, pick a key and optionally an order (radio rows) — no „Aplică” */
  const smSortSheet = (key, order) => async (h) => {
    await h.click(".cab-sort__trigger"); await h.wait(350);
    await h.click(`.e-permits-sort-sheet__key:has(input[name="geap-sort-sheet-key"][value="${key}"])`);
    if (order) await h.click(`.e-permits-sort-sheet__key:has(input[name="geap-sort-sheet-order"][value="${order}"])`);
    document.activeElement?.blur?.(); /* a tap leaves no focus ring (the demo's programmatic click would) */
  };
  /* a row whose only action is „Detalii” has no trigger at all (no-lone-detalii-v1) → the state shows the plain card */
  /* EVO header (evo-header-v1): phones open ☰, desktop the visible Servicii / Meniu trigger */
  const evoPhone = () => window.matchMedia("(max-width: 760px)").matches;
  const evoMenu = async (h) => {
    if (evoPhone()) { await h.click(".evo-header [data-evo-panel-open]"); await h.find(".evo-header__panel:not([hidden])"); return; }
    const compact = window.matchMedia("(max-width: 1100px)").matches;
    await h.click(`.evo-header [data-evo-mega-trigger="${compact ? "meniu" : "servicii"}"]`);
    await h.find(".evo-header__mega:not([hidden])");
  };
  const smMenu = (id) => async (h) => { await smFind(h, id); const sel = `[data-sm-card="${id}"] [data-cab-menu-trigger]`; if (document.querySelector(sel)) await h.click(sel); };
  const ntAt = (kind) => ({ page: CAB, params: { view: "notificari" }, ready: ".nt-item, .cab-state", run: async (h) => { await h.scroll(`[data-nt-kind="${kind}"]`); } });
  /* „Filtre” (US-158 AC-04 / 05) = the shared facet filter: desktop toggle → chip → option → Confirmă → Aplică;
     phones chip → sheet → „Arată N rezultate” */
  const smPhone = () => window.matchMedia("(max-width: 760px)").matches;
  /* apply the first N checklist values across the facets (date facets skipped), then close the bar (desktop) — so the
     „Filtre” trigger shows its active look on its own (filter-chip-v1) */
  const smPickMany = (n) => async (h) => {
    let left = n;
    const tick = async (sel) => { for (const box of [...document.querySelectorAll(sel)]) { if (left <= 0) break; if (box.type === "checkbox" && !box.checked) { box.click(); left -= 1; await h.wait(40); } } };
    if (smPhone()) {
      const SHEET = '.e-permits-filter-sheet.is-all[aria-hidden="false"]';
      await h.click("[data-filter-all]"); await h.find(`${SHEET} .bottom-sheet__panel`); await h.wait(400);
      for (const t of [...document.querySelectorAll(`${SHEET} [data-sheet-toggle]`)]) {
        if (left <= 0) break;
        if (t.getAttribute("aria-expanded") !== "true") { t.click(); await h.wait(250); }
        await tick(`${SHEET} [data-filter-option][data-sheet-facet="${t.dataset.sheetToggle}"]`);
      }
      await h.click("[data-sheet-apply]"); await h.wait(400); return;
    }
    if (document.querySelector("[data-sm-filters]")?.hidden) await h.click("[data-sm-filter-toggle]");
    for (const key of [...document.querySelectorAll("[data-sm-filters] [data-filter-facet]")].map((c) => c.dataset.filterFacet)) {
      if (left <= 0) break;
      await h.click(`[data-sm-filters] [data-filter-facet="${key}"]`); await h.wait(250);
      if (document.querySelector(".e-permits-workplace__filter-pop [data-filter-date-preset]")) { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await h.wait(200); continue; }
      await tick(".e-permits-workplace__filter-pop [data-filter-option]");
      await h.click("[data-filter-confirm]"); await h.wait(200);
    }
    await h.click("[data-filter-commit]"); await h.wait(300);
    await h.click("[data-sm-filter-toggle]"); await h.wait(200);
    document.activeElement?.blur();
  };
  const smPick = (facet, values) => async (h) => {
    if (!smPhone() && document.querySelector("[data-sm-filters]")?.hidden) await h.click("[data-sm-filter-toggle]");
    await ffFacet(h, facet);
    for (const value of values) await h.click(`[data-filter-option]${value.endsWith("*") ? `[value^="${value.slice(0, -1)}"]` : `[value="${value}"]`}`);
    await h.click(smPhone() ? "[data-sheet-apply]" : "[data-filter-confirm]");
    if (smPhone()) await h.wait(400); else await h.click("[data-filter-commit]");
  };
  /* the facet filter's date range facet (js/facet-filter.js, 2026-10-20) on any page: open the facet (desktop: the
     toolbar toggle if the bar is closed → chip → popover; phones: chip → sheet), tick a preset or „Interval
     personalizat” + De la / Până la, then Confirmă → „Aplică filtrele” (desktop, unless commit: false) / „Arată”
     (phones). `stay` leaves the popover / sheet open. */
  const ffPhone = () => window.matchMedia("(max-width: 760px)").matches;
  const ffDay = async (h, facet, part, iso) => {
    const input = await h.find(`[data-filter-date-input="${facet}"][data-filter-date-part="${part}"]`);
    const [y, m, d] = iso.split("-");
    input.closest("[data-date-picker]").dataset.selected = iso;
    input.value = `${d}/${m}/${y}`;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await h.wait(200);
  };
  const ffDate = (toggle, facet, { preset = "", from = "", to = "", stay = false, commit = true } = {}) => async (h) => {
    const phone = ffPhone();
    const shown = () => [...document.querySelectorAll(`[data-filter-facet="${facet}"]`)].some((el) => el.getClientRects().length);
    if (!phone && !shown()) await h.click(toggle);
    await ffFacet(h, facet);
    if (preset || from || to) await h.click(`[data-filter-date-preset="${facet}"][value="${preset || "interval"}"]`);
    if (from) await ffDay(h, facet, "from", from);
    if (to) await ffDay(h, facet, "to", to);
    if (stay) return;
    await h.click(phone ? "[data-sheet-apply]" : "[data-filter-confirm]");
    if (phone) { await h.wait(400); return; }
    const apply = [...document.querySelectorAll("[data-filter-commit]")].find((el) => el.getClientRects().length);
    if (commit && apply) await h.click("[data-filter-commit]");
  };
  const smDateFacet = (facet, opts) => ffDate("[data-sm-filter-toggle]", facet, opts);
  const cat = (run, params = {}, hash = "") => ({ page: CAB, params: { view: "catalog", ...params }, hash, ready: "[data-cat-card], [data-cat-service], .cab-state", run });
  /* EVO Cabinet v2 (behind ?shell=2) · „Elemente de bază” — the Foundations demo page (cab2-foundations.js) */
  const cab2F = (f, params = {}) => ({ page: CAB, params: { shell: "2", view: "foundations", f, ...params }, ready: "[data-cab2-f-ready]" });
  /* EVO Cabinet v2 · Batch 2 · the shell (cab2-shell.js): ?as= context, ?s= section, ?atentie=1, ?entitati=multe */
  /* S1 (cab2-s1-v1): the new Cabinet has its own page, cabinet-evo/v2.html (isolated from the current one) */
  const CAB2 = "cabinet-evo/v2.html";
  const cab2S = (params = {}, run, hash = "") => ({ page: CAB2, params, hash, ready: "[data-cab2-ready]", run });
  /* the identity block on top of the menu opens „Pentru cine acționezi?” (desktop); phones: Meniu → the sheet */
  /* the header switcher opened from the Acasă identity hero's „Schimbă” (cab2-hero-v1: the identity left the menu) */
  /* „Schimbă” left the hero (2026-11-18): the switcher opens from the header avatar (= cab2Switch) */
  const cab2Identity = async (h) => { await h.click("[data-fo-avatar-trigger]"); await h.wait(500); };
  const cab2Sheet = async (h) => { if (cab2Phone()) { await h.click("[data-cab2-menu-open]"); await h.wait(500); } };
  const cab2Phone = () => window.matchMedia("(max-width: 760px)").matches;
  /* the header bell opens the „Notificări” panel (cab2-notes-panel-v1); the read state starts clean */
  const cab2Notes = async (h) => {
    try { sessionStorage.removeItem("cab2-notes-read"); } catch (error) { /* private mode */ }
    [...document.querySelectorAll("a[data-evo-notifications]")].find((el) => el.getClientRects().length)?.click();
    await h.wait(700);
  };
  const cab2Switch = async (h) => { await h.click("[data-fo-avatar-trigger]"); await h.wait(500); };
  /* the hero pen „Schimbă fotografia” → the photo dialog (+ a step inside it) */
  const cab2Photo = (then) => async (h) => { await h.click("[data-cab2-hero] [data-cab2-photo-open]"); await h.wait(400); if (then) await then(h); };
  /* the search: the header field on desktop, the search sheet on phones */
  const cab2Search = (query) => async (h) => {
    if (cab2Phone()) { await h.click("[data-evo-search-trigger]"); await h.wait(500); }
    const input = [...document.querySelectorAll("[data-cab2-search-input]")].find((el) => el.getClientRects().length);
    input.focus();
    if (query) { input.value = query; input.dispatchEvent(new Event("input", { bubbles: true })); }
    await h.wait(300);
  };

  const ppReason = (value) => async (h) => {
    await h.click("[data-fo-step-panel='2'] [data-fo-pp-select='pp-reason'] .e-permits-fo-select__button");
    await h.click(".e-permits-fo-select__option", value);
  };

  /* eKYC (ek-): the console on the permits shell, the login on bo-login.html */
  const EK_ADMIN = "ekyc-admin";
  const ek = (hash, run, extra = {}) => ({ flow: "ekyc", as: EK_ADMIN, hash, ready: ".e-permits-ekyc-page:not([hidden]), tr[data-workplace-row], .e-permits-empty-cell, .e-permits-dosar-profil:not([hidden]) .e-permits-dosar-profil__section", run, ...extra });
  const ekList = (hash, run) => ek(hash, run, { ready: "tr[data-workplace-row]" });
  const ekSes = (id, tab = "general", run) => ek(`#sesiune/${id}/${tab}`, run, { ready: "[data-ekyc-tab], .e-permits-dosar-profil .e-permits-empty" });
  /* batch 2 (2026-10-13): roles + the review screen #revizie/<id>/<tab> */
  const EK_OP = "ekyc-operator";
  const EK_SUP = "ekyc-supervisor";
  const EK_AUD = "ekyc-auditor";
  const ekAs = (as, hash, run, extra = {}) => ek(hash, run, { as, ...extra });
  const ekQueue = (as, hash, run, extra = {}) => ek(hash, run, { as, ready: "tr[data-workplace-row]", ...extra });
  const ekRev = (as, id, tab = "revizie", run, extra = {}) => ek(`#revizie/${id}/${tab}`, run, { as, ready: "[data-ekyc-tab], .e-permits-dosar-profil .e-permits-empty", ...extra });
  const ekAud = (id, tab = "general", run) => ek(`#sesiune/${id}/${tab}`, run, { as: EK_AUD, ready: "[data-ekyc-tab], .e-permits-dosar-profil .e-permits-empty" });
  /* „Filtrare avansată” = the shared facet filter of the BO Dosare (js/facet-filter.js): desktop = button →
     bar → chip popover → Confirmă → „Aplică filtrele”; phones (≤760, every list since phone-toolbar-v2)
     = the icon-only „Filtre” in the search row → bottom sheet → „Arată N rezultate” (the Cabinet / RAP helpers). A value is
     a string (exact option value) or a number (nth visible option). */
  const ekPhone = () => window.matchMedia("(max-width: 760px)").matches;
  const ekFilterOpen = async (h) => { if (!ekPhone() && document.querySelector("[data-workplace-filters]")?.hidden) await h.click("[data-workplace-filter-toggle]"); };
  const ekFacet = (facet) => async (h) => { await ekFilterOpen(h); await ffFacet(h, facet); };
  const ekTick = async (h, values) => { for (const v of values) { if (typeof v === "number") await h.nth("[data-filter-option]", v); else await h.click(`[data-filter-option][value="${v}"]`); } };
  const ekPick = (facet, values) => async (h) => { await ekFacet(facet)(h); await ekTick(h, values); await h.click(ekPhone() ? "[data-sheet-apply]" : "[data-filter-confirm]"); if (ekPhone()) await h.wait(400); };
  const ekCommit = async (h) => { if (!ekPhone()) await h.click("[data-filter-commit]"); };
  const ekDecide = (decision, reason, text) => async (h) => {
    await h.click(`[data-ekyc-decide="${decision}"]`);
    if (reason) await h.choose('[data-ekyc-field="reason"]', reason);
    if (text) await h.fill("#ekyc-f-text", text);
    await h.click("[data-ekyc-decide-submit]");
  };
  /* batch 3 (Configurare + Administrare, js/ekyc-config.js): detail pages, Setări-style page forms */
  const ekDet = (hash, run, extra = {}) => ek(hash, run, { ready: "[data-ekcfg-tab], .e-permits-dosar-profil .e-permits-empty", ...extra });
  const ekPage = (hash, run, extra = {}) => ek(hash, run, { ready: "[data-ekcfg-page]", ...extra });
  const ekRow = (attr, id) => async (h) => { await h.click(`tr[data-workplace-row="${id}"] [data-stack-menu-trigger]`); await h.click(`[data-ekcfg="${attr}"][data-id="${id}"]`); };
  const ekCert = (name) => async (h) => {
    await h.click('[data-workplace-add-product]');
    await h.find("[data-ekcfg-drawer] [data-ekcfg-file-pick]");
    const input = document.querySelector("[data-ekcfg-file]");
    const dt = new DataTransfer();
    dt.items.add(new File(["-----BEGIN CERTIFICATE-----"], name, { type: "application/x-pem-file" }));
    input.files = dt.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await h.wait(400);
  };
  const ekLogin = (params = {}) => ({ page: "bo-login.html", params: { product: "ekyc", ...params }, ready: "[data-bo-login] h1" });

  window.GEAP_DEMO_STATES = {
    /* ---- Utilizatori › profil (Figma page "BO -> Utilizatori") ---- */
    "usr-01": { flow: "back-office", as: ADMIN, hash: "#utilizator/user-1/general" },
    "usr-02": { flow: "back-office", as: ADMIN, hash: "#utilizator/user-1/roles" },
    "usr-03": { flow: "back-office", as: ADMIN, hash: "#utilizator/user-1/permissions" },
    "usr-04": { flow: "back-office", as: ADMIN, hash: "#utilizator/user-1/delegations" },
    "usr-05": { flow: "back-office", as: ADMIN, hash: "#utilizator/user-1/events" },
    "usr-01a": { flow: "back-office", as: ADMIN, hash: "#utilizator/user-1/general", run: async (h) => { await h.fill("#user-geap-function", "Specialist principal", { leave: false }); } },

    /* ---- absences-dist-v1: Absențe (US-312…316), Distribuire (US-291), politica (US-289), încărcarea echipei (US-294) ---- */
    /* US-313: the profile tab (Mihai Grosu: one past + two planned absences), empty, own profile, hidden / no rights, sort */
    "abs-01": absUser(ADMIN, "user-1", "absences"),
    "abs-01a": absUser(ADMIN, "user-2", "absences"),
    "abs-01b": absMine(SPEC, "absente"),
    "abs-01c": absUser(SPEC, "user-1", "general"),
    "abs-01d": absUser(SUP, "user-3", "absences"),
    "abs-01e": absUser(ADMIN, "user-1", "absences", async (h) => { await h.click("[data-abs-root] [data-abs-sort-trigger]"); }),
    "abs-01f": absUser(ADMIN, "user-1", "absences", async (h) => { await h.click("[data-abs-root] [data-abs-sort-trigger]"); if (window.matchMedia("(max-width: 760px)").matches) { await h.wait(350); await h.click('.e-permits-sort-sheet__key:has(input[name="geap-sort-sheet-key"][value="to"])'); await h.click("[data-sort-sheet-apply]"); await h.wait(400); return; } await h.click('[data-abs-sort-key="to"]'); }),
    "abs-01g": absUser(LOCAL, "user-1", "absences"),
    "abs-01h": absUser(SUP, "user-4", "absences"),
    /* US-314: add — empty, required errors, end before start, overlap, reason > 500, saved + open-dossiers alert, failure */
    "abs-02": absUser(ADMIN, "user-1", "absences", absAdd),
    "abs-02a": absUser(ADMIN, "user-1", "absences", async (h) => { await absAdd(h); await absSave(h); }),
    "abs-02b": absUser(ADMIN, "user-1", "absences", async (h) => { await absAdd(h); await absFill(h, { type: "Concediu anual", from: "15/07/2026", to: "10/07/2026" }); await absSave(h); }),
    "abs-02c": absUser(ADMIN, "user-1", "absences", async (h) => { await absAdd(h); await absFill(h, { type: "Concediu medical", from: "22/06/2026", to: "26/06/2026" }); await absSave(h); }),
    "abs-02d": absUser(ADMIN, "user-1", "absences", async (h) => { await absAdd(h); await absFill(h, { type: "Delegație", from: "03/09/2026", to: "04/09/2026", reason: "Instruire. ".repeat(52) }); await absSave(h); }),
    "abs-02e": absUser(ADMIN, "user-1", "absences", async (h) => { await absAdd(h); await absFill(h, { type: "Concediu medical", from: "26/10/2026", to: "30/10/2026", reason: "Certificat de concediu medical nr. 5120." }); await absSave(h); await h.find("#abs-open-cases"); }),
    "abs-02f": absUser(SUP, "user-1", "absences", async (h) => { await absAdd(h); await absFill(h, { type: "Concediu medical", from: "26/10/2026", to: "30/10/2026" }); await absSave(h); await h.find("#abs-open-cases"); }),
    "abs-02g": absUser(ADMIN, "user-1", "absences", async (h) => { await absAdd(h); await absFill(h, { type: "Concediu anual", from: "01/09/2026", to: "04/09/2026" }); await absSave(h); await h.find(".toast"); }, { absente: "eroare" }),
    "abs-02h": absUser(ADMIN, "user-1", "absences", async (h) => { await absAdd(h); await absFill(h, { type: "Concediu anual" }); await h.click(`${absModal} [aria-controls="abs-from-panel"]`); }),
    "abs-02i": absMine(SPEC, "absente", async (h) => { await absAdd(h); await absFill(h, { type: "Delegație", from: "15/09/2026", to: "16/09/2026", reason: "Seminar regional." }); await absSave(h); await h.find(".toast"); }),
    "abs-02j": absUser(ADMIN, "user-1", "absences", async (h) => { await absAdd(h); await absFill(h, { type: "Delegație", from: "12/01/2027", to: "14/01/2027", reason: "Instruire." }); await absSave(h); await h.find(".toast"); await h.click("[data-user-profile-tabs] .tab-button", "Jurnal"); await h.wait(300); }),
    /* US-315: edit — prefilled, ended early, overlap, saved */
    "abs-03": absUser(ADMIN, "user-1", "absences", async (h) => { await h.click("[data-abs-root] [data-abs-edit]"); await h.find(`${absModal} #abs-type`); }),
    "abs-03a": absUser(ADMIN, "user-1", "absences", async (h) => { await h.click('[data-abs-root] [data-abs-edit="abs-02"]'); await absFill(h, { to: "10/11/2026" }); await absSave(h); await h.find(".toast"); }),
    "abs-03b": absUser(ADMIN, "user-1", "absences", async (h) => { await h.click("[data-abs-root] [data-abs-edit]"); await absFill(h, { from: "18/07/2026" }); await absSave(h); }),
    "abs-03c": absUser(ADMIN, "user-1", "absences", async (h) => { await h.click("[data-abs-root] [data-abs-edit]"); await absFill(h, { to: "10/12/2026" }); await h.click(`${absModal} [data-case-close]`); await h.wait(400); }),
    "abs-03d": absUser(ADMIN, "user-1", "absences", async (h) => { await h.click('[data-abs-root] [data-abs-edit="abs-02"]'); await absFill(h, { to: "10/11/2026" }); await absSave(h); await h.find(".toast"); }, { absente: "eroare" }),
    /* US-316: delete — ⋮ open, confirm, deleted, failure */
    "abs-04": absUser(ADMIN, "user-1", "absences", absRowMenu(0)),
    "abs-04a": absUser(ADMIN, "user-1", "absences", async (h) => { await absRowMenu(0)(h); await h.click("[data-abs-root] [data-abs-delete]"); await h.find("#service-confirm-modal.is-active"); }),
    "abs-04b": absUser(ADMIN, "user-1", "absences", async (h) => { await absRowMenu(0)(h); await h.click("[data-abs-root] [data-abs-delete]"); await h.click("#service-confirm-modal [data-service-confirm-ok]"); await h.find(".toast"); }),
    "abs-04c": absUser(ADMIN, "user-1", "absences", async (h) => { await absRowMenu(0)(h); await h.click("[data-abs-root] [data-abs-delete]"); await h.click("#service-confirm-modal [data-service-confirm-ok]"); await h.find(".toast"); }, { absente: "eroare" }),
    "abs-04d": absUser(ADMIN, "user-1", "absences", async (h) => { await absRowMenu(0)(h); await h.click("[data-abs-root] [data-abs-delete]"); await h.click("#service-confirm-modal [data-close]", "Anulează"); await h.wait(400); }),
    /* US-312: the list — Supervisor (current + future), no hits, past, Local / Central Admin, row edit, add from the list, no rights */
    "abs-05": absList(SUP),
    "abs-05a": absList(SUP, async (h) => { await h.fill("[data-workplace-search]", "Popescu", { leave: false }); }),
    "abs-05b": absList(SUP, async (h) => { await h.click('[data-workplace-tab="trecute"]'); }),
    "abs-05o": absList(SUP, async (h) => { await h.fill("[data-workplace-search]", "zzzz", { leave: false }); }),
    "abs-05c": absList(LOCAL),
    "abs-05d": absList(ADMIN),
    "abs-05e": absList(SUP, async (h) => { await h.nth("[data-registry-kind='absente'] [data-abs-edit]", 0); await h.find(`${absModal} #abs-type`); }),
    "abs-05f": absList(SPEC),
    "abs-05g": absList(SUP, async (h) => { await h.click('[data-workplace-add-product="abs-new"]'); await h.find(`${absModal} #abs-person`); }),
    "abs-05h": absList(SUP, async (h) => { await h.click('[data-workplace-add-product="abs-new"]'); await h.choose(`${absModal} select[data-abs-field="person"]`, "sp3"); await absFill(h, { type: "Concediu anual", from: "20/07/2026", to: "31/07/2026" }); await absSave(h); await h.find(".toast"); }),
    "abs-05i": absList(ADMIN, async (h) => { await h.nth("[data-registry-kind='absente'] [data-stack-menu-trigger]", 0); }),
    "abs-05j": absList(SUP, async (h) => { await ekFacet("from")(h); await h.wait(400); }),
    "abs-05k": absList(LOCAL, async (h) => { await ekFacet("subdiviziune")(h); await h.wait(400); }),
    "abs-05l": absList(SUP, async (h) => { await h.click('[data-registry-kind="absente"] [data-workplace-sort="utilizator"]'); await h.wait(300); }),
    "abs-05m": absList(SUP, async (h) => { await h.click('[data-registry-kind="absente"] [data-workplace-sort="to"]'); await h.wait(300); }),
    "abs-05n": absList(SUP, async (h) => { await h.click("[data-workplace-export]"); await h.find(".toast"); }),
    /* calendar-views-v1 — the absences „Calendar” view (timeline; proposal beyond US-312; the list stays the default): month · week · bar tooltip ·
       bar → „Modifică absența” · search · Filtre · next month · phone */
    "abs-06": absList(SUP, absTimeline()),
    "abs-06a": absList(SUP, absTimeline("week")),
    "abs-06b": absList(SUP, async (h) => { await absTimeline()(h); await h.hover("[data-abs-board] .e-permits-abs-tl__item--warning"); }),
    "abs-06c": absList(SUP, async (h) => { await absTimeline("month")(h); await h.click("[data-abs-board] .e-permits-abs-tl__item--warning"); await h.find(`${absModal} #abs-type`); }),
    "abs-06d": absList(SUP, async (h) => { await absTimeline()(h); await h.fill("[data-workplace-search]", "Grosu", { leave: false }); await h.wait(500); }),
    "abs-06e": absList(SUP, async (h) => { window.GEAPShellApi.setRegistryFilters("absente", { tip: ["Concediu medical"] }); document.querySelector('[data-nav-item][data-nav-id="absente"]').click(); await h.wait(700); await absTimeline()(h); }),
    "abs-06f": absList(SUP, async (h) => { await absTimeline()(h); await h.click('[data-abs-board] [data-abs-tl-step="1"]'); await h.wait(300); }),
    "abs-06g": absList(SUP, absTimeline("month")),
    /* calendar-views-v2: the timeline for the administrators too (their list's scope; subdivision under the name) */
    "abs-06h": absList(ADMIN, absTimeline("month")),
    "abs-06i": absList(LOCAL, absTimeline("month")),
    /* US-291: Distribuire — read, edit, validation, competences, saved, own read-only, no rights */
    "dset-01": absUser(ADMIN, "user-2", "distribution"),
    "dset-01a": absUser(ADMIN, "user-1", "distribution"),
    "dset-02": absUser(ADMIN, "user-2", "distribution", distEditOpen),
    "dset-02a": absUser(ADMIN, "user-2", "distribution", async (h) => { await distEditOpen(h); await h.fill("#abs-norm", "120"); await h.click(`${absModal} [data-abs-dist-save]`); }),
    "dset-02b": absUser(ADMIN, "user-2", "distribution", async (h) => { await distEditOpen(h); await h.fill("#abs-norm", "60"); await h.fill("#abs-norm-reason", ""); await h.click(`${absModal} [data-abs-dist-save]`); }),
    "dset-02c": absUser(ADMIN, "user-2", "distribution", async (h) => { await distEditOpen(h); await h.click(`${absModal} [data-abs-comp-add]`); await h.choose(`${absModal} select[data-abs-comp-field="service"][data-abs-comp-i="2"]`, "Autorizație sanitară de funcționare"); await h.click(`${absModal} [data-abs-dist-save]`); }),
    "dset-02e": absUser(ADMIN, "user-2", "distribution", async (h) => { await distEditOpen(h); await h.click(`${absModal} [data-abs-rt-select="0"] [data-abs-rt-button]`); await h.wait(250); }),
    "dset-02f": absUser(ADMIN, "user-2", "distribution", async (h) => { await distEditOpen(h); await h.click(`${absModal} [data-abs-rt-select="0"] [data-abs-rt-button]`); await h.click(`${absModal} [data-abs-rt-select="0"] [data-abs-rt-option="Eliberare"]`); await h.click(`${absModal} [data-abs-rt-select="0"] [data-abs-rt-option="Prelungire"]`); await h.click(`${absModal} .e-permits-user-create__section-title`); await h.wait(250); }),
    "dset-02g": absUser(ADMIN, "user-2", "distribution", async (h) => { await distEditOpen(h); await h.click(`${absModal} [data-abs-rt-select="0"] [data-abs-rt-button]`); await h.click(`${absModal} [data-abs-rt-select="0"] [data-abs-rt-option="Eliberare"]`); await h.click(`${absModal} [data-abs-rt-select="0"] [data-abs-rt-option="Prelungire"]`); await h.click(`${absModal} [data-abs-rt-select="0"] [data-abs-rt-option="Reperfectare"]`); await h.click(`${absModal} .e-permits-user-create__section-title`); await h.wait(250); }),
    "dset-02d": absUser(ADMIN, "user-2", "distribution", async (h) => { await distEditOpen(h); await h.fill("#abs-norm", "100"); await h.click(`${absModal} [data-abs-comp-remove="1"]`); await h.click(`${absModal} [data-abs-dist-save]`); await h.find(".toast"); }),
    "dset-03": absMine(SPEC, "distribuire"),
    "dset-04": absUser(SUP, "user-3", "distribution"),
    "dset-05": absUser(ADMIN, "user-2", "events", null),
    /* US-289: the policy — GEAP, GEAP + request type, authority, validation, unsaved, saved, effective, Local / Supervisor, journal, no rights */
    "pol-01": absPol(ADMIN, "parametri"),
    "pol-01a": absPol(ADMIN, "parametri", async (h) => { await h.choose("select[data-abs-pol-rt]", "Duplicat"); }),
    "pol-02": absPol(ADMIN, "parametri", async (h) => { await h.click('[data-abs-pol-level="aut"]'); }),
    "pol-02a": absPol(ADMIN, "parametri", async (h) => { await h.click('[data-abs-pol-level="aut"]'); await h.fill("#abs-pol-window", "0"); await h.click("[data-abs-pol-save]"); }),
    "pol-02b": absPol(ADMIN, "parametri", async (h) => { await h.click('[data-abs-pol-level="aut"]'); await h.fill("#abs-pol-maxLoad", "120"); await h.fill("#abs-pol-f_doc", "0,5"); }),
    "pol-02c": absPol(ADMIN, "parametri", async (h) => { await h.click('[data-abs-pol-level="aut"]'); await h.fill("#abs-pol-maxLoad", "120"); await h.click("[data-abs-pol-save]"); await h.find(".toast"); await h.click('[data-abs-pol-tab="jurnal"]'); }),
    "pol-03": absPol(ADMIN, "efectiva"),
    "pol-03a": absPol(ADMIN, "efectiva", async (h) => { await h.choose("select[data-abs-eff-rt]", "Emitere duplicat"); }),
    "pol-04": absPol(LOCAL, "parametri", async (h) => { await h.click('[data-abs-pol-level="geap"]'); }),
    "pol-04a": absPol(LOCAL, "parametri", async (h) => { await h.click('[data-abs-pol-level="aut"]'); }),
    "pol-04b": absPol(SUP, "efectiva"),
    "pol-05": absPol(ADMIN, "jurnal"),
    "pol-06": absPol(SPEC, "parametri"),
    /* US-294: Încărcarea echipei — the team, an absent specialist's menu, his cases (AC-09), bulk redistribution (AC-11), no rights */
    "team-01": absTeam(SUP),
    "team-01a": absTeam(SUP, teamMenu("Tamara Bragagiu")),
    "team-01b": absTeam(SUP, async (h) => { await h.hover("[data-registry-kind='echipa'] [data-tooltip-text]"); }),
    "team-02": absTeam(SUP, async (h) => { await teamMenu("Stela Bradu")(h); await h.click("[data-abs-team-cases]"); await h.find("tr[data-workplace-row]"); }),
    "team-03": absTeam(SUP, async (h) => { await teamMenu("Tamara Bragagiu")(h); await h.click("[data-abs-team-redistribute]"); await h.find(`${absModal} [data-case-choice]`); }),
    "team-04": absTeam(ADMIN),
    "usr-02a": { flow: "back-office", as: ADMIN, hash: "#utilizator/user-1/roles", run: async (h) => { await h.click("[data-combo-add-open]"); } },
    "usr-02b": { flow: "back-office", as: ADMIN, hash: "#utilizator/user-1/roles", run: async (h) => { await h.click("[data-combo-add-open]"); await h.click("[data-user-combo-save]"); } },
    "usr-03a": { flow: "back-office", as: ADMIN, hash: "#utilizator/user-1/permissions", run: async (h) => { await h.nth("[data-perm-switch]", 0); await h.wait(300); await h.nth("[data-perm-switch]", 5); } },
    "usr-03b": { flow: "back-office", as: ADMIN, hash: "#utilizator/user-1/permissions", run: async (h) => { await h.fill("[data-perm-search]", "aviz", { leave: false }); } },
    "usr-03c": { flow: "back-office", as: ADMIN, hash: "#utilizator/user-1/permissions", run: async (h) => {
      await h.click('[data-perm-group="avizare"]');
      await h.click('[data-perm-switch="av1"]'); await h.wait(300);
      await h.click('[data-perm-switch="av2"]'); await h.wait(300);
      await h.click('[data-perm-switch="av3"]'); await h.wait(300);
    } },
    "usr-03d": { flow: "back-office", as: ADMIN, hash: "#utilizator/user-1/permissions", run: async (h) => {
      await h.click('[data-perm-group="avizare"]');
      await h.click('[data-perm-switch="av1"]'); await h.wait(300);
      await h.click('[data-perm-switch="av2"]'); await h.wait(300);
      await h.click('[data-perm-switch="av3"]'); await h.wait(300);
      await h.click("[data-user-profile] [data-profile-changes]");
    } },
    "rol-00": { flow: "back-office", as: ADMIN, hash: "#rol/rol-specialist/general" },
    "rol-01b": { flow: "back-office", as: ADMIN, hash: "#rol/rol-specialist/permissions", run: async (h) => { await h.nth("[data-perm-switch]", 1); await h.wait(300); await h.click("[data-role-profile] [data-profile-changes]"); } },
    "rol-01": { flow: "back-office", as: ADMIN, hash: "#rol/rol-specialist/permissions" },
    "rol-01a": { flow: "back-office", as: ADMIN, hash: "#rol/rol-specialist/permissions", run: async (h) => { await h.nth("[data-perm-switch]", 1); } },
    "usr-02c": { flow: "back-office", as: ADMIN, hash: "#utilizator/user-1/roles", run: async (h) => { await h.nth("[data-passport-body] [data-stack-menu-trigger], [data-user-profile-panel] [data-stack-menu-trigger]", 0); } },

    /* the rest of the Figma Users / Roles blocks — id = usr-<block code> (U03b → usr-u03b) */
    "usr-u03b": usr("general", headerMenu),
    "usr-u03c": usr("general", async (h) => { await headerMenu(h); await h.click("[data-user-profile-status-toggle]"); }),
    "usr-u03d": usr("general", async (h) => { await deactivate(h); await headerMenu(h); }),
    "usr-u03e": usr("general", async (h) => { await deactivate(h); await headerMenu(h); await h.click("[data-user-profile-delete]"); }),
    "usr-u03f": usr("general", async (h) => { await editFunction(h); await h.click("[data-user-profile] [data-profile-changes]"); }),
    "usr-u03g": usr("general", async (h) => { await editFunction(h); await h.click("[data-user-profile-save]"); }),
    /* 2026-10-21 (pd-tags-v1) · Utilizatori › „Adaugă utilizator” → IDNP found in RSSP → one role combination added
       (the combination card with its red ×), scrolled to it — Figma block */
    "usr-u03x": { flow: "back-office", as: ADMIN, hash: "#users", ready: "[data-workplace-add-user]:not([hidden])", run: async (h) => {
      await h.click("[data-workplace-add-user]");
      await h.fill("[data-user-create] #user-create-idnp", "2005003318852", { leave: false });
      await h.click("[data-user-create] [data-user-lookup]");
      await h.fill("[data-user-create] #user-create-functie", "Specialist principal", { leave: false });
      await h.click("[data-user-create] [data-user-create-next]");
      await h.click("[data-user-create] [data-user-combination-open]");
      await h.choose('[data-user-create] select[name="roleId"]', "specialist");
      await h.choose('[data-user-create] select[name="authorityId"]', "ansp");
      await h.choose('[data-user-create] select[name="subdivisionId"]', "ansp-central");
      await h.click("[data-user-create] [data-user-combination-confirm]");
      await h.scroll("[data-user-create] .e-permits-user-create__combo-card");
      document.activeElement?.blur?.();
    } },
    /* 2026-10-24 (users-new-flow-v1, 2 steps since users-new-2steps-v1) · the „new user” column of the Figma User
       Management board. Step 1 „Date utilizator”: U02 empty drawer → lookup errors (a: 9 digits, b: not in RSSP,
       c: already a user) → d: person found → d0: „Continuă” without Funcția. Step 2 „Atribuire roluri”: d1: empty
       (no combination yet) → d2: „Creează utilizator nou” without a combination → e: add-combination form →
       f: role + authority + subdivision → (g = usr-u03x, the combination card, scrolled) → h: ready →
       i: back on the registry, the new user first + the success toast. j: back on step 1 from step 2 (data kept).
       k: × with data entered → „Renunți la utilizatorul nou?” confirm. */
    "usr-u01": usrNew(),
    "usr-u02": usrNew(async (h) => { await ucOpen(h); ucBlur(); }),
    "usr-u02a": usrNew(async (h) => { await ucOpen(h); await ucLookup(h, "200500331"); await h.find(`${UC} .e-permits-user-create__error`); ucBlur(); }),
    "usr-u02b": usrNew(async (h) => { await ucOpen(h); await ucLookup(h, "2009999999999"); await h.find(`${UC} .e-permits-user-create__error`); ucBlur(); }),
    "usr-u02c": usrNew(async (h) => {
      await ucReady(h);
      await h.click(`${UC} [data-user-create-submit]`);
      await h.wait(400);
      await clearToasts(h);
      await ucOpen(h);
      await ucLookup(h, "2005003318852");
      await h.find(`${UC} .e-permits-user-create__error`);
      ucBlur();
    }),
    "usr-u02d": usrNew(async (h) => { await ucFound(h); ucBlur(); }),
    "usr-u02d0": usrNew(async (h) => { await ucFound(h); await h.click(`${UC} [data-user-create-next]`); await h.find(`${UC} .e-permits-fo-field__error`); ucBlur(); }),
    "usr-u02d1": usrNew(async (h) => { await ucStep2(h); ucBlur(); }),
    "usr-u02d2": usrNew(async (h) => { await ucStep2(h); await h.click(`${UC} [data-user-create-submit]`); await h.find(`${UC} .e-permits-fo-field__error`); ucBlur(); }),
    "usr-u02e": usrNew(async (h) => { await ucCombo(h); ucBlur(); }),
    "usr-u02f": usrNew(async (h) => { await ucComboFilled(h); ucBlur(); }),
    "usr-u02h": usrNew(async (h) => { await ucReady(h); ucBlur(); }),
    "usr-u02i": usrNew(async (h) => { await ucReady(h); await h.click(`${UC} [data-user-create-submit]`); await h.wait(400); }),
    "usr-u02k": usrNew(async (h) => { await ucReady(h); await h.click(`${UC} .modal-close[data-user-create-close]`); await h.find("[data-service-confirm-ok]"); ucBlur(); }),
    "usr-u02j": usrNew(async (h) => { await ucReady(h); await h.click(`${UC} [data-user-create-back]`); await h.find(`${UC} #user-create-functie`); ucBlur(); }),
    "usr-u04c": usr("roles", comboFilled),
    "usr-u04e": usr("roles", async (h) => { await rowMenu0(h); await h.click("[data-combo-remove]"); }),
    "usr-u04f": usr("roles", async (h) => { await comboFilled(h); await h.click("[data-user-combo-save]"); }),
    "usr-u04g": usr("roles", async (h) => { await rowMenu0(h); await h.click("[data-combo-remove]"); await h.click("[data-service-confirm-ok]"); await h.wait(700); await clearToasts(h); await rowMenu0(h); }),
    "usr-u05b": usr("permissions", async (h) => { await twoWithdrawn(h); await h.click('[data-perm-filter="changed"]'); }),
    "usr-u05d": usr("permissions", async (h) => { await h.fill("[data-perm-search]", "zzz", { leave: false }); }),
    "usr-u05e": usr("permissions", async (h) => { await twoWithdrawn(h); await h.click("[data-user-profile-save]"); }),
    "usr-u05f": usr("permissions", async (h) => { await twoWithdrawn(h); await h.click("[data-user-profile] [data-profile-changes]"); }),
    "usr-u05i": usr("permissions", async (h) => { await avizare(h); await h.click("[data-user-profile] [data-profile-changes]"); await h.click("#profile-changes-modal [data-change-undo]"); }),
    "usr-u05j": usr("permissions", async (h) => { await twoWithdrawn(h); await h.click("[data-user-profile] [data-profile-changes]"); await h.click("#profile-changes-modal [data-change-undo]"); await h.click("#profile-changes-modal [data-change-undo]"); }),
    "usr-u05k": usr("permissions", async (h) => { await twoWithdrawn(h); await h.click("[data-user-profile] [data-profile-changes]"); await h.click("[data-profile-changes-discard]"); }),
    "rol-01c": { flow: "back-office", as: ADMIN, hash: "#rol/rol-specialist/permissions", run: async (h) => { await h.nth("[data-perm-switch]", 1); await h.wait(300); await h.click("[data-role-profile-save]"); } },

    /* ---- Servicii › Profile Serviciu (Figma page "BO -> Servicii") ---- */
    /* US-111 (Azure 90576) — a new service only comes from RSSP: Configurări servicii ›
       «Sincronizare serviciu» → code → summary. Codes: 003000333 new + new authority, 003000451
       new + existing authority, 000000000 RSSP unavailable, 003999998 invalid answer */
    "srv-01": { flow: "back-office", as: ADMIN, run: async (h) => { await h.click('[data-nav-id="service-config"]'); } },
    /* US-230 AC-05: a published service with a change since publishing → „1 modificare nepublicată” under Statut */
    /* US-231 AC-05/06: automatic sync frequency (central admin) */
    "srv-03m": { flow: "back-office", as: ADMIN, run: async (h) => { await h.click('[data-nav-id="service-config"]'); await h.click("[data-workplace-sync-service] [data-stack-menu-trigger]"); } },
    "srv-03": { flow: "back-office", as: ADMIN, run: async (h) => { await h.click('[data-nav-id="service-config"]'); await h.click("[data-workplace-sync-service] [data-stack-menu-trigger]"); await h.click("[data-workplace-autosync]"); } },
    "srv-03a": { flow: "back-office", as: ADMIN, run: async (h) => { await h.click('[data-nav-id="service-config"]'); await h.click("[data-workplace-sync-service] [data-stack-menu-trigger]"); await h.click("[data-workplace-autosync]"); await h.click('[data-autosync-freq="weekly"]'); } },
    "srv-02": svc("fees", async (h) => { await applyOneTariff(h); await h.click('[data-nav-id="service-config"]'); }),
    "srv-01a": { flow: "back-office", as: ADMIN, run: async (h) => { await h.click('[data-nav-id="service-config"]'); await h.click("[data-workplace-sync-service] [data-stack-menu-trigger]"); await h.click("[data-workplace-sync-manual]"); } },
    "srv-01b": { flow: "back-office", as: ADMIN, run: async (h) => { await h.click('[data-nav-id="service-config"]'); await h.click("[data-workplace-sync-service] [data-stack-menu-trigger]"); await h.click("[data-workplace-sync-manual]"); await h.click("[data-service-sync-submit]"); } },
    ...Object.fromEntries([["srv-01d", "000000000"], ["srv-01e", "003999997"], ["srv-01f", "003999998"]].map(([id, code]) => [id, { flow: "back-office", as: ADMIN, run: async (h) => {
      await h.click('[data-nav-id="service-config"]'); await h.click("[data-workplace-sync-service] [data-stack-menu-trigger]"); await h.click("[data-workplace-sync-manual]");
      await h.fill("[data-service-sync-code]", code, { leave: false }); await h.click("[data-service-sync-submit]");
      await h.find("[data-service-sync-body] .banner--error", null, 15000);
    } }])),
    ...Object.fromEntries([["srv-01g", "003000333"], ["srv-01h", "003000451"]].map(([id, code]) => [id, { flow: "back-office", as: ADMIN, run: async (h) => {
      await h.click('[data-nav-id="service-config"]'); await h.click("[data-workplace-sync-service] [data-stack-menu-trigger]"); await h.click("[data-workplace-sync-manual]");
      await h.fill("[data-service-sync-code]", code, { leave: false }); await h.click("[data-service-sync-submit]");
      await h.find("[data-service-sync-body] .e-permits-passport__sync-summary", null, 15000);
    } }])),
    /* US-326 (Azure 96686, svc-clone-v1) — Servicii › „Adaugă serviciu” › „Creare cu clonarea setărilor” (js/service-clone.js).
       Matching types: new 003000451 (Eliberare) ← 003000023 (Eliberare + Modificare; Reperfectare is not cloned);
       no pair: new 003000333 (Eliberare + Prelungire) ← 003000023 → types / documents / tax settings locked */
    ...(() => {
      const open = async (h) => {
        /* phones: the menu item sits in the closed sidebar — click it directly */
        await h.wait(300); document.querySelector('[data-nav-id="service-config"]')?.click(); await h.wait(500);
        await h.click("[data-workplace-add-service]");
        await h.find("[data-svcl-drawer] #svcl-code");
      };
      const cloneMode = async (h) => { await open(h); await h.click("[data-svcl-drawer] .e-permits-fo-radio--option", "clonarea"); await h.find("#fo-svcl-source"); };
      const pick = async (h, code) => {
        await h.click("#fo-svcl-source");
        const option = await h.find(`.e-permits-fo-caem__option[data-code="${code}"]`);
        option.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
        await h.wait(300);
      };
      const step2 = (code, source) => async (h) => {
        await cloneMode(h); await h.fill("#svcl-code", code, { leave: false }); await pick(h, source);
        await h.click("[data-svcl-submit]"); await h.find("[data-svcl-drawer] .e-permits-svc-clone__table", null, 15000);
      };
      const ticked = async (h) => {
        await step2("003000451", "003000023")(h);
        window.GEAPServiceClone.expand(["set", "set.applicant"]);
        window.GEAPServiceClone.tick(["set.applicant", "set.exam", "set.payment", "frm", "tpl"]);
        await h.wait(300);
      };
      const st = (run) => ({ flow: "back-office", as: ADMIN, run });
      return {
        "svc-cl-01": st(cloneMode),
        "svc-cl-02": st(async (h) => { await cloneMode(h); await h.fill("#svcl-code", "003000451", { leave: false }); await h.click("#fo-svcl-source"); await h.fill(".e-permits-fo-caem__menu:not([hidden]) [data-fo-caem-search]", "comer", { leave: false }); }),
        "svc-cl-03": st(step2("003000451", "003000023")),
        "svc-cl-04": st(ticked),
        "svc-cl-05": st(async (h) => { await step2("003000333", "003000023")(h); window.GEAPServiceClone.expand(["rt", "rt.rt-1"]); await h.wait(300); }),
        "svc-cl-06": st(async (h) => { await cloneMode(h); await h.fill("#svcl-code", "003000451", { leave: false }); await h.click("[data-svcl-submit]"); await h.find("[data-svcl-source-field] .e-permits-fo-field__error"); }),
        "svc-cl-07": st(async (h) => { await ticked(h); await h.click("[data-svcl-submit]"); await h.find(".toast", null, 15000); }),
        "svc-cl-08": st(async (h) => { await cloneMode(h); await h.fill("#svcl-code", "003000023", { leave: false }); await pick(h, "003000118"); await h.click("[data-svcl-submit]"); await h.find("[data-svcl-resync]"); }),
        "svc-cl-09": st(async (h) => { await cloneMode(h); await h.fill("#svcl-code", "000000000", { leave: false }); await pick(h, "003000023"); await h.click("[data-svcl-submit]"); await h.find("[data-svcl-drawer] .banner--error", null, 15000); })
      };
    })(),
    "svc-01": svc("general"),
    /* 2026-10-16 · dropdown audit: the BO header help menu open */
    "svc-00h": svc("general", async (h) => { await h.click('[aria-controls="shell-help-menu"]'); }),
    "svc-01a": svc("general", async (h) => { await h.click("[data-passport-top] [data-stack-menu-trigger]"); }),
    "svc-01b": svc("general", async (h) => { await h.click("[data-passport-top] [data-stack-menu-trigger]"); await h.click('[data-sync-source="RSSP"]'); }),
    "svc-01c": svc("general", async (h) => {
      await h.click("[data-passport-top] [data-stack-menu-trigger]");
      await h.click('[data-sync-source="RSSP"]');
      await h.fill("[data-service-sync-code]", SVC, { leave: false });
      await h.click("[data-service-sync-submit]");
    }),
    "svc-01d": svc("general", async (h) => {
      await h.click("[data-passport-top] [data-stack-menu-trigger]");
      await h.click('[data-sync-source="RSSP"]');
      await h.fill("[data-service-sync-code]", SVC, { leave: false });
      await h.click("[data-service-sync-submit]");
      await h.find("[data-service-sync-body] .e-permits-passport__sync-summary", null, 15000);
    }),
    /* US-231 / US-232: resync outcomes from „Resincronizează” in Date din RSSP */
    ...Object.fromEntries([["svc-01k", "003000519"], ["svc-01l", "003000207"], ["svc-01m", "003000377"], ["svc-01n", "003000402"]].map(([id, code]) => [id, svc("general", async (h) => {
      await h.click(".e-permits-passport__heading-tools [data-passport-resync]");
      await h.click("[data-service-sync-submit]");
      await h.find("[data-service-sync-body] .e-permits-passport__sync-message", null, 15000);
    }, code)])),
    /* 003000402 after the reactivation with new data: banner + „Modificări nepublicate”, still Inactiv */
    "svc-01o": svc("general", async (h) => {
      await h.click(".e-permits-passport__heading-tools [data-passport-resync]");
      await h.click("[data-service-sync-submit]");
      await h.find("[data-service-sync-body] .e-permits-passport__sync-message", null, 15000);
      await h.click("[data-service-sync-close]");
      await h.wait(400);
    }, "003000402"),
    "svc-01p": svc("general", null, "003000377"),
    "svc-01q": svc("general", null, "003000245"),
    "svc-01e": svc("fees", applyOneTariff),
    "svc-01f": svc("fees", async (h) => { await applyOneTariff(h); await h.click("[data-service-publish]"); }),
    "svc-01g": svc("fees", async (h) => {
      await applyOneTariff(h);
      await h.click("[data-service-publish]");
      await h.click("#ntpl-publish-modal .modal--footer .btn-primary");
    }),
    "svc-01h": svc("general", async (h) => { await h.click("[data-service-history]"); }),
    /* Publică › Intră în vigoare „La o dată anume”: date picker, missing date, then Programat in Istoric */
    "svc-01f1": svc("fees", async (h) => { await applyOneTariff(h); await h.click("[data-service-publish]"); await pickPublishDate(h, "2026-10-15"); }),
    "svc-01f2": svc("fees", async (h) => {
      await applyOneTariff(h);
      await h.click("[data-service-publish]");
      await h.click('[data-ntpl-publish-when="scheduled"]');
      await h.fill("#ntpl-publish-modal textarea", "Taxă de examinare actualizată conform HG nr. 112/2026.", { leave: false });
      await h.click("#ntpl-publish-modal .modal--footer .btn-primary");
    }),
    "svc-01h1": svc("fees", async (h) => { await publishScheduled(h); await h.click("[data-service-history]"); }),
    /* a scheduled version: the date takes the place of Publică → Reprogramează / Publică acum / Anulează */
    "svc-01j": svc("fees", async (h) => { await publishScheduled(h); await h.click('[aria-controls="service-schedule-menu"]'); }),
    "svc-01j1": svc("fees", async (h) => { await publishScheduled(h); await h.click('[aria-controls="service-schedule-menu"]'); await h.click('[data-service-schedule="reschedule"]'); }),
    "svc-01j2": svc("fees", async (h) => { await publishScheduled(h); await h.click('[aria-controls="service-schedule-menu"]'); await h.click('[data-service-schedule="now"]'); }),
    "svc-01j3": svc("fees", async (h) => { await publishScheduled(h); await h.click('[aria-controls="service-schedule-menu"]'); await h.click('[data-service-schedule="cancel"]'); }),
    "svc-02": svc("request-types"),
    "svc-02a": svc("request-types", async (h) => { await h.click("[data-passport-configure-rt]"); }),
    /* + Adaugă tip solicitare → the eligible post-processes the service does not have yet */
    "svc-02b": svc("request-types", async (h) => { await h.click('[aria-controls="passport-add-rt-menu"]'); }),
    /* adding a type = steps (General → Formulare → Documente generate → Notificări); it is added on „Adaugă tipul” */
    "svc-02c": svc("request-types", async (h) => { await h.click('[aria-controls="passport-add-rt-menu"]'); await h.click('[data-passport-add-rt="Prelungire"]'); }),
    "svc-02e": svc("request-types", async (h) => { await h.click('[aria-controls="passport-add-rt-menu"]'); await h.click('[data-passport-add-rt="Prelungire"]'); await h.choose('[data-rt-flow]'); await h.click("[data-rt-next]"); }),
    "svc-02f": svc("request-types", async (h) => { await h.click('[aria-controls="passport-add-rt-menu"]'); await h.click('[data-passport-add-rt="Prelungire"]'); await h.click("[data-rt-next]"); }),
    "svc-03": svc("forms"),
    "svc-03a": svc("forms", rowMenu("[data-passport-body]")),
    /* the ⋮ items of a form: every one has its state (Figma 03b–03f) */
    "svc-03b": svc("forms", async (h) => { await rowMenu("[data-passport-body]")(h); await h.click('[data-passport-form-action="preview"]'); }),
    "svc-03c": svc("forms", async (h) => { await rowMenu("[data-passport-body]")(h); await h.click('[data-passport-form-action="versions"]'); }),
    "svc-03d": svc("forms", async (h) => { await rowMenu("[data-passport-body]")(h); await h.click('[data-passport-form-action="duplicate"]'); }),
    "svc-03e": svc("forms", async (h) => { await rowMenu("[data-passport-body]")(h); await h.click('[data-passport-form-action="remove"]'); }),
    "svc-03g": svc("forms", async (h) => { await rowMenu("[data-passport-body]")(h); await h.click('[data-passport-form-action="export"]'); }),
    "svc-03f": svc("forms", async (h) => { await rowMenu("[data-passport-body]", 2)(h); await h.click('[data-passport-form-action="remove"]'); }),
    "svc-04": svc("fees"),
    "svc-04q": svc("fees", async (h) => { await h.click('[data-fee-list-all="taxes"]'); }),
    "svc-04r": svc("fees", async (h) => { await h.click('[data-fee-list-all="tariffs"]'); }),
    "svc-04o": svc("fees", async (h) => { await h.click('[data-fee-list-all="accounts"]'); }),
    "svc-04p": svc("fees", async (h) => { await h.click('[data-fee-list-all="accounts"]'); await h.fill("[data-fee-accounts-search]", "Cahul", { leave: false }); }),
    "svc-04p1": svc("fees", async (h) => { await h.click('[data-fee-list-all="accounts"]'); await h.fill("[data-fee-accounts-search]", "zzz", { leave: false }); }),
    "svc-04a": svc("fees", async (h) => { await h.click('[data-passport-body] [aria-label="Mai multe acțiuni: taxe"]'); }),
    /* Taxe / Tarife stay stacked lists (2026-10-10): „Filtrare avansată” on a list (US-199 /
       US-203 AC-06), a facet popover, a filter applied, a search with no match; Tarife:
       ⋮ Sincronizează (US-206), a row → the tariff card (US-207) */
    "svc-04t": svc("fees", async (h) => { await h.click('[data-sf-toggle="taxe"]'); await h.click('[data-sf-facet="taxe:stare"]'); }),
    "svc-04t1": svc("fees", async (h) => {
      await h.click('[data-sf-toggle="taxe"]'); await h.click('[data-sf-facet="taxe:activ"]');
      await h.click('[data-sf-option][value="Activă"]'); await h.click("[data-sf-confirm]"); await h.click('[data-sf-commit="taxe"]');
    }),
    "svc-04t2": svc("fees", async (h) => { await h.fill("[data-pay-search]", "apostilă", { leave: false }); }),
    "svc-04u": svc("fees", async (h) => { await h.scroll("[data-trf-list]"); }),
    "svc-04u1": svc("fees", async (h) => { await h.scroll("[data-trf-list]"); await h.click('[aria-label="Mai multe acțiuni: tarife"]'); await h.click('[data-tariff-sync="RSSP"]'); }),
    "svc-04u2": svc("fees", async (h) => { await h.scroll("[data-trf-list]"); await h.click('[data-tariff-view="tf-examinare-120"]'); }),
    "svc-04u3": svc("fees", async (h) => { await h.scroll("[data-trf-list]"); await h.click('[data-sf-toggle="tarife"]'); }),
    "svc-04b": bio("fees"),
    "svc-04h": bio("fees", openTax("tax-bio-2")),
    /* a tax on a formula tariff: the formula is the tariff's, the tax only reduces it */
    "svc-04h1": bio("fees", async (h) => {
      await openTax("tax-bio-2")(h);
      await h.choose("select[data-pay-tariff]", "tf-urgenta");
    }),
    /* tax-bio-2 is conditional: the reduction is set per scenario (row 0 = minoră) */
    "svc-04h2": bio("fees", async (h) => {
      await openTax("tax-bio-2")(h);
      await h.choose("select[data-pay-tariff]", "tf-urgenta");
      await h.choose('select[data-pay-scn-calc="0"]', "reducere");
      await h.fill("#pay-percent-0", "50");
    }),
    "svc-04h3": bio("fees", async (h) => {
      await openTax("tax-bio-2")(h);
      await h.choose('select[data-pay-scn-calc="0"]', "reducere");
      await h.fill("#pay-percent-0", "50");
    }),
    /* two classifiers (AND), multi-select values → 2 × 2 scenarios, IMM reduced 50% */
    "svc-04h4": bio("fees", async (h) => {
      await openTax("tax-bio-2")(h);
      await h.click("[data-pay-condition-add]");
      await h.choose('select[data-pay-condition-classifier="1"]', "CLS-BIO-02");
      await h.click('[data-pay-condition-value="1"][value="imm"]');
      await h.click('[data-pay-condition-value="1"][value="mare"]');
      await h.choose('select[data-pay-scn-calc="0"]', "reducere");
      await h.fill("#pay-percent-0", "50");
      await h.choose('select[data-pay-scn-calc="2"]', "reducere");
      await h.fill("#pay-percent-2", "50");
    }),
    /* save with an empty classifier and a reduction without percent → inline errors */
    "svc-04h5": bio("fees", async (h) => {
      await openTax("tax-bio-2")(h);
      await h.choose('select[data-pay-scn-calc="1"]', "reducere");
      await h.click("[data-pay-condition-add]");
      await h.click('[data-pay-save="save"], [data-pay-save="publish"]');
    }),
    "svc-04i": svc("fees", async (h) => { await h.click("[data-tax-configure]"); }),
    /* hierarchical classifier (CAEM): G covers its divisions, 47 is an exception (−50%),
       47.3 an exception of the exception (full tariff) — the most specific value wins */
    "svc-04s": svc("fees", async (h) => {
      await h.click("[data-tax-configure]");
      await h.click('[data-pay-condition-mode="conditional"]');
      await h.choose('select[data-pay-condition-classifier="0"]', "CLS-COM-03");
      await h.click('[data-pay-condition-value="0"][value="G"]');
      await h.click('[data-pay-condition-value="0"][value="47"]');
      await h.click('[data-pay-condition-value="0"][value="47.3"]');
      await h.choose('select[data-pay-scn-calc="1"]', "reducere");
      await h.fill("#pay-percent-1", "50");
    }),
    "svc-04j": svc("fees", async (h) => {
      await h.click("[data-tax-configure]");
      await h.click('[data-pay-condition-mode="conditional"]');
      await h.choose("[data-pay-drawer] select[data-pay-condition-classifier], [data-pay-drawer] [data-pay-condition] select").catch(() => {});
      await h.click('[data-pay-save="publish"]');
    }),
    "svc-04k": svc("fees", async (h) => {
      const edit = await h.find('[data-pay-edit="tax-4"]');
      edit.closest(".e-permits-stack__item, tr").querySelector("[data-stack-menu-trigger]").click();
      await h.wait(400);
    }),
    "svc-04l": svc("fees", async (h) => {
      const edit = await h.find('[data-pay-edit="tax-4"]');
      edit.closest(".e-permits-stack__item, tr").querySelector("[data-stack-menu-trigger]").click();
      await h.click('[data-passport-payment="tax-4"][data-passport-payment-action="delete"]');
    }),
    /* US-201: ⋮ → Dezactivează on an active tax (count of dossiers in the text), ⋮ → Activează on
       an inactive one — the story's confirmation texts */
    "svc-04v": svc("fees", async (h) => {
      const edit = await h.find("[data-pay-edit]");
      const id = edit.dataset.payEdit;
      edit.closest(".e-permits-stack__item").querySelector("[data-stack-menu-trigger]").click();
      await h.click(`[data-passport-payment="${id}"][data-passport-payment-action="deactivate"]`);
    }),
    "svc-04v1": svc("fees", async (h) => {
      const edit = await h.find('[data-pay-edit="tax-4"]');
      edit.closest(".e-permits-stack__item").querySelector("[data-stack-menu-trigger]").click();
      await h.click('[data-passport-payment="tax-4"][data-passport-payment-action="activate"]');
    }),
    "svc-04m": svc("fees", async (h) => { await h.hover("[data-pay-edit]"); }),
    "svc-04n": svc("fees", async (h) => {
      const edit = await h.find("[data-pay-edit]");
      const more = edit.closest(".e-permits-stack__item, tr").querySelector("[data-stack-menu-trigger]");
      more.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
      await h.wait(800);
    }),
    "svc-05": bio("fees", async (h) => { await openTax("tax-bio-2")(h); await h.click("[data-tax-new-tariff]"); }),
    /* Administrare › Tarife → ✎ on a tariff from RSSP: registry fields read-only */
    /* a tariff from RSSP belongs to its service: edited from the service's Tarife (US-203) */
    "svc-05a": bio("fees", async (h) => { await h.scroll("[data-trf-list]"); await h.click('[data-tariff-edit="tf-bio-autorizare"]'); await h.wait(400); }),
    /* Interdependențe live in Setări since 2026-10-07 (the old hash still lands there) */
    "svc-06": svc("settings"),
    "svc-06a": svc("documents"),
    /* Documente (US-225): a document opens its drawer — data (RSSP read-only) + „Reguli de
       solicitare” built like the Form Designer rules (US-42) */
    "svc-06b": svc("documents", docOpen("doc-4")),
    "svc-06c": svc("documents", async (h) => { await docOpen("doc-1")(h); await h.click("[data-doc-rule-add]"); await h.choose('[data-doc-rtype="0"]', "require"); }),
    "svc-06d": svc("documents", docOpen("doc-g1")),
    "svc-06e": svc("documents", async (h) => { await docOpen("doc-g1")(h); await h.choose('select[data-doc-mode-select][data-doc-rule="0"][data-doc-ci="0"]', "field"); await h.choose('[data-doc-cond="other"][data-doc-rule="0"][data-doc-ci="0"]', "SalesArea"); }),
    "svc-06f": svc("documents", async (h) => { await h.click("[data-doc-add]"); await h.wait(300); }),
    "svc-06g": svc("documents", async (h) => { await h.click("[data-doc-add]"); await h.wait(300); await h.click("[data-doc-rule-add]").catch(() => {}); await h.click("[data-doc-save]"); await h.wait(300); }),
    "svc-06h": svc("documents", async (h) => {
      await h.click("[data-doc-add]"); await h.wait(300);
      await h.fill("#doc-title", "Certificat de securitate la incendiu"); await h.fill("#doc-titleRu", "Сертификат пожарной безопасности"); await h.fill("#doc-titleEn", "Fire safety certificate"); await h.fill("#doc-docType", "Certificat");
      await h.click('[data-doc-check="requestTypes"][value="Emitere primară"]'); await h.click('[data-doc-check="applicantTypes"][value="PJ"]');
      await h.click("[data-doc-rule-add]"); await h.choose('[data-doc-cond="field"][data-doc-rule="0"][data-doc-ci="0"]', "SalesArea"); await h.choose('[data-doc-cond="op"][data-doc-rule="0"][data-doc-ci="0"]', "gt"); await h.fill('input[data-doc-cond="value"][data-doc-rule="0"][data-doc-ci="0"]', "150");
    }),
    "svc-06i": svc("documents", async (h) => { await docMenu("doc-g1", "deactivate")(h); }),
    /* 05c1 / 05c2: „Adaugă condiție” → a third empty row; the „și / sau” keyword list open */
    "svc-06m": svc("documents", async (h) => { await docOpen("doc-g1")(h); await h.click('[data-doc-cond-add="0"]'); }),
    "svc-06n": svc("documents", async (h) => { await docOpen("doc-g1")(h); await h.click("#doc-join-0"); }),
    /* AC-01: without configuration rights — eye opens the document read-only */
    "svc-06j": { ...svc("documents", docOpen("doc-g1")), as: LOCAL_ADMIN },
    /* AC-18: a condition without its parts stops the save */
    "svc-06k": svc("documents", async (h) => { await docOpen("doc-g1")(h); await h.click('[data-doc-cond-add="0"]'); await h.click("[data-doc-save]"); await h.wait(300); }),
    /* AC-09 / AC-10: a document added and never published → ⋮ Elimină, confirmed */
    "svc-06l": svc("documents", async (h) => {
      await h.click("[data-doc-add]"); await h.wait(300);
      await h.fill("#doc-title", "Certificat de securitate la incendiu"); await h.fill("#doc-titleRu", "Сертификат пожарной безопасности"); await h.fill("#doc-titleEn", "Fire safety certificate"); await h.fill("#doc-docType", "Certificat");
      await h.click('[data-doc-check="requestTypes"][value="Emitere primară"]'); await h.click('[data-doc-check="applicantTypes"][value="PJ"]');
      await h.click("[data-doc-save]"); await h.wait(700);
      const row = [...document.querySelectorAll(".e-permits-stack__item")].find((r) => r.textContent.includes("Certificat de securitate"));
      row.querySelector("[data-stack-menu-trigger]").click(); await h.wait(300);
      row.querySelector('[data-doc-action="remove"]').click(); await h.wait(450);
    }),
    /* header „N modificări nepublicate” → the list of pending changes */
    "svc-01i": svc("documents", async (h) => { await docMenu("doc-g2", "activate")(h); await h.click("[data-service-confirm-ok]"); await h.wait(400); await h.click("[data-service-pending]"); }),
    /* Avizare (US-222): the tab of the request-type drawer — locked on a flow without the
       avizare branch (rt-3, post-processing flow), one aviz on Reperfectare (rt-2), add, validation, switched off */
    "svc-02g": svc("request-types", async (h) => { await rtAviz("rt-3")(h); }),
    "svc-02h": svc("request-types", async (h) => { await rtAviz("rt-2")(h); }),
    "svc-02i": svc("request-types", async (h) => { await rtAviz("rt-2")(h); await h.click("[data-rt-aviz-add]"); }),
    "svc-02j": svc("request-types", async (h) => { await rtAviz("rt-2")(h); await h.click("[data-rt-aviz-add]"); await h.click("[data-rt-save]"); await h.wait(300); }),
    "svc-02k": svc("request-types", async (h) => { await rtAviz("rt-2")(h); await h.click("[data-rt-aviz-needs]"); await h.wait(400); }),
    "svc-02d": svc("request-types", async (h) => { await h.click("[data-passport-configure-rt]"); await h.click('[data-rt-tab="documents"]'); }),
    /* Documente generate › Previzualizează: the document of a step, read-only, left of the drawer */
    "svc-02d1": svc("request-types", async (h) => { await h.click("[data-passport-configure-rt]"); await h.click('[data-rt-tab="documents"]'); await h.click("[data-rt-doc-peek]"); }),
    "svc-02d2": svc("request-types", async (h) => { await h.click("[data-passport-configure-rt]"); await h.click('[data-rt-tab="notifications"]'); await h.click("[data-rt-doc-peek]"); }),
    /* Empty states — one component everywhere (2026-10-14): every tab of „Configurează tipul de
       solicitare” with nothing to show = the shared empty state, compact in the drawer.
       rt-4 has no flow yet, rt-2 / rt-3 have flows without document / notification steps and no taxes */
    "svc-02l": svc("request-types", async (h) => { await h.click('[data-passport-configure-rt="rt-4"]'); await h.click('[data-rt-tab="documents"]'); }),
    "svc-02l1": svc("request-types", async (h) => { await h.click('[data-passport-configure-rt="rt-4"]'); await h.click('[data-rt-tab="forms"]'); await h.click("[data-rt-goto-flow]"); }),
    "svc-02m": svc("request-types", async (h) => { await h.click('[data-passport-configure-rt="rt-2"]'); await h.click('[data-rt-tab="documents"]'); }),
    "svc-02m1": svc("request-types", async (h) => { await h.click('[data-passport-configure-rt="rt-2"]'); await h.click('[data-rt-tab="notifications"]'); }),
    "svc-02n": svc("request-types", async (h) => { await h.click('[data-passport-configure-rt="rt-3"]'); await h.click('[data-rt-tab="taxes"]'); }),
    "svc-02n1": svc("request-types", async (h) => { await h.click('[data-passport-configure-rt="rt-3"]'); await h.click('[data-rt-tab="taxes"]'); await h.click("[data-rt-tax-add]"); await h.wait(300); }),
    "svc-02o": svc("request-types", async (h) => { await rtAviz("rt-2")(h); await h.click('[data-rt-aviz-remove="0"]'); }),
    "svc-02p": svc("request-types", async (h) => { await h.click('[data-passport-configure-rt="rt-1"]'); await h.click('[data-rt-tab="forms"]'); await h.fill("[data-rt-search]", "zzz", { leave: false }); }),
    "svc-07": svc("classifiers"),
    /* US-226: a specific classifier opens its values (+ Adaugă valoare / Import); a global one opens read-only */
    "svc-07a": svc("classifiers", async (h) => { await h.click('[data-svc-clas-open="cl-com-activ"].e-permits-stack__item'); }),
    "svc-07b": svc("classifiers", async (h) => { await h.click('[data-svc-clas-open="cl-cuatm"].e-permits-stack__item'); }),
    "svc-07a1": svc("classifiers", async (h) => { await h.click('[data-svc-clas-open="cl-com-activ"].e-permits-stack__item'); await h.click('[data-clas-profile-tab="coloane"]'); }),
    "svc-07a2": svc("classifiers", async (h) => { await h.click('[data-svc-clas-open="cl-com-activ"].e-permits-stack__item'); await h.click('[data-clas-profile-tab="setari"]'); }),
    "svc-07c": svc("classifiers", async (h) => { await h.click('[data-svc-clas-open="cl-com-activ"].e-permits-stack__item'); await h.click("[data-clas-grid-add]"); }),
    "svc-07d": svc("classifiers", async (h) => { await h.click('[data-svc-clas-open="cl-caem2"].e-permits-stack__item'); }),
    "svc-07e": svc("classifiers", async (h) => { await h.click('[data-svc-clas-open="cl-com-activ"].e-permits-stack__item'); await h.click("[data-clas-crumb-back]"); }),
    "svc-08": svc("templates"),
    /* Șabloane › eye = view-only preview drawer (the builder opens from its footer) */
    "svc-08l": svc("templates", async (h) => { await h.click("[data-dtpl-preview]"); }),
    "svc-08a": svc("templates", rowMenu("[data-dtpl-list]")),
    "svc-08b": svc("templates", async (h) => { await h.nth("[data-dtpl-edit]", 0); }),
    /* Șablon nou — created from scratch for this service (comment 1957263114) */
    "svc-08c": svc("templates", async (h) => { await h.click("[data-dtpl-new]"); await h.fill("#dtpl-n-name", "Decizie de respingere"); }),
    "svc-08c1": svc("templates", async (h) => { await h.click("[data-dtpl-new]"); await h.click("[data-dtpl-new-save]"); }),
    "svc-08c2": svc("templates", async (h) => { await h.click("[data-dtpl-new]"); await h.fill("#dtpl-n-name", "Decizie de respingere"); await h.click("[data-dtpl-new-save]"); }),
    "svc-08d": svc("templates", async (h) => { await h.click("[data-dtpl-import]"); await h.click("[data-dtpl-import-save]"); }),
    "svc-08e": svc("templates", dtplBuilder),
    "svc-08f": svc("templates", async (h) => { await dtplBuilder(h); await h.click('[data-dtpl-view="test"]'); }),
    /* builder › Câmpuri: a search with no match = the shared empty state (bare + compact) */
    "svc-08b1": svc("templates", async (h) => { await dtplBuilder(h); await h.fill("[data-dtpl-field-search]", "zzz", { leave: false }); }),
    /* JSON test data: a syntax error, then the preview warns it uses the last valid data */
    "svc-08f1": svc("templates", async (h) => { await dtplBuilder(h); await h.click('[data-dtpl-view="test"]'); const t = await h.find("[data-dtpl-json]"); await h.fill("[data-dtpl-json]", t.value.replace(/,\s*$/m, "").replace(/"\s*\n\s*"/, '"\n  ')); }),
    "svc-08f2": svc("templates", async (h) => { await dtplBuilder(h); await h.click('[data-dtpl-view="test"]'); const t = await h.find("[data-dtpl-json]"); await h.fill("[data-dtpl-json]", t.value.replace(/,(\s*\n\s*"[^"]+":)/, "$1")); await h.click('[data-dtpl-view="preview"]'); }),
    "svc-08g": svc("templates", async (h) => { await dtplBuilder(h); await h.click('[data-dtpl-view="preview"]'); }),
    "svc-08h": svc("templates", async (h) => { await dtplBuilder(h); await h.click('[data-dtpl-mode="html"]'); }),
    "svc-08i": svc("templates", async (h) => {
      await dtplOpenNth(1)(h);
      const surface = await h.find("[data-dtpl-surface]");
      surface.focus();
      const range = document.createRange();
      range.selectNodeContents(surface.querySelector("h1") || surface);
      range.collapse(false);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      document.execCommand("insertText", false, " MOTIVATĂ");
      await h.click('[data-dtpl-token="{{CaseNumber}}"]');
    }),
    "svc-08j": svc("templates", async (h) => {
      await dtplOpenNth(1)(h);
      const surface = await h.find("[data-dtpl-surface]");
      surface.focus();
      document.execCommand("insertText", false, " ");
      await h.click("[data-dtpl-save]");
      await h.click("[data-dtpl-publish]");
    }),
    "svc-08k": svc("templates", async (h) => { await rowMenu("[data-dtpl-list]")(h); await h.click("[data-dtpl-delete]"); }),
    "svc-09": svc("notifications"),
    /* empty states with the actions inside (service without own templates) */
    "svc-09m": svc("notifications", null, "003000118"),
    "svc-08m": svc("templates", null, "003000118"),
    "svc-08n": svc("templates", dtplTwoEdits),
    "svc-08n1": svc("templates", async (h) => { await dtplTwoEdits(h); await h.click('[data-profile-changes="dtpl-draft"]'); }),
    "svc-09a": svc("notifications", rowMenu("[data-ntpl-svc-list]")),
    "svc-09b": svc("notifications", async (h) => { await ntplClone(h); await h.click("#ntpl-clone-source"); }),
    "svc-09c": svc("notifications", async (h) => { await ntplClone(h); await h.click("[data-ntpl-clone-save]"); }),
    "svc-09d": svc("notifications", async (h) => {
      await ntplClone(h);
      await h.click("#ntpl-clone-source");
      await h.click("body > .e-permits-fo-select__list [role=option]");
    }),
    "svc-09e": svc("notifications", async (h) => { await h.nth("[data-ntpl-open]", 0); }),
    "svc-09f": svc("notifications", async (h) => { await h.nth("[data-ntpl-open]", 0); await h.click('[data-ntpl-profile-tab="recipients"]'); }),
    /* recipient rules in the service editor: add (Regulă nouă) and edit (Regula 1) — comment 1957279684 */
    "svc-09f1": svc("notifications", async (h) => { await h.nth("[data-ntpl-open]", 0); await h.click('[data-ntpl-profile-tab="recipients"]'); await h.click("[data-ntpl-rule-add]"); }),
    "svc-09f2": svc("notifications", async (h) => { await h.nth("[data-ntpl-open]", 0); await h.click('[data-ntpl-profile-tab="recipients"]'); await h.click('[data-ntpl-rule-edit="0"]'); }),
    "svc-09f3": svc("notifications", async (h) => { await h.nth("[data-ntpl-open]", 0); await h.click('[data-ntpl-profile-tab="recipients"]'); await rowMenu("[data-ntpl-profile-panel]")(h); }),
    /* the only rule: Șterge disabled, hover explains why */
    "svc-09f4": svc("notifications", async (h) => { await h.nth("[data-ntpl-open]", 0); await h.click('[data-ntpl-profile-tab="recipients"]'); await rowMenu("[data-ntpl-profile-panel]")(h); await h.hover("[data-ntpl-rule-delete]"); }),
    /* two rules → delete asks first (destructive confirm) */
    "svc-09f5": svc("notifications", async (h) => {
      await h.nth("[data-ntpl-open]", 0); await h.click('[data-ntpl-profile-tab="recipients"]');
      await h.click("[data-ntpl-rule-add]"); await h.choose("select[data-ntpl-rule-field=\"recipient\"]", "Specialist"); await h.click("[data-ntpl-rule-confirm]");
      await rowMenu("[data-ntpl-profile-panel]", 1)(h); await h.click('[data-ntpl-rule-delete="1"]');
    }),
    "svc-09f6": svc("notifications", async (h) => { await h.nth("[data-ntpl-open]", 0); await h.click('[data-ntpl-profile-tab="recipients"]'); await rowMenu("[data-ntpl-profile-panel]")(h); await h.click('[data-ntpl-rule-toggle="0"]'); }),
    "svc-09g": svc("notifications", async (h) => {
      await h.nth("[data-ntpl-open]", 0);
      const subject = await h.find('[data-ntplp-text="subject"]');
      await h.fill('[data-ntplp-text="subject"]', `${subject.value} — comerț`, { leave: false });
    }),
    "svc-09h": svc("notifications", async (h) => { await h.click("[data-ntpl-new]"); }),
    "svc-09i": svc("notifications", async (h) => { await h.click("[data-ntpl-new]"); await h.click("[data-ntpl-c-next]"); }),
    "svc-09h1": svc("notifications", ntplWizard),
    "svc-09h2": svc("notifications", ntplWizardStep(2)),
    "svc-09h3": svc("notifications", ntplWizardStep(3)),
    "svc-09h4": svc("notifications", ntplWizardStep(4)),
    "svc-09h5": svc("notifications", ntplWizardStep(5)),
    "svc-09j": svc("notifications", async (h) => { await rowMenu("[data-passport-body]")(h); await h.click("[data-ntpl-row-toggle]"); }),
    /* Setări = one page, edited inline, one draft (the old read view + drawer states open the
       matching section, so existing links keep working) */
    "svc-10": svc("settings"),
    /* a plain switch changed → save → publish („Alte setări” is gone: Aprobare secundară and
       Cu expertiză are per request type, Suspendare cu coordonare = Suspendare cu semnarea deciziei) */
    /* rtr-v1: Setări › „Retragerea cererii” (US-413 / US-422): sanitară (obligatoriu · restituire), alcool (până la
       examinare · opțional · fără restituire), a service without withdrawal (switch off) */
    "rtr-20": svc("settings", cfgNav("withdrawal"), "003000118"),
    "rtr-20a": svc("settings", cfgNav("withdrawal"), "003000207"),
    "rtr-20b": svc("settings", cfgNav("withdrawal"), BIO),
    "svc-10a": svc("settings", async (h) => { await cfgNav("suspension")(h); await h.click('[data-cfg-switch="suspEditable"]'); await h.wait(300); }),
    "svc-10b": svc("settings", async (h) => { await cfgNav("suspension")(h); await h.click('[data-cfg-switch="suspEditable"]'); await h.wait(300); await h.click("[data-cfg2-save]"); await h.wait(400); await h.click("[data-service-publish]"); }),
    "svc-10c": svc("settings", async (h) => {
      await cfgNav("suspension")(h);
      await h.click('[data-cfg-switch="suspEditable"]');
      await h.wait(300);
      await h.click("[data-cfg2-save]");
      await h.wait(400);
      await h.click("[data-service-publish]");
      await h.fill("#ntpl-publish-modal textarea", "Termenul suspendării se stabilește doar la nivel de serviciu.", { leave: false });
      await h.click("#ntpl-publish-modal .modal--footer .btn-primary");
    }),
    "svc-10d": svc("settings", cfgNav("applicant")),
    "svc-10e": svc("settings", cfgNav("exam")),
    "svc-10e1": svc("settings", async (h) => { await cfgNav("exam")(h); await h.click('[data-cfg-switch="autoDist"]'); await h.wait(400); }),
    "svc-10f": svc("settings", cfgNav("suspension")),
    "svc-10g": svc("settings", cfgNav("signing")),
    "svc-10h": svc("settings", cfgNav("payment")),
    "svc-10h1": svc("settings", async (h) => { await h.fill("#cfg-payTerm", "0"); await h.wait(200); await h.click("[data-cfg2-save]"); await h.wait(600); }),
    "svc-10i": svc("settings", cfgNav("delivery")),
    "svc-10j": svc("settings", async (h) => { await cfgNav("appeal")(h); await h.click('[data-cfg-switch="appealable"]'); await h.wait(400); }),
    "svc-10j1": svc("settings", async (h) => { await cfgNav("appeal")(h); await h.click('[data-cfg-switch="appealable"]'); await h.wait(400); await h.click("[data-cfg2-save]"); await h.wait(600); }),
    "svc-10k": svc("settings", cfgNav("numbering")),
    "svc-10k1": svc("settings", async (h) => { await cfgNav("numbering")(h); await h.click("[data-cfg-rule-add]"); await h.fill('[data-cfg-rule="1"][data-cfg-rule-field="template"]', "DR-{NR:4}/{YYYY}"); }),
    /* the template must hold {NR} once and only known parameters — „Salvează” shows why not */
    "svc-10k2": svc("settings", async (h) => { await cfgNav("numbering")(h); await h.fill('[data-cfg-rule="0"][data-cfg-rule-field="template"]', "MEC-{AN}"); await h.wait(200); await h.click("[data-cfg2-save]"); await h.wait(600); }),
    "svc-10l": svc("settings", cfgNav("rap")),
    /* 100 fields (02s8a–d): summary, picker, search, applied */
    "svc-10l1": rapBig(),
    "svc-10l2": rapBig(rapOpen),
    "svc-10l3": rapBig(async (h) => { await rapOpen(h); await h.fill("[data-cfg-rap-search]", "CAEM", { leave: false }); }),
    /* a long selection: 10 rows + „Încă N · Arată toate” (71 published); „Arată toate” after
       02s8d (13 published) → the picker on Publicate (02s8e) */
    "svc-10l5": rapBig(async (h) => { await rapOpen(h); await h.click('[data-cfg-rap-section="Câmpuri specifice serviciului"] [data-cfg-rap-all]'); await h.click("[data-cfg-rap-apply]"); await h.wait(300); }),
    "svc-10l6": rapBig(async (h) => { await rapOpen(h); await h.click('[data-cfg-rap-section="Detalii solicitare"] [data-cfg-rap-all]'); await h.click("[data-cfg-rap-apply]"); await h.wait(300); await h.click('[data-cfg-rap-open="published"]'); }),
    "svc-10l4": rapBig(async (h) => { await rapOpen(h); await h.click('[data-cfg-rap-section="Detalii solicitare"] [data-cfg-rap-all]'); await h.click("[data-cfg-rap-apply]"); await h.wait(300); }),
    "svc-10m": svc("settings", cfgNav("drafts")),
    "svc-10p": svc("settings", cfgNav("appeal")),
    /* was „Alte setări” (removed): the last section of the page */
    "svc-10q": svc("settings", cfgNav("deps")),
    /* Interdependențe: inline blocks; add (type decides the fields), validation on Salvează,
       remove without a confirm (nothing applies before Salvează) */
    "svc-10n": svc("settings", async (h) => { await cfgNav("deps")(h); await h.click("[data-cfg2-dep-add]"); await h.wait(300); await h.fill('[data-cfg2-dep]:last-of-type [data-cfg-input="name"]', "Act cadastral verificat"); await h.choose('[data-cfg2-dep]:last-of-type select[data-cfg-select="type"]', "Externă"); }),
    "svc-10n1": svc("settings", async (h) => { await cfgNav("deps")(h); await h.click("[data-cfg2-dep-add]"); await h.wait(300); await h.click("[data-cfg2-save]"); await h.wait(600); }),
    "svc-10n2": svc("settings", cfgNav("deps")),
    "svc-10n3": svc("settings", async (h) => { await cfgNav("deps")(h); await h.click("[data-cfg2-dep-remove]"); await h.wait(300); }),
    /* Subdiviziuni de examinare for primării (~900): the field opens the picker modal */
    "svc-10w": svc("settings", subdivOpen),
    "svc-10w1": svc("settings", async (h) => { await subdivOpen(h); await h.fill("[data-cfg-subdiv-search]", "Orhei", { leave: false }); await h.click('[data-cfg-subdiv-group="Orhei"] [data-cfg-subdiv-all]'); }),
    "svc-10w2": svc("settings", async (h) => { await subdivOpen(h); await subdivPick134(h); await h.click('[data-cfg-subdiv-filter="selected"]'); }),
    "svc-10w3": svc("settings", async (h) => { await subdivOpen(h); await h.fill("[data-cfg-subdiv-search]", "Varnița", { leave: false }); }),
    "svc-10w4": svc("settings", async (h) => { await subdivOpen(h); await subdivPick134(h); await h.click("[data-cfg-subdiv-apply]"); await h.wait(300); }),
    "svc-10w5": svc("settings", async (h) => { await cfgNav("exam")(h); await h.click("[data-cfg-subdiv-remove]"); await h.click("[data-cfg-subdiv-remove]"); await h.click("[data-cfg2-save]"); await h.wait(600); }),
    /* after a save: the header counts the changes as unpublished */
    "svc-10o": svc("settings", async (h) => { await cfgNav("suspension")(h); await h.click('[data-cfg-switch="suspSigned"]'); await h.wait(300); await h.click("[data-cfg2-save]"); await h.wait(400); }),
    /* US-221 AC-01: a role without configuration rights has no Setări tab (lands on Date generale) */
    "svc-10r": { ...svc("settings"), as: LOCAL_ADMIN },
    /* aliases of the exploration states (svc-10v…) */
    "svc-10v": svc("settings"),
    /* US-290 replaced „Doar specialiștii eligibili” / „Coeficientul maxim de ocupare” (US-221) by the distribution parameters */
    "svc-10v1": svc("settings", async (h) => { await cfgNav("exam")(h); await h.choose('select[data-cfg-dp="competent"]', "nu"); await h.fill("#cfg-dp-maxLoad", "120"); await h.wait(300); }),
    /* ---- US-290 (Azure 96007) Parametrii de distribuire ai serviciului (bo-dossier-flows-v1) ----
       dp the service level (inherited / overridden tags, effective values) · dp1 one request type (Emitere primară: the
       authority's per-type value) · dp2 overrides typed (Suprascris, save bar) · dp3 invalid values after „Salvează”
       (window 0, max load 0, ramp half filled) · dp4 saved (toast) · dp5 the service journal: one event per parameter
       (AC-14) · dp6 Reperfectare: coefficient + a full ramp for the type · dp7 „Distribuire automată” off: no parameters
       (AC-02 / AC-03) · dp8 the „Modificări nesalvate” review lists each parameter old → new */
    "svc-10dp": svc("settings", distNav),
    "svc-10dp1": svc("settings", async (h) => { await distNav(h); await h.choose("[data-cfg-dp-scope]", "Emitere primară"); await h.scroll("[data-cfg-dp-field='competent']"); }),
    "svc-10dp2": svc("settings", distEdit),
    "svc-10dp3": svc("settings", async (h) => { await distNav(h); await h.fill("#cfg-dp-window", "0"); await h.fill("#cfg-dp-maxLoad", "0"); await h.fill("#cfg-dp-ramp-0", "10"); await h.fill("#cfg-dp-ramp-1", "30"); await h.click("[data-cfg2-save]"); await h.wait(600); await h.scroll("[data-cfg-dp-field='window']"); }),
    "svc-10dp4": svc("settings", async (h) => { await distEdit(h); await h.click("[data-cfg2-save]"); await h.find(".toast"); await h.scroll("[data-cfg-dp-field='window']"); }),
    "svc-10dp5": svc("settings", async (h) => { await distEdit(h); await h.click("[data-cfg2-save]"); await h.wait(500); await h.click('[data-passport-tab="events"]'); TOP(); await h.wait(300); }),
    "svc-10dp6": svc("settings", async (h) => { await distNav(h); await h.choose("[data-cfg-dp-scope]", "Reperfectare"); for (const [i, v] of ["10", "25", "50", "75", "100", "100"].entries()) await h.fill(`#cfg-dp-ramp-${i}`, v); await h.scroll("[data-cfg-dp-field='coef']"); }),
    "svc-10dp7": svc("settings", async (h) => { await distNav(h); await h.click('[data-cfg-switch="autoDist"]'); await h.wait(500); }),
    "svc-10dp8": svc("settings", async (h) => { await distEdit(h); await h.click(CHANGES_HEAD("service-settings")); }),
    "svc-10v2": svc("settings", async (h) => { await h.fill("#cfg-payTerm", ""); await h.wait(200); await h.click("[data-cfg2-save]"); await h.wait(600); }),
    "svc-10v3": svc("settings", async (h) => { await cfgNav("deps")(h); await h.click("[data-cfg2-dep-add]"); await h.wait(300); }),
    "svc-10v4": svc("settings", async (h) => { await h.click('[data-cfg-switch="suspEditable"]'); await h.wait(300); await h.click('[data-passport-tab="forms"]'); }),
    /* „● N modificări nesalvate” (header + save bar) → „Modificări nesalvate” review */
    "svc-10x": svc("settings", cfg2ThreeChanges),
    "svc-10x1": svc("settings", async (h) => { await cfg2ThreeChanges(h); await h.click(CHANGES_HEAD("service-settings")); }),
    "svc-10x2": svc("settings", async (h) => { await cfg2ThreeChanges(h); await h.click(CHANGES_HEAD("service-settings")); await h.click("#profile-changes-modal [data-change-undo]"); }),
    /* every row undone → the review's empty state (02x4) */
    "svc-10x4": svc("settings", async (h) => { await cfg2ThreeChanges(h); await h.click(CHANGES_HEAD("service-settings")); for (let i = 0; i < 3; i++) await h.click("#profile-changes-modal [data-change-undo]"); }),
    "svc-10x3": svc("settings", async (h) => { await cfg2ThreeChanges(h); await h.click('.e-permits-cfg2__bar [data-profile-changes="service-settings"]'); }),
    "svc-11": svc("events"),
    "svc-11a": svc("events", async (h) => { await h.fill("[data-svc-events-search]", "taxă", { leave: false }); }),
    /* US-228: Rezultat = Eșuat through „Filtrare avansată”; the bar open; an event's details
       (fields before → after); an automatic sync by SIA GEAP; oldest first */
    "svc-11b": svc("events", async (h) => {
      await h.click('[data-sf-toggle="jurnal"]'); await h.click('[data-sf-facet="jurnal:rezultat"]');
      await h.click('[data-sf-option][value="Eșuat"]'); await h.click("[data-sf-confirm]"); await h.click('[data-sf-commit="jurnal"]');
    }),
    "svc-11c": svc("events", async (h) => { await h.click('[data-sf-toggle="jurnal"]'); }),
    "svc-11d": svc("events", async (h) => { await h.click("[data-svc-event] .e-permits-timeline__link"); }),
    "svc-11e": svc("events", async (h) => {
      const link = [...document.querySelectorAll("[data-svc-event]")].find((li) => /SIA GEAP/.test(li.textContent));
      (link || await h.find("[data-svc-event]")).querySelector(".e-permits-timeline__link").click(); await h.wait(300);
    }),
    "svc-11f": svc("events", async (h) => { await h.click("[data-svc-events-sort]"); }),

    /* ---- Logare în Back Office / Admin Portal (US-105, US-110; US-107 / US-109 states) ---- */
    "auth-01": { page: "bo-login.html", ready: "[data-bo-login] h1" },
    "auth-01a": { page: "bo-login.html", params: { portal: "admin" }, ready: "[data-bo-login] h1" },
    "auth-01b": { page: "bo-login.html", params: { view: "redirecting" }, ready: "[data-bo-login] h1" },
    "auth-02": { page: "mpass-test.html", params: { return: "bo-login.html?mpass=ok&as=activ" }, ready: "h1" },
    "auth-03": { page: "bo-login.html", params: { mpass: "ok", as: "fara-cont" }, ready: "[data-bo-login] h1" },
    "auth-04": { page: "bo-login.html", params: { view: "retrying" }, ready: "[data-bo-login] h1" },
    "auth-04a": { page: "bo-login.html", params: { view: "unavailable" }, ready: "[data-bo-login] h1" },
    /* Dosare · 01 statusuri (specialist) */
    "dos-01": dos(SPEC, "depus"),
    "dos-01a": dos(SPEC, "inExaminare"),
    "dos-01b": dos(SPEC, "inExaminare", "general", { suspendat: "1" }),
    "dos-01c": dos(SPEC, "asteaptaPlata"),
    "dos-01d": dos(SPEC, "spreCoordonare"),
    "dos-01e": dos(SPEC, "spreSemnare"),
    "dos-01f": dos(SPEC, "semnat"),
    "dos-01g": dos(SPEC, "eliberat"),
    "dos-01h": dos(SPEC, "respins", "general", { decizia: "respingere" }),
    /* one tab set for every dossier (propunere A. Pascalov, 14.10): Taxe / Avize are there as soon
       as the request type can produce them — empty until the step that generates them */
    "dos-01i": dos(SPEC, "depus", "taxe"),
    "dos-01j": dos(SPEC, "depus", "avize"),
    /* Autorizație sanitară · Prelungire: the request type has „Necesită avizare” off → no Avize tab */
    "dos-01k": dosOf("D-2026-004498", SPEC, "taxe"),
    /* Respins → Taxe: „Nicio taxă · Pentru acest dosar nu s-au generat taxe.” (Figma 01l) */
    "dos-01l": dos(SPEC, "respins", "taxe", { decizia: "respingere" }),
    /* 2026-10-20 · dropdown item size: the dossier case-actions menu open (two-line items: title + description) */
    "dos-01m": dos(SPEC, "inExaminare", "general", {}, async (h) => { await h.click(".e-permits-case-actions__trigger"); await h.find("#case-actions-menu:not([hidden])"); }),
    /* 02 acțiuni pe rol */
    "dos-02": dos(SUP, "depus"),
    "dos-02a": dos(SPEC, "inExaminare"),
    "dos-02b": dos(SPEC, "inExaminare", "general", { suspendat: "1" }),
    "dos-02c": dos(SPEC, "inExaminare", "taxe"),
    "dos-02d": dos(SPEC, "asteaptaPlata"),
    "dos-02e": dos(SPEC, "inExaminare", "decizie"),
    "dos-02f": dos(SUP, "spreCoordonare"),
    "dos-02g": dos(DIR, "spreSemnare"),
    "dos-02h": dos(SUP, "inExaminare", "general", { suspendat: "1" }),
    "dos-02i": dos(DIR, "inExaminare", "general", { suspendat: "1" }),
    "dos-02j": dos(SPEC, "spreCoordonare"),
    "dos-02k": dos(LOCAL, "inExaminare"),
    /* Specialist at „Crearea proiectului de act permisiv” (Figma 02e): ?pas=node17 = the act-project step;
       l = the step menu open, m = the act-project form (Înainte) open */
    "dos-02l": dos(SPEC, "inExaminare", "general", { pas: "node17" }, redistMenu),
    "dos-02m": dos(SPEC, "inExaminare", "general", { pas: "node17" }, async (h) => { await redistMenu(h); await h.click("[data-case-action='inainteAct']"); await h.find("#case-action-modal.is-active #case-valabilDin, #case-action-modal.is-active input"); }),
    /* long act-project form example (dev question „how do we make it wider?”): n = wide dialog (modal--lg), o = drawer--lg */
    "dos-02n": dos(SPEC, "inExaminare", "general", { pas: "node17", forma: "lunga" }, async (h) => { await redistMenu(h); await h.click("[data-case-action='inainteAct']"); await h.find("#case-action-modal.is-active #case-tipCertificat"); }),
    "dos-02o": dos(SPEC, "inExaminare", "general", { pas: "node17", forma: "lunga-panou" }, async (h) => { await redistMenu(h); await h.click("[data-case-action='inainteAct']"); await h.find("[data-case-drawer]:not([hidden]) #case-tipCertificat"); }),
    /* 03 taxe și plăți */
    "dos-03": dos(SPEC, "inExaminare", "taxe"),
    "dos-03a": dos(SPEC, "asteaptaPlata", "taxe"),
    "dos-03b": dos(SPEC, "asteaptaPlata", "taxe"),
    "dos-03c": dos(SPEC, "asteaptaPlata", "taxe"),
    "dos-03d": dos(SPEC, "asteaptaPlata", "notificari"),
    "dos-03e": dos(SPEC, "spreCoordonare", "taxe"),
    /* 04 celelalte tab-uri */
    "dos-04": dos(SPEC, "inExaminare", "solicitare"),
    "dos-04a": dos(SPEC, "inExaminare", "avize"),
    /* the aviz details modal (Figma GEAP 2.0 9727:13723), opened from the first Avize row */
    "dos-04b": dos(SPEC, "inExaminare", "avize", {}, async (h) => { await h.click("[data-dosar-detail-row^=\"avize|\"]"); await h.find("#dosar-detail-modal.is-active"); await h.wait(400); }),
    "dos-04c": dos(SPEC, "semnat", "decizie"),
    "dos-04d": dos(SPEC, "semnat", "documente"),
    "dos-04e": dos(SPEC, "semnat", "documente", {}, async (h) => { await docEye("Extras MPower", "documente")(h); }),
    "dos-04f": dos(SPEC, "inExaminare", "jurnal"),
    /* 04g–04m Detalii solicitare › Documente însoțitoare (2026-10-14): the story dossier is a Duplicat
       (post-process) → the previous act from MDocs first; the row (Enter = docEye) → the document modal (page preview +
       details; „Descarcă” only in its footer — no ⋮ on document rows since 2026-10-20); the row click → the same
       modal; a first issue (Eliberare) dossier; the empty state (&documente=0) */
    "dos-04g": dos(SPEC, "inExaminare", "solicitare", {}, async (h) => { await h.scroll(".e-permits-stack-section"); }),
    /* doc-name-open-v1: a hovered document row underlines its name (the row stays the one control) */
    "dos-04g1": dos(SPEC, "inExaminare", "solicitare", {}, async (h) => { await h.scroll(".e-permits-stack-section"); (await h.find("[data-dosar-detail-row]")).setAttribute("data-demo-hover", ""); }),
    "dos-04h": dos(SPEC, "inExaminare", "solicitare", {}, async (h) => { await docEye("Declarație")(h); }),
    "dos-04i": dos(SPEC, "inExaminare", "solicitare", {}, async (h) => { await docEye("Actul permisiv emis anterior")(h); }),
    "dos-04j": dos(SPEC, "inExaminare", "solicitare", {}, async (h) => { await docRow("Declarație", "insotitoare")(h); }),
    "dos-04k": { ...dosOf("D-2026-004559", SPEC, "solicitare"), run: async (h) => { await h.scroll(".e-permits-stack-section"); } },
    "dos-04l": { ...dosOf("D-2026-004559", SPEC, "solicitare"), run: async (h) => { await docEye("Extras din Registrul")(h); } },
    "dos-04m": dos(SPEC, "inExaminare", "solicitare", { documente: "0" }, async (h) => { await h.scroll(".e-permits-dosar-profil__section", "Acte necesare"); }),
    /* 04n–04t Documente generate + Act/Decizie = the însoțitoare pattern (2026-10-14): grouped by flow step,
       blue icon + „Generat”, number · file · size · Generat … · de … · Semnat electronic de …; the row (Enter) →
       the same document modal with the page preview (its footer has „Descarcă”); the row click → the modal; a
       signed act; a draft („Proiect”) */
    "dos-04n": dos(SPEC, "eliberat", "documente"),
    "dos-04o": dos(SPEC, "eliberat", "documente", {}, async (h) => { await docEye("Cererea depusă", "documente")(h); }),
    "dos-04p": dos(SPEC, "eliberat", "documente", {}, async (h) => { await docEye("Confirmarea achitării", "documente")(h); }),
    "dos-04q": dos(SPEC, "eliberat", "documente", {}, async (h) => { await docRow("Proiectul actului", "documente")(h); }),
    "dos-04r": dos(SPEC, "spreSemnare", "documente", {}, async (h) => { await docEye("Proiectul actului", "documente")(h); }),
    "dos-04s": dos(SPEC, "eliberat", "decizie", {}, async (h) => { await docEye("Act permisiv", "acte")(h); }),
    "dos-04t": dos(SPEC, "respins", "decizie", { decizia: "respingere" }, async (h) => { await docEye("Decizie de respingere", "acte")(h); }),
    /* doc-viewer-tabs-v1 (2026-11-16, PO + user review): the docked document viewer in its 3 modes — dvm-01 metadata
       (Extras MPower: grouped details only), dvm-02 pdf (an uploaded declaration: A4 + signature card), dvm-03 both ·
       „Previzualizare” (the generated request), dvm-03a both · „Detalii” (grouped sections, all open — doc-meta-flat-v1),
       dvm-03b „Detalii” scrolled to the last sections (Istoric, Date tehnice) */
    "dvm-01": dos(SPEC, "semnat", "documente", {}, async (h) => { await docEye("Extras MPower", "documente")(h); await h.find("#dosar-detail-modal.is-active .e-permits-doc-viewer--data"); }),
    "dvm-02": dos(SPEC, "inExaminare", "solicitare", {}, async (h) => { await docEye("Declarație")(h); await h.find("#dosar-detail-modal.is-active [data-dosar-doc-canvas]"); }),
    "dvm-03": dos(SPEC, "eliberat", "documente", {}, async (h) => { await docEye("Cererea depusă", "documente")(h); await h.find("#dosar-detail-modal.is-active [data-doc-viewer-tabs]"); }),
    "dvm-03a": dos(SPEC, "eliberat", "documente", {}, async (h) => { await docEye("Cererea depusă", "documente")(h); await h.click('#dosar-detail-modal [data-doc-viewer-tab="data"]'); await h.find("#dosar-detail-modal .e-permits-doc-viewer--data .e-permits-dosar-profil__section"); }),
    "dvm-03b": dos(SPEC, "eliberat", "documente", {}, async (h) => { await docEye("Cererea depusă", "documente")(h); await h.click('#dosar-detail-modal [data-doc-viewer-tab="data"]'); await h.scroll("#dosar-detail-modal .e-permits-dosar-profil__section-title", "Date tehnice"); }),
    /* doc-print-v1 + pd-readonly-v1 (2026-12-08, PO comments): „Imprimă” in the shared viewer (dvm-03 = generated form,
       dvm-04 = a pdf attachment) · the dossier's process read-only from Traiectoria dosarului › „Vezi procesul” */
    "dvm-04": dos(SPEC, "inExaminare", "solicitare", {}, async (h) => { await docEye("Declarație")(h); await h.find("#dosar-detail-modal.is-active [data-doc-viewer-print]"); }),
    "pdv-01": dos(SPEC, "inExaminare", "general", {}, async (h) => { await h.click("[data-case-process-view]"); await h.find(".e-permits-builder--process.is-read-only [data-pd-ready='true'], [data-pd-root].is-read-only[data-pd-ready='true']"); await h.wait(600); }),
    "pdv-01a": dos(SPEC, "inExaminare", "general", {}, async (h) => { await h.scroll(".e-permits-trajectory-section"); await h.find("[data-case-process-view]"); }),
    /* machete-mdocs-v1 (2026-10-25, Feature 96074 · US-306…US-311): the MDocs standard template in every generated-document
       viewer — BO dossier (cerere, certificat, notificare, decizie de refuz, act), MDocs error / retry / no right, the
       generation in the journal; EVO Cabinet (cerere, certificat, decizie de refuz / suspendare, act, draft without PDF);
       FO certificate; RAP act page 2 (simplified header) */
    "mdoc-01": dos(SPEC, "eliberat", "documente", {}, async (h) => { await docEye("Cererea depusă", "documente")(h); }),
    "mdoc-02": dos(SPEC, "eliberat", "documente", {}, async (h) => { await docEye("Certificat constatator", "documente")(h); }),
    "mdoc-03": dos(SPEC, "inExaminare", "notificari", {}, async (h) => { await docRow("Înregistrarea cererii", "notificari")(h); }),
    "mdoc-04": dos(SPEC, "inExaminare", "notificari", { mdocs: "reincercare" }),
    "mdoc-05": dos(SPEC, "respins", "decizie", { decizia: "respingere" }, async (h) => { await docEye("Decizie de respingere", "acte")(h); }),
    "mdoc-06": dos(SPEC, "eliberat", "decizie", {}, async (h) => { await docEye("Act permisiv", "acte")(h); }),
    "mdoc-07": dos(SPEC, "eliberat", "documente", { mdocs: "eroare" }, async (h) => { await docEye("Cererea depusă", "documente")(h); }),
    "mdoc-08": dos(SPEC, "eliberat", "documente", { mdocs: "eroare" }, async (h) => { await docEye("Cererea depusă", "documente")(h); await h.click("#dosar-detail-modal [data-dosar-mdoc-retry]"); await h.wait(400); }),
    "mdoc-09": dos(SPEC, "eliberat", "documente", { mdocs: "acces" }, async (h) => { await docEye("Cererea depusă", "documente")(h); }),
    "mdoc-10": dos(SPEC, "eliberat", "documente", {}, async (h) => { await docEye("Cererea depusă", "documente")(h); await h.click("#dosar-detail-modal [data-dosar-detail-close]"); await h.wait(400); await h.click('[data-dosar-tab="jurnal"]'); }),
    "mdoc-11": smDosar("d-izvoras", async (h) => { await h.click('[data-sm-tab="solicitare"]'); await h.scroll(".cab-docs"); await h.click('.cab-doc[data-cab-doc$="|cerere"]'); await h.wait(400); }),
    "mdoc-12": smDosar("d-izvoras", async (h) => { await h.click('[data-sm-tab="solicitare"]'); await h.scroll(".cab-docs"); await h.click('.cab-doc[data-cab-doc$="|certificat"]'); await h.wait(400); }),
    "mdoc-13": smDosar("d-nota", async (h) => { await smHeadAct(h, "download"); await h.wait(400); }),
    "mdoc-14": smDosar("d-piata-susp", async (h) => { await h.click('[data-sm-tab="act"]'); await h.click('[data-sm-panel="act"] [data-sm-action="download"]'); await h.wait(400); }),
    "mdoc-15": ppCab(async (h) => { await h.click("[data-cab-card='act-izvoras'] .e-permits-fo-lib-item__title"); await h.click("[data-cab-view-act]"); await h.find("[data-rap-act-data].is-active [data-rap-data-generate]"); await h.wait(250); await h.click("[data-rap-act-data].is-active [data-rap-data-generate]"); await h.find("[data-rap-act-modal]:not([hidden]) [data-rap-act-canvas]"); }),
    "mdoc-16": smDosar("d-spicul", async (h) => { await h.click('[data-sm-tab="solicitare"]'); }),
    "mdoc-17": foReq(7, { paid: "1" }, async (h) => { await h.click("[data-fo-finish-document]"); await h.wait(400); }),
    "mdoc-18": {
      page: "rap-evo/index.html", params: { act: "rap-0016" }, ready: "[data-rap-profile-view]:not([hidden]) h1",
      run: async (h) => {
        await h.click("[data-rap-view-document]"); await h.find("[data-rap-act-data].is-active [data-rap-data-generate]"); await h.wait(250);
        await h.click("[data-rap-act-data].is-active [data-rap-data-generate]"); await h.find("[data-rap-act-modal]:not([hidden]) .rap-act-doc"); await h.wait(300);
        document.querySelectorAll("[data-rap-act-modal]:not([hidden]) .e-permits-doc-page")[1]?.scrollIntoView({ block: "start" });
      }
    },
    /* mdocs-system-v1 (2026-10-25): the specimen of the MDocs document system — foundations, every module + variant, every
       template paginated on A4 (the visual spec Figma copies); -z = the locked / editable zones outlined (US-306 AC-01 / 06) */
    "mdoc-sys": { page: "mdocs-specimen.html", ready: ".e-permits-mdoc-spec[data-ready]" },
    "mdoc-sys-z": { page: "mdocs-specimen.html", params: { zone: "1" }, ready: ".e-permits-mdoc-spec[data-ready]" },
    /* audit-context-v1 (2026-10-25, US-262): context + correlation id on the journal rows and in the event detail */
    "audit-01": svc("events"),
    "audit-02": svc("events", async (h) => { await h.click("[data-svc-event] .e-permits-timeline__link"); }),
    "audit-03": svc("events", async (h) => { const item = [...document.querySelectorAll("[data-svc-event]")].find((el) => /SIA GEAP/.test(el.textContent)); item?.querySelector(".e-permits-timeline__link")?.click(); await h.wait(400); }),
    "audit-04": svc("events", async (h) => { const item = [...document.querySelectorAll("[data-svc-event]")].find((el) => /Eroare la sincronizare/.test(el.textContent)); item?.querySelector(".e-permits-timeline__link")?.click(); await h.wait(400); }),
    "audit-05": dos(SPEC, "inExaminare", "jurnal"),
    "audit-06": dos(SPEC, "inExaminare", "jurnal", {}, async (h) => { const item = [...document.querySelectorAll("[data-dosar-event]")].find((el) => /Dosar depus/.test(el.textContent)); item?.querySelector(".e-permits-timeline__link")?.click(); await h.wait(400); }),
    "audit-07": dos(SPEC, "eliberat", "documente", {}, async (h) => { await docEye("Cererea depusă", "documente")(h); await h.click("#dosar-detail-modal [data-dosar-detail-close]"); await h.wait(400); await h.click('[data-dosar-tab="jurnal"]'); await h.click('[data-dosar-event="0"] .e-permits-timeline__link'); await h.wait(400); }),
    "audit-08": dos(SPEC, "eliberat", "documente", { mdocs: "acces" }, async (h) => { await docEye("Cererea depusă", "documente")(h); await h.click("#dosar-detail-modal [data-dosar-detail-close]"); await h.wait(400); await h.click('[data-dosar-tab="jurnal"]'); await h.click('[data-dosar-event="0"] .e-permits-timeline__link'); await h.wait(400); }),
    /* aud-263-v1 (US-263, 2026-11-10): the ONE shared „Modificări” table (Câmp · Valoare anterioară · Valoare nouă) in every
       event-detail modal — dossier correction by the specialist (6 rows, a list = Adăugat / Eliminat), the automated change
       by SIA GEAP (no IP, AC-23), a consultation without changes (AC-20, no section), a service passport change with lists */
    "aud-263-01": dos(SPEC, "inExaminare", "jurnal", {}, async (h) => { await h.click("[data-dosar-event] .e-permits-timeline__link", "Modificarea datelor"); await h.find("#dosar-detail-modal.is-active .e-permits-audit-changes"); }),
    "aud-263-01a": dos(SPEC, "inExaminare", "jurnal", {}, async (h) => { await h.click("[data-dosar-event] .e-permits-timeline__link", "Modificarea datelor"); const t = await h.find("#dosar-detail-modal.is-active .e-permits-audit-changes"); t.scrollIntoView({ block: "start" }); await h.wait(200); }),
    "aud-263-02": dos(SPEC, "inExaminare", "jurnal", {}, async (h) => { const item = [...document.querySelectorAll("[data-dosar-event]")].filter((el) => /Modificarea datelor/.test(el.textContent)).find((el) => /SIA GEAP/.test(el.textContent)); item?.querySelector(".e-permits-timeline__link")?.click(); (await h.find("#dosar-detail-modal.is-active .e-permits-audit-changes")).scrollIntoView({ block: "start" }); await h.wait(200); }),
    "aud-263-03": dos(SPEC, "inExaminare", "jurnal", {}, async (h) => { await h.click("[data-dosar-event] .e-permits-timeline__link", "Vizualizare dosar"); await h.find("#dosar-detail-modal.is-active"); }),
    "aud-263-04": svc("events", async (h) => { await h.fill("[data-svc-events-search]", "Modificarea datelor", { leave: false }); await h.wait(300); await h.click("[data-svc-event] .e-permits-timeline__link"); (await h.find("#dosar-detail-modal.is-active .e-permits-audit-changes")).scrollIntoView({ block: "start" }); await h.wait(200); }),
    /* 05 liste pe rol */
    "dos-05": dosList(SPEC),
    "dos-05a": dosList(SUP),
    /* BO Dosare „Filtrare avansată” — the reference the eKYC lists copy (2026-10-19): bar open, Statut
       popover, Statut applied (js/facet-filter.js; the BO keeps the bar on phones, no sheets) */
    "dos-05b": { ...dosList(SPEC), run: async (h) => { await h.click("[data-workplace-filter-toggle]"); } },
    /* desktop = button → chip → popover (→ Confirmă → Aplică); phones (phone-toolbar-v2: the BO registries are in the shared
       phone mode too) = the icon-only „Filtre” → the all-filters sheet (→ „Arată N rezultate”) — the eKYC helpers */
    "dos-05c": { ...dosList(SPEC), run: ekFacet("status") },
    "dos-05d": { ...dosList(SPEC), run: async (h) => { await ekPick("status", ["În examinare"])(h); await ekCommit(h); } },

    /* ---- dst · US-114 Distribuirea dosarului (manuală), Azure 90759 (dist-picker-v1, 2026-11-16) ----
       01 Supervisor's form (AC-08…11, AC-20) · 01a the list open: load + norm, „Fără competență” (AC-18), absent =
       disabled (AC-17) · 01b a specialist without competence chosen · 01c search „na” · 02 the Specialist in the flow without
       Supervisor: own name, locked (AC-19) · 03 both errors (AC-21, AC-22 spaces only) · 04 done (AC-25 toast) · 05 system
       error, the form stays open (AC-29 / AC-30) · 05a the failed attempt in the journal (AC-33) */
    "dst-01": dos(SUP, "depus", "general", {}, distOpen),
    "dst-01a": dos(SUP, "depus", "general", {}, async (h) => { await distOpen(h); await comboOpen(h); }),
    "dst-01b": dos(SUP, "depus", "general", {}, async (h) => { await distOpen(h); await comboPick(h, "sp3"); }),
    "dst-01c": dos(SUP, "depus", "general", {}, async (h) => { await distOpen(h); await comboOpen(h); await h.fill("#case-specialist-menu [data-fo-caem-search]", "na", { leave: false }); }),
    "dst-02": dos(SPEC, "depus", "general", { flux: "simplu" }, distOpen),
    "dst-03": dos(SUP, "depus", "general", {}, async (h) => { await distOpen(h); await h.fill("#case-instructiuni", "   "); await h.click("#case-action-modal [data-case-submit]"); await h.wait(300); }),
    "dst-04": dos(SUP, "depus", "general", {}, async (h) => { await distOpen(h); await comboPick(h, "sp2"); await h.click("#case-action-modal [data-case-submit]"); await h.find(".toast"); }),
    "dst-05": dos(SUP, "depus", "general", { distribuie: "eroare" }, async (h) => { await distOpen(h); await comboPick(h, "sp2"); await h.click("#case-action-modal [data-case-submit]"); await h.find(".toast"); }),
    "dst-05a": dos(SUP, "depus", "jurnal", { distribuie: "eroare" }, async (h) => { await distOpen(h); await comboPick(h, "sp2"); await h.click("#case-action-modal [data-case-submit]"); await h.find(".toast"); await h.click("#case-action-modal [data-case-close]"); await h.wait(400); }),

    /* ---- Dosare · 06 Redistribuire (US-295, Azure 96012; bo-dossier-flows-v1) ----
       06 Supervisor's header menu with „Redistribuie” · 06a the dialog (Manual) · 06b a specialist without competence
       (AC-16 warning) · 06c empty submit (AC-06 / AC-15) · 06d Automat · 06e done (toast, new Specialist) · 06f the
       journal entry (AC-14) · 06g the operation fails (AC-19) · 06h Automat without a candidate (AC-08) · 06i the
       Director: no „Redistribuie” (AC-01) · 06j „Dosarele subdiviziunii” · 06k 3 rows selected · 06l one specialist's
       open cases, all selected (AC-17) · 06m bulk dialog (Manual; „În nedistribuite” removed, redist-modes-v1) · 06n bulk done */
    "dos-06": dos(SUP, "inExaminare", "general", {}, redistMenu),
    "dos-06a": dos(SUP, "inExaminare", "general", {}, redistOpen),
    "dos-06b": dos(SUP, "inExaminare", "general", {}, async (h) => { await redistOpen(h); await comboPick(h, "sp3"); }),
    "dos-06c": dos(SUP, "inExaminare", "general", {}, async (h) => { await redistOpen(h); await h.click("#case-action-modal [data-case-submit]"); }),
    "dos-06d": dos(SUP, "inExaminare", "general", {}, async (h) => { await redistOpen(h); await h.click("#case-action-modal [data-case-choice='automat']"); }),
    "dos-06e": dos(SUP, "inExaminare", "general", {}, redistDone),
    "dos-06f": dos(SUP, "inExaminare", "general", {}, async (h) => { await redistDone(h); await h.click("[data-dosar-tab='jurnal']"); }),
    "dos-06g": dos(SUP, "inExaminare", "general", { redistribuire: "eroare" }, redistDone),
    "dos-06h": dos(SUP, "inExaminare", "general", { candidati: "0" }, async (h) => { await redistOpen(h); await h.click("#case-action-modal [data-case-choice='automat']"); await h.fill("#case-motiv", "Specialistul pleacă din subdiviziune."); await h.click("#case-action-modal [data-case-submit]"); await h.find(".toast"); }),
    /* dist-picker-v1: the „Responsabil nou” two-line list open */
    "dos-06q": dos(SUP, "inExaminare", "general", {}, async (h) => { await redistOpen(h); await comboOpen(h); }),
    "dos-06i": dos(DIR, "inExaminare", "general", {}, redistMenu),
    "dos-06j": subList(),
    "dos-06k": subList(async (h) => { for (let i = 0; i < 3; i += 1) await h.nth("[data-workplace-select-row]", i); }),
    "dos-06l": subList(async (h) => { await ekPick("specialist", ["Mihai Grosu"])(h); await ekCommit(h); await h.click("[data-workplace-select-all]"); }),
    "dos-06m": subList(async (h) => { await ekPick("specialist", ["Mihai Grosu"])(h); await ekCommit(h); await h.click("[data-workplace-select-all]"); await h.click("[data-workplace-redistribute]"); }),
    "dos-06o": dos(SUP, "inExaminare", "general", { candidati: "0" }, async (h) => { await redistOpen(h); await h.click("#case-action-modal [data-case-choice='automat']"); }),
    "dos-06p": subList(async (h) => { for (let i = 0; i < 3; i += 1) await h.nth("[data-workplace-select-row]", i); await h.click("[data-workplace-redistribute]"); await h.click("#case-action-modal [data-case-choice='automat']"); }),
    "dos-06n": subList(async (h) => { for (let i = 0; i < 3; i += 1) await h.nth("[data-workplace-select-row]", i); await h.click("[data-workplace-redistribute]"); await h.click("#case-action-modal [data-case-choice='automat']"); await h.fill("#case-motiv", "Echilibrarea încărcării în subdiviziune."); await h.click("#case-action-modal [data-case-submit]"); await h.find(".toast"); }),

    /* ---- dist-mode-v1 (2026-10-30): random vs manual distribution, shown on the assignment ----
       07 profile, distributed at random (header „Specialist” caption, trajectory „aleatoriu · Sistem”, Repartizat de SIA
       GEAP) · 07a the same, by a supervisor · 07b „Dosarele subdiviziunii”: the Specialist cell's second line + the facet
       „Mod distribuire: Aleatoriu” applied · 07c Jurnal: „Distribuit aleatoriu către …” (SIA GEAP) · 07d Jurnal, manual ·
       07e Registru Dosare filtered on „Mod distribuire: Manual” (actor cell's second line) */
    "dos-07": dos(SPEC, "inExaminare", "general", { distribuire: "automata" }),
    "dos-07a": dos(SPEC, "inExaminare", "general", { distribuire: "manuala" }),
    "dos-07b": subList(async (h) => {
      /* desktop: the facet waits in „Mai multe” until it holds a value */
      if (!ekPhone()) {
        await ekFilterOpen(h);
        if (!document.querySelector('[data-filter-facet="modDistribuire"]')) { await h.click("[data-filter-more]"); await h.click('[data-filter-more-facet="modDistribuire"]'); }
        else await h.click('[data-filter-facet="modDistribuire"]');
        await ekTick(h, ["Aleatoriu"]); await h.click("[data-filter-confirm]"); await ekCommit(h);
        return;
      }
      await ekPick("modDistribuire", ["Aleatoriu"])(h);
    }),
    "dos-07c": dos(SPEC, "inExaminare", "jurnal", { distribuire: "automata" }),
    "dos-07d": dos(SPEC, "inExaminare", "jurnal", { distribuire: "manuala" }),
    "dos-07e": { flow: "back-office", as: SUP, hash: "#reg-dosare", ready: "[data-registry-kind='reg-dosare'] tr[data-workplace-row]", run: async (h) => {
      window.GEAPShellApi.setRegistryFilters("reg-dosare", { modDistribuire: ["Manual"] });
      document.querySelector('[data-nav-item][data-nav-id="reg-dosare"]').click(); await h.wait(600);
    } },

    /* ---- dist-actions-v1 (2026-10-27) · US-296 Refuzul executantului (Azure 96013) ----
       ref-01 the executant's menu: „Refuză dosarul” red, last (AC-01) · 01a the Supervisor: no refusal (AC-01) · 02 the
       examination started: blocked with the reason (AC-02) · 03 the service does not allow it: absent (AC-03) · 03a
       Setări › Examinare „Refuzul dosarului de către executant” + roles (AC-03) · 04 the dialog, manual service · 04a the
       dialog, automatic service · 05 empty reason (AC-04) · 06 refused, manual → back in „Dosarele mele” without the
       case + toast (AC-05, AC-07) · 06a refused, automatic → redistributed (AC-08, AC-10) · 06b automatic, nobody left →
       „Dosare nedistribuite” (AC-09) · 07 the Supervisor opens the refused case: „Spre distribuire” card (AC-07, AC-13)
       · 07a its journal: refusal + reason + decision link + Local Admin notified (AC-06, AC-12, AC-14, AC-16) · 07b its
       notifications: supervisors + Local Admin (AC-11, AC-12) · 07c „Dosare nedistribuite” with the „Motiv” column ·
       07d automatic service: the new executant notified (AC-10) · 08 the refusal fails (AC-15) */
    "ref-01": dos(SPEC, "inExaminare", "general", {}, redistMenu),
    "ref-01a": dos(SUP, "inExaminare", "general", {}, redistMenu),
    "ref-02": dos(SPEC, "inExaminare", "general", { examinare: "inceputa" }, redistMenu),
    "ref-03": dos(SPEC, "inExaminare", "general", { refuz: "nepermis" }, redistMenu),
    "ref-03a": svc("settings", async (h) => { await distNav(h); (await h.find('[data-cfg-switch="refusal"]')).closest(".e-permits-cfg-cascade").scrollIntoView({ block: "center" }); await h.wait(300); }),
    "ref-04": dos(SPEC, "inExaminare", "general", {}, refOpen),
    "ref-04a": dos(SPEC, "inExaminare", "general", { distribuire: "automata" }, refOpen),
    "ref-05": dos(SPEC, "inExaminare", "general", {}, async (h) => { await refOpen(h); await h.click("#case-action-modal [data-case-submit]"); }),
    "ref-06": { ...dos(SPEC, "inExaminare", "general", {}, refDone), ready: ".e-permits-trajectory" },
    "ref-06a": { ...dos(SPEC, "inExaminare", "general", { distribuire: "automata" }, refDone), ready: ".e-permits-trajectory" },
    "ref-06b": { ...dos(SPEC, "inExaminare", "general", { distribuire: "automata", candidati: "0" }, refDone), ready: ".e-permits-trajectory" },
    "ref-07": dos(SUP, "inExaminare", "general", { transfer: "refuz" }),
    "ref-07a": dos(SUP, "inExaminare", "jurnal", { transfer: "refuz" }),
    "ref-07b": dos(SUP, "inExaminare", "notificari", { transfer: "refuz" }),
    "ref-07c": { flow: "back-office", as: SUP, params: { transfer: "refuz" }, hash: "#unassigned", ready: "tr[data-workplace-row]" },
    "ref-07d": dos(SUP, "inExaminare", "notificari", { transfer: "refuz", distribuire: "automata" }),
    "ref-08": dos(SPEC, "inExaminare", "general", { refuz: "eroare" }, refDone),

    /* ---- US-297 Trecerea automată în „Dosare nedistribuite” (Azure 96014) — Mihai Grosu (user-1 = specialist sp2) ----
       nedist-01 removing „Specialist · CSP Chișinău”: the confirmation says his open cases of that role move (AC-02) ·
       01a confirmed: toast (AC-02, AC-05) · 02 removing „Specialist ghișeu · CSP Cahul”: the cases stay (AC-03) · 03
       inactivating: all open cases move (AC-04) · 03a confirmed · 03b the user's journal (AC-13) · 04 the Supervisor's
       „Dosare nedistribuite” after the revocation (Motiv „Revocarea rolului”, AC-02 / AC-05) · 04a after the
       deactivation · 05 a moved case: „Spre distribuire” card, term kept (AC-05, AC-06, AC-10) · 05a its journal: closed
       assignment + new decision linked + reason (AC-06, AC-07, AC-13) · 05b its notifications: supervisors, specialist +
       count (AC-09) · 06 a transfer fails: toast (AC-12) · 06a the failed case's journal: „Eșuat”, still with Mihai
       (AC-12) · 07 the Supervisor distributes a moved case manually (AC-11) · 08 an absence does not move cases (AC-08) */
    "nedist-01": usr("roles", async (h) => { await rowMenu0(h); await h.click("[data-combo-remove]"); }),
    "nedist-01a": usr("roles", async (h) => { await rowMenu0(h); await h.click("[data-combo-remove]"); await h.click("[data-service-confirm-ok]"); await h.find(".toast"); }),
    "nedist-02": usr("roles", async (h) => { await h.nth("[data-user-profile] .e-permits-stack__item [data-stack-menu-trigger]", 1); await h.click("[data-user-profile] .e-permits-stack__menu:not([hidden]) [data-combo-remove]"); }),
    "nedist-03": usr("general", async (h) => { await headerMenu(h); await h.click("[data-user-profile-status-toggle]"); }),
    "nedist-03a": usr("general", async (h) => { await headerMenu(h); await h.click("[data-user-profile-status-toggle]"); await h.click("[data-service-confirm-ok]"); await h.find(".toast"); }),
    "nedist-03b": usr("general", async (h) => { await deactivate(h); await h.click('[data-user-profile-tab="events"], [data-user-tab="events"]'); }),
    "nedist-04": { flow: "back-office", as: SUP, params: { transfer: "revocare" }, hash: "#unassigned", ready: "tr[data-workplace-row]" },
    "nedist-04a": { flow: "back-office", as: SUP, params: { transfer: "dezactivare" }, hash: "#unassigned", ready: "tr[data-workplace-row]" },
    "nedist-05": nedistCase("general"),
    "nedist-05a": nedistCase("jurnal"),
    "nedist-05b": nedistCase("notificari"),
    "nedist-06": { ...usr("general", async (h) => { await headerMenu(h); await h.click("[data-user-profile-status-toggle]"); await h.click("[data-service-confirm-ok]"); await h.find(".toast"); }), params: { trecere: "eroare" } },
    "nedist-06a": nedistCase("jurnal", { trecere: "eroare" }),
    "nedist-07": nedistCase("general", {}, redistMenu),
    "nedist-08": absUser(ADMIN, "user-1", "absences", async (h) => { await absAdd(h); await absFill(h, { type: "Concediu medical", from: "26/10/2026", to: "30/10/2026", reason: "Certificat de concediu medical nr. 5120." }); await absSave(h); await h.find("#abs-open-cases"); }),

    /* ---- US-325 Raportul de distribuire (Azure 96398) — the reports live in „Jurnalul activităților” (dist-in-jurnal-v1,
       team decision 2026-10-28: the „Distribuire” tab was dropped; ids kept, 01b added) ----
       drep-01 Administrator Central: the journal with the automatic distribution events (title = link to the report;
       AC-02, AC-04, AC-05, AC-06) · 01a Administrator Local, own authority (AC-03) · 01b the „Distribuire” segment selected:
       the report list (as the old tab), newest first (AC-04) · 02 the first report, opened from its journal event: fields,
       complexity by factor, candidates (AC-08 … AC-14, AC-17) · 02a scrolled to the candidates: the „why” card + stacked list
       · 03 the redistribution after a refusal: „Ales fără extragere”, „Decizia anterioară” (AC-06, AC-15) · 03a scrolled
       to its candidates · 04 the journal of an attempt without candidate (AC-04) · 04a its report: everyone excluded · 04b
       scrolled to „Niciun candidat” + the Excluși group · 05 manual service: the plain „Dosar distribuit” event, no report,
       no chips (AC-07) · 06 the Specialist: sees the distribution events as plain events, no report link, no chips (AC-01)
       · 07 Administrator Local, another authority's case: same, no report access (AC-03) · 08 the consultation = an audit
       event in the same journal (AC-18) · 09 Automat redistribution → a new report (AC-06, runtime) */
    "drep-01": dos(ADMIN, "inExaminare", "jurnal", { rapoarte: "istoric" }),
    "drep-01a": dos(LOCAL, "inExaminare", "jurnal", { rapoarte: "istoric" }),
    "drep-01b": dos(ADMIN, "inExaminare", "jurnal", { rapoarte: "istoric" }, async (h) => { await h.click('[data-view-switch="dosar-jurnal"] [data-view-value="dist"]'); await h.wait(200); }),
    "drep-02": dos(ADMIN, "inExaminare", "jurnal", { rapoarte: "istoric" }, drepOpen("TD-004575-01")),
    "drep-02a": dos(ADMIN, "inExaminare", "jurnal", { rapoarte: "istoric" }, drepScroll("TD-004575-01")),
    "drep-03": dos(ADMIN, "inExaminare", "jurnal", { rapoarte: "istoric" }, drepOpen("TD-004575-02")),
    "drep-03a": dos(ADMIN, "inExaminare", "jurnal", { rapoarte: "istoric" }, drepScroll("TD-004575-02")),
    "drep-04": dos(ADMIN, "depus", "jurnal", { rapoarte: "fara-candidat" }),
    "drep-04a": dos(ADMIN, "depus", "jurnal", { rapoarte: "fara-candidat" }, drepOpen("TD-004575-01")),
    "drep-04b": dos(ADMIN, "depus", "jurnal", { rapoarte: "fara-candidat" }, drepScroll("TD-004575-01")),
    "drep-05": dos(ADMIN, "inExaminare", "jurnal"),
    "drep-06": dos(SPEC, "inExaminare", "jurnal", { rapoarte: "istoric" }),
    "drep-07": dos(LOCAL, "inExaminare", "jurnal", { autoritate: "alta", rapoarte: "istoric" }),
    "drep-08": dos(ADMIN, "inExaminare", "jurnal", { rapoarte: "istoric" }, async (h) => { await drepOpen("TD-004575-01")(h); await h.click("[data-case-drawer] [data-case-close]"); await h.wait(300); await h.click('[data-dosar-tab="jurnal"]'); }),
    "auth-05": { flow: "back-office", as: ADMIN, run: async (h) => { await h.click("[data-user-menu] .e-permits-shell__user-trigger"); } },
    "auth-05a": { page: "bo-login.html", params: { ended: "logout" }, ready: "[data-bo-login] h1" },
    "auth-05b": { page: "bo-login.html", params: { ended: "logout", portal: "admin" }, ready: "[data-bo-login] h1" },
    "auth-06": { page: "bo-login.html", params: { ended: "expired" }, ready: "[data-bo-login] h1" },
    /* ---- US-81 Selectarea rolului și a subdiviziunii la autentificare (role-context-v1, data/bo-context.json):
       07 several combinations, two authorities (ANSP: 7 cards incl. a role without subdivision; ANTA) — an inactive
       subdivision (CSP Orhei) and a deactivated role are left out · 07a the same in AdminPortal · 08 combinations
       without authority (group „Fără autoritate” first) · 08a a role without subdivision · 09 „Delegări”: only the
       Activă + current ones (a planned, an expired and a revoked one stay out) · 10 one combination → straight in (the
       login redirects to the BO) · 11 no role · 12 inactive account · 13 „Ieșire” → the login page · 14 a card chosen
       → the BO landing · 15 role without dashboard / folder → „Nu ai permisiunea…” · 16 AdminPortal → „Configurări
       servicii” · 16a AdminPortal without it → the first granted menu · 17 idle on the screen (?idle=4 s instead of
       15 min) → session expired */
    "auth-07": { page: "bo-login.html", params: { mpass: "ok", as: "activ", today: "2026-11-04" }, ready: "[data-ctx-list]" },
    /* choice-cards-v1: the search (from 8 combinations, PO proposal) — diacritics-insensitive match / no match; a
       collapsed group opened */
    "auth-07b": { page: "bo-login.html", params: { mpass: "ok", as: "activ", today: "2026-11-04" }, ready: "[data-ctx-list]", run: async (h) => { await h.fill("[data-ctx-search]", "chisinau", { leave: false }); } },
    "auth-07c": { page: "bo-login.html", params: { mpass: "ok", as: "activ", today: "2026-11-04" }, ready: "[data-ctx-list]", run: async (h) => { await h.fill("[data-ctx-search]", "vamal", { leave: false }); } },
    "auth-07d": { page: "bo-login.html", params: { mpass: "ok", as: "nume-lungi", today: "2026-11-04" }, ready: "[data-ctx-list]" },
    "ctx-02e": { flow: "back-office", as: "dg-specialist-2", params: { ctxUser: "nume-lungi" }, run: ctxOpen },
    "auth-09a": { page: "bo-login.html", params: { mpass: "ok", as: "delegat", today: "2026-11-04" }, ready: "[data-ctx-list]", run: async (h) => { await h.click("[data-ctx-group='delegari'] [data-fo-role-collapse-toggle]"); } },
    "auth-07a": { page: "bo-login.html", params: { mpass: "ok", as: "activ", portal: "admin", today: "2026-11-04" }, ready: "[data-ctx-list]" },
    "auth-08": { page: "bo-login.html", params: { mpass: "ok", as: "fara-autoritate", today: "2026-11-04" }, ready: "[data-ctx-list]" },
    "auth-08a": { page: "bo-login.html", params: { mpass: "ok", as: "fara-subdiviziune", today: "2026-11-04" }, ready: "[data-ctx-list]" },
    "auth-09": { page: "bo-login.html", params: { mpass: "ok", as: "delegat", today: "2026-11-04" }, ready: "[data-ctx-list]" },
    "auth-10": { page: "bo-login.html", params: { mpass: "ok", as: "unic", today: "2026-11-04" }, ready: "[data-bo-login] h1" },
    "auth-11": { page: "bo-login.html", params: { mpass: "ok", as: "fara-rol", today: "2026-11-04" }, ready: "[data-bo-login] h1" },
    "auth-12": { page: "bo-login.html", params: { mpass: "ok", as: "inactiv", today: "2026-11-04" }, ready: "[data-bo-login] h1" },
    "auth-13": { page: "bo-login.html", params: { mpass: "ok", as: "activ", today: "2026-11-04" }, ready: "[data-ctx-list]", run: async (h) => { await h.click("[data-bo-signout]"); } },
    "auth-14": { page: "bo-login.html", params: { mpass: "ok", as: "activ", today: "2026-11-04" }, ready: "[data-ctx-list]", run: async (h) => { await h.click("[data-ctx-card]", "Supervizor"); } },
    "auth-15": { flow: "back-office", as: "lm-auditor", params: { ctxUser: "auditor", ctxFresh: "1" }, ready: "[data-reg-page]:not([hidden]) .e-permits-empty, [data-reg-page]:not([hidden])" },
    "auth-16": { flow: "back-office", as: ADMIN, params: { ctxUser: "activ", ctxFresh: "1", portal: "admin" }, ready: ".e-permits-shell__user-trigger", delay: 1500 },
    "auth-16a": { flow: "back-office", as: "am-local-admin", params: { ctxUser: "fara-subdiviziune", ctxFresh: "1", portal: "admin" }, ready: ".e-permits-shell__user-trigger", delay: 1500 },
    "auth-17": { page: "bo-login.html", params: { mpass: "ok", as: "activ", idle: "4", today: "2026-11-04" }, ready: "[data-ctx-list]", run: async (h) => { await h.wait(5000); } },

    /* ---- US-82 Comutarea rolului și subdiviziunii în sesiune (role-context-v1): 01 the account menu with „Schimbă
       rolul” · 01a one combination → no entry (AC-02) · 02 the dialog, current context marked (AC-04) · 02a with
       „Delegări” · 02b combinations without authority · 03 a card chosen → switched, landing reloaded (AC-05/06) · 04
       unsaved edits → the warning first (AC-03) · 04a „Anulare” → no dialog, edits kept · 05 a combination withdrawn
       meanwhile → „Acces interzis” (AC-08) · 06 the switch in the user's journal (AC-09) */
    "ctx-01": { flow: "back-office", as: SPEC, run: async (h) => { await h.click("[data-user-menu] .e-permits-shell__user-trigger"); await h.find("[data-ctx-switch-open]"); } },
    "ctx-01a": { flow: "back-office", as: "vm-specialist-chisinau", params: { ctxUser: "unic" }, run: async (h) => { await h.click("[data-user-menu] .e-permits-shell__user-trigger"); } },
    "ctx-02": { flow: "back-office", as: SPEC, run: ctxOpen },
    /* the current role's group closed: „Rol curent: …” above the list + the tag on the closed header (2026-11-04) */
    "ctx-02g": { flow: "back-office", as: SPEC, run: async (h) => { await ctxOpen(h); await h.click("#ctx-switch-modal .e-permits-fo-auth__role-group.is-expanded [data-fo-role-collapse-toggle]"); await h.wait(400); } },
    "ctx-02a": { flow: "back-office", as: "mg-specialist-chisinau", params: { ctxUser: "delegat", today: "2026-11-04" }, run: ctxOpen },
    "ctx-02b": { flow: "back-office", as: "ir-central-admin", params: { ctxUser: "fara-autoritate" }, run: ctxOpen },
    "ctx-02c": { flow: "back-office", as: SPEC, run: async (h) => { await ctxOpen(h); await h.fill("#ctx-switch-modal [data-ctx-search]", "transport", { leave: false }); } },
    "ctx-02d": { flow: "back-office", as: "mg-specialist-chisinau", params: { ctxUser: "delegat", today: "2026-11-04" }, run: async (h) => { await ctxOpen(h); await h.click("#ctx-switch-modal [data-ctx-group='delegari'] [data-fo-role-collapse-toggle]"); } },
    "ctx-03": { flow: "back-office", as: SPEC, run: async (h) => { await ctxOpen(h); await h.click("#ctx-switch-modal [data-ctx-card]", "Supervizor"); await h.wait(600); } },
    "ctx-04": { flow: "back-office", as: ADMIN, hash: "#utilizator/user-1/permissions", run: async (h) => { await h.nth("[data-perm-switch]", 0); await h.wait(300); await ctxMenuItem(h); await h.find("#service-confirm-modal.is-active"); } },
    "ctx-04a": { flow: "back-office", as: ADMIN, hash: "#utilizator/user-1/permissions", run: async (h) => { await h.nth("[data-perm-switch]", 0); await h.wait(300); await ctxMenuItem(h); await h.click("#service-confirm-modal .modal--footer [data-close]"); await h.wait(300); } },
    "ctx-05": { flow: "back-office", as: "mg-specialist-chisinau", params: { ctxUser: "delegat", ctxRevoked: "mg-del-supervisor", today: "2026-11-04" }, run: async (h) => { await ctxOpen(h); await h.click("#ctx-switch-modal [data-ctx-group='delegari'] [data-fo-role-collapse-toggle]"); await h.click("#ctx-switch-modal [data-ctx-card='mg-del-supervisor']"); await h.find("#ctx-switch-modal [role='alert']"); } },
    "ctx-06": { flow: "back-office", as: "mg-specialist-chisinau", params: { ctxUser: "delegat", today: "2026-11-04" }, run: async (h) => {
      await ctxOpen(h); await h.click("#ctx-switch-modal [data-ctx-group='delegari'] [data-fo-role-collapse-toggle]"); await h.click("#ctx-switch-modal [data-ctx-card='mg-del-supervisor']"); await h.wait(600);
      await h.hash("#utilizator/user-1/events");
    } },

    /* ---- Administrare › Tarife (Figma page "BO -> Tarife") ---- */
    "trf-01": trf(),
    "trf-01a": trf(async (h) => { await h.click('[data-workplace-tab="draft"]'); }),
    "trf-01b": trf(async (h) => { await h.fill("[data-workplace-search]", "zzz", { leave: false }); }),
    "trf-02": trf(newTariff),
    /* Continuă on an empty step 1: the errors stay on „Detalii” */
    "trf-02a": trf(async (h) => { await newTariff(h); await h.click("[data-tariff-next]"); }),
    "trf-02b": trf(async (h) => { await newTariff(h); await h.click("#tariff-type"); }),
    "trf-02c": trf(async (h) => { await tariffStep2(h); await h.click("[data-tariff-formula]"); }),
    /* formula field: typed numbers and + − × ÷ ( ); variables only from „Inserează variabilă” */
    "trf-02e": trf(async (h) => { await tariffStep2(h); await h.click("[data-tariff-formula]"); await h.click('[aria-controls="tariff-var-picker"]'); }),
    "trf-02e1": trf(async (h) => { await tariffStep2(h); await h.click("[data-tariff-formula]"); await h.click('[aria-controls="tariff-var-picker"]'); await h.fill("[data-tariff-var-search]", "zzz", { leave: false }); }),
    "trf-02f": trf(async (h) => {
      await tariffStep2(h); await h.click("[data-tariff-formula]");
      await h.click('[aria-controls="tariff-var-picker"]'); await h.click('[data-tariff-var="suprafata_m2"]');
      await h.fill("#tariff-expression", "{{suprafata_m2}} * 2");
      await h.fill('[data-tariff-test="suprafata_m2"]', "120", { leave: false }); await h.click("[data-tariff-test-run]");
    }),
    /* Publică with errors on both tabs: the red dots, the first tab with an error opens */
    "trf-02g": trf(async (h) => { await tariffStep2(h); await h.click("[data-tariff-formula]"); await h.click('[data-tariff-save="publish"]'); }),
    "trf-02d": trf(async (h) => { await newTariff(h); await h.click('[data-tariff-drawer] .js-date-picker-toggle'); }),
    "trf-03": trf(editTariff("tf-taxa-stat-50")),
    "trf-03a": trf(editTariff("tf-vechi")),
    "trf-03b": trf(editTariff("tf-eliberare-duplicat")),
    /* a tariff from RSSP is always a service's own: it opens from the service's Tarife (US-203) */
    "trf-03c": svc("fees", async (h) => { await h.scroll("[data-trf-list]"); await editTariff("tf-examinare-120")(h); }),
    "trf-03d": trf(async (h) => { await editTariff("tf-suprafata")(h); await h.click('[data-tariff-tab="suma"]'); }),
    "trf-03e": svc("fees", async (h) => { await h.scroll("[data-trf-list]"); await editTariff("tf-examinare-120")(h); await h.click('[data-tariff-tab="utilizare"]'); }),
    /* US-207 the tariff card: versions + used; a formula; one version and not used */
    "trf-05": trf(async (h) => { await h.click('[data-tariff-view="tf-taxa-stat-50"]'); }),
    "trf-05a": trf(async (h) => { await h.click('[data-tariff-view="tf-suprafata"]'); }),
    "trf-05b": trf(async (h) => { await h.click('[data-tariff-view="tf-eliberare-duplicat"]'); }),
    /* US-202 filters: Stare = Schiță applied */
    "trf-01c": trf(async (h) => { await h.click("[data-workplace-filter-toggle]"); await h.click('[data-filter-facet="stare"]'); await h.click('[data-filter-option][value="Schiță"]'); await h.click("[data-filter-confirm]"); await h.click("[data-filter-commit]"); }),
    "trf-04": trf(async (h) => { await editTariff("tf-taxa-stat-50")(h); await h.click("[data-tariff-toggle-active]"); }),
    "trf-04a": trf(async (h) => { await editTariff("tf-vechi")(h); await h.click("[data-tariff-delete]"); }),
    "trf-04b": trf(async (h) => { await editTariff("tf-taxa-stat-50")(h); await h.hover("[data-tariff-delete]"); }),
    "trf-04c": trf(async (h) => { await editTariff("tf-vechi")(h); await h.click("[data-tariff-toggle-active]"); }),

    /* ---- Șabloane de notificare (Figma page "BO -> Șabloane de notificare") ---- */
    "ntpl-01": { flow: "back-office", as: ADMIN, run: async (h) => { await h.click('[data-nav-id="notification-templates"]'); } },
    "ntpl-02": ntpl("content"),
    "ntpl-02a": ntpl("content", async (h) => { await h.click('[data-ntplp-mode="html"]'); }),
    "ntpl-02b": ntpl("content", async (h) => { await h.click('[data-ntplp-preview="mobile"]'); }),
    /* the SMS text emptied → the phone preview shows the shared empty state (bare + compact) */
    "ntpl-02b1": ntpl("content", async (h) => { await h.click('[data-ntplp-preview="mobile"]'); await h.fill('[data-ntplp-text="plain"]', "", { leave: false }); }),
    "ntpl-02c": ntpl("content", async (h) => { await h.click('[aria-controls="ntpl-field-picker"]'); }),
    "ntpl-02c1": ntpl("content", async (h) => { await h.click('[aria-controls="ntpl-field-picker"]'); await h.fill("[data-ntplp-field-search]", "zzz", { leave: false }); }),
    "ntpl-02d": ntpl("content", ntplEdit),
    /* a template with nothing pending (AprobareNIAC has an unpublished draft in the demo data) */
    "ntpl-02e": { flow: "back-office", as: ADMIN, hash: "#sablon/Case.Registered/content", run: async (h) => { await h.hover("[data-ntpl-publish]"); } },
    "ntpl-03": ntpl("recipients"),
    "ntpl-03a": ntpl("recipients", async (h) => { await h.click('[data-ntpl-rule-edit="0"]'); }),
    "ntpl-03c": ntpl("recipients", async (h) => { await h.click("[data-ntpl-rule-add]"); }),
    "ntpl-03b": ntpl("recipients", rowMenu("[data-ntpl-profile-panel]")),
    "ntpl-04": ntpl("settings"),
    "ntpl-04a": ntpl("settings", async (h) => { await h.click("[data-ntpl-active]"); }),
    "ntpl-04b": ntpl("history"),
    "ntpl-04c": ntpl("content", async (h) => {
      await ntplScheduled(h);
      await h.fill("[data-ntpl-publish-note]", "Text actualizat: aprobarea se comunică și prin SMS.", { leave: false });
      await h.click("[data-ntpl-publish-confirm]");
      await h.wait(600);
      await clearToasts(h);
      await h.click('[data-ntpl-profile-tab="history"]');
    }),
    "ntpl-04d": ntpl("content", async (h) => { await ntplTwoEdits(h); await h.click(CHANGES_HEAD("ntpl-draft")); }),
    "ntpl-04e": ntpl("content", async (h) => { await ntplTwoEdits(h); await h.click(CHANGES_HEAD("ntpl-draft")); await h.click("#profile-changes-modal [data-change-undo]"); }),
    "ntpl-05": ntpl("content", ntplPublishOpen),
    "ntpl-05a": ntpl("content", ntplScheduled),
    "ntpl-05b": ntpl("content", async (h) => { await ntplPublishOpen(h); await h.click("[data-ntpl-publish-confirm]"); }),

    /* ---- Administrare › Clasificatoare (Figma page "BO -> Clasificatoare") ---- */
    "clf-01": clf("#classifiers"),
    "clf-01a": clf("#classifiers", async (h) => { await h.fill("[data-workplace-search]", "CAEM", { leave: false }); }),
    "clf-01b": clf("#classifiers", null, LOCAL_ADMIN),
    "clf-02": clf("#classifiers", clfNew),
    "clf-02a": clf("#classifiers", async (h) => { await clfNew(h); await h.click("[data-clas-create-next]"); }),
    /* Structură without extra columns: the shared empty state with „Adaugă coloană” inside */
    "clf-02h": clf("#classifiers", clfStep(2)),
    /* created with „Fără valori acum” → Valori = the shared empty state with „Adaugă prima valoare” */
    "clf-02i": clf("#classifiers", async (h) => { await clfStep(4)(h); await h.click("[data-clas-create-done]"); await h.wait(600); }),
    "clf-02b": clf("#classifiers", async (h) => { await clfStep1(h); await h.click('[data-clas-create-choice="start"][data-value="copy"]'); await h.choose('select[data-clas-create="copiatDinId"]', "cl-motive"); }),
    "clf-02c": clf("#classifiers", async (h) => { await clfStep(2)(h); await h.click("[data-clas-x-add]"); await h.fill('[data-clas-drawer] .e-permits-clas-create__col-row input[type="text"]', "Termen de examinare (zile)"); }),
    "clf-02d": clf("#classifiers", async (h) => { await clfStep(3)(h); await h.click('[data-clas-create-values][value="csv"]'); }),
    "clf-02e": clf("#classifiers", async (h) => {
      await clfStep(3)(h);
      await h.click('[data-clas-create-choice="sursa"][data-value="mconnect"]');
      await h.fill("#clas-c-endpoint", "https://mconnect.gov.md/api/clasificatoare/motive-suspendare");
      await h.click("[data-clas-create-test]");
      await h.wait(1600);
    }),
    "clf-02f": clf("#classifiers", clfStep(4)),
    "clf-02g": clf("#classifiers", async (h) => { await clfStep1(h); await h.click("[data-clas-close]"); }),
    "clf-03": clfProfile("cl-statut", "valori"),
    "clf-03b": clfProfile("cl-statut", "valori", async (h) => { await h.nth("[data-clas-grid-edit]", 0); }),
    "clf-03c": clfProfile("cl-statut", "valori", async (h) => { await h.click("[data-clas-grid-add]"); }),
    "clf-03d": clfProfile("cl-statut", "valori", async (h) => { await h.hover("[data-clas-grid-delete]"); }),
    "clf-03e": clfProfile("cl-statut", "valori", async (h) => { await h.nth("[data-clas-grid-toggle]", 0); }),
    "clf-03f": clfProfile("cl-statut", "valori", async (h) => { await h.click("[data-clas-import]"); }),
    "clf-03g": clfProfile("cl-statut", "valori", clfDraft),
    "clf-04": clfProfile("cl-statut", "coloane"),
    "clf-04a": clfProfile("cl-statut", "dependente"),
    "clf-04b": clfProfile("cl-statut", "jurnal"),
    "clf-04c": clfProfile("cl-statut", "setari"),
    "clf-04d": clfProfile("cl-statut", "setari", async (h) => { await h.fill('[data-clas-setting="descriere"]', "Statusurile unui dosar în GEAP, de la depunere la eliberare."); }),
    "clf-04e": clfProfile("cl-statut", "setari", async (h) => { await h.fill('[data-clas-setting="descriere"]', "Statusurile unui dosar în GEAP, de la depunere la eliberare."); await h.fill('[data-clas-setting="limitaDenumiri"]', "80"); await h.click(CHANGES_HEAD("classifier-settings")); }),
    "clf-05": clfProfile("cl-statut", "valori", async (h) => { await clfDraft(h); await h.click('[data-clas-action="publicaClas"]'); }),
    "clf-05a": clfProfile("cl-statut", "valori", async (h) => { await h.click('[data-clas-action="arhiveazaClas"]'); }),
    "clf-05b": clfProfile("cl-statut", "valori", async (h) => { await h.click('[data-clas-action="arhiveazaClas"]'); await h.click("[data-service-confirm-ok]"); await h.wait(600); await clearToasts(h); }),
    "clf-05c": clfProfile("cl-statut", "valori", async (h) => { await clfDraft(h); await h.click('[data-clas-action="renuntaClas"]'); }),
    "clf-06": clfProfile("cl-cuatm", "valori"),
    "clf-06a": clfProfile("cl-cuatm", "mapare"),
    "clf-06b": clfProfile("cl-cuatm", "valori", async (h) => { await h.click("[data-clas-sync]"); }),
    "clf-06c": clfProfile("cl-cuatm", "valori", async (h) => { await h.click("[data-clas-sync]"); await h.click("[data-service-confirm-ok]"); await h.wait(800); await clearToasts(h); }),
    "clf-07": clfProfile("cl-risc", "valori", null, LOCAL_ADMIN),
    "clf-07a": clfProfile("cl-motive", "valori", null, LOCAL_ADMIN),

    /* US-436 Importul valorilor de clasificator din Excel (+ the US-175 dialog it extends) — clas-imp-v1 */
    "cls-imp-01": clsImp(),
    "cls-imp-01a": clfProfile("cl-motive", "valori", null, LOCAL_ADMIN),
    "cls-imp-01b": clf("#clasificator/cl-motive/valori/import", async (h) => { await h.wait(500); }, LOCAL_ADMIN),
    "cls-imp-01c": clfProfile("cl-cuatm", "valori"),
    "cls-imp-02": clsImp(clsImpOpen),
    "cls-imp-02a": clsImp(async (h) => { await clsImpFile(h, new File(["%PDF-1.4"], "statusuri-dosar.pdf", { type: "application/pdf" })); }),
    "cls-imp-02b": clsImp(clsImpFixture("statusuri-protejat.xlsx")),
    "cls-imp-02c": clsImp(clsImpFixture("statusuri-deteriorat.xlsx")),
    "cls-imp-02d": clsImp(async (h) => { await clsImpFile(h, new File([new Uint8Array(Math.round(10.4 * 1048576))], "statusuri-anexa.xlsx")); }),
    "cls-imp-02e": clsImp(clsImpFixture("statusuri-5001.xlsx")),
    "cls-imp-02f": clsImp(clsImpFixture("statusuri-gol.xlsx")),
    "cls-imp-02g": clsImp(clsImpFixture("statusuri-ansi.csv")),
    "cls-imp-03": clsImp(clsImpFixture("statusuri-dosar.xlsx")),
    "cls-imp-03a": clsImp(clsImpFixture("statusuri-alt-antet.xlsx")),
    "cls-imp-03b": clsImp(clsImpThen("statusuri-alt-antet.xlsx", "[data-clas-imp-validate]")),
    "cls-imp-03c": clsImp(clsImpThen("statusuri-alt-antet.xlsx", "#clas-imp-map-cod")),
    "cls-imp-03d": clsImp(async (h) => {
      await clsImpFixture("statusuri-alt-antet.xlsx")(h);
      await h.choose('select[data-clas-imp-map="cod"]', "0"); await h.wait(150);
      await h.choose('select[data-clas-imp-map="activ"]', "4"); await h.wait(150);
      await h.choose('select[data-clas-imp-map="activDeLa"]', "5"); await h.wait(150);
      await h.click("[data-clas-imp-validate]"); await h.wait(300);
    }),
    "cls-imp-03e": clsImp(clsImpFixture("statusuri-dosar.csv")),
    "cls-imp-04": clsImp(clsImpThen("statusuri-erori.xlsx", "[data-clas-imp-validate]")),
    "cls-imp-04a": clsImp(clsImpThen("statusuri-dosar.xlsx", "[data-clas-imp-validate]")),
    "cls-imp-05": clsImp(clsImpThen("statusuri-dosar.xlsx", "[data-clas-imp-validate]", "[data-clas-imp-apply]")),
    "cls-imp-05a": clsImp(clsImpThen("statusuri-dosar.csv", "[data-clas-imp-validate]", "[data-clas-imp-apply]")),
    "cls-imp-05b": clsImp(async (h) => { await clsImpThen("statusuri-dosar.xlsx", "[data-clas-imp-validate]", "[data-clas-imp-apply]", "#clas-modal [data-clas-modal-cancel]")(h); await h.wait(300); }),
    "cls-imp-05c": clsImp(async (h) => { await clsImpThen("statusuri-dosar.xlsx", "[data-clas-imp-validate]", "[data-clas-imp-apply]", "#clas-modal [data-clas-modal-cancel]", '[data-clas-profile-tab="jurnal"]')(h); }),
    "cls-imp-05d": clsImp(clsImpThen("statusuri-dosar.xlsx", "[data-clas-imp-validate]", "[data-clas-imp-apply]"), undefined, { clasimport: "eroare" }),

    /* Post-procese (Feature 89533 Part I — titular): EVO Cabinet /permits,
       "Ce vrei să soliciți?" and the FOD2 post-process wizard per type */
    /* US-18 and the primary request flow (Figma FO · 09 bands F0–F8) */
    "fo-01": { page: PP_FO, flow: "full", ready: "h1" },
    /* US-25 (Azure 88528) S4 „Motivul suspendării” (bo-dossier-flows-v1): s4 the Cabinet „Suplinire informații” link
       (#request-step-2 → S4 first) · s4a #suplinire directly · s4b „Continuă” → S5 (the request form) · s4c the form does
       not load (?s5=eroare: message + „Reîncearcă”) · s4d a request the BO data does not know (AC-01…05 deviations) */
    "fo-s4": supplementS4("#request-step-2"),
    "fo-s4a": supplementS4("#suplinire"),
    "fo-s4b": supplementS4("#request-step-2", {}, async (h) => { await h.click("[data-fo-supplement-next]"); await h.find("[data-fo-step-panel='2']:not([hidden]) h1"); }),
    "fo-s4c": supplementS4("#request-step-2", { s5: "eroare" }, async (h) => { await h.click("[data-fo-supplement-next]"); await h.find("[data-fo-supplement-error]"); }),
    "fo-s4d": supplementS4("#suplinire", { suplinire: "GEAP-2026-009-09999" }),
    /* ---- pps-… Suplinire informații for a POST-PROCESS request (2026-11-03; US-24 88527 S1–S9, US-25 88528 S4,
       US-26 88529 S5, US-20 88480 S6, US-27 88530 S7, US-15 88156 MSign, US-28 88531 S8, US-19 88207 S9): the
       Reperfectare of ASF-2026-04521 (Cafeneaua „Izvoraș”, SRL Global Trader, GEAP-2026-009-04571) suspended by CSP
       Bălți. ?pps=info|expirat|trimis = the seed scenario (cabinet-evo-solicitari.json › scenarios). 01 Cabinet list
       (+ ⋮) · 02 request profile · 02a notification · 02b the act's profile · 03 S4 · 04 S5 · 05 S6 · 06 S7 · 07 S8 ·
       08 back in Cabinet · 09 term expired · 10 request unknown / already sent ---- */
    ...(() => {
      const NR = "GEAP-2026-009-04571";
      const fo = (run, params = {}) => ({ page: PP_FO, flow: "full", hash: "#suplinire", params: { solicitant: "pj-global-trader", suplinire: NR, pps: "info", ...params }, ready: "#fo-supplement-title", run: async (h) => { await clearToasts(h); if (run) await run(h); } });
      const panel = (n) => `[data-fo-step-panel='${n}']:not([hidden]) h1`;
      const toS5 = async (h) => { await h.click("[data-fo-supplement-next]"); await h.find(panel(2)); await h.wait(300); };
      const toS6 = async (h) => { await toS5(h); await h.click("[data-fo-step-panel='2'] [data-fo-next='step-2']"); await h.find(panel(3)); await h.wait(300); };
      const toS7 = async (h) => { await toS6(h); await h.click("[data-fo-step-panel='3'] [data-fo-next='step-3']"); await h.find(panel(4)); await h.wait(300); };
      const sign = async (h) => { await h.click("[data-fo-supp-sign]"); await h.find("[data-fo-supp-send]"); await h.wait(200); };
      const send = async (h) => { await h.click("[data-fo-supp-send]"); await h.find(panel(7)); await h.wait(400); };
      /* the stepper row (hidden on phones — the same click, dispatched) */
      const stepRow = async (h, n) => { document.querySelector(`[data-fo-screen='request'] [data-fo-step='${n}'] .e-permits-fo-stepper__row`).click(); await h.wait(400); };
      const status = async (h) => { await h.scroll("[data-fo-supp-status]:not([hidden])"); };
      const cab = (run, params = {}, hash = "") => sm(run, { pps: "info", ...params }, hash);
      const row = async (h) => { await smFind(h, "d-izvoras-reperf"); };
      const note = (text) => async (h) => { await h.scroll(".nt-item", text); };
      return {
        "pps-01": cab(row),
        "pps-01a": cab(smMenu("d-izvoras-reperf")),
        "pps-02": cab(null, {}, "#dosar/d-izvoras-reperf"),
        "pps-02a": { page: CAB, params: { view: "notificari", pps: "info" }, ready: ".nt-item, .cab-state", run: note("Autoritatea a cerut informații suplimentare") },
        "pps-02b": { page: CAB, params: { pps: "info" }, ready: "[data-cab-card]", run: async (h) => { await h.click("[data-cab-card='act-izvoras'] .e-permits-fo-lib-item__title"); await h.wait(300); } },
        "pps-03": fo(),
        "pps-03a": fo(async (h) => { await h.click("[data-fo-supplement-next]"); await h.find("[data-fo-supplement-error]"); }, { s5: "eroare" }),
        "pps-04": fo(toS5),
        /* US-26 AC-02: the object name emptied → „Înainte” stops with the inline message */
        "pps-04a": fo(async (h) => { await toS5(h); await h.fill("#fo-object-name", "", { leave: false }); await h.click("[data-fo-step-panel='2'] [data-fo-next='step-2']"); await h.wait(300); }),
        /* US-26 AC-04: Raion / Municipiu locked (scrolled to the address) */
        "pps-04b": fo(async (h) => { await toS5(h); await h.scroll("[data-fo-step-panel='2'] [data-fo-cascade-raion]"); }),
        /* US-26 AC-03: the CUATM classifier does not answer (?cuatm=eroare) → message in Orașul/Comuna + „Reîncearcă” / „Introdu manual” */
        "pps-04c": fo(async (h) => { await toS5(h); await h.scroll("[data-fo-step-panel='2'] [data-fo-classifier-message]"); }, { cuatm: "eroare" }),
        /* US-26 AC-07 (repeat-caem-fo-v1): the activity opened (Editează), its only subgenre unticked → „Salvează” keeps it in edit with „Selectează cel puțin un subgen pentru I 56.10” */
        "pps-04d": fo(async (h) => { await toS5(h); const P = "[data-fo-step-panel='2']"; await h.click(`${P} [data-fo-repeat-act='edit']`); await h.wait(200); await h.click(`${P} [data-fo-subgen-button]`); await h.wait(200); (await h.find(`${P} [data-fo-subgen-list] [aria-selected='true']`)).dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true })); await h.click(`${P} [data-fo-subgen-confirm]`); await h.wait(200); await h.click(`${P} [data-fo-repeat-act='save']`); await h.wait(300); await h.scroll("[data-fo-subgen-error]"); }),
        /* US-26 AC-06: the saved activity opened (Editează), the service's CAEM list open, the previous code selected (add / swap) */
        "pps-04e": fo(async (h) => { await toS5(h); const P = "[data-fo-step-panel='2']"; await h.click(`${P} [data-fo-repeat-act='edit']`); await h.wait(200); await h.click(`${P} [data-fo-repeat-item].is-editing .e-permits-fo-caem__button`); await h.wait(300); }),
        /* US-26 AC-07 error: the subgenre list does not load (?subgen=eroare) → the CUATM message + „Reîncearcă” under Subgen; the earlier choice stays */
        "pps-04f": fo(async (h) => { await toS5(h); await h.scroll("[data-fo-step-panel='2'] [data-fo-subgen-unavailable]"); }, { subgen: "eroare" }),
        "pps-05": fo(toS6),
        /* US-20 AC-06: the requested document's file removed → „Înainte” → required */
        "pps-05a": fo(async (h) => { await toS6(h); await h.click("[data-fo-doc-field='pp-change-docs'] .e-permits-fo-doc-attached-item__remove"); await h.click("[data-fo-step-panel='3'] [data-fo-next='step-3']"); await h.wait(300); }),
        "pps-06": fo(toS7),
        "pps-06a": fo(async (h) => { await toS7(h); await sign(h); await status(h); }),
        /* US-24 AC-16: signed, back to S6, forward again → re-sign */
        "pps-06b": fo(async (h) => { await toS7(h); await sign(h); await h.click("[data-fo-step-panel='4'] [data-fo-prev='step-4']"); await h.find(panel(3)); await h.click("[data-fo-step-panel='3'] [data-fo-next='step-3']"); await h.find(panel(4)); await status(h); }),
        /* US-24 AC-17: MSign fails once */
        "pps-06c": fo(async (h) => { await toS7(h); await h.click("[data-fo-supp-sign]"); await h.wait(200); await status(h); }, { msign: "eroare" }),
        /* US-24 AC-15: „Confirmare” from the stepper before signing */
        "pps-06d": fo(async (h) => { await toS7(h); await stepRow(h, 7); await status(h); }),
        /* US-24 AC-13: back on S5, the object name emptied, then S7 from the stepper */
        "pps-06e": fo(async (h) => { await toS5(h); await h.fill("#fo-object-name", "", { leave: false }); await stepRow(h, 4); await h.find(panel(4)); await status(h); }),
        /* US-24 AC-21: the dossier does not reach the BO */
        "pps-06f": fo(async (h) => { await toS7(h); await sign(h); await h.click("[data-fo-supp-send]"); await h.wait(300); await status(h); }, { retransmitere: "eroare" }),
        /* US-27 AC-14: the signed request opens in the viewer (Descarcă) */
        "pps-06g": fo(async (h) => { await toS7(h); await sign(h); await h.click("[data-fo-supp-form] [data-fo-doc-open]"); await h.find("#fo-certificate-modal.is-active"); await h.wait(300); }),
        "pps-07": fo(async (h) => { await toS7(h); await sign(h); await send(h); }),
        /* US-24 AC-20 / US-28 AC-04: back in Solicitările mele — success toast, „În derulare”, countdown gone */
        "pps-08": cab(row, { pps: "trimis", suplinit: NR }),
        "pps-08a": cab(async (h) => { await h.scroll("[data-sm-profile] .cab-timeline, [data-sm-profile]", "Informații suplimentare trimise"); }, { pps: "trimis" }, "#dosar/d-izvoras-reperf"),
        "pps-08b": { page: CAB, params: { view: "notificari", pps: "trimis" }, ready: ".nt-item, .cab-state", run: note("Informațiile au fost transmise") },
        /* US-24 AC-03 / US-19 AC-06: the term passed → „În derulare”, no suplinire action (list, profile, FO link) */
        "pps-09": cab(row, { pps: "expirat" }),
        "pps-09a": cab(null, { pps: "expirat" }, "#dosar/d-izvoras-reperf"),
        "pps-09b": fo(null, { pps: "expirat" }),
        /* a number the BO does not know · a link opened after the information was sent */
        "pps-10": fo(null, { suplinire: "GEAP-2026-009-09998" }),
        "pps-10a": fo(null, { pps: "trimis" })
      };
    })(),
    /* header instance switcher open (FOD 756:25276): trigger keeps the focus ring, menu right-aligned under it */
    "fo-01s": foReq(1, {}, async (h) => { await h.click("[data-fo-avatar-trigger]"); await h.find("[data-fo-avatar-dropdown]:not([hidden])"); }),
    "fo-02": foReq(1),
    /* ghiseu-roles-as-fo-v1: the „ⓘ” of „Temeiul reprezentării” open — the library hint (RSUD / MPower checked automatically) */
    "fo-02h": foReq(1, {}, async (h) => { const b = [...document.querySelectorAll(".e-permits-fo-form__basis .e-permits-fo-role-info")].find((x) => x.getBoundingClientRect().height > 0); b.click(); await h.wait(200); }),
    /* requestor-scenarios-v1 (2026-10-25) · FOD Requestor strips (components.md › „Requestor — scenarios”).
       Own PF (C1) · own PJ with RSUD down (basis not confirmed, flow goes on) · the e-mail list from MNotify open ·
       „Am procură notarială” signed in (US-12 AC-06 / 08: IDNO from RSUD + the procură; empty / filled / Înainte
       with nothing / unknown IDNO / RSUD asked) · MNotify without contact data (US-12 AC-07, US-234 texts: empty /
       required / wrong formats / .ru / only the e-mail missing) · switching the instance on step 2 (S3 confirm) ·
       Verificare for own PF, MPower PF, notarial proxy and typed contact */
    ...(() => {
      const consent = async (h) => { const c = document.querySelector("[data-fo-step-panel='1'] [data-fo-consent]"); if (c && !c.checked) { c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); } await h.wait(100); };
      const next1 = async (h) => { await consent(h); await h.click("[data-fo-step-panel='1'] [data-fo-next='step-1']"); await h.wait(300); };
      const proxyIdno = (code, ms = 1400) => async (h) => { await h.fill("[data-fo-step-panel='1'] #fo-proxy-idno", code, { leave: false }); await h.wait(ms); };
      const procura = async (h) => {
        await h.click("[data-fo-step-panel='1'] [data-fo-doc-field='fo-proxy-procura'] [data-fo-open-doc-modal]"); await h.wait(300);
        const tab = document.querySelector('[data-fo-doc-tab="upload"]');
        if (tab && tab.getBoundingClientRect().height) tab.click();
        const input = document.querySelector("[data-fo-doc-file-input]");
        const files = new DataTransfer();
        files.items.add(new File(["%PDF-1.4"], "procura-notariala-nord-agro.pdf", { type: "application/pdf" }));
        input.files = files.files;
        input.dispatchEvent(new Event("change", { bubbles: true }));
        await h.wait(200); await h.click("[data-fo-doc-modal-submit]:not(:disabled)"); await h.wait(400);
        document.activeElement?.blur?.();
      };
      /* Verificare through the stepper row (hidden on phones: the same click, dispatched) */
      const toReview = async (h) => { await h.find("[data-fo-step-panel='2']:not([hidden]) h1"); document.querySelector("[data-fo-screen='request'] [data-fo-step='4'] .e-permits-fo-stepper__row").click(); await h.find("[data-fo-step-panel='4']:not([hidden]) h1"); await h.wait(400); };
      const contactOk = async (h) => { await h.fill("[data-fo-step-panel='1'] #fo-contact-phone", "60123456", { leave: false }); await h.fill("[data-fo-step-panel='1'] #fo-contact-email", "maria.ceban@gmail.com", { leave: false }); };
      const PROXY = { solicitant: "notarial-proxy" };
      return {
        "fo-02f": foReq(1, { solicitant: "pf-anastasia" }),
        "fo-02r": foReq(1, { rsud: "indisponibil" }),
        "fo-02e": foReq(1, {}, async (h) => { await h.click("[data-fo-step-panel='1'] #fo-representative-email"); await h.find("#fo-representative-email-list:not([hidden])"); }),
        "fo-02n": foReq(1, PROXY),
        "fo-02n1": foReq(1, PROXY, async (h) => { await proxyIdno("1012600000002")(h); await procura(h); }),
        "fo-02n2": foReq(1, PROXY, next1),
        "fo-02n3": foReq(1, PROXY, async (h) => { await proxyIdno("1012600000099")(h); await h.scroll("[data-fo-step-panel='1'] #fo-proxy-idno"); }),
        "fo-02n4": foReq(1, { ...PROXY, registru: "asteptare" }, proxyIdno("1012600000002", 300)),
        "fo-02c": foReq(1, { mnotify: "gol" }, async (h) => { await h.scroll("#fo-representative-title"); }),
        "fo-02c1": foReq(1, { mnotify: "gol" }, next1),
        "fo-02c2": foReq(1, { mnotify: "gol" }, async (h) => { await h.fill("[data-fo-step-panel='1'] #fo-contact-phone", "123", { leave: false }); await h.fill("[data-fo-step-panel='1'] #fo-contact-email", "maria.ceban@", { leave: false }); await next1(h); }),
        "fo-02c3": foReq(1, { mnotify: "gol" }, async (h) => { await h.fill("[data-fo-step-panel='1'] #fo-contact-phone", "60123456", { leave: false }); await h.fill("[data-fo-step-panel='1'] #fo-contact-email", "maria.ceban@mail.ru", { leave: false }); await next1(h); }),
        "fo-02c4": foReq(1, { mnotify: "partial" }, async (h) => { await h.scroll("#fo-representative-title"); }),
        /* the header switcher on step 2: another identity → „Salvează și schimbă” confirmation (draft kept) */
        "fo-01s1": foReq(2, {}, async (h) => { await h.click("[data-fo-avatar-trigger]"); await h.find("[data-fo-avatar-dropdown]:not([hidden])"); await h.click("[data-fo-avatar-dropdown] [data-fo-avatar-role][data-fo-subject-id='pf-anastasia']"); await h.wait(400); }),
        /* the header switcher with every MPower identity listed („Arată mai multe” in the menu, Figma S2) */
        "fo-01s2": foReq(1, {}, async (h) => { await h.click("[data-fo-avatar-trigger]"); await h.find("[data-fo-avatar-dropdown]:not([hidden])"); await h.click("[data-fo-avatar-dropdown] .e-permits-fo-avatar-menu__proxy"); await h.wait(400); }),
        "fo-05f": foReq(4, { solicitant: "pf-anastasia" }),
        "fo-05m": foReq(4, { solicitant: "mpower-pf-vrabie" }),
        "fo-05n": foReq(1, PROXY, async (h) => { await proxyIdno("1012600000002")(h); await procura(h); await next1(h); await toReview(h); }),
        "fo-05c": foReq(1, { mnotify: "gol" }, async (h) => { await contactOk(h); await next1(h); await toReview(h); }),
      };
    })(),
    /* large-form-v1 (Azure Issue 97090 · service 118 „Certificat de operator de aerodrom/heliport”): the large form =
       „Detalii solicitare” split into 4 pages, each a step of the FO stepper (Operator și contacte · Aerodrom · Pistă și
       platforme · Agenți și condiții); grids = row cards in one stacked container; Verificare = one section per form
       section (grids as records) + „Editează” to its page; BO = the same sections in Detalii solicitare.
       Desktop + phone (375) come from every state. Pages: #request-step-2[-pN]. */
    ...(() => {
      const F118 = { serviceFlow: "118-full-flow" };
      const pageHash = (page) => (page > 1 ? `#request-step-2-p${page}` : "#request-step-2");
      const ready = "[data-fo-step-panel]:not([hidden]) h1";
      const onPage = (page, run) => ({
        page: PP_FO, flow: "full", params: F118, hash: pageHash(page), ready,
        run: async (h) => { await clearToasts(h); await h.find(`[data-fo-page-panel='${page - 1}']:not([hidden]) h1`); await h.wait(200); if (run) await run(h); }
      });
      const fill = (...pages) => async (h) => { window.GEAPFormRender.largeFormFill(pages.map((p) => p - 1)); await h.wait(250); document.activeElement?.blur?.(); };
      const next = async (h) => { (await h.find("[data-fo-step-panel='2'] [data-fo-next='step-2']")).click(); await h.wait(400); };
      const grid = (id) => `[data-fo-grid='fo-${id}']`;
      const review = (run) => ({
        page: PP_FO, flow: "full", params: F118, hash: "#request-step-4", ready,
        run: async (h) => { await clearToasts(h); await h.find("[data-fo-review-sections] .e-permits-act-fields"); await h.wait(300); if (run) await run(h); }
      });
      const bo = (run) => ({ flow: "back-office", as: SPEC, hash: "#dosar/D-2026-004587/solicitare", ready: ".e-permits-dosar-profil__section", run: async (h) => { await h.find(".e-permits-act-fields"); await h.wait(200); if (run) await run(h); } });
      return {
        /* page 1 · Operator și contacte: empty · filled (3 saved conducători) · „Înainte” with nothing filled */
        "f118-01": onPage(1),
        "f118-01a": onPage(1, fill(1)),
        "f118-01e": onPage(1, next),
        /* page 2 · Aerodrom: empty · filled · errors (OACI in a wrong format, required lists empty) */
        "f118-02": onPage(2),
        "f118-02a": onPage(2, fill(2)),
        "f118-02e": onPage(2, async (h) => { await h.fill("#fo-aer-icao", "luk1", { leave: false }); await next(h); }),
        /* page 3 · Pistă și platforme: empty · the 4 grids with saved lines · a runway row (14 columns) in edit ·
           a new runway row in edit · „Salvează” on an empty runway row (per-field errors) */
        "f118-03": onPage(3),
        "f118-03a": onPage(3, fill(3)),
        "f118-03b": onPage(3, async (h) => { await fill(3)(h); (await h.find(`${grid("aer-rwy")} [data-fo-grid-edit]`)).click(); await h.wait(300); await h.scroll(`${grid("aer-rwy")} .is-editing`); document.activeElement?.blur?.(); }),
        "f118-03c": onPage(3, async (h) => { await h.click(`${grid("aer-rwy")} [data-fo-grid-add]`); await h.scroll(`${grid("aer-rwy")} .is-editing`); document.activeElement?.blur?.(); }),
        "f118-03e": onPage(3, async (h) => { await h.click(`${grid("aer-rwy")} [data-fo-grid-add]`); await h.click(`${grid("aer-rwy")} [data-fo-grid-act='save']`); await h.scroll(`${grid("aer-rwy")} .is-editing`); }),
        /* „Înainte” on page 3 with no runway row: the grid's minimum („Adaugă câte un rând …”) */
        "f118-03f": onPage(3, next),
        /* page 4 · Agenți și condiții: empty · filled · errors (Da / Nu pairs required) */
        "f118-04": onPage(4),
        "f118-04a": onPage(4, fill(4)),
        "f118-04e": onPage(4, next),
        /* „Înainte” on a filled last page → Acte necesare (step 6 of 10) */
        "f118-05": onPage(4, async (h) => { await fill(1, 2, 3, 4)(h); await next(h); await h.find("[data-fo-step-panel='3']:not([hidden]) h1"); }),
        /* Verificare și semnare: every form section summarised, grids as records, „Editează” per section; scrolled to the
           runway; the pen of „Pistă (ambele direcții)” back on its page */
        "f118-06": review(),
        "f118-06a": review(async (h) => { await h.scroll("[data-fo-review-sections] .e-permits-fo-summary-section", "Pistă (ambele direcții)"); }),
        "f118-06b": review(async (h) => { (await h.find("[data-fo-review-sections] [data-fo-edit-page='2']")).click(); await h.find("[data-fo-page-panel='2']:not([hidden]) h1"); await h.wait(300); }),
        /* BO dossier › Detalii solicitare: the filed 118 request grouped by the same sections */
        "f118-10": bo(),
        "f118-10a": bo(async (h) => { await h.scroll(".e-permits-dosar-profil__section", "Pistă (ambele direcții)"); })
      };
    })(),
    /* ---- grid-imp-v1 (Azure US-432…435, 2026-12-08): import din Excel / CSV în grila editabilă. One dialog
       (js/grid-import.js) over every grid with the import on: FO service 118 (grids „Conducătorul responsabil…”, page 1,
       and „Distanțe declarate”, page 3), the BO act project of 031000615 (?forma=taieri, case drawer) and the Form
       Designer (F09 „Echipamente frigorifice”, the editing window). Demo files: assets/demo/grid-import/*. Scope for QA:
       #grid-import-modal .modal (dialog) · [data-case-drawer] .drawer (act project) · .e-permits-gridb (designer) ---- */
    ...(() => {
      const F118 = { serviceFlow: "118-full-flow" };
      const ready = "[data-fo-step-panel]:not([hidden]) h1";
      const onPage = (page, run) => ({
        page: PP_FO, flow: "full", params: F118, hash: page > 1 ? `#request-step-2-p${page}` : "#request-step-2", ready,
        run: async (h) => { await clearToasts(h); await h.find(`[data-fo-page-panel='${page - 1}']:not([hidden]) h1`); await h.wait(200); if (run) await run(h); }
      });
      const GI = () => window.GEAPGridImport;
      const DLG = "#grid-import-modal.is-active";
      const ctlOf = async (h, id) => (await h.find(`[data-fo-grid='fo-${id}']`)).foGridCtl;
      const fill1 = async (h) => { window.GEAPFormRender.largeFormFill([0]); await h.wait(250); document.activeElement?.blur?.(); };
      /* open the dialog over a grid (optionally with a demo file, a correspondence change, the check) */
      const imp = (id, opts = {}) => async (h) => {
        const ctl = await ctlOf(h, id);
        await h.scroll(`[data-fo-grid='fo-${id}'] [data-fo-grid-import]`);
        await GI().demo(ctl, opts);
        await h.find(DLG);
        await h.wait(350);
      };
      const verifyClick = async (h) => { await h.click(`${DLG} [data-gimp-verify]`); await h.wait(300); };
      const importClick = async (h) => { await h.click(`${DLG} [data-gimp-import]`); await h.wait(400); };
      const M = "aer-managers";
      const R = "aer-rwy";
      /* BO: the act project of 031000615 in the case drawer (Specialist, step „Proiect act”) */
      const act = (run) => ({
        flow: "back-office", as: SPEC, params: { stare: "inExaminare", pas: "node17", forma: "taieri" }, hash: `#dosar/${DOS}/general`,
        ready: ".e-permits-trajectory, .e-permits-dosar-profil__section",
        run: async (h) => {
          await redistMenu(h); await h.click("[data-case-action='inainteAct']");
          await h.find("[data-case-drawer]:not([hidden]) [data-fo-grid='fo-act-taieri-fond']"); await h.wait(300);
          if (run) await run(h);
        }
      });
      const actImp = (opts) => async (h) => {
        const ctl = (await h.find("[data-fo-grid='fo-act-taieri-fond']")).foGridCtl;
        await GI().demo(ctl, opts);
        await h.find(DLG);
        await h.wait(350);
      };
      /* Form Designer: F09, the „Echipamente frigorifice” editing window */
      const fbw = (run) => ({ page: PP_FO, flow: "builder", ready: "[data-fb-ready]", params: { formular: "form-sanitary-09" }, run: async (h) => {
        const W = ".e-permits-gridb:not([hidden])";
        await h.scroll("[data-builder-field][data-id='fld-equipment']");
        await h.click("[data-builder-field][data-id='fld-equipment'] [data-gb-open]");
        await h.find(`${W} [data-gb-cell]`); await h.wait(250);
        if (run) await run(h, W);
      } });
      const gridProps = async (h) => { window.GEAPFormBuilder.select("field", "fld-equipment"); await h.wait(300); };
      const importOn = async (h, W) => { await gridProps(h); await h.click(`${W} [data-fb-prop='importEnabled']`); await h.wait(300); };
      const colProps = (id) => async (h, W) => { await h.click(`${W} [data-gb-col='${id}']`); await h.wait(300); };
      return {
        /* US-433 AC-01 · FO: the button above the grid (empty grid) */
        "grid-imp-01": onPage(1, async (h) => { await h.scroll(`[data-fo-grid='fo-${M}']`); }),
        /* the dialog on an empty grid: drop zone, formats + 10 MB, the expected headers (no „Mod import”) */
        "grid-imp-02": onPage(1, imp(M)),
        /* the grid already has 3 saved rows: „Mod import” (Înlocuiește = default) */
        "grid-imp-03": onPage(1, async (h) => { await fill1(h); await imp(M)(h); }),
        /* AC-23 „Se verifică…” */
        "grid-imp-04": onPage(1, imp(M, { file: "conducatori", hold: true })),
        /* AC-06 / 10 / 12 / 15 / 18: conducatori.csv („;”, aliases Funcția · Telefon · E-mail, one empty row) → collapsed „5 din 5” */
        "grid-imp-05": onPage(1, imp(M, { file: "conducatori" })),
        "grid-imp-05a": onPage(1, async (h) => { await imp(M, { file: "conducatori" })(h); await h.click(`${DLG} [data-gimp-map-toggle]`); await h.wait(250); }),
        /* US-434 AC-21: checked, no errors → „Gata de import: 4 rânduri”, Importă on */
        "grid-imp-06": onPage(1, imp(M, { file: "conducatori", verify: true })),
        /* gimp-verify-load-v1: „Verifică” pressed — the simulated server wait, frozen (button loading + „Se verifică …”) */
        "grid-imp-06l": onPage(1, imp(M, { file: "conducatori", verify: "hold" })),
        /* AC-26: imported → the rows in the grid + success toast */
        "grid-imp-07": onPage(1, async (h) => { await imp(M, { file: "conducatori", verify: true })(h); await importClick(h); await h.scroll(`[data-fo-grid='fo-${M}']`); }),
        /* AC-25: „Adaugă la rândurile existente” → 3 + 4 rows, in file order at the end */
        "grid-imp-08": onPage(1, async (h) => { await fill1(h); await imp(M, { file: "conducatori", mode: "append", verify: true })(h); await importClick(h); await h.scroll(`[data-fo-grid='fo-${M}'] [data-fo-grid-row]:last-of-type`); }),
        /* AC-24: „Înlocuiește toate rândurile” asks first (a step of the same dialog) */
        "grid-imp-09": onPage(1, async (h) => { await fill1(h); await imp(M, { file: "conducatori", verify: true })(h); await importClick(h); }),
        /* US-433 AC-06 / AC-11: English headers, „,” separator, quoted values */
        "grid-imp-10": onPage(1, imp(M, { file: "conducatori-en", verify: true })),
        /* AC-19: a correspondence list open · AC-20: the required „Nume” set to „Nu se folosește” → Verifică blocked */
        "grid-imp-11": onPage(1, async (h) => { await imp(M, { file: "conducatori" })(h); await h.click(`${DLG} [data-gimp-map-toggle]`); await h.click(`${DLG} #gimp-map-1`); await h.wait(300); }),
        "grid-imp-11a": onPage(1, async (h) => { await imp(M, { file: "conducatori", map: { B: "" } })(h); await verifyClick(h); }),
        /* errors (US-433): AC-02 type · AC-03 size · AC-04 unreadable xlsx · AC-05 not UTF-8 · AC-09 no header · AC-21 no data · AC-22 > 5000 */
        "grid-imp-e1": onPage(1, imp(M, { file: "pdf" })),
        "grid-imp-e2": onPage(1, imp(M, { file: "mare" })),
        "grid-imp-e3": onPage(1, imp(M, { file: "deteriorat" })),
        "grid-imp-e4": onPage(3, imp(R, { file: "win1250" })),
        "grid-imp-e5": onPage(1, imp(M, { file: "fara-antet" })),
        "grid-imp-e6": onPage(1, imp(M, { file: "gol" })),
        "grid-imp-e7": onPage(1, imp(M, { file: "prea-multe" })),
        /* US-434 AC-04 / 05 / 08 / 11 / 17 / 19 / 20: „Distanțe declarate” with mistakes → first 10 errors + „încă N erori” */
        "grid-imp-e8": onPage(3, imp(R, { file: "piste-erori", verify: true })),
        "grid-imp-e8a": onPage(3, async (h) => { await imp(R, { file: "piste-erori", verify: true })(h); const body = document.querySelector(`${DLG} [data-gimp-body]`); body.scrollTop = body.scrollHeight; await h.wait(200); }),

        /* US-435 · BO act project of 031000615: the two felling grids with „Importă din Excel/CSV” (AC-02 / AC-03) */
        "grid-imp-act-01": act(async (h) => { await h.scroll("[data-case-drawer] [data-fo-grid='fo-act-taieri-fond']"); }),
        /* AC-04 / AC-06: Silva recognised — 10 of 13 columns; Nr.Crt., L, M „Nu se folosește” */
        "grid-imp-act-02": act(actImp({ file: "silva" })),
        /* AC-05 / AC-07: checked — 215 rows ready, row 217 ignored (total) */
        "grid-imp-act-03": act(actImp({ file: "silva", verify: true })),
        "grid-imp-act-03l": act(actImp({ file: "silva", verify: "hold" })),
        /* AC-11 / AC-12: imported — 215 rows (row 1: parcel 5, consistency 0,6, Ocolul silvic Valea Mare principale) */
        "grid-imp-act-04": act(async (h) => { await actImp({ file: "silva", verify: true })(h); await importClick(h); await h.scroll("[data-case-drawer] [data-fo-grid='fo-act-taieri-fond']"); }),
        /* AC-08 / AC-09: Soroca after Silva — Înlocuiește by default, 44 rows, row 46 ignored, empty rows 47–74 silent */
        "grid-imp-act-05": act(async (h) => { await actImp({ file: "silva", verify: true })(h); await importClick(h); await actImp({ file: "soroca", verify: true })(h); }),
        /* US-434 AC-24: replacing 215 rows asks first */
        "grid-imp-act-06": act(async (h) => { await actImp({ file: "silva", verify: true })(h); await importClick(h); await actImp({ file: "soroca", verify: true })(h); await importClick(h); }),
        /* US-433 AC-07 / AC-08: a hidden first sheet + a title above the header (row 4) */
        "grid-imp-act-07": act(actImp({ file: "titlu", verify: true })),

        /* US-432 · Form Designer (F09 window): grid settings — the switch off by default (AC-02) */
        "grid-imp-fb-01": fbw(async (h, W) => { await gridProps(h); await h.scroll(`${W} [data-fb-prop='importEnabled']`); }),
        /* AC-10: on → „Componente”, „Date tehnice” are filled manually (warning under the switch) */
        "grid-imp-fb-02": fbw(async (h, W) => { await importOn(h, W); await h.scroll(`${W} [data-fb-prop='importEnabled']`); }),
        /* AC-05 / AC-07: a column with „Denumiri alternative pentru import” */
        "grid-imp-fb-03": fbw(async (h, W) => { await importOn(h, W); await colProps("col-09-inv")(h, W); await h.fill(`${W} [data-fb-prop='importAliases']`, "Nr. de inventar\nInventar; Cod inventar", { leave: false }); await h.scroll(`${W} [data-fb-group='import']`); }),
        /* AC-06: import off again → the field hidden (the names stay, back when it is on) */
        "grid-imp-fb-03a": fbw(async (h, W) => { await importOn(h, W); await colProps("col-09-inv")(h, W); await h.fill(`${W} [data-fb-prop='importAliases']`, "Nr. de inventar", { leave: false }); await gridProps(h); await h.click(`${W} [data-fb-prop='importEnabled']`); await h.wait(250); await colProps("col-09-inv")(h, W); }),
        /* AC-08: 11 names → error naming the column · AC-11: one name on two columns */
        "grid-imp-fb-04": fbw(async (h, W) => { await importOn(h, W); await colProps("col-09-name")(h, W); await h.fill(`${W} [data-fb-prop='importAliases']`, Array.from({ length: 11 }, (_, i) => `Denumire ${i + 1}`).join("\n"), { leave: false }); await h.wait(300); await h.scroll(`${W} [data-fb-group='import']`); }),
        "grid-imp-fb-05": fbw(async (h, W) => { await importOn(h, W); await colProps("col-09-inv")(h, W); await h.fill(`${W} [data-fb-prop='importAliases']`, "Cod", { leave: false }); await colProps("col-09-name")(h, W); await h.fill(`${W} [data-fb-prop='importAliases']`, "cod", { leave: false }); await h.wait(300); await h.scroll(`${W} [data-fb-group='import']`); }),
        /* AC-09: „Componente” (nested grid) made required → the switch error; Salvează opens the error list */
        "grid-imp-fb-06": fbw(async (h, W) => { await importOn(h, W); await colProps("col-09-parts")(h, W); await h.click(`${W} [data-fb-prop='required']`); await h.wait(250); await gridProps(h); await h.scroll(`${W} [data-fb-prop='importEnabled']`); }),
        "grid-imp-fb-07": fbw(async (h, W) => { await importOn(h, W); await colProps("col-09-parts")(h, W); await h.click(`${W} [data-fb-prop='required']`); await h.wait(250); await h.click(`${W} [data-gb-save]`); await h.wait(400); }),
        /* Previzualizare: the FO grid with „Importă din Excel/CSV” */
        "grid-imp-fb-08": fbw(async (h, W) => { await importOn(h, W); await h.click(`${W} [data-gb-mode='preview']`); await h.find(`${W} [data-gb-preview] [data-fo-grid-import]`); await h.wait(300); }),
      };
    })(),
    "fo-03": foReq(2),
    /* CAEM search with no match = the shared empty state inside the list (bare + compact) */
    "fo-03e": foReq(2, {}, async (h) => { await h.click("[data-fo-step-panel='2'] [data-fo-caem-button]"); await h.fill("[data-fo-caem-search]", "zzz", { leave: false }); document.querySelector("[data-fo-caem-menu]")?.scrollIntoView({ block: "center" }); await h.wait(200); }),
    /* 2026-10-16 · dropdown audit: the phone country-code list and the CAEM subgenre menu open (dropdown surface) */
    /* (2026-10-20: the first [data-fo-phone-code-button] in the DOM is the hidden guest one — the list never opened;
       now the visible step-2 phone, fo-02p kept as id) */
    "fo-02p": foReq(2, {}, async (h) => { const b = [...document.querySelectorAll("[data-fo-step-panel='2'] [data-fo-phone-code-button]")].find((x) => x.getBoundingClientRect().height > 0); b.scrollIntoView({ block: "center" }); b.click(); await h.find("[data-fo-step-panel='2'] [data-fo-phone-code-list]:not([hidden])"); }),
    /* 2026-10-20 · dropdown item size: an FO select list open (32 rows · 6 12 6 8 · list 4 / 2) */
    "fo-03u": foReq(2, {}, async (h) => { const b = [...document.querySelectorAll("[data-fo-step-panel='2'] .e-permits-fo-select__button")].find((x) => x.getBoundingClientRect().height > 0 && !x.disabled); b.scrollIntoView({ block: "center" }); b.click(); await h.find("[data-fo-step-panel='2'] .e-permits-fo-select__list:not([hidden])"); }),
    /* 2026-10-20 · phones: only the step bar is sticky — scrolled mid-form, the EVO bar / service name / draft line are gone */
    "fo-03v": foReq(2, {}, async (h) => { await h.wait(300); window.scrollTo(0, 700); await h.wait(200); }),
    /* 2026-10-20 · a select opened low on the screen (where the MSupport greeting sat): launcher + bubble step aside */
    "fo-03w": foReq(2, {}, async (h) => { const b = [...document.querySelectorAll("[data-fo-step-panel='2'] .e-permits-fo-select__button")].find((x) => x.getBoundingClientRect().height > 0 && !x.disabled); b.scrollIntoView({ block: "end" }); window.scrollBy(0, 120); await h.wait(200); b.click(); await h.find("[data-fo-step-panel='2'] .e-permits-fo-select__list:not([hidden])"); }),
    "fo-03s": foReq(2, {}, async (h) => {
      const code = await h.find("[data-fo-step-panel='2'] [data-fo-caem-button]"); code.click(); code.dispatchEvent(new FocusEvent("focus")); await h.wait(300);
      const opt = await h.find("[data-fo-caem-menu] [role=option]"); opt.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })); opt.click(); await h.wait(300);
      await h.click("[data-fo-subgen-button]"); await h.wait(200);
    }),
    /* US-13 / US-26 AC-07 in the primary form: a CAEM code picked, no subgenre → „Salvează” keeps the activity in edit with the inline error (shared validateSubgenRequired) */
    "fo-03x": foReq(2, {}, async (h) => {
      const code = await h.find("[data-fo-step-panel='2'] [data-fo-caem-button]"); code.click(); code.dispatchEvent(new FocusEvent("focus")); await h.wait(300);
      const opt = await h.find("[data-fo-caem-menu] [role=option]"); opt.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })); opt.click(); await h.wait(300);
      await h.click("[data-fo-step-panel='2'] [data-fo-repeat-act='save']"); await h.wait(300); await h.scroll("[data-fo-subgen-error]");
    }),
    /* repeat-caem-fo-v1: #1 saved (the line „I 56.10 · Restaurante · Restaurant clasic” + Editează / Elimină), #2 added in edit */
    "fo-03y": foReq(2, {}, async (h) => {
      const code = await h.find("[data-fo-step-panel='2'] [data-fo-caem-button]");
      const block = code.closest("[data-fo-repeat]");
      code.click(); await h.wait(300);
      block.querySelector("[data-fo-caem-menu] [role=option]").dispatchEvent(new MouseEvent("mousedown", { bubbles: true })); await h.wait(300);
      block.querySelector("[data-fo-subgen-list] [role=option]").dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
      block.querySelector("[data-fo-subgen-confirm]").click(); await h.wait(200);
      block.querySelector("[data-fo-repeat-act='save']").click(); await h.wait(200);
      block.querySelector("[data-fo-repeat-add]").click(); await h.wait(300);
      document.activeElement?.blur?.();
      block.scrollIntoView({ block: "center" });
    }),
    "fo-04": foReq(3),
    "fo-05": foReq(4),
    /* 2026-10-14 · one document shape in the FO: the picker keeps a card per document (type + source tag,
       file · size · Emis / Încărcat … · de … · Semnat electronic); the Verificare summary lists the attached
       documents titled by type */
    "fo-04d": foReq(3, {}, async (h) => { await h.click("[data-fo-step-panel='3'] [data-fo-open-doc-modal]"); await h.wait(400); }),
    "fo-04e": foReq(3, {}, async (h) => { await h.click("[data-fo-step-panel='3'] [data-fo-open-doc-modal]"); await h.wait(300); await h.click("[data-fo-doc-modal-list] .e-permits-fo-lib-item"); }),
    "fo-04f": foReq(3, {}, async (h) => { await h.click("[data-fo-step-panel='3'] [data-fo-open-doc-modal]"); await h.wait(300); await h.click("[data-fo-doc-modal-list] .e-permits-fo-lib-item"); await h.click("[data-fo-doc-modal-submit]:not(:disabled)"); await h.wait(300); }),
    /* doc-name-open-v1: the attached document's NAME (hover = underline, fo-04f1) opens the FO document viewer (fo-04f2);
       doc-card-hover-v1: the whole card is the target — fo-04f1 = the hovered card (darker grey + underlined name) */
    "fo-04f1": foReq(3, {}, async (h) => { await h.click("[data-fo-step-panel='3'] [data-fo-open-doc-modal]"); await h.wait(300); await h.click("[data-fo-doc-modal-list] .e-permits-fo-lib-item"); await h.click("[data-fo-doc-modal-submit]:not(:disabled)"); await h.wait(300); (await h.find("[data-fo-step-panel='3'] .e-permits-fo-doc-name")).setAttribute("data-demo-hover", ""); }),
    "fo-04f2": foReq(3, {}, async (h) => { await h.click("[data-fo-step-panel='3'] [data-fo-open-doc-modal]"); await h.wait(300); await h.click("[data-fo-doc-modal-list] .e-permits-fo-lib-item"); await h.click("[data-fo-doc-modal-submit]:not(:disabled)"); await h.wait(300); await h.click("[data-fo-step-panel='3'] .e-permits-fo-doc-name"); await h.find("#fo-certificate-modal.is-active [data-fo-cert-canvas]"); }),
    /* Acte necesare with both document kinds side by side: MDocs (blue) in the first field, an uploaded PDF (grey) in the second — one card surface (2026-10-15) */
    "fo-04g": foReq(3, {}, async (h) => {
      await h.click("[data-fo-step-panel='3'] [data-fo-open-doc-modal]"); await h.wait(300); await h.click("[data-fo-doc-modal-list] .e-permits-fo-lib-item"); await h.click("[data-fo-doc-modal-submit]:not(:disabled)"); await h.wait(300);
      await h.click("[data-fo-step-panel='3'] [data-fo-doc-field]:nth-of-type(2) [data-fo-open-doc-modal]"); await h.wait(300);
      await h.click('[data-fo-doc-tab="upload"]');
      const input = document.querySelector("[data-fo-doc-file-input]");
      const files = new DataTransfer();
      files.items.add(new File(["%PDF-1.4"], "planul-incaperilor-parter.pdf", { type: "application/pdf" }));
      input.files = files.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      await h.wait(200); await h.click("[data-fo-doc-modal-submit]:not(:disabled)"); await h.wait(300);
      await h.scroll("[data-fo-step-panel='3'] .e-permits-fo-mdocs__attachment");
    }),
    /* „Configurare flux” keeps the step (2026-10-15): step 3 with an MDocs document + an uploaded PDF and
       a typed step-2 answer, then Stare utilizator → Neautentificat (Autentificare Opțională): still step 3,
       as a guest — the upload stays, MDocs goes (account-bound) · -a back to Autentificat: both documents ·
       -gate MPass required: the gate, step 3 kept for the way back · -1 the guest's step 1 (demo identity)
       · -5 Livrare switched (guest = e-mail only) · capture with --hide .msup-bubble */
    /* 2026-10-21 (pd-tags-v1) · Acte necesare › „Adaugă document”: one „Alte documente” card (#1 Document) with its red trash */
    "fo-04x": foReq(3, {}, async (h) => { await h.click("[data-fo-step-panel='3'] [data-fo-add-other-doc]"); await h.wait(400); await h.scroll("[data-fo-step-panel='3'] [data-fo-other-doc-card]"); document.activeElement?.blur?.(); }),
    "fo-cfg-auth": foReq(3, {}, async (h) => { await cfgDocs(h); await cfgPick(h, "requiresAuth", "no"); await cfgPick(h, "authenticated", "no"); }),
    "fo-cfg-auth-a": foReq(3, {}, async (h) => { await cfgDocs(h); await cfgPick(h, "requiresAuth", "no"); await cfgPick(h, "authenticated", "no"); await cfgPick(h, "authenticated", "yes"); }),
    "fo-cfg-auth-gate": foReq(3, {}, async (h) => { await cfgDocs(h); await cfgPick(h, "authenticated", "no"); }),
    "fo-cfg-auth-1": foReq(3, {}, async (h) => {
      await cfgDocs(h); await cfgPick(h, "requiresAuth", "no"); await cfgPick(h, "authenticated", "no");
      await h.click("[data-fo-testcfg-close]");
      /* the stepper is hidden on phones: the same row click, dispatched directly */
      document.querySelector("[data-fo-screen='request'] [data-fo-step='1'] .e-permits-fo-stepper__row").click(); await h.wait(300);
    }),
    "fo-cfg-auth-5": foReq(5, {}, async (h) => { await cfgPick(h, "requiresAuth", "no"); await cfgPick(h, "authenticated", "no"); }),
    "fo-05d": foReq(4, {}, async (h) => { await h.scroll(".e-permits-fo-summary-docs"); }),
    /* doc-upload-v1 (2026-10-24) · FOD pattern „Document upload” — Acte necesare, US-20 (88480) only; each id at 1440
       and 375. du1 uploading (progress held at 62 %) · du2 wrong type · du3 over 60 MB (both = the card Error under
       the document) · du4 predefined documents attached, each file with its × (file-remove-x-v1, 2026-10-25 — was
       „Înlocuiește”) · du5 the file × clicked: the field stays (AC-05), empty again with „Adaugă fișier” focused (no
       error until „Înainte”; was the replace-mode picker, removed) · du6 / du7 „Alte documente” › Elimină = the FO confirm (uploaded file / MDocs link) · du8 „Înainte”
       with required documents missing (inline errors + summary, „Înainte” unavailable) · du9 MDocs does not answer
       (tab unavailable + notice, upload works) · du10 RSSPA does not answer (error + „Reîncearcă”) */
    /* upload-modal-v1 (2026-11-06): uploading + rejected files live IN the picker now → du1–du3 show the picker */
    "fo-04du1": foReq(3, { incarcare: "pauza" }, async (h) => { await upOpen(h, "[data-fo-doc-field='floor-plan']"); await upPick(h, [duFile("planul-incaperilor-parter.pdf", 2.4)]); await h.wait(700); }),
    "fo-04du2": foReq(3, {}, async (h) => { await upOpen(h, "[data-fo-doc-field='floor-plan']"); await upPick(h, [duFile("planul-incaperilor.heic", 3.1, "image/heic")]); document.activeElement?.blur?.(); }),
    "fo-04du3": foReq(3, {}, async (h) => { await upOpen(h, "[data-fo-doc-field='property-deed']"); await upPick(h, [duFile("contract-locatiune-scanat.pdf", 72)]); document.activeElement?.blur?.(); }),
    /* upload-modal-v1 (2026-11-06) · „Încarcă fișier” single vs multiple — components.md › „Upload from computer —
       single vs multiple”; each id at 1440 and 375. Single = „Schița spațiului” (1 file); multi = „Certificate de
       instruire igienică” (maxFiles 5, user 2026-11-06). up1 single empty · up2 single uploading (held
       62 %) · up3 single done (drop zone hidden, „Adaugă fișier” enabled) · up4 single rejected type (card Error +
       message, drop zone back) · up5 multi 3 files: done + uploading (held) + rejected over 60 MB, „2 din 5” · up6 multi
       at the max (5 done: drop zone hidden + note, „Adaugă 5 fișiere”) · up7 drag-over (library dropzone Active) ·
       up8 after „Adaugă 3 fișiere”: the field's document cards + „Adaugă fișier” (not full) · up9 the phone chooser
       focused = the step before the OS source sheet (system sheet, native, not ours: iOS „Photo Library / Take Photo /
       Choose File”, Android Camera / Files / Gallery — the prototype cannot show it) · up10 single done → × (drop
       zone back, the chooser focused) */
    "fo-04up1": foReq(3, {}, async (h) => { await upOpen(h, "[data-fo-doc-field='floor-plan']"); document.activeElement?.blur?.(); }),
    "fo-04up2": foReq(3, { incarcare: "pauza" }, async (h) => { await upOpen(h, "[data-fo-doc-field='floor-plan']"); await upPick(h, [duFile("planul-incaperilor-parter.pdf", 2.4)]); await h.wait(900); document.activeElement?.blur?.(); }),
    "fo-04up3": foReq(3, {}, async (h) => { await upOpen(h, "[data-fo-doc-field='floor-plan']"); await upPick(h, [duFile("planul-incaperilor-parter.pdf", 2.4)]); await upDone(h, 1); await h.wait(300); document.activeElement?.blur?.(); }),
    "fo-04up4": foReq(3, {}, async (h) => { await upOpen(h, "[data-fo-doc-field='floor-plan']"); await upPick(h, [duFile("planul-incaperilor.heic", 3.1, "image/heic")]); document.activeElement?.blur?.(); }),
    "fo-04up5": foReq(3, { incarcare: "pauza-ultimul" }, async (h) => {
      await upOpen(h, upHygiene); await upPick(h, [upCert("certificat-instruire-ion-rusu.pdf")]); await upDone(h, 1);
      await upPick(h, [upCert("certificat-instruire-maria-ceban.pdf"), duFile("certificat-instruire-scanat-color.pdf", 72)]); await h.wait(900); document.activeElement?.blur?.();
    }),
    "fo-04up6": foReq(3, {}, async (h) => {
      await upOpen(h, upHygiene);
      await upPick(h, ["ion-rusu", "maria-ceban", "andrei-lupu", "elena-cojocaru", "victor-munteanu"].map((n) => upCert(`certificat-instruire-${n}.pdf`)));
      await h.find("[data-fo-doc-modal-submit]:not(:disabled)"); await h.wait(300); document.activeElement?.blur?.();
    }),
    "fo-04up7": foReq(3, {}, async (h) => {
      await upOpen(h, "[data-fo-doc-field='floor-plan']"); document.activeElement?.blur?.();
      document.querySelector("[data-fo-doc-drop-zone]").dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true }));
    }),
    "fo-04up8": foReq(3, {}, async (h) => {
      await upOpen(h, upHygiene);
      await upPick(h, ["ion-rusu", "maria-ceban", "andrei-lupu"].map((n) => upCert(`certificat-instruire-${n}.pdf`)));
      await h.click("[data-fo-doc-modal-submit]:not(:disabled)"); await h.wait(300);
      await h.scroll(`[data-fo-step-panel='3'] ${upHygiene}`); document.activeElement?.blur?.();
    }),
    "fo-04up9": foReq(3, {}, async (h) => { await upOpen(h, "[data-fo-doc-field='floor-plan']"); [...document.querySelectorAll("[data-fo-doc-choose]")].find((b) => b.getClientRects().length)?.focus(); }),
    /* up11 a done file in the picker hovered (whole card, name underlined; the × keeps its own hover) · up12 its name
       clicked = the FO document viewer (A4) over the picker; „Închide” returns to the picker */
    "fo-04up11": foReq(3, {}, async (h) => { await upOpen(h, "[data-fo-doc-field='floor-plan']"); await upPick(h, [duFile("planul-incaperilor-parter.pdf", 2.4)]); await upDone(h, 1); await h.wait(300); document.activeElement?.blur?.(); (await h.find("[data-fo-doc-upload-preview] .e-permits-fo-doc-name")).setAttribute("data-demo-hover", ""); }),
    "fo-04up12": foReq(3, {}, async (h) => { await upOpen(h, "[data-fo-doc-field='floor-plan']"); await upPick(h, [duFile("planul-incaperilor-parter.pdf", 2.4)]); await upDone(h, 1); await h.wait(300); await h.click("[data-fo-doc-upload-preview] .e-permits-fo-doc-name"); await h.find("#fo-certificate-modal.is-active"); await h.wait(300); }),
    "fo-04up10": foReq(3, {}, async (h) => {
      await upOpen(h, "[data-fo-doc-field='floor-plan']"); await upPick(h, [duFile("planul-incaperilor-parter.pdf", 2.4)]); await upDone(h, 1);
      await h.click("[data-fo-doc-upload-preview] [data-fo-modal-file-remove]"); await h.wait(200);
    }),
    "fo-04du4": foReq(3, {}, async (h) => { await duAttached(h); await h.scroll("[data-fo-step-panel='3'] [data-fo-doc-field='property-deed']"); }),
    "fo-04du5": foReq(3, {}, async (h) => { await duAttached(h); await h.click("[data-fo-step-panel='3'] [data-fo-doc-field='property-deed'] .e-permits-fo-document-remove"); await h.wait(300); await h.scroll("[data-fo-step-panel='3'] [data-fo-doc-field='property-deed']"); }),
    /* other-doc-saved-v1: „Elimină” exists only on a SAVED „Alte documente” entry → saved first, then the confirm */
    "fo-04du6": foReq(3, {}, async (h) => { await duOther(h, "upload"); await h.click("[data-fo-step-panel='3'] [data-fo-save-other-doc]"); await h.wait(200); await h.click("[data-fo-step-panel='3'] .e-permits-fo-doc-field__actions [data-fo-remove-other-doc]"); await h.find("[data-fo-grid-confirm]:not([hidden])"); }),
    "fo-04du7": foReq(3, {}, async (h) => { await duOther(h, "mdocs"); await h.click("[data-fo-step-panel='3'] [data-fo-save-other-doc]"); await h.wait(200); await h.click("[data-fo-step-panel='3'] .e-permits-fo-doc-field__actions [data-fo-remove-other-doc]"); await h.find("[data-fo-grid-confirm]:not([hidden])"); }),
    "fo-04du8": foReq(3, {}, async (h) => { await duPick(h, "[data-fo-doc-field='property-deed']", duFile("contract-locatiune.pdf", 1.8)); await h.find("[data-fo-step-panel='3'] [data-fo-doc-field='property-deed'] [data-fo-doc]"); await h.click("[data-fo-step-panel='3'] [data-fo-next='step-3']"); await h.wait(300); }),
    "fo-04du9": foReq(3, { mdocs: "indisponibil" }, async (h) => { await h.click("[data-fo-step-panel='3'] [data-fo-doc-field='state-registry-extract'] [data-fo-open-doc-modal]"); await h.wait(400); }),
    "fo-04du10": foReq(3, { rsspa: "indisponibil" }),
    /* doc-card-hover-v1 + other-doc-saved-v1 (2026-10-25) · the same pattern, continued: du11 an attached document card
       hovered (the whole card: darker grey, name underlined → the viewer) · du12 „Alte documente” › a new one in EDIT
       (name, description, file, „Salvează”) · du13 SAVED = a required field's look (name, description, the file card,
       „Editează” + red „Elimină” on the right) · du14 „Editează” = the edit look again with „Anulează” · du15 the saved
       one › „Elimină” = the FO confirm · du16 „Salvează” with no name and no file (the field errors) */
    "fo-04du11": foReq(3, {}, async (h) => { await duAttached(h); await h.scroll("[data-fo-step-panel='3'] [data-fo-doc-field='property-deed']"); (await h.find("[data-fo-step-panel='3'] [data-fo-doc-field='property-deed'] .e-permits-fo-doc-name")).setAttribute("data-demo-hover", ""); }),
    "fo-04du12": foReq(3, {}, async (h) => { await duOtherEdit(h); }),
    "fo-04du13": foReq(3, {}, async (h) => { await duOtherSaved(h); }),
    "fo-04du14": foReq(3, {}, async (h) => { await duOtherSaved(h); await h.click("[data-fo-step-panel='3'] [data-fo-other-doc-card] [data-fo-edit-other-doc]"); await h.scroll("[data-fo-step-panel='3'] [data-fo-other-doc-card]"); }),
    "fo-04du15": foReq(3, {}, async (h) => { await duOtherSaved(h); await h.click("[data-fo-step-panel='3'] [data-fo-other-doc-card] .e-permits-fo-doc-field__actions [data-fo-remove-other-doc]"); await h.find("[data-fo-grid-confirm]:not([hidden])"); }),
    "fo-04du16": foReq(3, {}, async (h) => { await h.click("[data-fo-step-panel='3'] [data-fo-add-other-doc]"); await h.wait(300); await h.click("[data-fo-step-panel='3'] [data-fo-save-other-doc]"); await h.scroll("[data-fo-step-panel='3'] [data-fo-other-doc-card]"); document.activeElement?.blur?.(); }),
    "fo-06": foReq(5),
    "fo-07": foReq(6),
    "fo-08": foReq(7, { paid: "1" }),
    "fo-08a": foReq(7, { paid: "1", cert: "error" }),
    /* finish-doc-error-filecard-v1: „Reîncearcă” on the error card → the generated certificate card, focus on its action */
    "fo-08a1": foReq(7, { paid: "1", cert: "error" }, async (h) => { await h.click("[data-fo-finish-document-retry]"); }),
    "fo-08b": foReq(7, { paid: "1", cert: "none" }),
    "fo-08c": foReq(7),
    "fo-08d": foReq(7, { paid: "1" }, async (h) => { await h.click("[data-fo-finish-document]"); }),
    "fo-08e": foReq(7, { paid: "1", cert: "unavailable" }, async (h) => { await h.click("[data-fo-finish-document]"); await h.click("[data-fo-cert-download]"); }),
    /* ---- Guest requestor, no account (fo-g): Figma FOD-Components-flow „Guest lane · without
       account” 633:7411, G1–G8. #access / #guest open the screens; ?guest=pf|pj|pfpj = the
       service's auth.availableFor (PF + PJ by default). Names are typed, never looked up. ---- */
    ...(() => {
      const G = "[data-fo-screen='guest']";
      const guest = (params, run) => ({ page: PP_FO, flow: "full", params, hash: "#guest", ready: `${G} h1`, run });
      const fill = (values) => async (h) => { for (const [selector, value] of Object.entries(values)) await h.fill(`${G} ${selector}`, value); };
      const pj = async (h) => { await h.click(`${G} [data-fo-guest-type="PJ"]`); };
      const other = async (h) => { await h.click(`${G} .e-permits-fo-radio:has(input[value="other"])`); };
      const consent = async (h) => { await h.click(`${G} .e-permits-fo-consent`); };
      const next = async (h) => { await h.click(`${G} [data-fo-guest-next]`); await h.wait(300); };
      /* „Adaugă fișier” → the upload tab (no MDocs library for a guest) → a PDF from the device */
      const attach = (key, name) => async (h) => {
        await h.click(`${G} [data-fo-doc-field="${key}"] [data-fo-open-doc-modal]`);
        const input = document.querySelector("[data-fo-doc-file-input]");
        const files = new DataTransfer();
        files.items.add(new File(["%PDF-1.4"], name, { type: "application/pdf" }));
        input.files = files.files;
        input.dispatchEvent(new Event("change", { bubbles: true }));
        await h.wait(200);
        await h.click("[data-fo-doc-modal-submit]:not(:disabled)");
      };
      const me = fill({ "#fo-guest-idnp": "2004001234567", "#fo-guest-surname": "Popescu", "#fo-guest-firstname": "Ion", "#fo-guest-phone": "60999999", "#fo-guest-email": "ion.popescu@gmail.com" });
      const represented = fill({ "#fo-guest-rep-idnp": "2990000000011", "#fo-guest-rep-surname": "Popescu", "#fo-guest-rep-firstname": "Maria" });
      const idno = (value, ms = 1300) => async (h) => { await h.fill(`${G} #fo-guest-idno`, value); await h.wait(ms); };
      /* G4 filled: me + the represented person + the notarial power of attorney */
      const g4Filled = async (h) => { await other(h); await me(h); await represented(h); await attach("guest-procura", "procura-notariala.pdf")(h); };
      const g5Filled = async (h) => { await idno("1012600000002")(h); await me(h); await attach("guest-mandat", "decizie-numire-administrator.pdf")(h); };
      /* through the wizard in guest mode: 2 → 3 → 4 → 5 → 6 (MPay) → 7 */
      const toStep = (step) => async (h) => {
        const order = ["step-2", "step-3", "step-4", "step-5"];
        for (let n = 2; n < Math.min(step, 6); n += 1) {
          /* doc-upload-v1: „Înainte” on Acte necesare needs the required documents (US-20 AC-06) */
          if (n === 3) document.querySelectorAll("[data-fo-step-panel='3'] [data-fo-doc-field][data-fo-doc-required] [data-fo-doc-field-files]").forEach((box) => { if (!box.querySelector("[data-fo-doc]")) window.GEAPFormRender?.attachFileItem?.(box, "document-scanat.pdf", "1.2 MB"); });
          await h.click(`[data-fo-step-panel="${n}"] [data-fo-next="${order[n - 2]}"]`);
        }
        if (step === 7) { await h.click("[data-fo-payment-pay]"); await h.wait(1600); }
      };
      return {
        /* „Autentifică-te sau continuă fără cont” and the guest form it opens (G1, PF + PJ) */
        "fo-g0": { page: PP_FO, flow: "full", hash: "#access", ready: "[data-fo-screen='access'] h1" },
        "fo-g1": { page: PP_FO, flow: "full", hash: "#access", ready: "[data-fo-access-guest]", run: async (h) => { await h.click("[data-fo-access-guest]"); } },
        /* G1b: „Persoană juridică” — IDNO, the company name from the registry, representative typed */
        "fo-g1b": guest({}, pj),
        /* 1c the registry is being asked (skeleton + loading message) · 1d answered · 1e unknown IDNO */
        "fo-g1c": guest({ registru: "asteptare" }, async (h) => { await pj(h); await idno("1012600000002", 300)(h); }),
        "fo-g1d": guest({}, async (h) => { await pj(h); await idno("1012600000002")(h); }),
        "fo-g1e": guest({}, async (h) => { await pj(h); await idno("1012600000099")(h); }),
        /* G2 PF only · G3 PJ only: the form directly, no type selector */
        "fo-g2": guest({ guest: "pf" }),
        "fo-g3": guest({ guest: "pj" }),
        /* G4: Pentru altă persoană — represented person + notarial power of attorney (empty / filled) */
        "fo-g4": guest({}, async (h) => { await other(h); await h.scroll(`${G} [data-fo-guest-represented]`); }),
        "fo-g4a": guest({}, async (h) => { await g4Filled(h); await h.scroll(`${G} [data-fo-guest-represented]`); }),
        /* G5: on behalf of a company — IDNO + representative + procură / decizia de numire */
        "fo-g5": guest({ guest: "pj" }, async (h) => { await g5Filled(h); await h.scroll(`${G} [data-fo-guest-mandate]`); }),
        /* G6: „Înainte” with nothing typed (G4) · wrong formats (PF) · PJ with an unknown IDNO */
        "fo-g6": guest({}, async (h) => { await other(h); await next(h); }),
        "fo-g6a": guest({}, async (h) => {
          await fill({ "#fo-guest-idnp": "20040012", "#fo-guest-surname": "Popescu", "#fo-guest-firstname": "Ion", "#fo-guest-phone": "6099", "#fo-guest-email": "ion.popescu@" })(h);
          await consent(h); await next(h);
        }),
        "fo-g6b": guest({ guest: "pj" }, async (h) => { await idno("1012600000099")(h); await next(h); }),
        /* after „Înainte” (valid): the same wizard in guest mode — 7 Detalii solicitare (no draft),
           7a Acte necesare with the power of attorney carried over (G4), 7b Verificare, 7c Livrare by
           e-mail / desk only, 7d Finalizare by e-mail + invitation to sign in */
        "fo-g7": guest({}, async (h) => { await me(h); await consent(h); await next(h); await h.find("[data-fo-step-panel='2'] h1"); }),
        "fo-g7a": guest({}, async (h) => { await g4Filled(h); await consent(h); await next(h); await toStep(3)(h); }),
        "fo-g7b": guest({}, async (h) => { await g4Filled(h); await consent(h); await next(h); await toStep(4)(h); }),
        "fo-g7c": guest({}, async (h) => { await me(h); await consent(h); await next(h); await toStep(5)(h); }),
        "fo-g7d": guest({}, async (h) => { await me(h); await consent(h); await next(h); await toStep(7)(h); }),
        /* G8: leaving without an account — the logo asks first (no draft for a guest) */
        "fo-g8": guest({ guest: "pf" }, async (h) => { await me(h); await h.click(".e-permits-fo-auth__evo-logo"); }),
      };
    })(),
    "pp-01": ppCab(),
    "pp-01a": ppCab(async (h) => { await h.click("[data-cab-card='act-izvoras'] [data-cab-menu-trigger]"); }),
    "pp-01b": ppCab(async (h) => { await h.click("[data-cab-card='act-piata-mare'] [data-cab-menu-trigger]"); }),
    "pp-01c": ppCab(async (h) => { await h.scroll("[data-cab-card='act-depozit-10']"); await h.click("[data-cab-card='act-depozit-10'] [data-cab-menu-trigger]"); }),
    "pp-01d": ppCab(async (h) => { await h.click("[data-cab-card='act-izvoras'] .e-permits-fo-lib-item__title"); }),
    "pp-01e": ppCab(async (h) => { await h.click("[data-cab-card='act-lab-10'] .e-permits-fo-lib-item__title"); }),
    /* dig-v1 (US-417 AC-11): the paper act is listed only after its digitization is confirmed */
    "pp-01f": { ...ppCab(async (h) => { await cabFind(h, "act-cofetaria"); }), params: { ["dig-cerere"]: "confirmata" } },
    /* start-dialog-v1: the list item → „Before you start” (pp-01a2 Reperfectare; pp-01g Retragere = the merged consequence) */
    "pp-01a2": ppCab(async (h) => { await h.click("[data-cab-card='act-izvoras'] [data-cab-menu-trigger]"); await actMenuPick("[data-cab-card='act-izvoras'] [data-cab-pp='reperfectare']")(h); await h.find("#start-dialog.is-active"); await h.wait(250); }),
    "pp-01g": ppCab(async (h) => { await h.click("[data-cab-card='act-izvoras'] [data-cab-menu-trigger]"); await actMenuPick("[data-cab-card='act-izvoras'] [data-cab-pp='retragere']")(h); }),
    /* „Filtre” = the shared facet filter (2026-10-17): Statut = Expirat applied (desktop bar / phone sheet) */
    "pp-01h": ppCab(async (h) => { await cabPick("status", ["Expirat"])(h); await cabCommit(h); }),
    "pp-01i": ppCab(async (h) => { await cabFind(h, "act-bistro"); await h.click("[data-cab-card='act-bistro'] .e-permits-fo-lib-item__title"); }),
    /* act profile = the RAP act profile (2026-10-17): AC-17 dates, tacit badge, the shared act dialogs */
    "pp-01j": ppCab(async (h) => { await h.click("[data-cab-card='act-piata-mare'] .e-permits-fo-lib-item__title"); }),
    "pp-01k": ppCab(async (h) => { await h.scroll("[data-cab-card='act-cantina']"); await h.click("[data-cab-card='act-cantina'] .e-permits-fo-lib-item__title"); }),
    "pp-01l": ppCab(async (h) => { await cabFind(h, "act-licenta-demo"); await h.click("[data-cab-card='act-licenta-demo'] .e-permits-fo-lib-item__title"); }),
    /* act-profile-v1 (2026-10-21): „Vezi act permisiv” opens the act document (MDocs A4, „Vizualizare act” · Descarcă) —
       the old data dialog is gone (its data is on the page); m / o = the Valabil act, n = the Suspendat one (watermark) */
    "pp-01m": ppCab(async (h) => { await h.click("[data-cab-card='act-izvoras'] .e-permits-fo-lib-item__title"); await h.click("[data-cab-view-act]"); await h.find("[data-rap-act-data].is-active [data-rap-data-generate]"); await h.wait(250); await h.click("[data-rap-act-data].is-active [data-rap-data-generate]"); await h.find("[data-rap-act-modal]:not([hidden]) [data-rap-act-canvas]"); }),
    "pp-01n": ppCab(async (h) => { await h.click("[data-cab-card='act-piata-mare'] .e-permits-fo-lib-item__title"); await h.click("[data-cab-view-act]"); await h.find("[data-rap-act-data].is-active [data-rap-data-generate]"); await h.wait(250); await h.click("[data-rap-act-data].is-active [data-rap-data-generate]"); await h.find("[data-rap-act-modal]:not([hidden]) [data-rap-act-canvas]"); }),
    /* the act rows = the FO intent rows (2026-10-17): „Descarcă actul (MDocs)” lives in the profile (Vezi act permisiv → Descarcă) */
    "pp-01o": ppCab(async (h) => { await h.click("[data-cab-card='act-izvoras'] .e-permits-fo-lib-item__title"); await h.click("[data-cab-view-act]"); await h.find("[data-rap-act-data].is-active [data-rap-data-generate]"); await h.wait(250); await h.click("[data-rap-act-data].is-active [data-rap-data-generate]"); await h.find("[data-rap-act-modal]:not([hidden]) [data-rap-act-canvas]"); }),
    /* US-55 AC-09 / AC-10: „Anulare” from Valabil and from Suspendat (DEMO service), same rules as Retragere */
    /* configured act fields (2026-10-19): the depot's 2 groups, a list value, the „Cote anuale autorizate” table
       (7 rows → first 5 + „Arată toate (7)”), expanded, and the A4 form — on the profile itself since act-profile-v1
       („Ce permite actul” + „Substanțe controlate”), the A4 in „Vizualizare act” */
    "pp-01x": ppCab(async (h) => { await h.scroll("[data-cab-card='act-depozit-10']"); await h.click("[data-cab-card='act-depozit-10'] .e-permits-fo-lib-item__title"); await h.find("[data-cab-detail] .e-permits-act-fields__records"); await h.wait(250); await h.scroll("[data-cab-detail] .e-permits-act-fields__records"); }),
    "pp-01y": ppCab(async (h) => { await h.scroll("[data-cab-card='act-depozit-10']"); await h.click("[data-cab-card='act-depozit-10'] .e-permits-fo-lib-item__title"); await h.find("[data-cab-detail] .e-permits-act-fields__records"); await h.wait(250); await h.click("[data-cab-detail] .e-permits-act-fields__records [data-act-fields-more]"); await h.scroll("[data-cab-detail] .e-permits-act-fields__records"); }),
    "pp-01z": ppCab(async (h) => { await h.scroll("[data-cab-card='act-depozit-10']"); await h.click("[data-cab-card='act-depozit-10'] .e-permits-fo-lib-item__title"); await h.click("[data-cab-view-act]"); await h.find("[data-rap-act-data].is-active [data-rap-data-generate]"); await h.wait(250); await h.click("[data-rap-act-data].is-active [data-rap-data-generate]"); await h.find("[data-rap-act-modal]:not([hidden]) [data-rap-act-canvas]"); }),
    /* act-data-first-v1 (2026-10-27): „Vezi act permisiv” opens the DATA panel (docked ≥ 1024); „Generează documentul” opens the A4 (pp-01m…) */
    "pp-01za": ppCab(async (h) => { await h.click("[data-cab-card='act-izvoras'] .e-permits-fo-lib-item__title"); await h.click("[data-cab-view-act]"); await h.find("[data-rap-act-data].is-active .e-permits-dosar-profil__card"); await h.wait(300); }),
    "pp-01zb": ppCab(async (h) => { await h.scroll("[data-cab-card='act-depozit-10']"); await h.click("[data-cab-card='act-depozit-10'] .e-permits-fo-lib-item__title"); await h.click("[data-cab-view-act]"); await h.find("[data-rap-act-data].is-active .e-permits-act-fields__records"); await h.wait(300); await h.scroll("[data-rap-act-data] .e-permits-act-fields__records"); }),
    "pp-01p": ppCab(async (h) => { await cabFind(h, "act-licenta-demo"); await h.click("[data-cab-card='act-licenta-demo'] [data-cab-menu-trigger]"); }),
    /* the profile's visible menu trigger: „Postprocese ⌄” on desktop, the overflow „⋯” on phones (act-profile-v1) */
    /* external-link-v1 (2026-10-22): „Vezi solicitarea” = label + trailing external icon, new tab; on phones it sits in the
       header „⋯” (opened here; 320 — at 375 both buttons fit since profile-header-phone-medium-v1), on desktop it is the
       header button. Was a second "pp-01r" key, silently overridden by the hover state below → pp-03h */
    "pp-03h": ppCab(async (h) => {
      await h.click("[data-cab-card='act-izvoras'] .e-permits-fo-lib-item__title");
      await h.wait(300);
      const more = [...document.querySelectorAll("[data-cab-detail] .cab-act-header__overflow [data-cab-menu-trigger]")].find((el) => el.getClientRects().length);
      if (more) await h.click("[data-cab-detail] .cab-act-header__overflow [data-cab-menu-trigger]");
    }),
    "pp-01q": ppCab(async (h) => { await cabFind(h, "act-licenta-susp"); await h.click("[data-cab-card='act-licenta-susp'] .e-permits-fo-lib-item__title"); await h.wait(150); await h.click("[data-cab-detail] .e-permits-page-header__actions > :not([hidden]) > [data-cab-menu-trigger]"); }),
    /* the act with a post-process in progress: every item disabled with its reason (US-55 AC-14) */
    "pp-01r": ppCab(async (h) => { await h.scroll("[data-cab-card='act-lab-10']"); await h.hover("[data-cab-card='act-lab-10']"); }),
    /* „Filtre”: the bar / popover (desktop) — the chip row + Statut sheet (phones) */
    "pp-01s": ppCab(async (h) => { await cabOpen(h); await ffFacet(h, "status"); }),
    /* facet-popover-v2: Denumire act (s3) / Autoritate with „agentia” typed (s4) — wider popover + the search on top */
    "pp-01s3": ppCab(async (h) => { await cabOpen(h); await ffFacet(h, "denumire"); await h.wait(200); }),
    "pp-01s4": ppCab(async (h) => { await cabOpen(h); await ffFacet(h, "autoritate"); await h.fill("[data-filter-search]", "agentia", { leave: false }); await h.wait(600); }),
    /* „Sortează” (acts-sort-v1, the Solicitările mele control): s1 the menu open (phones: the sort sheet) · s2 sorted by
       „Valabil până la”, cele mai apropiate (desktop: the key pick; phones: the sheet → „Aplică”) — trigger + announcement */
    "pp-01s1": ppCab(async (h) => { await h.click(".cab-sort__trigger"); if (cabPhone()) await h.wait(350); }),
    "pp-01s2": ppCab(async (h) => { if (cabPhone()) { await smSortSheet("valid")(h); await h.click("[data-sort-sheet-apply]"); await h.wait(400); return; } await h.click(".cab-sort__trigger"); await h.click('[data-cab-sort-key="valid"]'); }),
    /* search by act number + more than 10 acts → the Cabinet pager (demo ?acte=multe) */
    "pp-01t": { ...ppCab(null), params: { acte: "multe" } },
    "pp-01u": ppCab(async (h) => { await h.fill("[data-cab-search]", "ASF-2025", { leave: false }); }),
    /* Feature 90818 / US-159: an expired MPower → full restriction (notice, no data, no actions) */
    "pp-01v": { page: "cabinet-evo/index.html", params: { as: "mpower-pj-lumina" }, ready: "[data-cab-restriction]:not([hidden]) .cab-callout", run: null },
    /* a subject without acts → the shared empty state (no legacy demo permits) */
    "pp-01w": { page: "cabinet-evo/index.html", params: { as: "mpower-pf-vrabie" }, ready: "[data-cab-empty]:not([hidden]) .e-permits-empty", run: null },
    /* act profile (act-profile-v1, 2026-10-21; components.md › „Act profile”) — deep links ?act=<id> (+ ?as=):
       03 Anulat by the authority (reason, decision, contestație term → its request) · 03a paper act (offline notice,
       no Postprocese, issued on paper in Istoric) · 03b Suspendat by the authority (reason, decision, „Cere reluarea
       valabilității →”) · 03c Valabil expiring in 45 days, seen by a representative (MPower: Beneficiar first,
       „Inițiază prelungirea →”) · 03d the Istoric of a Valabil act (request, issue, duplicate, end of validity) */
    "pp-03": { page: "cabinet-evo/index.html", params: { as: "pf-anastasia", act: "act-ana-anulat" }, ready: "[data-cab-detail]:not([hidden]) #cab-act-title", run: null },
    /* cabinet-skeleton-v1 (2026-10-23): the loading skeletons, frozen (?latency=freeze — the simulated answer never
       comes): pp-01-loading the acts list on its first load (real toolbar, inert, „Filtre” / „Sortează” disabled, 6
       skeleton rows), pp-03-loading the act profile opened by its address (header + sections skeleton) */
    "pp-01-loading": { page: "cabinet-evo/index.html", params: { latency: "freeze" }, ready: "[data-cab-skeleton] .cab-skeleton-row", run: null },
    "pp-03-loading": { page: "cabinet-evo/index.html", params: { as: "pf-anastasia", act: "act-ana-anulat", latency: "freeze" }, ready: "[data-cab-profile-skeleton]", run: null },
    "pp-03a": { page: "cabinet-evo/index.html", params: { act: "act-cofetaria", ["dig-cerere"]: "confirmata" }, ready: "[data-cab-detail]:not([hidden]) #cab-act-title", run: null },
    "pp-03b": { page: "cabinet-evo/index.html", params: { act: "act-licenta-susp" }, ready: "[data-cab-detail]:not([hidden]) #cab-act-title", run: null },
    "pp-03c": { page: "cabinet-evo/index.html", params: { as: "pj-vita-plant", act: "act-vita-farm" }, ready: "[data-cab-detail]:not([hidden]) #cab-act-title", run: null },
    "pp-03d": { page: "cabinet-evo/index.html", params: { act: "act-izvoras" }, ready: "[data-cab-detail]:not([hidden]) #cab-act-title", run: async (h) => { await h.scroll("#cab-act-history"); } },
    /* act-profile-url-v1 (2026-10-22, user: „act permisiv profile should have a unique URL”): every act profile is
       ?act=<id> (pp-03…: opened straight from the address); an unknown id = the not-found state: the breadcrumb back to
       „Actele mele permisive” + the library empty state */
    "pp-03x": { page: "cabinet-evo/index.html", params: { act: "act-nu-exista" }, ready: "[data-cab-detail]:not([hidden]) .e-permits-empty", run: null },
    /* type-first-v1 (2026-10-21, user: „first the name of the act, then the location, if any”): 03e an act WITHOUT a
       location (transport licence: H1 = the type, no subtitle) · 03f another act type for the same place (Izvoraș
       alcohol licence: H1 = the type, subtitle = the place) · 04 the list searched by the place — 3 act types, one place */
    "pp-03e": { page: "cabinet-evo/index.html", params: { act: "act-transport" }, ready: "[data-cab-detail]:not([hidden]) #cab-act-title", run: null },
    "pp-03f": { page: "cabinet-evo/index.html", params: { act: "act-izvoras-alcool" }, ready: "[data-cab-detail]:not([hidden]) #cab-act-title", run: null },
    /* cabinet-header-v1: the 144-character act type (service 10) in the BO header with its three actions */
    "pp-03g": { page: "cabinet-evo/index.html", params: { act: "act-depozit-10" }, ready: "[data-cab-detail]:not([hidden]) #cab-act-title", run: null },
    /* start-dialog-v1: the profile header „Postprocese ⌄” item (desktop; phones: the „⋯” › item) → „Before you start”
       (pp-03i Prelungire on the depot act) · pp-03j the alert primary „Cere reluarea valabilității” (Suspendat act) ·
       pp-03k the act alert „Depune contestație” (annulled by the authority, in the appeal term) */
    "pp-03i": { page: "cabinet-evo/index.html", params: { act: "act-depozit-10" }, ready: "[data-cab-detail]:not([hidden]) #cab-act-title", run: async (h) => {
      await h.wait(300);
      const visible = (sel) => [...document.querySelectorAll(sel)].find((el) => el.getClientRects().length);
      const trigger = visible("[data-cab-detail] .e-permits-page-header__actions [data-cab-menu-trigger]");
      if (trigger) trigger.click();
      await h.wait(250);
      const item = visible("[data-cab-detail] [data-cab-pp='prelungire']");
      if (item) item.click();
      await h.find("#start-dialog.is-active"); await h.wait(250);
    } },
    "pp-03j": { page: "cabinet-evo/index.html", params: { act: "act-licenta-susp" }, ready: "[data-cab-detail]:not([hidden]) #cab-act-title", run: async (h) => { await h.click("[data-cab-detail] .cab-alert-card [data-cab-pp]"); await h.find("#start-dialog.is-active"); await h.wait(250); } },
    "pp-03k": { page: "cabinet-evo/index.html", params: { as: "pf-anastasia", act: "act-ana-anulat" }, ready: "[data-cab-detail]:not([hidden]) #cab-act-title", run: async (h) => { await h.click("[data-cab-detail] [data-cab-alert-appeal]"); await h.find("#start-dialog.is-active"); await h.wait(250); } },
    "pp-04": ppCab(async (h) => { await h.fill("[data-cab-search]", "Izvoraș", { leave: false }); }),
    "pp-02": ppIntent(),
    "pp-02a": ppIntent(async (h) => { await h.click("[data-fo-intent-act='act-izvoras'] [data-fo-intent-trigger]"); }),
    /* start-dialog-v1 (2026-10-29): every item → the shared „Before you start” dialog: pp-02e Reperfectare (routine,
       primary „Începe”) · pp-02b Retragere (the consequence inside „Ce urmează”, red „Începe” — the old consequence
       modal is gone) · pp-02f „Începe” → the request steps */
    "pp-02e": ppIntent(async (h) => { await h.click("[data-fo-intent-act='act-izvoras'] [data-fo-intent-trigger]"); await actMenuPick("[data-fo-intent-act='act-izvoras'] [data-fo-intent-postprocess='reperfectare']")(h); await h.find("#start-dialog.is-active"); await h.wait(250); }),
    "pp-02f": ppIntent(async (h) => { await h.click("[data-fo-intent-act='act-izvoras'] [data-fo-intent-trigger]"); await actMenuPick("[data-fo-intent-act='act-izvoras'] [data-fo-intent-postprocess='reperfectare']")(h); await h.click("#start-dialog.is-active [data-start-dialog-start]"); await h.find("body[data-fo-postprocess] [data-fo-step-panel]:not([hidden]) h1"); }),
    "pp-02b": ppIntent(async (h) => { await h.click("[data-fo-intent-act='act-izvoras'] [data-fo-intent-trigger]"); await actMenuPick("[data-fo-intent-act='act-izvoras'] [data-fo-intent-postprocess='retragere']")(h); }),
    /* a locked act row (post-process in progress): the full-width subtle warning notice under the row */
    "pp-02d": { ...ppIntent(), params: { incurs: "act-izvoras" } },
    /* tacit-tag-v1 (user 2026-10-21): a Valabil act approved tacitly = ONE „Aprobare tacită” tag; a tacit act in another
       status (Suspendat) keeps its status tag only */
    "pp-02t": { ...ppIntent(), params: { tacit: "act-izvoras,act-piata-mare" } },
    "pp-02c": ppIntent(async (h) => {
      await h.click("[data-fo-avatar-trigger]");
      await h.click("[data-fo-avatar-proxy-toggle]");
      await h.click("[data-fo-avatar-role][data-fo-subject-id='mpower-pj-nord-agro']");
      /* intent-skip-empty-v1: an identity without acts goes straight to the new request (step 1) */
      await h.find("[data-fo-step-panel='1']:not([hidden]) h1");
    }),
    /* ---- US-54 Adresă prin cod cadastral (adr-): Form Designer › Address pattern › Data
       („Cod cadastral” row) and the request form, service 09 step 2 „Detalii solicitare” ---- */
    ...(() => {
      const ADR = "[data-fo-step-panel='2'] [data-fo-cascade-address] [data-fo-address-input]";
      const bld = (run, { scroll = true } = {}) => ({ page: PP_FO, flow: "builder", ready: "[data-builder-component='address']", run: async (h) => {
        await h.click("[data-builder-component='address']");
        await h.click("[data-type='address']");
        await h.click("[data-builder-prop-tab='data']");
        if (run) await run(h);
        if (scroll) await h.scroll("[data-address-item='cadastral']");
      } });
      const expand = async (h) => { await h.click("[data-address-toggle-section='cadastral']"); };
      const adr = (params, run) => foReq(2, params, async (h) => { await h.scroll(ADR); if (run) await run(h); });
      /* a background headless tab gets no focus event from el.focus(): send the one a click gives */
      const openList = async (h) => { const el = await h.focus(ADR); el.dispatchEvent(new FocusEvent("focus")); await h.wait(300); };
      /* nothing is sent while typing (2026-10-13): a code typed in the search opens the list whose
         first row „Caută codul cadastral «…»” sends it; in „Cod cadastral” the arrow submit does */
      const ACTION = "[data-fo-step-panel='2'] [data-fo-cascade-address] .e-permits-fo-address-search__option";
      const typeCode = (value) => async (h) => { await h.fill(ADR, value, { leave: false }); await h.wait(200); };
      const sendRow = async (h) => {
        const row = await h.find(ACTION, "Caută codul cadastral");
        row.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
      };
      const code = (value, ms = 1900) => async (h) => { await typeCode(value)(h); await sendRow(h); await h.wait(ms); };
      const COD = "[data-fo-step-panel='2'] [data-fo-cascade-address] [data-fo-cadastral-input]";
      const SUBMIT = "[data-fo-step-panel='2'] [data-fo-cascade-address] [data-fo-cadastral-submit]";
      /* mode B: „Cod cadastral” opens from „Adaugă codul cadastral” first (progressive disclosure) */
      const openCode = async (h) => {
        const toggle = document.querySelector("[data-fo-step-panel='2'] [data-fo-cascade-address] [data-fo-cadastral-toggle]");
        if (toggle && !toggle.hidden) { toggle.click(); await h.wait(250); }
      };
      const typeCod = (value) => async (h) => { await openCode(h); await h.fill(COD, value, { leave: false }); };
      const cod = (value, ms = 1900) => async (h) => { await typeCod(value)(h); await h.click(SUBMIT); await h.wait(Math.max(0, ms - 450)); };
      return {
        "adr-01": bld(expand),
        "adr-01a": bld(async (h) => { await h.click("[data-address-visible='cadastral']"); }),
        "adr-01b": bld(async (h) => { await h.click("[data-address-required-chip='cadastral']"); await expand(h); }),
        "adr-02": adr(),
        "adr-02a": adr({}, openList),
        "adr-02b": adr({ solicitant: "pj-vita-plant" }, openList),
        /* a code typed in the search: the list's first row „Caută codul cadastral «…»” (nothing sent yet) */
        "adr-03b": adr({}, typeCode("0100510")),
        /* sent from that row, SRRE pending: inline spinner + skeletons in the parts it fills + loading message (AC-11) */
        "adr-03": adr({ srre: "asteptare" }, code("0100510.123", 1200)),
        /* a changed code after a fill (slow SRRE, 3 s): the filled parts turn back into skeletons */
        "adr-03a": adr({ srre: "lent" }, async (h) => { await code("0100510.123", 4200)(h); await code("1701102.330", 1300)(h); }),
        "adr-04": adr({}, code("0100510.123")),
        "adr-04a": adr({}, async (h) => {
          await openList(h);
          const option = await h.find(".e-permits-fo-address-search__option", "6401213.112");
          option.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
          await h.wait(1900);
        }),
        "adr-05": adr({}, async (h) => { await code("0100510.123")(h); await code("1701102.330")(h); }),
        "adr-06": adr({}, async (h) => { await code("0100510.123")(h); await h.fill(ADR, "", { leave: false }); (await h.find(ADR)).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await h.wait(200); }),
        /* AC-16 with the × of the search input: fields empty + editable, focus back in the field */
        "adr-06a": adr({}, async (h) => {
          await code("0100510.123")(h);
          await h.click("[data-fo-step-panel='2'] [data-fo-cascade-address] .search-input .btn-icon.clear");
          await h.wait(300);
          /* the saved-codes list reopens on the emptied field; close it to show the released fields */
          (await h.find(ADR)).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
          await h.wait(200);
        }),
        "adr-07": adr({}, code("0100510.999")),
        /* AC-21: the invalid code corrected (typed, not sent yet) → the error is gone, the hint is back */
        "adr-07a": adr({}, async (h) => { await code("0100510.999")(h); await typeCode("0100510.123")(h); (await h.find(ADR)).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await h.wait(200); }),
        /* US-54 in the CURRENT Form Designer (fb-win-v1 address window; adr-grid-v1 2026-11-24 = the editable grid window):
           w1 the window — library „Părțile adresei” left, the parts on the canvas as grid column cards (AC-02 / AC-03) ·
           w2 Cod cadastral selected → its panel: Obligatoriu ✱ (checkbox) + width + SRRE facts · w3 Obligatoriu on → red star ·
           w4 Cod cadastral deleted (🗑) → off the canvas = not in the form (AC-04), back as an addable library item ·
           w4a Telefon dragged before Țară, frozen mid-drag (drop indicator) · w4b after the drop (Telefon first) ·
           w4c Stradă duplicated → the copy carries the error (the FO shows a part once) · w5 Previzualizare with Cod cadastral
           deleted → no code field, search „Caută adresa” (AC-04) · w5a Previzualizare after the reorder (Telefon first) ·
           w6 Previzualizare by default. BO desktop only. Scope for QA: .e-permits-gridb */
        ...(() => {
          const W = ".e-permits-gridb:not([hidden])";
          const part = (key) => `${W} [data-gb-part='${key}']`;
          const win = (run) => ({ page: PP_FO, flow: "builder", ready: "[data-fb-ready]", run: async (h) => {
            await h.click("[data-builder-component='address']");
            const cardSel = `[data-builder-field][data-id='${window.GEAPFormBuilder.state.sel.id}']`;
            await h.scroll(cardSel);
            await h.click(`${cardSel} [data-gb-open]`);
            await h.find(part("cadastral"));
            await h.wait(250);
            if (run) await run(h);
          } });
          const hide = async (h) => { await h.click(`${part("cadastral")} [data-gb-act='delete']`); await h.wait(250); };
          /* a real HTML5 drag of a part card over the gap before another card (dragstart + dragover, no drop = frozen) */
          const dragPart = async (h, key, beforeKey) => {
            const source = await h.find(part(key));
            const target = await h.find(part(beforeKey));
            const dt = new DataTransfer();
            source.dispatchEvent(new DragEvent("dragstart", { bubbles: true, cancelable: true, dataTransfer: dt }));
            const r = target.getBoundingClientRect();
            const at = { clientX: r.left + 8, clientY: r.top + r.height / 2 };
            target.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: dt, ...at }));
            await h.wait(150);
            return { dt, at, target };
          };
          const dropPart = async (h, key, beforeKey) => {
            const { dt, at, target } = await dragPart(h, key, beforeKey);
            target.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: dt, ...at }));
            document.querySelector(part(key))?.dispatchEvent(new DragEvent("dragend", { bubbles: true, dataTransfer: dt }));
            await h.wait(300);
          };
          const preview = async (h) => { await h.click(`${W} [data-gb-mode='preview']`); await h.find(`${W} [data-gb-preview] [data-fo-cascade-address]`); await h.wait(300); };
          /* address-card-v1: the card on the form = the grid card's chip band of the visible parts + „Editează adresa” —
             w0 by default (Cod cadastral among the chips) · w0a Cod cadastral hidden (panel „Date” › Vizibil off) → no chip */
          const CARD = () => `[data-builder-field][data-id='${window.GEAPFormBuilder.state.sel.id}']`;
          return {
            "adr-w0": bld(async (h) => { await h.scroll(CARD()); }, { scroll: false }),
            "adr-w0a": bld(async (h) => { await h.click("[data-address-visible='cadastral']"); await h.scroll(CARD()); }, { scroll: false }),
            "adr-w1": win(async (h) => { await h.scroll(part("cadastral")); }),
            "adr-w2": win(async (h) => { await h.click(part("cadastral")); await h.wait(250); }),
            "adr-w3": win(async (h) => { await h.click(part("cadastral")); await h.click(`${W} [data-address-required='cadastral']`); await h.wait(250); }),
            "adr-w4": win(async (h) => { await hide(h); await h.scroll(`${W} [data-gb-library] [data-gb-addr='cadastral']`); }),
            "adr-w4a": win(async (h) => { await h.scroll(part("country")); await dragPart(h, "phone", "country"); }),
            "adr-w4b": win(async (h) => { await h.scroll(part("country")); await dropPart(h, "phone", "country"); await h.scroll(part("phone")); }),
            "adr-w4c": win(async (h) => { await h.click(`${part("street")} [data-gb-act='duplicate']`); await h.wait(250); await h.scroll(part("street-2")); }),
            "adr-w5": win(async (h) => { await hide(h); await preview(h); }),
            "adr-w5a": win(async (h) => { await h.scroll(part("country")); await dropPart(h, "phone", "country"); await preview(h); }),
            "adr-w6": win(preview),
          };
        })(),
        "adr-08": adr({}, code("0100999.777")),
        "adr-09": adr({ codcadastral: "ascuns" }),
        "adr-09a": adr({ codcadastral: "obligatoriu" }),
        /* „Configurare flux” › Adresă: field mode, SRRE answer, saved codes (capture with --hide .msup-bubble) */
        "adr-11": adr({}, async (h) => {
          await h.click("[data-fo-testcfg-toggle]");
          await h.click("[data-fo-testcfg-group='adrField'] [data-fo-testcfg-value='obligatoriu']");
          await h.scroll("[data-fo-testcfg-group='adrSaved']");
        }),
        /* Form Designer: the Preview follows the builder — Cod cadastral hidden → absent; required → star */
        "adr-12": bld(async (h) => {
          await h.click("[data-address-visible='cadastral']");
          await h.click("[data-builder-mode='preview']");
          await h.scroll("[data-builder-preview-grid] [data-fo-cascade-address]");
        }, { scroll: false }),
        "adr-12a": bld(async (h) => {
          /* the labelled checkbox sits in the closed row body since fb-v3 — the row's ✱ chip is the same toggle */
          await h.click("[data-address-required-chip='cadastral']");
          await h.click("[data-builder-mode='preview']");
          await h.scroll("[data-builder-preview-grid] [data-fo-cadastral-field]");
        }, { scroll: false }),
        /* „Cod cadastral” = search input + arrow submit: 13a typed, not sent (submit enabled) ·
           13 sent, pending (inline spinner, submit disabled, skeletons) · 14 filled · 14b code edited
           after a fill, not sent (values kept, hint back) · 14a changed code sent (skeleton over the
           fill) · 15 invalid · 15a not a code (letters, SRRE not asked) · 16 unavailable · 17 × (AC-16) */
        "adr-13a": adr({}, typeCod("0100510.123")),
        "adr-13": adr({ srre: "asteptare" }, cod("0100510.123", 1200)),
        "adr-14": adr({}, cod("0100510.123")),
        "adr-14b": adr({}, async (h) => { await cod("0100510.123")(h); await typeCod("1701102.330")(h); }),
        "adr-14a": adr({ srre: "lent" }, async (h) => { await cod("0100510.123", 3600)(h); await cod("1701102.330", 1300)(h); }),
        "adr-15": adr({}, cod("0100510.999")),
        "adr-15a": adr({}, cod("01005A")),
        "adr-16": adr({}, cod("0100999.777")),
        "adr-17": adr({}, async (h) => {
          await cod("0100510.123")(h);
          await h.click("[data-fo-step-panel='2'] [data-fo-cascade-address] [data-fo-cadastral-clear]");
          await h.wait(300);
        }),
        ...(() => {
          /* address-modes-v1 — one linear strip per configuration (Figma „Address” page, table in
             components.md › „Address — configurations”). A = Cod cadastral hidden · B = default (visible,
             optional, collapsed) · C = Cod cadastral required (first) · D = errors · E = foreign address */
          const A = { codcadastral: "ascuns" };
          const C = { codcadastral: "obligatoriu" };
          const IN = (sel) => `[data-fo-step-panel='2'] [data-fo-cascade-address] ${sel}`;
          const row = async (h, text) => {
            const option = await h.find(ACTION, text);
            option.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
            await h.wait(300);
          };
          const pick = async (h, which, value) => {
            await h.click(IN(`[data-fo-cascade-${which}] .e-permits-fo-select__button`));
            await h.click(IN(`[data-fo-cascade-${which}] .e-permits-fo-select__option[data-value="${value}"]`));
          };
          const country = async (h, name) => {
            await h.click(IN("[data-fo-country-select] .e-permits-fo-select__button"));
            await h.click(IN(`[data-fo-country-select] .e-permits-fo-select__option[data-value="${name}"]`));
          };
          const blur = async (h) => { document.activeElement?.blur?.(); await h.wait(150); };
          /* the cascade by hand: Chișinău → Sector appears, postcode from the locality, house typed */
          const manual = async (h) => {
            await pick(h, "raion", "Municipiul Chișinău");
            await pick(h, "localitate", "Chișinău");
            await pick(h, "sector", "Centru");
            await pick(h, "strada", "str. Armenească");
            await h.fill(IN("[data-fo-address-part='house']"), "25");
            await blur(h);
          };
          const next = async (h) => { await h.click("[data-fo-step-panel='2'] [data-fo-next]"); await h.wait(300); };
          /* Verificare straight after „Înainte” on step 2, through the stepper (step 3 asks for its documents
             first; the stepper is hidden on phones, so the click goes to the row directly) */
          const review = async (h) => {
            await next(h);
            document.querySelector(".e-permits-fo-request [data-fo-step='4'] .e-permits-fo-stepper__row, [data-fo-step='4'] .e-permits-fo-stepper__row")?.click();
            await h.wait(500);
            await h.scroll(".e-permits-fo-summary-row", "Adresa");
          };
          const raionOrhei = async (h) => { await pick(h, "raion", "Raionul Orhei"); await h.wait(900); };
          const italy = async (h) => {
            await country(h, "Italia");
            await h.fill(IN("[data-fo-address-free='district']"), "Lombardia");
            await h.fill(IN("[data-fo-address-free='locality']"), "Milano");
            await h.fill(IN("[data-fo-address-free='street']"), "Via Torino");
            await h.fill(IN("[data-fo-address-part='postalCode']"), "20123");
            await h.fill(IN("[data-fo-address-part='house']"), "12");
            await blur(h);
          };
          return {
            /* A · simple address: a1 empty (= adr-09) · a2 focus → saved addresses · a3 typed → matches ·
               a4 one picked → every part filled, editable · a5 no match → „Introdu manual” row · a6 after
               „Introdu manual”: the cascade by hand (Chișinău → Sector, postcode auto) · a7 Verificare */
            "adr-a1": adr(A),
            "adr-a2": adr(A, openList),
            "adr-a3": adr(A, typeCode("Dacia")),
            "adr-a4": adr(A, async (h) => { await typeCode("Dacia")(h); await row(h, "Bulevardul Dacia"); await blur(h); }),
            "adr-a5": adr(A, typeCode("Strada Florilor 5")),
            "adr-a6": adr(A, async (h) => { await typeCode("Strada Florilor 5")(h); await row(h, "Introdu manual"); await manual(h); }),
            "adr-a7": adr(A, async (h) => { await manual(h); await review(h); }),
            /* B · address + optional code: b1 collapsed („Adaugă codul cadastral”) · b2 opened (focus in
               the empty code) · b3 code typed (submit on) · b4 sent → filled read-only + „Completează
               manual” · b5 a code typed in „Caută adresa” (it takes codes in B / C) → the send row ·
               b6 sent from that row → the code field opens with the code */
            "adr-b1": adr(),
            "adr-b2": adr({}, openCode),
            "adr-b3": adr({}, typeCod("0100510.123")),
            "adr-b4": adr({}, async (h) => { await cod("0100510.123")(h); await blur(h); }),
            "adr-b5": adr({}, typeCode("0100510")),
            "adr-b6": adr({}, async (h) => { await code("0100510.123")(h); await blur(h); }),
            /* C · code first (required): c1 empty · c2 „Înainte” with nothing → code + Raion errors ·
               c3 sent, SRRE pending (skeletons) · c4 filled read-only + the way out · c5 „Completează
               manual” → values kept, editable · c6 SRRE has no address → AC-20, fields editable */
            "adr-c1": adr(C),
            "adr-c2": adr(C, next),
            "adr-c3": adr({ ...C, srre: "asteptare" }, cod("0100510.123", 1200)),
            "adr-c4": adr(C, async (h) => { await cod("0100510.123")(h); await blur(h); }),
            "adr-c5": adr(C, async (h) => { await cod("0100510.123")(h); await h.click(IN("[data-fo-srre-manual]")); await blur(h); }),
            "adr-c6": adr(C, cod("0100999.777")),
            /* D · errors: d1 localities empty (AC-20) · d2 localities not loaded (AC-22) — both with
               „Reîncearcă” + „Introdu manual” · d3 after „Introdu manual” (Oraș + Stradă free text) ·
               d4 SRRE / MConnect down → the registry-down alert · d5 required code left empty (C, address
               typed by hand) · d6 required parts empty (A: Raion, AC-04) */
            "adr-d1": adr({ ...A, cuatm: "gol" }, raionOrhei),
            "adr-d2": adr({ ...A, cuatm: "eroare" }, raionOrhei),
            "adr-d3": adr({ ...A, cuatm: "eroare" }, async (h) => {
              await raionOrhei(h);
              await h.click(IN("[data-fo-classifier-manual]"));
              await h.fill(IN("[data-fo-address-free='locality']"), "Peresecina");
              await h.fill(IN("[data-fo-address-free='street']"), "str. Mihai Viteazul");
              await h.fill(IN("[data-fo-address-part='house']"), "14");
              await blur(h);
            }),
            "adr-d4": adr({ srre: "indisponibil" }, async (h) => { await cod("0100510.123")(h); await blur(h); }),
            "adr-d5": adr(C, async (h) => { await manual(h); await next(h); }),
            "adr-d6": adr(A, next),
            /* E · foreign address (AC-17): e1 the Țara list · e2 another country → Raion / Oraș / Stradă
               free text, no sector, free postcode · e3 typed · e4 a change of country with data → the
               confirm (AC-14) · e5 Verificare */
            "adr-e1": adr(A, async (h) => { await h.click(IN("[data-fo-country-select] .e-permits-fo-select__button")); }),
            "adr-e2": adr(A, async (h) => { await country(h, "Italia"); await blur(h); }),
            "adr-e3": adr(A, italy),
            "adr-e4": adr(A, async (h) => {
              await typeCode("Dacia")(h);
              await row(h, "Bulevardul Dacia");
              await country(h, "România");
              await h.find("[data-fo-grid-confirm]:not([hidden])");
            }),
            "adr-e5": adr(A, async (h) => { await italy(h); await review(h); }),
          };
        })(),
        /* AC-18: Verificare și semnare shows the code with the address */
        "adr-10": adr({}, async (h) => {
          await code("0100510.123")(h);
          await h.click("[data-fo-step-panel='2'] [data-fo-next]");
          /* step 3 asks for its documents first: Verificare through the stepper row (hidden on phones) */
          document.querySelector("[data-fo-step='4'] .e-permits-fo-stepper__row")?.click();
          await h.wait(500);
          await h.scroll(".e-permits-fo-summary-row", "Cod cadastral");
        })
      };
    })(),

    /* ---- Process Designer (pd-, spec tools/persona-test/specs/svc/process-designer.md, batches 0–1):
       a full-bleed canvas under floating cards (palette, properties, zoom bar, minimap); one JSON
       definition (data/flows/*.json). Scope for QA: #process-designer-modal ---- */
    ...(() => {
      const PDX = () => window.GEAPProcessDesigner;
      const pd = (run, params) => ({ page: PP_FO, flow: "proces", ready: "[data-pd-ready='true']", ...(params ? { params } : {}), run: async (h) => { if (run) await run(h); } });
      const node = (id) => `[data-pd-node='${id}']`;
      /* the view a person reaches with zoom + pan, centred on one element */
      const at = (id, z = 1) => async (h) => { PDX().zoomToNode(id, z); await h.wait(500); };
      /* below 720 the list replaces the canvas (spec E.7): the same element is picked from the list */
      const listShown = () => Boolean(document.querySelector("[data-pd-list]:not([hidden])"));
      const pick = (id) => async (h) => { if (listShown()) { await h.click(`[data-pd-list-node='${id}']`); return; } await at(id)(h); await h.click(node(id)); };
      const listOn = async (h) => { if (!listShown()) await h.click("[data-pd-view='list']"); };
      const center = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
      /* a gesture as a mouse sends it (pointer events; the designer uses no HTML5 drag) */
      const pointer = (type, target, x, y, buttons = 1) => target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", isPrimary: true, button: type === "pointermove" ? -1 : 0, buttons, clientX: x, clientY: y }));
      const key = (target, k, opts = {}) => target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...opts }));
      /* press a port dot and move towards `to` (a node id or [x, y]); `release` ends it there */
      const connecting = (from, port, to, { toPort = "", release = false } = {}) => async (h) => {
        const p = await h.find(`${node(from)} [data-pd-port='${port}']`);
        const [x, y] = center(p);
        pointer("pointerdown", p, x, y);
        const t = Array.isArray(to) ? null : document.querySelector(node(to));
        const [tx, ty] = t ? center(toPort ? t.querySelector(`[data-pd-port='${toPort}']`) : t) : [x + to[0], y + to[1]];
        for (let i = 1; i <= 8; i += 1) { pointer("pointermove", window, x + (tx - x) * i / 8, y + (ty - y) * i / 8); await h.wait(40); }
        await h.wait(200);
        if (release) { pointer("pointerup", window, tx, ty, 0); await h.wait(300); }
      };
      /* errors to show: an unconnected Activitate + a Decizie after it with one exit */
      const brokenBits = async (h) => {
        await h.click("[data-pd-palette-item='activity']");
        await h.click("[data-pd-palette-item='decision']");
        await h.wait(300);
      };
      const nudge = async (h) => { await pick("node6")(h); key(document.querySelector(node("node6")), "ArrowRight"); await h.wait(300); };
      const tab = (name) => async (h) => { await h.click(`[data-pd-props] [data-pd-tab='${name}']`); };
      const closeToasts = () => document.querySelectorAll(".toast .toast__close").forEach((b) => b.click());
      /* a pointer gesture from one element to another (the palette, an endpoint handle); `release` drops it */
      const dragFrom = (fromSel, toSel, { release = false, dx = 0 } = {}) => async (h) => {
        const from = await h.find(fromSel);
        const [x, y] = center(from);
        pointer("pointerdown", from, x, y);
        const [tx0, ty] = center(await h.find(toSel));
        const tx = tx0 + dx;
        for (let i = 1; i <= 10; i += 1) { pointer("pointermove", window, x + (tx - x) * i / 10, y + (ty - y) * i / 10); await h.wait(40); }
        await h.wait(200);
        if (release) { pointer("pointerup", window, tx, ty, 0); await h.wait(400); }
      };
      const dragPalette = (type, toSel, o = {}) => dragFrom(`[data-pd-palette-item='${type}']`, toSel, { dx: -30, ...o });
      /* Administrator Central › Fluxuri de lucru */
      const reg = (run) => ({ flow: "back-office", as: ADMIN, hash: "#workflows", ready: "[data-registry-kind='flows'] tr[data-workplace-row]", run: async (h) => { if (run) await run(h); } });
      return {
        /* batch 0 — view */
        "pd-01": pd(),
        "pd-01a": { flow: "back-office", as: ADMIN, hash: "#flux/flux-simplificat-fara-supervizor", ready: "[data-pd-ready='true']" },
        "pd-01b": pd(null, { proces: "flux-standard-v3" }),
        "pd-02": pd(null, { nou: "1" }),
        "pd-03": pd(async (h) => { await at("node6")(h); document.querySelector(node("node6")).classList.add("is-hovered"); }),
        "pd-12": pd(async (h) => { key(document.querySelector("[data-pd-stage]"), "\\", { ctrlKey: true }); await h.wait(300); }),
        "pd-13": pd(async (h) => { await pick("node6")(h); }, { vizualizare: "1" }),
        "pd-13a": pd(null, { vizualizare: "1" }),
        /* toolbar view group (pd-props-compact-v1): „Doar vizualizare” pressed from the mini segmented control; panels collapsed to both rails by the toolbar toggle */
        "pd-13b": pd(async (h) => { await h.click("[data-pd-view='readonly']"); document.activeElement?.blur?.(); }),
        "pd-12a": pd(async (h) => { await h.click("[data-pd-panels-toggle]"); await h.wait(300); }),
        "pd-14": pd(async (h) => { await h.click("[data-pd-rail-toggle]"); }),
        /* pd-header-compact-v1: the properties collapse into the same 56 rail as the palette */
        "pd-14a": pd(async (h) => { await h.click("[data-pd-hide-props]"); document.activeElement?.blur?.(); }),
        "pd-14b": pd(async (h) => { if (!document.querySelector("#process-designer-modal [data-pd-palette].is-rail")) await h.click("[data-pd-rail-toggle]"); await h.click("[data-pd-hide-props]"); document.activeElement?.blur?.(); }),
        "pd-15": pd(async (h) => { await h.click("[data-pd-zoom-label]"); await h.click("[data-pd-zoom-to='0.5']"); }),
        "pd-15a": pd(async (h) => { await h.click("[data-pd-zoom-label]"); }),
        "pd-18": pd(async (h) => { await h.click("[data-pd-mode='json']"); }),
        "pd-19": pd(async (h) => { await h.click("[data-pd-mode='settings']"); }),
        "pd-25": pd(async (h) => { await pick("node12")(h); }, { vizualizare: "1" }),
        /* batch 1 — editing */
        "pd-04": pd(pick("node6")),
        /* the canvas ⋮ of a node open (pd-view-steady-v1): the panel's actions in the library dropdown under the ⋮ */
        "pd-04m": pd(async (h) => { await pick("node6")(h); await h.click("[data-pd-node='node6'] [data-pd-more]"); await h.wait(200); }),
        "pd-04a": pd(async (h) => { await at("node6", 0.75)(h); PDX().select(["node6", "node7", "node12", "node41"]); await h.wait(200); }),
        "pd-04b": pd(pick("node12")),
        "pd-04c": pd(pick("node41")),
        "pd-04d": pd(pick("node13")),
        "pd-04e": pd(async (h) => { await pick("start")(h); await h.click("[data-pd-props] [data-stack-menu-trigger]"); }),
        "pd-05": pd(async (h) => { await at("start")(h); const plus = document.querySelector(`${node("start")} [data-pd-plus]`); const [x, y] = center(plus); pointer("pointerdown", plus, x, y); await h.wait(400); }),
        "pd-05a": pd(async (h) => { await pick("node16")(h); key(document.querySelector(node("node16")), "Enter", { ctrlKey: true }); await h.wait(300); await h.click("[data-pd-add-type='activity']"); }),
        "pd-06": pd(async (h) => { await at("node6")(h); await connecting("node6", "bottom-right", "node14", { toPort: "top" })(h); }),
        "pd-06a": pd(async (h) => { PDX().zoomToNodes(["node9", "node15"], 1); await h.wait(500); await connecting("node9", "top", "node15")(h); }),
        "pd-06b": pd(async (h) => { await at("node6")(h); await connecting("node6", "top-right", [60, -90], { release: true })(h); }),
        "pd-07": pd(async (h) => { await at("node6")(h); await h.click("[data-pd-edge-label='node6:0']"); }),
        /* bend handles (pd-bend-v1): the selected connection shows a handle per segment; pd-07e = a hand-moved route
           (the straight connection's segment nudged 3 × 20 down with the arrow keys: it leaves the ports along their stubs, label kept on it) */
        "pd-07d": pd(async (h) => { await at("node6", 0.75)(h); await h.click("[data-pd-edge-label='node6:0']"); await h.wait(200); }),
        "pd-07e": pd(async (h) => { await at("node6", 0.75)(h); await h.click("[data-pd-edge-label='node6:0']"); const st = document.querySelector("[data-pd-stage]"); st.focus(); for (let i = 0; i < 3; i += 1) { key(st, "ArrowDown"); await h.wait(120); } await h.wait(200); }),
        "pd-07a": pd(async (h) => { await at("node6", 0.75)(h); await h.click("[data-pd-lane-select='lane5']"); }),
        "pd-16": pd(async (h) => { await brokenBits(h); PDX().fit(); await h.wait(400); await h.click("[data-pd-errors]"); }),
        /* the new Decizie's own problems as the compact issue cards on its Ieșiri tab (pd-props-compact-v1) */
        "pd-16a": pd(async (h) => { await brokenBits(h); PDX().fit(); await h.wait(400); await tab("exits")(h); }),
        "pd-17": pd(async (h) => { await pick("node9")(h); key(document.querySelector(node("node9")), "Delete"); await h.wait(300); }),
        "pd-27": pd(async (h) => { await nudge(h); await h.click("[data-pd-close]"); }),
        "pd-28": pd(async (h) => { await nudge(h); await h.click("[data-pd-save]"); }),
        "pd-28a": pd(async (h) => { await brokenBits(h); await h.click("[data-pd-save]"); await h.wait(300); }),
        "pd-21": pd(async (h) => { await nudge(h); await h.click("[data-pd-save]"); await h.click("[data-pd-version]"); }),

        /* batch 2 — configuration (tabs, decisions, processors, connections, sub-processes, lanes) */
        "pd-30": pd(async (h) => { await pick("node6")(h); await tab("actions")(h); }),
        "pd-31": pd(async (h) => { await pick("node6")(h); await tab("roles")(h); }),
        /* E5: the lane loses its role → the human steps in it have none (publish error on the tab) */
        "pd-31a": pd(async (h) => { await at("node6", 0.75)(h); await h.click("[data-pd-lane-select='lane5']"); await h.choose("[data-pd-prop='lane.role']", ""); await h.click(node("node6")); await tab("roles")(h); }),
        "pd-32": pd(async (h) => { await pick("node16")(h); await tab("terms")(h); }),
        "pd-33": pd(async (h) => { await pick("node6")(h); await tab("advanced")(h); await h.click("[data-pd-act='assign-add']"); }),
        "pd-08": pd(async (h) => { await pick("node3")(h); await tab("exits")(h); }),
        /* an OR group with an empty condition (E8 on the row) */
        "pd-08a": pd(async (h) => { await pick("node3")(h); await tab("exits")(h); await h.click("[data-pd-act='group-add'][data-i='0']"); await h.wait(300); await h.scroll("[data-pd-cond='exit.0.cond.1.0']"); }),
        /* N exits (TC 89977): Avizare / Aprobare / Respingere, no default → W1 */
        "pd-08b": pd(async (h) => { await pick("node12")(h); await tab("exits")(h); }),
        /* a new decision after Verifică date with the Da / Nu preset */
        "pd-08c": pd(async (h) => { await pick("node6")(h); await h.click("[data-pd-palette-item='decision']"); await tab("exits")(h); await h.click("[data-pd-act='exit-preset']"); }),
        "pd-09": pd(async (h) => { await pick("node41")(h); await tab("processor")(h); }),
        "pd-09b": pd(async (h) => { await pick("node41")(h); await tab("processor")(h); await h.click("[data-pd-tpl-open]"); await h.wait(300); }),
        "pd-09c": pd(async (h) => { await pick("node29")(h); await tab("processor")(h); }),
        "pd-09d": pd(async (h) => { await pick("RecordState2")(h); await tab("processor")(h); }),
        /* a notification step without templates: the save-blocking error on the field (US-188 AC-06) */
        "pd-09e": pd(async (h) => { await pick("node41")(h); await tab("processor")(h); await h.click("[data-pd-act='tpl-remove'][data-code='Case.Assigned']"); await h.click("[data-pd-act='tpl-remove'][data-code='Case.InProgress']"); await h.wait(300); }),
        /* drag Eveniment intermediar over a connection (the connection highlights), then drop = split */
        "pd-09a": pd(async (h) => { await at("node6")(h); await dragPalette("event", "[data-pd-edge-label='node6:0']", { release: false })(h); }),
        "pd-09f": pd(async (h) => { await at("node6")(h); await dragPalette("event", "[data-pd-edge-label='node6:0']", { release: true })(h); }),
        "pd-07b": pd(async (h) => { await at("node6")(h); await h.click("[data-pd-edge-label='node6:0']"); await h.choose("[data-pd-prop='edge.color']", "brand"); await h.click("[data-pd-seg='edge.width'][data-value='3']"); }),
        /* re-connect: the target handle dragged towards Creează proiectul deciziei de respingere */
        "pd-07c": pd(async (h) => { PDX().zoomToNodes(["node6", "node14"], 1); await h.wait(500); PDX().selectEdge("node6:0"); await h.wait(300); await dragFrom(".e-permits-pd__edge-end--target", node("node14"))(h); }),
        "pd-10": pd(async (h) => { await pick("node13")(h); }),
        "pd-10a": pd(async (h) => { await pick("node13")(h); await h.click("[data-pd-act='new-sub']"); }),
        /* drill-in: the card's „Deschide sub-procesul” → the called process, breadcrumb back */
        "pd-22": pd(async (h) => { await at("node13")(h); const ic = await h.find(`${node("node13")} [data-pd-open-sub]`); const [x, y] = center(ic); pointer("pointerdown", ic, x, y); await h.wait(900); await h.find("[data-pd-crumbs]:not([hidden])"); }),
        "pd-11": pd(async (h) => { await at("node6", 0.75)(h); await h.click("[data-pd-lane-select='lane5']"); }),
        "pd-11a": pd(async (h) => { await at("node6", 0.75)(h); await h.click("[data-pd-lane-select='lane3']"); await h.click("[data-pd-props] [data-stack-menu-trigger]"); await h.click("[data-pd-props] [data-pd-act='lane-delete']"); await h.wait(300); }),
        "pd-11b": pd(async (h) => { PDX().fit(); await h.wait(400); await h.click("[data-pd-pool-select]"); }),
        /* the lane-height handle under the pointer (Specialist Ghișeu) */
        "pd-11c": pd(async (h) => { await at("node5", 0.75)(h); await h.click("[data-pd-lane-select='lane2']"); }),
        "pd-26": pd(async (h) => { for (let i = 0; i < 8; i += 1) { PDX().selectPool(); await h.wait(60); await h.click("[data-pd-props] [data-pd-act='lane-add']"); } PDX().fit(); await h.wait(500); await h.click("[data-pd-pool-select]"); }),
        "pd-34": pd(async (h) => { await pick("node41")(h); await h.fill("[data-pd-prop='id']", "node6"); }),

        /* batch 3 — lifecycle (settings, JSON, versions, publish, registry, passport refresh) */
        "pd-19a": pd(async (h) => { await h.click("[data-pd-mode='settings']"); await h.click("[data-pd-settings-nav='usage']"); await h.wait(1000); }),
        "pd-19b": pd(async (h) => { await h.click("[data-pd-mode='settings']"); await h.fill("[data-pd-settings-page] [data-pd-prop='process.title']", ""); await h.wait(300); }),
        "pd-18a": pd(async (h) => { await h.click("[data-pd-mode='json']"); const text = PDX().serialize().replace('"title": "Flux Simplificat Fara Supervizor"', '"title": "Flux Simplificat (importat)"'); PDX().importText(text, "ProcesFluxSimplificatFaraSupervizor_v1.0.1.json"); await h.wait(500); }),
        /* publish blocked: E5 errors (lane without role) — the modal lists them, Publică disabled */
        "pd-20": pd(async (h) => { await at("node6", 0.75)(h); await h.click("[data-pd-lane-select='lane5']"); await h.choose("[data-pd-prop='lane.role']", ""); await h.click("[data-pd-publish]"); await h.wait(400); }),
        /* publish ready: saved draft, effect on request types, change note */
        "pd-20a": pd(async (h) => { await nudge(h); await h.click("[data-pd-publish]"); await h.wait(400); await h.fill("[data-pd-publish-note]", "Verifică date mutat lângă Distribuire.", { leave: false }); }),
        "pd-20b": pd(async (h) => { await nudge(h); await h.click("[data-pd-publish]"); await h.wait(400); await h.click("[data-pd-publish-confirm]"); await h.wait(300); await h.click("[data-pd-version]"); }),
        /* a past version opened view-only → „Restaurează ca schiță”; then restored */
        "pd-21a": pd(async (h) => { await nudge(h); await h.click("[data-pd-save]"); closeToasts(); await h.click("[data-pd-version]"); await h.click("[data-pd-open-version='1.0.0']"); await h.wait(600); }),
        "pd-21b": pd(async (h) => { await nudge(h); await h.click("[data-pd-save]"); closeToasts(); await h.click("[data-pd-version]"); await h.click("[data-pd-open-version='1.0.0']"); await h.wait(600); await h.click("[data-pd-restore]"); }),
        /* registry „Fluxuri de lucru” (US-50): Administrator Central › Fluxuri de lucru */
        "pd-35": reg(),
        "pd-35a": reg(async (h) => { await h.click("[data-workplace-add-product='pd-new']"); }),
        "pd-35b": reg(async (h) => { await h.click("[data-workplace-add-product='pd-new']"); await h.fill("[data-pd-df='name']", "Proces nou 2"); await h.click("[data-pd-drawer-submit]"); }),
        "pd-35c": reg(async (h) => { const row = await h.find("tr[data-workplace-row='flux-simplificat-fara-supervizor']"); row.querySelector("[data-stack-menu-trigger]").click(); await h.wait(300); }),
        "pd-35d": reg(async (h) => { const row = await h.find("tr[data-workplace-row='flux-simplificat-fara-supervizor']"); row.querySelector("[data-stack-menu-trigger]").click(); await h.wait(300); await h.click("[data-pd-reg-dup='flux-simplificat-fara-supervizor']"); }),
        /* published without the avizare branch → the request type's Avizare tab locks (US-222 AC-46) live */
        "pd-36": svc("request-types", async (h) => {
          await h.find('[data-passport-configure-rt="rt-1"]');
          await PDX().open("flux-simplificat-fara-supervizor");
          await h.find("[data-pd-ready='true']");
          PDX().deleteNodes(["node31", "node13"]);
          PDX().select("node12");
          await h.fill("[data-pd-props] [data-pd-prop='title']", "Decizie examinare");
          await h.click("[data-pd-publish]"); await h.wait(400);
          await h.click("[data-pd-publish-confirm]"); await h.wait(300);
          PDX().close({ force: true }); await h.wait(400);
          await h.click('[data-passport-configure-rt="rt-1"]'); await h.click('[data-rt-tab="avizare"]');
        }),
        /* the same publish, the modal before confirming: W3 (avizare lost) + the request types it reaches */
        "pd-36a": svc("request-types", async (h) => {
          await h.find('[data-passport-configure-rt="rt-1"]');
          await PDX().open("flux-simplificat-fara-supervizor");
          await h.find("[data-pd-ready='true']");
          PDX().deleteNodes(["node31", "node13"]);
          PDX().select("node12");
          await h.fill("[data-pd-props] [data-pd-prop='title']", "Decizie examinare");
          await h.click("[data-pd-publish]"); await h.wait(400);
        }),

        /* batch 4 — list view, auto-layout, arrange / copy, case trace */
        "pd-23": pd(async (h) => { await listOn(h); }),
        "pd-23a": pd(async (h) => { await listOn(h); await h.click("[data-pd-list-edge='node6:1']"); }, { vizualizare: "1" }),
        /* auto-layout: the confirm (the seed has manual routes), then the tidy result with its undo toast */
        "pd-29a": pd(async (h) => { await h.click("[data-pd-autolayout]"); await h.wait(300); }),
        "pd-29": pd(async (h) => { await h.click("[data-pd-autolayout]"); await h.wait(300); await h.click("[data-service-confirm-ok]"); await h.wait(600); }),
        "pd-37": pd(async (h) => { await at("node6", 0.75)(h); PDX().select(["node5", "node6", "node41"]); await h.wait(200); }),
        "pd-37a": pd(async (h) => { await at("node6", 0.75)(h); PDX().select(["node5", "node6", "node41"]); await h.wait(200); await h.click("[data-pd-act='align-top']"); }),
        "pd-38": pd(async (h) => { await pick("node6")(h); PDX().select(["node6", "node41"]); await h.wait(150); key(document.querySelector("[data-pd-stage]"), "d", { metaKey: true }); await h.wait(300); }),
        /* a case's path (Dosar › Vezi fluxul › Vezi schema fluxului): visited green, current step brand */
        "pd-24": { flow: "back-office", as: "ansp-specialist-chisinau", params: { stare: "spreSemnare" }, hash: "#dosar/D-2026-004575/general", ready: ".e-permits-trajectory, .e-permits-dosar-profil__section", run: async (h) => {
          await h.click(".e-permits-case-actions__trigger"); await h.click("[data-case-flow-view]"); await h.click("[data-case-flow-schema]");
          await h.find("[data-pd-ready='true']"); await h.wait(600);
        } },
      };
    })(),

    /* ---- Form Builder (fb-, spec tools/persona-test/specs/svc/form-builder.md, batches 0–1):
       palette · canvas · properties by selection; canvas cards and Preview = the FO renderer.
       Scope for QA: #form-builder-modal ---- */
    ...(() => {
      const fb = (run, params) => ({ page: PP_FO, flow: "builder", ready: "[data-fb-ready]", ...(params ? { params } : {}), run: async (h) => { if (run) await run(h); } });
      const card = (id) => `[data-builder-field][data-id='${id}']`;
      const pick = (id) => async (h) => { await h.click(card(id)); };
      const tab = (name) => async (h) => { await h.click(`[data-builder-prop-tab='${name}']`); };
      const lib = (type) => async (h) => { await h.click(`[data-builder-component='${type}']`); };
      const key = (el, k, opts = {}) => el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...opts }));
      /* a drag in progress: the palette item's dragstart + a dragover on the target card (left half) */
      const dragOver = (type, targetId) => async (h) => {
        const item = await h.find(`[data-builder-component='${type}']`);
        const dt = new DataTransfer();
        item.dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer: dt }));
        const target = await h.scroll(card(targetId));
        const r = target.getBoundingClientRect();
        target.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: dt, clientX: r.left + 20, clientY: r.top + r.height / 2 }));
        await h.wait(200);
      };
      /* fb-v3: the card shows ⧉ / 🗑 only; the other field actions live in the panel ⋮ (select the card first) */
      const menu = (id) => async (h) => { await h.click(card(id)); await h.click(".e-permits-builder__panel-title-row [data-stack-menu-trigger]"); };
      /* a hidden native select behind a fo-select: pick the option whose text contains `text` */
      const chooseText = async (h, selector, text) => {
        for (let i = 0; i < 100 && !document.querySelector(selector); i += 1) await h.wait(100);
        const select = document.querySelector(selector);
        select.value = [...select.options].find((o) => o.textContent.includes(text))?.value || "";
        select.dispatchEvent(new Event("change", { bubbles: true }));
        await h.wait(450);
      };
      /* Logică: a new „Numărul licenței pentru alcool” shown only when „Comercializați băuturi alcoolice?” = Da */
      const licenceRule = async (h) => {
        await lib("text")(h);
        await h.fill("[data-fb-prop='label']", "Numărul licenței pentru alcool", { leave: false });
        await tab("logic")(h);
        await h.click("[data-fb-rule-add]");
        await h.choose("[data-fb-cond-field='0.0']", "fld-alcohol");
        await h.choose("[data-fb-cond-op='0.0']", "eq");
        await h.choose("[data-fb-cond-value='0.0']", "da");
      };
      return {
        /* 01 empty service step (new step, one empty section), nothing selected → Date generale */
        "fb-01": fb(async (h) => { await h.click("[data-fb-add-step]"); await h.click("[data-fb-select-form]"); }),
        "fb-01a": fb(async (h) => { await h.fill("[data-builder-library-search]", "dat", { leave: false }); }),
        /* fb-v3 (October look, 2026-11-23): canvas cards + library tabs; selected field › Lățime; resize frozen mid-drag
           with the 12-column guides; address parts (✱ · ✓ · ⌄) */
        "fb-v3-01": fb(async (h) => { await h.scroll(card("fld-raion")); }),
        "fb-v3-01a": fb(async (h) => { await h.click("[data-fb-lib-tab='variants']"); }),
        "fb-v3-01c": fb(async (h) => { await h.click("[data-fb-lib-tab='labels']"); }),
        "fb-v3-02": fb(async (h) => { await pick("fld-raion")(h); await h.scroll(".e-permits-builder__panel [data-fb-group='width']"); }),
        "fb-v3-03": fb(async (h) => {
          const target = await h.scroll(card("fld-raion"));
          target.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
          const handle = target.querySelector("[data-fb-resize]");
          const r = handle.getBoundingClientRect();
          const x = r.left + r.width / 2, y = r.top + r.height / 2;
          handle.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, button: 0, buttons: 1, pointerId: 7, clientX: x, clientY: y }));
          const grid = target.closest("[data-builder-grid]");
          const step = (grid.clientWidth + 10) / 12;
          window.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, buttons: 1, pointerId: 7, clientX: x + step * 2.2, clientY: y }));
          await h.wait(300);
        }),
        /* resize self-check: Esc mid-drag restores 4/12 and removes the guides; then Alt + → on the card = 6/12 */
        "fb-v3-03e": fb(async (h) => {
          const target = await h.scroll(card("fld-raion"));
          const handle = target.querySelector("[data-fb-resize]");
          const r = handle.getBoundingClientRect();
          handle.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, button: 0, buttons: 1, pointerId: 7, clientX: r.left, clientY: r.top }));
          window.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, buttons: 1, pointerId: 7, clientX: r.left + 200, clientY: r.top }));
          await h.wait(100);
          const mid = document.querySelector(card("fld-raion")).dataset.span;
          window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
          await h.wait(200);
          const after = document.querySelector(card("fld-raion")).dataset.span;
          const guides = document.querySelectorAll(".e-permits-builder__resize-guides").length;
          if (mid === "4" || after !== "4" || guides) throw new Error(`esc test mid=${mid} after=${after} guides=${guides}`);
          const c = document.querySelector(card("fld-raion")); c.focus();
          c.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", altKey: true, bubbles: true, cancelable: true }));
          await h.wait(300);
          const k = document.querySelector(card("fld-raion")).dataset.span;
          if (k !== "6") throw new Error(`alt test span=${k}`);
        }),
        /* side panel resized by its edge, frozen mid-drag: the split handle widened with its 3-dot grip */
        "fb-v3-05": fb(async (h) => {
          if (window.innerWidth < 961) return; /* the panels stack on phones: no edge handle */
          const handle = await h.find("[data-builder-resize-panel='left']");
          const r = handle.getBoundingClientRect();
          handle.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, button: 0, buttons: 1, pointerId: 9, clientX: r.left, clientY: r.top }));
          window.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, buttons: 1, pointerId: 9, clientX: r.left + 60, clientY: r.top }));
          await h.wait(300);
          if (!(parseFloat(document.querySelector("[data-builder-workspace]").style.getPropertyValue("--builder-left-width")) > 340)) throw new Error("panel did not resize");
        }),
        "fb-v3-04": fb(async (h) => {
          await h.click("[data-builder-component='address']");
          await h.click("[data-builder-prop-tab='data']");
          await h.click("[data-address-toggle-section='cadastral']");
          await h.scroll("[data-address-item='street']");
        }),
        "fb-01b": fb(async (h) => { await h.click("[data-fb-add-trigger='sec-object']"); }),
        "fb-02": fb(async (h) => { await h.click("[data-fb-select-form]"); await h.scroll("[data-fb-group-languages]"); }),
        "fb-03": fb(async (h) => { await h.click("[data-fb-step='st-details']"); }),
        "fb-03a": fb(async (h) => { await h.click("[data-fb-step='st-payment']"); }),
        "fb-04": fb(async (h) => { await h.click("[data-fb-select-section='sec-activity']"); }),
        "fb-05": fb(async (h) => { await pick("fld-name")(h); await h.scroll("[data-fb-prop='required']"); }),
        "fb-05a": fb(async (h) => {
          await pick("fld-name")(h); await tab("validation")(h);
          await h.choose("[data-fb-prop='validation.preset']", "phone");
          await h.fill("[data-fb-test-input]", "069123456", { leave: false });
          await h.click("[data-fb-test]");
        }),
        "fb-05b": fb(async (h) => {
          await pick("fld-name")(h); await tab("validation")(h);
          await h.choose("[data-fb-prop='validation.preset']", "regex");
          await h.fill("[data-fb-prop='validation.pattern']", "[A-Z{2", { leave: false });
        }),
        "fb-05c": fb(async (h) => { await pick("fld-name")(h); await h.click("[data-fb-lang='ru']"); }),
        /* 05w „Lățime” = a row of 12 real columns (fld-name 8/12) · 05x set to 6/12 (card tag follows)
           · 05y locked width (Persoana de contact: tot rândul, disabled + reason) */
        "fb-05w": fb(async (h) => { await pick("fld-name")(h); await h.scroll(".e-permits-builder__panel .e-permits-builder__width-picker"); }),
        "fb-05x": fb(async (h) => { await pick("fld-name")(h); await h.click("[data-fb-seg='span'][data-value='6']"); await h.scroll(".e-permits-builder__panel .e-permits-builder__width-picker"); }),
        "fb-05y": fb(async (h) => { await lib("contact")(h); await h.scroll(".e-permits-builder__panel .e-permits-builder__width-picker"); }),
        "fb-06": fb(async (h) => { await lib("select")(h); await tab("data")(h); }),
        "fb-06a": fb(async (h) => {
          await lib("select")(h); await tab("data")(h);
          await h.choose("[data-fb-prop='dataSource.mode']", "existing");
          await h.click("[data-fb-browse]");
          await h.click("[data-fb-pick-classifier='reg_localitati']");
          await h.click("[data-fb-prop='dataSource.cascade']");
          await h.choose("[data-fb-prop='dataSource.parentFieldId']", "fld-raion");
        }),
        "fb-06b": fb(async (h) => { await pick("fld-unit")(h); await tab("data")(h); }),
        "fb-07": fb(async (h) => { await lib("radio")(h); await tab("data")(h); await h.click("[data-fb-option-yesno]"); }),
        "fb-08": fb(async (h) => { await pick("fld-start")(h); await tab("validation")(h); }),
        "fb-09": fb(async (h) => { await lib("money")(h); await tab("validation")(h); }),
        "fb-09a": fb(async (h) => { await pick("fld-area")(h); await h.scroll("[data-fb-prop='unit']"); }),
        /* drag in progress: the 4px insertion line before „Email-ul obiectului” */
        "fb-11": fb(dragOver("date", "fld-email")),
        /* the drag alternatives: ⋮ (Mută mai sus / mai jos / în altă secțiune) and Alt + ↑ */
        "fb-11a": fb(async (h) => { await pick("fld-phone")(h); await menu("fld-phone")(h); }),
        "fb-11b": fb(async (h) => { await pick("fld-email")(h); const el = await h.find(card("fld-email")); el.focus(); key(el, "ArrowUp", { altKey: true }); await h.wait(400); }),
        /* delete without a modal → toast with „Anulează”; 12a = undone */
        "fb-12": fb(async (h) => { await h.click(`${card("fld-phone")} [data-fb-act='delete']`); }),
        "fb-12a": fb(async (h) => { await h.click(`${card("fld-phone")} [data-fb-act='delete']`); await h.click(".toast [data-toast-action]"); }),
        /* validation summary: 3 errors + translation warnings; 13a = a row jumps to the field's tab */
        "fb-13": fb(async (h) => {
          await lib("select")(h);
          await pick("fld-name")(h);
          await h.fill("[data-fb-prop='label']", "", { leave: false });
          await h.click("[data-fb-errors]");
        }),
        "fb-13a": fb(async (h) => {
          await lib("select")(h);
          await h.click("[data-fb-errors]");
          await h.click("[data-fb-issue='field'][data-id='fld-authority']");
        }),
        /* Logică (batch 2): 10 rule „Afișează … Când Comercializați = Da” · 10a the reverse rule
           on the radio → circular dependency, refused · 14 Preview: Da → the field appears */
        "fb-10": fb(licenceRule),
        "fb-10a": fb(async (h) => {
          await licenceRule(h);
          await pick("fld-alcohol")(h); await tab("logic")(h);
          await h.click("[data-fb-rule-add]");
          await chooseText(h, "[data-fb-cond-field='0.0']", "Numărul licenței");
          await h.choose("[data-fb-cond-op='0.0']", "filled");
        }),
        "fb-14": fb(async (h) => {
          await licenceRule(h);
          await h.click("[data-builder-mode='preview']");
          await h.click("[data-builder-preview-grid] input[type='radio'][value='da']");
          await h.wait(200);
          await h.scroll("[data-builder-preview-grid] [data-fb-field]", "Numărul licenței");
        }),
        /* live: an edit in the panel shows in Preview (label + Obligatoriu) */
        "fb-14a": fb(async (h) => {
          await pick("fld-email")(h);
          await h.fill("[data-fb-prop='label']", "Email de contact", { leave: false });
          await h.click("[data-fb-prop='required']");
          await h.click("[data-builder-mode='preview']");
          await h.scroll("[data-builder-preview-grid] input[type='email']");
        }),
        "fb-17": fb(async (h) => {
          await lib("address")(h); await h.click("[data-type='address']"); await tab("data")(h);
          await h.click("[data-address-toggle-section='cadastral']");
          await h.scroll("[data-address-item='cadastral']");
        }),
        "fb-18": fb(async (h) => { await h.click("[data-builder-mode='schema']"); }),
        /* Preview in Russian: untranslated texts fall back to Romanian */
        "fb-20": fb(async (h) => { await h.click("[data-builder-mode='preview']"); await h.click("[data-fb-preview-lang='ru']"); }),
        /* a new service step, its ⋮ (Mută la stânga / dreapta among service steps, Șterge) */
        "fb-03b": fb(async (h) => { await h.click("[data-fb-add-step]"); await h.click(".e-permits-builder__panel-title-row [data-stack-menu-trigger]"); }),
        /* batch-2 components: segmented control · multi-select · period · callout + separator */
        "fb-23": fb(async (h) => { await lib("segment")(h); await tab("data")(h); await h.click("[data-fb-option-yesno]"); }),
        "fb-24": fb(async (h) => {
          await lib("multiselect")(h); await tab("data")(h);
          await h.choose("[data-fb-prop='dataSource.mode']", "static");
          await h.fill("[data-fb-option='0']", "Produse alimentare", { leave: false });
          await h.click("[data-fb-option-add]");
          await h.fill("[data-fb-option='1']", "Produse nealimentare", { leave: false });
        }),
        "fb-25": fb(async (h) => { await lib("period")(h); await tab("validation")(h); }),
        "fb-26": fb(async (h) => { await lib("separator")(h); await lib("callout")(h); await h.scroll("[data-builder-field][data-type='callout']"); }),
        /* Preview › Mobil: the page at 375 px in a frame, live (the licence rule + Da) */
        "fb-14b": fb(async (h) => {
          await licenceRule(h);
          await h.click("[data-builder-mode='preview']");
          await h.click("[data-fb-preview-device='mobile']");
          await h.wait(2500);
        }),
        /* Preview: „Completează cu date de test” */
        "fb-27": fb(async (h) => { await h.click("[data-builder-mode='preview']"); await h.click("[data-fb-preview-fill]"); }),

        /* ---- batch 3 (registre și context): one component per group of states — palette ·
           configured panel · Preview / FO render · error. PV = the Preview grid. */
        ...(() => {
          const PV = "[data-builder-preview-grid]";
          const preview = async (h) => { await h.click("[data-builder-mode='preview']"); await h.wait(300); };
          const last = (type) => `[data-builder-field][data-type='${type}']`;
          const validate = async (h) => { await h.click("[data-fb-preview-validate]"); await h.wait(300); };
          const idnp = (source) => async (h) => { await lib("idnp")(h); await tab("data")(h); if (source) await h.choose("[data-fb-prop='idnpSource']", source); };
          const idno = async (h) => { await lib("idno")(h); };
          const attachTo = (selector, name) => async (h) => {
            await h.click(`${selector} [data-fo-open-doc-modal]`);
            const input = document.querySelector("[data-fo-doc-file-input]");
            const files = new DataTransfer();
            files.items.add(new File(["%PDF-1.4"], name, { type: "application/pdf" }));
            input.files = files.files;
            input.dispatchEvent(new Event("change", { bubbles: true }));
            await h.wait(200);
            await h.click("[data-fo-doc-modal-submit]:not(:disabled)");
          };
          /* two dates: „Data contractului” (≤ azi) and „Data specificației” (≥ the contract) — US-49 / US-41 */
          const twoDates = async (h) => {
            await lib("date")(h);
            await h.fill("[data-fb-prop='label']", "Data contractului", { leave: false });
            await lib("date")(h);
            await h.fill("[data-fb-prop='label']", "Data specificației", { leave: false });
            await tab("validation")(h);
            await h.click("[data-fb-date-rule-add]");
            await h.choose("[data-fb-date-rule-op='0']", "ge");
            await chooseText(h, "[data-fb-date-rule-target='0']", "Data contractului");
          };
          return {
            /* 30 palette: the registry group is usable (no „În curând”) */
            "fb-30": fb(async (h) => { await h.scroll("#fb-lib-registry"); }),
            "fb-30a": fb(async (h) => { await h.fill("[data-builder-library-search]", "fișier", { leave: false }); }),
            /* 31 IDNP — Date: typed (privacy note) · 31a RSP (declaration first) · 31b applicant (MPass) */
            "fb-31": fb(idnp("")),
            "fb-31a": fb(idnp("rsp")),
            "fb-31b": fb(async (h) => { await idnp("applicant")(h); await preview(h); await h.scroll(`${PV} [data-fb-field]`, "Preluat din MPass"); }),
            /* 31c Preview RSP: declaration ticked, IDNP typed → Nume + Prenume read-only from RSP */
            "fb-31c": fb(async (h) => {
              await idnp("rsp")(h); await preview(h);
              await h.click(`${PV} .e-permits-fo-pp-consent`);
              await h.fill(`${PV} [data-fo-registry-code]`, "2990000000002");
              await h.wait(1300);
              await h.scroll(`${PV} [data-fo-registry='rsp']`);
            }),
            /* 31d error: a typed IDNP of 9 digits → „Validează” */
            "fb-31d": fb(async (h) => {
              await idnp("")(h); await h.click("[data-builder-prop-tab='general']"); await h.click("[data-fb-prop='required']");
              await preview(h);
              await h.fill(`${PV} [data-fo-digits]`, "200200123");
              await validate(h);
              await h.scroll(`${PV} [data-fo-digits]`);
            }),
            /* 32 IDNO — Date (RSUD) · 32a Preview pending · 32b found · 32c not found */
            "fb-32": fb(async (h) => { await idno(h); await tab("data")(h); }),
            "fb-32a": fb(async (h) => { await idno(h); await preview(h); await h.fill(`${PV} [data-fo-registry-code]`, "1012600000001"); await h.wait(400); await h.scroll(`${PV} [data-fo-registry='rsud']`); }, { registru: "asteptare" }),
            "fb-32b": fb(async (h) => { await idno(h); await preview(h); await h.fill(`${PV} [data-fo-registry-code]`, "1012600000001"); await h.wait(1400); await h.scroll(`${PV} [data-fo-registry='rsud']`); }),
            "fb-32c": fb(async (h) => { await idno(h); await preview(h); await h.fill(`${PV} [data-fo-registry-code]`, "1012600009999"); await h.wait(1400); await h.scroll(`${PV} [data-fo-registry='rsud']`); }),
            /* 33 Persoana de contact — Date: parts (Email shown, optional) · 33a Preview „Altă persoană” */
            "fb-33": fb(async (h) => { await lib("contact")(h); await tab("data")(h); await h.click("[data-contact-visible='email']"); }),
            "fb-33a": fb(async (h) => {
              await lib("contact")(h); await tab("data")(h); await h.click("[data-contact-visible='email']");
              await preview(h);
              await h.click(`${PV} [data-fo-contact-person] .e-permits-fo-radio:has(input[value='other'])`);
              await h.scroll(`${PV} [data-fo-contact-other]`);
            }),
            /* 34 Subdiviziune — Date: derived from an address (no address yet → error) · 34a derived
               from „Adresa obiectului” · 34b automat (one subdivision) in Preview */
            "fb-34": fb(async (h) => { await lib("subdivision")(h); await tab("data")(h); }),
            "fb-34a": fb(async (h) => {
              await h.click("[data-fb-preset='preset-object-address']");
              await lib("subdivision")(h); await tab("data")(h);
              await chooseText(h, "[data-fb-prop='addressFieldId']", "Adresa obiectului");
            }),
            "fb-34b": fb(async (h) => {
              await lib("subdivision")(h); await tab("data")(h);
              await h.choose("[data-fb-prop='subdivisionMode']", "auto");
              await chooseText(h, "[data-fb-prop='subdivisionAuto']", "Orhei");
              await preview(h); await h.scroll(`${PV} [data-fb-field]`, "Subdiviziunea");
            }),
            /* 35 Fișier — Validare (types, size, count) · 35a Preview · 35b „Validează” without a file ·
               35c upload modal (device only) · 35d two files of three */
            "fb-35": fb(async (h) => { await lib("file")(h); await tab("validation")(h); }),
            "fb-35a": fb(async (h) => { await lib("file")(h); await preview(h); await h.scroll(`${PV} .e-permits-fo-doc-field--boxed`); }),
            "fb-35b": fb(async (h) => { await lib("file")(h); await h.click("[data-fb-prop='required']"); await preview(h); await validate(h); await h.scroll(`${PV} .e-permits-fo-doc-field--boxed`); }),
            "fb-35c": fb(async (h) => { await lib("file")(h); await preview(h); await h.click(`${PV} .e-permits-fo-doc-field--boxed [data-fo-open-doc-modal]`); }),
            "fb-35d": fb(async (h) => {
              await lib("file")(h); await tab("validation")(h); await h.choose("[data-fb-prop='maxFiles']", "3");
              await preview(h);
              await attachTo(`${PV} .e-permits-fo-doc-field--boxed`, "planul-incaperilor.pdf")(h);
              await attachTo(`${PV} .e-permits-fo-doc-field--boxed`, "fotografie-fatada.pdf")(h);
              await h.scroll(`${PV} .e-permits-fo-doc-field--boxed`);
            }),
            /* 36 Document din MDocs — Date · 36a Preview: the picker with the MDocs library */
            "fb-36": fb(async (h) => { await lib("mdocs")(h); await tab("data")(h); await h.choose("[data-fb-prop='docType']", "extras-rsud"); }),
            "fb-36a": fb(async (h) => { await lib("mdocs")(h); await tab("data")(h); await h.choose("[data-fb-prop='docType']", "extras-rsud"); await preview(h); await h.click(`${PV} [data-fo-open-doc-modal]`); }),
            /* 37 Câmp ascuns — canvas marker + Date (from the context) · 37a static value missing
               (error) · 37b „Din regulă”: Logică › Setează valoarea */
            "fb-37": fb(async (h) => { await lib("hidden")(h); await tab("data")(h); await h.choose("[data-fb-prop='hiddenSource']", "prefill"); await h.scroll(last("hidden")); }),
            "fb-37a": fb(async (h) => { await lib("hidden")(h); await tab("data")(h); await h.scroll(last("hidden")); }),
            "fb-37b": fb(async (h) => {
              await lib("hidden")(h); await h.fill("[data-fb-prop='label']", "Categoria de risc", { leave: false });
              await tab("data")(h); await h.choose("[data-fb-prop='hiddenSource']", "rule");
              await tab("logic")(h); await h.click("[data-fb-rule-add]");
              await h.choose("[data-fb-cond-field='0.0']", "fld-alcohol");
              await h.choose("[data-fb-cond-op='0.0']", "eq");
              await h.choose("[data-fb-cond-value='0.0']", "da");
              await h.fill("[data-fb-rule-setvalue='0']", "risc-sporit", { leave: false });
            }),
            /* 38 Consimțământ — General (Obligatoriu locked) · 38a link text not in the text (error) ·
               38b Preview „Validează” unticked */
            "fb-38": fb(async (h) => { await lib("consent")(h); }),
            "fb-38a": fb(async (h) => { await lib("consent")(h); await h.fill("[data-fb-prop='linkText']", "Legea nr. 133", { leave: false }); }),
            "fb-38b": fb(async (h) => { await lib("consent")(h); await preview(h); await validate(h); await h.scroll(`${PV} [data-fb-field]`, "Legii nr. 133"); }),
            /* 39 Componente salvate — „Salvează ca componentă” modal · 39a saved: palette group +
               the linked copy · 39b the source moved on (v2) → „Actualizează din sursă” */
            "fb-39": fb(async (h) => { await pick("fld-area")(h); await menu("fld-area")(h); await h.click("[data-fb-act='save-preset'][data-id='fld-area']"); }),
            "fb-39a": fb(async (h) => {
              await pick("fld-area")(h); await menu("fld-area")(h); await h.click("[data-fb-act='save-preset'][data-id='fld-area']");
              await h.fill("[data-fb-prop='preset.name']", "Suprafață (m²)", { leave: false });
              await h.click("[data-fb-preset-save]");
              await h.click("[data-fb-preset]", "Suprafață (m²)");
              await h.scroll("[data-fb-library-saved]");
            }),
            "fb-39b": fb(async (h) => {
              await pick("fld-area")(h); await menu("fld-area")(h); await h.click("[data-fb-act='save-preset'][data-id='fld-area']");
              await h.fill("[data-fb-prop='preset.name']", "Suprafață (m²)", { leave: false });
              await h.click("[data-fb-preset-save]");
              await h.click("[data-fb-preset]", "Suprafață (m²)");
              const copy = window.GEAPFormBuilder.state.sel.id;
              await pick("fld-area")(h);
              await h.fill("[data-fb-prop='unit']", "ha", { leave: false });
              await h.click("[data-fb-preset-act='push']");
              await h.click("[data-service-confirm-ok]");
              await pick(copy)(h);
            }),
            /* 40 Avansat: id + key copy, integration, editable per request type, shown in, GDPR, audit */
            "fb-40": fb(async (h) => { await pick("fld-name")(h); await tab("advanced")(h); }),
            "fb-40a": fb(async (h) => { await pick("fld-name")(h); await tab("advanced")(h); await h.scroll("[data-fb-editable-at]"); }),
            /* 41 Reguli de dată (US-41): ≥ another date · 41a its reciprocal on the other date ·
               41b both directions stored → cycle · 41c Preview „Validează” breaks the rule */
            "fb-41": fb(twoDates),
            "fb-41a": fb(async (h) => { await twoDates(h); const first = [...document.querySelectorAll(last("date"))].find((card) => card.textContent.includes("Data contractului")); first.click(); await h.wait(400); await tab("validation")(h); }),
            "fb-41b": fb(async (h) => {
              await twoDates(h);
              const first = [...document.querySelectorAll(last("date"))].find((card) => card.textContent.includes("Data contractului")); first.click(); await h.wait(400);
              await tab("validation")(h); await h.click("[data-fb-date-rule-add]");
              await h.choose("[data-fb-date-rule-op='0']", "le");
              await chooseText(h, "[data-fb-date-rule-target='0']", "Data specificației");
            }),
            "fb-41c": fb(async (h) => {
              await twoDates(h); await preview(h);
              const pickers = [...document.querySelectorAll(`${PV} [data-date-picker]`)].slice(-2);
              const set = (picker, iso) => { picker.dataset.selected = iso; picker.querySelector("input").value = iso.split("-").reverse().join("/"); };
              set(pickers[0], "2026-10-10"); set(pickers[1], "2026-10-01");
              await validate(h);
              await h.scroll(`${PV} [data-fb-field]`, "Data specificației");
            }),
            /* 42 Logică „Alt câmp”: show the licence number when „Data începerii” ≥ another date */
            "fb-42": fb(async (h) => {
              await lib("date")(h); await h.fill("[data-fb-prop='label']", "Data expirării licenței", { leave: false });
              await licenceRule(h);
              await h.click("[data-fb-cond-add='0']");
              await h.choose("[data-fb-cond-field='0.1']", "fld-start");
              await h.choose("[data-fb-cond-op='0.1']", "le");
              await h.choose("[data-fb-cond-mode='0.1']", "field");
              await chooseText(h, "[data-fb-cond-other='0.1']", "Data expirării licenței");
            }),
            /* 43 Preview „Validează” on the seed step: required + format errors, focus on the first */
            "fb-43": fb(async (h) => { await preview(h); await h.fill(`${PV} input[type='email']`, "obiect@"); await validate(h); }),
            "fb-43a": fb(async (h) => { await preview(h); await h.click("[data-fb-preview-fill]"); await validate(h); })
          };
        })(),

        /* ---- batch 4 (1:N): Grilă editabilă (US-33…39) · Activități CAEM (US-40) · Bloc repetabil.
           F09 = the seed form of service 09 (CAEM block, equipment grid with a nested grid, work
           points with a cascade). QA scope: #form-builder-modal; the FO grid/block = the Preview. */
        ...(() => {
          const F09 = { formular: "form-sanitary-09" };
          const PV = "[data-builder-preview-grid]";
          const preview = async (h) => { await h.click("[data-builder-mode='preview']"); await h.wait(400); };
          const validate = async (h) => { await h.click("[data-fb-preview-validate]"); await h.wait(400); };
          /* row-cards-v1: a grid card has no „Coloane” band any more — a column is picked from the grid's Date list */
          const gridCard = (id) => `[data-builder-field][data-id='${id}']`;
          const pickCol = (gridId, colId) => async (h) => { await h.scroll(gridCard(gridId)); await h.click(`${gridCard(gridId)} .e-permits-builder__field-meta`); await h.click("[data-builder-prop-tab='data']"); await h.click(`[data-fb-child-row='${colId}']`); await h.click("[data-builder-prop-tab='general']"); };
          const equip = `${PV} [data-fb-field='fld-equipment']`;
          const caem = `${PV} [data-fb-field='fld-caem']`;
          /* a CAEM code picked the way the FO list acts (mousedown on the option) */
          const pickCode = (scope, code, card = 0, sub = true) => async (h) => {
            await h.find(`${scope} [data-fo-repeat-item]`);
            const item = document.querySelectorAll(`${scope} [data-fo-repeat-item]`)[card];
            item.querySelector(`.e-permits-fo-caem__option[data-code='${code}']`).dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
            await h.wait(300);
            /* row-stack-v1: „Salvează” needs the required subgenre too — the first one, confirmed (sub = false: left empty) */
            if (sub) {
              item.querySelector(".e-permits-fo-subgen-select__option:not([data-fo-select-all])")?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
              item.querySelector("[data-fo-subgen-confirm]")?.click();
              await h.wait(150);
            }
          };
          const fillGrid = (scope) => async (h) => { const cell = await h.find(scope); window.GEAPFoRepeat.fill(cell); await h.wait(300); };
          return {
            /* 50 palette: Grilă editabilă + Bloc repetabil usable (no „În curând”), Activități CAEM saved */
            "fb-50": fb(async (h) => { await h.scroll("#fb-lib-repeat"); }),
            "fb-50a": fb(async (h) => { await h.fill("[data-builder-library-search]", "caem", { leave: false }); }),
            /* 51 a new grid: no columns (US-34), the band and the Date tab · 51a the typed menu, complex locked */
            "fb-51": fb(async (h) => { await h.click("[data-builder-component='grid']"); await h.click("[data-builder-prop-tab='data']"); await h.scroll("[data-builder-field][data-type='grid']"); }),
            "fb-51a": fb(async (h) => { await h.click("[data-builder-component='grid']"); await h.click("[data-builder-prop-tab='data']"); const id = window.GEAPFormBuilder.state.sel.id; await h.click(`[aria-controls='fb-addchild-${id}-panel']`); }),
            /* 52 column editor of the equipment grid · 52a a column selected (the field panel, US-34 AC-03)
               · 52b a palette type dragged over the band (insertion line) */
            "fb-52": fb(async (h) => { await h.click("[data-builder-field][data-id='fld-equipment']"); await h.click("[data-builder-prop-tab='data']"); await h.scroll("[data-builder-field][data-id='fld-equipment']"); }, F09),
            "fb-52a": fb(async (h) => { await pickCol("fld-equipment", "col-09-name")(h); }, F09),
            /* 52w a grid column's „Lățime coloană”: parts on a 4-bar row (Îngustă 2 · Medie 3 · Lată 4) */
            "fb-52w": fb(async (h) => { await pickCol("fld-equipment", "col-09-name")(h); await h.scroll(".e-permits-builder__panel .e-permits-builder__width-picker"); }, F09),
            /* 52b row-cards-v1: the grid card on the form — no „Coloane” band; the inert row card + „7 coloane” + „Deschide
               constructorul grilei” (F09 products: Cantitatea + Unitatea on one line, the packaging on the next) */
            "fb-52b": fb(async (h) => { await h.scroll(gridCard("fld-products")); }, F09),
            /* 53 row rules (US-36): min / max / key / page size · 53a a list column: Date + cascade (US-37) */
            "fb-53": fb(async (h) => { await h.click("[data-builder-field][data-id='fld-equipment']"); await h.click("[data-builder-prop-tab='validation']"); }, F09),
            "fb-53a": fb(async (h) => { await pickCol("fld-points", "col-09-loc")(h); await h.click("[data-builder-prop-tab='data']"); await h.scroll("#fb-p-dataSource-parentFieldId"); }, F09),
            /* 54 a nested grid (US-38): its columns, level 2 of 3 · 54a level 3: no deeper grid */
            "fb-54": fb(async (h) => { await pickCol("fld-equipment", "col-09-parts")(h); await h.click("[data-builder-prop-tab='data']"); }, F09),
            "fb-54a": fb(async (h) => {
              await pickCol("fld-equipment", "col-09-parts")(h);
              await h.click("[data-builder-prop-tab='data']");
              await h.click("[aria-controls='fb-addchild-col-09-parts-panel']");
              await h.click("[data-fb-add-child='grid'][data-container='col-09-parts']");
              await h.click("[data-builder-prop-tab='data']");
              const level3 = window.GEAPFormBuilder.state.sel.id;
              await h.click(`[aria-controls='fb-addchild-${level3}-panel']`);
              await h.click(`[data-fb-add-child='text'][data-container='${level3}']`);
              await h.click(".e-permits-builder__panel-head .breadcrumbs__link[data-fb-goto]");
              await h.click(`[aria-controls='fb-addchild-${level3}-panel']`);
            }, F09),
            /* 55 the FO grid filled (Preview desktop): saved lines · 55a row 1 in its edit card (click on its line) · 55b
               the nested grid inside the edit card, a new component row */
            "fb-55": fb(async (h) => { await preview(h); await fillGrid(equip)(h); await h.scroll(equip); }, F09),
            "fb-55a": fb(async (h) => { await preview(h); await fillGrid(equip)(h); await h.click(`${equip} .e-permits-fo-grid__summary`); await h.scroll(`${equip} .is-editing`); }, F09),
            "fb-55b": fb(async (h) => { await preview(h); await fillGrid(equip)(h); await h.click(`${equip} [data-fo-grid-edit]`); await h.click(`${equip} .is-editing [data-col='Componente'] [data-fo-grid-add]`); await h.scroll(`${equip} .is-editing [data-col='Componente']`); }, F09),
            /* 56 errors: a new row with an inventory number already used + empty required cells (US-36 AC-03,
               US-35 AC-07) · 56a „Validează”: under the minimum + a work point never filled */
            "fb-56": fb(async (h) => {
              await preview(h); await fillGrid(equip)(h);
              await h.click(`${equip} [data-fo-grid-add]`);
              await h.fill(`${equip} .is-editing [data-col='NrInventar'] input`, "INV-0012", { leave: false });
              await h.click(`${equip} .is-editing [data-fo-grid-act='save']`);
              await h.scroll(`${equip} .is-editing`);
            }, F09),
            "fb-56a": fb(async (h) => { await preview(h); await validate(h); await h.scroll(equip); }, F09),
            /* 56b delete asks first (US-35 AC-04): the FO dialog, destructive */
            "fb-56b": fb(async (h) => { await preview(h); await fillGrid(equip)(h); await h.click(`${equip} [data-fo-grid-act='delete']`); }, F09),
            /* 57 phone: the Preview › Mobil frame, rows as cards (US-39 AC-02) */
            "fb-57": fb(async (h) => {
              await preview(h);
              await h.click("[data-fb-preview-device='mobile']");
              await h.wait(2200);
              const frame = document.querySelector("[data-fb-device-frame]");
              const doc = frame.contentDocument;
              const cell = doc.querySelector("[data-fb-field='fld-equipment']");
              frame.contentWindow.GEAPFoRepeat.fill(cell);
              await h.wait(300);
              cell.scrollIntoView({ block: "start" });
            }, F09),
            /* 58 Activități CAEM inserted from the palette (a saved component, linked) · 58a its band +
               fields · 58b the FO: the first code fixes the section, the other sections are off (US-40 AC-03) */
            /* fb-win-v1: the preset is an editable grid now (columns Codul CAEM + Subgen de activitate) */
            "fb-58": fb(async (h) => { await h.click("[data-fb-lib-tab='variants']"); await h.scroll("[data-fb-preset='preset-caem']"); await h.click("[data-fb-preset='preset-caem']"); await h.scroll(`[data-builder-field][data-id='${window.GEAPFormBuilder.state.sel.id}']`); }),
            "fb-58a": fb(async (h) => { await h.click("[data-fb-lib-tab='variants']"); await h.click("[data-fb-preset='preset-caem']"); await h.click("[data-builder-prop-tab='data']"); await h.scroll(`[data-builder-field][data-id='${window.GEAPFormBuilder.state.sel.id}']`); }),
            "fb-58b": fb(async (h) => {
              await preview(h);
              await pickCode(caem, "I 56.10")(h);
              await h.click(`${caem} [data-fo-repeat-add]`);
              await pickCode(caem, "I 56.30", 1)(h);
              await h.scroll(`${caem} [data-fo-repeat-item]:nth-child(2)`);
            }, F09),
            /* fb-caem-v1 (2026-11-20): the CAEM block with NO always-on cards — 01 nothing chosen (ⓘ on the first card
               title only) · 02 the ⓘ tooltip open · 03 one code chosen, 2nd card's list open: the section line on top +
               other sections disabled · 04 tooltip on a disabled option · 05 phone 375 (preview device), ⓘ tapped */
            "fb-caem-01": fb(async (h) => { await preview(h); await h.scroll(caem); }, F09),
            "fb-caem-02": fb(async (h) => { await preview(h); await h.scroll(caem); const info = await h.scroll(`${caem} [data-fo-info]`); info.click(); await h.wait(500); }, F09),
            "fb-caem-03": fb(async (h) => {
              await preview(h);
              await pickCode(caem, "I 56.10")(h);
              await h.click(`${caem} [data-fo-repeat-add]`);
              await h.click(`${caem} [data-fo-repeat-item]:nth-child(2) [data-fo-caem-button]`);
              await h.wait(300);
              document.querySelector(`${caem} [data-fo-repeat-item]:nth-child(2) [data-fo-caem-menu]`)?.scrollIntoView({ block: "center" });
            }, F09),
            "fb-caem-04": fb(async (h) => {
              await preview(h);
              await pickCode(caem, "I 56.10")(h);
              await h.click(`${caem} [data-fo-repeat-add]`);
              await h.click(`${caem} [data-fo-repeat-item]:nth-child(2) [data-fo-caem-button]`);
              await h.wait(300);
              const off = await h.find(`${caem} [data-fo-repeat-item]:nth-child(2) .e-permits-fo-caem__option[data-code='G 47.11']`);
              off.scrollIntoView({ block: "center" });
              await h.wait(300);
              off.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
              await h.wait(900);
            }, F09),
            "fb-caem-05": fb(async (h) => {
              await preview(h);
              await h.click("[data-fb-preview-device='mobile']");
              await h.wait(2200);
              const frame = document.querySelector("[data-fb-device-frame]");
              const doc = frame.contentDocument;
              const block = doc.querySelector("[data-fb-field='fld-caem']");
              block.scrollIntoView({ block: "center" });
              await h.wait(300);
              block.querySelector("[data-fo-info]").click();
              await h.wait(500);
            }, F09),
            /* 59 CAEM grid config (fb-win-v1: was the Bloc repetabil): columns (Date) · 59a rules (Validare: key + group = CAEM,
               min 1) · 59b the FO with 2 elements · 59d remove → toast with „Anulează” (59c generic block removed with the type) */
            "fb-59": fb(async (h) => { await h.click("[data-builder-field][data-id='fld-caem']"); await h.click("[data-builder-prop-tab='data']"); }, F09),
            "fb-59a": fb(async (h) => { await h.click("[data-builder-field][data-id='fld-caem']"); await h.click("[data-builder-prop-tab='validation']"); }, F09),
            "fb-59b": fb(async (h) => { await preview(h); await fillGrid(caem)(h); await h.scroll(caem); }, F09),
            "fb-59d": fb(async (h) => { await preview(h); await fillGrid(caem)(h); await h.click(`${caem} [data-fo-repeat-item]:nth-child(2) [data-fo-repeat-remove]`); await h.scroll(caem); }, F09),
            /* fb-caem-06 (row-stack-v1, 2026-11-20): two saved activities in the stacked container + a third in edit */
            "fb-caem-06": fb(async (h) => {
              await preview(h);
              await pickCode(caem, "I 56.10")(h);
              await h.click(`${caem} [data-fo-repeat-add]`);
              await pickCode(caem, "I 56.30", 1)(h);
              await h.click(`${caem} [data-fo-repeat-add]`);
              await h.scroll(`${caem} [data-fo-repeat-item]:nth-child(3)`);
            }, F09),
            /* 60 Validare in the Preview on the CAEM block: a code without its subgenre, the minimum */
            "fb-60": fb(async (h) => { await preview(h); await pickCode(caem, "I 56.10", 0, false)(h); await validate(h); await h.scroll(caem); }, F09),
            /* 61 a classifier source down (US-39 AC-03 / US-40 AC-06): message + Reîncearcă + Introdu manual
               · 61a loading skeleton */
            "fb-61": fb(async (h) => { await preview(h); await h.scroll(`${PV} [data-fb-field='fld-points']`); }, { ...F09, sursa: "indisponibila" }),
            "fb-61a": fb(async (h) => { await preview(h); await h.scroll(`${PV} [data-fb-field='fld-points']`); }, { ...F09, sursa: "asteptare" }),
            /* 62 Schema: grids / blocks with their rows table (US-33 AC-02/03) */
            "fb-62": fb(async (h) => { await h.click("[data-builder-mode='schema']"); await h.wait(300); const code = await h.find("[data-builder-schema-code]"); const at = code.textContent.indexOf('"storage"'); const pre = code.closest("pre") || code; pre.scrollTop = Math.max(0, (code.textContent.slice(0, at).split("\n").length - 6) * 20); }, F09),
            /* 63 validation summary: a grid without columns, a block without fields */
            "fb-63": fb(async (h) => { await h.click("[data-builder-component='grid']"); await h.click("[data-fb-errors]"); })
          };
        })(),

        /* ---- Sub-formular (fb-subform-v1, 2026-11-20, DEV: „form inside a form”): a grid column that holds
           fields, opened in the row's detail row. F09 equipment grid › „Date tehnice” (6 fields, 3 required).
           Builder 01–08 (scope #form-builder-modal), FO 10–15 (the Preview; 15 = phone frame). */
        ...(() => {
          const F09 = { formular: "form-sanitary-09" };
          const PV = "[data-builder-preview-grid]";
          const equipCard = "[data-builder-field][data-id='fld-equipment']";
          const equip = `${PV} [data-fb-field='fld-equipment']`;
          const preview = async (h) => { await h.click("[data-builder-mode='preview']"); await h.wait(400); };
          /* row-cards-v1: no „Coloane” band on the grid card — the column is picked from the grid's Date list */
          const pickCol = (colId) => async (h) => { await h.scroll(equipCard); await h.click(`${equipCard} .e-permits-builder__field-meta`); await h.click("[data-builder-prop-tab='data']"); await h.click(`[data-fb-child-row='${colId}']`); await h.click("[data-builder-prop-tab='general']"); };
          const techChip = pickCol("col-09-tech");
          const addMenu = async (h) => { await h.scroll(equipCard); await h.click(`${equipCard} .e-permits-builder__field-meta`); await h.click("[data-builder-prop-tab='data']"); await h.click("[aria-controls='fb-addchild-fld-equipment-panel']"); };
          const fillGrid = async (h) => { const cell = await h.find(equip); window.GEAPFoRepeat.fill(cell); await h.wait(300); };
          /* row n opened in its edit card (row-cards-v1: the sub-form is a section of the card) */
          const openSub = (n) => async (h) => { await h.find(equip); document.querySelectorAll(`${equip} [data-fo-grid-body] > [data-fo-grid-row]`)[n - 1].querySelector("[data-fo-grid-edit]").click(); await h.wait(300); };
          const subOpen = `${equip} .is-editing [data-fo-subform]`;
          /* a new row with its simple cells filled (Tip = the first option, as the FO list picks it) */
          const newRow = async (h) => {
            await h.click(`${equip} [data-fo-grid-add]`);
            await h.fill(`${equip} .is-editing [data-col='NrInventar'] input`, "INV-0031", { leave: false });
            await h.fill(`${equip} .is-editing [data-col='Denumire'] input`, "Congelator orizontal Bosch", { leave: false });
            await h.click(`${equip} .is-editing [data-col='Tip'] .e-permits-fo-select__button`);
            await h.click(`${equip} .is-editing [data-col='Tip'] .e-permits-fo-select__option`);
          };
          return {
            /* 01 the column chip selected → its panel (General: label, key, width) */
            "fb-sf-01": fb(async (h) => { await techChip(h); }, F09),
            /* 02 Date: the sub-form's fields in order + „Adaugă câmp ▾” */
            "fb-sf-02": fb(async (h) => { await techChip(h); await h.click("[data-builder-prop-tab='data']"); }, F09),
            /* 03 the typed menu of the sub-form (the block's field types) */
            "fb-sf-03": fb(async (h) => { await techChip(h); await h.click("[data-builder-prop-tab='data']"); await h.click("[aria-controls='fb-addchild-col-09-tech-panel']"); }, F09),
            /* 04 a field added → its panel: crumbs … › Date tehnice, back link „Sub-formularul „Date tehnice”” */
            "fb-sf-04": fb(async (h) => {
              await techChip(h); await h.click("[data-builder-prop-tab='data']");
              await h.click("[aria-controls='fb-addchild-col-09-tech-panel']");
              await h.click("[data-fb-add-child='text'][data-container='col-09-tech']");
              await h.fill("[data-fb-prop='label']", "Producător", { leave: false });
            }, F09),
            /* 05 Validare: which fields are required */
            "fb-sf-05": fb(async (h) => { await techChip(h); await h.click("[data-builder-prop-tab='validation']"); }, F09),
            /* 06 „Adaugă coloană” (grid panel › Date): Coloane complexe › Sub-formular */
            "fb-sf-06": fb(async (h) => { await addMenu(h); await h.scroll("[data-fb-add-child='subform'][data-container='fld-equipment']"); }, F09),
            /* 07 depth lock (US-38): a level-3 grid offers Sub-formular disabled, with its reason */
            "fb-sf-07": fb(async (h) => {
              await pickCol("col-09-parts")(h);
              await h.click("[data-builder-prop-tab='data']");
              await h.click("[aria-controls='fb-addchild-col-09-parts-panel']");
              await h.click("[data-fb-add-child='grid'][data-container='col-09-parts']");
              await h.click("[data-builder-prop-tab='data']");
              const level3 = window.GEAPFormBuilder.state.sel.id;
              await h.click(`[aria-controls='fb-addchild-${level3}-panel']`);
              await h.click(`[data-fb-add-child='text'][data-container='${level3}']`);
              await h.click(".e-permits-builder__panel-head .breadcrumbs__link[data-fb-goto]");
              await h.click(`[aria-controls='fb-addchild-${level3}-panel']`);
              await h.hover(`[data-fb-add-child='subform'][data-container='${level3}']`);
              await h.wait(600);
            }, F09),
            /* 08 validation: a new sub-form without fields → the summary lists it */
            "fb-sf-08": fb(async (h) => {
              await addMenu(h);
              await h.click("[data-fb-add-child='subform'][data-container='fld-equipment']");
              await h.click("[data-fb-errors]");
            }, F09),
            /* 10 FO: the saved lines end with the sub-form count („6 din 6 completate” · „3 din 6 completate”) */
            "fb-sf-10": fb(async (h) => { await preview(h); await fillGrid(h); await h.scroll(equip); }, F09),
            /* 11 FO: row 2 in its edit card — the sub-form = a section of the card */
            "fb-sf-11": fb(async (h) => { await preview(h); await fillGrid(h); await openSub(2)(h); await h.scroll(subOpen); }, F09),
            /* 12 FO: a new row saved without the sub-form → field errors in the sub-form section */
            "fb-sf-12": fb(async (h) => { await preview(h); await fillGrid(h); await newRow(h); await h.click(`${equip} .is-editing [data-fo-grid-act='save']`); await h.scroll(subOpen); }, F09),
            /* 13 FO: a new row whose sub-form is still empty („Completează”) */
            "fb-sf-13": fb(async (h) => { await preview(h); await fillGrid(h); await newRow(h); await h.scroll(`${equip} .is-editing`); }, F09),
            /* 14 FO: row 2's sub-form completed and saved → „4 din 6 completate” */
            "fb-sf-14": fb(async (h) => {
              await preview(h); await fillGrid(h);
              await openSub(2)(h);
              await h.fill(`${subOpen} [data-fo-subform-key='AnFabricatie'] input`, "2019", { leave: false });
              await h.click(`${equip} .is-editing [data-fo-grid-act='save']`);
              await h.scroll(equip);
            }, F09),
            /* 15 phone (Preview › Mobil, 375): row 1 in its edit card, one column, the sub-form section */
            "fb-sf-15": fb(async (h) => {
              await preview(h);
              await h.click("[data-fb-preview-device='mobile']");
              await h.wait(2200);
              const frame = document.querySelector("[data-fb-device-frame]");
              const doc = frame.contentDocument;
              const cell = doc.querySelector("[data-fb-field='fld-equipment']");
              frame.contentWindow.GEAPFoRepeat.fill(cell);
              await h.wait(300);
              cell.querySelector("[data-fo-grid-row] [data-fo-grid-edit]").click();
              await h.wait(300);
              cell.querySelector(".is-editing [data-fo-subform]").scrollIntoView({ block: "start" });
            }, F09)
          };
        })(),

        /* ---- Constructor grilă (gb-v1, 2026-11-20, user: „the editable grid gets its own builder, like a new tab”):
           the full-screen view over the Form Designer — column types · the live table · the column panel; drill-in
           to a nested grid / sub-form; Previzualizare Desktop / Telefon. F09 „Echipamente frigorifice”. BO desktop
           only. Scope for QA: .e-permits-gridb ---- */
        ...(() => {
          const F09 = { formular: "form-sanitary-09" };
          const equipCard = "[data-builder-field][data-id='fld-equipment']";
          const GBV = ".e-permits-gridb:not([hidden])";
          /* the card's „Deschide constructorul grilei” */
          const openGb = async (h) => { await h.scroll(equipCard); await h.click(`${equipCard} [data-gb-open]`); await h.find(`${GBV} [data-gb-cell]`); await h.wait(250); };
          /* a new, empty grid in the last section, opened from its card */
          const openEmpty = async (h) => {
            await h.find(equipCard);
            const field = window.GEAPFormBuilder.addField("grid", "", null, { focus: false });
            await h.scroll(`[data-builder-field][data-id='${field.id}']`);
            await h.click(`[data-builder-field][data-id='${field.id}'] [data-gb-open]`);
            await h.find(`${GBV} [data-gb-drop-empty]`);
            await h.wait(250);
          };
          const col = (id) => `${GBV} [data-gb-col='${id}']`;
          return {
            /* 01 a new grid opened: only column types (complex locked + note), empty table „Adaugă prima coloană”, grid settings */
            "fb-gb-01": fb(openEmpty, F09),
            /* 03b a choice column (Tip): Date tab = its list next to the name */
            "fb-gb-03b": fb(async (h) => { await openGb(h); await h.click(col("col-09-type")); await h.click("[data-builder-prop-tab='data']"); }, F09),
            /* 04 adding via the menu: the dashed „+ Coloană” tile at the end of the row card, its typed menu open */
            "fb-gb-04": fb(async (h) => { await openGb(h); await h.scroll(`${GBV} .e-permits-gridb__add-tile`); await h.click(`${GBV} .e-permits-gridb__add-tile`); await h.wait(200); }, F09),
            /* 04b a type clicked in the left column → appended, selected, its label focused */
            "fb-gb-04b": fb(async (h) => { await openGb(h); await h.click(`${GBV} [data-gb-type='date']`); await h.wait(250); }, F09),
            /* 05 drag reorder in progress: „În funcțiune” dragged before „Denumire” (the drop line) */
            "fb-gb-05": fb(async (h) => {
              await openGb(h);
              const source = await h.find(col("col-09-on"));
              const target = await h.find(`${GBV} [data-gb-cell='col-09-name']`);
              const dt = new DataTransfer();
              source.dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer: dt }));
              const r = target.getBoundingClientRect();
              target.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: dt, clientX: r.left + 8, clientY: r.top + r.height / 2 }));
              await h.wait(150);
            }, F09),
            /* 05b the drop done: „În funcțiune” is the 2nd column */
            "fb-gb-05b": fb(async (h) => {
              await openGb(h);
              const source = await h.find(col("col-09-on"));
              const target = await h.find(`${GBV} [data-gb-cell='col-09-name']`);
              const dt = new DataTransfer();
              source.dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer: dt }));
              const r = target.getBoundingClientRect();
              const at = { bubbles: true, cancelable: true, dataTransfer: dt, clientX: r.left + 8, clientY: r.top + r.height / 2 };
              target.dispatchEvent(new DragEvent("dragover", at));
              target.dispatchEvent(new DragEvent("drop", at));
              source.dispatchEvent(new DragEvent("dragend", { bubbles: true }));
              await h.wait(250);
            }, F09),
            /* 06 locked complex columns: the reason note + the tooltip on „Listă derulantă” (empty grid, US-34 AC-06) */
            "fb-gb-06": fb(async (h) => { await openEmpty(h); await h.hover(`${GBV} [data-gb-type='select']`); await h.wait(600); }, F09),
            /* 07b level 2 → a 3rd-level grid added: there nested grid / sub-form are locked (US-38) */
            "fb-gb-07b": fb(async (h) => {
              await openGb(h);
              await h.click(`${GBV} [data-gb-drill='col-09-parts']`);
              await h.click(`${GBV} [data-gb-type='grid']`);
              const level3 = window.GEAPFormBuilder.state.sel.id;
              await h.click(`${GBV} [data-gb-drill='${level3}']`);
              await h.click(`${GBV} [data-gb-type='text']`);
              await h.click(`${GBV} [data-gb-type='subform']`);
              await h.wait(200);
            }, F09),
            /* 09 errors: a new sub-form column without fields → red dot on its header, the errors menu open */
            "fb-gb-09": fb(async (h) => {
              await openGb(h);
              await h.click(`${GBV} [data-gb-type='subform']`);
              await h.click(`${GBV} [data-gb-errors]`);
              await h.wait(200);
            }, F09),
            /* 13 entry from the panel: the grid selected on the form → „Deschide constructorul grilei” on top of its panel */
            "fb-gb-13": fb(async (h) => { await h.scroll(equipCard); await h.click(`${equipCard} .e-permits-builder__field-meta`); await h.wait(200); }, F09),
          };
        })(),

        /* ---- Fereastra de editare (fb-win-v1, 2026-11-23, user: „inception” — the grid / sub-form / address open in a
           full-screen window = the Form Designer in miniature): 01 the grid card on the form · 02 window, nothing selected ·
           03 a column selected + Lățime · 04 resize mid-drag with the guides · 05 added from the library · 06 complex locked
           reason · 07 nested level 2 · 08 sub-form level · 09 / 10 Previzualizare desktop / phone · 11 Salvează → card selected + toast ·
           12 CAEM as a grid · 13 address window · 14 address part resized · 15 address Previzualizare · 16–18 the pre-made
           grid (Variante › inserted › window) · 19 changes → Salvează enabled · 20 Anulează with changes → confirm. BO desktop only.
           Scope for QA: .e-permits-gridb ---- */
        ...(() => {
          const F09 = { formular: "form-sanitary-09" };
          const W = ".e-permits-gridb:not([hidden])";
          const equipCard = "[data-builder-field][data-id='fld-equipment']";
          const openGrid = (id) => async (h) => {
            const cardSel = `[data-builder-field][data-id='${id}']`;
            await h.scroll(cardSel);
            await h.click(`${cardSel} [data-gb-open]`);
            await h.find(`${W} [data-gb-cell]`);
            await h.wait(250);
          };
          const openEquip = openGrid("fld-equipment");
          const card = (id) => `${W} [data-gb-col='${id}']`;
          /* an address added from the library (default form), its window opened from the card */
          const openAddress = async (h) => {
            await h.click("[data-builder-component='address']");
            const id = window.GEAPFormBuilder.state.sel.id;
            const cardSel = `[data-builder-field][data-id='${id}']`;
            await h.scroll(cardSel);
            await h.click(`${cardSel} [data-gb-open]`);
            await h.find(`${W} [data-gb-part]`);
            await h.wait(250);
          };
          /* a width drag frozen mid-way: pointerdown on the card's edge handle, a move of `cols` columns */
          const dragWidth = async (h, target, cols) => {
            target.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
            const handle = target.querySelector("[data-gb-resize]");
            const r = handle.getBoundingClientRect();
            const x = r.left + r.width / 2, y = r.top + r.height / 2;
            handle.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, button: 0, buttons: 1, pointerId: 11, clientX: x, clientY: y }));
            const grid = target.closest("[data-gb-grid]");
            const step = (grid.clientWidth + 24) / 12;
            window.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, buttons: 1, pointerId: 11, clientX: x + step * cols, clientY: y }));
            await h.wait(300);
            return { x: x + step * cols, y };
          };
          return {
            "fb-win-01": fb(async (h) => { await h.scroll(equipCard); }, F09),
            "fb-win-02": fb(openEquip, F09),
            "fb-win-03": fb(async (h) => { await openEquip(h); await h.click(card("col-09-name")); await h.scroll(`${W} [data-fb-group='width']`); }, F09),
            "fb-win-04": fb(async (h) => { await openEquip(h); const target = await h.find(card("col-09-name")); await dragWidth(h, target, 2.2); }, F09),
            /* 04e self-check: release → Medie becomes Lată (6/12); Esc mid-drag restores; Shift + Alt + ← steps back */
            "fb-win-04e": fb(async (h) => {
              await openEquip(h);
              let target = await h.find(card("col-09-name"));
              const at = await dragWidth(h, target, 2.2);
              window.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 11, clientX: at.x, clientY: at.y }));
              await h.wait(300);
              const col = () => window.GEAPFormBuilder.internals.findChild("col-09-name").child;
              if (col().width !== "l") throw new Error(`release width=${col().width}`);
              target = await h.find(card("col-09-name"));
              await dragWidth(h, target, 3);
              window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
              await h.wait(250);
              if (col().width !== "l" || document.querySelector(".e-permits-builder__resize-guides")) throw new Error(`esc width=${col().width}`);
              target = await h.find(card("col-09-name"));
              target.focus();
              target.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", altKey: true, shiftKey: true, bubbles: true, cancelable: true }));
              await h.wait(250);
              if (col().width !== "m") throw new Error(`alt width=${col().width}`);
            }, F09),
            "fb-win-05": fb(async (h) => { await openEquip(h); await h.fill(`${W} [data-gb-search]`, "dat", { leave: false }); await h.click(`${W} [data-gb-type='date']`); await h.wait(300); }, F09),
            "fb-win-06": fb(async (h) => {
              await h.find(equipCard);
              const field = window.GEAPFormBuilder.addField("grid", "", null, { focus: false });
              const cardSel = `[data-builder-field][data-id='${field.id}']`;
              await h.scroll(cardSel);
              await h.click(`${cardSel} [data-gb-open]`);
              await h.find(`${W} [data-gb-drop-empty]`);
              await h.hover(`${W} [data-gb-type='select']`);
              await h.wait(600);
            }, F09),
            "fb-win-07": fb(async (h) => { await openEquip(h); await h.click(`${W} [data-gb-drill='col-09-parts']`); await h.find(card("col-09-part")); await h.click(card("col-09-part")); await h.wait(200); }, F09),
            "fb-win-08": fb(async (h) => { await openEquip(h); await h.click(`${W} [data-gb-drill='col-09-tech']`); await h.find(card("bf-09-agent")); await h.click(card("bf-09-agent")); await h.wait(200); }, F09),
            "fb-win-09": fb(async (h) => { await openEquip(h); await h.click(`${W} [data-gb-mode='preview']`); await h.find(`${W} [data-gb-preview] [data-fo-grid-row]`); await h.wait(300); }, F09),
            "fb-win-10": fb(async (h) => { await openEquip(h); await h.click(`${W} [data-gb-mode='preview']`); await h.click(`${W} [data-gb-device='phone']`); await h.find(`${W} [data-gb-preview] [data-fo-grid-row]`); await h.wait(300); }, F09),
            "fb-win-11": fb(async (h) => { await openEquip(h); await h.click(`${W} [data-gb-type='date']`); await h.click(`${W} [data-gb-save]`); await h.wait(400); }, F09),
            /* 19 changes made → Salvează enabled · 20 Anulează with changes → „Renunți la modificări?” (fb-win-v2, 2026-11-24) */
            "fb-win-19": fb(async (h) => { await openEquip(h); await h.click(`${W} [data-gb-type='date']`); await h.wait(300); }, F09),
            "fb-win-20": fb(async (h) => { await openEquip(h); await h.click(`${W} [data-gb-type='date']`); await h.click(`${W} [data-gb-cancel]`); await h.wait(400); }, F09),
            "fb-win-12": fb(async (h) => { await openGrid("fld-caem")(h); await h.click(card("bf-09-caem")); await h.wait(200); }, F09),
            "fb-win-13": fb(openAddress),
            "fb-win-14": fb(async (h) => {
              await openAddress(h);
              await h.click(`${W} [data-gb-part='district']`);
              const target = await h.find(`${W} [data-gb-part='house']`);
              const at = await dragWidth(h, target, -1);
              window.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 11, clientX: at.x, clientY: at.y }));
              await h.wait(300);
              await h.click(`${W} [data-gb-part='house']`);
              await h.scroll(`${W} [data-fb-group='width']`);
            }),
            "fb-win-15": fb(async (h) => { await openAddress(h); await h.click(`${W} [data-gb-mode='preview']`); await h.find(`${W} [data-gb-preview] [data-fo-cascade-address]`); await h.wait(300); }),
            /* 16–18 the PRE-MADE grid (user 2026-11-23): Variante › „Grilă editabilă · Echipamente” · inserted (card selected) · its window */
            "fb-win-16": fb(async (h) => { await h.click("[data-fb-lib-tab='variants']"); await h.scroll("[data-fb-preset='preset-grid-equipment']"); }),
            "fb-win-17": fb(async (h) => { await h.click("[data-fb-lib-tab='variants']"); await h.click("[data-fb-preset='preset-grid-equipment']"); await h.scroll(`[data-builder-field][data-id='${window.GEAPFormBuilder.state.sel.id}']`); }),
            "fb-win-18": fb(async (h) => {
              await h.click("[data-fb-lib-tab='variants']");
              await h.click("[data-fb-preset='preset-grid-equipment']");
              const id = window.GEAPFormBuilder.state.sel.id;
              await h.scroll(`[data-builder-field][data-id='${id}']`);
              await h.click(`[data-builder-field][data-id='${id}'] [data-gb-open]`);
              await h.find(`${W} [data-gb-cell]`);
              await h.wait(250);
            }),
          };
        })(),

        /* ---- Row cards (row-cards-v1, 2026-11-20; PO: fields side by side, user: no tables): every grid row = the
           „Alte documente” card — edit card (fields on 12 columns) → Salvează → one saved line → Editează / Elimină.
           F09 „Produse alimentare depozitate” (Cantitatea + Unitatea on one line, 4 × Îngustă packaging line) and
           „Echipamente frigorifice” (nested grid + sub-form in the card). FO = the Preview (scope [data-builder-preview-grid]). */
        ...(() => {
          const F09 = { formular: "form-sanitary-09" };
          const PV = "[data-builder-preview-grid]";
          const preview = async (h) => { await h.click("[data-builder-mode='preview']"); await h.wait(400); };
          const prod = `${PV} [data-fb-field='fld-products']`;
          const equip = `${PV} [data-fb-field='fld-equipment']`;
          const fill = (scope) => async (h) => { const cell = await h.find(scope); window.GEAPFoRepeat.fill(cell); await h.wait(300); };
          const rowEdit = (scope, n) => async (h) => { await h.find(`${scope} [data-fo-grid-row]`); document.querySelectorAll(`${scope} [data-fo-grid-body] > [data-fo-grid-row]`)[n - 1].querySelector("[data-fo-grid-edit]").click(); await h.wait(300); };
          /* the Preview › Mobil frame (375): the grid of `id` in the phone document */
          const phone = (id, run) => async (h) => {
            await preview(h);
            await h.click("[data-fb-preview-device='mobile']");
            await h.wait(2200);
            const frame = document.querySelector("[data-fb-device-frame]");
            const cell = frame.contentDocument.querySelector(`[data-fb-field='${id}']`);
            await run(cell, frame.contentWindow);
            await h.wait(300);
          };
          const GBV = ".e-permits-gridb:not([hidden])";
          const prodCard = "[data-builder-field][data-id='fld-products']";
          return {
            /* 01 empty: no rows yet — the boxed empty state + „Adaugă echipament” */
            "fb-row-01": fb(async (h) => { await preview(h); await h.scroll(equip); }, F09),
            /* 02 a new row in its EDIT card: Denumirea 6 · Cantitatea 3 · Unitatea 3, then the 4 packaging fields */
            "fb-row-02": fb(async (h) => { await preview(h); await h.scroll(prod); }, F09),
            /* 03 saved list: two lines (#n · values · Editează · Elimină), divider between, none after the last */
            "fb-row-03": fb(async (h) => { await preview(h); await fill(prod)(h); await h.scroll(prod); }, F09),
            /* 04 editing an existing row (row 2 back in its card; Anulează restores) */
            "fb-row-04": fb(async (h) => { await preview(h); await fill(prod)(h); await rowEdit(prod, 2)(h); await h.scroll(`${prod} .is-editing`); }, F09),
            /* 05 validation: Salvează on the empty new card — required errors, focus on the first */
            "fb-row-05": fb(async (h) => { await preview(h); await h.click(`${prod} .is-editing [data-fo-grid-act='save']`); await h.scroll(`${prod} .is-editing`); }, F09),
            /* 06 Elimină asks first: the FO confirm, red */
            "fb-row-06": fb(async (h) => { await preview(h); await fill(prod)(h); await h.click(`${prod} [data-fo-grid-act='delete']`); await h.wait(300); }, F09),
            /* 07 nested grid inside the edit card („Componente” = the same row cards, a section under a line) */
            "fb-row-07": fb(async (h) => { await preview(h); await fill(equip)(h); await rowEdit(equip, 2)(h); await h.scroll(`${equip} .is-editing [data-col='Componente']`); }, F09),
            /* 08 sub-form inside the edit card („Date tehnice” fields on the same 12-column grid) */
            "fb-row-08": fb(async (h) => { await preview(h); await fill(equip)(h); await rowEdit(equip, 1)(h); await h.scroll(`${equip} .is-editing [data-fo-subform]`); }, F09),
            /* 09 phone 375: the products edit card, one column, inputs 48 */
            "fb-row-09": fb(phone("fld-products", async (cell) => { cell.scrollIntoView({ block: "start" }); }), F09),
            /* 09b phone 375: saved lines (buttons under the values) */
            "fb-row-09b": fb(phone("fld-products", async (cell, win) => { win.GEAPFoRepeat.fill(cell); await new Promise((r) => setTimeout(r, 300)); cell.scrollIntoView({ block: "start" }); }), F09),
            /* 11 the grid card on the form (fb-win-v1: type tag · 12/12 · label + key · read-only chips · „Editează grila”) */
            "fb-row-11": fb(async (h) => { await h.scroll(prodCard); }, F09),
          };
        })()
      };
    })(),

    /* ---- EVO Cabinet › Solicitările mele (US-19, US-158, US-161, US-29, US-24, US-135, US-159) ---- */
    /* EVO Cabinet v2 · Batch 1 Foundations (2026-11-17): f01 surfaces (page, card, tile, row, hero, contrast measured,
       high-contrast hairline, widths) · f02 motion samples (each playable, tokens as text) · f03 the same with reduced
       motion forced (?motion=reduce) · f04 group colours + icons */
    "cab2-f01": cab2F("surfaces"),
    "cab2-f02": cab2F("motion"),
    "cab2-f03": cab2F("reduced", { motion: "reduce" }),
    "cab2-f04": cab2F("groups"),
    /* EVO Cabinet v2 · Batch 2 Shell (2026-11-17): s01 person · s02 company (administrator) · s03 MPower power · s04 notarial
       power, view only · s04a power expiring soon · s05 menu with attention dots · s06 switcher · s07 switcher with many
       entities + search (s07a a query) · s08 search with results (s08a empty, s08b no result) · s09 a section outside the
       power · s10 / s10a section pages · s11 phone „Meniu” sheet (desktop: the page) · s12 „Adaugă o împuternicire notarială” */
    "cab2-s01": cab2S(),
    "cab2-s02": cab2S({ as: "pj-global-trader" }),
    "cab2-s03": cab2S({ as: "mpower-pj-lumina" }),
    "cab2-s04": cab2S({ as: "notar-pf-maria" }),
    "cab2-s04a": cab2S({ as: "mpower-pf-grigore" }),
    "cab2-s05": cab2S({ atentie: "1" }),
    "cab2-s06": cab2S({ as: "pj-global-trader" }, cab2Switch),
    "cab2-s07": cab2S({ entitati: "multe" }, cab2Switch),
    /* cab2-hero-v1: the switcher = the FO full-flow panel (no search) — s07a = many entities while acting through a notarial power */
    "cab2-s07a": cab2S({ entitati: "multe", as: "notar-pf-maria" }, cab2Switch),
    "cab2-s08": cab2S({ atentie: "1" }, cab2Search("amenda")),
    "cab2-s08a": cab2S({ atentie: "1" }, cab2Search("")),
    "cab2-s08b": cab2S({ atentie: "1" }, cab2Search("xyzq")),
    "cab2-s09": cab2S({ as: "notar-pf-maria", s: "sanatate" }),
    "cab2-s10": cab2S({ atentie: "1", s: "amenzi" }),
    "cab2-s10a": cab2S({ as: "pj-global-trader", s: "controale" }),
    "cab2-s11": cab2S({ atentie: "1" }, async (h) => { if (cab2Phone()) { await h.click("[data-cab2-menu-open]"); await h.wait(500); } }),
    "cab2-s12": cab2S({ s: "imputernicire-noua" }),
    /* S1 · structure first (cab2-s1-v1, 2026-11-17): BO formats, menu v3 (groups → group page → section → record) */
    "cab2-n01": cab2S(),
    "cab2-n02": cab2S({ rezolvat: "1" }),
    "cab2-n03": cab2S({ as: "pf-ion-nou" }),
    "cab2-n04": cab2S({ indisponibil: "asp" }),
    "cab2-n05": cab2S({ as: "pj-global-trader" }),
    "cab2-n06": cab2S({ as: "mpower-pf-grigore" }),
    "cab2-n07": cab2S({ as: "notar-pf-maria" }),
    "cab2-n08": cab2S({ g: "bani" }),
    "cab2-n09": cab2S({ g: "proprietati" }),
    "cab2-n10": cab2S({ g: "documente" }),
    "cab2-n10a": cab2S({ g: "documente", indisponibil: "asp" }),
    "cab2-n11": cab2S({ g: "cereri" }),
    "cab2-n12": cab2S({ as: "pj-global-trader", g: "documente" }),
    "cab2-n13": cab2S({ s: "amenzi" }),
    "cab2-n14": cab2S({ s: "cereri" }),
    "cab2-n14a": cab2S({ s: "cereri" }, async (h) => { await h.click("[data-sm-filter-toggle]"); await h.wait(400); }),
    "cab2-n15": cab2S({ s: "cereri" }, null, "#dosar/d-ana-cofetarie"),
    "cab2-n16": cab2S({ s: "acte" }),
    "cab2-n17": cab2S({ s: "acte", act: "act-ana-cafenea" }),
    "cab2-n18": cab2S({ as: "pj-global-trader", s: "cereri" }),
    "cab2-n19": cab2S({ as: "mpower-pf-grigore", s: "taxe" }),
    "cab2-n20": cab2S({ as: "pj-global-trader", s: "de-rezolvat" }),
    "cab2-n21": cab2S({ entitati: "una" }),
    "cab2-n22": cab2S({ entitati: "multe", as: "pj-cooperativa" }),
    "cab2-n23": cab2S({}, cab2Identity),
    "cab2-n24": cab2S({ s: "amenzi" }, cab2Sheet),
    "cab2-n25": cab2S({ s: "notificari" }),
    "cab2-n26": cab2S({ as: "notar-pf-maria", g: "bani" }),
    /* „În curând” (2026-11-18): n01 / n05 Acasă = „De rezolvat” then „În curând” · n07 Acasă = „Nimic de rezolvat” + „În
       curând” · n20 the full page with both blocks · n27 the full page: the boxed „Nimic de rezolvat” + „În curând” */
    "cab2-n27": cab2S({ as: "notar-pf-maria", s: "de-rezolvat", rezolvat: "1" }),
    /* Account-home layout + identity hero (cab2-hero-v1, 2026-11-18): menu docked at the gutter, content 1024 centred
       right of it; Acasă = the centred hero. h01 you · h02 a company (administrator) · h03 a company through MPower ·
       h04 a person through a notarial power (view only) · h05 the hero's „Schimbă” opens the header switcher (= the FO
       full-flow one, fo-01s / sm-01s) · h06 the header switcher on an inner page (no hero) · h07 you, header switcher
       open (the compare-styles twin of sm-01s) */
    "cab2-h01": cab2S(),
    "cab2-h02": cab2S({ as: "pj-global-trader" }),
    "cab2-h03": cab2S({ as: "mpower-pj-lumina" }),
    "cab2-h04": cab2S({ as: "notar-pf-maria" }),
    "cab2-h05": cab2S({ as: "mpower-pj-lumina" }, cab2Identity),
    "cab2-h06": cab2S({ as: "mpower-pj-lumina", s: "cereri" }, cab2Switch),
    "cab2-h07": cab2S({}, cab2Switch),
    /* Wave avatar + „Schimbă fotografia” (cab2-wave-v1, 2026-11-18): h08 the entrance on every load (EVO waves pop,
       morph, rotate, cross-fade, settle) · h09 the same with reduced motion (rest frame at once) · h10 the photo dialog
       (no photo yet) · h11 a photo chosen (preview, „Elimină fotografia”) · h12 Acasă with a saved photo · h13 a wrong
       file (error) · h14 a company (acting): entity + apricot badge, no pen */
    "cab2-h08": cab2S({ entrance: "always" }),
    "cab2-h09": cab2S({ entrance: "always", motion: "reduce" }),
    "cab2-h10": cab2S({}, cab2Photo()),
    "cab2-h11": cab2S({}, cab2Photo(async (h) => { await window.Cab2Photo.use("../assets/images/e-permits-fo-avatar-anastasia.png"); await h.wait(300); })),
    "cab2-h12": cab2S({ foto: "demo" }),
    "cab2-h13": cab2S({}, cab2Photo(async (h) => { await window.Cab2Photo.pick(new File(["%PDF-1.4"], "certificat.pdf", { type: "application/pdf" })); await h.wait(300); })),
    "cab2-h14": cab2S({ as: "pj-global-trader", entrance: "always" }),
    /* Acasă like Yandex ID (cab2-home-v1, 2026-11-18): hero · „De rezolvat” = the profile alert cards (max 3, blue
       primary inside) · „În curând” rows · one section per menu group (heading + chevron → group page, 2–3 tiles).
       a01 you, 3 alerts · a02 a company (administrator), 3 alerts + „Achită pentru …” · a03 nothing to resolve ·
       a04 a notarial power (view only: the alert says why, no action) · a05 a company with an overdue debt (danger) */
    "cab2-a01": cab2S(),
    "cab2-a02": cab2S({ as: "pj-global-trader" }),
    "cab2-a03": cab2S({ rezolvat: "1" }),
    "cab2-a04": cab2S({ as: "notar-pf-maria" }),
    "cab2-a05": cab2S({ as: "pj-agro-nord" }),
    /* Acasă · „De rezolvat” expanded: the first alert + „Arată mai puține”, the others inline (cab2-todo-more-v1) */
    "cab2-a06": cab2S({ "mai-multe": "1" }),
    /* „Notificări” panel (cab2-notes-panel-v1, 2026-11-18): the header bell opens a right-docked full-height panel (the
       document viewer's docked geometry; phones the full-page sheet). p01 you, unread items · p02 a new user, empty ·
       p03 a company with a long list (scroll cue; the phone reference) */
    "cab2-p01": cab2S({}, cab2Notes),
    "cab2-p02": cab2S({ as: "pf-ion-nou" }, cab2Notes),
    "cab2-p03": cab2S({ as: "pj-global-trader" }, cab2Notes),
    "sm-01": sm(),
    /* the „Filtre” trigger = the library chip (filter-chip-v1): N values applied, bar closed → black chip + numbered
       badge (1 / 3 / 12, the badge width); phones: the pill after „Arată” */
    "sm-01v": sm(smPickMany(1)),
    "sm-01x": sm(smPickMany(3)),
    "sm-01y": sm(smPickMany(12)),
    /* the shared EVO header logged in (evo-header-v1): Servicii mega menu (desktop) / ☰ full-screen menu (phones) */
    "sm-hdr-01": sm(async (h) => { await evoMenu(h); }),
    /* phones: the ☰ menu's „Pentru afacerea ta” expanded; desktop: Servicii › Pentru afacerea ta */
    "sm-hdr-02": sm(async (h) => {
      await evoMenu(h);
      if (evoPhone()) await h.click('.evo-header__panel [data-evo-panel-group][aria-controls$="-pj"]');
      else await h.click('.evo-header__mega [data-evo-mega-tab="pj"]');
    }),
    /* a visitor without a session (?auth=0): the Anonymous variant on the public catalog */
    "sm-hdr-03": { page: CAB, params: { view: "catalog", auth: "0" }, ready: "[data-evo-mounted]" },
    "sm-01s": sm(async (h) => { await h.click("[data-fo-avatar-trigger]"); await h.find("[data-fo-avatar-dropdown]:not([hidden])"); }),
    "sm-01a": sm(smPick("status", ["Spre achitare", "Informații suplimentare"])),
    "sm-01b": sm(smPick("status", ["Schiță"])),
    /* outcome-tag-v1: the Statut facet lists the outcomes a finalized request shows (Aprobat / Respins), not „Finalizat” */
    "sm-01c": sm(smPick("status", ["Aprobat", "Respins"])),
    "sm-01d": sm(async (h) => { await h.fill("[data-sm-search]", "04466", { leave: false }); }),
    "sm-01e": sm(async (h) => { await h.fill("[data-sm-search]", "autorizatie stupefiante xyz", { leave: false }); }),
    /* sort = the „Sortează” menu on desktop and phones (2026-10-20, the table headers are gone): 01f the menu open
       (key group + direction group), 01m sorted by Serviciul solicitat Z–A (key, then direction; trigger + announcement) */
    "sm-01f": sm(async (h) => { await h.click(".cab-sort__trigger"); }),
    /* „Sortează” → Serviciul solicitat, Z → A (desktop: two menu picks; phones: the sort sheet → „Aplică”) */
    "sm-01m": sm(async (h) => { if (cabPhone()) { await smSortSheet("service", "desc")(h); await h.click("[data-sort-sheet-apply]"); await h.wait(400); return; } await h.click(".cab-sort__trigger"); await h.click('[data-sm-sort-key="service"]'); await h.wait(300); await h.click(".cab-sort__trigger"); await h.click('[data-sm-sort-dir="desc"]'); await h.wait(300); }),
    /* the open sort with a text key: the order reads A → Z / Z → A (phones: the sheet's draft before „Aplică”; desktop: the menu after the key pick) */
    "sm-01t": sm(async (h) => { if (cabPhone()) { await smSortSheet("service")(h); return; } await h.click(".cab-sort__trigger"); await h.click('[data-sm-sort-key="service"]'); await h.wait(300); await h.click(".cab-sort__trigger"); }),
    /* the facet bar open (desktop) / the Statut sheet (phones) */
    "sm-01n": sm(async (h) => { if (!smPhone()) await h.click("[data-sm-filter-toggle]"); await ffFacet(h, "status"); }),
    /* facet-popover-v2: „Autoritatea emitentă” — the popover hugs the authority names, search on top (always) */
    "sm-01aa": sm(async (h) => { if (!smPhone()) await h.click("[data-sm-filter-toggle]"); await ffFacet(h, "autoritate"); await h.wait(200); }),
    /* US-158 AC-06 / 07 / 11 — the dates are date range facets of „Filtre” (2026-10-20; the „Perioadă” dialog is gone):
       01g the Data depunerii popover (phones: its sheet) · 01h „Până la” before „De la” → error · 01o a custom range
       applied (chip „Data depunerii: 1–10 oct. 2026” + ×) · 01p the custom range being picked (phones: the sheet)
       · 01q a preset on Data estimată de finalizare („Următoarele 30 de zile”) */
    "sm-01g": sm(smDateFacet("depunere", { stay: true })),
    "sm-01h": sm(smDateFacet("depunere", { from: "2026-10-01", to: "2026-09-01" })),
    "sm-01o": sm(smDateFacet("depunere", { from: "2026-10-01", to: "2026-10-10" })),
    "sm-01p": sm(smDateFacet("depunere", { from: "2026-10-01", to: "2026-10-10", stay: true })),
    "sm-01q": sm(smDateFacet("finalizare", { preset: "u30z" })),
    "sm-01i": sm(smPick("autoritate", ["AMDM*"])),
    "sm-01j": sm(async (h) => { await h.click('[data-sm-page="2"]'); }),
    "sm-01k": sm(async (h) => { await smFind(h, "d-gara"); await h.hover("[data-tooltip-hint]"); }),
    /* type-first-v1: a request WITHOUT an object (transport licence) — title only, no line 2 */
    "sm-01z": sm(async (h) => { await h.fill("[data-sm-search]", "transport", { leave: false }); }),
    "sm-01l": sm(async (h) => { await h.scroll("[aria-controls^=\"sm-per-page\"]"); await h.click("[aria-controls^=\"sm-per-page\"]"); }),
    /* the Izvoraș request's ⋮ open (user 2026-10-20, ref Telegram iOS; row-kebab-v1 „back to 3 dots”): the
       anchored dropdown on every width — phones with the touch item size (components.md „Row action menu on
       phones”); sm-01w = the trigger at the bottom of the screen → the menu opens upwards. (sm-01v, the ⋮ vs
       „Acțiuni ⌄” comparison, was removed with the labelled trigger.) */
    "sm-01u": sm(smMenu("d-izvoras")),
    "sm-01w": sm(async (h) => { await smFind(h, "d-izvoras"); const t = document.querySelector('[data-sm-card="d-izvoras"] [data-cab-menu-trigger]'); t.scrollIntoView({ block: "end" }); window.scrollBy(0, 16); await h.wait(150); t.click(); await h.wait(150); }),
    "sm-02": sm(smMenu("d-spicul")),
    "sm-02a": sm(smMenu("d-fresh")),
    "sm-02b": sm(smMenu("d-sud")),
    "sm-02c": sm(smMenu("d-nistru")),
    "sm-02d": sm(async (h) => { await smPick("status", ["Aprobat"])(h); await smMenu("d-izvoras")(h); }),
    "sm-02e": sm(smMenu("d-nota")),
    /* start-dialog-v1: ⋮ › „Depune contestație” → „Before you start” («Contestare decizie») · sm-05a2 the same from the
       profile's alert */
    "sm-02e2": sm(async (h) => { await smMenu("d-nota")(h); await actMenuPick('[data-sm-card="d-nota"] [data-sm-action="appeal"]')(h); await h.find("#start-dialog.is-active"); await h.wait(250); }),
    "sm-03": smDosar("d-spicul"),
    /* a click on the DRAFT row opens its details (never the FO form — user 2026-10-20); „Continuă schița” stays in ⋮
       and on the details page */
    "sm-03i": sm(async (h) => { await smFind(h, "d-spicul"); await h.click('[data-sm-card="d-spicul"] .e-permits-fo-lib-item__title'); await h.wait(300); }),
    "sm-03a": smDosar("d-spicul", async (h) => { await smHeadAct(h, "delete"); }),
    /* profile-phone-v1: the draft's header on phones — „Continuă schița” (fills the row) + „⋯” open with „Elimină
       schița” (red, priority+) at 320; at 375 and on desktop both buttons fit (Medium 40, profile-header-phone-medium-v1),
       nothing to open */
    "sm-03p": smDosar("d-spicul", async (h) => {
      await h.wait(400);
      if ([...document.querySelectorAll("[data-sm-profile] .cab-act-header__overflow [data-cab-menu-trigger]")].some((el) => el.getClientRects().length)) await h.click("[data-sm-profile] .cab-act-header__overflow [data-cab-menu-trigger]");
    }),
    "sm-03b": sm(async (h) => { await h.click('[data-sm-card="d-spicul"] [data-cab-menu-trigger]'); await actMenuPick('[data-sm-card="d-spicul"] [data-sm-action="delete"]')(h); await h.click("[data-sm-confirm-ok]"); }),
    "sm-03c": smDosar("d-izvoras-reperf"),
    /* status-matrix gaps (2026-10-20, tools/persona-test/specs/cabinet-requests/STATUS-MATRIX.md):
       03d a draft removed automatically (the deep link from its notification → the list says why) · 03e „Continuă
       schița” does not open → message + „Reîncearcă” (US-29 AC-01) · 03f the first „Elimină schița” fails → the
       message + „Reîncearcă” in the dialog · 03g a draft with its payment note „În așteptare” (US-17, Taxe) · 03h a
       signed + paid draft waiting for the automatic submission (US-18 AC-09) */
    "sm-03d": sm(null, {}, "#dosar/d-cuptor"),
    "sm-03e": smDosar("d-spicul", async (h) => { await h.click('[data-sm-profile] [data-sm-alert] [data-sm-action="continue"]'); }, { redirectionare: "eroare" }),
    "sm-03f": smDosar("d-spicul", async (h) => { await smHeadAct(h, "delete"); await h.click("[data-sm-confirm-ok]"); }, { eliminare: "eroare" }),
    "sm-03g": smDosar("d-aroma", async (h) => { await h.click('[data-sm-tab="taxe"]'); }),
    "sm-03h": smDosar("d-gustul"),
    "sm-04": smDosar("d-fresh"),
    "sm-04a": smDosar("d-gara"),
    "sm-04b": smDosar("d-nistru"),
    "sm-04c": smDosar("d-sud"),
    "sm-04d": smDosar("d-sud", async (h) => { await h.click('[data-sm-profile] [data-sm-action="pay"]'); }),
    "sm-04e": sm(null, { achitat: "d-sud" }),
    "sm-04f": sm(null, { plata: "anulata" }),
    /* US-135 AC-14: the payment note expired (demo ?nota=expirata) — the message, no pay button (status unchanged) */
    "sm-04g": smDosar("d-sud", null, { nota: "expirata" }),
    "sm-04g1": sm(async (h) => { await h.scroll('[data-sm-card="d-sud"]'); }, { nota: "expirata" }),
    /* US-24 AC-04: the redirect to the suplinire form fails (demo ?redirectionare=eroare) → profile: the non-auto-closing error toast + „Reîncearcă” (sm-04h-error-toast-v1); row: the inline notice */
    "sm-04h": smDosar("d-nistru", async (h) => { await h.click('[data-sm-profile] [data-sm-alert] [data-sm-action="supplement"]'); }, { redirectionare: "eroare" }),
    "sm-04h1": sm(async (h) => { await h.scroll('[data-sm-card="d-nistru"]'); await h.click('[data-sm-card="d-nistru"] .e-permits-fo-intent-act__pending [data-sm-action="supplement"]'); }, { redirectionare: "eroare" }),
    /* 04i the suplinire term passed → back „În derulare” (US-24 AC-03) · 04j suplinire sent → examination resumed
       (US-24 AC-20) · 04k a Prelungire in examination · 04l paper delivery by MDelivery (US-161 AC-16, Livrare) */
    "sm-04i": smDosar("d-prut-exp"),
    "sm-04j": smDosar("d-livada"),
    "sm-04k": smDosar("d-lab-prelungire"),
    "sm-04l": smDosar("d-fresh", async (h) => { await h.click('[data-sm-tab="solicitare"]'); await h.scroll("#sm-sec-livrare"); }),
    "sm-05": smDosar("d-izvoras"),
    /* cabinet-skeleton-v1: Solicitările mele loading, frozen — sm-01-loading the list (first load), sm-05-loading a
       request opened by its address (header, trajectory, sections) */
    "sm-01-loading": { ...sm(null, { latency: "freeze" }), ready: "[data-cab-skeleton] .cab-skeleton-row" },
    "sm-05-loading": { ...smDosar("d-izvoras", null, { latency: "freeze" }), ready: "[data-cab-profile-skeleton]" },
    /* type-first-v1: the profile of a request WITHOUT an object — H1 = the service, no subtitle */
    "sm-05v": smDosar("d-transport"),
    "sm-05a": smDosar("d-nota"),
    "sm-05a2": smDosar("d-nota", async (h) => { await h.click('[data-sm-profile] [data-sm-alert] [data-sm-action="appeal"]'); await h.find("#start-dialog.is-active"); await h.wait(250); }),
    "sm-05b": smDosar("d-cantina-retragere"),
    /* request-act-modal-link-v1: an approved request has no header download any more (its act lives in the act profile,
       „Profilul actului ↗”) → the failed header download is shown on a REFUSED request's „Descarcă decizia” */
    "sm-05c": smDosar("d-nota", async (h) => { await smHeadAct(h, "download"); }, { descarcare: "eroare" }),
    /* request-act-modal-link-v1 + header-max-two-v1 (2026-10-23): the request never shows the act itself — „Profilul
       actului ↗” opens the act profile in a new tab; max 2 header buttons + „⋯”. sm-act-03 a decision request at the
       holder's request (Suspendarea valabilității: Profilul actului · Descarcă decizia; the „⋯” opened where it shows —
       320) · sm-act-04 the authority's annulment inside the appeal term (Depune contestație · Profilul actului ·
       „⋯” › Descarcă decizia, opened) — a contestație only against a negative decision */
    "sm-act-03": smDosar("d-piata-susp", async (h) => {
      await h.wait(400);
      if ([...document.querySelectorAll("[data-sm-profile] .cab-act-header__overflow [data-cab-menu-trigger]")].some((el) => el.getClientRects().length)) await h.click("[data-sm-profile] .cab-act-header__overflow [data-cab-menu-trigger]");
    }),
    "sm-act-04": smDosar("d-ana-anulare", async (h) => {
      await h.wait(400);
      if ([...document.querySelectorAll("[data-sm-profile] .cab-act-header__overflow [data-cab-menu-trigger]")].some((el) => el.getClientRects().length)) await h.click("[data-sm-profile] .cab-act-header__overflow [data-cab-menu-trigger]");
    }, { as: "pf-anastasia" }),
    /* 2026-10-14 · Documente însoțitoare = the shared document cards: the card → document modal (its footer has
       „Descarcă”; no ⋮ since 2026-10-20, no „Detalii” since no-lone-detalii-v1 — sm-05g = the card click, sm-05f /
       sm-05h = the keyboard: the focused card + Enter / Space) */
    /* US-161 tabs (2026-10-17): documents live in „Date solicitare” */
    "sm-05e": smDosar("d-izvoras", async (h) => { await h.click('[data-sm-tab="solicitare"]'); await h.scroll(".cab-docs"); }),
    /* doc-name-open-v1: a hovered document card underlines its name (the card stays the one control) */
    "sm-05e1": smDosar("d-izvoras", async (h) => { await h.click('[data-sm-tab="solicitare"]'); await h.scroll(".cab-docs"); document.querySelector(".cab-doc[data-cab-doc]").setAttribute("data-demo-hover", ""); }),
    "sm-05f": smDosar("d-izvoras", async (h) => { await h.click('[data-sm-tab="solicitare"]'); await h.scroll(".cab-docs"); const card = document.querySelector(".cab-doc[data-cab-doc]"); card.focus(); card.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); }),
    "sm-05g": smDosar("d-izvoras", async (h) => { await h.click('[data-sm-tab="solicitare"]'); await h.scroll(".cab-docs"); await h.click(".cab-doc:nth-child(2)"); }),
    "sm-05h": smDosar("d-izvoras", async (h) => { await h.click('[data-sm-tab="solicitare"]'); await h.scroll(".cab-docs"); const card = document.querySelector(".cab-doc:nth-child(2)"); card.focus(); card.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true })); }),
    /* US-161 tabs: Date solicitare (applicant, request data, documents, delivery, the initial fee — AC-15),
       Taxe (AC-18…20), Act (+ the service-specific fields, AC-29), Decizie (AC-31…34) */
    "sm-05j": smDosar("d-izvoras", async (h) => { await h.click('[data-sm-tab="solicitare"]'); }),
    "sm-05k": smDosar("d-izvoras", async (h) => { await h.click('[data-sm-tab="taxe"]'); }),
    "sm-05l": smDosar("d-izvoras", async (h) => { await h.click('[data-sm-tab="act"]'); }),
    "sm-05m": smDosar("d-nota", async (h) => { await h.click('[data-sm-tab="act"]'); }),
    /* Act / Decizie with the act's configured fields (2026-10-19): the shared GEAPActView.fieldsHtml sections + table */
    "sm-05n": smDosar("d-depozit-reperf", async (h) => { await h.click('[data-sm-tab="act"]'); await h.scroll(".e-permits-act-fields__records"); }),
    /* 05o a refused request inside its appeal window: the row's countdown + „Depune contestație →” (the official
       matrix) · 05p Emitere duplicat (Act) · 05q Suspendarea valabilității (Decizie) · 05r Reluarea valabilității
       (Decizie) · 05s filed by a representative whose MPower has expired since (US-161 AC-11, US-19 AC-17) */
    "sm-05o": sm(async (h) => { await smFind(h, "d-nota"); }),
    /* outcome-tag-v1: a finalized request approved tacitly (US-157) = ONE blue „Aprobat tacit” tag (demo ?tacit-dosar=) */
    "sm-05t": sm(async (h) => { await smFind(h, "d-bistro"); }, { "tacit-dosar": "d-bistro" }),
    "sm-05u": smDosar("d-bistro", null, { "tacit-dosar": "d-bistro" }),
    /* cabinet-header-v1: a VERY long service name (221 characters) in the BO header and in the list row */
    "sm-05w": smDosar("d-izvoras", null, { "titlu-lung": "d-izvoras" }),
    /* act-profile-url-v1: a request address (?view=solicitari#dosar/<id>) that matches no request = the not-found state
       (breadcrumb back to „Solicitările mele” + the library empty state) */
    "sm-05y": { ...smDosar("d-nu-exista"), ready: "[data-sm-profile-view]:not([hidden]) .e-permits-empty" },
    /* header-actions-below-v1: the same long name on a phone (≤760) with the 4-line H1 expanded („Mai puțin ⌃”); desktop
       shows the full name and no toggle, so nothing to click there */
    "sm-05x": smDosar("d-izvoras", async (h) => { await h.wait(300); if (document.querySelector("#sm-profile-title [data-name-expand-toggle]")) await h.click("#sm-profile-title [data-name-expand-toggle]"); }, { "titlu-lung": "d-izvoras" }),
    "sm-01r": sm(async (h) => { await smFind(h, "d-izvoras"); }, { "titlu-lung": "d-izvoras" }),
    "sm-05p": smDosar("d-izvoras-dup", async (h) => { await h.click('[data-sm-tab="act"]'); }),
    "sm-05q": smDosar("d-piata-susp", async (h) => { await h.click('[data-sm-tab="act"]'); }),
    "sm-05r": smDosar("d-dulce-reluare", async (h) => { await h.click('[data-sm-tab="act"]'); }),
    "sm-05s": smDosar("d-depozit-reperf", async (h) => { await h.click('[data-sm-tab="solicitare"]'); }),
    "sm-05d": { page: CAB, params: { view: "acte", act: "act-izvoras" }, ready: "[data-cab-detail] h1", run: null },
    /* Actele mele: nothing matches the search → the shared empty state + „Resetează filtrele” */
    "sm-05i": { page: CAB, params: { view: "acte" }, ready: "[data-cab-list] > *", run: async (h) => { await h.fill("[data-cab-search]", "zzz", { leave: false }); } },
    "sm-06": sm(null, { eroare: "lista" }),
    "sm-06a": sm(async (h) => { await h.fill("[data-sm-search]", "Bălți", { leave: false }); }, { eroare: "cautare" }),
    /* Notificări (minimal EVO compartment): the GEAP events with their action; an expired fee (?nota=expirata) →
       „Taxa a expirat…” on „Achitare” (US-135 AC-14); MPower expired → only the older ones, no actions */
    "nt-01": { page: CAB, params: { view: "notificari" }, ready: ".nt-item, .cab-state", run: null },
    "nt-01a": { page: CAB, params: { view: "notificari", nota: "expirata" }, ready: ".nt-item", run: async (h) => { await h.click("[data-nt-pay]"); } },
    "nt-01b": { page: CAB, params: { view: "notificari", as: "mpower-pj-lumina" }, ready: ".nt-item, .cab-state", run: null },
    "nt-01c": sm(null, { achita: "d-sud" }),
    /* 01d draft removed automatically (US-29 AC-02) · 01e suplinire sent (US-24 AC-19) · 01f suplinire term expired
       (US-24 AC-03, Feature 95770) · 01g the suspension notice with the reason + „Neconformități depistate” (US-126 AC-16) */
    "nt-01d": ntAt("draft-removed"),
    "nt-01e": ntAt("supplement-done"),
    "nt-01f": ntAt("supplement-expired"),
    "nt-01g": ntAt("info-requested"),
    "sm-07": sm(null, { as: "pj-vita-plant" }),
    "sm-07a": smDosar("d-vita-reperf", null, { as: "pj-vita-plant" }),
    "sm-07b": sm(null, { as: "mpower-pj-lumina" }),
    "sm-07c": sm(null, { as: "pj-vita-plant", eroare: "mpower" }),
    "sm-08": sm(null, { depus: "GEAP-2026-009-04521", obiect: "Cafeneaua „Luminița”, mun. Chișinău" }),
    "sm-08a": sm(null, { schita: "1", pas: "3", obiect: "Cafeneaua „Luminița”, mun. Chișinău" }),
    "sm-08b": sm(null, { depus: "GEAP-2026-009-04521", pp: "reperfectare", act: "act-izvoras", obiect: "Cafeneaua „Izvoraș”, mun. Bălți", subdiviziune: "CSP Bălți" }),

    /* ---- „Retrage cererea” (rtr-v1 → rtr-fo-v1 2026-11-26, US-413 97574; PO: the Cabinet only shows and links, every
       action happens in the Front Office). Cabinet: the red „Retrage cererea ↗” = a new-tab link to the FO flow (header,
       max-2 rule: button, or in the „⋯” at ≥ 3 / narrow; the row ⋮); the return (?retras=) = „Retrasă” + toast + Istoric;
       blocked (signing started / supus continuării din oficiu) = disabled + reason; hidden variants (draft, inactive
       service, past the limit, finished, ex officio); the MPower representative. The flow itself = rtr-fo-… below ---- */
    ...(() => {
      /* rtr-header-v1: „Retrage cererea” follows the max-2 header rule — a visible button when it fits, else in the „⋯” */
      const WD_BTN = '[data-sm-profile] [data-cab-profile-header] [data-sm-action="withdraw"]';
      const wdButton = () => [...document.querySelectorAll(WD_BTN)].find((el) => el.getClientRects().length && !el.closest(".cab-menu"));
      const more = async (h) => {
        await h.find("[data-sm-profile] [data-cab-profile-header]"); await h.wait(400);
        if (wdButton()) return;
        await h.click("[data-sm-profile] .cab-act-header__overflow [data-cab-menu-trigger]"); await h.find("#sm-header-more:not([hidden])");
      };
      const wdTarget = () => (wdButton() ? WD_BTN + ":not(.cab-menu *)" : '#sm-header-more [data-sm-action="withdraw"]');
      const back = { retras: "d-fresh", motiv: "Am renunțat la deschiderea magazinului." };
      const noMenu = async (h) => { await h.find("[data-sm-profile] [data-cab-profile-header]"); await h.wait(400); };
      return {
        "rtr-01": smDosar("d-fresh", more),
        "rtr-01a": smDosar("d-fresh", async (h) => { await more(h); await h.hover(wdTarget()); }),
        "rtr-02": smDosar("d-fresh", null, back),
        "rtr-02a": smDosar("d-fresh", async (h) => { await h.scroll("#sm-sec-istoric"); }, back),
        "rtr-02b": sm(async (h) => { await smFind(h, "d-fresh"); }, back),
        "rtr-02c": smDosar("d-sud", async (h) => { await h.click('[data-sm-tab="taxe"]'); }, { retras: "d-sud" }),
        "rtr-03": smDosar("d-fresh", more, { ["rtr-semnare"]: "d-fresh" }),
        "rtr-03a": smDosar("d-gara", async (h) => { await more(h); await h.hover(wdTarget()); }, { ["rtr-continuare"]: "d-gara" }),
        "rtr-04": smDosar("d-spicul", noMenu),
        "rtr-04a": smDosar("d-fresh", noMenu, { ["rtr-activa"]: "0" }),
        "rtr-04b": smDosar("d-fresh", noMenu, { ["rtr-limita"]: "examinare" }),
        "rtr-04c": smDosar("d-izvoras", noMenu),
        "rtr-04d": smDosar("d-fresh", noMenu, { ["rtr-oficiu"]: "d-fresh" }),
        "rtr-05": smDosar("d-vita-reperf", more, { as: "pj-vita-plant" }),
        "rtr-07": sm(smMenu("d-fresh")),
        "rtr-07a": sm(async (h) => { await smMenu("d-fresh")(h); await h.hover('#sm-menu-d-fresh [data-sm-action="withdraw"]'); }),
      };
    })(),

    /* ---- „Retragerea cererii” in the Front Office (rtr-fo-v1, US-413 97574): ?retragere=<nr>#retragere from the Cabinet
       link. 01 form (09: motiv obligatoriu · restituire — AC-10 / AC-11) · 01a required error · 01b filled · 01c service 10
       (motiv opțional · fără restituire) · 01d motiv exclus · 01e unpaid note (anulată — AC-14) · 02 Verificare și
       semnare (MSign — AC-12) · 02a MSign error · 03 Finalizare (Retrasă — AC-13…17) · 04 blocked: signing started
       (AC-05) · 04a supus continuării din oficiu (AC-09) · 04b finished (AC-06 / 07) · 04c draft (AC-03) · 04d service
       inactive (AC-02) · 04e past „Până la începerea examinării” (AC-04) · 04f ex officio (AC-08) · 05 someone else's
       request = „Acces interzis” (AC-01) · 05a unknown number · 06 the MPower representative (AC-01 / AC-17) ---- */
    ...(() => {
      const NR = { fresh: "GEAP-2026-009-04502", lab: "GEAP-2026-010-00877", sud: "GEAP-2026-009-04431", gara: "GEAP-2026-009-04310", izvoras: "GEAP-2025-009-03187", spicul: "GEAP-2026-009-04588", ana: "GEAP-2025-009-02654", vita: "GEAP-2026-009-04490" };
      const fo = (nr, run, params = {}) => ({ page: PP_FO, flow: "full", hash: "#retragere", params: { solicitant: "pj-global-trader", retragere: nr, ...params }, ready: "#fo-withdraw-title", run: async (h) => { await clearToasts(h); await h.wait(300); if (run) await run(h); } });
      const REASON = "Am renunțat la deschiderea magazinului.";
      const fill = async (h) => { await h.fill("#fo-rtr-reason", REASON, { leave: false }); };
      const next = async (h) => { await h.click("[data-fo-withdraw-next]"); await h.wait(300); };
      const toSign = async (h) => { await fill(h); await next(h); await h.find("[data-fo-withdraw-sign]"); };
      const sign = async (h) => { await toSign(h); await h.click("[data-fo-withdraw-sign]"); await h.find("[data-fo-withdraw-finish] h1"); await h.wait(300); };
      return {
        "rtr-fo-01": fo(NR.fresh),
        "rtr-fo-01a": fo(NR.fresh, next),
        "rtr-fo-01b": fo(NR.fresh, fill),
        "rtr-fo-01c": fo(NR.lab),
        "rtr-fo-01d": fo(NR.fresh, null, { ["rtr-motiv"]: "exclus" }),
        "rtr-fo-01e": fo(NR.sud),
        "rtr-fo-02": fo(NR.fresh, toSign),
        "rtr-fo-02a": fo(NR.fresh, async (h) => { await toSign(h); await h.click("[data-fo-withdraw-sign]"); await h.find("[data-fo-withdraw-status]"); await h.wait(200); }, { msign: "eroare" }),
        /* rtr-steps-v1: the stepper's done step 1 opened from „Verificare și semnare” — the typed reason is kept
           (phones: the „Pasul n din N” bar has no rows → the ← back button) */
        "rtr-fo-02b": fo(NR.fresh, async (h) => { await toSign(h); const row = document.querySelector('[data-fo-withdraw-step="form"] .e-permits-fo-stepper__row'); if (row && row.getClientRects().length) await h.click('[data-fo-withdraw-step="form"] .e-permits-fo-stepper__row'); else await h.click("[data-fo-withdraw-prev]"); await h.find("#fo-rtr-reason"); await h.wait(300); }),
        "rtr-fo-03": fo(NR.fresh, sign),
        "rtr-fo-04": fo(NR.fresh, null, { ["rtr-semnare"]: "d-fresh" }),
        "rtr-fo-04a": fo(NR.gara, null, { ["rtr-continuare"]: "d-gara" }),
        "rtr-fo-04b": fo(NR.izvoras),
        "rtr-fo-04c": fo(NR.spicul),
        "rtr-fo-04d": fo(NR.fresh, null, { ["rtr-activa"]: "0" }),
        "rtr-fo-04e": fo(NR.fresh, null, { ["rtr-limita"]: "examinare" }),
        "rtr-fo-04f": fo(NR.fresh, null, { ["rtr-oficiu"]: "d-fresh" }),
        "rtr-fo-05": fo(NR.ana),
        "rtr-fo-05a": fo("GEAP-2026-009-09999"),
        "rtr-fo-06": fo(NR.vita, null, { solicitant: "pj-vita-plant" }),
      };
    })(),

    /* ---- Contestarea deciziei (con-v1, 2026-11-26; Feature 97299 · US-418 97583; js/contestatie.js). EVO Cabinet only shows
       and links (d-nota = Bar „Nota”, refused 25 septembrie 2026, appeal term 30 days): 01 the profile alert + header
       „Depune contestație” (AC-01 / AC-02) · 01a row ⋮ · 01b „Înainte să începi” → the FO in a new tab · 01c service not
       appealable (hidden, AC-02) · 01d a POSITIVE decision listed in „Decizii contestabile” (d-izvoras-dup, AC-02) · 01e
       term expired (hidden, AC-03) · 01f / 01g an appeal in processing = info alert + blocked ⋮ item (AC-11) · 05 back from
       the FO: the new appeal dossier, the request keeps its status (toast + Istoric, AC-10). FO ?contestatie=<nr>#contestatie:
       02 form (AC-04 / AC-05) · 02a reasons required (AC-06) · 02b filled + a document (AC-07) · 03 Verificare și semnare
       (AC-08) · 03a MSign error · 04 Finalizare = the new dossier, Online (AC-09 / AC-10) · 06 someone else's request =
       „Acces interzis” (AC-01) · 06a term expired (AC-03) · 06b appeal in processing (AC-11) · 06c unknown · 06d service not
       appealable (AC-02) ---- */
    ...(() => {
      const NOTA = "GEAP-2026-009-04254";
      const settle = async (h) => { await h.find("[data-sm-profile] [data-cab-profile-header]"); await h.wait(400); };
      const fo = (nr, run, params = {}) => ({ page: PP_FO, flow: "full", hash: "#contestatie", params: { solicitant: "pj-global-trader", contestatie: nr, ...params }, ready: "#fo-appeal-title", run: async (h) => { await clearToasts(h); await h.wait(300); if (run) await run(h); } });
      const WHY = "Spațiul de producție are fluxuri separate din 1 septembrie 2026: zona de preparare a fost reamenajată, conform planului anexat și procesului-verbal de recepție.";
      const fill = async (h) => { await h.fill("#fo-con-reason", WHY, { leave: false }); };
      const upload = async (h) => {
        await h.click('[data-fo-doc-field="con-docs"] [data-fo-open-doc-modal]'); await h.wait(300);
        const tab = document.querySelector('[data-fo-doc-tab="upload"]');
        if (tab && !tab.closest("[hidden]")) { tab.click(); await h.wait(300); }
        const input = document.querySelector("[data-fo-doc-file-input]");
        const files = new DataTransfer();
        files.items.add(new File([new Uint8Array(820000)], "proces-verbal-receptie.pdf", { type: "application/pdf" }));
        input.files = files.files; input.dispatchEvent(new Event("change", { bubbles: true }));
        await h.wait(1200); await h.click("[data-fo-doc-modal-submit]:not(:disabled)"); await h.wait(500);
        document.activeElement?.blur?.();
      };
      const next = async (h) => { await h.click("[data-fo-appeal-next]"); await h.wait(300); };
      const toSign = async (h) => { await fill(h); await upload(h); await next(h); await h.find("[data-fo-appeal-sign]"); };
      const sign = async (h) => { await toSign(h); await h.click("[data-fo-appeal-sign]"); await h.find("[data-fo-appeal-finish] h1"); await h.wait(300); };
      return {
        "con-01": smDosar("d-nota", settle),
        "con-01a": sm(smMenu("d-nota")),
        "con-01b": smDosar("d-nota", async (h) => { await settle(h); await h.click('[data-sm-profile] [data-sm-action="appeal"]'); await h.find("#start-dialog.is-active"); await h.wait(300); }),
        "con-01c": smDosar("d-nota", settle, { ["con-contestabil"]: "0" }),
        "con-01d": smDosar("d-izvoras-dup", settle, { ["con-decizii"]: "aprobare,respingere", ["con-zile"]: "90" }),
        "con-01e": smDosar("d-nota", settle, { ["con-zile"]: "10" }),
        "con-01f": smDosar("d-nota", settle, { ["con-in-procesare"]: "d-nota" }),
        "con-01g": sm(async (h) => { await smMenu("d-nota")(h); await h.hover('#sm-menu-d-nota [data-sm-action="appeal"]'); }, { ["con-in-procesare"]: "d-nota" }),
        "con-05": smDosar("d-nota", settle, { contestat: "d-nota", nrc: "GEAP-2026-009-04865" }),
        "con-05a": smDosar("d-nota", async (h) => { await settle(h); await h.scroll("#sm-sec-istoric"); }, { contestat: "d-nota", nrc: "GEAP-2026-009-04865" }),
        "con-02": fo(NOTA),
        "con-02a": fo(NOTA, next),
        "con-02b": fo(NOTA, async (h) => { await fill(h); await upload(h); }),
        "con-03": fo(NOTA, toSign),
        "con-03a": fo(NOTA, async (h) => { await toSign(h); await h.click("[data-fo-appeal-sign]"); await h.find("[data-fo-appeal-status]"); await h.wait(200); }, { msign: "eroare" }),
        "con-04": fo(NOTA, sign),
        "con-06": fo("GEAP-2025-009-02654"),
        "con-06a": fo(NOTA, null, { ["con-zile"]: "10" }),
        "con-06b": fo(NOTA, null, { ["con-in-procesare"]: "d-nota" }),
        "con-06c": fo("GEAP-2026-009-09999"),
        "con-06d": fo(NOTA, null, { ["con-contestabil"]: "0" }),
      };
    })(),

    /* ---- EVO catalog (US-10): list, search, service 09, „Solicită online” per session ---- */
    "cat-01": cat(),
    "cat-01a": cat(async (h) => { await h.fill("[data-cat-search]", "sanitar", { leave: false }); }),
    "cat-01b": cat(async (h) => { await h.click('[data-cat-chip="comert"]'); }),
    "cat-01c": cat(async (h) => { await h.fill("[data-cat-search]", "pașaport", { leave: false }); }),
    "cat-02": cat(null, {}, "#serviciu/09"),
    "cat-02a": cat(null, { auth: "0" }, "#serviciu/09"),
    "cat-02b": cat(null, { as: "mpower-pj-nord-agro" }, "#serviciu/09"),
    "cat-02c": cat(null, {}, "#serviciu/23"),
    "cat-02d": cat(null, { auth: "0" }),
    /* where „Solicită online” lands: MPass (no session), S3 instance, „Ce vrei să soliciți?” */
    "cat-03": { page: PP_FO, flow: "full", ready: "[data-fo-screen='auth']:not([hidden]) h1" },
    "cat-03a": { page: PP_FO, flow: "full", hash: "#choice-authenticated", ready: "[data-fo-screen='choice']:not([hidden]) h1", delay: 1900 },
    /* requestor-scenarios-v1: the instance list with every MPower identity shown (B3) · one MPower expired (row
       unavailable + reason, ?mpower=expirata) · MPower does not answer (own identities + the US-159 AC-10 message) */
    "cat-03a1": { page: PP_FO, flow: "full", hash: "#choice-authenticated", ready: "[data-fo-screen='choice']:not([hidden]) h1", delay: 1900, run: async (h) => { await h.click("[data-fo-screen='choice'] [data-fo-role-collapse-toggle]"); await h.wait(400); } },
    "cat-03a2": { page: PP_FO, flow: "full", params: { mpower: "expirata" }, hash: "#choice-authenticated", ready: "[data-fo-screen='choice']:not([hidden]) h1", delay: 1900, run: async (h) => { await h.click("[data-fo-screen='choice'] [data-fo-role-collapse-toggle]"); await h.wait(400); await h.scroll("[data-fo-screen='choice'] .e-permits-fo-auth__role-item.is-disabled"); } },
    "cat-03a3": { page: PP_FO, flow: "full", params: { mpower: "eroare" }, hash: "#choice-authenticated", ready: "[data-fo-screen='choice']:not([hidden]) h1", delay: 1900 },
    /* Registrul actelor permisive (public RAP list): „Filtru” = the BO advanced filter
       (js/facet-filter.js) — bar of facet chips, checklist popover, applied chips, empty result */
    ...(() => {
      const RAP = "rap-evo/index.html";
      const rap = (run) => ({ page: RAP, ready: "tr[data-record-id]", run });
      /* phones (≤760, facet filter phone mode): no toolbar button, a chip opens its bottom sheet and
         „Arată N rezultate” applies it — no „Confirmă” / „Aplică filtrele” */
      const phone = () => window.matchMedia("(max-width: 760px)").matches;
      /* the end of a facet choice: phones „Arată N rezultate”; desktop = Esc closes the dropdown, the draft stays */
      const done = async (h) => {
        if (phone()) { await h.click("[data-sheet-apply]"); await h.wait(400); return; }
        await h.wait(350);
        document.querySelector(".e-permits-workplace__filter-pop:not([hidden])")?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        await h.wait(150);
      };
      /* „Aprobat tacit” = a Statut value again (AC-06; the separate chip of rap-g was taken back) */
      const tacitOn = async (h) => { await pick("status", ["Aprobat tacit"])(h); };
      const pick = (facet, values) => async (h) => {
        await ffFacet(h, facet);
        for (const value of values) await h.click(`[data-filter-option][value="${value}"]`);
        await done(h);
      };
      const open = async (h) => { if (!phone()) await h.click("[data-rap-filter-toggle]"); };
      /* RAP desktop (masterApply, 2026-11-04): the ONE „Aplică filtre” at the end of the chips row applies the draft */
      const commit = async (h) => {
        const btn = [...document.querySelectorAll("[data-filter-commit]")].find((el) => el.getClientRects().length);
        if (!phone() && btn && btn.getAttribute("aria-disabled") !== "true") { await h.click("[data-filter-commit]"); await h.wait(300); }
      };
      /* rap-search-submit-v1: typing only fills the field; the arrow submit applies it (the list re-queries) */
      const searchApply = async (h, value) => { await h.fill("[data-rap-search]", value, { leave: false }); await h.click("[data-rap-search-submit]"); await h.wait(500); };
      return {
        /* rap-s01 text typed, not applied (the list unchanged, the submit enabled) · rap-s02 applied (results filtered) */
        "rap-s01": rap(async (h) => { await h.fill("[data-rap-search]", "alcool", { leave: false }); await h.wait(400); document.querySelector(".rap-suggest")?.setAttribute("hidden", ""); }),
        "rap-s02": rap(async (h) => { await searchApply(h, "alcool"); document.querySelector(".rap-suggest")?.setAttribute("hidden", ""); }),
        "rap-01": rap(null),
        "rap-01a": rap(open),
        "rap-01b": rap(async (h) => { await open(h); await ffFacet(h, "status"); await h.click('[data-filter-option][value="Valabil"]'); }),
        "rap-01c": rap(async (h) => {
          await open(h); await pick("status", ["Valabil"])(h); await pick("denumire", ["Notificare unitate comercială"])(h);
          await pick("beneficiar", ["Persoană juridică"])(h); await commit(h);
        }),
        /* facet-popover-v2 (2026-10-22): the long-name facets — the popover hugs its longest value (270 … 440), the library
           search on top (always for Denumire act / Autoritate), diacritics-insensitive, box → value 12. 01r Denumire act open
           (focus in the search) · 01s „licenta” finds both „Licență” spellings (ț / ţ) · 01t Autoritate „agentia” (→ Agenția)
           with one value ticked · 01u nothing matches → „Niciun rezultat”. Phones: the same in the all-filters sheet section */
        "rap-01r": rap(async (h) => { await open(h); await ffFacet(h, "denumire"); await h.wait(200); }),
        "rap-01s": rap(async (h) => { await open(h); await ffFacet(h, "denumire"); await h.fill("[data-filter-search]", "licenta", { leave: false }); await h.wait(600); }),
        "rap-01t": rap(async (h) => {
          await open(h); await ffFacet(h, "autoritate");
          await h.click('[data-filter-option][value="Agenția de Mediu"]');
          await h.fill("[data-filter-search]", "agentia", { leave: false }); await h.wait(600);
        }),
        "rap-01u": rap(async (h) => { await open(h); await ffFacet(h, "autoritate"); await h.fill("[data-filter-search]", "zzz", { leave: false }); await h.wait(600); }),
        /* search results („alcool”) — Figma EVO-WEB block rap-01q */
        "rap-01q": rap(async (h) => { await searchApply(h, "alcool"); }),
        /* the list is newest first (realistic-data-v1): the company view starts from MOLDAGROTEH's act profile */
        "rap-01g": { page: RAP, params: { act: "rap-0002" }, ready: "[data-rap-profile-view]:not([hidden]) h1", run: async (h) => { await h.click("[data-rap-company-permits]"); await h.wait(400); } },
        /* company view („Vezi toate (N)”): the company card + the act counts in a separate grey card */
        "rap-01d": rap(async (h) => {
          /* the lists offer only values that still have rows (no dead ends), so the empty result comes from one filter +
             a search that matches nothing */
          await open(h); await pick("beneficiar", ["Persoană fizică"])(h); await commit(h); await searchApply(h, "zzzz");
        }),
        /* phones (≤760): the facet filter's phone mode — ONE „Filtre” pill (2026-10-20, no facet chips) →
           the all-filters sheet; 04a / 04b open it on Statut / Autoritate (search when > 7 values), 04c
           the sheet as it opens, 04d applied (count on the pill + „N rezultate · Șterge filtrele”). On desktop the same ids run the BO bar /
           popover path (desktop unchanged) */
        ...(() => {
          const sheetReady = async (h) => { await h.find('.e-permits-filter-sheet[aria-hidden="false"] .bottom-sheet__panel'); await h.wait(400); };
          const chipSheet = (facet, run) => async (h) => {
            if (!phone()) await open(h);
            await ffFacet(h, facet);
            if (run) await run(h);
          };
          return {
            "rap-04": rap(null),
            "rap-04a": rap(chipSheet("status", async (h) => { await h.click('[data-filter-option][value="Valabil"]'); })),
            "rap-04b": rap(chipSheet("autoritate", async (h) => { await h.fill("[data-filter-search]", "agen", { leave: false }); await h.wait(700); })),
            "rap-04c": rap(async (h) => {
              if (!phone()) { await open(h); return; }
              await h.click("[data-filter-all]"); await sheetReady(h);
              await h.click('[data-filter-option][data-sheet-facet="status"][value="Valabil"]');
            }),
            "rap-04d": rap(async (h) => {
              await open(h); await pick("status", ["Valabil", "Suspendat"])(h); await pick("beneficiar", ["Persoană juridică"])(h); await commit(h);
            }),
          };
        })(),
        /* US-141 (rap-filter-v1, 2026-11-04) — one state per AC, desktop = chips → popover → Confirmă → „Aplică filtre”,
           phones = „Filtre” → sheet section → „Arată N rezultate” (the same ids). f02 / f03 long lists (≥ 1 act only; 4
           registry authorities have none), -e = the RAP API list error; f07 / f08 one-ended ranges; f09 De la after Până la;
           f10 AND of three facets; f11 + search; f12 „Aplică filtre” with nothing left; f13 the trigger clicked again (chips
           stay); f14 × on one chip; f15 „Resetează filtrele” from page 3; f16 page 2 keeps the filters; f18 no result;
           f19 PF anonymised; f20 the API down on applying */
        ...(() => {
          const RAPAPI = (value, run) => ({ ...rap(run), params: { rapapi: value } });
          const day = async (h, facet, from, to) => { if (!document.querySelector(`[data-filter-date-input="${facet}"]`)) await ffFacet(h, facet); if (from) await ffDay(h, facet, "from", from); if (to) await ffDay(h, facet, "to", to); };
          const ok = done;
          const range = (facet, from, to) => async (h) => { await day(h, facet, from, to); await ok(h); };
          const three = async (h) => {
            await open(h);
            await pick("status", ["Valabil"])(h);
            await pick("autoritate", ["Agenția Națională pentru Siguranța Alimentelor"])(h);
            await range("emitere", "2024-06-01", "")(h);
            await commit(h);
          };
          /* the next page: the phone pager's „›” step, the desktop pager's next link */
          const nextPage = async (h) => { const sel = [...document.querySelectorAll('[data-pager-step="next"], .pagination__link--next')].find((el) => el.getClientRects().length); if (sel) { sel.click(); await h.wait(400); } };
          const ANSA = async (h) => { await open(h); await pick("autoritate", ["Agenția Națională pentru Siguranța Alimentelor"])(h); await commit(h); };
          return {
            "rap-f01": rap(open),
            "rap-f02": rap(async (h) => { await open(h); await ffFacet(h, "autoritate"); await h.wait(200); }),
            "rap-f02e": RAPAPI("eroare-autoritati", async (h) => { await open(h); await ffFacet(h, "autoritate"); await h.wait(200); }),
            "rap-f03": rap(async (h) => { await open(h); await ffFacet(h, "denumire"); await h.wait(200); }),
            "rap-f03e": RAPAPI("eroare-tipuri", async (h) => { await open(h); await ffFacet(h, "denumire"); await h.wait(200); }),
            "rap-f04": rap(ANSA),
            /* chip-count-v1: three authorities ticked → „Autoritate emitentă (3)” + × (no values on the chip) */
            "rap-f04b": rap(async (h) => { await open(h); await pick("autoritate", ["Agenția Națională pentru Siguranța Alimentelor", "Agenția de Mediu", "Inspectoratul General pentru Situații de Urgență"])(h); await commit(h); }),
            "rap-f05": rap(async (h) => { await open(h); await pick("denumire", ["Permis de folosință specială a apei"])(h); await commit(h); }),
            "rap-f06": rap(async (h) => { await open(h); await ffFacet(h, "status"); await h.wait(200); }),
            /* rap-g: „Aprobare tacită” = its own on/off chip (phones: the checkbox row in its sheet section) */
            "rap-f06a": rap(async (h) => { await open(h); await tacitOn(h); await commit(h); }),
            "rap-f07": rap(async (h) => { await open(h); await range("emitere", "2026-01-01", "")(h); await commit(h); }),
            "rap-f07a": rap(async (h) => { await open(h); await day(h, "emitere", "2026-01-01", ""); }),
            "rap-f08": rap(async (h) => { await open(h); await range("expirare", "", "2027-12-31")(h); await commit(h); }),
            /* desktop: the error shows as soon as the second date is entered (live), nothing is applied; phones: on „Arată” */
            "rap-f09": rap(async (h) => { await open(h); await day(h, "emitere", "2026-05-10", "2026-03-01"); if (phone()) await h.click("[data-sheet-apply]"); await h.wait(300); }),
            "rap-f10": rap(three),
            "rap-f11": rap(async (h) => { await searchApply(h, "notificare"); await open(h); await pick("status", ["Valabil"])(h); await commit(h); }),
            "rap-f12": rap(async (h) => {
              await open(h); await pick("status", ["Valabil"])(h); await commit(h);
              await pick("status", ["Valabil"])(h); /* untick it: nothing left → the full list, no error */
              await commit(h);
            }),
            "rap-f13": rap(async (h) => { await three(h); if (!phone()) { await h.click("[data-rap-filter-toggle]"); await h.wait(200); } }),
            /* AC-14: × on the Statut chip removes that filter, the other two stay */
            "rap-f14": rap(async (h) => {
              await three(h);
              await h.click('[data-filter-facet-clear="status"]'); await h.wait(300);
            }),
            /* selected-first-v1: the Autoritate list reopened with 3 ticked — the ticked ones on top, a divider, the rest */
            "rap-f04c": rap(async (h) => {
              await open(h); await pick("autoritate", ["Agenția Națională pentru Siguranța Alimentelor", "Agenția de Mediu", "Inspectoratul General pentru Situații de Urgență"])(h); await commit(h);
              if (phone()) { await h.click('[data-rap-filters] [data-filter-facet="autoritate"]'); await h.wait(400); return; }
              await h.click('[data-filter-facet="autoritate"]'); await h.wait(200);
            }),
            "rap-f15": rap(async (h) => {
              await open(h); await pick("status", ["Valabil"])(h); await range("emitere", "2024-01-01", "")(h); await commit(h);
              await nextPage(h); await nextPage(h);
              await h.click("[data-rap-filters] [data-filter-clear-all]"); await h.wait(300);
            }),
            "rap-f16": rap(async (h) => { await ANSA(h); await nextPage(h); }),
            /* „Data emiterii” popover with both dates filled (desktop: wide enough for two full date fields) · both date
               facets applied = two chips „Emis: …” + „Expiră până la …” · „Mai multe” open (Tip beneficiar, Subdiviziune) · a
               value applied from „Mai multe” (its chip joins the row) */
            "rap-f07b": rap(async (h) => { await open(h); await day(h, "emitere", "2026-01-01", "2026-06-30"); }),
            "rap-f07c": rap(async (h) => { await open(h); await range("emitere", "2024-01-01", "2024-12-31")(h); await range("expirare", "", "2029-12-31")(h); await commit(h); }),
            "rap-fm": rap(async (h) => { await open(h); if (!phone()) await h.click("[data-filter-more]"); else { await h.click("[data-filter-all]"); await h.wait(400); } }),
            "rap-fm1": rap(async (h) => { await open(h); await pick("beneficiar", ["Persoană juridică"])(h); await commit(h); }),
            /* search suggestions (rap-suggest-v1): „chis” → Acte / Companii / Adrese groups · ↓ highlights the first ·
               an address picked → „Adresă: …” chip + × · nothing matches → „Nicio potrivire” */
            "rap-fs1": rap(async (h) => { await h.fill("[data-rap-search]", "chis", { leave: false }); await h.wait(600); }),
            "rap-fs1a": rap(async (h) => { await h.fill("[data-rap-search]", "farm", { leave: false }); await h.wait(600); }),
            "rap-fs2": rap(async (h) => {
              await h.fill("[data-rap-search]", "bălți", { leave: false }); await h.wait(600);
              await h.click('.rap-suggest [data-rap-suggest-i]:not(.is-disabled):last-of-type'); await h.wait(400);
            }),
            "rap-fs3": rap(async (h) => { await h.fill("[data-rap-search]", "zzqx", { leave: false }); await h.wait(600); }),
            /* masterApply button slot: f17 changes pending (Statut + Autoritate ticked, results unchanged) → „Aplică filtre”;
               f17a applied, nothing pending → grey „Resetează”; f01 nothing applied → no button */
            "rap-f17": rap(async (h) => { await open(h); await pick("status", ["Valabil"])(h); await pick("autoritate", ["Agenția de Mediu"])(h); }),
            "rap-f17a": rap(async (h) => { await open(h); await pick("status", ["Valabil"])(h); await pick("autoritate", ["Agenția de Mediu"])(h); await commit(h); }),
            /* rap-g (Alexandru's RAP comments + user review): g01 applied chip groups (EVO-WEB 22622:26715: [chip label +
               count, tooltip = the values][round ×]) · g02 cascade: an authority ticked, „Mai multe” open (Subdiviziune,
               Serviciu live there) · g03 Subdiviziune = only that authority's subdivisions · g04 Serviciu narrowed by the
               authority · g05 Statut „Aprobat tacit” · g06 search „agenția mediului” (word stems) · g07 suggestions with
               „Autorități” · g08 an authority picked from them · g09 Adresă popover (Raion → Localitate → Stradă) on Bălți ·
               g10 the address applied („Bălți, str. …”) · g11 a popover open, then the page scrolled: it follows its chip */
            "rap-g01": rap(async (h) => { await open(h); await pick("autoritate", ["Agenția Națională pentru Siguranța Alimentelor", "Agenția de Mediu"])(h); await pick("status", ["Valabil"])(h); await commit(h); }),
            "rap-g02": rap(async (h) => { await open(h); await pick("autoritate", ["Agenția Națională pentru Sănătate Publică"])(h); if (phone()) { await h.click("[data-filter-all]"); await h.wait(400); } else await h.click("[data-filter-more]"); await h.wait(200); }),
            "rap-g03": rap(async (h) => { await open(h); await pick("autoritate", ["Agenția Națională pentru Sănătate Publică"])(h); await ffFacet(h, "subdiviziune"); await h.wait(300); }),
            "rap-g04": rap(async (h) => { await open(h); await pick("autoritate", ["Inspectoratul General pentru Situații de Urgență"])(h); await ffFacet(h, "serviciu"); await h.wait(300); }),
            "rap-g05": rap(async (h) => { await open(h); await tacitOn(h); await commit(h); }),
            "rap-g06": rap(async (h) => { await searchApply(h, "agenția mediului"); document.querySelector(".rap-suggest")?.setAttribute("hidden", ""); }),
            "rap-g07": rap(async (h) => { await h.fill("[data-rap-search]", "agenția mediului", { leave: false }); await h.wait(600); }),
            "rap-g08": rap(async (h) => {
              await h.fill("[data-rap-search]", "agenția mediului", { leave: false }); await h.wait(600);
              await h.click('.rap-suggest [data-rap-suggest-i="0"]'); await h.wait(400);
            }),
            "rap-g09": rap(async (h) => {
              await open(h); await ffFacet(h, "adresa");
              await h.click('[data-filter-path-pick][value="mun. Bălți"]'); await h.wait(200);
              await h.click('[data-filter-path-pick][value="Bălți"]'); await h.wait(200);
            }),
            "rap-g10": rap(async (h) => {
              await open(h); await ffFacet(h, "adresa");
              await h.click('[data-filter-path-pick][value="mun. Bălți"]'); await h.wait(150);
              await h.click('[data-filter-path-pick][value="Bălți"]'); await h.wait(150);
              await h.click('[data-filter-path-pick][value="str. Independenței"]'); await h.wait(150);
              await done(h); await commit(h);
            }),
            "rap-g11": rap(async (h) => { await open(h); await ffFacet(h, "autoritate"); await h.wait(200); window.scrollBy(0, 120); await h.wait(300); }),
            /* smart search by act name: „licență alcool” → the „Acte” group (Denumire act values) · g13 one picked → its chip */
            "rap-g12": rap(async (h) => { await h.fill("[data-rap-search]", "licență alcool", { leave: false }); await h.wait(600); }),
            "rap-g13": rap(async (h) => {
              await h.fill("[data-rap-search]", "licență alcool", { leave: false }); await h.wait(600);
              await h.click('.rap-suggest [data-rap-suggest-i="0"]'); await h.wait(400);
            }),
            /* phones: quick-return toolbar — scrolled down (bar hidden), then up a little: the search row back, stuck on top */
            "rap-g14": rap(async (h) => {
              window.scrollTo(0, 200); await h.wait(250); window.scrollTo(0, 420); await h.wait(250);
              window.scrollTo(0, 330); await h.wait(450);
            }),
            /* rap-h (2026-11-05, PO + tester comments): h01 the search finds a value the service publishes in RAP („bere”) ·
               h02 an Autoritate ticked → the „Subdiviziune” chip appears right after it (no authority: under „Mai multe”) ·
               h03 / h04 the date picker of „Data expirării” (De la): the YEAR list / the MONTH list open (dp-select-v1: ‹ [Noi ⌄] [2026 ⌄] ›, no drill-up) */
            "rap-h01": rap(async (h) => { await h.fill("[data-rap-search]", "bere", { leave: false }); await h.wait(600); document.querySelector(".rap-suggest")?.setAttribute("hidden", ""); }),
            "rap-h02": rap(async (h) => { await open(h); await pick("autoritate", ["Agenția Națională pentru Sănătate Publică"])(h); await h.wait(200); }),
            /* h05: the date field formats while typing — „0411” → „04/11/” (the „/” comes by itself; 04112031 → 04/11/2031) */
            /* filters applied, nothing pending: „Resetează” = a grey filter chip with × (user 2026-11-05) */
            "rap-h06": rap(async (h) => { await open(h); await pick("autoritate", ["Agenția Națională pentru Sănătate Publică"])(h); await h.wait(200); await h.click("[data-filter-commit]"); await h.wait(300); }),
            /* h07: Adresă at the street level, 2 streets ticked (several streets of one locality — multiLeaf) · h08: applied → „Bălți · 2 străzi” */
            ...(() => {
              const streets = async (h) => {
                await open(h); await ffFacet(h, "adresa");
                await h.click('[data-filter-path-pick][value="mun. Bălți"]'); await h.wait(150);
                await h.click('[data-filter-path-pick][value="Bălți"]'); await h.wait(150);
                const boxes = [...document.querySelectorAll("[data-filter-path-street]")].filter((b) => b.offsetParent);
                for (const box of boxes.slice(0, 2)) { await h.click(`[data-filter-path-street][value="${box.value}"]`); await h.wait(100); }
              };
              return {
                "rap-h07": rap(async (h) => { await streets(h); await h.wait(200); }),
                "rap-h08": rap(async (h) => { await streets(h); await done(h); await commit(h); })
              };
            })(),
            "rap-h05": rap(async (h) => { await open(h); await ffFacet(h, "expirare"); await h.fill('[data-filter-date-input="expirare"][data-filter-date-part="from"]', "0411", { leave: false }); await h.wait(250); }),
            ...(() => {
              const calendar = (kind) => rap(async (h) => {
                await open(h); await ffFacet(h, "expirare");
                await h.click("[data-filter-range] .js-date-picker-toggle"); await h.wait(250);
                await h.click(`.date-picker-panel:not([hidden]) [data-dp-select="${kind}"] .date-picker__select-trigger`); await h.wait(200);
              });
              return { "rap-h03": calendar("year"), "rap-h04": calendar("month") };
            })(),
            /* rap-load-v1 (2026-11-06): the simulated server wait, frozen (?rapdelay=hold) — h09 „Aplică filtre” (desktop; on a phone
               the sheet's „Arată N rezultate”, the sheet stays open with the loading button) · h10 a search · h11 „Resetează” */
            "rap-h09": { ...rap(async (h) => { await open(h); await pick("autoritate", ["Agenția Națională pentru Sănătate Publică"])(h); if (!phone()) { await h.click("[data-filter-commit]"); } await h.wait(250); }), params: { rapdelay: "hold" } },
            "rap-h10": { ...rap(async (h) => { await h.fill("[data-rap-search]", "bere", { leave: false }); await h.click("[data-rap-search-submit]"); await h.wait(450); document.querySelector(".rap-suggest")?.setAttribute("hidden", ""); }), params: { rapdelay: "hold" } },
            "rap-h11": rap(async (h) => {
              await open(h); await pick("autoritate", ["Agenția Națională pentru Sănătate Publică"])(h); await h.wait(200); await commit(h);
              const url = new URL(window.location.href); url.searchParams.set("rapdelay", "hold"); window.history.replaceState(window.history.state, "", url);
              await h.click("[data-filter-clear-all]"); await h.wait(250);
            }),
            /* h12: phone sheet / desktop popover reopened on a facet with 2 values applied — ticked first, the separator after them */
            "rap-h12": rap(async (h) => {
              await open(h); await ffFacet(h, "autoritate");
              const values = [...document.querySelectorAll('[data-filter-option]')].filter((el) => el.offsetParent).slice(0, 2).map((el) => el.value);
              for (const value of values) await h.click(`[data-filter-option][value="${value}"]`);
              await done(h); await commit(h);
              if (phone()) { await h.click('[data-filter-facet="autoritate"]'); await h.wait(500); } else { await ffFacet(h, "autoritate"); await h.wait(300); }
            }),
            "rap-f18": rap(async (h) => { await open(h); await range("emitere", "2030-01-01", "")(h); await commit(h); }),
            "rap-f19": rap(async (h) => { await open(h); await pick("beneficiar", ["Persoană fizică"])(h); await commit(h); }),
            "rap-f20": RAPAPI("eroare-filtrare", async (h) => { await open(h); await pick("status", ["Valabil"])(h); await commit(h); })
          };
        })(),
        /* a very long act name (Figma comment A. 1968942771): one line + ellipsis, the full name in the
           shared tooltip on hover · a tacitly approved act: only the blue „Aprobare tacită” badge in Statut */
        "rap-01e": rap(async (h) => { await h.scroll('tr[data-record-id="rap-0015"]'); await h.hover('tr[data-record-id="rap-0015"] .rap-act-link'); await h.wait(300); }),
        "rap-01f": rap(async (h) => { await h.hover('tr[data-record-id="rap-0001"] .status-tag--brand'); }),
        /* US-141: „Aprobat tacit” as a value of the Statut facet (acts with Aprobare tacită = true) */
        "rap-01h": rap(async (h) => {
          await open(h); await tacitOn(h); await commit(h);
        }),
        /* the shared EVO header (evo-header-v1, Figma Components 912:18991 / 1210:5257): menus open. Desktop: Servicii ⌄
           (≤1100 „Meniu ⌄”) mega menu; phones: ☰ → the full-screen menu (State=Active) */
        "rap-01m": rap(async (h) => { await evoMenu(h); }),
        /* desktop: the „Pentru afacerea ta” tab; phones: „Pentru tine” expanded */
        "rap-01n": rap(async (h) => {
          await evoMenu(h);
          if (evoPhone()) await h.click('.evo-header__panel [data-evo-panel-group]');
          else await h.click('.evo-header__mega [data-evo-mega-tab="pj"]');
        }),
        /* desktop: „Evenimente de viață” (Disabled) hovered → „În curând”; phones: the language menu of the open ☰ */
        "rap-01o": rap(async (h) => {
          if (evoPhone()) { await evoMenu(h); await h.click(".evo-header__panel [data-evo-lang-trigger]"); return; }
          if (window.matchMedia("(max-width: 1100px)").matches) { await evoMenu(h); return; }
          await h.focus(".evo-header__soon .evo-header__nav-item"); await h.wait(200);
        }),
        /* act profile (?act=): BO page header, sections over grey cards, Small status tags */
        "rap-02": { page: RAP, params: { act: "rap-0002" }, ready: "[data-rap-profile-view]:not([hidden]) h1" },
        "rap-02a": { page: RAP, params: { act: "rap-0001" }, ready: "[data-rap-profile-view]:not([hidden]) h1" },
        /* US-162 AC-17: Suspendat — header „Suspendat până la”, details „Data suspendării actului
           permisiv” + „Suspendat până la data de” (rap-02b); Retras — „Retras la” + „Data retragerii
           actului permisiv” (rap-02h) */
        "rap-02b": { page: RAP, params: { act: "rap-0003" }, ready: "[data-rap-profile-view]:not([hidden]) h1" },
        "rap-02h": { page: RAP, params: { act: "rap-0005" }, ready: "[data-rap-profile-view]:not([hidden]) h1" },
        /* US-142 AC-16: unknown act (act-profile-url-v1: the breadcrumb back to the registry + the library empty state
           „Actul permisiv nu a fost găsit”; every profile is ?act=<record id>) */
        "rap-02c": { page: RAP, params: { act: "rap-9999" }, ready: "[data-rap-profile-view]:not([hidden]) .e-permits-empty" },
        /* the long ozone-substances act (title wraps); tacit approval: tag next to Stare + the
           „Aprobare tacită” row above „Data eliberării” */
        "rap-02d": { page: RAP, params: { act: "rap-0015" }, ready: "[data-rap-profile-view]:not([hidden]) h1" },
        /* name-expand-align-v1: the same long name on a phone (≤760) with the 4-line H1 expanded — „Mai puțin ⌃” on its own
           line under the full name, where „Mai mult ⌄” was (rap-02d = collapsed); desktop shows the full name, no toggle */
        "rap-02x": { page: RAP, params: { act: "rap-0015" }, ready: "[data-rap-profile-view]:not([hidden]) h1", run: async (h) => { await h.wait(300); if (document.querySelector("[data-rap-profile-view] h1 [data-name-expand-toggle]")) await h.click("[data-rap-profile-view] h1 [data-name-expand-toggle]"); } },
        "rap-02g": { page: RAP, params: { act: "rap-0001" }, ready: "[data-rap-profile-view]:not([hidden]) h1", run: async (h) => { await h.scroll("#rap-details-title"); } },
        /* „Vizualizare act” (US-162 AC-12, Figma 20607:34846): the data modal — Date generale +
           Câmpuri specifice actului + note; footer „Descarcă” = the act's raw data as CSV.
           2026-10-27: RAP has NO MDocs A4 — the former A4 states rap-03a…f, k, l, s, t, u were retired (Suspendat / Retras / PF /
           long-name cases live on in the data states rap-03m/n/o/g/h); the A4 stays in Cabinet (pp-01m/n/o/z, mdoc-15) */
        ...(() => {
          const data = (act, run, params = {}) => ({
            page: RAP, params: { act, ...params }, ready: "[data-rap-profile-view]:not([hidden]) h1",
            run: async (h) => { await h.click("[data-rap-view-document]"); await h.find("[data-rap-act-data].is-active .e-permits-dosar-profil__card"); await h.wait(250); if (run) await run(h); }
          });
          return {
            "rap-03": data("rap-0002"),
            /* long act name: clamped + „Mai mult” (collapsed) / the whole name (expanded) */
            "rap-03g": data("rap-0015"),
            "rap-03h": data("rap-0015", async (h) => { await h.click("[data-rap-act-data] [data-rap-clamp-toggle]"); }),
            /* 30 service-configured fields in 3 form sections (2026-10-19: one BO section per group): the first
               group has 12 → first 8 + „Arată toate câmpurile (12)” / all */
            "rap-03i": data("rap-0016", async (h) => { await h.scroll("[data-rap-act-data] [data-act-fields-more]"); }),
            "rap-03j": data("rap-0016", async (h) => { await h.click("[data-rap-act-data] [data-act-fields-more]"); await h.scroll("[data-rap-act-data] .e-permits-dosar-profil__section-title", "Genul de activitate"); }),
            /* tacit approval + PF beneficiary in the data modal */
            "rap-03m": data("rap-0001"),
            /* US-162 AC-17 in the data modal: Suspendat (suspension dates) / Retras (withdrawal date) */
            "rap-03n": data("rap-0003"),
            "rap-03o": data("rap-0005"),
            /* configured act fields — groups + tables (2026-10-19, Figma comment 20607:34846), the ozone act:
               3 groups (Date despre operațiune · Destinatar / furnizor · Substanțe și echipamente), a list value,
               „Substanțe autorizate” 12 rows (first 5 + „Arată toate (12)”), „Echipamente” 3 rows */
            "rap-03q": data("rap-0015", async (h) => { await h.scroll("[data-rap-act-data] .e-permits-act-fields__records"); }),
            "rap-03r": data("rap-0015", async (h) => { await h.click("[data-rap-act-data] .e-permits-act-fields__records [data-act-fields-more]"); await h.scroll("[data-rap-act-data] .e-permits-act-fields__records"); }),
            /* records-v1 (default since 2026-10-27, no switch): grids as records (key-value only); rap-03v = scrolled to them, -w = every record expanded; side-by-side
               preview page = rap-evo/act-records-preview.html */
            "rap-03v": data("rap-0015", async (h) => { await h.scroll("[data-rap-act-data] .e-permits-act-fields__records"); }),
            "rap-03w": data("rap-0015", async (h) => { await h.click("[data-rap-act-data] .e-permits-act-fields__records [data-act-fields-more]"); await h.scroll("[data-rap-act-data] .e-permits-act-fields__records"); }),
            /* docked-v1 (2026-10-27): ≥ 1024 the data dialog is a right-docked panel over the visible act page (no scrim); the
               same states at 1440 show the page behind; -a = scrolled body (hairline), -b = a short act */
            "rap-03x": data("rap-0015"),
            "rap-03xa": data("rap-0015", async (h) => { await h.scroll("[data-rap-act-data] .e-permits-act-fields__records"); }),
            "rap-03xb": data("rap-0002")
          };
        })()
      };
    })(),
    "cat-03b": ppIntent(),
    /* EVO → service hand-over (user rule 2026-10-13): signed in to EVO, „Solicită online” carries
       the cabinet instance (?as → ?solicitant) — no instance choice, the request opens as it */
    "cat-02e": cat(null, { as: "mpower-pf-vrabie" }, "#serviciu/09"),
    "cat-02f": cat(null, { as: "pf-anastasia" }, "#serviciu/09"),
    "cat-04": foReq(1, { solicitant: "mpower-pf-vrabie" }, async (h) => { await h.find("[data-fo-step-panel='1'] .e-permits-fo-form__roles", "Vrabie Gheorghe"); }),
    "cat-04a": foReq(1, { solicitant: "mpower-pj-nord-agro" }, async (h) => { await h.find("[data-fo-step-panel='1'] .e-permits-fo-form__roles", "Nord Agro Market"); }),
    "cat-04b": { ...ppIntent(async (h) => { await h.find("[data-fo-screen='intent']:not([hidden])", "Cojocaru"); }), params: { solicitant: "pf-anastasia" } },

    "pp-10": ppFo("reperfectare", "act-izvoras", 1),
    "pp-10a": ppFo("reperfectare", "act-izvoras", 2),
    "pp-10b": ppFo("reperfectare", "act-izvoras", 2, async (h) => { await ppReason("Alte")(h); await h.click("[data-fo-step-panel='2'] [data-fo-next]"); }),
    "pp-10c": ppFo("reperfectare", "act-izvoras", 3),
    /* 2026-10-20: the previous act opens the FO document viewer (#fo-certificate-modal) with „Descarcă”; since
       doc-name-open-v1 the trigger is the card's NAME (the lone „👁 Detalii” is gone) */
    "pp-10c1": ppFo("reperfectare", "act-izvoras", 3, async (h) => { await h.click("[data-fo-pp-prev-act-open]"); await h.wait(400); }),
    "pp-10d": ppFo("reperfectare", "act-izvoras", 4),
    "pp-10e": ppFo("reperfectare", "act-izvoras", 5),
    "pp-10f": ppFo("reperfectare", "act-izvoras", 7),
    "pp-10g": ppFo("reperfectare", "act-salon-pf", 1),
    "pp-11": ppFo("reperfectare", "act-depozit-10", 2),
    "pp-12": ppFo("prelungire", "act-depozit-10", 2),
    "pp-12a": ppFo("prelungire", "act-depozit-10", 7),
    "pp-13": ppFo("duplicat", "act-depozit-10", 2, ppReason("Pierdere")),
    "pp-13a": ppFo("duplicat", "act-depozit-10", 2, async (h) => { await h.click("[data-fo-step-panel='2'] [data-fo-next]"); }),
    "pp-13b": ppFo("duplicat", "act-depozit-10", 3),
    "pp-14": ppFo("retragere", "act-izvoras", 2, ppReason("Alte")),
    "pp-14a": ppFo("retragere", "act-piata-mare", 1),
    "pp-14b": ppFo("retragere", "act-izvoras", 7),
    "pp-15": ppFo("suspendare", "act-licenta-demo", 2),
    "pp-15a": ppFo("suspendare", "act-licenta-demo", 2, async (h) => { await h.click("[data-fo-step-panel='2'] [data-fo-next]"); }),
    "pp-16": ppFo("reluare", "act-licenta-susp", 2),
    "pp-16a": ppFo("reluare", "act-licenta-susp", 7),
    /* US-55 AC-09/10: Anulare (DEMO service) — Detalii solicitare (reason) and the finish screen */
    "pp-17": ppFo("anulare", "act-licenta-susp", 2),
    "pp-17a": ppFo("anulare", "act-licenta-demo", 7),
    /* long name in the header — expand on click (2026-10-19, js/name-expand.js): the 144-character
       service name of act-depozit-10 is one line + „Mai mult” (pp-18), expanded in place with
       „Mai puțin” (pp-18a), expanded and scrolled — the sticky phone progress stays under the
       grown header (pp-18b); a short name has no affordance (pp-18c) */
    "pp-18": ppFo("reperfectare", "act-depozit-10", 2, async (h) => { await h.find(".e-permits-fo-auth__service-title-row [data-name-expand-toggle]"); }),
    "pp-18a": ppFo("reperfectare", "act-depozit-10", 2, async (h) => { await h.find(".e-permits-fo-auth__service-title-row [data-name-expand-toggle]"); await h.wait(600); await h.click(".e-permits-fo-auth__service-title-row [data-name-expand-toggle]"); await h.find(".e-permits-fo-auth__service-title-row [data-name-expand-toggle][aria-expanded='true']"); }),
    "pp-18b": ppFo("reperfectare", "act-depozit-10", 2, async (h) => { await h.find(".e-permits-fo-auth__service-title-row [data-name-expand-toggle]"); await h.wait(600); await h.click(".e-permits-fo-auth__service-title-row [data-name-expand-toggle]"); await h.scroll("[data-fo-step-panel='2'] .e-permits-fo-field", "Raionul"); }),
    "pp-18c": ppFo("reperfectare", "act-izvoras", 2, async (h) => { await h.find(".e-permits-fo-auth__service-title-row h1 > span.e-permits-name-expand"); }),

    /* ---- eKYC back office (ek-, js/ekyc.js, 2026-10-13) ----
       login on bo-login.html?product=ekyc; the console = ?flow=ekyc; ?ek= gol | eroare |
       incarcare | incheiata are the data demos (empty / API error / loading / ended meanwhile) */
    /* the flow picker (first page) with the „EVO eKYC · Back office” item */
    "ek-00": { page: "e-permits-acte-permisive.html", ready: "[data-flow-home] h1", run: async (h) => { await h.hover('a[href="bo-login.html?product=ekyc"]'); } },
    "ek-01": ekLogin(),
    "ek-01a": ekLogin({ view: "redirecting" }),
    "ek-01b": ekLogin({ view: "processing" }),
    "ek-01c": ekLogin({ mpass: "ok", as: "fara-cont" }),
    "ek-01d": ekLogin({ ended: "expired" }),
    "ek-01e": ekLogin({ ended: "logout" }),
    "ek-01f": ekLogin({ view: "unavailable" }),
    "ek-02": ek("#ek-dashboard"),
    "ek-02a": ek("#ek-dashboard", null, { as: "ekyc-operator" }),
    "ek-02b": ek("#ek-dashboard", null, { as: "ekyc-supervisor" }),
    "ek-02c": ek("#ek-dashboard", null, { as: "ekyc-auditor" }),
    "ek-02d": ek("#ek-dashboard", async (h) => { await h.click("[data-user-menu] .e-permits-shell__user-trigger"); }),
    /* collapsed menu (desktop; ≤960px the sidebar has no collapse) */
    "ek-02e": ek("#ek-dashboard", async (h) => { const toggle = [...document.querySelectorAll("[data-shell-toggle]")].find((el) => el.getClientRects().length); toggle?.click(); await h.wait(450); }),
    /* the „ecran în pregătire” placeholder is gone (batch 3 built every item); ek-02f = Clienți */
    "ek-02f": ekList("#ek-clients"),
    "ek-03": ek("#ek-dashboard", async (h) => { await h.click('[data-ekyc-period="7z"]'); }),
    "ek-03a": ek("#ek-dashboard", async (h) => { await h.click('[data-ekyc-period="30z"]'); await h.choose('[data-ekyc-dash-filter="client"]', "maib-app"); }),
    "ek-03b": ek("#ek-dashboard", async (h) => { await h.click('[data-ekyc-period="1h"]'); await h.choose('[data-ekyc-dash-filter="client"]', "asito-online"); }),
    "ek-03c": ek("#ek-dashboard", null, { params: { ek: "eroare" }, ready: ".e-permits-ekyc-page .e-permits-empty" }),
    "ek-03d": ek("#ek-dashboard", null, { params: { ek: "incarcare" }, ready: ".e-permits-ekyc-page .e-permits-empty" }),
    "ek-03e": ek("#ek-dashboard", async (h) => { await h.click("[data-ekyc-dismiss]"); }),
    /* Alerte active (2026-10-13): stack of tinted cards + peek layers, „Arată toate” modal, empty */
    "ek-03f": ek("#ek-dashboard", async (h) => { await h.click("[data-ekyc-alerts-all]"); }),
    "ek-03g": ek("#ek-dashboard", async (h) => { await h.click("[data-ekyc-alerts-all]"); await h.click("#case-action-modal [data-ekyc-dismiss]"); }),
    "ek-03h": ek("#ek-dashboard", null, { params: { ek: "fara-alerte" } }),
    /* Alerte active redesign (2026-10-14): hover look (× in the time's place), keyboard focus on
       the card-link, one card per severity, a role without the target screens, and the landing of
       each alert kind after a click on its card */
    "ek-03i": ek("#ek-dashboard", async (h) => { (await h.find('#ekyc-alerts [data-ekyc-alert="al-1"]')).setAttribute("data-demo-hover", ""); await h.wait(300); }),
    "ek-03j": ek("#ek-dashboard", async (h) => { await h.click("[data-ekyc-alerts-all]"); }, { params: { ek: "trei-severitati" } }),
    "ek-03k": ek("#ek-dashboard", async (h) => { await h.focus('#ekyc-alerts [data-ekyc-alert="al-1"] .e-permits-ekyc-alert__title'); }),
    "ek-03l": ek("#ek-dashboard", async (h) => { await h.click("[data-ekyc-alerts-all]"); }, { as: "ekyc-operator" }),
    "ek-03m": ek("#ek-dashboard", async (h) => { await h.click('#ekyc-alerts [data-ekyc-alert-go="al-1"] .e-permits-ekyc-alert__text'); await h.find('tr[data-workplace-row="prv-vonage"]'); }),
    "ek-03n": ek("#ek-dashboard", async (h) => { await h.click("[data-ekyc-alerts-all]"); await h.click('#case-action-modal [data-ekyc-alert-go="al-3"] .e-permits-ekyc-alert__title'); await h.find('[data-registry-kind="ekyc-history"] tr[data-workplace-row]'); }),
    "ek-03o": ek("#ek-dashboard", async (h) => { await h.click("[data-ekyc-alerts-all]"); await h.click('#case-action-modal [data-ekyc-alert-go="al-4"] .e-permits-ekyc-alert__title'); await h.find('[data-ekcfg-tab="pasi"][aria-selected="true"]'); }),
    "ek-03p": ek("#ek-dashboard", async (h) => { await h.click("[data-ekyc-alerts-all]"); await h.click('#case-action-modal [data-ekyc-alert-go="al-5"] .e-permits-ekyc-alert__title'); await h.find('[data-registry-kind="ekyc-sdk"] tr[data-workplace-row]'); }),
    "ek-03q": ek("#ek-dashboard", async (h) => { await h.click("[data-ekyc-alerts-all]"); await h.click('#case-action-modal [data-ekyc-alert-go="al-6"] .e-permits-ekyc-alert__title'); await h.find('tr[data-workplace-row="KYC-47073"]'); }, { as: "ekyc-supervisor" }),
    "ek-03r": ek("#ek-dashboard", async (h) => { await h.click("[data-ekyc-alerts-all]"); await h.click('#case-action-modal [data-ekyc-alert-go="al-6"] .e-permits-ekyc-alert__title'); await h.find('[data-registry-kind="ekyc-review"] tr[data-workplace-row], [data-registry-kind="ekyc-review"] .e-permits-empty'); }, { as: "ekyc-operator" }),
    "ek-03s": ek("#ek-dashboard", async (h) => { await h.click("[data-ekyc-alerts-all]"); await h.click('#case-action-modal [data-ekyc-alert-go="al-7"] .e-permits-ekyc-alert__title'); await h.find('[data-ekcfg-tab="general"][aria-selected="true"]'); }),
    "ek-04": ekList("#ek-active"),
    "ek-04a": ekList("#ek-active", async (h) => { await h.click('[data-workplace-tab="În revizie manuală"]'); }),
    "ek-04b": ekList("#ek-active", ekFilterOpen),
    "ek-04c": ekList("#ek-active", ekFacet("client")),
    "ek-04c1": ekList("#ek-active", async (h) => { await ekFacet("client")(h); await h.fill("[data-filter-search]", "zzz", { leave: false }); }),
    "ek-04d": ekList("#ek-active", async (h) => { await ekPick("client", [0])(h); await ekCommit(h); }),
    /* the filter trigger chip with a two-digit badge (filter-chip-v1): 12 values (8 clients + 4 statuses), bar closed (desktop) */
    "ek-04o": ekList("#ek-active", async (h) => { await ekPick("client", [0, 1, 2, 3, 4, 5, 6, 7])(h); await ekPick("statut", [0, 1, 2, 3])(h); await ekCommit(h); if (!ekPhone()) { await h.click("[data-workplace-filter-toggle]"); document.activeElement?.blur(); } }),
    /* 2026-10-19 — the BO Dosare filter on eKYC (desktop + phone sheets): Statut popover with tags
       (multi-select), two facets applied, a draft not applied yet, all filters / „Mai multe”, no results */
    "ek-04j": ekList("#ek-active", ekFacet("statut")),
    "ek-04k": ekList("#ek-active", async (h) => { await ekPick("statut", ["În revizie manuală", "Așteaptă furnizorul"])(h); await ekPick("nivel", ["Substanțial"])(h); await ekCommit(h); }),
    "ek-04l": ekList("#ek-active", async (h) => { await ekFacet("statut")(h); await ekTick(h, ["În revizie manuală"]); if (!ekPhone()) await h.click("[data-filter-confirm]"); }),
    "ek-04m": ekList("#ek-active", async (h) => { if (ekPhone()) { await h.click("[data-filter-all]"); await h.wait(400); return; } await ekFilterOpen(h); await h.click("[data-filter-more]"); }),
    "ek-04n": ek("#ek-active", async (h) => { await ekPick("client", ["Asito Online"])(h); await ekCommit(h); await h.fill("[data-workplace-search]", "zzzz", { leave: false }); await h.wait(500); }, { ready: "tr[data-workplace-row]" }),
    "ek-04e": ekList("#ek-active", async (h) => { await h.fill("[data-workplace-search]", "Orange", { leave: false }); }),
    "ek-04f": ekList("#ek-active", async (h) => { await h.fill("[data-workplace-search]", "xyzq", { leave: false }); }),
    "ek-04g": ek("#ek-active", null, { params: { ek: "gol" }, ready: ".e-permits-empty-cell" }),
    "ek-04h": ek("#ek-active", null, { params: { ek: "eroare" }, ready: ".e-permits-empty-cell" }),
    "ek-04i": ek("#ek-active", null, { params: { ek: "incarcare" }, ready: ".e-permits-empty-cell" }),
    "ek-05": ekSes("KYC-48192"),
    "ek-05a": ekSes("KYC-48192", "pasi"),
    "ek-05b": ekSes("KYC-48192", "dispozitiv"),
    "ek-05c": ekSes("KYC-48192", "jurnal"),
    "ek-05d": ekSes("KYC-48205"),
    "ek-05e": ekSes("KYC-48213", "pasi"),
    "ek-05f": ekSes("KYC-48220"),
    "ek-05g": ekSes("KYC-48225"),
    "ek-05h": ekSes("KYC-48211", "dispozitiv"),
    "ek-05i": ek("#ek-active", async (h) => { await h.nth("[data-ekyc-open]", 0); }, { params: { ek: "incheiata" }, ready: "tr[data-workplace-row]" }),
    "ek-05j": ekSes("KYC-00000"),
    "ek-05k": ek("#sesiune/KYC-48192/general", null, { params: { ek: "incarcare" }, ready: ".e-permits-dosar-profil .e-permits-empty" }),
    "ek-06": ekList("#ek-history"),
    "ek-06a": ekList("#ek-history", async (h) => { await h.click('[data-workplace-tab="Respins"]'); }),
    "ek-06b": ekList("#ek-history", ekFacet("perioada")),
    "ek-06c": ekList("#ek-history", ekFacet("decizie")),
    "ek-06d": ekList("#ek-history", async (h) => { await h.click("[data-workplace-export]"); }),
    /* 06b = the Perioadă date range popover (presets + Interval personalizat, 2026-10-20) · 06g = Decizie + Perioadă
       „Ultimele 30 de zile” applied */
    "ek-06g": ekList("#ek-history", async (h) => { await ekPick("decizie", ["Respins"])(h); await ffDate("[data-workplace-filter-toggle]", "perioada", { preset: "30z", commit: false })(h); await ekCommit(h); }),
    "ek-06e": ek("#ek-history", null, { params: { ek: "gol" }, ready: ".e-permits-empty-cell" }),
    "ek-06f": ek("#ek-history", null, { params: { ek: "eroare" }, ready: ".e-permits-empty-cell" }),
    "ek-07": ekSes("KYC-47325"),
    "ek-07a": ekSes("KYC-47325", "scor"),
    "ek-07b": ekSes("KYC-47325", "pasi"),
    "ek-07c": ekSes("KYC-47325", "dispozitiv"),
    "ek-07d": ekSes("KYC-47325", "jurnal"),
    "ek-07e": ekSes("KYC-47118"),
    "ek-07f": ekSes("KYC-47118", "scor"),
    "ek-07g": ekSes("KYC-47088", "scor"),
    "ek-07h": ekSes("KYC-46998"),
    "ek-07i": ekSes("KYC-47052"),
    "ek-07j": ekSes("KYC-47292", "dispozitiv"),

    /* ---- eKYC batch 2: revizie manuală (EPIC-06) ---- */
    /* Operator (revizie): his queue, the review screen per tab, take, decide */
    "ek-08": ekQueue(EK_OP, "#ek-review"),
    "ek-08a": ekQueue(EK_OP, "#ek-review", async (h) => { await h.click('[data-workplace-tab="Alocată"]'); }),
    "ek-08b": ekQueue(EK_OP, "#ek-review", ekFacet("statut")),
    "ek-08c": ekAs(EK_OP, "#ek-review", null, { params: { ek: "gol" }, ready: ".e-permits-empty-cell" }),
    "ek-08d": ekRev(EK_OP, "KYC-47073"),
    "ek-09": ekRev(EK_OP, "KYC-48220"),
    "ek-09a": ekRev(EK_OP, "KYC-48220", "revizie", async (h) => { await h.click("[data-ekyc-take]"); }),
    "ek-09b": ekRev(EK_OP, "KYC-48220", "revizie", async (h) => { await h.click("[data-ekyc-take]"); await h.click("[data-service-confirm-ok]"); }),
    "ek-09c": ekRev(EK_OP, "KYC-48221"),
    "ek-09d": ekRev(EK_OP, "KYC-48221", "dovezi"),
    "ek-09e": ekRev(EK_OP, "KYC-48221", "dovezi", async (h) => { await h.nth("[data-ekyc-evidence]", 0); await h.click('[data-ekyc-zoom="in"]'); await h.click('[data-ekyc-zoom="in"]'); await h.click("[data-ekyc-rotate]"); }),
    "ek-09f": ekRev(EK_OP, "KYC-48221", "dovezi", async (h) => { await h.click("[data-ekyc-evidence][aria-label^='Redă']"); await h.click('[data-ekyc-frame="next"]'); }),
    "ek-09g": ekRev(EK_OP, "KYC-48221", "surse"),
    "ek-09h": ekRev(EK_OP, "KYC-48222", "surse"),
    "ek-09i": ekRev(EK_OP, "KYC-48222", "surse", async (h) => { await h.click("[data-ekyc-rsp-retry]"); }),
    "ek-09j": ekRev(EK_OP, "KYC-48221", "pasi"),
    "ek-09k": ekRev(EK_OP, "KYC-48221", "jurnal"),
    "ek-10": ekRev(EK_OP, "KYC-48221", "revizie", async (h) => { await h.click('[data-ekyc-decide="Acceptat"]'); }),
    "ek-10a": ekRev(EK_OP, "KYC-48221", "revizie", ekDecide("Respins")),
    "ek-10b": ekRev(EK_OP, "KYC-48221", "revizie", ekDecide("Respins", "face-mismatch", "Selfie diferit.")),
    "ek-10c": ekRev(EK_OP, "KYC-48221", "revizie", ekDecide("Acceptat", "match-rsp", "Fotografia din document și selfie-ul corespund; adresa diferă doar prin mutarea recentă, confirmată în RSP.")),
    "ek-10d": ekRev(EK_OP, "KYC-47085"),
    "ek-10e": ekRev(EK_OP, "KYC-47085", "revizie", async (h) => { await h.click('[data-ekyc-retry-notify="client"]'); }),
    /* multi-operator (US-06-08): independent votes, majority */
    "ek-11": ekRev(EK_OP, "KYC-47076"),
    "ek-11a": ekRev(EK_OP, "KYC-47076", "revizie", ekDecide("Acceptat", "manual-face", "Am comparat manual selfie-ul cu fotografia din cip; trăsăturile corespund, iar contestația clientului este întemeiată.")),
    "ek-11b": ekRev(EK_SUP, "KYC-47082"),
    /* Supervizor: the whole queue, (re)allocation, notifications */
    "ek-12": ekQueue(EK_SUP, "#ek-review-all"),
    "ek-12a": ekQueue(EK_SUP, "#ek-review-all", async (h) => { await h.click('[data-workplace-tab="Nealocată"]'); }),
    "ek-12b": ekQueue(EK_SUP, "#ek-review-all", async (h) => { await h.click('[data-workplace-tab="multi"]'); }),
    "ek-12c": ekQueue(EK_SUP, "#ek-review-all", async (h) => { await h.click('[data-workplace-tab="Nealocată"]'); await h.nth("[data-ekyc-assign]", 0); }),
    "ek-12d": ekRev(EK_SUP, "KYC-47073", "revizie", async (h) => { await h.click("[data-ekyc-assign]"); await h.click('[data-ekyc-assign-mode="manual"]'); await h.click("[data-ekyc-assign-submit]"); }),
    "ek-12e": ekRev(EK_SUP, "KYC-47073", "revizie", async (h) => { await h.click("[data-ekyc-assign]"); await h.click('[data-ekyc-assign-mode="manual"]'); await h.choose('[data-ekyc-field="operator"]', "Ana Grosu"); await h.fill("#ekyc-f-text", "Termen depășit; Mihai Rotaru este ocupat cu o contestație."); await h.click("[data-ekyc-assign-submit]"); }),
    "ek-12f": ekRev(EK_SUP, "KYC-47079"),
    "ek-12g": ekRev(EK_SUP, "KYC-47079", "revizie", async (h) => { await h.click('[data-ekyc-retry-notify="applicant"]'); }),
    "ek-12h": ekRev(EK_SUP, "KYC-47070"),

    /* ---- eKYC batch 2: audit (EPIC-07) — Auditor ---- */
    "ek-13": ekQueue(EK_AUD, "#ek-history"),
    "ek-13a": ekQueue(EK_AUD, "#ek-history", ekFacet("scorBand")),
    "ek-13b": ekQueue(EK_AUD, "#ek-history", async (h) => { await h.fill("[data-workplace-search]", "Rusu", { leave: false }); }),
    "ek-14": ekAud("KYC-47088"),
    "ek-14a": ekAud("KYC-47088", "dovezi"),
    "ek-14b": ekAud("KYC-47088", "dovezi", async (h) => { await h.click("[data-ekyc-access-request]"); }),
    "ek-14c": ekAud("KYC-47088", "dovezi", async (h) => { await h.click("[data-ekyc-access-request]"); await h.click("[data-ekyc-access-submit]"); }),
    "ek-14d": ekAud("KYC-47088", "dovezi", async (h) => { await h.click("[data-ekyc-access-request]"); await h.choose('[data-ekyc-field="reason"]', "Contestație"); await h.fill("#ekyc-f-ref", "CONT-2026-114"); await h.click("[data-ekyc-access-submit]"); }),
    "ek-14e": ekAud("KYC-47088", "dovezi", async (h) => { await h.click("[data-ekyc-access-request]"); await h.choose('[data-ekyc-field="reason"]', "Contestație"); await h.click("[data-ekyc-access-submit]"); await h.click('[data-ekyc-tab="acces"]'); }),
    "ek-14f": ekAud("KYC-47082", "revizie"),
    "ek-14g": ekAud("KYC-47082", "scor"),
    "ek-14h": ekAud("KYC-47130", "surse"),
    "ek-15": ekAs(EK_AUD, "#ek-reports"),
    "ek-15a": ekAs(EK_AUD, "#ek-reports", async (h) => { await h.click(".e-permits-ekyc-export [data-stack-menu-trigger]"); }),
    "ek-15b": ekAs(EK_AUD, "#ek-reports", null, { params: { ek: "gol" } }),
    "ek-15c": ekAs(EK_AUD, "#ek-reports", null, { params: { ek: "eroare" }, ready: ".e-permits-ekyc-page .e-permits-empty" }),
    "ek-15d": ek("#ek-reports", async (h) => { await h.click('[data-ekyc-period="30z"]'); }),
    "ek-16": ekQueue(EK_AUD, "#ek-access-log"),
    "ek-16a": ekQueue(EK_AUD, "#ek-access-log", async (h) => { await h.click('[data-workplace-tab="dovezi"]'); }),
    "ek-16b": ekAs(EK_AUD, "#ek-access-log", null, { params: { ek: "gol" }, ready: ".e-permits-empty-cell" }),

    /* ---- eKYC batch 3: Configurare + Administrare (Administrator platformă) ----
       ?ek= gol | eroare | incarcare (lists, details) · sesiuni-eroare (user sessions table) ·
       sectiune-eroare (steps / rules section) · test-lent (connection test stays running) ·
       eroare-stergere (generic delete error, distinct from the 409) */
    /* Utilizatori (US-UI-13) */
    "ek-20": ekList("#ek-users"),
    "ek-20a": ekList("#ek-users", async (h) => { await h.click('[data-workplace-tab="Blocat"]'); }),
    "ek-20b": ekList("#ek-users", ekFacet("roluri")),
    "ek-20c": ekList("#ek-users", async (h) => { await h.fill("[data-workplace-search]", "xyzq", { leave: false }); }),
    "ek-20d": ek("#ek-users", null, { params: { ek: "gol" }, ready: ".e-permits-empty-cell" }),
    "ek-20e": ek("#ek-users", null, { params: { ek: "eroare" }, ready: ".e-permits-empty-cell" }),
    "ek-20f": ek("#ek-users", null, { params: { ek: "incarcare" }, ready: ".e-permits-empty-cell" }),
    "ek-20g": ekList("#ek-users", ekRow("user-suspend", "usr-06")),
    "ek-21": ekDet("#ek-utilizator/usr-06/general"),
    "ek-21a": ekDet("#ek-utilizator/usr-02/sesiuni"),
    "ek-21b": ekDet("#ek-utilizator/usr-02/sesiuni", async (h) => { await h.click('[data-ekcfg="session-revoke"]'); }),
    "ek-21c": ekDet("#ek-utilizator/usr-06/general", async (h) => { await h.click('[data-ekcfg="user-suspend"]'); }),
    "ek-21d": ekDet("#ek-utilizator/usr-06/general", async (h) => { await h.click('[data-ekcfg="user-suspend"]'); await h.click("[data-service-confirm-ok]"); }),
    "ek-21e": ekDet("#ek-utilizator/usr-10/general"),
    "ek-21f": ekDet("#ek-utilizator/usr-10/general", async (h) => { await h.click('[data-ekcfg="user-reactivate"]'); }),
    "ek-21g": ekDet("#ek-utilizator/usr-01/sesiuni"),
    "ek-21h": ekDet("#ek-utilizator/usr-01/general", async (h) => { await h.hover('[data-ekcfg="user-suspend"]'); }),
    "ek-21i": ekDet("#ek-utilizator/usr-11/sesiuni"),
    "ek-21j": ekDet("#ek-utilizator/usr-02/sesiuni", null, { params: { ek: "sesiuni-eroare" } }),
    "ek-21k": ekDet("#ek-utilizator/usr-03/sesiuni", async (h) => { await h.click('[data-ekcfg="user-revoke-all"]'); }),
    "ek-21l": ekDet("#ek-utilizator/usr-03/jurnal"),
    "ek-21m": ek("#ek-utilizator/usr-06/general", null, { params: { ek: "incarcare" }, ready: ".e-permits-dosar-profil .e-permits-empty" }),
    /* Clienți (US-UI-07) */
    "ek-22": ekList("#ek-clients"),
    "ek-22a": ekList("#ek-clients", async (h) => { await h.click('[data-workplace-tab="off"]'); }),
    "ek-22b": ekList("#ek-clients", ekFacet("organizatie")),
    "ek-22c": ek("#ek-clients", null, { params: { ek: "gol" }, ready: ".e-permits-empty-cell" }),
    "ek-22d": ek("#ek-clients", null, { params: { ek: "eroare" }, ready: ".e-permits-empty-cell" }),
    "ek-22e": ek("#ek-clients", null, { params: { ek: "incarcare" }, ready: ".e-permits-empty-cell" }),
    /* multi-value tag cell: one line, „+N” with every value in the tooltip (focus shows it at once) */
    "ek-22f": ekList("#ek-clients", async (h) => { const el = await h.focus('tr[data-workplace-row="maib-app"] [data-tag-more]:not([hidden])'); el.dispatchEvent(new FocusEvent("focusin", { bubbles: true })); await h.wait(300); }),
    "ek-23": ekDet("#ek-client/maib-app/configuratie"),
    "ek-23a": ekDet("#ek-client/maib-app/jurnal"),
    "ek-23b": ekDet("#ek-client/maib-app/configuratie", async (h) => { await h.click('[data-ekcfg="client-toggle"]'); }),
    "ek-23c": ekDet("#ek-client/moldtelecom-myaccount/configuratie"),
    "ek-24": ekList("#ek-clients", async (h) => { await h.click("[data-workplace-add-product]"); await h.find("[data-ekcfg-page]"); }),
    "ek-24a": ekPage("#ek-client-nou", async (h) => { await h.click("[data-ekcfg-submit]"); }),
    "ek-24b": ekPage("#ek-client-nou", async (h) => {
      await h.choose('[data-ekcfg-field="orgId"]', "org-moldtelecom");
      await h.fill("#ekcfg-name", "Moldtelecom MyAccount 2");
      await h.fill("#ekcfg-clientId", "maib-app");
      await h.fill("#ekcfg-mpassClientId", "3f9c41e8-52d1-4a6b-9e0f-1c2d3e4f5a6b");
      await h.fill("#ekcfg-redirectUris-0", "https://my.moldtelecom.md/ekyc/callback");
      await h.click('[data-ekcfg-check="useCases"][value="TELCO_SIM_SUBSTANTIAL"]');
      await h.choose('[data-ekcfg-field="scoringId"]', "scr-01");
      await h.click("[data-ekcfg-submit]");
    }),
    "ek-24c": ekPage("#ek-client-nou", async (h) => {
      await h.choose('[data-ekcfg-field="orgId"]', "org-moldtelecom");
      await h.fill("#ekcfg-name", "Moldtelecom MyAccount 2");
      await h.fill("#ekcfg-clientId", "moldtelecom-myaccount-2");
      await h.fill("#ekcfg-mpassClientId", "3f9c41e8-52d1-4a6b-9e0f-1c2d3e4f5a6b");
      await h.fill("#ekcfg-redirectUris-0", "https://my.moldtelecom.md/ekyc/callback");
      await h.fill("#ekcfg-scopes", "ekyc.result"); await h.click('[data-ekcfg-chip-add="scopes"]');
      await h.click('[data-ekcfg-check="useCases"][value="TELCO_SIM_SUBSTANTIAL"]');
      await h.choose('[data-ekcfg-field="scoringId"]', "scr-01");
      await h.click("[data-ekcfg-submit]");
    }),
    "ek-24d": ekDet("#ek-client/maib-app/configuratie", async (h) => { await h.click('.e-permits-page-header [data-ekcfg="client-edit"]'); await h.find("[data-ekcfg-page]"); await h.click('[data-ekcfg-item-add="ipWhitelist"]'); await h.fill("#ekcfg-ipWhitelist-1", "185.181.228.300"); }),
    "ek-24e": ekPage("#ek-client/maib-app/editeaza", async (h) => { await h.click('[data-ekcfg-item-add="ipWhitelist"]'); await h.fill("#ekcfg-ipWhitelist-1", "185.181.228.300"); await h.click('[data-ekcfg-chip-remove="scopes"][data-value="openid"]'); await h.click("[data-ekcfg-submit]"); }),
    "ek-24f": ekPage("#ek-client/maib-app/editeaza", async (h) => { await h.fill("#ekcfg-maxSessions", "250"); await h.click("[data-ekcfg-submit]"); }),
    "ek-24g": ekPage("#ek-client/maib-app/editeaza", async (h) => { await h.fill("#ekcfg-maxSessions", "250"); await h.click("[data-ekcfg-page-cancel]"); }),
    "ek-24h": ekPage("#ek-client/maib-app/editeaza", async (h) => { await h.fill("#ekcfg-maxSessions", "250"); await h.click('[data-profile-changes="ekyc-form"]'); }),
    /* Cazuri de utilizare (US-UI-08) */
    "ek-25": ekList("#ek-use-cases"),
    "ek-25a": ekList("#ek-use-cases", async (h) => { await h.click('[data-workplace-tab="off"]'); }),
    "ek-25b": ek("#ek-use-cases", null, { params: { ek: "gol" }, ready: ".e-permits-empty-cell" }),
    "ek-25c": ekList("#ek-use-cases", async (h) => { await h.click("[data-workplace-add-product]"); }),
    "ek-25d": ekList("#ek-use-cases", async (h) => { await h.click("[data-workplace-add-product]"); await h.fill("#ekcfg-name", "Onboarding bancar"); await h.fill("#ekcfg-code", "BANK_ONBOARDING_HIGH"); await h.click("[data-ekcfg-submit]"); }),
    "ek-25e": ekList("#ek-use-cases", async (h) => { await h.click("[data-workplace-add-product]"); await h.fill("#ekcfg-name", "Deschidere cont de plăți"); await h.fill("#ekcfg-code", "PAYMENT_ACCOUNT_SUBST"); await h.choose('[data-ekcfg-field="ial"]', "Substanțial"); await h.click("[data-ekcfg-submit]"); }),
    "ek-26": ekDet("#ek-caz/BANK_ONBOARDING_HIGH/pasi"),
    "ek-26a": ekDet("#ek-caz/BANK_ONBOARDING_HIGH/pasi", async (h) => { await h.click('[data-ekcfg="step-edit"][data-id="BANK_ONBOARDING_HIGH|bank_onboarding_high-s4"]'); }),
    "ek-26b": ekDet("#ek-caz/BANK_ONBOARDING_HIGH/pasi", async (h) => { await h.click('[data-ekcfg="step-edit"][data-id="BANK_ONBOARDING_HIGH|bank_onboarding_high-s4"]'); await h.choose('[data-ekcfg-field="provider"]', "prv-innovatrics"); }),
    "ek-26c": ekDet("#ek-caz/BANK_ONBOARDING_HIGH/pasi", async (h) => { await h.click('[data-ekcfg="step-down"][data-id="BANK_ONBOARDING_HIGH|bank_onboarding_high-s3"]'); }),
    "ek-26d": ekDet("#ek-caz/BANK_ONBOARDING_HIGH/pasi", async (h) => { await h.click('[data-ekcfg-step="bank_onboarding_high-s2"] [data-stack-menu-trigger]'); await h.click('[data-ekcfg="step-delete"][data-id="BANK_ONBOARDING_HIGH|bank_onboarding_high-s2"]'); }),
    "ek-26e": ekDet("#ek-caz/BANK_ONBOARDING_HIGH/veto"),
    "ek-26f": ekDet("#ek-caz/BANK_ONBOARDING_HIGH/veto", async (h) => { await h.click('[data-ekcfg="veto-new"]'); await h.fill("#ekcfg-name", "Document deteriorat"); await h.fill("#ekcfg-condition", "document este deteriorat"); await h.click("[data-ekcfg-submit]"); }),
    "ek-26g": ekDet("#ek-caz/BANK_ONBOARDING_HIGH/versiuni"),
    "ek-26h": ekDet("#ek-caz/BANK_ONBOARDING_HIGH/pasi", async (h) => { await h.click('[data-ekcfg="step-down"][data-id="BANK_ONBOARDING_HIGH|bank_onboarding_high-s3"]'); await h.click('[data-ekcfg-tab="versiuni"]'); await h.click("#ekyc-panel [data-stack-menu-trigger]"); await h.click('[data-ekcfg="uc-revert"]'); }),
    "ek-26i": ekDet("#ek-caz/BANK_ONBOARDING_HIGH/pasi", async (h) => { await h.click('.e-permits-page-header [data-ekcfg="uc-toggle"]'); }),
    "ek-26j": ekDet("#ek-caz/PENSION_CONFIRM_SUBST/pasi"),
    "ek-26k": ekDet("#ek-caz/PENSION_CONFIRM_SUBST/pasi", async (h) => { await h.click('.e-permits-page-header [data-ekcfg="uc-toggle"]'); }),
    "ek-26l": ekDet("#ek-caz/KYC_REFRESH_LOW/veto"),
    "ek-26m": ekDet("#ek-caz/BANK_ONBOARDING_HIGH/pasi", async (h) => { await h.click('.e-permits-page-header [data-ekcfg="uc-edit"]'); }),
    "ek-26n": ekDet("#ek-caz/BANK_ONBOARDING_HIGH/pasi", null, { params: { ek: "sectiune-eroare" } }),
    "ek-26o": ekDet("#ek-caz/PENSION_CONFIRM_SUBST/pasi", async (h) => { await h.click('.e-permits-dosar-profil__panel [data-ekcfg="step-new"]'); }),
    /* Parametri platformă (US-UI-11) */
    "ek-27": ekList("#ek-parameters"),
    "ek-27a": ekList("#ek-parameters", ekFacet("categorie")),
    "ek-27b": ekList("#ek-parameters", async (h) => { await h.fill("[data-workplace-search]", "xyzq", { leave: false }); }),
    "ek-27c": ek("#ek-parameters", null, { params: { ek: "gol" }, ready: ".e-permits-empty-cell" }),
    "ek-27d": ek("#ek-parameters", null, { params: { ek: "incarcare" }, ready: ".e-permits-empty-cell" }),
    "ek-27e": ek("#ek-parameters", null, { params: { ek: "eroare" }, ready: ".e-permits-empty-cell" }),
    "ek-27f": ekList("#ek-parameters", async (h) => { await h.fill("[data-workplace-search]", "session", { leave: false }); await h.click('[data-ekcfg="param-edit"][data-id="session.ttlMinutes"]'); }),
    "ek-27g": ekList("#ek-parameters", async (h) => { await h.click('[data-ekcfg="param-edit"][data-id="features.webFallback"]'); }),
    "ek-27h": ekList("#ek-parameters", async (h) => { await h.click('[data-ekcfg="param-edit"][data-id="alerts.channels"]'); await h.fill("#ekcfg-value", "{\"email\": [\"noc@egov.md\"], \"mnotify\": true,}"); await h.click("[data-ekcfg-submit]"); }),
    "ek-27i": ekList("#ek-parameters", async (h) => { await h.click("[data-workplace-add-product]"); await h.fill("#ekcfg-key", "session.ttlMinutes"); await h.choose('[data-ekcfg-field="type"]', "string"); await h.click("[data-ekcfg-submit]"); }),
    "ek-27j": ekList("#ek-parameters", async (h) => { await h.click("[data-workplace-add-product]"); await h.choose('[data-ekcfg-field="type"]', "json"); }),
    "ek-27k": ekList("#ek-parameters", ekRow("param-delete", "limits.maxUploadMb")),
    /* Configurări scoring (US-UI-10) */
    "ek-28": ekList("#ek-scoring"),
    "ek-28a": ekDet("#ek-scoring/scr-02/reguli"),
    "ek-28b": ekDet("#ek-scoring/scr-03/reguli"),
    "ek-28c": ekDet("#ek-scoring/scr-02/reguli", async (h) => { await h.click('.e-permits-page-header [data-ekcfg="scoring-edit"]'); }),
    "ek-28d": ekDet("#ek-scoring/scr-02/reguli", async (h) => { await h.click('.e-permits-page-header [data-ekcfg="scoring-edit"]'); await h.fill("#ekcfg-reject", "0,90"); }),
    "ek-28e": ekDet("#ek-scoring/scr-02/reguli", async (h) => { await h.click('[data-ekcfg="rule-new"]'); }),
    "ek-28f": ekDet("#ek-scoring/scr-02/reguli", async (h) => { await h.click('[data-ekcfg="rule-new"]'); await h.fill("#ekcfg-value", "1,5"); await h.click("[data-ekcfg-submit]"); }),
    "ek-28g": ekDet("#ek-scoring/scr-02/reguli", async (h) => { await h.click('.e-permits-page-header [data-ekcfg="scoring-toggle"]'); }),
    "ek-28h": ek("#ek-scoring", null, { params: { ek: "gol" }, ready: ".e-permits-empty-cell" }),
    "ek-28i": ekDet("#ek-scoring/scr-02/reguli", null, { params: { ek: "sectiune-eroare" } }),
    /* Furnizori de verificare (US-UI-09) */
    "ek-29": ekList("#ek-providers"),
    "ek-29a": ek("#ek-providers", async (h) => { await h.click('[data-ekcfg="provider-test"][data-id="prv-iproov"]'); }, { params: { ek: "test-lent" }, ready: "tr[data-workplace-row]" }),
    "ek-29b": ekList("#ek-providers", async (h) => { await h.click('[data-ekcfg="provider-test"][data-id="prv-iproov"]'); await h.find("#case-action-modal.is-active .e-permits-callout"); }),
    "ek-29c": ekList("#ek-providers", async (h) => { await h.click('[data-ekcfg="provider-test"][data-id="prv-vonage"]'); await h.find("#case-action-modal.is-active .e-permits-callout"); }),
    "ek-29d": ekList("#ek-providers", ekRow("provider-toggle", "prv-facetec")),
    "ek-29e": ekPage("#ek-furnizor/prv-facetec/editeaza"),
    "ek-29f": ekPage("#ek-furnizor/prv-facetec/editeaza", async (h) => { await h.click("[data-ekcfg-secret-replace]"); await h.fill("#ekcfg-secret", "fx_live_8f2c41d0a9"); }),
    "ek-29g": ekList("#ek-providers", async (h) => { await h.click("[data-workplace-add-product]"); await h.find("[data-ekcfg-page]"); await h.fill("#ekcfg-endpoint", "api.furnizor.md"); await h.fill("#ekcfg-timeoutMs", "500"); await h.click("[data-ekcfg-submit]"); }),
    "ek-29h": ekPage("#ek-furnizor/prv-facetec/editeaza", async (h) => { await h.click("[data-ekcfg-test-form]"); await h.find("#case-action-modal.is-active .e-permits-callout"); }),
    "ek-29i": ek("#ek-providers", null, { params: { ek: "gol" }, ready: ".e-permits-empty-cell" }),
    "ek-29j": ekPage("#ek-furnizor/prv-facetec/editeaza", async (h) => { await h.hover('[data-ekcfg-wrap="cbThreshold"] .e-permits-ekcfg-tip'); }),
    /* Organizații (US-UI-06) */
    "ek-30": ekList("#ek-organizations"),
    "ek-30a": ekList("#ek-organizations", async (h) => { await h.click("[data-workplace-add-product]"); }),
    "ek-30b": ekList("#ek-organizations", async (h) => { await h.click("[data-workplace-add-product]"); await h.fill("#ekcfg-name", "Moldova Gaz SA"); await h.fill("#ekcfg-idno", "10026000"); await h.fill("#ekcfg-contactEmail", "contact@moldovagaz"); await h.click("[data-ekcfg-submit]"); }),
    "ek-30c": ekList("#ek-organizations", ekRow("org-delete", "org-microinvest")),
    "ek-30d": ekList("#ek-organizations", async (h) => { await ekRow("org-delete", "org-maib")(h); await h.click("[data-service-confirm-ok]"); }),
    "ek-30e": ekList("#ek-organizations", async (h) => { await ekRow("org-delete", "org-cnas")(h); await h.click("[data-service-confirm-ok]"); }, { params: { ek: "eroare-stergere" } }),
    "ek-30f": ek("#ek-organizations", null, { params: { ek: "gol" }, ready: ".e-permits-empty-cell" }),
    "ek-30g": ekList("#ek-organizations", async (h) => { await h.click('[data-ekcfg="org-edit"][data-id="org-orange"]'); }),
    /* Versiuni SDK (US-UI-12) */
    "ek-31": ekList("#ek-sdk"),
    "ek-31a": ekList("#ek-sdk", async (h) => { await h.click("[data-workplace-add-product]"); }),
    "ek-31b": ekList("#ek-sdk", async (h) => { await h.click("[data-workplace-add-product]"); await h.fill("#ekcfg-version", "4.2.1"); await h.choose('[data-ekcfg-field="platform"]', "iOS"); await h.click("[data-ekcfg-submit]"); }),
    "ek-31c": ekList("#ek-sdk", async (h) => { await h.click('[data-ekcfg="sdk-edit"][data-id="sdk-ios-420"]'); }),
    "ek-31d": ekList("#ek-sdk", ekRow("sdk-delete", "sdk-android-385")),
    "ek-31e": ekList("#ek-sdk", async (h) => { await h.click('[data-workplace-tab="off"]'); }),
    "ek-31f": ek("#ek-sdk", null, { params: { ek: "gol" }, ready: ".e-permits-empty-cell" }),
    /* 2026-10-21 (pd-tags-v1) · a supported version's row ⋮ open: „Retrage din suport” + the red „Șterge” */
    "ek-31m": ekList("#ek-sdk", async (h) => {
      /* the table is wider than the screen: scroll it sideways to the ⋮ first, as a person does */
      const t = await h.find('tr[data-workplace-row="sdk-ios-420"] [data-stack-menu-trigger]'); t.scrollIntoView({ block: "center", inline: "end" }); await h.wait(200);
      await h.click('tr[data-workplace-row="sdk-ios-420"] [data-stack-menu-trigger]'); await h.find('[data-ekcfg="sdk-support"][data-id="sdk-ios-420"]');
    }),
    /* Certificate root CA (US-05-09-B) */
    "ek-32": ekList("#ek-trusted-cas"),
    "ek-32a": ekDet("#ek-certificat/ca-age-mtls-g2/general"),
    "ek-32b": ekDet("#ek-certificat/ca-age-mtls-g1/general"),
    "ek-32c": ekList("#ek-trusted-cas", async (h) => { await h.click("[data-workplace-add-product]"); }),
    "ek-32d": ekList("#ek-trusted-cas", ekCert("BNM-Partner-Root-CA-2026.pem")),
    "ek-32e": ekList("#ek-trusted-cas", ekCert("stisc-test-expirat.crt")),
    "ek-32f": ekList("#ek-trusted-cas", ekCert("digicert-global-root-g2.cer")),
    "ek-32g": ekList("#ek-trusted-cas", async (h) => { await ekCert("BNM-Partner-Root-CA-2026.pem")(h); await h.click("[data-ekcfg-submit]"); }),
    "ek-32h": ekDet("#ek-certificat/ca-age-mtls-g2/general", async (h) => { await h.click('.e-permits-page-header [data-ekcfg="ca-finish"]'); }),
    "ek-32i": ekDet("#ek-certificat/ca-maib-partner/general", async (h) => { await h.click('.e-permits-page-header [data-ekcfg="ca-rotate"]'); }),
    "ek-32j": ekDet("#ek-certificat/ca-maib-partner/general", async (h) => { await h.click('.e-permits-page-header [data-ekcfg="ca-toggle"]'); }),
    "ek-32k": ek("#ek-trusted-cas", null, { params: { ek: "gol" }, ready: ".e-permits-empty-cell" }),
    "ek-32l": ekDet("#ek-certificat/ca-age-mtls-g2/jurnal"),

    /* ---- Ghișeu — depunerea cererilor la ghișeu în BackOffice (Feature 95768, js/ghiseu.js, 2026-10-15) ----
       Specialist ghișeu (CSP Chișinău): Dosare noi (US-241), the wizard #ghiseu/nou · #ghiseu/<id>/<step>
       (US-233…238), drafts (US-239/240). Demo switches as params: mconnect=0, mdocs=0, msign / olograf /
       cert = 0|1, msignerr=1, taxa=incompleta, depunere=eroare, certerr=1, gol=1, registru=asteptare. */
    ...ghDemoStates(),

    /* ---- Din oficiu — Inițierea dosarelor în BackOffice din inițiativa autorității (Feature 95769, js/ghiseu.js mode
       „oficiu”, 2026-10-26): ofc-01 «Dosare inițiate din oficiu» (US-249) · 02 the act search + ⋮ (US-242) · 03 Date
       titular (US-243) · 04 Detalii serviciu + decizia (US-244) · 05 Acte necesare · 06 Verificare (US-245) · 07 Livrare ·
       08 confirmare (US-246) · 09 schița: reluare, salvare, ⋮, eliminare (US-247/248) · ofc-01h / 02f no rights */
    ...ofcDemoStates(),

    /* ---- Notificări — the BO header bell opens the notifications drawer (notif-drawer-v1, 2026-10-29, js/notif-drawer.js):
       notif-01 Toate (read + unread, din oficiu warnings included) · 02 Necitite · 03 after «Încarcă mai multe» · 04 empty ·
       05 phone reference (scrolled to «Mai vechi»; every state is also captured at 375) */
    ...notifDemoStates(),

    /* ---- Long modal — full height + scroll cue (modal-scroll-v1, 2026-11-06, every modal; css/modal-scroll.css +
       js/modal-scroll.js): modal-scroll-01 long (KPI alert detail, cue visible) · 01a scrolled to the end (cue gone) ·
       02 short (export dialog, hugs, no cue) · 03 phone reference (Jurnal event detail — open at 375) */
    ...modalScrollDemoStates(),

    /* ---- Registre — BackOffice registers, phase 1 (Epic 89620, js/registre.js, registre-v1 2026-10-23) ----
       reg-01 catalog · 02 Dosare · 03 Acte · 04 Note de plată · 05 Avize · 06–09 record cards · 10 Push Case ·
       11 Arhivare · 12 Radiere · 13 Anonimizare + redactare · 14 acces interzis · 15 câmp-sursă dispărut · 16 gol ·
       17 cardul actului (US-317) */
    ...regDemoStates(),

    /* ---- Redeschiderea + Radierea dosarului (red-rad-v1, Features 97301 / 97414, js/dosar-cereri.js): red-01 ⋮ rules ·
       02 dialog · 03 trimisă · 04 fără drept · 05 Sarcinile mele · 06 confirmare · 07 respingere · 08 contestație între
       timp · 09 fără permisiune; rad-01 ⋮ rules · 02 dialog · 03 trimisă · 04 fără drept · 05 sarcina · 06 confirmare ·
       07 respingere · 08 fără permisiune */
    ...crqDemoStates(),
    /* ---- bulk-v1: the shared bulk action for dossiers (US-400, US-424…430) — bulk-<US>-01 bar · 02 dialog · 03 not eligible ·
       04 validation / none eligible · 05 done (toast) · 06 partial result · 07 no right */
    ...bulkDemoStates(),
    /* ---- avz-119-v1: interinstitutional avizare (US-130…133) — avz-130 composer · 131 revocation · 132 Expert list · 133 fee + expertise */
    ...avzDemoStates(),
    ...conDemoStates(),
    ...digDemoStates(),

    /* ---- Registre — the register builder in the AdminPortal, phase 2 (Feature 94523, js/registre-admin.js,
       registre-v2 2026-10-24): reg-a01 listă · a02 creare · a03 profil · a04 editare · a05 coloane · a06 filtru ·
       a07 acțiuni · a08 publicare · a09 istoric versiuni · a10 depreciere · a11 acces · a12 Administrator local ·
       a13 permisiuni · a14 efectul în BackOffice */
    ...regAdminDemoStates(),

    /* ---- Administrare › Calendar zile nelucrătoare (Feature 93686, US-283…288, js/calendar-admin.js + js/working-days.js,
       calendar-v1 2026-10-26): cal-01 listă · 02 adaugă · 03 editează · 04 șterge · 05 generează anul · 06 jurnal +
       recalculare · 07 termenele dosarelor în zile lucrătoare. Demo switches: calendar=eroare · calendar=autoritate */
    ...calDemoStates(),

    /* ---- Administrare › Șabloane de jurnalizare (Feature 93589, US-257…261, js/jurnalizare.js, jurnalizare-v1
       2026-10-30): log-01 listă (US-258) · 02 șablon nou (US-257) · 03 editor (US-259) · 04 activare /
       dezactivare (US-260) · 05 istoric (US-261). Demo switch jurnalizare=vizualizare|fara-creare|fara-editare|
       fara-activare|gol|eroare */
    ...logDemoStates(),

    /* ---- Administrare › Autorități + Subdiviziuni (Feature 89938, US-87…96, US-112, js/autoritati.js, aut-v1
       2026-11-02): aut-01 listă (US-89) · 02 sincronizare RSSP (US-87 / US-112) · 03 adaugă autoritate (US-88) ·
       04 profil + editare (US-90) · 05 conversie (US-91) · 06 activare / inactivare + cascadă (US-92) · 07 tabul
       Subdiviziuni · 08 lista subdiviziunilor (US-95) · 09 adaugă subdiviziune (US-93) · 10 editează (US-94) ·
       11 activare / inactivare subdiviziune (US-96). Demo switches: rssp=indisponibil|intrerupt|in-curs|auto-esuat|
       niciodata · mconnect=indisponibil · autoritati=gol · subdiviziuni=gol · duplicat=1 · conflict=1 */
    ...autDemoStates(),

    /* ---- Administrare › KPI (Feature 96500 „Gestionarea KPI”, js/kpi-admin.js, kpi-v1 2026-11-06; no child stories in
       Azure — split per the Traceability titles): kpi-01 listă (US-400) · 02 fără permisiune · 03 creare (US-399) ·
       04 editare (US-401) · 05 dezactivare / activare (US-402) · 06 moștenire + dezactivare pentru autoritate (US-519) ·
       07 valori proprii (US-520) · 08 alerte + notificare (US-521). Demo switch kpi=fara-permisiune|gol|incarcare|
       eroare|numitor-zero|verificare-lenta */
    ...kpiDemoStates(),

    /* ---- Administrare › Widgete (Feature 96501 „Configurarea widget-urilor”, js/widget-admin.js, widget-v1 2026-11-06;
       no child stories in Azure — split per the Traceability titles): wid-01 listă (US-404) · 02 fără permisiune ·
       03 creare cu previzualizare, galeria de tipuri, fiecare tip (US-403) · 04 editare (US-405) · 05 publicare (US-406) ·
       06 dezactivare / activare (US-407) · 07 versiuni, comparare, restaurare (US-408) · 08 agregarea pe sursă, perimetru,
       fără acces, actualizare, trecere în detaliu (US-409) · 09 clonare. Demo switch widget=fara-permisiune|gol|incarcare|
       eroare|eroare-date|supervizor|fara-acces */
    ...widDemoStates(),

    /* ---- Administrare › Rapoarte (Feature 96502 „Constructor de rapoarte”, js/rapoarte-admin.js, rpt-v1 2026-11-09;
       part 1 of 2): rpt-01 listă (US-467) · 02 fără permisiune · 03 creare: date generale, constructorul de coloane,
       formule, antet pe două niveluri, structură, revizuire, erori (US-466) · 04 profilul / editarea (US-468).
       Part 2 (rpt-v2): 05 publicare (US-469) · 06 versiuni + restaurare (US-471) · 07 dezactivare / activare (US-470) ·
       08 acces per Rol / Autoritate · 09 clonare · 10 Istoric.
       Demo switch raport=fara-permisiune|gol|eroare */
    ...rptDemoStates(),

    /* ---- Administrare › Tablouri de bord (Feature 96586 „Configurarea tablourilor de bord”, js/dashboard-admin.js,
       dash-v1 2026-11-10; no child stories in Azure — split per the Traceability titles): dsh-01 listă (US-411) ·
       02 fără permisiune · 03 creare + editorul de aranjare (US-410) · 04 editare (US-544) · 05 publicare (US-546) ·
       06 principal / secundar (US-550) · 07 dezactivare / activare, pentru autoritate (US-547) · 08 versiuni +
       restaurare (US-548) · 09 clonare (US-545) · 10 eliminarea schiței (US-549) · 11 Istoric, eroare.
       Demo switch tablou=fara-permisiune|gol|eroare */
    ...dshDemoStates(),

    /* ---- BackOffice › Rapoarte (Feature 96587 „Rapoarte statistice predefinite”, js/rapoarte-bo.js, rbo-v1 2026-11-11):
       rbo-01 lista (grupată pe categorii) · 02 raportul înainte de generare · 03 rezultat (grupuri + Total) · 04 opțiunile
       „Generează” (fără / cu date cu caracter personal) · 05 meniul „Exportă” · 06 fără date · 07 fără permisiune ·
       08 rezultat cu date cu caracter personal (telefon: tabelul derulează lateral). Demo switch rbo=fara-permisiune|fara-date|generat|generat-cu (seeded result, no replay) */
    ...rboDemoStates(),

    /* ---- Administrare › Formulare globale (Feature 97122, js/forms-global.js, forms-global-v1 2026-11-17): frm-01 registru
       (US-331) · 02 fără permisiune · 03 creare (US-332) · 04 metadate în Form Designer (US-333) · 05 publicare (US-334) ·
       06 istoric versiuni, restaurare, export, import (US-335) · 07 dezactivare / activare (US-336).
       Demo switch formulare=fara-permisiune|local|fara-creare|gol|eroare|autoritate-inactiva|schema-invalida */
    ...frmDemoStates(),

    /* ---- Administrare › Șabloane globale (Feature 97134, js/doc-templates-global.js + the dtpl constructor in global mode,
       dtpl-global-v1 2026-11-17): tpg-01 registru (US-337) · 02 fără permisiune · 03 creare în 3 pași (US-338) · 04 editor
       (US-339) · 05 date de test + PDF (US-340) · 06 publicare în MDocs (US-341) · 07 istoric versiuni (US-342) · 08 import
       din fișier (US-343) · 09 import din MDocs (US-344) · 10 dezactivare / activare / ștergere (US-345).
       Demo switch sabloane=fara-permisiune|local|gol|incarcare|eroare-mdocs|mdocs-indisponibil|lipsa-mdocs|eroare-pdf|eroare */
    ...tpgDemoStates(),

    /* ---- Setări › Reguli de numerotare + object IDs, names, file names (Feature 94830, js/coding-rules.js +
       js/object-id.js, coding-rules-v1 2026-11-17): cod-01… US-328 page (documents · objects with ID · without ID,
       search, edit drawer, errors, denied) · cod-1x US-327 the read-only ID (lists, profiles, edit forms, clone) ·
       cod-2x US-329 the type A name field (Registru + text + AUT / SRV ID, duplicate) · cod-3x US-330 generated file
       names. Demo switch numerotare=local|fara-permisiune|eroare */
    ...codDemoStates(),

    /* ---- Setări › Sincronizarea mediilor (Feature 97187, js/env-sync.js, env-sync-v1 2026-11-18): sync-01… US-346 list
       (tabs, type filter, search, empty, selection) · 02 denied · 03 US-347 one object · 04 US-348 batch · 05 US-351
       blocked / skipped · 06 US-352 history · 07 US-353 activity + audit · PROPOSAL (env-pkg-v1, not in a US yet):
       sync-exp-00…04 list per environment + export, sync-imp-01…06 import, sync-asg-01/02 assignments, sync-pub-01/02 publish,
       sync-act-01/02 audit trail (?sincronizare=pachet[,dev|,prod|,ciorna]). Demo switch sincronizare=gol|fara-permisiune|pachet */
    ...syncDemoStates(),

    /* ---- Administrare › Permisiuni (Feature 97290, js/permisiuni.js, perm-v1 2026-11-19): perm-01… US-393 list (search,
       filters, sort, no match, empty, export menu, export done, local admin granted) · perm-02 denied · perm-03… US-394
       details drawer (description edited, saved, save error, no description, inactive role, unsaved confirm).
       Demo switch permisiuni=acordat|gol|eroare */
    ...permDemoStates(),

    /* ---- Arhivarea, restaurarea și păstrarea dosarelor (Feature 97300, js/arhivare.js, arh-v1 2026-11-23): arh-01… US-395
       policies list · 02 denied · 03 US-396 create · 04 US-397 edit · 05 US-398 (de)activate · 06 US-405 / US-407 candidates ·
       10… US-402 Registru Dosare (Starea înregistrării) · 11 US-401 archive · 12 US-404 restore · 13 US-406 objects ·
       14 US-403 versions · 15 / 16 archived / destroyed card · 17 saved searches. Demo switch arhivare=acordat|fara-arhiveaza|
       fara-restaureaza|gol|fara-candidati|eroare */
    ...arhDemoStates(),

    /* ---- review-scenarios-v1 (2026-12-03): FOD „Verificare și semnare” as strips (components.md › „Verificare și semnare —
       scenarios”): SHORT rev-s… (service 09) · LONG rev-l… (118) · REQUESTOR rev-r… · POST-PROCESS rev-p… · GHIȘEU rev-g…;
       equal states are aliases of the existing ids (below the object). Desktop 1440 + phone 375 for every FO state. */
    ...reviewDemoStates()
  };

  /* review-scenarios-v1 aliases: the same screen keeps one implementation */
  (() => {
    const S = window.GEAP_DEMO_STATES;
    const alias = {
      "rev-s01": "fo-05", "rev-s04": "rev-s01", "rev-l06": "rev-l01",
      "rev-l02": "f118-06a",
      "rev-r01": "fo-05", "rev-r02": "fo-05n", "rev-r03": "fo-g7b", "rev-r04": "fo-05m", "rev-r05": "fo-05f", "rev-r06": "fo-05c",
      "rev-p01": "rtr-fo-02", "rev-p01a": "rtr-fo-02a", "rev-p01b": "rtr-fo-03",
      "rev-p02": "con-03", "rev-p02a": "con-03a", "rev-p02b": "con-04",
      "rev-p03": "pp-10d", "rev-p04": "pps-06", "rev-p04a": "pps-06c", "rev-p04b": "pps-06b",
      "rev-g01": "gh-07", "rev-g02": "gh-07b", "rev-g03": "gh-07i", "rev-g04": "gh-sup-05c", "rev-g05": "gh-07c", "rev-g06": "gh-07e", "rev-g07": "gh-07f", "rev-g08": "gh-07j"
    };
    Object.entries(alias).forEach(([id, source]) => { if (S[source] && !S[id]) S[id] = S[source]; });
  })();

  function reviewDemoStates() {
    const R4 = "[data-fo-step-panel='4']";
    const reviewReady = async (h) => { await h.find(`${R4}:not([hidden]) [data-fo-review-form]`); await h.wait(300); };
    const rev = (params = {}, run) => foReq(4, params, async (h) => { await reviewReady(h); if (run) await run(h); });
    const sign = async (h) => { await h.click(`${R4} [data-fo-review-sign]`); await h.wait(150); };
    const signDone = async (h) => { await sign(h); await h.wait(1300); };
    const footer = async (h) => { (await h.find("[data-fo-step-panel]:not([hidden]) .e-permits-fo-form__footer")).scrollIntoView({ block: "end" }); await h.wait(200); };
    const status = async (h) => { (await h.find(`${R4} [data-fo-review-status]:not([hidden])`)).scrollIntoView({ block: "center" }); await h.wait(200); };
    /* 118 */
    const F118 = { serviceFlow: "118-full-flow" };
    const lrev = (params = {}, run) => ({
      page: PP_FO, flow: "full", params: { ...F118, ...params }, hash: "#request-step-4", ready: "[data-fo-step-panel]:not([hidden]) h1",
      run: async (h) => { await clearToasts(h); await h.find("[data-fo-review-sections] .e-permits-act-fields"); await reviewReady(h); if (run) await run(h); }
    });
    return {
      /* SHORT (09): the Cererea de semnat viewer · Modifică → step 2 with „Înapoi la verificare” · back on the review ·
         gaps summary · a gap link → the field focused · MSign busy / error / cancelled · signed */
      "rev-s01a": rev({}, async (h) => { await h.click(`${R4} [data-fo-review-form] [data-fo-doc-open]`); await h.find("#fo-certificate-modal.is-active"); await h.wait(400); }),
      "rev-s02": rev({}, async (h) => { await h.click(`${R4} [data-fo-edit-step='2']`); await h.find("[data-fo-step-panel='2']:not([hidden]) [data-fo-review-return]"); await footer(h); }),
      "rev-s02a": rev({}, async (h) => { await h.click(`${R4} [data-fo-edit-step='2']`); await h.click("[data-fo-step-panel='2'] [data-fo-review-return]"); await reviewReady(h); }),
      "rev-s02b": rev({}, async (h) => { await h.click(`${R4} [data-fo-edit-step='3']`); await h.find("[data-fo-step-panel='3']:not([hidden]) [data-fo-review-return]"); await footer(h); }),
      "rev-s03": rev({ verificare: "lipsa" }),
      "rev-s03a": rev({ verificare: "lipsa" }, async (h) => { await h.click(`${R4} [data-fo-review-fix='0']`); await h.find("[data-fo-step-panel='2']:not([hidden]) [data-fo-review-return]"); await h.wait(300); }),
      "rev-s03b": rev({ verificare: "lipsa" }, async (h) => { await sign(h); }),
      "rev-s05": rev({ msign: "asteptare" }, async (h) => { await sign(h); await status(h); }),
      "rev-s06": rev({ msign: "eroare" }, async (h) => { await signDone(h); await status(h); }),
      "rev-s07": rev({ msign: "anulat" }, async (h) => { await signDone(h); await status(h); }),
      "rev-s08": rev({}, async (h) => { await signDone(h); await h.find("[data-fo-step-panel='5']:not([hidden]) h1"); }),
      "rev-s08a": rev({}, async (h) => { await signDone(h); await h.find("[data-fo-step-panel='5']:not([hidden]) h1"); await h.click("[data-fo-step-panel='5'] [data-fo-prev='step-5']"); await reviewReady(h); await clearToasts(h); }),
      "rev-s09": rev({}, async (h) => { await signDone(h); await h.find("[data-fo-step-panel='5']:not([hidden]) h1"); await h.click("[data-fo-step-panel='5'] [data-fo-prev='step-5']"); await reviewReady(h); await clearToasts(h); await h.click(`${R4} [data-fo-edit-step='2']`); await h.click("[data-fo-step-panel='2'] [data-fo-review-return]"); await reviewReady(h); await status(h); }),
      /* LONG (118): contents list · jump to a section · Modifică a page section → that page + return · back · gaps
         (page 3 left empty) → the link opens page 3 · signed */
      "rev-l01": lrev(),
      "rev-l01a": lrev({}, async (h) => { const link = [...document.querySelectorAll("[data-fo-review-jump]")].find((a) => /Pistă/.test(a.textContent)); link?.click(); await h.wait(300); }),
      "rev-l03": lrev({}, async (h) => { await h.click(`${R4} [data-fo-edit-page='1']`); await h.find("[data-fo-page-panel='1']:not([hidden]) h1"); await h.find("[data-fo-step-panel='2'] [data-fo-review-return]"); await footer(h); }),
      "rev-l03a": lrev({}, async (h) => { await h.click(`${R4} [data-fo-edit-page='1']`); await h.click("[data-fo-step-panel='2'] [data-fo-review-return]"); await reviewReady(h); }),
      "rev-l04": lrev({ verificare: "lipsa" }),
      "rev-l04a": lrev({ verificare: "lipsa" }, async (h) => { await h.click(`${R4} [data-fo-review-fix='0']`); await h.find("[data-fo-page-panel='2']:not([hidden]) h1"); await h.wait(300); }),
      "rev-l05": lrev({}, async (h) => { await signDone(h); await h.find("[data-fo-step-panel='5']:not([hidden]) h1"); })
    };
  }

  function arhDemoStates() {
    const ADMIN = "ansp-central-admin", LOCAL = "ansp-local-admin", SPEC = "ansp-specialist-chisinau", SUP = "ansp-supervisor-chisinau";
    const K = "[data-registry-kind='arhivare']", KC = "[data-registry-kind='arhivare-candidati']", KD = "[data-registry-kind='reg-dosare']";
    const ready = (k) => `${k} tr[data-workplace-row], ${k} .e-permits-empty:not(:has(.spinner))`;
    const list = (run, params, as = ADMIN) => ({ flow: "back-office", as, hash: "#arhivare", ...(params ? { params } : {}), ready: ready(K), delay: 900, run });
    /* arh-bo-v2 (PO 2026-12-07): the candidates live in the BackOffice — the Supervizor's „Registre” group, not the admin menu */
    const cands = (run, params, as = SUP) => ({ flow: "back-office", as, hash: "#arhivare-candidati", ...(params ? { params } : {}), ready: ready(KC), delay: 900, run });
    const denied = (as, params, hash = "#arhivare") => ({ flow: "back-office", as, hash, ...(params ? { params } : {}), ready: ".e-permits-empty", delay: 900 });
    const dos = (run, params, as = ADMIN) => ({ flow: "back-office", as, hash: "#reg-dosare", ...(params ? { params } : {}), ready: ready(KD), delay: 900, run });
    const card = (id, tab = "detalii", run, params, as = ADMIN) => ({ flow: "back-office", as, hash: `#registru/reg-dosare/${id}/${tab}`, ...(params ? { params } : {}), ready: "#reg-panel .e-permits-dosar-profil__section, #reg-panel .e-permits-empty", delay: 900, run });
    const seq = (...steps) => async (h) => { for (const step of steps) if (step) await step(h); };
    const blur = async (h) => { document.activeElement?.blur?.(); await h.wait(150); };
    const search = (k, text) => async (h) => { await h.fill(`${k} [data-workplace-search]`, text); await h.wait(400); await blur(h); };
    const filters = (kind, nav, applied) => async (h) => { window.GEAPShellApi.setRegistryFilters(kind, applied); document.querySelector(`[data-nav-item][data-nav-id="${nav}"]`).click(); await h.wait(800); await blur(h); };
    const menu = (k, id) => async (h) => { const r = await h.find(`${k} tr[data-workplace-row="${id}"]`); r.scrollIntoView({ block: "center" }); await h.click(`${k} tr[data-workplace-row="${id}"] [data-stack-menu-trigger]`); await h.wait(250); };
    const D = "[data-arh-drawer]:not([hidden])";
    const create = async (h) => { await h.click(`${K} [data-workplace-add-product="arh-new"]`); await h.find(`${D} [data-arh-d-body] .e-permits-user-create__section`); await h.wait(300); };
    const choose = (key, value) => async (h) => { await h.choose(`${D} select[data-arh-field="${key}"]`, value); await h.wait(200); };
    const type = (key, value) => async (h) => { await h.fill(`${D} [data-arh-field="${key}"]`, value, { leave: false }); await h.wait(150); };
    const chip = (value) => async (h) => { await h.click(`${D} [data-arh-actiune="${value}"]`); };
    const save = async (h) => { await h.click(`${D} [data-arh-save]`); await h.wait(400); };
    const edit = (id) => async (h) => { const r = await h.find(`${K} tr[data-workplace-row="${id}"]`); r.scrollIntoView({ block: "center" }); await h.click(`${K} tr[data-workplace-row="${id}"] td[data-column="tip"]`); await h.find(`${D} .e-permits-user-create__section`); await h.wait(300); };
    const toggle = (id) => async (h) => { await menu(K, id)(h); await h.click(`[data-arh-toggle="${id}"]`); await h.find("#service-confirm-modal.is-active"); await h.wait(300); };
    const okConfirm = async (h) => { await h.click("#service-confirm-modal [data-service-confirm-ok]"); await h.wait(500); };
    const pick = (...ids) => async (h) => { for (const id of ids) { await h.click(`${KC} [data-workplace-select-row="${id}"]`); await h.wait(150); } await h.wait(300); };
    const modalA = "#case-action-modal.is-active";
    const publish = async (h) => { await h.click(`${D} [data-arh-publish]`); await h.find(`${modalA} #arh-publish-note`); await h.wait(400); };
    const tabTo = (tab) => async (h) => { await h.click(`${D} [data-arh-d-tab="${tab}"]`); await h.find(`${D} #arh-d-panel`); await h.wait(300); };
    /* the Versiune column sits at the right of the wide table: scroll the row's version cell into view */
    const pubCol = (id) => async (h) => { const c = await h.find(`${K} tr[data-workplace-row="${id}"] td[data-column="versiune"]`); c.scrollIntoView({ block: "center", inline: "center" }); await h.wait(300); await blur(h); };
    const fullForm = seq(choose("autoritate", "ANSP"), choose("serviciu", "003000519"), type("arhN", "45"), choose("eveniment", "finalizat"), type("pastN", "8"), chip("Nimicire"), type("anuntN", "30"));
    /* Registru Dosare */
    const ELIB = "D-2026-004704", ARH = "D-2026-004744", NIM = "D-2015-000412", ANUNT = "D-2016-001187", ANON = "D-2016-002201", VIEW = "D-2026-004736";
    const dmenu = (id) => async (h) => { await h.fill(`${KD} [data-workplace-search]`, id); await h.wait(400); await h.click(`${KD} tr[data-workplace-row="${id}"] [data-stack-menu-trigger]`); await h.wait(250); };
    const dact = (id, key) => async (h) => { await dmenu(id)(h); await h.click(`[data-reg-action="${key}"][data-reg-row="${id}"]`); await h.wait(400); };
    const modal = "#case-action-modal.is-active";
    const reason = (sel, text) => async (h) => { await h.fill(sel, text, { leave: false }); };
    const objOpen = (id) => seq(dact(id, "arh-objects"), async (h) => { await h.find("[data-arh-odrawer]:not([hidden]) [data-arh-o-body] > *"); await h.wait(300); });
    const verOpen = (id) => seq(dact(id, "arh-versions"), async (h) => { await h.find("[data-arh-odrawer]:not([hidden]) #arh-v-doc"); await h.wait(300); });
    const verDoc = (key) => async (h) => { await h.choose("[data-arh-odrawer] select[data-arh-v-doc]", key); await h.wait(300); };
    const verPick = (...vs) => async (h) => { for (const n of vs) { await h.click(`[data-arh-odrawer] [data-arh-pick="${n}"]`); await h.wait(150); } };
    const savedMenu = async (h) => { await h.click(`${KD} [data-arh-saved-trigger]`); await h.find("#arh-saved-menu:not([hidden])"); await h.wait(250); };
    return {
      /* US-395 — the list: default sort Nivel › Autoritate › Serviciu, search, filters, sort by a column, empty, export */
      "arh-01": list(),
      "arh-01a": list(search(K, "ansp")),
      "arh-01b": list(filters("arhivare", "arhivare", { nivel: ["Autoritate", "Serviciu"], tip: ["Dosar întreg"] })),
      "arh-01c": list(search(K, "zzz")),
      "arh-01d": list(null, { arhivare: "gol" }),
      "arh-01e": list(seq(async (h) => { await h.click(`${K} th[data-column="pastrare"] button, ${K} th[data-column="pastrare"]`); await h.wait(300); }, blur)),
      "arh-01f": list(menu(K, "POL-0005")),
      "arh-01g": list(menu(K, "POL-0001")),
      "arh-01h": list(null, { arhivare: "acordat" }, LOCAL),
      /* AC-01: no permission → the boxed lock state with the AC text */
      "arh-02": denied(SPEC),
      "arh-02a": denied(LOCAL),
      "arh-02b": denied(SPEC, undefined, "#arhivare-candidati"),
      /* arh-bo-v2: the Administrator central no longer has „Candidați la nimicire” (BackOffice only) */
      "arh-02c": denied(ADMIN, undefined, "#arhivare-candidati"),
      /* US-396 — create: empty, required errors, cascade + conditional fields, bad numbers, Act permisiv, duplicate, saved */
      "arh-03": list(create),
      "arh-03a": list(seq(create, save)),
      "arh-03b": list(seq(create, choose("autoritate", "ANSP"), choose("tipObiect", "Cerere"), type("pastN", "5"))),
      "arh-03c": list(seq(create, type("arhN", "0"), choose("eveniment", "finalizat"), type("restN", "abc"), type("pastN", "5"), chip("Anonimizare"), save)),
      "arh-03d": list(seq(create, choose("tipObiect", "Act permisiv"), async (h) => { (await h.find(`${D} .e-permits-arh-section-note`)).scrollIntoView({ block: "center" }); await h.wait(200); })),
      "arh-03e": list(seq(create, choose("autoritate", "ANSP"), type("arhN", "30"), choose("eveniment", "finalizat"), save)),
      "arh-03f": list(seq(create, fullForm, save, blur)),
      "arh-03g": list(seq(create, fullForm)),
      /* US-397 — edit: scope read-only, retention cleared → dependent fields off, saved */
      "arh-04": list(edit("POL-0005")),
      "arh-04a": list(seq(edit("POL-0005"), type("pastN", ""), async (h) => { (await h.find(`${D} [data-arh-field="anuntN"]`)).scrollIntoView({ block: "center" }); await h.wait(200); })),
      "arh-04b": list(seq(edit("POL-0005"), type("arhN", "45"), save, blur)),
      "arh-04c": list(seq(edit("POL-0004"), async (h) => { (await h.find(`${D} .e-permits-arh-section-note`)).scrollIntoView({ block: "center" }); await h.wait(200); })),
      /* US-398 — deactivate / activate confirmations, result, failure */
      "arh-05": list(toggle("POL-0005")),
      "arh-05a": list(seq(toggle("POL-0005"), okConfirm, blur)),
      "arh-05b": list(toggle("POL-0008")),
      "arh-05c": list(seq(toggle("POL-0009"), okConfirm), { arhivare: "eroare" }),
      /* arh-pub-v1 — versions + publishing (the widget / KPI flow): the list's Versiune column + „Modificări nepublicate”,
         the pending-changes dialog, the publish dialog, the Versiuni tab, compare, restore, Istoric, a Schiță, first publish */
      "arh-07": list(pubCol("POL-0005")),
      "arh-07a": list(seq(pubCol("POL-0005"), async (h) => { await h.click(`${K} [data-arh-pending="POL-0005"]`); await h.find("#pending-changes-modal.is-active"); await h.wait(400); })),
      "arh-07b": list(seq(edit("POL-0005"), publish)),
      "arh-07c": list(seq(edit("POL-0005"), tabTo("versiuni"))),
      "arh-07d": list(seq(edit("POL-0005"), tabTo("versiuni"), async (h) => { await h.click(`${D} [data-arh-cmp-open]`); await h.find(`${D} .e-permits-wid-compare`); await h.wait(300); })),
      "arh-07e": list(seq(edit("POL-0005"), tabTo("versiuni"), async (h) => { await h.click(`${D} [data-arh-pver="1"]`); await h.find(`${modalA} [data-arh-pver-restore="1"]`); await h.click(`${modalA} [data-arh-pver-restore="1"]`); await h.find(`${modalA} #arh-restore-note`); await h.wait(400); })),
      "arh-07f": list(seq(edit("POL-0005"), tabTo("versiuni"), async (h) => { await h.click(`${D} [data-arh-pver="1"]`); await h.find(`${modalA} [data-arh-pver-restore="1"]`); await h.wait(400); })),
      "arh-07g": list(seq(edit("POL-0005"), tabTo("istoric"))),
      "arh-07h": list(seq(edit("POL-0005"), publish, async (h) => { await h.click('[data-arh-confirm="publish"]'); await h.wait(300); })),
      "arh-07i": list(seq(edit("POL-0005"), publish, async (h) => { await h.fill("#arh-publish-note", "Păstrare 12 ani și anunț cu 90 de zile înainte, la cererea arhivei ANSP.", { leave: false }); await h.click('[data-arh-confirm="publish"]'); await h.wait(600); }, pubCol("POL-0005"))),
      "arh-07j": list(pubCol("POL-0013")),
      "arh-07k": list(seq(create, fullForm, publish)),
      /* US-405 / US-407 — candidates: list, filter Anunțat, selection bar, confirm dialog, done, reject + reason error, row ⋮, empty */
      "arh-06": cands(),
      "arh-06a": cands(filters("arhivare-candidati", "arhivare-candidati", { stare: ["Anunțat"] })),
      "arh-06b": cands(pick("CN-0101", "CN-0102")),
      "arh-06c": cands(seq(pick("CN-0101", "CN-0102"), async (h) => { await h.click(`${KC} [data-arh-bulk="confirm"]`); await h.find(modal); })),
      "arh-06d": cands(seq(pick("CN-0101", "CN-0102"), async (h) => { await h.click(`${KC} [data-arh-bulk="confirm"]`); await h.click('[data-arh-confirm="cand-confirm"]'); await h.wait(400); }, blur)),
      "arh-06e": cands(seq(pick("CN-0104"), async (h) => { await h.click(`${KC} [data-arh-bulk="reject"]`); await h.click('[data-arh-confirm="cand-reject"]'); })),
      "arh-06f": cands(menu(KC, "CN-0103")),
      "arh-06g": cands(null, { arhivare: "fara-candidati" }),
      /* US-402 — Registru Dosare: Starea înregistrării column + facet, archived / destroyed filter, no match */
      "arh-10": dos(),
      "arh-10a": dos(filters("reg-dosare", "reg-dosare", { "arh-stare": ["Arhivat"] })),
      "arh-10b": dos(filters("reg-dosare", "reg-dosare", { "arh-stare": ["Șters"] })),
      "arh-10c": dos(search(KD, "zzz")),
      "arh-10d": dos(seq(async (h) => { await h.click(`${KD} [data-workplace-filter-toggle]`); await h.wait(300); await h.click("[data-workplace-filters] [data-filter-facet='arh-stare'], [data-workplace-filters] .chip", "Starea înregistrării"); await h.wait(400); })),
      /* US-401 — ⋮ of a finalized dossier, the confirmation, archived; ⋮ of an archived one; no rights */
      "arh-11": dos(dmenu(ELIB)),
      "arh-11a": dos(dact(ELIB, "archive")),
      "arh-11b": dos(seq(dact(ELIB, "archive"), async (h) => { await h.click('[data-arh-confirm="archive"]'); await h.wait(400); }, blur)),
      "arh-11c": dos(dmenu(ARH)),
      "arh-11d": dos(dmenu(ARH), { arhivare: "fara-arhiveaza,fara-restaureaza" }),
      "arh-11e": dos(dmenu(ELIB), null, SPEC),
      /* US-404 — restore: dialog, reason required, restored (view-only, re-archive date), announced for destruction */
      "arh-12": dos(dact(ARH, "arh-restore")),
      "arh-12a": dos(seq(dact(ARH, "arh-restore"), async (h) => { await h.click('[data-arh-confirm="restore"]'); })),
      "arh-12b": dos(seq(dact(ARH, "arh-restore"), reason("#arh-restore-reason", "Contestație depusă la Judecătoria Chișinău."), async (h) => { await h.click('[data-arh-confirm="restore"]'); await h.wait(400); }, blur)),
      "arh-12c": dos(dact(ANUNT, "arh-restore")),
      /* US-406 — archived objects: list, empty, restore dialog, restored */
      "arh-13": dos(objOpen(ARH)),
      "arh-13a": dos(objOpen(ELIB)),
      "arh-13b": dos(seq(objOpen(ARH), async (h) => { await h.click('[data-arh-obj-restore="Planul încăperilor"]'); await h.find(modal); })),
      "arh-13c": dos(seq(objOpen(ARH), async (h) => { await h.click('[data-arh-obj-restore="Planul încăperilor"]'); await reason("#arh-obj-reason", "Document cerut la inspecția din 20 noiembrie 2026.")(h); await h.click('[data-arh-confirm="obj-restore"]'); await h.wait(400); })),
      "arh-13d": dos(objOpen("D-2026-004719")),
      /* US-403 — versions: list, two picked, compare, one version in the viewer, a single-version document */
      "arh-14": dos(seq(verOpen(ARH), verDoc("act"))),
      "arh-14a": dos(seq(verOpen(ARH), verDoc("act"), verPick(3, 1))),
      "arh-14b": dos(seq(verOpen(ARH), verDoc("act"), verPick(3, 1), async (h) => { await h.click("[data-arh-compare]"); await h.find(modal); })),
      "arh-14c": dos(seq(verOpen(ARH), verDoc("act"), async (h) => { await h.click('[data-arh-version="3"] td:nth-child(2)'); await h.find("#dosar-detail-modal.is-active"); await h.wait(500); })),
      "arh-14d": dos(seq(verOpen(ARH), verDoc("nota"))),
      /* read-only cards: archived (Arhivare card, Documente, journal of the automatic procedures), destroyed (minimal data),
         anonymized, restored for viewing */
      "arh-15": card(ARH),
      "arh-15a": card(ARH, "documente"),
      "arh-15b": card(ARH, "jurnal"),
      "arh-15c": card(VIEW),
      "arh-16": card(NIM),
      "arh-16a": card(ANON),
      "arh-16b": card(ANUNT),
      /* US-402 AC-15/16 — saved searches */
      "arh-17": dos(savedMenu),
      "arh-17a": dos(seq(filters("reg-dosare", "reg-dosare", { "arh-stare": ["Arhivat"] }), async (h) => { await h.click(`${KD} [data-arh-save-search]`); await h.find(modal); await h.fill("#arh-search-name", "Arhivate ANSP", { leave: false }); })),
      "arh-17b": dos(seq(savedMenu, async (h) => { await h.click('[data-arh-saved-apply="SS-1"]'); await h.wait(400); }, blur))
    };
  }

  function permDemoStates() {
    const ADMIN = "ansp-central-admin", LOCAL = "ansp-local-admin", SPEC = "ansp-specialist-chisinau";
    const K = "[data-registry-kind='permisiuni']";
    const LIST = `${K} tr[data-workplace-row], ${K} .e-permits-empty`;
    const DRAWER = "[data-perm-drawer]:not([hidden]) [data-perm-desc]";
    const list = (run, params, as = ADMIN) => ({ flow: "back-office", as, hash: "#permisiuni", ...(params ? { params } : {}), ready: LIST, delay: 900, run });
    const denied = (as, hash = "#permisiuni", params) => ({ flow: "back-office", as, hash, ...(params ? { params } : {}), ready: ".e-permits-empty", delay: 900 });
    const seq = (...steps) => async (h) => { for (const step of steps) if (step) await step(h); };
    const blur = async (h) => { document.activeElement?.blur?.(); await h.wait(150); };
    const search = (text) => async (h) => { await h.fill(`${K} [data-workplace-search]`, text); await h.wait(400); };
    const filters = (applied) => async (h) => { window.GEAPShellApi.setRegistryFilters("permisiuni", applied); document.querySelector('[data-nav-item][data-nav-id="permisiuni"]').click(); await h.wait(700); await blur(h); };
    const open = (id) => async (h) => { window.GEAPPermisiuni.openDetails(id); await h.find(DRAWER); await h.wait(400); };
    const row = (id) => async (h) => { const r = await h.find(`${K} tr[data-workplace-row="${id}"]`); r.scrollIntoView({ block: "center" }); await h.wait(150); await h.click(`${K} tr[data-workplace-row="${id}"] td[data-column="cod"]`); await h.find(DRAWER); await h.wait(400); };
    const edit = (lang, text) => async (h) => { await h.fill(`[data-perm-drawer] [data-perm-desc="${lang}"]`, text, { leave: false }); await h.wait(200); };
    const exportMenu = async (h) => { await h.click(`${K} [data-perm-export-trigger]`); await h.find("#perm-export-menu:not([hidden])"); await h.wait(250); };
    return {
      /* US-393 — the list, newest first */
      "perm-01": list(),
      "perm-01a": list(search("autoritatilor")),
      "perm-01b": list(seq(ekPick("rol", ["Auditor"]), ekCommit, async (h) => { await h.wait(300); await blur(h); })),
      "perm-01c": list(filters({ creat: ["interval:2026-10-01:2026-11-30"] })),
      "perm-01d": list(search("zzz")),
      "perm-01e": list(null, { permisiuni: "gol" }),
      "perm-01f": list(exportMenu),
      "perm-01g": list(seq(exportMenu, async (h) => { await h.click('[data-perm-export-format="xlsx"]'); await h.wait(400); })),
      "perm-01h": list(seq(async (h) => { await h.click(`${K} th[data-column="cod"] button, ${K} th[data-column="cod"]`); await h.wait(300); }, blur)),
      "perm-01i": list(null, { permisiuni: "acordat" }, LOCAL),
      /* AC-01/02: the menu is hidden, the direct address is refused */
      "perm-02": denied(SPEC),
      "perm-02a": denied(LOCAL),
      "perm-02b": denied(LOCAL, "#permisiuni/PRM-0005"),
      /* US-394 — the details drawer */
      "perm-03": list(open("d5")),
      "perm-03a": list(row("s12")),
      "perm-03b": list(seq(open("d5"), edit("ro", "Examinează dosarul repartizat: verifică documentele, cere completări și propune decizia."))),
      /* saved: the drawer closes, the list shows the new description (AC-10), success toast */
      "perm-03c": list(seq(open("s12"), edit("ro", "Închide sarcina după ce rezultatul ei a fost aprobat."), async (h) => { await h.click("[data-perm-drawer] [data-perm-save]"); await h.wait(500); })),
      "perm-03d": list(seq(open("s12"), edit("ro", "Închide sarcina după ce rezultatul ei a fost aprobat."), async (h) => { await h.click("[data-perm-drawer] [data-perm-save]"); await h.wait(400); }), { permisiuni: "eroare" }),
      "perm-03e": list(open("d3")),
      "perm-03f": list(seq(open("d5"), edit("en", "Examines the case."), async (h) => { await h.click("[data-perm-drawer] .modal-close"); await h.wait(400); })),
      /* AC-10: the saved description in the list */
      /* reopened after the save: Modificat de / la = the signed-in user, now */
      "perm-03g": list(seq(open("s12"), edit("ro", "Închide sarcina după ce rezultatul ei a fost aprobat."), async (h) => { await h.click("[data-perm-drawer] [data-perm-save]"); await h.wait(500); }, open("s12")))
    };
  }

  function autDemoStates() {
    const ADMIN = "ansp-central-admin", LOCAL = "ansp-local-admin", SPEC = "ansp-specialist-chisinau";
    const LIST_A = "[data-registry-kind='autoritati'] tr[data-workplace-row], [data-registry-kind='autoritati'] .e-permits-empty:not(:has(.spinner))";
    const LIST_S = "[data-registry-kind='subdiviziuni'] tr[data-workplace-row], [data-registry-kind='subdiviziuni'] .e-permits-empty:not(:has(.spinner))";
    const PROFILE = "#aut-panel .e-permits-dosar-profil__section, #aut-panel .e-permits-empty";
    const DRAWER = "[data-aut-drawer]:not([hidden]) .drawer__body";
    const MODAL = "#case-action-modal.is-active";
    const CONFIRM = "#service-confirm-modal.is-active";
    const seq = (...steps) => async (h) => { for (const step of steps) await step(h); };
    const listA = (run, params, as = ADMIN) => ({ flow: "back-office", as, hash: "#authorities", params, ready: LIST_A, run });
    const listS = (run, params, as = ADMIN) => ({ flow: "back-office", as, hash: "#subdivisions", params, ready: LIST_S, run });
    const prof = (id, tab = "general", run, params, as = ADMIN) => ({ flow: "back-office", as, hash: `#autoritate/${id}/${tab}`, params, ready: PROFILE, run });
    const sub = (id, tab = "general", run, params, as = ADMIN) => ({ flow: "back-office", as, hash: `#subdiviziune/${id}/${tab}`, params, ready: PROFILE, run });
    const denied = (as, hash) => ({ flow: "back-office", as, hash, ready: "[data-reg-page]:not([hidden]) .e-permits-empty" });
    const rowMenu = (id) => async (h) => { const row = await h.find(`tr[data-workplace-row="${id}"]`); row.scrollIntoView({ block: "center", inline: "end" }); await h.wait(200); row.querySelector("[data-stack-menu-trigger]").click(); await h.wait(400); };
    const headMenu = async (h) => { await h.click(".e-permits-page-header [data-stack-menu-trigger]"); await h.wait(250); };
    const search = (q) => async (h) => { await h.fill("[data-workplace-search]", q); await h.wait(400); };
    const filters = async (h) => { await h.click("[data-workplace-filter-toggle]"); await h.wait(350); };
    const syncAll = async (h) => { await h.click("[data-aut-sync-all]"); await h.find(CONFIRM); };
    const yes = async (h) => { await h.click(`${CONFIRM} [data-service-confirm-ok]`); await h.wait(300); };
    const report = async (h) => { await h.find(`${MODAL} .e-permits-stack, ${MODAL} .e-permits-empty`); await h.wait(300); };
    const closeModal = async (h) => { await h.click(`${MODAL} [data-case-close]`); await h.wait(400); };
    const addAut = async (h) => { await h.click('[data-workplace-add-product="aut-new"]'); await h.find(`${DRAWER} #aut-idno`); };
    const idno = (v, fetch = true) => async (h) => { await addAut(h); await h.fill("#aut-idno", v, { leave: false }); if (fetch) { await h.click("[data-aut-mconnect-fetch]"); await h.wait(900); } };
    const editA = async (h) => { await h.click(".e-permits-page-header [data-aut-edit]"); await h.find(DRAWER); };
    const save = (sel) => async (h) => { await h.click(`[data-aut-drawer] ${sel}`); await h.wait(500); };
    const addSubList = async (h) => { await h.click('[data-workplace-add-product="sub-new"]'); await h.find(`${DRAWER} #aut-name`); };
    const fillSub = (name = "CSP Ungheni") => async (h) => {
      await h.fill("#aut-name", name);
      await h.fill("#aut-nameEn", "Public Health Centre Ungheni");
      await h.fill("#aut-nameRu", "ЦОЗ Унгены");
      await h.choose('[data-aut-field="type"]', "Subdiviziune de prestare servicii");
      await h.choose('[data-aut-field="raion"]', "Raionul Ungheni");
      await h.choose('[data-aut-field="localitate"]', "Ungheni");
      await h.choose('[data-aut-field="strada"]', "str. Națională");
      await h.fill("#aut-casa", "12");
      await h.choose('[data-aut-field="approvedBy"]', "De Supervizor");
    };
    /* Localități subordonate: open the shared multi-select, tick the raioane, Confirmă (keepOpen = leave the menu open) */
    const pickRaioane = async (h, names, keepOpen = false) => {
      await h.click("#fo-sub-raioane"); await h.wait(250);
      for (const n of names) { const o = await h.find(`#fo-sub-raioane-menu [data-value="${n}"]`); o.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true })); await h.wait(150); }
      if (!keepOpen) { await h.click("#fo-sub-raioane-menu [data-fo-subgen-confirm]"); await h.wait(250); }
      const body = document.querySelector("[data-aut-drawer] .drawer__body"); if (body) { body.scrollTop = body.scrollHeight; await h.wait(150); }
    };
    const editSub = async (h) => { await h.click(".e-permits-page-header [data-sub-edit]"); await h.find(`${DRAWER} #aut-name`); };
    return {
      /* US-89 — list, search, filters, empty, access */
      "aut-01": listA(),
      "aut-01a": listA(search("chișinău")),
      "aut-01b": listA(search("zzzz")),
      "aut-01c": listA(filters),
      "aut-01d": listA(null, { autoritati: "gol" }),
      "aut-01e": denied(SPEC, "#authorities"),
      "aut-01f": listA(rowMenu("aut-pmc")),
      "aut-01g": listA(rowMenu("aut-ansp")),
      "aut-01h": listA(null, { rssp: "niciodata" }),
      /* US-87 / US-112 — sync */
      "aut-02": listA(syncAll),
      "aut-02a": listA(seq(syncAll, yes)),
      "aut-02b": listA(seq(syncAll, yes, report)),
      "aut-02c": listA(seq(syncAll, yes, async (h) => { await h.find(".toast"); }), { rssp: "indisponibil" }),
      "aut-02d": listA(seq(syncAll, yes, report), { rssp: "intrerupt" }),
      "aut-02e": listA(null, { rssp: "in-curs" }),
      "aut-02f": prof("aut-mec", "general", seq(headMenu, async (h) => { await h.click("[data-aut-sync-one]"); await h.find(CONFIRM); }, yes, report)),
      "aut-02g": listA(null, { rssp: "auto-esuat" }),
      "aut-02h": listA(seq(syncAll, yes, report, closeModal)),
      /* US-88 — create */
      "aut-03": listA(addAut),
      "aut-03a": listA(idno("12345a", false)),
      "aut-03b": listA(idno("1003600150066")),
      "aut-03c": listA(idno("1002600031114"), { mconnect: "indisponibil" }),
      "aut-03d": listA(idno("1111111111111")),
      "aut-03e": listA(idno("1002600031114")),
      "aut-03f": listA(idno("1009600012345")),
      "aut-03g": listA(seq(idno("1002600031114"), async (h) => { await h.fill("#aut-website", "ast.md"); await h.fill("#aut-phone-0", "022123"); }, save("[data-aut-create-save]"))),
      "aut-03h": listA(seq(idno("1002600031114"), async (h) => { await h.fill("#aut-email", "office@ast.gov.md"); await h.click("[data-aut-drawer] [data-aut-drawer-close].modal-close"); await h.find(CONFIRM); })),
      "aut-03i": listA(seq(idno("1002600031114"), async (h) => { await h.choose('[data-aut-field="type"]', "Autoritatea de prestare servicii"); await h.fill("#aut-email", "office@ast.gov.md"); await h.fill("#aut-phone-0", "+37322296011"); }, save("[data-aut-create-save]")), { duplicat: "1" }),
      "aut-03j": listA(seq(idno("1002600031114"), async (h) => { await h.choose('[data-aut-field="type"]', "Autoritatea de prestare servicii"); await h.fill("#aut-email", "office@ast.gov.md"); await h.fill("#aut-phone-0", "+37322296011"); }, save("[data-aut-create-save]"), async (h) => { await h.find(PROFILE); await h.wait(300); })),
      /* US-90 — profile + update */
      "aut-04": prof("aut-pmc"),
      "aut-04a": prof("aut-pmc", "general", editA),
      "aut-04b": prof("aut-pmc", "general", seq(editA, async (h) => { await h.fill("#aut-email", ""); await h.fill("#aut-website", "chisinau"); await h.click("[data-aut-account-add]"); await h.fill("#aut-iban-1", "MD12"); }, save("[data-aut-edit-save]"))),
      "aut-04c": prof("aut-pmc", "general", seq(editA, async (h) => { await h.fill("#aut-website", "https://www.chisinau.md"); await h.click("[data-aut-phone-add]"); await h.fill("#aut-phone-1", "+37322201402"); }, save("[data-aut-edit-save]"))),
      "aut-04d": prof("aut-ansp"),
      "aut-04e": prof("aut-ansp", "general", editA),
      "aut-04f": prof("aut-pmc", "general", null, { rssp: "in-curs" }),
      "aut-04g": prof("aut-pmc", "general", seq(editA, async (h) => { await h.fill("#aut-website", "https://pmc.md"); window.GEAPAutoritati.startAutoSync(); await h.wait(400); })),
      "aut-04h": prof("aut-anre"),
      "aut-04i": prof("aut-anre", "general", editA),
      "aut-04j": prof("aut-anre", "general", seq(headMenu, async (h) => { await h.click("[data-aut-mconnect]"); await h.find(".toast"); })),
      "aut-04k": prof("aut-pmc", "general", seq(headMenu, async (h) => { await h.click("[data-aut-mconnect]"); await h.find(".toast"); }), { mconnect: "indisponibil" }),
      "aut-04l": prof("aut-pmc", "general", seq(editA, async (h) => { await h.fill("#aut-website", "https://www.chisinau.md"); }, save("[data-aut-edit-save]"), async (h) => { await h.click('[data-aut-tab="jurnal"]'); await h.wait(300); })),
      "aut-04m": prof("aut-pmc", "general", seq(editA, async (h) => { await h.fill("#aut-website", "https://pmc.md"); await h.click("[data-aut-drawer] [data-aut-drawer-close].modal-close"); await h.find(CONFIRM); })),
      /* US-91 — conversion after a sync */
      "aut-05": listA(seq(syncAll, yes, report, closeModal, async (h) => { await h.hash("#autoritate/aut-igsu/general"); await h.find(PROFILE); })),
      "aut-05a": listA(seq(syncAll, yes, report, closeModal, async (h) => { await h.hash("#autoritate/aut-igsu/jurnal"); await h.find("#aut-panel .e-permits-timeline, #aut-panel .e-permits-dosar-profil__section"); })),
      /* US-92 — activate / inactivate + cascade */
      "aut-06": prof("aut-igsu", "general", seq(headMenu, async (h) => { await h.click("[data-aut-deactivate]"); await h.find(MODAL); })),
      "aut-06a": prof("aut-igsu", "subdiviziuni", seq(headMenu, async (h) => { await h.click("[data-aut-deactivate]"); await h.find(MODAL); }, async (h) => { await h.click(`${MODAL} [data-aut-deactivate-confirm]`); await h.wait(500); })),
      "aut-06b": prof("aut-ccv", "subdiviziuni"),
      "aut-06c": prof("aut-ccv", "subdiviziuni", seq(headMenu, async (h) => { await h.click("[data-aut-activate]"); await h.wait(500); })),
      "aut-06d": listA(seq(syncAll, yes, report), { rssp: "" }),
      /* the Subdiviziuni tab of an authority */
      "aut-07": prof("aut-ansp", "subdiviziuni"),
      "aut-07a": prof("aut-anre", "subdiviziuni"),
      "aut-07b": prof("aut-ansp", "subdiviziuni", async (h) => { const b = await h.find('#aut-panel [data-sub-open="sub-csp-orhei"] [data-stack-menu-trigger]'); b.click(); await h.wait(300); }),
      /* US-95 — the subdivisions list */
      "aut-08": listS(),
      "aut-08a": listS(null, null, LOCAL),
      "aut-08b": listS(filters),
      "aut-08c": listS(search("zzzz")),
      "aut-08d": denied(SPEC, "#subdivisions"),
      "aut-08e": denied(LOCAL, "#subdiviziune/sub-anta-nord/general"),
      "aut-08f": listS(search("bălți")),
      "aut-08g": listS(null, { subdiviziuni: "gol" }),
      /* US-93 — create a subdivision */
      "aut-09": listS(addSubList),
      "aut-09a": listS(addSubList, null, LOCAL),
      "aut-09b": prof("aut-ansp", "subdiviziuni", async (h) => { await h.click("#aut-panel [data-sub-new-for]"); await h.find(`${DRAWER} #aut-name`); }),
      "aut-09c": listS(seq(addSubList, save("[data-sub-save]"))),
      "aut-09h": listS(seq(addSubList, async (h) => { await pickRaioane(h, ["Raionul Ungheni", "Municipiul Bălți"], true); })),
      "aut-09d": listS(seq(addSubList, async (h) => { await pickRaioane(h, ["Raionul Ungheni", "Municipiul Bălți"]); })),
      "aut-09e": prof("aut-ansp", "subdiviziuni", seq(async (h) => { await h.click("#aut-panel [data-sub-new-for]"); await h.find(`${DRAWER} #aut-name`); }, fillSub("CSP Bălți"), save("[data-sub-save]"), async (h) => { await h.find(CONFIRM); })),
      "aut-09f": listS(seq(addSubList, async (h) => { await h.choose('[data-aut-field="authorityId"]', "aut-ansp"); }, fillSub(), save("[data-sub-save]"), async (h) => { await h.find(PROFILE); })),
      "aut-09g": prof("aut-ansp", "subdiviziuni", seq(async (h) => { await h.click("#aut-panel [data-sub-new-for]"); await h.find(`${DRAWER} #aut-name`); }, fillSub(), save("[data-sub-save]"), async (h) => { await h.find(PROFILE); })),
      /* US-94 — update */
      "aut-10": sub("sub-csp-chisinau"),
      "aut-10a": sub("sub-csp-chisinau", "general", editSub),
      "aut-10b": sub("sub-csp-chisinau", "general", seq(editSub, async (h) => { await h.choose('[data-aut-field="type"]', "Subdiviziune de avizare"); await h.find(CONFIRM); })),
      "aut-10c": sub("sub-csp-chisinau", "general", seq(editSub, async (h) => { await h.fill("#aut-casa", "8"); await h.click("[data-aut-drawer] [data-aut-drawer-close].modal-close"); await h.find(CONFIRM); })),
      "aut-10d": sub("sub-csp-chisinau", "general", seq(editSub, async (h) => { await h.fill("#aut-casa", "8"); }, save("[data-sub-save]")), { conflict: "1" }),
      "aut-10e": sub("sub-csp-chisinau", "general", seq(editSub, async (h) => { await h.fill("#aut-casa", "8"); await h.fill("#aut-phone", "022"); await h.fill("#aut-email", "csp@"); }, save("[data-sub-save]"))),
      "aut-10f": sub("sub-csp-chisinau", "general", seq(editSub, async (h) => { await h.fill("#aut-casa", "8"); }, save("[data-sub-save]"))),
      "aut-10g": sub("sub-csp-chisinau", "general", null, null, LOCAL),
      /* the subdivision profile opened from the authority's tab: the top-bar chevron goes back to the authority */
      "aut-10i": sub("sub-csp-chisinau", "general", seq(editSub, async (h) => { await pickRaioane(h, ["Raionul Orhei"], true); })),
      "aut-10j": sub("sub-csp-chisinau", "general", seq(editSub, async (h) => { await pickRaioane(h, ["Raionul Orhei"]); }, save("[data-sub-save]"))),
      "aut-10h": prof("aut-ansp", "subdiviziuni", async (h) => { await h.click('#aut-panel [data-sub-open="sub-csp-balti"] .e-permits-stack__title'); await h.find(PROFILE); await h.wait(300); }),
      /* US-96 — activate / inactivate a subdivision */
      "aut-11": listS(seq(rowMenu("sub-csp-cahul"), async (h) => { await h.click('[data-sub-deactivate="sub-csp-cahul"]'); await h.find(CONFIRM); })),
      "aut-11a": listS(seq(rowMenu("sub-csp-cahul"), async (h) => { await h.click('[data-sub-deactivate="sub-csp-cahul"]'); await h.find(CONFIRM); }, yes, async (h) => { await h.find(".toast"); })),
      "aut-11b": sub("sub-csp-orhei", "general", seq(headMenu, async (h) => { await h.click("[data-sub-activate]"); await h.find(CONFIRM); }))
    };
  }

  function kpiDemoStates() {
    const ADMIN = "ansp-central-admin", LOCAL = "ansp-local-admin", SPEC = "ansp-specialist-chisinau";
    const LIST = "[data-registry-kind='kpi'] tr[data-workplace-row], [data-registry-kind='kpi'] .e-permits-empty";
    const list = (run, params, as = ADMIN) => ({ flow: "back-office", as, hash: "#kpi", ...(params ? { params } : {}), ready: LIST, delay: 900, run });
    const prof = (id, tab = "definitie", run, params, as = ADMIN) => ({ flow: "back-office", as, hash: `#kpi/${id}/${tab}`, ...(params ? { params } : {}), ready: "#kpi-panel", delay: 900, run });
    const seq = (...steps) => async (h) => { for (const step of steps) await step(h); };
    const C = "[data-kpi-editor]";
    const O = "[data-kpi-drawer='own']";
    const CONFIRM = "[data-service-confirm-ok]";
    const MENU = (id) => async (h) => { (await h.find(`tr[data-workplace-row="${id}"]`)).scrollIntoView({ block: "center" }); await h.wait(250); await h.click(`tr[data-workplace-row="${id}"] [data-stack-menu-trigger]`); await h.wait(200); };
    const nou = async (h) => { await h.click('[data-workplace-add-product="kpi-new"]'); await h.find(`${C} #kpi-c-domain`); };
    const next = async (h) => { await h.click(`${C} [data-kpi-next]`); await h.wait(200); };
    const step1 = async (h) => {
      await h.choose(`${C} select[data-kpi-field="domain"]`, "T");
      await h.fill("#kpi-c-name-ro", "Dosare finalizate în 5 zile", { leave: false });
    };
    const source = async (h) => { await h.choose(`${C} select[data-kpi-field="source"]`, "reg-dosare"); };
    const step2 = async (h) => {
      await source(h);
      await h.click(`${C} [data-kpi-rule-add="num"]`);
      await h.choose(`${C} select[data-kpi-rule="num|0"][data-kpi-rule-part="column"]`, "statut");
      await h.choose(`${C} select[data-kpi-rule="num|0"][data-kpi-rule-part="value"]`, "Finalizat");
      await h.click(`${C} [data-kpi-field="hasDen"]`);
      await h.choose(`${C} select[data-kpi-field="dateColumn"]`, "finalizat");
    };
    const verify = async (h) => { await h.click(`${C} [data-kpi-verify]`); await h.wait(1300); };
    const kpub = async (h) => { await h.click("[data-dosar-profil] [data-kpi-publish]"); await h.find("#kpi-publish-note"); };
    const kver = (nr) => async (h) => { await h.click(`#kpi-panel [data-kpi-ver-view="${nr}"]`); await h.find("#case-action-modal.is-active [data-case-modal-body]"); };
    const step3 = async (h) => { await h.fill("#kpi-c-target", "85", { leave: false }); await h.fill("#kpi-c-threshold", "5", { leave: false }); await h.click(`${C} [data-kpi-role][value="Supervizor"]`); };
    const filter = (applied) => async (h) => {
      window.GEAPShellApi.setRegistryFilters("kpi", applied);
      document.querySelector('[data-nav-item][data-nav-id="kpi"]').click(); await h.wait(700);
      const bar = document.querySelector("[data-workplace-filters]");
      const toggle = document.querySelector("[data-workplace-filter-toggle]");
      if (bar?.hidden && toggle && toggle.getClientRects().length && !toggle.classList.contains("e-permits-filter-trigger--icon")) { toggle.click(); await h.wait(400); }
    };
    return {
      /* US-400 — list */
      "kpi-01": list(),
      "kpi-01a": list(async (h) => { await h.click('[data-workplace-tab="globale"]'); await h.wait(300); }),
      "kpi-01b": list(async (h) => { await h.fill("[data-workplace-search]", "termen"); await h.wait(300); }),
      "kpi-01c": list(async (h) => { await h.fill("[data-workplace-search]", "zzz"); await h.wait(300); }),
      "kpi-01d": list(filter({ format: ["Procent"] })),
      "kpi-01e": list(null, { kpi: "gol" }),
      "kpi-01f": { flow: "back-office", as: ADMIN, hash: "#kpi", params: { kpi: "incarcare" }, ready: "[data-registry-kind='kpi'] .e-permits-empty", delay: 900 },
      "kpi-01g": list(MENU("kpi-t01")),
      "kpi-01h": list(null, null, LOCAL),
      "kpi-01i": list(async (h) => { await h.click('[data-workplace-tab="autoritati"]'); await h.wait(300); }),
      /* Feature AC — the menu only with „Gestionarea KPI” */
      "kpi-02": { flow: "back-office", as: SPEC, hash: "#kpi", ready: "[data-reg-page]:not([hidden]) .e-permits-empty", delay: 900 },
      "kpi-02a": { flow: "back-office", as: ADMIN, hash: "#kpi", params: { kpi: "fara-permisiune" }, ready: "[data-reg-page]:not([hidden]) .e-permits-empty", delay: 900 },
      /* US-399 — create */
      "kpi-03": list(nou),
      "kpi-03a": list(seq(nou, next)),
      "kpi-03b": list(seq(nou, step1, next, step2)),
      "kpi-03c": list(seq(nou, step1, next, step2, async (h) => { await h.choose(`${C} select[data-kpi-field="den.source"]`, "reg-acte"); }, next)),
      "kpi-03d": list(seq(nou, step1, next, step2, verify, async (h) => { (await h.find(`${C} [data-kpi-verify]`)).scrollIntoView({ block: "start" }); await h.wait(200); })),
      "kpi-03e": list(seq(nou, step1, next, step2, async (h) => { await h.click(`${C} [data-kpi-verify]`); (await h.find(`${C} [data-kpi-verify]`)).scrollIntoView({ block: "start" }); await h.wait(200); }), { kpi: "verificare-lenta" }),
      "kpi-03f": list(seq(nou, step1, next, step2, verify, async (h) => { (await h.find(`${C} [data-kpi-verify]`)).scrollIntoView({ block: "start" }); await h.wait(200); }), { kpi: "numitor-zero" }),
      "kpi-03g": list(seq(nou, step1, next, step2, verify, next, step3)),
      "kpi-03h": list(seq(nou, step1, next, step2, verify, next, step3, next)),
      /* kpi-publish-v1: the last step publishes (publish dialog → version 1), „Salvează schița” keeps a Schiță */
      "kpi-03i": list(seq(nou, step1, next, step2, verify, next, step3, next, async (h) => { await h.click(`${C} [data-kpi-publish]`); await h.fill("#kpi-publish-note", "KPI nou pentru supervizori.", { leave: false }); await h.click("[data-kpi-publish-confirm]"); await h.find("#kpi-panel"); })),
      "kpi-03j": list(seq(nou, step1, next, step2, next, next, async (h) => { await h.click(`${C} [data-kpi-draft]`); }), { kpi: "eroare" }),
      "kpi-03k": list(nou, null, LOCAL),
      "kpi-03l": list(seq(MENU("kpi-t02"), async (h) => { await h.click('[data-kpi-row-clone="kpi-t02"]'); await h.find(`${C} #kpi-c-name-ro`); })),
      "kpi-03n": list(seq(nou, step1)),
      "kpi-03m": list(seq(nou, step1, next, step2, async (h) => { await h.fill(`${C} [data-kpi-dict-search]`, "finaliz"); })),
      /* × with data → the leave confirmation */
      "kpi-03o": list(seq(nou, step1, async (h) => { await h.click(`${C} .e-permits-reg-editor__close`); await h.find(".modal-overlay.is-active"); await h.wait(300); })),
      /* US-401 — edit */
      "kpi-04": prof("kpi-t01"),
      "kpi-04a": prof("kpi-t01", "tinta"),
      /* the band label near the edges: centred on the marker, shifted inside the card (?kpi=marker-stanga / marker-dreapta) */
      "kpi-04j": prof("kpi-t01", "tinta", null, { kpi: "marker-stanga" }),
      "kpi-04k": prof("kpi-t01", "tinta", null, { kpi: "marker-dreapta" }),
      "kpi-04b": prof("kpi-t01", "tinta", async (h) => { await h.fill("#kpi-e-target", "92", { leave: false }); await h.click('#kpi-panel [data-kpi-role][value="Director"]'); }),
      "kpi-04c": prof("kpi-t01", "definitie", seq(async (h) => { await h.fill("#kpi-e-name-ro", "", { leave: false }); }, async (h) => { await h.click("[data-kpi-save]"); })),
      "kpi-04d": prof("kpi-t01", "tinta", seq(async (h) => { await h.fill("#kpi-e-target", "92", { leave: false }); }, async (h) => { await h.click("[data-profile-changes]"); })),
      "kpi-04e": prof("kpi-t01", "tinta", seq(async (h) => { await h.fill("#kpi-e-target", "92", { leave: false }); }, async (h) => { await h.click("[data-kpi-save]"); }, async (h) => { await h.click('[data-kpi-tab="istoric"]'); })),
      "kpi-04f": prof("kpi-t02", "definitie", async (h) => { await h.fill("#kpi-panel [data-kpi-dict-search]", "durat", { leave: false }); }),
      "kpi-04g": prof("kpi-c03"),
      "kpi-04h": prof("kpi-d02", "definitie", null, null, LOCAL),
      "kpi-04i": prof("kpi-t01", "definitie", async (h) => { await h.click('#kpi-panel [data-kpi-field="hasDen"]'); await h.choose('#kpi-panel select[data-kpi-field="format"]', "percent"); await h.click("[data-kpi-save]"); }),
      /* US-402 — deactivate / activate */
      "kpi-05": list(seq(MENU("kpi-v01"), async (h) => { await h.click('[data-kpi-row-toggle="kpi-v01"]'); })),
      "kpi-05a": list(seq(MENU("kpi-v01"), async (h) => { await h.click('[data-kpi-row-toggle="kpi-v01"]'); }, async (h) => { await h.click(CONFIRM); })),
      "kpi-05b": prof("kpi-v01", "tinta", async (h) => { await h.click("#kpi-panel [data-kpi-active]"); }),
      /* US-519 — inheritance, deactivation for the authority */
      "kpi-06": prof("kpi-t01", "definitie", null, null, LOCAL),
      "kpi-06a": list(seq(MENU("kpi-c01"), async (h) => { await h.click('[data-kpi-row-auth="kpi-c01"]'); }), null, LOCAL),
      "kpi-06b": prof("kpi-v02", "valori", null, null, LOCAL),
      "kpi-06c": prof("kpi-t01", "valori"),
      "kpi-06d": prof("kpi-t01", "tinta", null, null, LOCAL),
      /* US-520 — own values */
      "kpi-07": prof("kpi-t01", "valori", null, null, LOCAL),
      "kpi-07a": prof("kpi-c02", "valori", async (h) => { await h.click("#kpi-panel [data-kpi-own-add]"); await h.find(`${O} #kpi-o-target`); }, null, LOCAL),
      "kpi-07b": prof("kpi-c02", "valori", seq(async (h) => { await h.click("#kpi-panel [data-kpi-own-add]"); await h.find(`${O} #kpi-o-target`); }, async (h) => { await h.click(`${O} [data-kpi-own-save]`); }), null, LOCAL),
      "kpi-07c": prof("kpi-t01", "valori", async (h) => { await h.click('#kpi-panel [data-kpi-own-edit="own-2"]'); await h.find(`${O} #kpi-o-target`); }, null, LOCAL),
      "kpi-07d": prof("kpi-t01", "valori", seq(async (h) => { const edit = await h.find('#kpi-panel [data-kpi-own-edit="own-3"]'); edit.closest(".e-permits-stack__item").querySelector("[data-stack-menu-trigger]").click(); await h.wait(300); }, async (h) => { await h.click('#kpi-panel [data-kpi-own-remove="own-3"]'); }), null, LOCAL),
      "kpi-07f": prof("kpi-t01", "valori", seq(async (h) => { await h.click("#kpi-panel [data-kpi-own-add]"); await h.find(`${O} #kpi-o-target`); }, async (h) => { await h.choose(`${O} select[data-kpi-field="level"]`, "Rol"); await h.wait(200); }), null, LOCAL),
      "kpi-07e": prof("kpi-c02", "valori", seq(async (h) => { await h.click("#kpi-panel [data-kpi-own-add]"); await h.find(`${O} #kpi-o-target`); }, async (h) => { await h.fill("#kpi-o-target", "6", { leave: false }); await h.fill("#kpi-o-threshold", "1", { leave: false }); }, async (h) => { await h.click(`${O} [data-kpi-own-save]`); }), null, LOCAL),
      /* US-521 — alerts + notification of the responsible roles */
      "kpi-08": prof("kpi-t01", "alerte", null, null, LOCAL),
      "kpi-08a": prof("kpi-t01", "alerte"),
      "kpi-08b": prof("kpi-v01", "alerte"),
      "kpi-08c": prof("kpi-v02", "alerte", null, null, LOCAL),
      "kpi-08d": list(async (h) => { await h.click(".e-permits-shell__icon-button--notification"); await h.find("#notif-drawer [data-notif-body]"); }, null, LOCAL),
      "kpi-08e": prof("kpi-t01", "istoric"),
      /* the details: an Istoric event (Modificări old → new) · an alert (band + notified + the alert's events) · the bell link */
      "kpi-08f": prof("kpi-t01", "istoric", async (h) => { await h.click('#kpi-panel [data-kpi-event="4"] .e-permits-timeline__link'); await h.find("#dosar-detail-modal.is-active"); }),
      /* aud-263-v1: the KPI Istoric entry = the shared audit record + the „Modificări” table (list rows Adăugat / Eliminat) */
      "aud-263-06": prof("kpi-t01", "istoric", async (h) => { const item = [...document.querySelectorAll("#kpi-panel [data-kpi-event]")].find((el) => /Roluri responsabile/.test(el.textContent)); item?.querySelector(".e-permits-timeline__link")?.click(); (await h.find("#dosar-detail-modal.is-active .e-permits-audit-changes")).scrollIntoView({ block: "start" }); await h.wait(200); }),
      "kpi-08g": prof("kpi-t01", "alerte", async (h) => { await h.click('#kpi-panel [data-kpi-alert="0"] .e-permits-timeline__link'); await h.find("#dosar-detail-modal.is-active"); }, null, LOCAL),
      "kpi-08h": list(seq(async (h) => { await h.click(".e-permits-shell__icon-button--notification"); await h.find("#notif-drawer [data-notif-body]"); }, async (h) => { await h.click('#notif-drawer a[href="#kpi/kpi-t01/alerte/0"]'); await h.find("#dosar-detail-modal.is-active"); }), null, LOCAL),

      /* kpi-publish-v1 (PO: „Publicare cum avem pentru altele”) — draft · publish · versions, the widget model */
      "kpi-09": prof("kpi-d01"),
      "kpi-09a": prof("kpi-d01", "definitie", async (h) => { await h.click("[data-kpi-pending]"); await h.wait(400); }),
      "kpi-09b": prof("kpi-d01", "definitie", kpub),
      "kpi-09c": prof("kpi-d01", "definitie", seq(kpub, async (h) => { await h.click("[data-kpi-publish-confirm]"); })),
      "kpi-09d": prof("kpi-d01", "definitie", seq(kpub, async (h) => { await h.fill("#kpi-publish-note", "Ținta scade la 8%; directorul primește alertele.", { leave: false }); await h.click("[data-kpi-publish-confirm]"); await h.wait(500); })),
      "kpi-09e": prof("kpi-t01", "tinta", seq(async (h) => { await h.fill("#kpi-e-target", "92", { leave: false }); }, async (h) => { await h.click("[data-kpi-save]"); await h.wait(300); })),
      "kpi-09f": prof("kpi-t01", "versiuni"),
      "kpi-09g": prof("kpi-t01", "versiuni", kver(1)),
      "kpi-09h": prof("kpi-t01", "versiuni", async (h) => { await h.click("[data-kpi-compare-open]"); await h.scroll("#kpi-compare-title"); }),
      "kpi-09i": prof("kpi-d01", "versiuni", async (h) => { await h.click("[data-kpi-compare-open]"); await h.scroll("#kpi-compare-title"); }),
      "kpi-09j": prof("kpi-t01", "versiuni", seq(kver(1), async (h) => { await h.click('[data-kpi-ver-restore="1"]'); await h.find("#kpi-restore-note"); })),
      "kpi-09k": prof("kpi-t01", "versiuni", seq(kver(1), async (h) => { await h.click('[data-kpi-ver-restore="1"]'); await h.fill("#kpi-restore-note", "Revenim la ținta de 85% până la finalul anului.", { leave: false }); await h.click("[data-kpi-restore-confirm]"); await h.wait(500); })),
      "kpi-09l": prof("kpi-d01", "istoric"),
      "kpi-09m": list(seq(nou, step1, next, step2, verify, next, step3, next, async (h) => { await h.click(`${C} [data-kpi-publish]`); await h.find("#kpi-publish-note"); })),
      "kpi-09n": list(seq(nou, step1, async (h) => { await h.click(`${C} [data-kpi-draft]`); await h.find("#kpi-panel"); await h.wait(300); })),
      "kpi-09o": prof("kpi-t01", "definitie", async (h) => { await h.click("[data-dosar-profil] .e-permits-page-header__actions [data-stack-menu-trigger]"); await h.wait(200); }),
      "kpi-09p": list(async (h) => { (await h.find('tr[data-workplace-row="kpi-d01"]')).scrollIntoView({ block: "center" }); await h.wait(200); })
    };
  }

  function widDemoStates() {
    /* AUTH = a user holding «Gestionarea widget-urilor» at authority level (ANSP), not the Administrator central (Feature
       96501 rev 18 wording; the demo account id stays) */
    const ADMIN = "ansp-central-admin", AUTH = "ansp-local-admin", SPEC = "ansp-specialist-chisinau", SUP = "ansp-supervisor-chisinau";
    const LIST = "[data-registry-kind='widgete'] tr[data-workplace-row], [data-registry-kind='widgete'] .e-permits-empty";
    const list = (run, params, as = ADMIN) => ({ flow: "back-office", as, hash: "#widgete", ...(params ? { params } : {}), ready: LIST, delay: 900, run });
    const prof = (id, tab = "configurare", run, params, as = ADMIN) => ({ flow: "back-office", as, hash: `#widget/${id}/${tab}`, ...(params ? { params } : {}), ready: "#wid-panel", delay: 900, run });
    const seq = (...steps) => async (h) => { for (const step of steps) await step(h); };
    /* edit = the profile page (the ntpl editor), settings left, the big preview right; create / clone = the create sheet
       (sheet-page-v1: the KPI create sheet structure, 5 steps, every step form | preview) */
    const ED = "#wid-panel";
    const C = "[data-wid-editor]";
    const CONFIRM = "[data-service-confirm-ok]";
    const MENU = (id) => async (h) => { (await h.find(`tr[data-workplace-row="${id}"]`)).scrollIntoView({ block: "center" }); await h.wait(250); await h.click(`tr[data-workplace-row="${id}"] [data-stack-menu-trigger]`); await h.wait(200); };
    const HMENU = async (h) => { await h.click("[data-dosar-profil] .e-permits-page-header__actions [data-stack-menu-trigger]"); await h.wait(200); };
    const nou = async (h) => { await h.click('[data-workplace-add-product="wid-new"]'); await h.find(`${C} #wid-e-title-ro`); };
    const to = (sel) => async (h) => { await h.scroll(`${ED} ${sel}`); };
    const at = (sel) => async (h) => { await h.scroll(`${C} ${sel}`); };
    const next = async (h) => { await h.click(`${C} [data-wid-next]`); await h.wait(250); };
    const step1 = async (h) => { await h.fill("#wid-e-title-ro", "Dosare pe servicii", { leave: false }); await h.choose(`${C} select[data-wid-field="source"]`, "reg-dosare"); };
    const pick = (type) => async (h) => { await h.click(`${C} .e-permits-wid-type:has(input[value="${type}"])`); await h.wait(300); };
    const kpi = (id = "kpi-t01") => async (h) => { await h.choose(`${C} select[data-wid-field="kpi"]`, id); await h.wait(200); };
    const langs = async (h) => { await h.fill("#wid-e-title-ru", "Дела по услугам", { leave: false }); await h.fill("#wid-e-title-en", "Files by service", { leave: false }); };
    /* step 2 „Tip” with the type chosen; to(step) = Continuă up to that step */
    const typed = (type) => seq(nou, step1, next, pick(type));
    const upTo = (n) => async (h) => { for (let s = 2; s < n; s += 1) await next(h); };
    /* step 3: the secondary criterion (stacked / line) — a non-status field keeps the palette (chart-status-v1) */
    const bySecondary = (key) => async (h) => { await h.choose(`${C} select[data-wid-field="secondary"]`, key); await h.wait(200); };
    const gallery = seq(nou, step1, next);
    const typeState = (type, ...more) => list(seq(typed(type), ...more, at(`.e-permits-wid-type:has(input[value="${type}"])`)));
    const publish = async (h) => { await h.click("[data-wid-publish]"); await h.find("#wid-publish-note"); };
    const publishNote = (text) => async (h) => { await h.fill("#wid-publish-note", text, { leave: false }); await h.click("[data-wid-publish-confirm]"); };
    const filter = (applied) => async (h) => {
      window.GEAPShellApi.setRegistryFilters("widgete", applied);
      document.querySelector('[data-nav-item][data-nav-id="widgete"]').click(); await h.wait(700);
      const bar = document.querySelector("[data-workplace-filters]");
      const toggle = document.querySelector("[data-workplace-filter-toggle]");
      if (bar?.hidden && toggle && toggle.getClientRects().length && !toggle.classList.contains("e-permits-filter-trigger--icon")) { toggle.click(); await h.wait(400); }
    };
    /* a version entry of the „Versiuni publicate” timeline opens its window (Compară · Restaurează · Închide) */
    const verOpen = (nr) => async (h) => { await h.click(`#wid-panel [data-wid-ver-view="${nr}"]`); await h.find("#case-action-modal.is-active [data-case-modal-body]"); };
    return {
      /* US-404 — list */
      "wid-01": list(),
      "wid-01a": list(async (h) => { await h.click('[data-workplace-tab="globale"]'); await h.wait(300); }),
      "wid-01b": list(async (h) => { await h.fill("[data-workplace-search]", "dosare"); await h.wait(300); }),
      "wid-01c": list(async (h) => { await h.fill("[data-workplace-search]", "zzz"); await h.wait(300); }),
      "wid-01d": list(filter({ tip: ["Bare"] })),
      "wid-01e": list(null, { widget: "gol" }),
      "wid-01f": { flow: "back-office", as: ADMIN, hash: "#widgete", params: { widget: "incarcare" }, ready: "[data-registry-kind='widgete'] .e-permits-empty", delay: 900 },
      "wid-01g": list(MENU("WGT-0003")),
      "wid-01h": list(null, null, AUTH),
      "wid-01i": list(null, { widget: "supervizor" }, SUP),
      /* Feature AC — the menu only with „Gestionarea widget-urilor” */
      "wid-02": { flow: "back-office", as: SPEC, hash: "#widgete", ready: "[data-reg-page]:not([hidden]) .e-permits-empty", delay: 900 },
      "wid-02a": { flow: "back-office", as: ADMIN, hash: "#widgete", params: { widget: "fara-permisiune" }, ready: "[data-reg-page]:not([hidden]) .e-permits-empty", delay: 900 },
      "wid-02b": { flow: "back-office", as: SUP, hash: "#widgete", ready: "[data-reg-page]:not([hidden]) .e-permits-empty", delay: 900 },
      /* US-403 — create with the live preview (the type gallery, every type) */
      "wid-03": list(nou),
      "wid-03a": list(seq(nou, async (h) => { await h.click(`${C} [data-wid-next]`); })),
      "wid-03b": list(gallery),
      "wid-03c": typeState("bars"),
      "wid-03d": typeState("stacked"),
      "wid-03e": typeState("line"),
      "wid-03f": typeState("pie"),
      "wid-03g": typeState("aggTable"),
      "wid-03h": typeState("heatmap"),
      "wid-03i": typeState("funnel"),
      "wid-03j": typeState("treemap"),
      "wid-03k": typeState("control"),
      "wid-03l": typeState("tile"),
      "wid-03m": typeState("rowTable"),
      "wid-03m1": list(seq(typed("rowTable"), next, async (h) => { await h.click(`${C} [data-wid-rule-add]`); await h.choose(`${C} select[data-wid-rule="0"][data-wid-rule-part="column"]`, "statut"); await h.choose(`${C} select[data-wid-rule="0"][data-wid-rule-part="value"]`, "Suspendat"); }, at("[data-wid-rule-add]"))),
      /* KPI from the catalogue on ANY type (Feature rev 18): value per category, „Ținta” line / value, no „Ce se măsoară” */
      "wid-03n": list(seq(nou, step1, next, kpi(), pick("bars"), at("#wid-e-kpi"))),
      "wid-03n1": list(seq(nou, step1, next, kpi(), pick("line"), at("#wid-e-kpi"))),
      "wid-03n2": list(seq(nou, step1, next, kpi(), pick("pie"), at("#wid-e-kpi"))),
      "wid-03n3": list(seq(nou, step1, next, kpi(), pick("heatmap"), at("#wid-e-kpi"))),
      "wid-03n4": list(seq(nou, step1, next, kpi(), pick("funnel"), at("#wid-e-kpi"))),
      "wid-03n5": list(seq(nou, step1, next, kpi(), pick("stacked"), next)),
      "wid-03n6": list(seq(nou, step1, next, kpi(), pick("aggTable"), at("#wid-e-kpi"))),
      "wid-03n7": list(seq(nou, step1, next, kpi(), pick("treemap"), at("#wid-e-kpi"))),
      "wid-03o": list(seq(typed("heatmap"), next, async (h) => { await h.choose(`${C} select[data-wid-field="secondary"]`, ""); }, next)),
      "wid-03p": list(seq(typed("bars"), next, async (h) => { await h.choose(`${C} select[data-wid-field="measure"]`, "sum"); }, at("#wid-e-column"))),
      "wid-03q": list(seq(typed("bars"), next, async (h) => { await h.choose(`${C} select[data-wid-field="primary"]`, "autoritate"); await h.choose(`${C} select[data-wid-field="order"]`, "valueDesc"); await h.click(`${C} [data-wid-rule-add]`); await h.choose(`${C} select[data-wid-rule="0"][data-wid-rule-part="column"]`, "inTermen"); await h.choose(`${C} select[data-wid-rule="0"][data-wid-rule-part="value"]`, "Nu"); await h.choose(`${C} select[data-wid-field="compare"]`, "prevWeek"); }, at("[data-wid-rule-add]"))),
      "wid-03r": list(seq(typed("bars"), upTo(4), async (h) => { await h.click(`${C} [data-wid-field="threshold.on"]`); await h.fill("#wid-e-threshold", "100", { leave: false }); }, at("#wid-e-threshold"))),
      "wid-03r1": list(seq(typed("bars"), upTo(4), at("#wid-e-visibility")), null, AUTH),
      "wid-03r2": list(seq(typed("bars"), upTo(4), at("#wid-e-visibility")), { widget: "supervizor" }, SUP),
      "wid-03s": list(seq(typed("bars"), upTo(5), publish)),
      "wid-03t": list(seq(nou, step1, langs, next, pick("aggTable"), upTo(4), async (h) => { await h.choose(`${C} select[data-wid-field="width"]`, "full"); })),
      "wid-03t1": list(seq(typed("aggTable"), upTo(4), async (h) => { await h.choose(`${C} select[data-wid-field="width"]`, "third"); }, async (h) => { await h.click(`${C} [data-wid-zoom]`); await h.find("#case-action-modal.is-active .e-permits-wid-card"); })),
      "wid-03u": list(seq(nou, step1, langs, next, pick("bars"), upTo(5), publish)),
      "wid-03v": list(seq(nou, step1, langs, next, pick("bars"), upTo(5), publish, publishNote("Widget nou pentru directori."), async (h) => { await h.wait(500); })),
      "wid-03w": list(seq(typed("bars"), async (h) => { await h.click(`${C} [data-wid-save]`); await h.wait(400); })),
      "wid-03x": list(seq(typed("bars"), async (h) => { await h.click(`${C} [data-wid-save]`); }), { widget: "eroare" }),
      "wid-03y": list(seq(typed("bars"), async (h) => { await h.click(`${C} .e-permits-reg-editor__close`); await h.find("#service-confirm-modal.is-active [data-service-confirm-ok]"); })),
      /* the 5 steps of the create sheet: 3 „Date afișate”, 4 „Aspect și acces”, 5 „Revizuire” */
      "wid-03z": list(seq(typed("bars"), next)),
      "wid-03z1": list(seq(typed("bars"), upTo(4))),
      "wid-03z2": list(seq(nou, step1, langs, next, pick("bars"), upTo(5))),
      "wid-03z3": list(seq(nou, step1, next, kpi(), pick("pie"), upTo(5))),
      /* US-405 — edit (the same page) */
      "wid-04": prof("WGT-0005"),
      "wid-04a": prof("WGT-0005", "configurare", to("#wid-e-measure")),
      "wid-04b": prof("WGT-0001", "configurare", async (h) => { await h.choose(`${ED} select[data-wid-field="compare"]`, "prevMonth"); }),
      "wid-04c": prof("WGT-0001", "configurare", seq(async (h) => { await h.choose(`${ED} select[data-wid-field="compare"]`, "prevMonth"); }, async (h) => { await h.click("[data-wid-save]"); })),
      "wid-04d": prof("WGT-0001", "configurare", seq(async (h) => { await h.choose(`${ED} select[data-wid-field="compare"]`, "prevMonth"); }, async (h) => { document.querySelector('[data-nav-item][data-nav-id="widgete"]').click(); await h.find("#service-confirm-modal.is-active [data-service-confirm-ok]"); })),
      "wid-04e": prof("WGT-0001", "configurare", null, null, AUTH),
      "wid-04f": prof("WGT-0007"),
      "wid-04h": prof("WGT-0007", "configurare", async (h) => { await h.click("[data-wid-pending]"); await h.wait(400); }),
      "wid-04g": prof("WGT-0006", "configurare", to("#wid-e-visibility"), null, AUTH),
      /* „Culori” (chart-palette-v2, v4 categorical keys): step 4 with Caldă chosen (preview redrawn), a profile with a non-default palette
         (Caldă, stacked bars; Intensă, heat map), the Culori change among the unpublished changes, the review step */
      "wid-04p": list(seq(typed("stacked"), next, bySecondary("tip"), next, async (h) => { await h.click(`${C} #wid-e-palette input[value="warm"]`); await h.wait(250); }, at("#wid-e-palette"))),
      "wid-04q": prof("WGT-0003"),
      "wid-04r": prof("WGT-0004"),
      "wid-04s": prof("WGT-0003", "configurare", async (h) => { await h.click(`${ED} #wid-e-palette input[value="calm"]`); await h.wait(250); await h.scroll(`${ED} #wid-e-palette`); }),
      "wid-04t": list(seq(typed("stacked"), next, bySecondary("tip"), next, async (h) => { await h.click(`${C} #wid-e-palette input[value="neutral"]`); await h.wait(250); }, next)),
      /* chart-status-v1: the stacked split by „Statut dosar” (fixed status colours) → „Culori” disabled with the reason */
      "wid-04u": list(seq(typed("stacked"), upTo(4), at("#wid-e-palette"))),
      /* chart-palette-v4: the categorical palettes on other chart types (step 4, preview beside „Culori”) — Sectoare in Calmă,
         Treemap in Rece, Linie (split by Tip) in Intensă; Sectoare by „Statut dosar” = the fixed status colours */
      "wid-04v": list(seq(typed("pie"), upTo(4), async (h) => { await h.click(`${C} #wid-e-palette input[value="calm"]`); await h.wait(250); }, at("#wid-e-palette"))),
      "wid-04w": list(seq(typed("treemap"), upTo(4), async (h) => { await h.click(`${C} #wid-e-palette input[value="cool"]`); await h.wait(250); }, at("#wid-e-palette"))),
      "wid-04x": list(seq(typed("line"), next, bySecondary("tip"), next, async (h) => { await h.click(`${C} #wid-e-palette input[value="intense"]`); await h.wait(250); }, at("#wid-e-palette"))),
      "wid-04y": list(seq(typed("pie"), next, async (h) => { await h.choose(`${C} select[data-wid-field="primary"]`, "statut"); await h.wait(200); }, next, at("#wid-e-palette"))),
      /* US-406 — publish */
      "wid-05": prof("WGT-0007", "configurare", publish),
      "wid-05a": prof("WGT-0005", "configurare", publish),
      "wid-05b": prof("WGT-0007", "configurare", seq(publish, publishNote("Comparație cu trimestrul precedent."), async (h) => { await h.click('[data-wid-tab="versiuni"]'); })),
      "wid-05c": prof("WGT-0007", "configurare", seq(publish, async (h) => { await h.click("[data-wid-publish-confirm]"); })),
      "wid-05d": prof("WGT-0001", "configurare", null, { widget: "eroare-date" }),
      "wid-05e": prof("WGT-0010", "configurare", null, { widget: "eroare-date" }, AUTH),
      /* US-407 — deactivate / activate */
      "wid-06": list(seq(MENU("WGT-0003"), async (h) => { await h.click('[data-wid-row-toggle="WGT-0003"]'); })),
      "wid-06a": list(seq(MENU("WGT-0003"), async (h) => { await h.click('[data-wid-row-toggle="WGT-0003"]'); }, async (h) => { await h.click(CONFIRM); })),
      "wid-06b": prof("WGT-0013"),
      "wid-06c": prof("WGT-0013", "configurare", seq(HMENU, async (h) => { await h.click("[data-wid-toggle]"); })),
      "wid-06d": list(seq(MENU("WGT-0001"), async (h) => { await h.click('[data-wid-row-auth="WGT-0001"]'); }), null, AUTH),
      "wid-06e": prof("WGT-0009", "configurare", null, null, AUTH),
      /* US-408 — versions (the timeline), compare, restore */
      "wid-07": prof("WGT-0001", "versiuni"),
      "wid-07a": prof("WGT-0001", "versiuni", async (h) => { await h.hover("#wid-panel [data-wid-ver-view=\"1\"]"); }),
      "wid-07b": prof("WGT-0001", "versiuni", verOpen(1)),
      "wid-07c": prof("WGT-0001", "versiuni", async (h) => { await h.click("[data-wid-compare-open]"); await h.scroll("#wid-compare-title"); }),
      "wid-07d": prof("WGT-0001", "versiuni", seq(verOpen(1), async (h) => { await h.click('[data-wid-ver-compare="1"]'); await h.scroll("#wid-compare-title"); })),
      "wid-07e": prof("WGT-0001", "versiuni", seq(verOpen(1), async (h) => { await h.click('[data-wid-ver-restore="1"]'); await h.find("#wid-restore-note"); })),
      "wid-07f": prof("WGT-0001", "versiuni", seq(verOpen(1), async (h) => { await h.click('[data-wid-ver-restore="1"]'); await h.fill("#wid-restore-note", "Revenim la lățimea de jumătate.", { leave: false }); await h.click("[data-wid-restore-confirm]"); })),
      "wid-07g": prof("WGT-0001", "istoric"),
      /* aud-263-v1: the widget Istoric „Modificarea widget-ului” → the shared „Modificări” table */
      "aud-263-05": prof("WGT-0001", "istoric", async (h) => { await h.click("#wid-panel [data-wid-event] .e-permits-timeline__link", "Modificarea widget-ului"); (await h.find("#dosar-detail-modal.is-active .e-permits-audit-changes")).scrollIntoView({ block: "start" }); await h.wait(200); }),
      "wid-07h": prof("WGT-0007", "versiuni", async (h) => { await h.click("[data-wid-compare-open]"); await h.scroll("#wid-compare-title"); }),
      "wid-07i": prof("WGT-0005", "versiuni"),
      /* US-409 — aggregation on the source: every type on real data, perimeter, no access, refresh, drill-down */
      "wid-08": prof("WGT-0003"),
      "wid-08a": prof("WGT-0007"),
      "wid-08b": prof("WGT-0004"),
      "wid-08c": prof("WGT-0001", "configurare", async (h) => { await h.click('#wid-panel [data-wid-viewas="fara-acces"]'); }),
      "wid-08d": prof("WGT-0001", "configurare", async (h) => { await h.click("#wid-panel [data-wid-refresh]"); await h.wait(100); }),
      "wid-08e": prof("WGT-0001", "configurare", async (h) => { await h.click("#wid-panel [data-wid-drill]"); }),
      "wid-08f": prof("WGT-0004", "configurare", null, null, AUTH),
      "wid-08g": prof("WGT-0002"),
      "wid-08h": prof("WGT-0011"),
      "wid-08i": prof("WGT-0009"),
      "wid-08j": prof("WGT-0008"),
      "wid-08k": prof("WGT-0010"),
      "wid-08l": prof("WGT-0006"),
      "wid-08m": prof("WGT-0012"),
      "wid-08n": prof("WGT-0005"),
      "wid-08o": prof("WGT-0001", "configurare", null, { widget: "fara-acces" }),
      "wid-08p": prof("WGT-0007", "configurare", async (h) => { await h.click("[data-wid-zoom]"); await h.find("#case-action-modal.is-active .e-permits-wid-card"); }),
      /* clone (Feature AC: a new Schiță with another ID) */
      "wid-09": list(seq(MENU("WGT-0001"), async (h) => { await h.click('[data-wid-row-clone="WGT-0001"]'); await h.find(`${C} #wid-e-title-ro`); })),
      "wid-09a": list(seq(MENU("WGT-0004"), async (h) => { await h.click('[data-wid-row-clone="WGT-0004"]'); await h.find(`${C} #wid-e-title-ro`); }, async (h) => { await h.click(`${C} [data-wid-goto="4"]`); await h.wait(250); }, at("#wid-e-visibility")), null, AUTH),
      "wid-09b": list(seq(MENU("WGT-0001"), async (h) => { await h.click('[data-wid-row-clone="WGT-0001"]'); await h.find(`${C} #wid-e-title-ro`); }, async (h) => { await h.click(`${C} [data-wid-save]`); })),
      /* audit (Feature rev 18): every operation also goes to the unique Jurnalul de audit (US-262 record, MLog) — the
         Istoric entry opens it */
      "wid-09c": prof("WGT-0007", "configurare", seq(publish, publishNote("Comparație cu trimestrul precedent."), async (h) => { await h.wait(400); await h.click('[data-wid-tab="istoric"]'); await h.wait(250); await h.click('#wid-panel [data-wid-event="0"] .e-permits-timeline__link'); await h.find("#dosar-detail-modal.is-active, #dosar-detail-modal[aria-hidden='false']"); }))
    };
  }

  function rptDemoStates() {
    const ADMIN = "ansp-central-admin", AUTH = "ansp-local-admin", SPEC = "ansp-specialist-chisinau";
    const LIST = "[data-registry-kind='rapoarte'] li[data-workplace-row], [data-registry-kind='rapoarte'] .e-permits-empty";
    const list = (run, params, as = ADMIN) => ({ flow: "back-office", as, hash: "#rapoarte", ...(params ? { params } : {}), ready: LIST, delay: 900, run });
    const prof = (id, tab = "configurare", run, params, as = ADMIN) => ({ flow: "back-office", as, hash: `#raport/${id}/${tab}`, ...(params ? { params } : {}), ready: "#rpt-panel", delay: 900, run });
    const seq = (...steps) => async (h) => { for (const step of steps) await step(h); };
    const C = "[data-rpt-editor]";
    const DR = "[data-rpt-drawer]";
    const MENU = (id) => async (h) => { (await h.find(`li[data-workplace-row="${id}"]`)).scrollIntoView({ block: "center" }); await h.wait(250); await h.click(`li[data-workplace-row="${id}"] [data-stack-menu-trigger]`); await h.wait(200); };
    const nou = async (h) => { await h.click('[data-workplace-add-product="rpt-new"]'); await h.find(`${C} #rpt-e-name-ro`); };
    const next = async (h) => { await h.click(`${C} [data-rpt-next]`); await h.wait(250); };
    const at = (sel) => async (h) => { await h.scroll(`${C} ${sel}`); };
    const step1 = async (h) => {
      await h.click(`${C} #rpt-e-category`);
      await h.click(`${C} [data-rpt-pick="category|tabelar"]`);
      await h.choose(`${C} select[data-rpt-field="source"]`, "reg-dosare");
      await h.fill("#rpt-e-name-ro", "Raport dosare finalizate pe serviciu", { leave: false });
    };
    const langs = async (h) => { await h.fill("#rpt-e-name-ru", "Отчёт о завершённых делах", { leave: false }); await h.fill("#rpt-e-name-en", "Closed files by service", { leave: false }); };
    /* „Adaugă coloană ▾” (rpt-add-menu-v1): open the dropdown, then pick the kind */
    const addKind = (kind, root = C) => async (h) => { await h.click(`${root} [data-rpt-add-trigger]`); await h.wait(150); await h.click(`${root} [data-rpt-add="${kind}"]`); };
    const dict = async (h) => { await addKind("source")(h); await h.find(`${DR} #rpt-dict-search`); };
    /* rpt-filter-list-v1: „Adaugă filtru” = the panel: pick the field (radio), the type (radio card, when the field has more than one), „Adaugă filtrul” */
    /* rpt-cond-v1: the inline condition builder — set condition <id> (field, then „Afișează filtru” or op + value(s)) */
    const setCond = (root, id, field, { op, values = [], value, value2, ask } = {}) => async (h) => {
      await h.choose(`${root} select[data-rpt-cf="${id}|field"]`, field);
      if (ask) await h.click(`${root} label:has([data-rpt-cond-ask="${id}"])`);
      if (op) await h.choose(`${root} select[data-rpt-cf="${id}|op"]`, op);
      if (values.length) {
        await h.click(`${root} [aria-controls$="cf-${id}-value-menu"]`);
        for (const x of values) await h.click(`${root} [data-rpt-cv="${id}"][data-value="${x}"]`);
        await h.click(`${root} [aria-controls$="cf-${id}-value-menu"]`);
      }
      if (value != null) await h.fill(`${root} input[data-rpt-cf="${id}|value"]`, value, { leave: false });
      if (value2 != null) await h.fill(`${root} input[data-rpt-cf="${id}|value2"]`, value2, { leave: false });
    };
    const condAdd = (root, scope = "top") => async (h) => { await h.click(`${root} [data-rpt-cond-add="${scope}"]`); };
    /* the old „Adaugă filtru” = a condition with „Afișează filtru” (id = the next free one) */
    const fltAdd = (root, field) => async (h) => {
      const ids = () => [...document.querySelectorAll(`${root} [data-rpt-ci]`)].map((el) => el.dataset.rptCi);
      const before = new Set(ids());
      await condAdd(root)(h);
      const id = ids().find((x) => !before.has(x));
      await setCond(root, id, field, { ask: true })(h);
      await h.wait(200);
    };
    const addF = (...keys) => async (h) => { for (const k of keys) await h.click(`${DR} [data-rpt-dict-add="${k}"]`); };
    const done = async (h) => { await h.click(`${DR} .drawer__footer [data-rpt-drawer-close]`); await h.wait(300); };
    const openCol = (id) => async (h) => { await h.click(`${C} [data-rpt-col="${id}"] .e-permits-stack__title`); await h.find(`${DR} #rpt-c-name-ro`); };
    const saveCol = async (h) => { await h.click(`${DR} [data-rpt-col-save]`); await h.wait(300); };
    const header = (id, text, total) => seq(openCol(id), async (h) => { await h.fill("#rpt-c-header", text, { leave: false }); if (total) await h.click(`${DR} #rpt-c-total input[value="${total}"]`); }, saveCol);
    const rename = (id, text) => seq(openCol(id), async (h) => { await h.fill("#rpt-c-name-ro", text, { leave: false }); }, saveCol);
    const numeric = (id) => seq(openCol(id), async (h) => { await h.choose(`${DR} select[data-rpt-col-field="dataType"]`, "numeric"); }, saveCol);
    /* step 2 with source columns: Serviciu · Depuse · Finalizate · în termen (numeric counts) */
    /* type + name in ONE drawer per column (was 6 drawers): keeps the whole flow under the 15 s ready limit */
    const shape = (id, name) => seq(openCol(id), async (h) => { await h.choose(`${DR} select[data-rpt-col-field="dataType"]`, "numeric"); await h.fill("#rpt-c-name-ro", name, { leave: false }); }, saveCol);
    const cols = seq(dict, addF("serviciu", "depus", "finalizat", "inTermen"), done, shape("c2", "Depuse"), shape("c3", "Finalizate"), shape("c4", "în termen"));
    const twoLevel = seq(header("c2", "Dosare"), header("c3", "Dosare"), header("c4", "Dosare", "incl"));
    const calc = seq(async (h) => { await addKind("calc")(h); await h.find(`${DR} #rpt-c-name-ro`); }, async (h) => { await h.choose(`${DR} select[data-rpt-col-field="formula"]`, "f-pct"); await h.fill("#rpt-c-name-ro", "Finalizate în termen, %", { leave: false }); await h.choose(`${DR} select[data-rpt-col-op="A"]`, "c4"); await h.choose(`${DR} select[data-rpt-col-op="B"]`, "c3"); });
    const built = seq(nou, step1, next, cols, twoLevel, calc, saveCol);
    /* rpt-auth-ms-v2: open the authorities multi-select („Toate autoritățile” = its first item, ticked by default), untick it,
       tick the given short names, Confirmă */
    const mdown = (h, sel) => h.find(sel).then((o) => { o.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true })); return h.wait(120); });
    /* the same on the profile (Configurare): untick „Toate”, tick the given authorities, Confirmă */
    const PAUMS = (...ids) => async (h) => { const P0 = "#rpt-panel [data-rpt-auth-ms]"; await h.click(`${P0} .e-permits-fo-subgen-select__button`); await h.wait(250); await mdown(h, `${P0} [data-fo-select-all]`); for (const v of ids) await mdown(h, `${P0} .e-permits-fo-subgen-select__option[data-value^="${v} ·"]`); await h.click(`${P0} [data-fo-subgen-confirm]`); await h.wait(250); };
    const AUMS = (...ids) => async (h) => { await h.click(`${C} #fo-rpt-e-authorities`); await h.wait(250); await mdown(h, `${C} [data-rpt-auth-ms] [data-fo-select-all]`); for (const v of ids) await mdown(h, `${C} [data-rpt-auth-ms] .e-permits-fo-subgen-select__option[data-value^="${v} ·"]`); if (ids.length) { await h.click(`${C} [data-rpt-auth-ms] [data-fo-subgen-confirm]`); await h.wait(250); } };
    /* + „Autoritate” (c6) moved to the first place: the column the rows are grouped by */
    /* part 2 helpers: the library dialog (#case-action-modal), the shell confirm, the header ⋮ */
    const M = "#case-action-modal.is-active";
    const OK = "#service-confirm-modal.is-active [data-service-confirm-ok]";
    const PUB = async (h) => { await h.click("[data-dosar-profil] [data-rpt-publish]"); await h.find(`${M} [data-rpt-publish-confirm]`); };
    const VER = (nr) => async (h) => { await h.click(`#rpt-panel [data-rpt-ver-view="${nr}"]`); await h.find(`${M} .e-permits-rpt-card`); };
    const HMENU = async (h) => { await h.click("[data-dosar-profil] .e-permits-page-header__actions [data-stack-menu-trigger]"); await h.wait(200); };
    const GRANT = async (h) => { await h.click("#rpt-panel [data-rpt-grant]"); await h.find(`${M} [data-rpt-grant-save]`); };
    /* rpt-col-list-v2: move / remove live in the column's ⋮ */
    const byAuth = seq(dict, addF("autoritate"), done, ...[1, 2, 3, 4, 5].map(() => async (h) => { const el = await h.find(`${C} [data-rpt-handle="col|c6"]`); el.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true })); }));
    /* rpt-filters-v1: add a filter row in the profile; pick values in a preview facet (desktop popover → Confirmă, phones
       the sheet → Arată); apply the bar's draft (desktop) */
    const fAdd = (i, field) => fltAdd("#rpt-panel", field);
    const P15 = "#rpt-panel";
    /* „Formulă nouă” filled in the dialog (name, expression, format) */
    const fxNew = (name, expr, format) => async (h) => { await h.click(`${DR} [data-rpt-formula-new]`); await h.find("#rpt-fx-name"); await h.fill("#rpt-fx-name", name, { leave: false }); await h.fill("#rpt-fx-expr", expr, { leave: false }); if (format) await h.choose('#case-action-modal select[data-rpt-fx="format"]', format); await h.click("[data-rpt-fx-confirm]"); await h.wait(300); };
    const calcPanel = async (h) => { await addKind("calc")(h); await h.find(`${DR} #rpt-c-name-ro`); };
    const fPick = (facet, values, preset) => async (h) => {
      await h.scroll("#rpt-panel [data-rpt-preview] .e-permits-rpt-card");
      await ffFacet(h, facet);
      if (preset) await h.click(`[data-filter-date-preset][value="${preset}"]`);
      for (const v of values) await h.click(`[data-filter-option][value="${v}"]`);
      await h.click(ekPhone() ? "[data-sheet-apply]" : "[data-filter-confirm]");
      await h.wait(ekPhone() ? 400 : 150);
    };
    const fApply = async (h) => { if (!ekPhone()) { await h.click("#rpt-panel [data-filter-commit]"); await h.wait(300); } };
    return {
      /* US-467 — list (rpt-stack-list-v1: the stacked list, no grouping), search (incl. the description), filters, empty, row menu */
      "rpt-01": list(),
      "rpt-01a": list(null, null, AUTH),
      "rpt-01b": list(async (h) => { await h.fill("[data-workplace-search]", "dosare"); await h.wait(300); }),
      "rpt-01c": list(async (h) => { await h.fill("[data-workplace-search]", "zzz"); await h.wait(300); }),
      "rpt-01d": list(async (h) => {
        window.GEAPShellApi.setRegistryFilters("rapoarte", { categorie: ["Statistic"] });
        document.querySelector('[data-nav-item][data-nav-id="rapoarte"]').click(); await h.wait(700);
        const bar = document.querySelector("[data-workplace-filters]");
        const toggle = document.querySelector("[data-workplace-filter-toggle]");
        if (bar?.hidden && toggle && toggle.getClientRects().length && !toggle.classList.contains("e-permits-filter-trigger--icon")) { toggle.click(); await h.wait(400); }
      }),
      "rpt-01e": list(null, { raport: "gol" }),
      "rpt-01f": list(MENU("RPT-0001")),
      /* rpt-stack-list-v1: the search also reads the description („tacite” is only in RPT-0004's); a row click opens the profile */
      "rpt-01g": list(async (h) => { await h.fill("[data-workplace-search]", "tacite"); await h.wait(300); }),
      /* rpt-sort-v1: the „Sortează” chip's menu open (phones: the sort sheet) */
      "rpt-01i": list(async (h) => { await h.click("[data-workplace-sort-trigger]"); await h.wait(300); }),
      "rpt-01h": list(async (h) => { await h.click('li[data-workplace-row="RPT-0002"] .e-permits-stack__title'); await h.find("#rpt-panel"); await h.wait(400); }),
      /* rpt-page-v1 / rpt-facets-v1 (2026-11-11, user): 46 reports, the shared pager 20 a page — page 2 (phones: the › step);
         „Filtrare” + Creat de (open, the search of a long facet) · Autoritate (search „ans”) · Serviciu (applied: Autorizație sanitară) */
      "rpt-01j": list(async (h) => { await h.click(ekPhone() ? '[data-pager-step="next"]' : '.pagination [aria-label="Pagina 2"]'); await h.wait(400); }),
      "rpt-01k": list(async (h) => { await ekFacet("creat")(h); await h.wait(300); }),
      "rpt-01l": list(async (h) => { await ekFacet("autoritate")(h); await h.wait(200); const q = [...document.querySelectorAll(".e-permits-workplace__filter-pop input[type='search'], .e-permits-filter-sheet input[type='search']")].find((x) => x.getClientRects().length); if (q) { q.focus(); q.value = "ans"; q.dispatchEvent(new Event("input", { bubbles: true })); } await h.wait(400); }),
      "rpt-01m": list(async (h) => { await ekPick("serviciu", ["Autorizație sanitară de funcționare"])(h); await ekCommit(h); await h.wait(400); }),
      /* rpt-role-facet-v1 (2026-12-08, Galina): „Rol de utilizator” facet open · applied (Director) */
      "rpt-01n": list(async (h) => { await ekFacet("rol")(h); await h.wait(300); if (!ekPhone() && ![...document.querySelectorAll(".e-permits-workplace__filter-pop")].some((x) => x.getClientRects().length)) { await h.click('[data-filter-facet="rol"]'); await h.wait(300); } }),
      "rpt-01o": list(async (h) => { await ekPick("rol", ["Director"])(h); await ekCommit(h); await h.wait(400); }),
      /* Feature AC — the menu only with „Gestionarea rapoartelor” */
      "rpt-02": { flow: "back-office", as: SPEC, hash: "#rapoarte", ready: "[data-reg-page]:not([hidden]) .e-permits-empty", delay: 900 },
      "rpt-02a": { flow: "back-office", as: ADMIN, hash: "#rapoarte", params: { raport: "fara-permisiune" }, ready: "[data-reg-page]:not([hidden]) .e-permits-empty", delay: 900 },
      /* US-466 — create: 1 Date generale */
      "rpt-03": list(nou),
      "rpt-03a": list(seq(nou, next)),
      /* rpt-feature-v1: Nivel is generated (Global, read-only) — the central assigns the global report to ANSP + ANSA */
      "rpt-03b": list(seq(nou, step1, langs, AUMS("ANSP", "ANSA"), at("#rpt-e-authorities"))),
      /* ms-chip-max-v1: 9 authorities → 4 chips + „Arată toate (9)”; expanded → all 9 + „Arată mai puține” */
      "rpt-03ag": list(seq(nou, step1, AUMS("ANSP", "ANTA", "ANSA", "AMDM", "INCE", "ASE", "IGSU", "ISC", "ANRE"), at("#rpt-e-authorities"))),
      "rpt-03ah": list(seq(nou, step1, AUMS("ANSP", "ANTA", "ANSA", "AMDM", "INCE", "ASE", "IGSU", "ISC", "ANRE"), async (h) => { await h.click(`${C} [data-rpt-auth-ms] .e-permits-fo-subgen__more`); await h.wait(250); }, at("#rpt-e-authorities"))),
      /* ms-place-v1: the field near the bottom of the visible profile → the menu opens BELOW, the page scrolls it into view */
      "rpt-04l": prof("RPT-0001", "configurare", ((S) => async (h) => { const b = await h.find(`${S} .e-permits-fo-subgen-select__button`); let sc = b.parentElement; while (sc && !(/(auto|scroll)/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight)) sc = sc.parentElement; sc = sc || document.scrollingElement; const lim = Math.min(window.innerHeight, sc === document.scrollingElement ? window.innerHeight : sc.getBoundingClientRect().bottom); sc.scrollTop += b.getBoundingClientRect().bottom - (lim - 24); await h.wait(250); b.click(); await h.wait(400); })("#rpt-panel [data-rpt-auth-ms]")),
      /* rpt-auth-ms-v2: „Toate autoritățile” (first item) unticked → the CAEM multi-select open + searched
         „primăria” (local public authorities); unticked with none chosen → „Înainte” = the field error */
      "rpt-03ac": list(seq(nou, step1, AUMS(), async (h) => { await h.fill(`${C} [data-rpt-auth-ms] [data-fo-subgen-search]`, "primăria", { leave: false }); await h.wait(300); })),
      "rpt-03ad": list(seq(nou, step1, AUMS(), async (h) => { await h.click(`${C} [data-rpt-auth-ms] [data-fo-subgen-confirm]`); await h.wait(250); }, next, at("#rpt-e-authorities"))),
      /* rpt-auth-ms-v2: the menu open, „Toate autoritățile” first (ticked) + separator; then 2 ticked = indeterminate */
      "rpt-03ae": list(seq(nou, step1, async (h) => { await h.click(`${C} #fo-rpt-e-authorities`); await h.wait(300); })),
      "rpt-03af": list(seq(nou, step1, async (h) => { await h.click(`${C} #fo-rpt-e-authorities`); await h.wait(250); await mdown(h, `${C} [data-rpt-auth-ms] [data-fo-select-all]`); await mdown(h, `${C} [data-rpt-auth-ms] .e-permits-fo-subgen-select__option[data-value^="ANSP ·"]`); await mdown(h, `${C} [data-rpt-auth-ms] .e-permits-fo-subgen-select__option[data-value^="ANSA ·"]`); await h.wait(200); })),
      /* rpt-rich-select-v1: the Categoria rich dropdown open */
      "rpt-03aa": list(seq(nou, async (h) => { await h.click(`${C} #rpt-e-category`); await h.wait(250); })),
      /* a copy keeps the source's category (read-only) — Feature: „clonarea se face doar în aceeași categorie” */
      "rpt-03ab": list(seq(nou, async (h) => { await h.choose(`${C} select[data-rpt-from]`, "RPT-0004"); await h.wait(300); })),
      "rpt-03c": list(seq(nou, step1), null, AUTH),
      /* 2 Coloane: empty, the dictionary panel, source columns, a column panel, the calculated column + formula picker,
         the two-level header with an „Inclusiv” column, the column filter, column errors, „Formulă nouă” */
      "rpt-03d": list(seq(nou, step1, next)),
      "rpt-03e": list(seq(nou, step1, next, dict)),
      "rpt-03f": list(seq(nou, step1, next, dict, addF("serviciu", "depus", "finalizat"), done)),
      "rpt-03g": list(seq(nou, step1, next, cols, openCol("c4"), async (h) => { await h.fill("#rpt-c-header", "Dosare", { leave: false }); await h.click(`${DR} #rpt-c-total input[value="incl"]`); })),
      "rpt-03h": list(seq(nou, step1, next, cols, twoLevel, calc)),
      "rpt-03i": list(seq(built, at("[data-rpt-preview]"))),
      /* rpt-cond-text-v1: a Text condition „conține” with „Afișează filtru” = the search field above the preview */
      "rpt-03j": list(seq(nou, step1, next, dict, addF("nr", "serviciu"), done, next, condAdd(C), setCond(C, "f1", "nr", { ask: true }), async (h) => { await h.fill(`${C} [data-rpt-q]`, "104", { leave: false }); await h.wait(300); })),
      /* rpt-add-menu-v1: „Adaugă coloană ▾” open (with columns · on the empty list) */
      "rpt-03u": list(seq(built, async (h) => { await h.click(`${C} [data-rpt-add-trigger]`); await h.wait(250); })),
      "rpt-03v": list(seq(nou, step1, next, async (h) => { await h.click(`${C} [data-rpt-add-trigger]`); await h.wait(250); })),
      /* rpt-col-link-v1: a hovered list item tints its preview column; 03x = „Mută mai jos” on Depuse; 03z = phone table edge to edge */
      "rpt-03w": list(seq(built, async (h) => { const el = await h.find(`${C} [data-rpt-col="c3"] .e-permits-stack__title`); el.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })); await h.wait(250); })),
      "rpt-03x": list(seq(built, async (h) => { { const el = await h.find(`${C} [data-rpt-handle="col|c2"]`); el.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })); } await h.wait(300); })),
      "rpt-03y": list(seq(built, async (h) => { await h.click(`${C} [data-rpt-col-pick="c4"]`); await h.wait(500); })),
      "rpt-03z": prof("RPT-0006", "configurare", async (h) => { await h.scroll("#rpt-panel [data-rpt-preview]"); }),
      "rpt-03k": list(seq(nou, step1, next, async (h) => { await addKind("calc")(h); await h.find(`${DR} #rpt-c-name-ro`); await h.click(`${DR} [data-rpt-col-save]`); })),
      "rpt-03l": list(seq(built, async (h) => { await h.click(`${C} [data-rpt-col-remove="c3"]`); await h.click("#service-confirm-modal.is-active [data-service-confirm-ok]"); await h.wait(300); }, next)),
      "rpt-03m": list(seq(nou, step1, next, async (h) => { await addKind("calc")(h); await h.find(`${DR} #rpt-c-name-ro`); await h.click(`${DR} [data-rpt-formula-new]`); await h.find("#rpt-fx-name"); })),
      "rpt-03n": list(seq(nou, step1, next, async (h) => { await addKind("calc")(h); await h.find(`${DR} #rpt-c-name-ro`); await h.click(`${DR} [data-rpt-formula-new]`); await h.find("#rpt-fx-name"); await h.click("[data-rpt-fx-confirm]"); })),
      /* 3 Structură: grouping + subtotals, filters, total row; a filter error */
      "rpt-03o": list(seq(built, byAuth, next, async (h) => { await h.choose(`${C} select[data-rpt-level-add]`, "c6"); await fltAdd(C, "depus")(h); await fltAdd(C, "statut", "multi")(h); })),
      "rpt-03p": list(seq(built, next, condAdd(C), next)),
      /* 4 Revizuire; save the draft → the profile */
      "rpt-03q": list(seq(built, byAuth, next, async (h) => { await h.choose(`${C} select[data-rpt-level-add]`, "c6"); }, next)),
      "rpt-03r": list(seq(nou, step1, langs, next, cols, twoLevel, calc, saveCol, next, next, async (h) => { await h.click(`${C} [data-rpt-save]`); await h.find("#rpt-panel"); await h.wait(300); })),
      "rpt-03s": list(seq(nou, step1, async (h) => { await h.click(`${C} [data-rpt-save]`); }), { raport: "eroare" }),
      "rpt-03t": list(seq(nou, step1, async (h) => { await h.click(`${C} .e-permits-reg-editor__close`); await h.find("#service-confirm-modal.is-active [data-service-confirm-ok]"); })),
      /* US-468 — the profile (Configurare editable + preview; Versiuni / Istoric minimal until part 2) */
      "rpt-04": prof("RPT-0001"),
      "rpt-04a": prof("RPT-0002"),
      "rpt-04b": prof("RPT-0006"),
      "rpt-04c": prof("RPT-0001", "configurare", null, null, AUTH),
      "rpt-04d": prof("RPT-0003", "configurare", null, null, AUTH),
      "rpt-04e": prof("RPT-0001", "versiuni"),
      "rpt-04f": prof("RPT-0001", "istoric"),
      /* changes-reveal-v1: unsaved name + 9 authorities → „Modificări nesalvate” (each row „Vezi”, authorities their own row);
         then „Vezi” on „Autoritățile raportului” = the section scrolled under the tabs, its card flashing, focus on the heading */
      "rpt-04m": prof("RPT-0001", "configurare", seq(async (h) => { await h.fill("#rpt-e-name-ro", "Raport dosare finalizate pe serviciu și lună", { leave: false }); }, PAUMS("ANSP", "ANTA", "ANSA", "AMDM", "INCE", "ASE", "IGSU", "ISC", "ANRE"), async (h) => { const b = [...document.querySelectorAll('[data-profile-changes="rpt-draft"]')].find((x) => x.getClientRects().length); b.click(); await h.find("#profile-changes-modal.is-active [data-change-reveal]"); await h.wait(300); })),
      "rpt-04n": prof("RPT-0001", "configurare", seq(async (h) => { await h.fill("#rpt-e-name-ro", "Raport dosare finalizate pe serviciu și lună", { leave: false }); }, PAUMS("ANSP", "ANTA", "ANSA", "AMDM", "INCE", "ASE", "IGSU", "ISC", "ANRE"), async (h) => { const b = [...document.querySelectorAll('[data-profile-changes="rpt-draft"]')].find((x) => x.getClientRects().length); b.click(); await h.click('#profile-changes-modal.is-active [data-change-reveal="Autoritățile raportului"]'); await h.wait(700); })),
      "rpt-04g": prof("RPT-0001", "configurare", async (h) => { await h.fill("#rpt-e-name-ro", "Raport dosare finalizate pe serviciu și lună", { leave: false }); }),
      "rpt-04h": prof("RPT-0002", "configurare", async (h) => { await h.click("#rpt-panel [data-rpt-zoom]"); await h.find("#case-action-modal.is-active .e-permits-rpt-table"); }),
      "rpt-04i": prof("RPT-0002", "configurare", async (h) => { await h.click('#rpt-panel [data-rpt-col="c4"] .e-permits-stack__title'); await h.find(`${DR} #rpt-c-name-ro`); }),
      "rpt-04j": prof("RPT-0004"),
      "rpt-04k": prof("RPT-0007", "configurare", async (h) => { await h.scroll("#rpt-panel [data-rpt-preview]"); }),
      /* rpt-scope-v1 / rpt-fold-v1 / rpt-col-hide-v1 (2026-11-11, user): the preview's blue notice (Grupat după · Filtre aplicate ·
         Vizibile în raport) on RPT-0009; grouping only (RPT-0008); the ANSP group folded (chevron ›, its subtotal stays) inline
         and in „Mărește”; the column „Finalizate” hidden (muted item, „Ascunsă”, gone from the preview); the clone in the sheet */
      "rpt-04o": prof("RPT-0009", "configurare", async (h) => { await h.scroll("#rpt-panel [data-rpt-preview] .e-permits-rpt-scope"); await h.wait(300); }),
      "rpt-04p": prof("RPT-0008", "configurare", async (h) => { await h.scroll("#rpt-panel [data-rpt-preview] .e-permits-rpt-card"); await h.wait(300); }),
      "rpt-04q": prof("RPT-0009", "configurare", async (h) => { await h.scroll("#rpt-panel [data-rpt-preview] .e-permits-rpt-card"); await h.click('#rpt-panel [data-rpt-fold="/c1=ANSP"]'); await h.wait(300); }),
      "rpt-04r": prof("RPT-0009", "configurare", async (h) => { await h.click('#rpt-panel [data-rpt-fold="/c1=ANSP"]'); await h.click("#rpt-panel [data-rpt-zoom]"); await h.find("#case-action-modal.is-active .e-permits-rpt-table"); await h.wait(300); }),
      "rpt-04s": prof("RPT-0009", "configurare", async (h) => { await h.scroll('#rpt-panel [data-rpt-col="c5"]'); await h.click('#rpt-panel [data-rpt-col-hide="c5"]'); await h.wait(400); }),
      "rpt-04t": prof("RPT-0009", "configurare", async (h) => { await h.click('#rpt-panel [data-rpt-col-hide="c5"]'); await h.wait(300); await h.scroll("#rpt-panel [data-rpt-preview] .e-permits-rpt-card"); await h.wait(300); }),
      "rpt-03aj": list(seq(MENU("RPT-0009"), async (h) => { await h.click('[data-rpt-row-clone="RPT-0009"]'); await h.find(`${C} #rpt-e-name-ro`); await h.scroll(`${C} [data-rpt-preview] .e-permits-rpt-scope`); await h.wait(300); })),

      /* ---- part 2 (rpt-v2): US-469 publicarea · US-471 versiuni + restaurare · US-470 dezactivare / activare · acces per Rol /
         Autoritate · clonare · Istoric (jurnalul de audit) */
      "rpt-05a": prof("RPT-0007"),
      "rpt-05b": prof("RPT-0007", "configurare", PUB),
      "rpt-05c": prof("RPT-0006", "configurare", PUB),
      "rpt-05d": prof("RPT-0003", "configurare", PUB, null, AUTH),
      "rpt-05e": prof("RPT-0006", "configurare", seq(PUB, async (h) => { await h.click(`${M} [data-rpt-publish-confirm]`); await h.wait(200); })),
      "rpt-05f": prof("RPT-0006", "configurare", seq(PUB, async (h) => { await h.fill("#rpt-publish-note", "Adăugată coloana „Zile”.", { leave: false }); await h.click(`${M} [data-rpt-publish-confirm]`); await h.wait(500); })),
      "rpt-05g": list(seq(nou, step1, langs, next, cols, twoLevel, calc, saveCol, next, next)),
      "rpt-05h": list(seq(nou, step1, langs, next, cols, twoLevel, calc, saveCol, next, next, async (h) => { await h.click(`${C} [data-rpt-publish]`); await h.find(`${M} [data-rpt-publish-confirm]`); })),
      "rpt-05i": prof("RPT-0001", "configurare", async (h) => { await h.fill("#rpt-e-name-ro", "Raport dosare finalizate pe serviciu și lună", { leave: false }); await h.wait(150); await h.click("[data-dosar-profil] [data-rpt-publish]"); await h.find(`${M} [data-rpt-publish-confirm]`); }),
      /* „● Modificări nepublicate” clickable → the shared pending-changes dialog (header · list row · → Publică) */
      "rpt-05j": prof("RPT-0006", "configurare", async (h) => { await h.click("[data-dosar-profil] .e-permits-page-header__status--button[data-rpt-pending]"); await h.find("#pending-changes-modal.is-active"); }),
      "rpt-05k": list(async (h) => { (await h.find('li[data-workplace-row="RPT-0006"] [data-rpt-pending]')).scrollIntoView({ block: "center" }); await h.click('li[data-workplace-row="RPT-0006"] [data-rpt-pending]'); await h.find("#pending-changes-modal.is-active"); }),
      "rpt-05l": prof("RPT-0006", "configurare", async (h) => { await h.click("[data-dosar-profil] .e-permits-page-header__status--button[data-rpt-pending]"); await h.click("#pending-changes-modal.is-active [data-pending-changes-publish]"); await h.find(`${M} [data-rpt-publish-confirm]`); }),
      "rpt-06a": prof("RPT-0001", "versiuni"),
      "rpt-06b": prof("RPT-0001", "versiuni", VER(1)),
      "rpt-06c": prof("RPT-0001", "versiuni", seq(VER(1), async (h) => { await h.click(`${M} [data-rpt-ver-restore="1"]`); await h.find("#rpt-restore-note"); })),
      "rpt-06d": prof("RPT-0001", "versiuni", seq(VER(1), async (h) => { await h.click(`${M} [data-rpt-ver-restore="1"]`); await h.fill("#rpt-restore-note", "Durata medie se mută în raportul statistic.", { leave: false }); await h.click(`${M} [data-rpt-restore-confirm]`); await h.wait(500); })),
      "rpt-06e": prof("RPT-0007", "versiuni"),
      "rpt-06f": prof("RPT-0001", "versiuni", VER(1), null, AUTH),
      "rpt-07a": list(MENU("RPT-0002")),
      "rpt-07b": list(seq(MENU("RPT-0002"), async (h) => { await h.click('[data-rpt-row-toggle="RPT-0002"]'); await h.find(OK); })),
      "rpt-07c": list(seq(MENU("RPT-0002"), async (h) => { await h.click('[data-rpt-row-toggle="RPT-0002"]'); await h.click(OK); await h.wait(500); })),
      "rpt-07d": list(async (h) => {
        window.GEAPShellApi.setRegistryFilters("rapoarte", { statut: ["Dezactivat"] });
        document.querySelector('[data-nav-item][data-nav-id="rapoarte"]').click(); await h.wait(700);
      }),
      "rpt-07e": prof("RPT-0004", "configurare", HMENU),
      "rpt-07f": prof("RPT-0004", "configurare", seq(HMENU, async (h) => { await h.click("[data-dosar-profil] [data-rpt-toggle]"); await h.wait(500); })),
      "rpt-07g": list(MENU("RPT-0001"), null, AUTH),
      "rpt-08a": prof("RPT-0001", "acces"),
      "rpt-08b": prof("RPT-0001", "acces", GRANT),
      "rpt-08c": prof("RPT-0001", "acces", seq(GRANT, async (h) => { await h.choose(`${M} select[data-rpt-grant-auth]`, "ansp"); await h.wait(200); await h.click(`${M} label:has([data-rpt-grant-role][value="expert"])`); await h.click(`${M} label:has([data-rpt-grant-role][value="auditor"])`); })),
      "rpt-08d": prof("RPT-0001", "acces", seq(GRANT, async (h) => { await h.click(`${M} label:has([data-rpt-grant-role][value="expert"])`); await h.click(`${M} [data-rpt-grant-save]`); await h.wait(500); })),
      "rpt-08e": prof("RPT-0001", "acces", async (h) => { await h.click('#rpt-panel [data-rpt-revoke="RPT-0001-g3"]'); await h.find(OK); }),
      "rpt-08f": prof("RPT-0007", "acces"),
      "rpt-08g": prof("RPT-0001", "acces", null, null, AUTH),
      "rpt-08h": prof("RPT-0003", "acces", GRANT, null, AUTH),
      "rpt-09a": list(seq(MENU("RPT-0001"), async (h) => { await h.click('[data-rpt-row-clone="RPT-0001"]'); await h.find(`${C} #rpt-e-name-ro`); })),
      "rpt-09b": list(seq(MENU("RPT-0001"), async (h) => { await h.click('[data-rpt-row-clone="RPT-0001"]'); await h.find(`${C} #rpt-e-name-ro`); }), null, AUTH),
      "rpt-09c": list(seq(nou, async (h) => { await h.choose(`${C} select[data-rpt-from]`, "RPT-0002"); await h.wait(300); })),
      "rpt-09d": list(seq(MENU("RPT-0001"), async (h) => { await h.click('[data-rpt-row-clone="RPT-0001"]'); await h.find(`${C} #rpt-e-name-ro`); await h.click(`${C} [data-rpt-save]`); await h.find("#rpt-panel"); await h.wait(400); }), null, AUTH),
      "rpt-10a": prof("RPT-0001", "istoric"),
      "rpt-10b": prof("RPT-0001", "istoric", async (h) => { await h.click('#rpt-panel [data-rpt-event="0"]'); await h.wait(400); }),
      /* rpt-split-v1: settings 5/12 | preview 7/12 (capture --width 1280 for the 1280 split); the settings scrolled to „Filtre”,
         the preview stays in view (sticky) */
      "rpt-11a": prof("RPT-0002", "configurare", async (h) => { document.querySelector("#rpt-panel #rpt-e-filters")?.scrollIntoView({ block: "center" }); await h.wait(600); }),
      "rpt-11b": list(seq(built, next)),
      /* rpt-group-v1 → rpt-levels-v2: the group toggle on a Text column of the list — „Autoritate” off, „Serviciu” on (level 1;
         the other Text column stays free, so its toggle is disabled); turned off (the pressed one again → „Fără grupare”) */
      "rpt-12a": prof("RPT-0002", "configurare", async (h) => { await h.scroll('#rpt-panel [data-rpt-col="c2"]'); await h.click('#rpt-panel [data-rpt-col-group="c1"]'); await h.wait(300); await h.click('#rpt-panel [data-rpt-col-group="c2"]'); await h.wait(400); }),
      "rpt-12b": prof("RPT-0002", "configurare", async (h) => { await h.click('#rpt-panel [data-rpt-col-group="c1"]'); await h.wait(300); await h.wait(600); }),
      /* rpt-levels-v2 (PO proposal vs Feature 96502's one column): 3 grouping levels Autoritate › Subdiviziune › Serviciu
         (rows by Tip solicitare) — the ordered level list + the nested preview (a subtotal per group at every level, Total);
         the 4th Text column's toggle disabled („Poți grupa pe cel mult 3 niveluri.”, focused → its Small tooltip); the
         create sheet's Structură step (clone) with the same list; Subdiviziune moved up with ↑ (12f); Serviciu removed
         with its trash (12g); grouping built by clicking 3 toggles on RPT-0002 (12h) */
      "rpt-12c": prof("RPT-0008", "configurare", async (h) => { await h.scroll("#rpt-panel [data-rpt-levels]"); await h.wait(400); }),
      "rpt-12f": prof("RPT-0008", "configurare", async (h) => { await h.scroll("#rpt-panel [data-rpt-levels]"); { const el = await h.find('#rpt-panel [data-rpt-handle="level|c2"]'); el.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true })); } await h.wait(600); }),
      "rpt-12g": prof("RPT-0008", "configurare", async (h) => { await h.scroll("#rpt-panel [data-rpt-levels]"); await h.click('#rpt-panel [data-rpt-level-remove="c3"]'); await h.wait(600); }),
      "rpt-12h": prof("RPT-0008", "configurare", async (h) => { await h.scroll("#rpt-panel [data-rpt-group-clear]"); await h.click("#rpt-panel [data-rpt-group-clear]"); await h.wait(300); for (const id of ["c3", "c1", "c2"]) { await h.click(`#rpt-panel [data-rpt-col-group="${id}"]`); await h.wait(300); } await h.scroll('#rpt-panel [data-rpt-col="c1"]'); await h.wait(400); }),
      "rpt-12d": prof("RPT-0008", "configurare", async (h) => { const b = await h.find('#rpt-panel [data-rpt-col-group="c4"]'); b.scrollIntoView({ block: "center" }); await h.wait(200); b.focus(); b.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })); b.dispatchEvent(new MouseEvent("mouseenter")); await h.wait(500); }),
      "rpt-12e": list(seq(MENU("RPT-0008"), async (h) => { await h.click('[data-rpt-row-clone="RPT-0008"]'); await h.find(`${C} #rpt-e-name-ro`); await h.click(`${C} [data-rpt-goto="3"]`); await h.wait(400); })),
      /* rpt-cond-v1 (PO): the inline condition builder „Unde [Câmp] [Condiție] [Valoare]” with „și / sau” on RPT-0008 — AND rows
         (Autoritate este ANSP și Data depunerii în ultimele 120 zile), OR rows (the connector → „sau”), a group (Autoritate este
         ANTA și Canal Online și (Tip solicitare este Inițială sau Durata > 20)), one „Afișează filtru” chip applied (Statut dosar → Finalizat),
         no match (Autoritate este AMDM) */
      "rpt-15a": prof("RPT-0008", "configurare", seq(condAdd(P15), setCond(P15, "f1", "autoritate", { values: ["ANSP"] }), condAdd(P15), setCond(P15, "f2", "depus", { op: "last", value: "120" }), async (h) => { await h.scroll(`${P15} [data-rpt-conds="top"]`); await h.wait(400); })),
      "rpt-15b": prof("RPT-0008", "configurare", seq(condAdd(P15), setCond(P15, "f1", "canal", { values: ["Online"] }), condAdd(P15), setCond(P15, "f2", "statut", { values: ["Finalizat"] }), async (h) => { await h.choose(`${P15} select[data-rpt-conj="top"]`, "or"); await h.scroll(`${P15} [data-rpt-conds="top"]`); await h.wait(400); })),
      "rpt-15c": prof("RPT-0008", "configurare", seq(condAdd(P15), setCond(P15, "f1", "autoritate", { values: ["ANTA"] }), condAdd(P15), setCond(P15, "f2", "canal", { values: ["Online"] }), async (h) => { await h.click(`${P15} [data-rpt-group-add]`); }, setCond(P15, "f4", "tip", { values: ["Inițială"] }), condAdd(P15, "g3"), setCond(P15, "f5", "durata", { op: "gt", value: "20" }), async (h) => { await h.scroll(`${P15} [data-rpt-conds="top"]`); await h.wait(400); })),
      "rpt-15d": prof("RPT-0008", "configurare", seq(condAdd(P15), setCond(P15, "f1", "statut", { ask: true }), async (h) => { await h.scroll(`${P15} [data-rpt-preview] .e-permits-rpt-card`); await ffFacet(h, "f1"); await h.click('[data-filter-option][value="Finalizat"]'); await h.click(ekPhone() ? "[data-sheet-apply]" : "[data-filter-confirm]"); await h.wait(300); if (!ekPhone()) { await h.click(`${P15} [data-filter-commit]`); await h.wait(300); } })),
      "rpt-15e": prof("RPT-0008", "configurare", seq(condAdd(P15), setCond(P15, "f1", "autoritate", { values: ["AMDM"] }), async (h) => { await h.scroll(`${P15} [data-rpt-preview]`); await h.wait(400); })),
      /* rpt-filters-v1: the „Filtre la generare” above the preview table = the library facet filter (desktop chips, the
         first 4 + „Mai multe”; phones the icon-only „Filtre” + the sheet) */
      "rpt-13a": prof("RPT-0002", "configurare", seq(fAdd(3, "tip", "multi"), fAdd(4, "statut", "multi"), fAdd(5, "subdiviziune", "single"), async (h) => { await h.scroll("#rpt-panel [data-rpt-preview] .e-permits-rpt-card"); await h.wait(300); })),
      "rpt-13b": prof("RPT-0002", "configurare", seq(fPick("f2", ["ANSP", "ANTA"]), fApply, async (h) => { await ffFacet(h, "f3"); await h.click('[data-filter-option][value="Online"]'); await h.wait(200); })),
      "rpt-13c": prof("RPT-0002", "configurare", seq(fPick("f3", ["Online"]), fApply, fPick("f1", [], "azi"), fApply)),
      "rpt-13d": prof("RPT-0002", "configurare", seq(fAdd(3, "tip", "multi"), fAdd(4, "statut", "multi"), fAdd(5, "subdiviziune", "single"), async (h) => { if (!ekPhone()) { await h.click("#rpt-panel [data-filter-more]"); await h.wait(250); } else { await h.click("#rpt-panel [data-filter-all]"); await h.wait(500); } })),
      /* rpt-filter-order-v1: the filter order = the chips' order — „Subdiviziune” (6th, in «Mai multe») moved up twice with ↑
         becomes the 4th chip, „Tip solicitare” goes to «Mai multe» */
      /* rpt-filter-list-v1: the filter list = the column list; a filter item opens the same panel (field + type) to edit */
      "rpt-14b": prof("RPT-0002", "configurare", async (h) => { await h.scroll('#rpt-panel [data-rpt-ci="f2"]'); await h.click('#rpt-panel [data-rpt-ci="f2"] .e-permits-doc-kwselect button'); await h.wait(300); }),
      "rpt-14c": prof("RPT-0002", "configurare", seq(condAdd("#rpt-panel"), setCond("#rpt-panel", "f4", "subdiviziune"), async (h) => { await h.click('#rpt-panel [aria-controls$="cf-f4-value-menu"]'); await h.wait(300); })),
      "rpt-14a": prof("RPT-0002", "configurare", seq(fAdd(3, "tip", "multi"), fAdd(4, "statut", "multi"), fAdd(5, "subdiviziune", "single"), async (h) => { { const el = await h.find('#rpt-panel [data-rpt-handle="cond|f6"]'); el.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true })); } await h.wait(450); { const el = await h.find('#rpt-panel [data-rpt-handle="cond|f6"]'); el.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true })); } await h.wait(450); await h.scroll('#rpt-panel [data-rpt-conds="top"]'); await h.wait(600); })),
      /* rpt-cond-text-v1: the asked Text condition (RPT-0007 „Nr. dosar conține”) = the search field; no match */
      "rpt-13e": prof("RPT-0007", "configurare", async (h) => { await h.scroll("#rpt-panel [data-rpt-preview] .e-permits-rpt-card"); await h.fill("#rpt-panel [data-rpt-q]", "1048", { leave: false }); await h.wait(400); }),
      "rpt-13f": prof("RPT-0007", "configurare", async (h) => { await h.scroll("#rpt-panel [data-rpt-preview] .e-permits-rpt-card"); await h.fill("#rpt-panel [data-rpt-q]", "zzz", { leave: false }); await h.wait(400); }),
      /* rpt-feature-v1: „Formulă nouă” for every author — added (enters the set at the save; info in the panel), an identical
         one (the existing formula is chosen), a local user's set on a source without his reports (empty set) */
      "rpt-16a": list(seq(nou, step1, next, cols, calcPanel, fxNew("Ponderea dosarelor în termen", "A / B × 100", "percent"))),
      "rpt-16b": list(seq(nou, step1, next, cols, calcPanel, fxNew("Procent în termen", "(A / B) × 100", "percent"))),
      "rpt-16c": list(seq(nou, async (h) => { await h.click(`${C} #rpt-e-category`); await h.click(`${C} [data-rpt-pick="category|tabelar"]`); await h.choose(`${C} select[data-rpt-field="source"]`, "reg-avize"); await h.fill("#rpt-e-name-ro", "Raport avize pe tip", { leave: false }); }, next, calcPanel), null, AUTH),
      "rpt-16d": list(seq(nou, step1, next, cols, calcPanel, fxNew("Ponderea dosarelor în termen", "A / B × 100", "percent"), async (h) => { await h.fill("#rpt-c-name-ro", "În termen, %", { leave: false }); await h.choose(`${DR} select[data-rpt-col-op="A"]`, "c4"); await h.choose(`${DR} select[data-rpt-col-op="B"]`, "c3"); }, saveCol, async (h) => { await h.click(`${C} [data-rpt-save]`); await h.find("#rpt-panel"); await h.click("#rpt-tab-istoric"); await h.wait(400); }))
    };
  }

  function rboDemoStates() {
    const SPEC = "ansp-specialist-chisinau", SUP = "ansp-supervisor-chisinau";
    const READY = "[data-workplace-row], [data-workplace-stack] .e-permits-empty, [data-reg-page]:not([hidden]) :is([data-rbo-report], .e-permits-rbo .e-permits-empty, .e-permits-empty)";
    const page = (hash, run, params, as = SPEC) => ({ flow: "back-office", as, hash, ...(params ? { params } : {}), ready: READY, delay: 900, run });
    const gen = (mode = "fara") => async (h) => {
      if (mode !== "fara" || document.querySelector("[data-rbo-gen-trigger]")) { await h.click("[data-rbo-gen-trigger]"); await h.wait(200); }
      await h.click(`[data-rbo-generate="${mode}"]`); await h.wait(900); await h.find("[data-rbo-result]:not([aria-busy])");
    };
    const seq = (...steps) => async (h) => { for (const step of steps) await step(h); };
    return {
      "rbo-01": page("#rapoarte-bo"),
      "rbo-01a": page("#rapoarte-bo", null, null, SUP),
      /* rbo-search-v1: the list search — results (diacritics-insensitive, groups + counts follow) / no match */
      "rbo-01b": page("#rapoarte-bo", async (h) => { await h.fill("[data-workplace-search]", "performanta", { leave: false }); await h.wait(300); }),
      "rbo-01c": page("#rapoarte-bo", async (h) => { await h.fill("[data-workplace-search]", "autorizatii zzz", { leave: false }); await h.wait(300); }),
      /* rbo-list-toolbar-v1: Categorie filter applied (only that group) · the „Sortează” menu open */
      "rbo-01d": page("#rapoarte-bo", async (h) => {
        window.GEAPShellApi.setRegistryFilters("rapoarte-bo", { categorie: ["Rapoarte statistice"] });
        document.querySelector('[data-nav-item][data-nav-id="rapoarte-bo"]').click(); await h.wait(700);
        const bar = document.querySelector("[data-workplace-filters]");
        const toggle = document.querySelector("[data-workplace-filter-toggle]");
        if (bar?.hidden && toggle && toggle.getClientRects().length && !toggle.classList.contains("e-permits-filter-trigger--icon")) { toggle.click(); await h.wait(400); }
      }),
      "rbo-01e": page("#rapoarte-bo", async (h) => { await h.click("[data-workplace-sort-trigger]"); await h.wait(300); }),
      "rbo-02": page("#rapoarte-bo/RPT-0047"),
      /* Perioada cleared with the chip ×: the chip back to plain „Perioada” in the error look + „Alege perioada raportului.” */
      "rbo-02a": page("#rapoarte-bo/RPT-0047", async (h) => { if (ekPhone()) return; await h.click('.e-permits-rbo__fbar [aria-label="Șterge filtrul Perioada"]'); await h.wait(300); }),
      "rbo-03": page("#rapoarte-bo/RPT-0047", null, { rbo: "generat" }),
      "rbo-03a": page("#rapoarte-bo/RPT-0047", null, { rbo: "generat" }, SUP),
      "rbo-04": page("#rapoarte-bo/RPT-0049", async (h) => { await h.click("[data-rbo-gen-trigger]"); await h.wait(150); }),
      "rbo-05": page("#rapoarte-bo/RPT-0047", async (h) => { await h.click("[data-rbo-export-trigger]"); await h.wait(150); }, { rbo: "generat" }),
      "rbo-06": page("#rapoarte-bo/RPT-0047", null, { rbo: "fara-date,generat" }),
      "rbo-07": page("#rapoarte-bo", null, { rbo: "fara-permisiune" }),
      "rbo-08": page("#rapoarte-bo/RPT-0049", null, { rbo: "generat-cu" }),
      "rbo-08a": page("#rapoarte-bo/RPT-0049", null, { rbo: "generat" }),
      /* the filters changed after a generation: the result stays + the warning notice, 16 above the table */
      "rbo-09": page("#rapoarte-bo/RPT-0047", seq(async (h) => { await ffFacet(h, "b-statut"); await ekTick(h, [1]); await h.click(ekPhone() ? "[data-sheet-apply]" : "[data-filter-confirm]"); await h.wait(300); }, ekCommit, async (h) => { await h.wait(300); document.activeElement?.blur?.(); }), { rbo: "generat" }),
      /* a real „Generează” click (short loading → the result) */
      "rbo-03b": page("#rapoarte-bo/RPT-0047", gen())
    };
  }

  function codDemoStates() {
    const ADMIN = "ansp-central-admin", LOCAL = "ansp-local-admin", SPEC = "ansp-specialist-chisinau";
    const LIST = "[data-registry-kind='reguli-numerotare'] li[data-workplace-row], [data-registry-kind='reguli-numerotare'] .e-permits-empty";
    const list = (run, params, as = ADMIN) => ({ flow: "back-office", as, hash: "#reguli-numerotare", ...(params ? { params } : {}), ready: LIST, delay: 900, run });
    const denied = (as, params) => ({ flow: "back-office", as, hash: "#reguli-numerotare", ...(params ? { params } : {}), ready: ".e-permits-empty", delay: 900 });
    const seq = (...steps) => async (h) => { for (const step of steps) if (step) await step(h); };
    const tab = (id) => async (h) => { await h.click(`[data-workplace-tab="${id}"]`); await h.wait(350); };
    const search = (text) => async (h) => { await h.fill("[data-workplace-search]", text); await h.wait(350); };
    const D = "[data-cod-drawer]:not([hidden])";
    const row = (id) => async (h) => { (await h.find(`li[data-workplace-row="${id}"]`)).scrollIntoView({ block: "center" }); await h.wait(200); await h.click(`li[data-workplace-row="${id}"] .e-permits-stack__title`); await h.find(`${D} .drawer__body > *`); await h.wait(400); };
    const fill = (key, text) => async (h) => { await h.fill(`${D} #cod-${key}`, text, { leave: false }); await h.wait(150); };
    const save = async (h) => { await h.click(`${D} [data-cod-save]`); await h.wait(450); };
    const blur = async (h) => { document.activeElement?.blur?.(); await h.wait(150); };
    /* other modules the Feature reaches (Registre in AdminPortal, KPI, Tablouri de bord) */
    const reg = (run) => ({ flow: "back-office", as: ADMIN, hash: "#registre-config", ready: "[data-registry-kind='registre-admin'] tr[data-workplace-row]", delay: 900, run });
    const regProf = (id, run) => ({ flow: "back-office", as: ADMIN, hash: `#registru-config/${id}/informatii`, ready: "#rga-panel .e-permits-dosar-profil__section", delay: 900, run });
    const rgaMenuItem = (attr) => async (h) => { await h.click(".e-permits-page-header [data-stack-menu-trigger]"); await h.wait(200); await h.click(`[${attr}]`); await h.wait(400); };
    const rgaAdd = async (h) => { await h.click('[data-workplace-add-product="rga-new"]'); await h.wait(300); };
    const rgaFill = (object, scope, text, extra) => async (h) => { await rgaAdd(h); await h.choose('[data-rga-field="object"]', object); if (scope) await h.click(`[data-rga-scope="${scope}"]`); if (extra) await extra(h); await h.fill("#rga-ro", text, { leave: false }); await h.wait(150); };
    const kpi = (run) => ({ flow: "back-office", as: ADMIN, hash: "#kpi", ready: "[data-registry-kind='kpi'] tr[data-workplace-row]", delay: 900, run });
    const kpiProf = (id, run) => ({ flow: "back-office", as: ADMIN, hash: `#kpi/${id}/definitie`, ready: "#kpi-panel", delay: 900, run });
    return {
      /* US-328 — the rules page */
      "cod-01": list(),
      "cod-01a": list(tab("cu-id")),
      "cod-01b": list(tab("fara-id")),
      "cod-01c": list(seq(tab("cu-id"), search("REG"))),
      "cod-01d": list(seq(tab("cu-id"), search("zzz"))),
      "cod-01e": list(seq(tab("cu-id"), row("id-FRM"))),
      "cod-01f": list(seq(tab("fara-id"), row("fara-4"))),
      "cod-02": list(row("doc-decizie")),
      "cod-02a": list(seq(row("doc-decizie"), fill("template", "DR-{NR}-{AN}"), fill("len", ""), save)),
      "cod-02b": list(seq(row("doc-decizie"), fill("template", "DEC-{NR}/{YYYY}"), fill("len", "5"), blur)),
      "cod-02c": list(seq(row("doc-decizie"), fill("template", "DEC-{NR}/{YYYY}"), save)),
      "cod-02d": list(seq(row("doc-decizie"), fill("template", "DEC-{NR}/{YYYY}"), save), { numerotare: "eroare" }),
      "cod-02e": list(row("doc-cerere")),
      "cod-02f": list(row("doc-cod-serviciu")),
      "cod-03": denied(SPEC),
      "cod-03a": denied(LOCAL),
      "cod-03b": list(null, { numerotare: "local" }, LOCAL),

      /* US-327 — the ONE read-only ID: list column (compact copy), profile header meta, edit form locked, create without
         ID, a new object / a clone = the next ID of the type */
      "cod-10": reg(),
      "cod-10a": regProf("reg-dosare"),
      "cod-10b": regProf("reg-dosare", rgaMenuItem("data-rga-edit")),
      "cod-10c": reg(seq(rgaFill("Case", "Global", "dosare în lucru"), async (h) => { await h.click("[data-rga-create-save]"); await h.wait(600); })),
      "cod-11": kpi(),
      "cod-11a": kpiProf("kpi-t01"),
      "cod-11c": kpi(seq(async (h) => { (await h.find('tr[data-workplace-row="kpi-t02"]')).scrollIntoView({ block: "center" }); await h.wait(250); await h.click('tr[data-workplace-row="kpi-t02"] [data-stack-menu-trigger]'); await h.wait(200); await h.click('[data-kpi-row-clone="kpi-t02"]'); await h.find("[data-kpi-editor] #kpi-c-name-ro"); }, async (h) => { await h.fill("[data-kpi-editor] #kpi-c-code", "T-05", { leave: false }); await h.click("[data-kpi-editor] [data-kpi-draft]"); await h.find("#kpi-panel"); await h.wait(600); })),
      "cod-12": { flow: "back-office", as: ADMIN, hash: "#tablouri-de-bord", ready: "[data-registry-kind='tablouri-de-bord'] li[data-workplace-row]", delay: 900 },

      /* US-329 — type A name: „Registru” locked + free text + the authority / service ID, hint + example, duplicate */
      "cod-20": reg(rgaAdd),
      "cod-20a": reg(rgaFill("Case", "Authority", "licențe gaze naturale", async (h) => { await h.choose('[data-rga-field="authority"]', "ASP"); })),
      "cod-20b": reg(rgaFill("Case", "Service", "acte", async (h) => { await h.choose('[data-rga-field="service"]', "003000118"); })),
      "cod-20c": reg(seq(rgaFill("Case", "Global", "DOSARE"), async (h) => { await h.click("[data-rga-create-save]"); await h.wait(400); })),
      "cod-20d": regProf("reg-dosare", seq(rgaMenuItem("data-rga-edit"), async (h) => { await h.fill("#rga-ro", "note  de PLATĂ", { leave: false }); await h.click("[data-rga-edit-save]"); await h.wait(400); })),

      /* US-330 — generated file names in the document viewer („Fișier”) */
      "cod-30": dos(SPEC, "eliberat", "decizie"),
      "cod-30a": dos(SPEC, "respins", "decizie", { decizia: "respingere" }, async (h) => { await docEye("Decizie de respingere", "acte")(h); await h.click('#dosar-detail-modal [data-doc-viewer-tab="data"]'); await h.find("#dosar-detail-modal .e-permits-doc-viewer--data .e-permits-dosar-profil__section"); }),
      "cod-30b": dos(SPEC, "eliberat", "documente")
    };
  }

  function syncDemoStates() {
    const ADMIN = "ansp-central-admin", LOCAL = "ansp-local-admin", SPEC = "ansp-specialist-chisinau";
    const K = "[data-registry-kind='sincronizare']";
    const LIST = `${K} tr[data-workplace-row], ${K} .e-permits-empty`;
    const list = (run, params, as = ADMIN) => ({ flow: "back-office", as, hash: "#sincronizarea-mediilor", ...(params ? { params } : {}), ready: LIST, delay: 900, run });
    const denied = (as, params) => ({ flow: "back-office", as, hash: "#sincronizarea-mediilor", ...(params ? { params } : {}), ready: ".e-permits-empty", delay: 900 });
    const seq = (...steps) => async (h) => { for (const step of steps) if (step) await step(h); };
    const tab = (id) => async (h) => { await h.click(`[data-workplace-tab="${id}"]`); await h.wait(350); };
    const search = (text) => async (h) => { await h.fill("[data-workplace-search]", text); await h.wait(400); };
    const pick = (...ids) => async (h) => { for (const id of ids) { await h.click(`${K} [data-workplace-select-row="${id}"]`); await h.wait(80); } await h.wait(200); };
    const MODAL = "#case-action-modal.is-active .e-permits-sync-review";
    /* selection-bar-v1: selected rows → the selection bar's „Sincronizează (N)”; nothing selected → „Sincronizează tot (N)” */
    const selected = async (h) => { await h.click(`${K} [data-sync-selection] [data-sync-scope="selected"]`); await h.find(MODAL); await h.wait(300); };
    const all = async (h) => { await h.click(`${K} [data-sync-tool][data-sync-scope="all"]`); await h.find(MODAL); await h.wait(300); };
    const blur = async (h) => { document.activeElement?.blur?.(); await h.wait(150); };
    const step = (id, pair) => async (h) => { const b = await h.find(`${K} [data-sync-step="${id}"][data-sync-pair="${pair}"]`); b.scrollIntoView({ block: "center" }); await h.wait(150); await h.click(`${K} [data-sync-step="${id}"][data-sync-pair="${pair}"]`); await h.find(MODAL); await h.wait(300); };
    const mode = (value) => async (h) => { await h.click(`#case-action-modal .e-permits-sync-mode:has([data-sync-mode][value="${value}"])`); await h.wait(250); };
    const reason = (text) => async (h) => { await h.fill("#sync-reason", text, { leave: false }); await h.wait(120); };
    const own = (id, text) => async (h) => { await h.fill(`[data-sync-own="${id}"]`, text, { leave: false }); await h.wait(120); };
    const confirm = async (h) => { await h.click("#case-action-modal [data-sync-confirm]"); await h.wait(500); };
    const history = (id) => async (h) => { const r = await h.find(`${K} tr[data-workplace-row="${id}"]`); r.scrollIntoView({ block: "center" }); await h.wait(150); await h.click(`${K} tr[data-workplace-row="${id}"] td[data-column="tip"]`); await h.find("[data-sync-drawer]:not([hidden]) .drawer__body > *"); await h.wait(400); };
    /* env-sync-activity-tab-v1: the activity = the last status tab „Activitate” (after the divider) */
    const activity = async (h) => { await h.click(`${K} [data-workplace-tab="activity"]`); await h.find(`${K} [data-sync-activity]:not([hidden]) > *`); document.activeElement?.blur?.(); await h.wait(250); };
    const actSearch = (text) => async (h) => { await h.fill(`${K} [data-workplace-search]`, text); await h.wait(300); };
    /* env-pkg-v1 (proposal): the package flows */
    const pkgList = (run, mode = "pachet") => list(run, { sincronizare: mode });
    const pkgMenu = async (h) => { await h.click(`${K} [data-sync-pkg] [data-stack-menu-trigger]`); await h.wait(250); };
    const expSel = async (h) => { await h.click(`${K} [data-sync-selection] [data-sync-pkg-export="selected"]`); await h.find(MODAL); await h.wait(300); };
    const IMP = "#case-action-modal.is-active [data-sync-drop]";
    const impOpen = async (h) => { await h.click('#sync-pkg-menu [data-sync-pkg-import]'); await h.find(IMP); await h.wait(250); };
    /* import-steps-v1: a file starts the check at once — wait for the verify step (ok / uptodate), the error card, or the
       loading card (imp-01b holds it with ?sincronizare=pachet,verificare) */
    const upload = (kind, until = kind === "ok" ? MODAL : "#case-action-modal.is-active .e-permits-sync-file.is-error") => async (h) => {
      const { name, text } = window.GEAPEnvSync.demoFile(kind);
      const input = document.querySelector("#case-action-modal [data-sync-import-file]");
      const dt = new DataTransfer();
      dt.items.add(new File([text], name, { type: name.endsWith(".json") ? "application/json" : "application/pdf" }));
      input.files = dt.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      await h.find(until, null, 8000);
      document.activeElement?.blur?.();
      await h.wait(350);
    };
    const ERR = "#case-action-modal.is-active .e-permits-sync-file.is-error";
    const tech = async (h) => { await h.click("[data-sync-tech]"); await h.wait(300); document.activeElement?.blur?.(); };
    /* env-sync-row-menu-v1: a draft's actions live in the row ⋮ (fixed menu) — open it, then the item */
    const rowMenu = (id) => async (h) => { const tr = await h.find(`${K} tr[data-workplace-row="${id}"]`); tr.scrollIntoView({ block: "center" }); await h.wait(150); await h.click(`${K} tr[data-workplace-row="${id}"] [data-stack-menu-trigger]`); await h.wait(250); };
    const assign = (id) => async (h) => { await rowMenu(id)(h); await h.click(`[data-sync-assign="${id}"]`); await h.find(MODAL); await h.wait(300); };
    const publish = (id) => async (h) => { await rowMenu(id)(h); await h.click(`[data-sync-publish="${id}"]`); await h.find(MODAL); await h.wait(300); };
    const rowAt = (id) => async (h) => { await h.wait(300); (await h.find(`${K} tr[data-workplace-row="${id}"]`)).scrollIntoView({ block: "center" }); document.activeElement?.blur?.(); await h.wait(300); };
    const toBatch = async (h) => { await h.click("[data-toast-action]"); await h.find(`${K} [data-sync-activity] .is-open`); document.activeElement?.blur?.(); await h.wait(400); };
    const batch = (id) => async (h) => { await h.click(`[data-sync-batch="${id}"]`); await h.wait(250); (await h.find(`[data-sync-batch="${id}"]`)).scrollIntoView({ block: "start" }); document.activeElement?.blur?.(); await h.wait(200); };
    return {
      /* US-346 — the list */
      "sync-01": list(),
      "sync-01a": list(tab("ds")),
      "sync-01b": list(tab("sp")),
      "sync-01c": list(seq(ekPick("tip", ["Șablon"]), ekCommit, async (h) => { await h.wait(300); document.activeElement?.blur?.(); })),
      "sync-01d": list(search("clasificator")),
      "sync-01e": list(search("zzz")),
      "sync-01f": list(null, { sincronizare: "gol" }),
      /* the selection bar (3 selected) replaces the toolbar; 01h = the toolbar's „Sincronizează tot (14)” on a pair tab;
         01i = Esc cleared the selection (toolbar back, focus on the header checkbox) */
      "sync-01g": list(seq(pick("FRM-0012", "TPL-0019", "NTF-0008"), blur)),
      "sync-01h": list(tab("ds")),
      "sync-01i": list(seq(pick("FRM-0012", "TPL-0019"), async (h) => { document.querySelector(`${K} [data-workplace-select-row="TPL-0019"]`)?.focus(); document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await h.wait(300); })),
      "sync-02": denied(SPEC),
      "sync-02a": denied(LOCAL),
      /* US-347 — one object, one pair (fixed direction) */
      "sync-03": list(step("FRM-0012", "ds")),
      "sync-03a": list(step("TRF-0021", "sp")),
      "sync-03b": list(seq(step("FRM-0012", "ds"), confirm)),
      "sync-03c": list(seq(step("FRM-0012", "ds"), reason("Formularul nou pentru autorizațiile sanitare"), confirm)),
      /* US-348 — batch: both directions, one direction, empty direction, own reason, success */
      "sync-04": list(seq(pick("FRM-0012", "TRF-0021", "SET-0006"), selected)),
      "sync-04a": list(seq(pick("FRM-0012", "TRF-0021", "SET-0006"), selected, mode("sp"))),
      "sync-04b": list(seq(pick("SET-0006", "CLS-0007"), selected, mode("sp"))),
      "sync-04c": list(seq(tab("sp"), all)),
      /* the success toast's „Vezi lotul” → the Activitate tab, the new batch open at the top */
      "sync-04e": list(seq(pick("FRM-0012", "TRF-0021", "SET-0006"), selected, reason("Pachetul de configurare din noiembrie"), async (h) => { await h.click("#case-action-modal [data-sync-confirm]"); await h.click("[data-toast-action]"); await h.find(`${K} [data-sync-activity] .is-open`); await h.wait(400); })),
      "sync-04d": list(seq(pick("FRM-0012", "TRF-0021", "SET-0006"), selected, reason("Pachetul de configurare din noiembrie"), own("TRF-0021", "Tariful aprobat prin ordinul nr. 112"), confirm)),
      /* US-351 — blocked buttons + skipped objects in a batch */
      "sync-05": list(async (h) => { (await h.find(`${K} [data-sync-step="NTF-0008"]`)).scrollIntoView({ block: "center" }); await h.wait(200); }),
      "sync-05a": list(seq(pick("TPL-0019", "NTF-0008", "CNT-0008", "PRC-0004"), selected)),
      "sync-05b": list(seq(pick("TPL-0019", "NTF-0008", "CNT-0008", "PRC-0004"), selected, reason("Promovarea pachetului de conținut"), confirm, activity)),
      /* US-352 — history */
      "sync-06": list(history("FRM-0012")),
      "sync-06a": list(history("SET-0011")),
      /* env-sync-panel-v1: both directions available in the panel — primary = the first step, secondary = the other */
      "sync-06c": list(history("JOB-0002")),
      "sync-06d": list(seq(history("JOB-0002"), async (h) => { await h.click('[data-sync-drawer] [data-sync-step="JOB-0002"][data-sync-pair="ds"]'); await h.find("#case-action-modal.is-active .e-permits-sync-review"); await h.wait(300); })),
      /* env-sync-panel-v2: one Alert card per pair — 06e draft blocks DEV → STAGING (no primary, PROD at zi), 06f failed
         validation gate on DEV ⇄ STAGING (no primary), 06g PROD holds the highest version (Preia v4 în
         STAGING = primary), 06h failed gate on STAGING ⇄ PROD */
      "sync-06e": list(history("NTF-0008")),
      "sync-06f": list(history("TPL-0019")),
      "sync-06g": list(history("TRF-0021")),
      "sync-06h": list(history("NTF-0014")),
      "sync-06b": list(seq(activity, async (h) => { await h.click('[data-sync-history="FRM-0009"]'); await h.find("[data-sync-drawer]:not([hidden]) .drawer__body > *"); await h.wait(400); })),
      /* US-353 — activity */
      "sync-07": list(activity),
      "sync-07a": list(seq(activity, batch("B-0141"))),
      "sync-07b": list(seq(activity, async (h) => { await h.click("[data-sync-audit]"); await h.find("#dosar-detail-modal.is-active"); await h.wait(400); })),
      /* on Activitate the header search (same slot) filters the batches (matching batches open); 07d = no match */
      "sync-07c": list(seq(activity, actSearch("tarif"), blur)),
      "sync-07d": list(seq(activity, actSearch("zzz"), blur)),
      /* back from Activitate to a scope tab: toolbar + tabs in the same place, the list's own search text back */
      "sync-07e": list(seq(activity, tab("sp"), blur)),
      /* the search text is kept per view: „clasificator” on the list → Activitate (empty field) → back = „clasificator” again */
      "sync-07f": list(seq(search("clasificator"), activity, tab("all"), blur)),
      /* env-sync-rowopen-v1: a batch step row = the row that opens the object panel — 07g keyboard focus on a row (ring +
         band), 07h Enter on it opens the panel */
      "sync-07g": list(seq(activity, async (h) => { const r = await h.find(`${K} [data-sync-activity] tr[data-sync-history="FRM-0012"]`); r.focus({ preventScroll: true }); await h.wait(250); })),
      "sync-07h": list(seq(activity, async (h) => { const r = await h.find(`${K} [data-sync-activity] tr[data-sync-history="FRM-0012"]`); r.focus({ preventScroll: true }); r.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); await h.find("[data-sync-drawer]:not([hidden]) .drawer__body > *"); await h.wait(400); })),

      /* PROPOSAL for the PO (env-pkg-v10, 2026-12-02 — AGE concept DEC-075; ?sincronizare=pachet[,dev|,prod|,ciorna]): each
         screen sees only its own environment; objects move forward DEV → STAGING → PROD by an exported file. exp = list per
         environment + export · imp = import into STAGING / PROD (separate checks) · asg = assignments of an imported draft ·
         pub = publish here · act = this environment's audit trail */
      "sync-exp-00": pkgList(blur),
      "sync-exp-01": pkgList(pkgMenu, "pachet,prod"),
      "sync-exp-02": pkgList(pkgMenu, "pachet,dev"),
      "sync-exp-03": pkgList(seq(pick("PRC-0004", "JOB-0002", "TPL-0023"), expSel)),
      "sync-exp-04": pkgList(seq(pick("PRC-0004", "JOB-0002", "TPL-0023"), expSel, reason("Configurarea de decembrie, acceptată la testare"), confirm)),
      "sync-imp-01": pkgList(seq(pkgMenu, impOpen)),
      "sync-imp-01b": pkgList(seq(pkgMenu, impOpen, upload("ok", "#case-action-modal.is-active .e-permits-sync-file.is-uploading")), "pachet,verificare"),
      "sync-imp-02": pkgList(seq(pkgMenu, impOpen, upload("ok"))),
      /* sync-check-v2 (PO 2026-12-07: Semnătură + Criptare removed): 03 (unsigned file) = alias of 02, 04 (invalid
         signature) = the remaining blocking check with „Detalii tehnice” open — an older file format */
      "sync-imp-03": pkgList(seq(pkgMenu, impOpen, upload("ok"))),
      "sync-imp-04": pkgList(seq(pkgMenu, impOpen, upload("format"), tech)),
      "sync-imp-05": pkgList(seq(pkgMenu, impOpen, upload("ok", ERR)), "pachet,prod"),
      "sync-imp-06": pkgList(seq(pkgMenu, impOpen, upload("ok"), reason("Formularul nou și procesul de avizare, pentru testarea de acceptanță"), confirm)),
      /* schita-v1: the „Schițe importate” tab (STAGING already holds the PKG-0150 drafts) */
      "sync-imp-07": pkgList(seq(tab("drafts"), blur), "pachet,ciorna"),
      "sync-asg-01": pkgList(seq(assign("PRC-0009"), async (h) => { await h.choose("#case-action-modal select[data-sync-asg='0']", "Specialist avizare"); await h.wait(250); document.activeElement?.blur?.(); }), "pachet,ciorna"),
      "sync-asg-02": pkgList(seq(assign("PRC-0009"), async (h) => { await h.choose("#case-action-modal select[data-sync-asg='0']", "Specialist avizare"); await h.wait(200); await h.choose("#case-action-modal select[data-sync-asg='1']", "Șef de secție avizare"); await h.wait(200); }, confirm, rowAt("PRC-0009")), "pachet,ciorna"),
      "sync-pub-01": pkgList(publish("FRM-0012"), "pachet,ciorna"),
      "sync-pub-02": pkgList(seq(publish("FRM-0012"), reason("Formularul nou, acceptat la testare"), confirm), "pachet,ciorna"),
      "sync-act-01": pkgList(seq(publish("FRM-0012"), reason("Formularul nou, acceptat la testare"), confirm, async (h) => { await h.click("[data-toast-action]"); await h.find(`${K} [data-sync-activity]:not([hidden]) tbody tr`); document.activeElement?.blur?.(); await h.wait(400); }), "pachet,ciorna"),
      "sync-act-02": pkgList(activity, "pachet,prod"),
      /* env-sync-trail-open-v1 (PO): a trail row opens the event in the shared audit event detail */
      "sync-act-03": pkgList(seq(activity, async (h) => { await h.click(`${K} [data-sync-activity] tr[data-sync-trail]`); await h.find("#dosar-detail-modal.is-active"); await h.wait(400); }), "pachet,prod"),
      /* env-sync-row-menu-v1 (PO): the imported draft's ⋮ open (Publică aici… disabled with its reason until the assignments are set) */
      "sync-exp-01b": pkgList(rowMenu("TRF-0021"), "pachet,prod"),
      "sync-exp-01c": pkgList(rowMenu("PRC-0009"), "pachet,ciorna")
    };
  }

  function frmDemoStates() {
    const ADMIN = "ansp-central-admin", LOCAL = "ansp-local-admin", SPEC = "ansp-specialist-chisinau";
    const LIST = "[data-registry-kind='formulare-globale'] li[data-workplace-row], [data-registry-kind='formulare-globale'] .e-permits-empty";
    const list = (run, params, as = ADMIN) => ({ flow: "back-office", as, hash: "#formulare-globale", ...(params ? { params } : {}), ready: LIST, delay: 900, run });
    const denied = (as, params) => ({ flow: "back-office", as, hash: "#formulare-globale", ...(params ? { params } : {}), ready: ".e-permits-empty", delay: 900 });
    const M = "#case-action-modal.is-active";
    const FB = "[data-fb-scope='global']";
    const seq = (...steps) => async (h) => { for (const step of steps) if (step) await step(h); };
    const MENU = (id) => async (h) => { (await h.find(`li[data-workplace-row="${id}"]`)).scrollIntoView({ block: "center" }); await h.wait(250); await h.click(`li[data-workplace-row="${id}"] [data-stack-menu-trigger]`); await h.wait(200); };
    const ITEM = (attr, id) => async (h) => { await MENU(id)(h); await h.click(`[${attr}="${id}"]`); await h.wait(300); };
    const search = (text) => async (h) => { await h.fill("[data-workplace-search]", text); await h.wait(350); };
    const nou = async (h) => { await h.click('[data-workplace-add-product="frm-new"]'); await h.find(`${M} #frm-new-name`); };
    const create = async (h) => { await h.click(`${M} [data-frm-create]`); await h.wait(350); };
    const name = (text) => async (h) => { await h.fill(`${M} #frm-new-name`, text, { leave: false }); };
    const filled = seq(nou, name("cerere de clarificări"), async (h) => { await h.choose(`${M} select[data-frm-new="nameKind"]`, "examinare"); await h.fill(`${M} #frm-new-desc`, "Întrebările specialistului către solicitant, cu termenul de răspuns.", { leave: false }); });
    const open = (id) => async (h) => { await h.click(`li[data-workplace-row="${id}"] .e-permits-stack__title`); await h.find(`${FB} [data-fb-panel] #fb-p-nameText`); await h.wait(400); };
    const edit = (id, run, params) => list(seq(open(id), run), params);
    const typeName = (text) => async (h) => { await h.fill(`${FB} #fb-p-nameText`, text, { leave: false }); await h.wait(200); };
    const save = async (h) => { if (narrow()) document.querySelector(`${FB} [data-fb-save]`).click(); else await h.click(`${FB} [data-fb-save]`); await h.wait(500); };
    /* ≤ 960 the builder hides Salvează / Publică / the version chip (editing needs the desktop): the phone captures open
       the same dialogs through the module */
    const narrow = () => window.matchMedia("(max-width: 960px)").matches;
    const curId = () => window.GEAPFormBuilder?.form?.code;
    const publish = async (h) => { if (narrow()) window.GEAPFormsGlobal.openPublish(curId(), null); else await h.click(`${FB} [data-fb-publish]`); await h.find(`${M} #frm-publish-note`); };
    const note = (text) => async (h) => { await h.fill(`${M} #frm-publish-note`, text, { leave: false }); };
    const versions = async (h) => { if (narrow()) window.GEAPFormsGlobal.openVersions(curId()); else await h.click(`${FB} [data-fb-version]`); await h.find(`${M} [data-frm-ver-view]`); };
    const verMenu = (nr) => async (h) => { await h.click(`${M} li:has([data-frm-ver-view="${nr}"]) [data-stack-menu-trigger]`); await h.wait(200); };
    const restore = (nr) => async (h) => { await verMenu(nr)(h); await h.click(`[data-frm-ver-restore="${nr}"]`); await h.find(`${M} #frm-restore-note`); };
    const imp = async (h) => { await h.click('[data-workplace-secondary-product="frm-import"]'); await h.find(`${M} [data-frm-import-apply]`); };
    const file = (kind) => async (h) => { window.GEAPFormsGlobal.demoImport(kind); await h.wait(350); };
    const blur = async (h) => { document.activeElement?.blur?.(); await h.wait(150); };
    return {
      /* US-331 — registry */
      "frm-01": list(),
      "frm-01a": list(search("retragere")),
      "frm-01b": list(search("FRM-0104")),
      "frm-01c": list(search("zzz")),
      "frm-01d": list(null, { formulare: "gol" }),
      "frm-01e": list(MENU("FRM-0104")),
      "frm-01f": list(null, { formulare: "local" }, LOCAL),
      /* AC-01 / 02 / 14: no permission (no menu item, direct address refused) · local admin not granted · no create */
      "frm-02": denied(SPEC),
      "frm-02a": denied(LOCAL),
      "frm-02b": list(null, { formulare: "fara-creare" }),
      /* US-332 — create */
      "frm-03": list(nou),
      "frm-03a": list(seq(nou, create)),
      "frm-03b": list(filled),
      "frm-03c": list(seq(nou, name("cerere ".repeat(25).trim()), create)),
      "frm-03d": list(seq(filled, create), { formulare: "autoritate-inactiva" }),
      "frm-03e": list(seq(filled, create, async (h) => { await h.find(`${FB} [data-fb-panel] #fb-p-nameText`); await h.wait(500); })),
      /* US-333 — Setări generale formular in the Form Designer */
      "frm-04": edit("FRM-0101", blur),
      "frm-04a": edit("FRM-0101", typeName("cerere de retragere")),
      "frm-04b": edit("FRM-0101", seq(typeName("cerere de retragere"), save, blur)),
      "frm-04c": edit("FRM-0101", seq(typeName(""), save)),
      "frm-04d": edit("FRM-0101", seq(typeName("cerere de retragere"), save), { formulare: "eroare" }),
      "frm-04e": edit("FRM-0102", async (h) => { await h.click(`${FB} [data-fb-pending]`); await h.find("#pending-changes-modal.is-active"); }),
      /* US-334 — publish */
      "frm-05": edit("FRM-0104", blur),
      "frm-05a": edit("FRM-0102", publish),
      "frm-05b": edit("FRM-0102", seq(publish, async (h) => { await h.click(`${M} [data-frm-publish-confirm]`); await h.wait(250); })),
      "frm-05c": edit("FRM-0102", seq(publish, note("Temeiul legal devine text lung; termenul de contestare scos."), async (h) => { await h.click(`${M} [data-frm-publish-confirm]`); await h.wait(500); })),
      "frm-05d": edit("FRM-0102", publish, { formulare: "schema-invalida" }),
      "frm-05e": edit("FRM-0105", publish),
      /* US-335 — versions */
      "frm-06": edit("FRM-0101", versions),
      "frm-06a": list(ITEM("data-frm-versions", "FRM-0108")),
      "frm-06b": edit("FRM-0101", seq(versions, async (h) => { await h.click(`${M} [data-frm-ver-view="1"]`); await h.wait(300); })),
      "frm-06c": edit("FRM-0102", seq(versions, restore(1))),
      "frm-06d": edit("FRM-0102", seq(versions, restore(1), async (h) => { await h.fill(`${M} #frm-restore-note`, "Revenim la textul inițial până la avizul juriștilor.", { leave: false }); await h.click(`${M} [data-frm-restore-confirm]`); await h.wait(500); })),
      "frm-06e": edit("FRM-0101", seq(versions, verMenu(2))),
      "frm-06f": list(imp),
      "frm-06g": list(seq(imp, file("ok"))),
      "frm-06h": list(seq(imp, file("new"))),
      "frm-06i": list(seq(imp, file("bad"))),
      "frm-06j": list(seq(imp, file("new"), async (h) => { await h.click(`${M} [data-frm-import-apply]`); await h.wait(500); })),
      /* US-336 — deactivate / activate */
      "frm-07": list(ITEM("data-frm-deactivate", "FRM-0104")),
      "frm-07a": list(seq(ITEM("data-frm-deactivate", "FRM-0104"), async (h) => { await h.fill(`${M} #frm-off-reason`, "Înlocuit de formularul comun de avizare.", { leave: false }); await h.click(`${M} [data-frm-off-confirm]`); await h.wait(500); })),
      "frm-07b": list(ITEM("data-frm-deactivate", "FRM-0101")),
      "frm-07c": list(seq(ITEM("data-frm-deactivate", "FRM-0104"), async (h) => { await h.click(`${M} [data-frm-off-confirm]`); await h.wait(500); }), { formulare: "eroare" }),
      "frm-07d": list(MENU("FRM-0107")),
      "frm-07e": list(seq(ITEM("data-frm-activate", "FRM-0107"), blur))
    };
  }

  function tpgDemoStates() {
    const ADMIN = "ansp-central-admin", LOCAL = "ansp-local-admin", SPEC = "ansp-specialist-chisinau";
    const LIST = "[data-registry-kind='sabloane-globale'] li[data-workplace-row], [data-registry-kind='sabloane-globale'] .e-permits-empty:not(:has(.spinner))";
    const list = (run, params, as = ADMIN, ready = LIST) => ({ flow: "back-office", as, hash: "#sabloane-globale", ...(params ? { params } : {}), ready, delay: 900, run });
    const denied = (as, params, hash = "#sabloane-globale") => ({ flow: "back-office", as, hash, ...(params ? { params } : {}), ready: ".e-permits-empty", delay: 900 });
    const M = "#case-action-modal.is-active";
    const DR = "[data-tpg-drawer]:not([hidden])";
    const SH = "[data-dtpl-sheet]:not([hidden])";
    const T = () => window.GEAPDocTemplatesGlobal;
    const seq = (...steps) => async (h) => { for (const step of steps) if (step) await step(h); };
    const blur = async (h) => { document.activeElement?.blur?.(); await h.wait(150); };
    const MENU = (id) => async (h) => { (await h.find(`li[data-workplace-row="${id}"]`)).scrollIntoView({ block: "center" }); await h.wait(250); await h.click(`li[data-workplace-row="${id}"] [data-stack-menu-trigger]`); await h.wait(200); };
    const ITEM = (attr, id) => async (h) => { await MENU(id)(h); await h.click(`[${attr}="${id}"]`); await h.wait(300); };
    const search = (text) => async (h) => { await h.fill("[data-workplace-search]", text); await h.wait(350); };
    /* create wizard */
    const nou = async (h) => { await h.click('[data-workplace-add-product="tpg-new"]'); await h.find(`${DR} #tpg-code`); };
    const code = (text, input = "#tpg-code") => async (h) => { await h.fill(`${DR} ${input}`, text, { leave: false }); };
    const next = async (h) => { await h.click(`${DR} [data-tpg-next]`); await h.wait(300); };
    const step2 = seq(nou, code("GEAP.DecizieRetragere"), next, async (h) => { await h.choose(`${DR} [data-tpg-select="process"]`, "Retragere act"); await h.fill(`${DR} #tpg-ru`, "Решение об отзыве Отзыв разрешения", { leave: false }); await h.fill(`${DR} #tpg-description`, "Decizia de retragere a actului permisiv, la cererea titularului sau din oficiu.", { leave: false }); document.querySelector(`${DR} [data-tpg-official]`)?.click(); await h.wait(200); });
    /* editor */
    const edit = (id) => async (h) => { (await h.find(`li[data-workplace-row="${id}"]`)).scrollIntoView({ block: "center" }); await h.click(`li[data-workplace-row="${id}"] [data-tpg-edit]`); await h.find(`${SH} [data-dtpl-surface]`); await h.wait(300); };
    const ed = (id, ...steps) => list(seq(edit(id), ...steps));
    const view = (v) => async (h) => { await h.click(`${SH} [data-dtpl-view="${v}"]`); await h.wait(300); };
    const insert = async (h) => { await h.click(`${SH} [data-dtpl-token="{{ValidUntil}}"]`); await h.wait(300); };
    const save = async (h) => { await h.click(`${SH} [data-dtpl-save]`); await h.wait(500); };
    const json = (text) => async (h) => { await h.fill(`${SH} [data-dtpl-json]`, text, { leave: false }); };
    const saveJson = async (h) => { await h.click(`${SH} [data-dtpl-json-save]`); await h.wait(400); };
    const generate = async (h) => { await h.click(`${SH} [data-dtpl-generate]`); await h.wait(900); };
    const publish = async (h) => { await h.click(`${SH} [data-dtpl-publish]`); await h.find(`${M} #tpg-publish-note`); };
    const note = (text) => async (h) => { await h.fill(`${M} #tpg-publish-note`, text, { leave: false }); };
    const confirm = async (h) => { await h.click(`${M} [data-tpg-publish-confirm]`); await h.wait(500); };
    /* versions */
    const versions = async (h) => { await h.click(`${SH} [data-dtpl-history]`); await h.find(`${DR} tbody tr`); await h.wait(200); };
    const verMenu = (nr) => async (h) => { await h.click(`${DR} tr:has([data-tpg-ver-view="${nr}"]) [data-stack-menu-trigger]`); await h.wait(200); };
    const verItem = (attr, nr) => async (h) => { await verMenu(nr)(h); await h.click(`[${attr}="${nr}"]`); await h.find(M); await h.wait(300); };
    /* imports */
    const imp = async (h) => { await h.click('[data-workplace-secondary-product="tpg-import"]'); await h.find(`${M} [data-tpg-import-apply]`); };
    const file = (kind) => async (h) => { T().demoImport(kind); await h.wait(350); };
    const mdocs = async (h) => { await h.click('[data-workplace-tertiary-product="tpg-import-mdocs"]'); await h.find(`${DR} #tpg-m-code`); };
    const mApply = async (h) => { await h.click(`${DR} [data-tpg-mdocs-apply]`); await h.wait(400); };
    return {
      /* US-337 — registry */
      "tpg-01": list(),
      "tpg-01a": list(search("refuz")),
      "tpg-01b": list(search("geap.act")),
      "tpg-01c": list(search("zzz")),
      "tpg-01d": list(null, { sabloane: "gol" }),
      "tpg-01e": list(null, { sabloane: "incarcare" }, ADMIN, "[data-registry-kind='sabloane-globale'] .e-permits-empty"),
      "tpg-01f": list(MENU("SDC-0404")),
      "tpg-01g": list(MENU("SDC-0401")),
      "tpg-01h": list(null, { sabloane: "local" }, LOCAL),
      /* AC-01 / 02: no permission (no menu item; a direct address refused) */
      "tpg-02": denied(SPEC),
      "tpg-02a": denied(LOCAL),
      "tpg-02b": denied(SPEC, null, "#sablon-global/nou"),
      /* US-338 — create (3 steps) */
      "tpg-03": list(nou),
      "tpg-03a": list(seq(nou, code("GEAP.Inexistent"), next)),
      "tpg-03b": list(seq(nou, code("GEAP.ActPermisiv"), next)),
      "tpg-03c": list(step2),
      "tpg-03d": list(seq(step2, next)),
      "tpg-03e": list(seq(step2, next, async (h) => { await h.click(`${DR} [data-tpg-create]`); await h.find(`${SH} [data-dtpl-surface]`); await h.wait(500); })),
      /* US-339 — editor */
      "tpg-04": ed("SDC-0401", blur),
      "tpg-04a": ed("SDC-0401", async (h) => { await h.click(`${SH} [data-dtpl-mode="html"]`); await h.wait(300); }),
      "tpg-04b": ed("SDC-0401", async (h) => { await h.fill(`${SH} [data-dtpl-field-search]`, "valab", { leave: false }); }),
      "tpg-04c": ed("SDC-0403", insert),
      "tpg-04d": ed("SDC-0403", insert, save, blur),
      "tpg-04e": ed("SDC-0401", async (h) => { T().demoBackground(); await h.find(`${M} [data-tpg-bg-apply]`); }),
      "tpg-04f": list(async (h) => { await h.click('li[data-workplace-row="SDC-0407"] [data-tpg-edit]'); await h.wait(400); }, { sabloane: "lipsa-mdocs" }),
      /* US-340 — test data + PDF preview */
      "tpg-05": ed("SDC-0401", view("test")),
      "tpg-05a": ed("SDC-0401", view("test"), json('{\n  "CaseNumber": "D-2026-004575",\n  "ApplicantName": "Victor Grosu"\n'), saveJson),
      "tpg-05b": ed("SDC-0404", view("test"), json('{\n  "ApplicantName": "Victor Grosu",\n  "LegalAddress": "mun. Chișinău, str. Ismail 45",\n  "CaseNumber": "D-2026-004575"\n}'), saveJson),
      "tpg-05c": ed("SDC-0404", view("preview")),
      "tpg-05d": ed("SDC-0401", view("preview")),
      "tpg-05e": ed("SDC-0401", view("preview"), generate),
      "tpg-05f": list(seq(edit("SDC-0401"), view("preview"), generate), { sabloane: "eroare-pdf" }),
      /* US-341 — publish in MDocs */
      "tpg-06": ed("SDC-0402", publish),
      "tpg-06a": ed("SDC-0402", publish, confirm),
      "tpg-06b": ed("SDC-0402", publish, note("Calea de contestare scoasă din tabel; descrierea scurtată."), confirm, blur),
      "tpg-06c": list(seq(edit("SDC-0402"), publish, note("Calea de contestare scoasă din tabel."), confirm), { sabloane: "eroare-mdocs" }),
      "tpg-06d": ed("SDC-0402", async (h) => { await h.click(`${SH} [data-dtpl-pending]`); await h.find("#pending-changes-modal.is-active"); }),
      "tpg-06e": ed("SDC-0404", publish),
      /* US-342 — versions */
      "tpg-07": ed("SDC-0401", versions),
      "tpg-07a": ed("SDC-0401", versions, verMenu(7)),
      "tpg-07b": ed("SDC-0401", versions, verItem("data-tpg-ver-view", 7)),
      "tpg-07c": ed("SDC-0401", versions, verItem("data-tpg-ver-fields", 7)),
      "tpg-07d": list(ITEM("data-tpg-versions", "SDC-0403")),
      "tpg-07e": ed("SDC-0401", versions, async (h) => { await h.click(`${DR} [data-tpgv-page="2"]`); await h.wait(300); }),
      /* US-343 — import from file */
      "tpg-08": list(imp),
      "tpg-08a": list(seq(imp, async (h) => { T().demoDrag(true); await h.wait(200); })),
      "tpg-08b": list(seq(imp, file("ok"))),
      "tpg-08c": list(seq(imp, file("new"))),
      "tpg-08d": list(seq(imp, file("type"))),
      "tpg-08e": list(seq(imp, file("bad"))),
      "tpg-08f": list(seq(imp, file("new"), async (h) => { await h.click(`${M} [data-tpg-import-apply]`); await h.wait(500); })),
      /* US-344 — import from MDocs */
      "tpg-09": list(mdocs),
      "tpg-09a": list(seq(mdocs, code("GEAP.NotaPlata", "#tpg-m-code"), async (h) => { await h.fill(`${DR} #tpg-m-description`, "Nota de plată generată la înregistrarea cererii.", { leave: false }); })),
      "tpg-09b": list(seq(mdocs, code("GEAP.Inexistent", "#tpg-m-code"), mApply)),
      "tpg-09c": list(seq(mdocs, code("GEAP.DecizieRefuz", "#tpg-m-code"), mApply)),
      "tpg-09d": list(seq(mdocs, code("GEAP.NotaPlata", "#tpg-m-code"), mApply, async (h) => { await h.find(`${SH} [data-dtpl-surface]`); await h.wait(500); })),
      /* US-345 — deactivate / activate / delete */
      "tpg-10": list(ITEM("data-tpg-deactivate", "SDC-0403")),
      "tpg-10a": list(seq(ITEM("data-tpg-deactivate", "SDC-0403"), async (h) => { await h.click("#service-confirm-modal.is-active [data-service-confirm-ok]"); await h.wait(500); }, blur)),
      "tpg-10b": list(MENU("SDC-0406")),
      "tpg-10c": list(seq(ITEM("data-tpg-activate", "SDC-0406"), blur)),
      "tpg-10d": list(ITEM("data-tpg-delete", "SDC-0404")),
      "tpg-10e": list(seq(ITEM("data-tpg-delete", "SDC-0404"), async (h) => { await h.click(`${M} [data-tpg-delete-confirm]`); await h.wait(500); }, blur)),
      "tpg-10f": list(ITEM("data-tpg-delete", "SDC-0405"))
    };
  }

  function dshDemoStates() {
    /* AUTH = a user holding «Gestionarea tablourilor de bord» at authority level (ANSP), not the Administrator central */
    const ADMIN = "ansp-central-admin", AUTH = "ansp-local-admin", SPEC = "ansp-specialist-chisinau", SUP = "ansp-supervisor-chisinau";
    const view = (run, params, as = SPEC) => ({ flow: "back-office", as, hash: "#tablou-de-bord", ...(params ? { params } : {}), ready: "[data-reg-page]:not([hidden]) :is([data-dsh-view], .e-permits-empty:not(:has(.spinner)))", delay: 900, run });
    /* dsh-stack-list-v1: the list = the shared stacked list (li rows, as Rapoarte) */
    const LIST = "[data-registry-kind='tablouri-de-bord'] li[data-workplace-row], [data-registry-kind='tablouri-de-bord'] .e-permits-empty";
    const list = (run, params, as = ADMIN) => ({ flow: "back-office", as, hash: "#tablouri-de-bord", ...(params ? { params } : {}), ready: LIST, delay: 900, run });
    const prof = (id, tab = "widgeturi", run, params, as = ADMIN) => ({ flow: "back-office", as, hash: `#tablou/${id}/${tab}`, ...(params ? { params } : {}), ready: "#dsh-panel", delay: 900, run });
    const seq = (...steps) => async (h) => { for (const step of steps) await step(h); };
    const C = "[data-dsh-editor]";
    const M = "#case-action-modal.is-active";
    const OK = "#service-confirm-modal.is-active [data-service-confirm-ok]";
    const MENU = (id) => async (h) => { (await h.find(`li[data-workplace-row="${id}"]`)).scrollIntoView({ block: "center" }); await h.wait(250); await h.click(`li[data-workplace-row="${id}"] [data-stack-menu-trigger]`); await h.wait(200); };
    const HMENU = async (h) => { await h.click("[data-dosar-profil] .e-permits-page-header__actions [data-stack-menu-trigger]"); await h.wait(200); };
    const nou = async (h) => { await h.click('[data-workplace-add-product="dsh-new"]'); await h.find(`${C} #dsh-n-name-ro`); };
    const next = async (h) => { await h.click(`${C} [data-dsh-next]`); await h.wait(250); };
    const step1 = async (h) => { await h.fill("#dsh-n-name-ro", "Tabloul de bord al expertului", { leave: false }); };
    const langs = async (h) => { await h.fill("#dsh-n-name-ru", "Панель эксперта", { leave: false }); await h.fill("#dsh-n-name-en", "Expert dashboard", { leave: false }); };
    const role = (id, root = C) => async (h) => { await h.click(`${root} #dsh-${root === C ? "n" : "e"}-roles`); await h.wait(150); await h.click(`${root} [data-dsh-role-add="${id}"]`); await h.wait(150); };
    const principal = (id, root = C) => async (h) => { await h.click(`${root} [data-dsh-role-type="${id}|principal"]`); await h.wait(150); };
    const allAuth = async (h) => { await h.click(`${C} #fo-dsh-n-authorities`); await h.wait(250); const o = await h.find(`${C} [data-dsh-auth-ms] [data-fo-select-all]`); o.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true })); await h.wait(150); await h.click(`${C} [data-dsh-auth-ms] [data-fo-subgen-confirm]`); await h.wait(250); };
    const pick = async (h) => { await h.click("[data-dsh-add]"); await h.find(`${M} [data-dsh-pick-search]`); };
    /* one widget at a time (dash-v3): choose its card, „Adaugă” → it lands at the end and flashes */
    const choose = (id) => async (h) => { await h.click(`${M} .e-permits-dsh-pick-card:has([data-dsh-pick][value="${id}"])`); await h.wait(120); };
    /* dsh-pick-multi-v1: the n-th card that is still free (not on the board) */
    const chooseFree = (n) => async (h) => { const free = [...document.querySelectorAll(`${M} .e-permits-dsh-pick-card:not(.is-disabled):not(.is-selected)`)]; free[n]?.click(); await h.wait(150); };
    const addOne = (id) => seq(pick, choose(id), async (h) => { await h.click(`${M} [data-dsh-pick-confirm]`); await h.wait(450); });
    const addW = (...ids) => seq(...ids.map(addOne));
    const D = (fn) => async (h) => { fn(window.GEAPDashboards.demo); await h.wait(450); };
    const DAMS = (...ids) => async (h) => { await h.click(`${C} #fo-dsh-n-authorities`); await h.wait(250); for (const v of ids) { const o = await h.find(`${C} [data-dsh-auth-ms] .e-permits-fo-subgen-select__option[data-value^="${v} ·"]`); o.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true })); await h.wait(120); } if (ids.length) { await h.click(`${C} [data-dsh-auth-ms] [data-fo-subgen-confirm]`); await h.wait(250); } };
    const step2 = seq(role("expert"), principal("expert"), allAuth);
    const toStep3 = seq(nou, step1, next, step2, next);
    const built = seq(toStep3, addW("WGT-0011", "WGT-0001", "WGT-0002", "WGT-0007"));
    const layout = (root = "#dsh-panel") => async (h) => { await h.scroll(`${root} .e-permits-dsh-layout`); };
    const PUB = async (h) => { await h.click("[data-dosar-profil] [data-dsh-publish]"); await h.find(`${M} [data-dsh-publish-confirm]`); };
    const note = (text) => async (h) => { await h.fill("#dsh-publish-note", text, { leave: false }); };
    /* dsh-feature-v1 helpers: the facet popover (tick a value, Confirmă) · the drill from the donut legend · the
       „Personalizează” dialog (untick one widget) */
    const DIR = "ansp-director-chisinau";
    const FTICK = (value) => async (h) => { const o = [...document.querySelectorAll(".e-permits-workplace__filter-pop [data-filter-option]")].find((x) => x.value === value); (o?.closest("label") || o)?.click(); await h.wait(200); };
    const FCONFIRM = async (h) => { await h.click(".e-permits-workplace__filter-pop [data-filter-confirm]"); await h.wait(300); await h.click("[data-dsh-view] [data-filter-commit]"); await h.wait(600); };
    /* the draft before „Aplică filtrele” (Confirmă only) */
    const FDRAFT = async (h) => { await h.click(".e-permits-workplace__filter-pop [data-filter-confirm]"); await h.wait(400); };
    const DRILL_SLICE = async (h) => { const b = [...document.querySelectorAll('[data-dsh-tile="WGT-0006"] button[data-wid-drill]')].find((x) => x.dataset.widDrill === "În examinare"); b.scrollIntoView({ block: "center" }); b.click(); await h.find("[data-registry-kind='reg-dosare'] tr[data-workplace-row], [data-registry-kind='reg-dosare'] .e-permits-empty"); await h.wait(600); };
    const PERS = async (h) => { await h.click("[data-dsh-view] [data-dsh-personal]"); await h.find(`${M} [data-dsh-pers]`); await h.wait(300); };
    const PTICK = (id) => async (h) => { (await h.find(`${M} [data-dsh-pers][value="${id}"]`)).closest("label").click(); await h.wait(200); };
    const VER = (nr) => async (h) => { await h.click(`#dsh-panel [data-dsh-ver-view="${nr}"]`); await h.find(`${M} [data-case-modal-body]`); };
    return {
      /* US-411 — list */
      "dsh-01": list(),
      /* dsh-stack-list-v1: the level tabs became the Nivel facet (01a Global · 01d Autoritate) */
      "dsh-01a": list(async (h) => { await ekPick("nivel", ["Global"])(h); await ekCommit(h); await h.wait(400); }),
      "dsh-01b": list(async (h) => { await h.fill("[data-workplace-search]", "specialist"); await h.wait(300); }),
      "dsh-01c": list(async (h) => { await h.fill("[data-workplace-search]", "zzz"); await h.wait(300); }),
      "dsh-01d": list(async (h) => { await ekPick("nivel", ["Autoritate"])(h); await ekCommit(h); await h.wait(400); }),
      "dsh-01e": list(null, { tablou: "gol" }),
      "dsh-01f": list(MENU("TDB-0005")),
      "dsh-01g": list(null, null, AUTH),
      "dsh-01h": list(MENU("TDB-0001"), null, AUTH),
      /* dsh-stack-list-v1: Sortează open · the Autoritate facet with its search · description search · row click */
      "dsh-01i": list(async (h) => { await h.click("[data-workplace-sort-trigger]"); await h.wait(300); }),
      "dsh-01j": list(async (h) => { await ekFacet("autoritate")(h); await h.wait(300); }),
      "dsh-01k": list(async (h) => { await h.fill("[data-workplace-search]", "termenele"); await h.wait(300); }),
      "dsh-01l": list(async (h) => { await h.click('li[data-workplace-row="TDB-0002"] .e-permits-stack__title'); await h.find("#dsh-panel"); await h.wait(400); }),
      "dsh-01m": list(async (h) => { await h.click('[data-dsh-pending-row="TDB-0002"]'); await h.find("[data-pending-changes-subtitle]"); await h.wait(400); }),
      /* Feature AC — the menu only with „Gestionarea tablourilor de bord” */
      "dsh-02": { flow: "back-office", as: SPEC, hash: "#tablouri-de-bord", ready: "[data-reg-page]:not([hidden]) .e-permits-empty", delay: 900 },
      "dsh-02a": { flow: "back-office", as: ADMIN, hash: "#tablouri-de-bord", params: { tablou: "fara-permisiune" }, ready: "[data-reg-page]:not([hidden]) .e-permits-empty", delay: 900 },
      /* US-410 — create sheet: Date generale · Roluri și autorități · Widget-uri (layout editor) · Revizuire */
      "dsh-03": list(nou),
      "dsh-03a": list(seq(nou, async (h) => { await h.fill("#dsh-n-order", "", { leave: false }); }, next)),
      "dsh-03b": list(seq(nou, step1, next, step2)),
      "dsh-03c": list(seq(nou, step1, next, next)),
      "dsh-03d": list(toStep3),
      "dsh-03e": list(seq(toStep3, pick)),
      "dsh-03f": list(seq(toStep3, pick, async (h) => { await h.fill(`${M} [data-dsh-pick-search]`, "dosare", { leave: false }); await h.wait(300); }, choose("WGT-0001"))),
      "dsh-03g": list(built),
      /* keyboard: the focused widget — arrows move it, Shift + arrows resize it */
      "dsh-03h": list(seq(built, async (h) => { const t = await h.find(`${C} [data-dsh-tile="WGT-0002"]`); t.focus(); t.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true })); await h.wait(400); document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", shiftKey: true, bubbles: true })); await h.wait(450); })),
      "dsh-03i": list(seq(built, D((d) => d.flash("WGT-0007"))), { tablou: "hold" }),
      "dsh-03j": list(seq(built, next)),
      "dsh-03k": list(seq(built, langs, next), null),
      "dsh-03l": list(seq(nou, step1, next), null, AUTH),
      /* dsh-auth-ms-v2 (= rpt-auth-ms-v2): the CAEM multi-select, „Toate autoritățile” = its first item; open + searched „primăria” */
      "dsh-03n": list(seq(nou, step1, next, role("expert"), DAMS("ANSP", "PMC"))),
      "dsh-03p": list(seq(nou, step1, next, DAMS("ANSP", "ANTA", "ANSA", "AMDM", "INCE", "ASE", "IGSU", "ISC", "ANRE"))),
      "dsh-03q": list(seq(nou, step1, next, DAMS("ANSP", "ANTA", "ANSA", "AMDM", "INCE", "ASE", "IGSU", "ISC", "ANRE"), async (h) => { await h.click(`${C} [data-dsh-auth-ms] .e-permits-fo-subgen__more`); await h.wait(250); })),
      "dsh-04p": prof("TDB-0001", "configurare", ((S) => async (h) => { const b = await h.find(`${S} .e-permits-fo-subgen-select__button`); let sc = b.parentElement; while (sc && !(/(auto|scroll)/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight)) sc = sc.parentElement; sc = sc || document.scrollingElement; const lim = Math.min(window.innerHeight, sc === document.scrollingElement ? window.innerHeight : sc.getBoundingClientRect().bottom); sc.scrollTop += b.getBoundingClientRect().bottom - (lim - 24); await h.wait(250); b.click(); await h.wait(400); })("#dsh-panel [data-dsh-auth-ms]")),
      "dsh-03o": list(seq(nou, step1, next, DAMS(), async (h) => { await h.fill(`${C} [data-dsh-auth-ms] [data-fo-subgen-search]`, "primăria", { leave: false }); await h.wait(300); })),

      "dsh-03m": list(seq(built, next, async (h) => { await h.click(`${C} [data-dsh-save]`); await h.find("#dsh-panel"); await h.wait(300); })),
      /* US-544 — edit on the profile page (Configurare = settings + the layout editor) */
      "dsh-04": prof("TDB-0001"),
      "dsh-04a": prof("TDB-0001", "widgeturi", layout()),
      /* the canvas while arranging: hover / focus toolbar · drag in progress (iPhone reflow, grey slot) · resize in progress */
      "dsh-04b": prof("TDB-0001", "widgeturi", seq(layout(), D((d) => d.focus("WGT-0001")))),
      "dsh-04c": prof("TDB-0001", "widgeturi", seq(layout(), D((d) => d.drag("WGT-0006", 0, 0)))),
      "dsh-04l": prof("TDB-0001", "widgeturi", seq(layout(), D((d) => d.resize("WGT-0003", "twoThirds", "tall")))),
      /* wid-heights-v1: a mixed board — compact tile + compact bars + a tall donut beside two compact rows, equal bottoms */
      "dsh-04n": prof("TDB-0001", "widgeturi", layout(), { tablou: "mix" }),
      /* three compact KPI tiles in one row, each a third wide (cards size to their natural content) */
      "dsh-04q": prof("TDB-0001", "widgeturi", layout(), { tablou: "kpi3" }),
      /* dsh-half-row-v1: a number tile = half a Compactă row — two stacked beside a 2/3 chart end on its bottom edge;
         04t = the lower tile focused (toolbar + resize corner + „4/12” size tag) */
      "dsh-04s": prof("TDB-0001", "widgeturi", layout(), { tablou: "stiva" }),
      "dsh-04t": prof("TDB-0001", "widgeturi", seq(layout(), D((d) => d.focus("WGT-0015"))), { tablou: "stiva" }),
      /* dsh-row-unit-v1: the height grows one row unit at a time — „Dosare întârziate la examinare” one unit taller
         (Shift + ↓) = 9 rânduri, all five rows instead of „+1 altul”; 04v = the same while dragging the corner */
      "dsh-04u": prof("TDB-0001", "widgeturi", seq(layout(), D((d) => { d.focus("WGT-0003"); document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", shiftKey: true, bubbles: true })); }))),
      "dsh-04v": prof("TDB-0001", "widgeturi", seq(layout(), D((d) => d.resize("WGT-0003", "half", 9)))),
      /* dsh-stat-resize-v1: a number tile resized in height like a chart (corner drag in progress, „4/12 · 7 rânduri”) */
      "dsh-04x": prof("TDB-0001", "widgeturi", seq(layout(), D((d) => d.resize("WGT-0011", "third", 7)))),
      /* dsh-grid-2d-v1: a 2D layout (two number tiles stacked in the middle between two charts, a wide table under) ·
         04z = the left chart dragged onto the middle column (the tiles there pushed down, then compacted) */
      "dsh-04y": prof("TDB-0001", "widgeturi", layout(), { tablou: "grila" }),
      "dsh-04z": prof("TDB-0001", "widgeturi", seq(layout(), D((d) => d.drag("WGT-0001", 4, 0))), { tablou: "grila" }),
      /* dsh-min-3-v1: four number tiles at 3/12 in one row */
      "dsh-04ab": prof("TDB-0001", "widgeturi", layout(), { tablou: "kpi4" }),
      /* dsh-empty-v1: widgets without data — number tile „—”, a chart, a table and the heatmap = the boxed empty state */
      "dsh-04ac": prof("TDB-0001", "widgeturi", layout(), { tablou: "fara-date" }),
      "dsh-04o": prof("TDB-0001", "widgeturi", seq(layout(), D((d) => d.resize("WGT-0011", "third", "tall"))), { tablou: "mix" }),
      "dsh-04m": prof("TDB-0001", "widgeturi", seq(D((d) => { d.focus("WGT-0006"); document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true })); }), layout())),
      "dsh-04d": prof("TDB-0001", "widgeturi", seq(layout(), pick)),
      /* dsh-pick-preview-v1: „Adaugă widget” multiselect (dsh-pick-multi-v1): previews, grouped, three cards ticked */
      "dsh-04w": prof("TDB-0001", "widgeturi", seq(layout(), pick, chooseFree(1), chooseFree(0), chooseFree(2))),
      "dsh-04e": prof("TDB-0003", "widgeturi", layout()),
      "dsh-04f": prof("TDB-0001", "configurare", null, null, AUTH),
      "dsh-04g": prof("TDB-0001", "widgeturi", layout(), null, AUTH),
      "dsh-04h": prof("TDB-0002", "configurare", async (h) => { await h.click("[data-dsh-pending]"); await h.wait(400); }),
      "dsh-04i": prof("TDB-0001", "configurare", HMENU),
      "dsh-04j": prof("TDB-0004", "widgeturi", layout(), null, AUTH),
      "dsh-04k": prof("TDB-0001", "configurare", async (h) => { await h.fill("#dsh-e-name-ro", "", { leave: false }); await h.click("[data-dosar-profil] [data-dsh-save]"); await h.wait(300); }),
      /* US-546 — publish */
      "dsh-05": prof("TDB-0002", "configurare", PUB),
      "dsh-05a": prof("TDB-0002", "configurare", seq(PUB, note("Am adăugat tabelul dosarelor pe servicii."), async (h) => { await h.click(`${M} [data-dsh-publish-confirm]`); await h.wait(500); })),
      "dsh-05b": prof("TDB-0005", "configurare", PUB),
      "dsh-05c": prof("TDB-0002", "configurare", seq(PUB, async (h) => { await h.click(`${M} [data-dsh-publish-confirm]`); await h.wait(200); })),
      /* US-550 — the principal: a new principal demotes the previous one for that role only */
      "dsh-06": prof("TDB-0005", "configurare", seq(principal("specialist", "#dsh-panel"), async (h) => { await h.scroll("#dsh-panel [data-dsh-role-type='specialist|principal']"); })),
      "dsh-06a": prof("TDB-0005", "configurare", seq(principal("specialist", "#dsh-panel"), PUB)),
      "dsh-06b": prof("TDB-0005", "configurare", seq(principal("specialist", "#dsh-panel"), PUB, note("Specialiștii pornesc de aici."), async (h) => { await h.click(`${M} [data-dsh-publish-confirm]`); await h.wait(500); location.hash = "#tablou/TDB-0001/istoric"; await h.wait(600); })),
      /* US-547 — deactivate / activate, per authority */
      "dsh-07": prof("TDB-0001", "configurare", seq(HMENU, async (h) => { await h.click("[data-dosar-profil] [data-dsh-toggle]"); await h.find(OK); })),
      "dsh-07a": prof("TDB-0006"),
      "dsh-07b": prof("TDB-0001", "configurare", seq(HMENU, async (h) => { await h.click("[data-dosar-profil] [data-dsh-auth]"); await h.find(OK); }), null, AUTH),
      "dsh-07c": prof("TDB-0009", "configurare", null, null, AUTH),
      "dsh-07d": list(seq(MENU("TDB-0001"), async (h) => { await h.click('[data-dsh-row-toggle="TDB-0001"]'); await h.click(OK); await h.wait(400); })),
      /* US-548 — versions, compare, restore */
      "dsh-08": prof("TDB-0001", "versiuni"),
      "dsh-08a": prof("TDB-0001", "versiuni", VER(1)),
      "dsh-08b": prof("TDB-0001", "versiuni", seq(VER(1), async (h) => { await h.click(`${M} [data-dsh-ver-restore="1"]`); await h.find("#dsh-restore-note"); })),
      "dsh-08c": prof("TDB-0001", "versiuni", async (h) => { await h.click("#dsh-panel [data-dsh-compare-open]"); await h.scroll("#dsh-compare-title"); }),
      "dsh-08d": prof("TDB-0001", "versiuni", seq(VER(1), async (h) => { await h.click(`${M} [data-dsh-ver-restore="1"]`); await h.fill("#dsh-restore-note", "Revenim la prima versiune, fără hartă.", { leave: false }); await h.click(`${M} [data-dsh-restore-confirm]`); await h.wait(500); })),
      /* US-545 — clone (only a published dashboard; a new draft with a new ID) */
      "dsh-09": prof("TDB-0001", "configurare", seq(HMENU, async (h) => { await h.click("[data-dosar-profil] [data-dsh-clone]"); await h.find(`${C} #dsh-n-name-ro`); })),
      "dsh-09a": prof("TDB-0001", "configurare", seq(HMENU, async (h) => { await h.click("[data-dosar-profil] [data-dsh-clone]"); await h.find(`${C} #dsh-n-name-ro`); await h.click(`${C} [data-dsh-save]`); await h.find("#dsh-panel"); await h.wait(300); }), null, AUTH),
      /* US-549 — remove a draft */
      "dsh-10": prof("TDB-0005", "configurare", seq(HMENU, async (h) => { await h.click("[data-dosar-profil] [data-dsh-remove-draft]"); await h.find(OK); })),
      "dsh-10a": list(seq(MENU("TDB-0005"), async (h) => { await h.click('[data-dsh-row-remove="TDB-0005"]'); await h.click(OK); await h.wait(400); })),
      /* Istoric = the audit trail (every operation, also in the unique Jurnalul de audit) + save error */
      "dsh-11": prof("TDB-0001", "istoric"),
      "dsh-11a": prof("TDB-0001", "configurare", async (h) => { await h.fill("#dsh-e-name-ro", "Tabloul de bord al specialistului (nou)", { leave: false }); await h.click("[data-dosar-profil] [data-dsh-save]"); await h.wait(300); }, { tablou: "eroare" }),
      /* dsh-view-v1 — the BO page „Tablou de bord” (Locul de muncă, read-only): ANSP Specialist = the authority's principal
         TDB-0004 + the segmented switch above the title (TDB-0001, TDB-0002 secondary) · a secondary tab · no dashboard · one widget's data error ·
         loading · Supervizor (the global principal TDB-0002) · the error retried */
      "dsh-20": view(),
      "dsh-20a": view(async (h) => { await h.click('[data-view-switch="dsh-view"] [data-view-value="TDB-0001"]'); await h.wait(500); }),
      "dsh-20b": view(null, { tablou: "gol" }),
      "dsh-20c": view(null, { tablou: "widget-eroare" }),
      "dsh-20d": view(null, { tablou: "incarcare" }),
      "dsh-20e": view(null, null, SUP),
      "dsh-20g": view(null, { tablou: "stiva" }),
      "dsh-20h": view(null, { tablou: "grila" }),
      "dsh-20i": view(null, { tablou: "kpi4" }),
      "dsh-20j": view(null, { tablou: "fara-date" }),
      /* donut-hover-v1 — a pie slice hovered: grey halo, the others dimmed, legend line active, the Small tooltip */
      "dsh-20k": view(async (h) => { const donut = await h.find("[data-dsh-view] .e-permits-wid-donut:not(.e-permits-wid-donut--empty)"); donut.scrollIntoView({ block: "center" }); await h.wait(400); window.GEAPWidgetCharts.donutActivate(donut, 1); await h.wait(400); }),
      /* dsh-detail-dialog-v1: „Detalii” = the wide dialog (table widget WGT-0012 · the donut WGT-0006) */
      "dsh-20l": view(async (h) => { await h.click('[data-dsh-tile="WGT-0012"] [data-wid-all]'); await h.find("#case-action-modal.is-active .e-permits-wid-card"); await h.wait(500); }),
      "dsh-20m": view(async (h) => { await h.click('[data-dsh-tile="WGT-0006"] [data-wid-all]'); await h.find("#case-action-modal.is-active .e-permits-wid-card"); await h.wait(500); }),
      "dsh-20n": view(null, { tablou: "actualizare" }),
      "dsh-20o": view(async (h) => { await h.click("[data-dsh-view] [data-dsh-refresh]"); await h.wait(1400); }),
      "dsh-20f": view(async (h) => { await h.click("[data-dsh-view-retry]"); await h.wait(1100); }, { tablou: "widget-eroare" }),
      /* dsh-feature-v1 (2026-11-12, Feature 96498 — no child stories in Azure; numbers as the brief):
         21 filtre comune (US-427): 21 Perioada popover · 21a Luna precedentă applied (meta) · 21b Serviciu applied ·
         21c Director: + Subdiviziune, applied · 21d a draft before „Aplică filtre” · 22 KPI tiles with zones (US-428, ?tablou=praguri) · 23 donut slice →
         Registru Dosare filtered, „← Dashboard” in the top bar (US-430) · 23a back on the dashboard · 23b a KPI tile →
         register · 24 Supervizor: „Alerte active” (US-431 + US-536) · 24a one alert hidden · 24b an alert row → register ·
         25 „Personalizează” (US-433) · 25a two widgets unticked · 25b saved: the board compacted · 25c reopened: Resetează
         enabled · 26 BO login → the Dashboard (US-435) */
      "dsh-21": view(async (h) => { await h.click('[data-dsh-view] [data-filter-facet="perioada"]'); await h.wait(400); }),
      "dsh-21a": view(seq(async (h) => { await h.click('[data-dsh-view] [data-filter-facet="perioada"]'); await h.wait(300); }, async (h) => { (await h.find(".e-permits-workplace__filter-pop")).querySelector('[data-filter-date-preset][value="lunaP"]')?.closest("label")?.click(); await h.wait(200); }, FCONFIRM)),
      "dsh-21b": view(seq(async (h) => { await h.click('[data-dsh-view] [data-filter-facet="serviciu"]'); await h.wait(300); }, FTICK("Autorizație sanitară de funcționare"), FCONFIRM)),
      "dsh-21d": view(seq(async (h) => { await h.click('[data-dsh-view] [data-filter-facet="serviciu"]'); await h.wait(300); }, FTICK("Autorizație sanitară de funcționare"), FDRAFT)),
      "dsh-21c": view(seq(async (h) => { await h.click('[data-dsh-view] [data-filter-facet="subdiviziune"]'); await h.wait(300); }, FTICK("CSP Bălți"), FCONFIRM), null, DIR),
      "dsh-22": view(null, { tablou: "praguri" }),
      "dsh-23": view(DRILL_SLICE),
      "dsh-23a": view(seq(DRILL_SLICE, async (h) => { await h.click("[data-topbar-back]"); await h.find("[data-dsh-view]"); await h.wait(500); })),
      "dsh-23b": view(async (h) => { await h.click('[data-dsh-tile="WGT-0019"] .e-permits-wid-stat__btn'); await h.find("[data-registry-kind='reg-dosare'] tr[data-workplace-row], [data-registry-kind='reg-dosare'] .e-permits-empty"); await h.wait(600); }, { tablou: "praguri" }),
      "dsh-24": view(null, null, SUP),
      "dsh-24a": view(async (h) => { await h.click('[data-dsh-alert-hide^="kpi:kpi-c02"]'); await h.wait(400); }, null, SUP),
      "dsh-24b": view(async (h) => { await h.click('[data-dsh-alert-open="termen-depasit"]'); await h.find("[data-registry-kind='reg-dosare'] tr[data-workplace-row], [data-registry-kind='reg-dosare'] .e-permits-empty"); await h.wait(600); }, null, SUP),
      "dsh-25": view(PERS),
      "dsh-25a": view(seq(PERS, PTICK("WGT-0008"), PTICK("WGT-0011"))),
      "dsh-25b": view(seq(PERS, PTICK("WGT-0008"), PTICK("WGT-0011"), async (h) => { await h.click(`${M} [data-dsh-pers-save]`); await h.wait(600); })),
      "dsh-25c": view(seq(PERS, PTICK("WGT-0008"), PTICK("WGT-0011"), async (h) => { await h.click(`${M} [data-dsh-pers-save]`); await h.wait(600); }, PERS)),
      "dsh-26": { page: "bo-login.html", params: { mpass: "ok", as: "unic" }, ready: "[data-bo-login] h1" },
      /* dsh-role-scope-v1 (Galina, 2026-11-12): the data scope follows the role — dsh-20 Specialist „Datele tale” (own
         dossiers) · dsh-20e Supervizor „Subdiviziunea ta” · 27 Director „Autoritatea ANSP · toate subdiviziunile” · 27a the
         Director narrowed to one subdivision (the summary row follows the filter) */
      "dsh-27": view(null, null, DIR),
      "dsh-27a": view(seq(async (h) => { await h.click('[data-dsh-view] [data-filter-facet="subdiviziune"]'); await h.wait(300); }, FTICK("CSP Bălți"), FCONFIRM), null, DIR)
    };
  }

  function logDemoStates() {
    const ADMIN = "ansp-central-admin", LOCAL = "ansp-local-admin";
    const LIST = "[data-registry-kind='jurnalizare'] tr[data-workplace-row], [data-registry-kind='jurnalizare'] .e-permits-empty";
    const list = (run, params, as = ADMIN) => ({ flow: "back-office", as, hash: "#sabloane-jurnalizare", ...(params ? { params } : {}), ready: LIST, delay: 900, run });
    const ed = (id, tab = "mesaj", run, params) => ({ flow: "back-office", as: ADMIN, hash: `#sablon-jurnalizare/${id}/${tab}`, ...(params ? { params } : {}), ready: "#lgt-panel", delay: 900, run });
    const seq = (...steps) => async (h) => { for (const step of steps) await step(h); };
    const D = "[data-lgt-drawer]";
    /* the row is scrolled into view first: a menu of a row under the fold opens off screen */
    const MENU = (id) => async (h) => { (await h.find(`tr[data-workplace-row="${id}"]`)).scrollIntoView({ block: "center" }); await h.wait(250); await h.click(`tr[data-workplace-row="${id}"] [data-stack-menu-trigger]`); await h.wait(200); };
    const nou = async (h) => { await h.click('[data-workplace-add-product="lgt-new"]'); await h.find(`${D} #lgt-c-name`); };
    const next = async (h) => { await h.click(`${D} [data-lgt-next]`); };
    const step1 = async (h) => {
      await h.fill("#lgt-c-name", "Dosar transmis spre avizare", { leave: false });
      await h.choose(`${D} select[data-lgt-field="action"]`, "Notificare");
    };
    const step2 = (text) => async (h) => { await h.fill("#lgt-c-message", text, { leave: false }); };
    const GOOD = "Dosarul {{CaseNumber}} pentru serviciul {{ServiceCode}} a fost transmis spre avizare.";
    const filter = (applied) => async (h) => {
      window.GEAPShellApi.setRegistryFilters("jurnalizare", applied);
      document.querySelector('[data-nav-item][data-nav-id="sabloane-jurnalizare"]').click(); await h.wait(700);
      const bar = document.querySelector("[data-workplace-filters]");
      const toggle = document.querySelector("[data-workplace-filter-toggle]");
      if (bar?.hidden && toggle && toggle.getClientRects().length && !toggle.classList.contains("e-permits-filter-trigger--icon")) { toggle.click(); await h.wait(400); }
    };
    const typeMsg = (text) => async (h) => { await h.fill("#lgt-message", text, { leave: false }); };
    return {
      /* US-258 — list */
      "log-01": list(),
      "log-01a": list(async (h) => { await h.click('[data-workplace-tab="active"]'); await h.wait(300); }),
      "log-01b": list(async (h) => { await h.fill("[data-workplace-search]", "SUSPENDAT"); await h.wait(300); }),
      "log-01c": list(async (h) => { await h.fill("[data-workplace-search]", "zzz"); await h.wait(300); }),
      "log-01d": list(filter({ nivel: ["Critic", "Eroare"] })),
      "log-01e": list(MENU("lgt-case-suspended")),
      "log-01f": list(null, { jurnalizare: "gol" }),
      "log-01g": { flow: "back-office", as: LOCAL, hash: "#sabloane-jurnalizare", ready: "[data-reg-page]:not([hidden]) .e-permits-empty", delay: 900 },
      "log-01h": list(MENU("lgt-case-suspended"), { jurnalizare: "vizualizare" }),
      /* stack-menu-flip-v1: the LAST row's ⋮ menu has no room below → opens upward */
      "log-01j": list(async (h) => { const rows = [...document.querySelectorAll("[data-registry-kind='jurnalizare'] tr[data-workplace-row]")]; const last = rows[rows.length - 1]; last.scrollIntoView({ block: "end" }); await h.wait(250); await h.click(`tr[data-workplace-row="${last.dataset.workplaceRow}"] [data-stack-menu-trigger]`); await h.wait(200); }),
      "log-01i": list(async (h) => { await h.click('[data-workplace-sort="nivel"]'); await h.wait(300); }),
      /* US-257 — create (drawer: Setări · Mesaj · Revizuire) */
      "log-02": list(nou),
      "log-02a": list(seq(nou, next)),
      "log-02b": list(seq(nou, async (h) => { await h.fill("#lgt-c-name", "Dosar transmis spre avizare", { leave: false }); }, async (h) => { await h.choose(`${D} select[data-lgt-field="destination"]`, "Jurnal + MLog"); })),
      "log-02c": list(seq(nou, step1, async (h) => { await h.fill("#lgt-c-code", "geap.dosar-avizare", { leave: false }); }, next)),
      "log-02d": list(seq(nou, step1, async (h) => { await h.fill("#lgt-c-code", "GEAP.CASE.SUSPENDED", { leave: false }); }, next)),
      "log-02e": list(seq(nou, async (h) => { await h.choose(`${D} select[data-lgt-field="copyFrom"]`, "lgt-case-suspended"); })),
      "log-02f": list(seq(nou, step1, next, async (h) => { await h.click(`${D} [aria-controls="lgt-c-picker"]`); })),
      "log-02g": list(seq(nou, step1, next, step2("Cererea lui {{ApplicantName}} ({{ApplicantIdnp}}) a fost transmisă."), next)),
      "log-02h": list(seq(nou, step1, next, step2("Plata {{PaymentId}} pentru dosarul {{CaseNumber}} a fost primită."), next)),
      "log-02i": list(seq(nou, step1, next, next)),
      "log-02j": list(seq(nou, step1, next, step2(`${"Dosarul {{CaseNumber}} a fost transmis spre avizare. ".repeat(19)}`))),
      "log-02k": list(seq(nou, step1, next, step2(GOOD), next)),
      "log-02l": list(seq(nou, step1, next, step2(GOOD), next, async (h) => { await h.click(`${D} [data-lgt-create]`); await h.find("#lgt-panel"); })),
      "log-02m": list(seq(nou, step1, next, step2(GOOD), next, async (h) => { await h.click(`${D} [data-lgt-create]`); }), { jurnalizare: "eroare" }),
      /* US-259 — editor (Mesaj · Setări · Istoric) */
      "log-03": ed("lgt-case-suspended"),
      "log-03a": ed("lgt-access-denied"),
      "log-03b": ed("lgt-case-suspended", "setari"),
      "log-03c": ed("lgt-access-denied", "setari"),
      "log-03d": ed("lgt-access-denied", "setari", async () => { window.GEAPJurnalizare.tryLockedChange(); }),
      "log-03e": ed("lgt-supplement"),
      "log-03f": ed("lgt-case-suspended", "mesaj", typeMsg("Dosarul {{CaseNumber}} a fost suspendat până la {{SuspendedUntil}}. Temei: {{LegalBasis}}.")),
      "log-03g": ed("lgt-case-suspended", "mesaj", seq(typeMsg("Dosarul {{CaseNumber}} a fost suspendat."), async (h) => { document.querySelector('[data-nav-item][data-nav-id="classifiers"]').click(); await h.wait(450); })),
      "log-03h": ed("lgt-case-suspended", "mesaj", seq(typeMsg("Dosarul {{CaseNumber}} a fost suspendat."), async (h) => { await h.click("[data-lgt-save]"); }), { jurnalizare: "eroare" }),
      "log-03i": ed("lgt-case-suspended", "mesaj", null, { jurnalizare: "vizualizare" }),
      "log-03j": ed("lgt-case-suspended", "mesaj", async (h) => { await h.click('[aria-controls="lgt-picker"]'); }),
      "log-03k": ed("lgt-case-suspended", "setari", seq(async (h) => { await h.choose('#lgt-panel select[data-lgt-field="level"]', "Critic"); })),
      "log-03l": ed("lgt-case-suspended", "setari", seq(async (h) => { await h.choose('#lgt-panel select[data-lgt-field="level"]', "Critic"); }, async (h) => { await h.click("[data-lgt-save]"); }, async (h) => { await h.click('[data-lgt-tab="istoric"]'); })),
      "log-03m": ed("lgt-case-suspended", "setari", seq(async (h) => { await h.choose('#lgt-panel select[data-lgt-field="level"]', "Critic"); }, async (h) => { await h.fill("#lgt-name", "Dosar suspendat temporar", { leave: false }); }, async (h) => { await h.click("[data-profile-changes]"); })),
      "log-03n": ed("lgt-case-suspended", "mesaj", seq(typeMsg(""), async (h) => { await h.click("[data-lgt-save]"); })),
      /* US-260 — activate / deactivate */
      "log-04": list(MENU("lgt-supplement")),
      "log-04a": list(seq(MENU("lgt-supplement"), async (h) => { await h.click('[data-lgt-row-toggle="lgt-supplement"]'); })),
      "log-04b": list(seq(MENU("lgt-case-suspended"), async (h) => { await h.click('[data-lgt-row-toggle="lgt-case-suspended"]'); })),
      "log-04c": list(seq(MENU("lgt-case-suspended"), async (h) => { await h.click('[data-lgt-row-toggle="lgt-case-suspended"]'); }, async (h) => { await h.click("[data-service-confirm-ok]"); })),
      "log-04d": ed("lgt-case-suspended", "setari", async (h) => { await h.click("#lgt-panel .switch-wrapper"); }),
      "log-04e": list(MENU("lgt-case-suspended"), { jurnalizare: "fara-activare" }),
      "log-04f": list(seq(MENU("lgt-auth-failed"), async (h) => { await h.click('[data-lgt-row-toggle="lgt-auth-failed"]'); })),
      "log-04g": ed("lgt-supplement", "setari", async (h) => { await h.click("#lgt-panel .switch-wrapper"); }),
      /* US-261 — history */
      "log-05": ed("lgt-case-suspended", "istoric"),
      "log-05a": ed("lgt-auth-login", "istoric")
    };
  }

  function calDemoStates() {
    const ADMIN = "ansp-central-admin", LOCAL = "ansp-local-admin", SPEC = "ansp-specialist-chisinau";
    const LIST = "[data-registry-kind='calendar'] tr[data-workplace-row], [data-registry-kind='calendar'] .e-permits-empty";
    const cal = (as = ADMIN, run, params) => ({ flow: "back-office", as, hash: "#calendar", params: { today: "2026-10-26", ...(params || {}) }, ready: LIST, delay: 900, run });
    const MODAL = "#case-action-modal.is-active";
    const seq = (...steps) => async (h) => { for (const step of steps) await step(h); };
    const tab = (year) => async (h) => { await h.click(`[data-workplace-tab="y${year}"]`); await h.wait(300); };
    const facet = (applied) => async (h) => {
      window.GEAPShellApi.setRegistryFilters("calendar", applied);
      document.querySelector('[data-nav-item][data-nav-id="calendar"]').click(); await h.wait(700);
      /* the applied chips show in the open filter bar (desktop; phones show the count on „Filtre”) */
      const bar = document.querySelector("[data-workplace-filters]");
      const toggle = document.querySelector("[data-workplace-filter-toggle]");
      if (bar?.hidden && toggle && toggle.getClientRects().length && !toggle.classList.contains("e-permits-filter-trigger--icon")) { toggle.click(); await h.wait(400); }
    };
    const rowMenu = (id) => async (h) => {
      await h.click(`tr[data-workplace-row="${id}"] [data-stack-menu-trigger]`); await h.wait(200);
    };
    const rowAct = (id, action) => async (h) => { await rowMenu(id)(h); await h.click(`[data-cal-action="${action}"][data-cal-id="${id}"]`); await h.find(MODAL); };
    const add = async (h) => { await h.click('[data-workplace-add-product="cal-add"]'); await h.find(`${MODAL} [data-cal-form]`); };
    /* the form: date (typed DD/MM/YYYY), type, domain, reason */
    const fill = ({ date = "", type = "", authority = "", reason = "" }) => async (h) => {
      if (date) await h.fill("#cal-date", date);
      if (type) await h.choose(`${MODAL} [data-cal-select='type']`, type);
      if (authority) await h.choose(`${MODAL} [data-cal-select='authority']`, authority);
      if (reason) await h.fill("#cal-reason", reason);
    };
    const save = async (h) => { await h.click(`${MODAL} [data-cal-save]`); await h.wait(300); };
    const confirm = (sel) => async (h) => { await h.click(`${MODAL} ${sel}`); await h.wait(500); };
    /* a national transfer that moves deadlines (Friday 31 July 2026, worked on Saturday 8 August) */
    const TRANSFER = { date: "31/07/2026", type: "nelucratoare", reason: "Transfer: zi de odihnă, lucrată sâmbătă, 8 august" };
    const generate = async (h) => { await h.click("[data-cal-generate].e-permits-cal-tool"); await h.find(MODAL); };
    /* calendar-views-v1: the „Calendar” view (year → month → day), layers „Sărbători…” / „Absențe” */
    const view = async (h) => { await h.click('[data-view-switch="calendar"] [data-view-value="calendar"]'); await h.find("[data-cal-board] .e-permits-cal-year, [data-cal-board] .e-permits-empty"); };
    const month = (m) => async (h) => { await h.click(`[data-cal-board] [data-cal-month="${m}"]`); await h.find("[data-cal-board] .e-permits-cal-month"); };
    const absLayer = async (h) => { await h.click('[data-cal-board] [data-cal-layer="absences"]'); await h.wait(600); await h.find("[data-cal-board] .e-permits-cal-legend .has-absences"); };
    const phone = () => window.innerWidth <= 760;
    const dayClick = (iso) => async (h) => { await h.click(`[data-cal-board] [data-cal-focus="day-${iso}"]`); await h.wait(300); };
    return {
      /* calendar-views-v1 — proposal beyond US-283 (the list stays the default view) */
      "cal-08": cal(ADMIN, view),
      "cal-08a": cal(ADMIN, seq(view, month(0))),
      "cal-08b": cal(ADMIN, seq(view, month(9), absLayer, async (h) => { await h.click(`[data-cal-board] [data-cal-focus="abs-2026-10-23${phone() ? "-agenda" : ""}"]`); await h.find(".e-permits-cal-people:not([hidden])"); })),
      "cal-08c": cal(LOCAL, seq(view, month(0), dayClick("2026-01-07"), async (h) => { await h.find(".e-permits-cal-pop:not([hidden])"); })),
      "cal-08d": cal(ADMIN, seq(view, month(9), absLayer)),
      "cal-08e": cal(ADMIN, seq(view, month(9), dayClick("2026-10-15"), async (h) => { await h.find(`${MODAL} [data-cal-form]`); })),
      "cal-08f": cal(ADMIN, seq(view, month(5), dayClick("2026-06-01"), async (h) => { await h.find(`${MODAL} [data-cal-form]`); })),
      "cal-08g": cal(ADMIN, seq(tab(2028), view)),
      "cal-08h": cal(ADMIN, seq(view, month(6), dayClick("2026-07-31"), fill({ reason: TRANSFER.reason }), save, confirm("[data-cal-confirm-save]")), { calendar: "eroare" }),
      "cal-08i": cal(ADMIN, seq(view, absLayer)),
      "cal-08j": cal(LOCAL, view),
      /* US-283 — the list: 2026 (year tabs = current −1 … +2), description, Generează anul · Adaugă zi, ⋮ per row */
      "cal-01": cal(),
      "cal-01a": cal(ADMIN, facet({ domeniu: ["Agenția Națională pentru Sănătate Publică"] })),
      "cal-01b": cal(ADMIN, async (h) => { await h.fill("[data-workplace-search]", "transfer"); await h.wait(300); }),
      "cal-01c": cal(ADMIN, async (h) => { await h.fill("[data-workplace-search]", "zzz"); await h.wait(300); }),
      "cal-01d": cal(ADMIN, tab(2028)),
      "cal-01e": cal(LOCAL),
      "cal-01f": { flow: "back-office", as: SPEC, hash: "#calendar", ready: "[data-reg-page]:not([hidden]) .e-permits-empty", delay: 900 },
      "cal-01g": cal(ADMIN, async (h) => { await h.click("[data-workplace-export]"); await h.find(MODAL); }),
      "cal-01h": cal(ADMIN, async (h) => { await h.click('[data-workplace-sort="data"]'); await h.wait(300); }),
      "cal-01i": cal(ADMIN, facet({ tip: ["Zi lucrătoare"] })),
      "cal-01j": cal(ADMIN, rowMenu("cal-2026-01-02")),
      "cal-01k": cal(ADMIN, tab(2027)),
      /* US-284 — Adaugă zi */
      "cal-02": cal(ADMIN, add),
      "cal-02a": cal(ADMIN, seq(add, save)),
      "cal-02b": cal(ADMIN, seq(add, fill({ date: "31/07/2026", type: "nelucratoare", reason: "Transfer: zi de odihnă, lucrată sâmbătă, 8 august, conform Hotărârii Guvernului privind transferul zilelor de odihnă în anul 2026, publicată în Monitorul Oficial; se aplică tuturor autorităților și instituțiilor publice." }), save)),
      "cal-02c": cal(ADMIN, seq(add, fill({ date: "15/03/2101", type: "nelucratoare", reason: "Test" }), save)),
      "cal-02d": cal(ADMIN, seq(add, fill({ date: "25/10/2026", type: "nelucratoare", reason: "Sărbătoare" }), save)),
      "cal-02e": cal(ADMIN, seq(add, fill({ date: "27/08/2026", type: "nelucratoare", reason: "Ziua Independenței" }), save)),
      "cal-02f": cal(ADMIN, seq(add, fill({ date: "16/11/2026", type: "nelucratoare", authority: "AM", reason: "Zi de odihnă pentru personalul Agenției de Mediu" }), save), { calendar: "autoritate" }),
      /* US-288 — the preview: how many active dossiers get another deadline, before saving */
      "cal-02g": cal(ADMIN, seq(add, fill(TRANSFER), save)),
      "cal-02h": cal(ADMIN, seq(add, fill(TRANSFER), save, confirm("[data-cal-confirm-save]"))),
      "cal-02i": cal(ADMIN, seq(add, fill(TRANSFER), save, confirm("[data-cal-confirm-save]")), { calendar: "eroare" }),
      /* a day that moves no deadline (an authority's day in 2027): saved at once */
      "cal-02j": cal(ADMIN, seq(add, fill({ date: "15/11/2027", type: "nelucratoare", authority: "ANSP", reason: "Zi de odihnă pentru personalul ANSP" }), save)),
      /* US-285 — Editare zi (a generated holiday: the note that the source becomes „Manual”) */
      "cal-03": cal(ADMIN, rowAct("cal-2026-06-01", "edit")),
      "cal-03a": cal(ADMIN, seq(rowAct("cal-2026-12-25", "edit"), fill({ reason: "Crăciunul (stil nou)" }), save)),
      "cal-03b": cal(ADMIN, seq(rowAct("cal-2026-12-25", "edit"), fill({ date: "01/01/2026" }), save)),
      "cal-03c": cal(ADMIN, seq(rowAct("cal-2026-04-07-ansp", "edit"))),
      /* US-286 — Ștergerea zilei din calendar (1 June moves deadlines → the preview inside the confirm) */
      "cal-04": cal(ADMIN, rowAct("cal-2026-06-01", "delete")),
      "cal-04a": cal(ADMIN, seq(rowAct("cal-2026-06-01", "delete"), confirm("[data-cal-confirm-delete]"))),
      "cal-04b": cal(ADMIN, seq(rowAct("cal-2026-06-01", "delete"), confirm("[data-cal-confirm-delete]")), { calendar: "eroare" }),
      /* AC-05: a deleted generated day does not come back — generating 2026 afterwards adds 0 */
      "cal-04c": cal(ADMIN, seq(rowAct("cal-2026-06-01", "delete"), confirm("[data-cal-confirm-delete]"), generate)),
      "cal-04d": cal(ADMIN, seq(rowAct("cal-2026-06-01", "delete"), confirm("[data-cal-confirm-delete]"), generate, confirm("[data-cal-confirm-generate]"))),
      /* US-287 — Generează anul: 2028 (empty) → 9 holidays; 2027 (already there) → 0 */
      "cal-05": cal(ADMIN, seq(tab(2028), generate)),
      "cal-05a": cal(ADMIN, seq(tab(2028), generate, confirm("[data-cal-confirm-generate]"))),
      "cal-05b": cal(ADMIN, seq(tab(2027), generate)),
      "cal-05c": cal(ADMIN, seq(tab(2027), generate, confirm("[data-cal-confirm-generate]"))),
      "cal-05d": cal(ADMIN, seq(tab(2028), generate, confirm("[data-cal-confirm-generate]")), { calendar: "eroare" }),
      "cal-05e": cal(ADMIN, seq(tab(2028), async (h) => { await h.click(".e-permits-empty [data-cal-generate]"); await h.find(MODAL); })),
      /* US-288 — the calendar journal; the manual recalculation (AC-06); after a change: the result note + journal */
      "cal-06": cal(ADMIN, async (h) => { await h.click("[data-cal-journal].e-permits-cal-tool"); await h.find(MODAL); }),
      "cal-06a": cal(ADMIN, async (h) => { await h.click("[data-cal-journal].e-permits-cal-tool"); await h.find(MODAL); await h.click(`${MODAL} [data-cal-recalc]`); await h.wait(400); }),
      "cal-06b": cal(LOCAL, async (h) => { await h.click("[data-cal-journal].e-permits-cal-tool"); await h.find(MODAL); }),
      "cal-06c": cal(ADMIN, seq(add, fill(TRANSFER), save, confirm("[data-cal-confirm-save]"), async (h) => { await h.click(".e-permits-cal-intro [data-cal-journal]"); await h.find(MODAL); })),
      /* the dossier deadlines in working days („N zile lucrătoare rămase”): the list and the dossier header */
      "cal-07": { flow: "back-office", as: SPEC, ready: "tr[data-workplace-row], .e-permits-workplace", delay: 900 },
      "cal-07a": { flow: "back-office", as: SPEC, hash: "#dosar/D-2026-004575/general", ready: ".e-permits-trajectory, .e-permits-dosar-profil__section", delay: 900 }
    };
  }

  function regAdminDemoStates() {
    const ADMIN = "ansp-central-admin", LOCAL = "ansp-local-admin", SUP = "ansp-supervisor-chisinau", ANTA = "anta-specialist-chisinau";
    const LIST = "[data-registry-kind='registre-admin'] tr[data-workplace-row], [data-registry-kind='registre-admin'] .e-permits-empty";
    const PROFILE = "#rga-panel .e-permits-dosar-profil__section, #rga-panel .e-permits-empty";
    const PAGE = "[data-reg-page]:not([hidden]) .e-permits-empty";
    const list = (as = ADMIN, run, params) => ({ flow: "back-office", as, hash: "#registre-config", params, ready: LIST, run });
    const prof = (id, tab = "informatii", as = ADMIN, run, params) => ({ flow: "back-office", as, hash: `#registru-config/${id}/${tab}`, params, ready: PROFILE, run });
    const listTab = (id) => async (h) => { await h.click(`[data-workplace-tab="${id}"]`); await h.wait(300); };
    const add = async (h) => { await h.click('[data-workplace-add-product="rga-new"]'); await h.wait(300); };
    const fillCreate = (object, scope, name, extra) => async (h) => {
      await add(h);
      await h.choose('[data-rga-field="object"]', object);
      if (scope) await h.click(`[data-rga-scope="${scope}"]`);
      if (extra) await extra(h);
      await h.fill("#rga-ro", name, { leave: false });
    };
    const editor = (tab) => async (h) => {
      await h.click("[data-rga-configure]"); await h.wait(400);
      if (tab) { await h.click(`[data-rga-editor-tab="${tab}"]`); await h.wait(250); }
    };
    const menu = async (h) => { await h.click(".e-permits-page-header [data-stack-menu-trigger]"); await h.wait(200); };
    const menuItem = (attr) => async (h) => { await menu(h); await h.click(`[${attr}]`); await h.wait(400); };
    const publish = async (h) => { await h.click("[data-rga-publish]"); await h.wait(400); };
    const publishWith = (note) => async (h) => { await publish(h); await h.fill("#rgp-publish-note", note, { leave: false }); await h.click("[data-rgp-confirm]"); await h.wait(500); };
    const history = async (h) => { await h.click("[data-rga-history]"); await h.wait(400); };
    const versionMenu = (nr) => async (h) => { await history(h); await h.click(`[data-rga-drawer] tr:has([data-rgv-view="${nr}"]) [data-stack-menu-trigger]`); await h.wait(250); };
    const save = async (h) => { await h.click("[data-rga-editor-save]"); await h.wait(500); };
    return {
      /* US-147 — the list: perimeter tabs with counts, code under the name, ordered by „Poziție” */
      "reg-a01": list(),
      "reg-a01a": list(ADMIN, listTab("authority")),
      "reg-a01b": list(ADMIN, listTab("service")),
      "reg-a01c": list(ADMIN, async (h) => { await h.fill("[data-workplace-search]", "zzz"); await h.wait(400); }),
      "reg-a01d": list(ADMIN, async (h) => { window.GEAPShellApi.setRegistryFilters("registre-admin", { statut: ["Schiță"] }); document.querySelector('[data-nav-item][data-nav-id="registre-config"]').click(); await h.wait(600); await listTab("authority")(h); }),
      "reg-a01e": list(ADMIN, async (h) => { await h.click("[data-workplace-export]"); }),
      /* US-146 — „Registru nou”: empty, errors, filled (Autoritate + registru-părinte), duplicate code, created */
      "reg-a02": list(ADMIN, add),
      "reg-a02a": list(ADMIN, async (h) => { await add(h); await h.click('[data-rga-scope="Authority"]'); await h.click("[data-rga-create-save]"); }),
      "reg-a02b": list(ADMIN, fillCreate("Case", "Authority", "Dosare ANSP Bălți", async (h) => { await h.choose('[data-rga-field="authority"]', "ANSP"); await h.choose('[data-rga-field="parent"]', "reg-dosare"); await h.fill("#rga-ru", "Дела ANSP Бэлць", { leave: false }); })),
      "reg-a02c": list(ADMIN, async (h) => { await fillCreate("Case", "Global", "Registru Dosare")(h); await h.click("[data-rga-create-save]"); }),
      "reg-a02d": list(ADMIN, async (h) => { await fillCreate("Case", "Authority", "Dosare ANSP Bălți", async (x) => { await x.choose('[data-rga-field="authority"]', "ANSP"); await x.choose('[data-rga-field="parent"]', "reg-dosare"); })(h); await h.click("[data-rga-create-save]"); await h.wait(500); }),
      /* US-147 profile + tabs (AC-16…19), the header ⋮, a draft with unpublished changes, a deprecated register */
      "reg-a03": prof("reg-dosare"),
      "reg-a03a": prof("reg-dosare", "coloane"),
      "reg-a03b": prof("reg-dosare", "acces"),
      "reg-a03c": prof("reg-dosare", "informatii", ADMIN, menu),
      "reg-a03d": prof("reg-avizeigsu"),
      "reg-a03e": prof("reg-acteanta"),
      "reg-a03f": prof("reg-noterestante", "coloane"),
      /* US-148 — „Editează registrul”, + errors */
      "reg-a04": prof("reg-dosare", "informatii", ADMIN, menuItem("data-rga-edit")),
      "reg-a04a": prof("reg-dosare", "informatii", ADMIN, async (h) => { await menuItem("data-rga-edit")(h); await h.fill("#rga-ro", "", { leave: false }); await h.fill("#rga-position", "1200", { leave: false }); await h.click("[data-rga-edit-save]"); }),
      /* US-149 — „Configurează registrul” › Coloane: three panes, search, a service field, a change → review */
      "reg-a05": prof("reg-dosare", "informatii", ADMIN, editor()),
      "reg-a05a": prof("reg-dosare", "informatii", ADMIN, async (h) => { await editor()(h); await h.fill("[data-rga-col-search]", "comp", { leave: false }); await h.click('[data-rga-col="statut"]'); }),
      "reg-a05b": prof("reg-dosaresanitar", "informatii", ADMIN, async (h) => { await editor()(h); await h.click('[data-rga-col="svc:activitate"]'); }),
      "reg-a05c": prof("reg-dosare", "informatii", ADMIN, async (h) => { await editor()(h); await h.click('[data-rga-add-col="companie"]'); await h.click('[data-rga-col-move="actor|-1"]'); }),
      "reg-a05d": prof("reg-dosare", "informatii", ADMIN, async (h) => { await editor()(h); await h.click('[data-rga-add-col="companie"]'); await h.click('[data-rga-col="tip"]'); await h.click('[data-rga-col-flag="visible"]'); await h.click("[data-rga-editor-bar] [data-profile-changes]"); }),
      /* › Filtru: the rule sentence, „și ▾ / sau”, the value error + the bar message (AC-15), no rule (AC-16) */
      "reg-a06": prof("reg-dosareplata", "informatii", ADMIN, editor("filtru")),
      "reg-a06a": prof("reg-dosareplata", "informatii", ADMIN, async (h) => { await editor("filtru")(h); await h.click("[data-rga-rule-add]"); await h.choose("#rga-rule-col-1 ~ select, [data-rga-rule='1'][data-rga-rule-part='column']", "subdiviziune"); await h.choose("[data-rga-rule='1'][data-rga-rule-part='op']", "contains"); await h.fill("#rga-rule-value-1", "Chișinău", { leave: false }); await h.choose("[data-rga-rule-logic]", "or"); }),
      "reg-a06b": prof("reg-dosareplata", "informatii", ADMIN, async (h) => { await editor("filtru")(h); await h.click("[data-rga-rule-add]"); await save(h); }),
      "reg-a06c": prof("reg-acte", "informatii", ADMIN, editor("filtru")),
      /* › Acțiuni: the list + properties, a new action, 12 = „Adaugă acțiune” off (AC-23), Acte permisive types (AC-19) */
      "reg-a07": prof("reg-dosare", "informatii", ADMIN, async (h) => { await editor("actiuni")(h); await h.click('[data-rga-act="archive"]'); }),
      "reg-a07a": prof("reg-dosare", "informatii", ADMIN, async (h) => { await editor("actiuni")(h); await h.click("[data-rga-act-add]"); await h.choose('[data-rga-field="act-type"]', "process-start"); await h.choose('[data-rga-field="act-target"]', "p-reperfectare"); }),
      "reg-a07b": prof("reg-dosare", "informatii", ADMIN, async (h) => { await editor("actiuni")(h); for (let i = 0; i < 7; i += 1) { await h.click("[data-rga-act-add]"); await h.choose('[data-rga-field="act-type"]', "process-start"); await h.choose('[data-rga-field="act-target"]'); } await h.hover("[data-rga-act-add]"); }),
      "reg-a07c": prof("reg-acte", "informatii", ADMIN, async (h) => { await editor("actiuni")(h); await h.click("[data-rga-act-add]"); await h.click("#rga-act-type"); }),
      /* US-150 — publish: changes warning, comment error, no columns, deprecated, done, rejected, no effect */
      "reg-a08": prof("reg-avizeigsu", "informatii", ADMIN, publish),
      "reg-a08a": prof("reg-avizeigsu", "informatii", ADMIN, async (h) => { await publish(h); await h.click("[data-rgp-confirm]"); }),
      "reg-a08b": prof("reg-noterestante", "informatii", ADMIN, publish),
      "reg-a08c": prof("reg-acteanta", "informatii", ADMIN, publish),
      "reg-a08d": prof("reg-avizeigsu", "informatii", ADMIN, publishWith("Coloana „Valabil până la” și filtrul IGSU.")),
      "reg-a08e": prof("reg-avizeigsu", "informatii", ADMIN, async (h) => { await editor()(h); await h.click('[data-rga-col="solicitant"]'); await h.choose('[data-rga-field="col-filter"]', "date"); await save(h); await publishWith("Filtru pe solicitant.")(h); }),
      "reg-a08f": prof("reg-avize", "informatii", ADMIN, publish),
      /* „Istoric versiuni” (AC-14…26): 12 versions → 10 per page, sort, ⋮, the version window, restore, done */
      "reg-a09": prof("reg-dosare", "informatii", ADMIN, history),
      "reg-a09a": prof("reg-dosare", "informatii", ADMIN, async (h) => { await history(h); await h.click('[data-rgv-sort="data"]'); await h.click('[data-rgv-sort="data"]'); }),
      "reg-a09b": prof("reg-dosare", "informatii", ADMIN, versionMenu(7)),
      "reg-a09c": prof("reg-dosare", "informatii", ADMIN, async (h) => { await versionMenu(7)(h); await h.click('[data-rgv-view="7"][role="menuitem"]'); }),
      "reg-a09d": prof("reg-dosare", "informatii", ADMIN, async (h) => { await versionMenu(7)(h); await h.click('[data-rgv-restore="7"]'); }),
      "reg-a09e": prof("reg-dosare", "informatii", ADMIN, async (h) => { await versionMenu(7)(h); await h.click('[data-rgv-restore="7"]'); await h.fill("#rgv-restore-note", "Revenire: acțiunile noi se retestează.", { leave: false }); await h.click("[data-rgv-restore-confirm]"); await h.wait(500); }),
      /* US-193 — deprecate / reactivate (+ refused without columns, the BO link to a deprecated register) */
      "reg-a10": prof("reg-avize", "informatii", ADMIN, menuItem("data-rga-deprecate")),
      "reg-a10a": prof("reg-avize", "informatii", ADMIN, async (h) => { await menuItem("data-rga-deprecate")(h); await h.click("[data-service-confirm-ok]"); await h.wait(500); }),
      "reg-a10b": prof("reg-acteanta", "informatii", ADMIN, menuItem("data-rga-reactivate")),
      "reg-a10c": prof("reg-avizeexpirate", "informatii", ADMIN, menuItem("data-rga-reactivate")),
      "reg-a10d": { flow: "back-office", as: ANTA, hash: "#reg-acteanta", ready: PAGE },
      /* US-215 — access: the grant panel, an authority with a role already granted, granted, revoke */
      "reg-a11": prof("reg-platisanitar", "acces", ADMIN, async (h) => { await h.click("[data-rga-grant]"); }),
      "reg-a11a": prof("reg-note", "acces", ADMIN, async (h) => { await h.click("[data-rga-grant]"); await h.choose('[data-rga-field="authority"]', "ANSP"); await h.click('input[data-rga-role][value="auditor"]'); }),
      "reg-a11b": prof("reg-platisanitar", "acces", ADMIN, async (h) => { await h.click("[data-rga-grant]"); await h.click('input[data-rga-role][value="central-admin"]'); await h.click('input[data-rga-role][value="supervisor"]'); await h.click("[data-rga-grant-save]"); await h.wait(500); }),
      "reg-a11c": prof("reg-dosare", "acces", ADMIN, async (h) => { await h.click('[data-rga-revoke="reg-dosare-g4"]'); }),
      /* Administrator local (ANSP): no global registers, own authority + its services, „Acces interzis” elsewhere */
      "reg-a12": list(LOCAL),
      "reg-a12a": list(LOCAL, add),
      "reg-a12b": { flow: "back-office", as: LOCAL, hash: "#registru-config/reg-dosare/informatii", ready: PAGE },
      "reg-a12c": { flow: "back-office", as: SUP, hash: "#registre-config", ready: PAGE },
      /* permissions (Feature 94523 group „Registre”): no publish / history; the group on the Roles screen */
      "reg-a13": prof("reg-dosare", "informatii", ADMIN, null, { fara: "publicare,istoric,depreciere" }),
      "reg-a13a": { flow: "back-office", as: ADMIN, hash: "#rol/rol-adml/permissions", ready: "[data-role-profile] .e-permits-stack__item, .e-permits-stack-section", run: async (h) => { await h.fill("[data-perm-search]", "registr", { leave: false }); } },
      /* item 7 — a column published in the builder shows in the BO register at once (reg-02); a grant adds the menu item */
      "reg-a14": prof("reg-dosare", "informatii", ADMIN, async (h) => {
        await editor()(h); await h.click('[data-rga-add-col="companie"]');
        for (let i = 0; i < 7; i += 1) await h.click('[data-rga-col-move="companie|-1"]');
        await save(h);
        await publishWith("Coloana „Companie”.")(h);
        document.querySelector('[data-nav-item][data-nav-id="reg-dosare"]').click(); await h.wait(900);
        await h.find('[data-registry-kind="reg-dosare"] th[data-column="companie"]');
      }),
      "reg-a14a": prof("reg-platisanitar", "acces", ADMIN, async (h) => {
        await h.click("[data-rga-grant]"); await h.click('input[data-rga-role][value="central-admin"]'); await h.click("[data-rga-grant-save]"); await h.wait(500);
        document.querySelector('[data-nav-item][data-nav-id="reg-platisanitar"]').click(); await h.wait(900);
      })
    };
  }

  /* ---- Redeschiderea + Radierea dosarului (red-rad-v1, 2026-11-25; Feature 97301 US-411 / US-412 · Feature 97414 US-409 /
     US-410; js/dosar-cereri.js). BO desktop only. Seeds (CSP Chișinău): reopen asked for D-2026-004719 (eliberat, act
     AUT-2026-004719) · reopen by SIA GEAP for D-2026-004734 (contestație aprobată) · strikes asked for D-2026-004566 /
     D-2026-004507 · D-2026-004561 = „Dosar radiat” · D-2026-004713 = a rejected reopen. Submit on D-2026-004707 (reopen) /
     D-2026-004559 (strike). red-contestatie=<id> = an active appeal. */
  /* ---- Contestarea dosarelor (con-v1, 2026-11-26; Feature 97299 · US-420 97585 Proces Contestație; js/contestatie.js +
     core/case-flow.js appealFlow). BO desktop only. Appeal dossiers (CSP Chișinău): D-2026-004598 în examinare (contestă
     D-2026-004729) · D-2026-004647 spre semnare, aprobare (contestă D-2026-004726) · D-2026-004631 spre semnare, respingere
     (contestă D-2026-004722) · D-2026-004474 depus, spre distribuire (contestă D-2026-004716) · D-2026-004693 finalizat,
     aprobat (contestă D-2026-004734 → the reopen S-2026-000415 in „Sarcinile mele”). ---- */
  /* ---- Digitalizarea actelor emise pe hârtie (dig-v1, 2026-11-26; Feature 97576: US-414 97577 · US-415 97578 · US-416 97579
     · US-417 97580; js/digitalizare.js + core/case-flow.js digitizationFlow). Seeds (CSP Chișinău, BO): D-2026-004468 depus ·
     D-2026-004560 în examinare (Elena Caragia, subdivision not declared) · D-2026-004542 the act is already in the register ·
     D-2026-004653 confirmed → act AS-2019-0412 (act-dig-001; Cabinet act-cofetaria, shown only with dig-cerere=confirmata) · D-2026-004691 rejected. Switches: dig-permisa=0|<codes> ·
     dig-auth=0 (FO before MPass) · dig-cerere=depusa|respinsa|confirmata (Cabinet / FO intent). ---- */
  function digDemoStates() {
    const SPEC = "ansp-specialist-chisinau", SUP = "ansp-supervisor-chisinau", GH = "ansp-ghiseu-chisinau";
    const NEW = "D-2026-004468", EXAM = "D-2026-004560", DUP = "D-2026-004542", OK = "D-2026-004653", NO = "D-2026-004691";
    const PROFILE = ".e-permits-trajectory, .e-permits-dosar-profil__section, .e-permits-empty";
    const MODAL = "#case-action-modal.is-active";
    const DRAWER = "[data-case-drawer]:not([hidden])";
    const prof = (id, as, tab = "general", run, params) => ({ flow: "back-office", as, hash: `#dosar/${id}/${tab}`, params, ready: PROFILE, run });
    const action = (id) => async (h) => {
      const sel = `[data-case-action='${id}']`;
      await h.click(".e-permits-case-actions__trigger"); await h.find("#case-actions-menu:not([hidden])"); await h.click(`#case-actions-menu ${sel}`);
      await h.find(`${MODAL}, ${DRAWER}`); await h.wait(400);
    };
    const submitDrawer = async (h) => { await h.click(`${DRAWER} [data-case-submit]`); await h.wait(500); };
    const submitModal = async (h) => { await h.click(`${MODAL} [data-case-submit]`); await h.wait(500); };
    const pickCase = (key, value) => async (h) => { await h.click(`#case-${key}`); await h.wait(150); const opt = [...document.querySelectorAll(`#case-${key}-list [role=option], [aria-labelledby="case-${key}"] [role=option]`)].find((o) => o.textContent.trim() === value); opt?.click(); await h.wait(200); };
    const LEGAL = "Legea nr. 10/2009 privind supravegherea de stat a sănătății publice, art. 21";
    const confirmFilled = async (h) => { await action("confirmaDigitalizarea")(h); await pickCase("subdiviziune", "CSP Chișinău")(h); await h.fill("#case-temei", LEGAL, { leave: false }); await h.fill("#case-sp-activitate", "Producerea produselor de cofetărie", { leave: false }); };
    /* FO */
    const fo = (dig, run, params = {}) => ({ page: PP_FO, flow: "full", hash: "#digitalizare", params: { solicitant: "pj-global-trader", digitalizare: dig, ...params }, ready: "#fo-dig-title", run: async (h) => { await clearToasts(h); await h.wait(400); if (run) await run(h); } });
    const foPick = (id, value) => async (h) => { await h.click(`#fo-${id}`); await h.wait(150); const opt = [...document.querySelectorAll(`#fo-${id}-list [role=option]`)].find((o) => o.textContent.trim() === value); opt?.click(); await h.wait(200); };
    const foDate = (id, ddmmyyyy) => async (h) => { await h.fill(`#fo-${id}`, ddmmyyyy, { leave: true }); await h.wait(150); document.querySelectorAll(".date-picker-panel:not([hidden])").forEach((p) => { p.hidden = true; }); };
    const foUpload = (field, name) => async (h) => {
      await h.click(`[data-fo-doc-field="${field}"] [data-fo-open-doc-modal]`); await h.wait(300);
      const tab = document.querySelector('[data-fo-doc-tab="upload"]');
      if (tab && !tab.closest("[hidden]")) { tab.click(); await h.wait(300); }
      const input = document.querySelector("[data-fo-doc-file-input]");
      const files = new DataTransfer();
      files.items.add(new File([new Uint8Array(1900000)], name, { type: "application/pdf" }));
      input.files = files.files; input.dispatchEvent(new Event("change", { bubbles: true }));
      await h.wait(1200); await h.click("[data-fo-doc-modal-submit]:not(:disabled)"); await h.wait(500);
      document.activeElement?.blur?.();
    };
    const foFill = async (h) => {
      await foPick("dig-subdiviziune", "CSP Chișinău")(h); await foPick("dig-tip", "Autorizație sanitară de funcționare")(h);
      await h.fill("#fo-dig-serie", "AS", { leave: false }); await h.fill("#fo-dig-numar", "ASF-0315/2020", { leave: false });
      await foDate("dig-emitere", "18/05/2020")(h); await foDate("dig-valabil", "17/12/2026")(h);
    };
    const foNext = async (h) => { await h.click("[data-fo-dig-next]"); await h.wait(400); };
    /* dig-steps-v1: „Datele actului” → „Acte necesare” → „Verificare și semnare” */
    const toDocs = async (h) => { await foFill(h); await foNext(h); await h.find("[data-fo-dig-docs-next]"); };
    const docsNext = async (h) => { await h.click("[data-fo-dig-docs-next]"); await h.wait(400); };
    const toSign = async (h) => { await toDocs(h); await foUpload("dig-copie", "copia-ASF-0315-2020.pdf")(h); await docsNext(h); await h.find("[data-fo-dig-sign]"); };
    const sign = async (h) => { await toSign(h); await h.click("[data-fo-dig-sign]"); await h.find("[data-fo-dig-finish] h1"); await h.wait(300); };
    /* Cabinet */
    const settle = async (h) => { await h.find("[data-sm-profile] [data-cab-profile-header]"); await h.wait(400); };
    /* dig-fo-v1: the FO Confirmare's return to „Acte permisive” (renderFrontOfficeDigFinish) */
    const DIG_BACK = { view: "acte", digitalizat: "GEAP-2026-009-04893", ["dig-serviciu"]: "09", ["dig-tip"]: "Autorizație sanitară de funcționare", ["dig-numar"]: "ASF-0315/2020", ["dig-subdiviziune"]: "CSP Chișinău", ["dig-emitere"]: "2020-05-18", ["dig-valabil"]: "2026-12-17" };
    /* Ghișeu */
    const READY = "#gh-start-modal.is-active [data-gh-panel], #gh-start-modal.is-active .e-permits-empty, #gh-request-modal.is-active [data-gh-panel]";
    const gh = (run, params) => ({ flow: "back-office", as: GH, hash: "#ghiseu/nou", params, ready: READY, run: async (h) => { await h.wait(300); if (run) await run(h); } });
    const down = (el) => el.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    const service = (code) => async (h) => { await h.click("#fo-gh-serviciu"); down(await h.find(`.e-permits-fo-caem__option[data-code="${code}"]`)); await h.wait(400); };
    const type = (v) => async (h) => { await h.wait(200); if (document.querySelector("[data-gh-type]")) await h.click(`[data-gh-type] .segment-item[data-value="${v}"]`); };
    const code = (kind, value) => async (h) => { await h.fill(`[data-gh-code="${kind}"]`, value, { leave: false }); await h.wait(100); await h.click(`[data-gh-search="${kind}"]`); await h.wait(1300); };
    const seq = (...steps) => async (h) => { for (const step of steps) await step(h); };
    const pjAdmin = seq(type("PJ"), code("company", "1012600000002"), code("applicant", "2002005006007"));
    const cont = async (h) => { await h.click("[data-gh-start-next]"); await h.find('#gh-request-modal.is-active [data-gh-panel="intent"]'); await h.wait(400); };
    const ghNext = async (h) => { await h.click("[data-gh-next]"); await h.wait(500); };
    const panel = (name) => async (h) => { for (let i = 0; i < 6 && !document.querySelector(`#gh-request-modal.is-active [data-gh-panel="${name}"]`); i += 1) await ghNext(h); await h.find(`#gh-request-modal.is-active [data-gh-panel="${name}"]`); await h.wait(300); };
    const digitize = (svcCode = "003000118") => seq(service(svcCode), pjAdmin, cont, async (h) => { await h.click("[data-gh-intent-digitize]"); await h.find('#gh-request-modal.is-active [data-gh-panel="identificare"]'); await h.wait(300); });
    const ghPaper = async (h) => { await h.click("[data-gh-paper]"); await h.find("#dosar-detail-modal.is-active [data-dosar-doc-canvas]"); document.querySelector("#dosar-detail-modal [data-close]")?.click(); await h.wait(400); };
    /* the paper request signed by the holder (US-236), scanned — the digitization has no MSign (US-416 AC-10) */
    const ghOlograf = async (h) => {
      await h.click("[data-gh-olograf] [data-fo-open-doc-modal]"); await h.wait(300);
      const tab = document.querySelector('[data-fo-doc-tab="upload"]');
      if (tab && !tab.closest("[hidden]")) { tab.click(); await h.wait(300); }
      const input = document.querySelector("[data-fo-doc-file-input]");
      const files = new DataTransfer();
      files.items.add(new File([new Uint8Array(900000)], "cerere-digitalizare-semnata.pdf", { type: "application/pdf" }));
      input.files = files.files; input.dispatchEvent(new Event("change", { bubbles: true }));
      await h.wait(300); await h.click("[data-fo-doc-modal-submit]:not(:disabled)"); await h.wait(500);
    };
    return {
      /* US-414: Setări › «Digitalizarea actelor» — 01 ticked (seed) · 01a unticked by default (AC-03) · 01b ticked = save bar ·
         01c saved (toast, after publication — AC-07) · 01d the service journal (AC-08) · 01e no right = denial (AC-01) */
      "dig-01": svc("settings", cfgNav("digitization"), "003000118"),
      "dig-01a": svc("settings", cfgNav("digitization"), SVC),
      "dig-01b": svc("settings", async (h) => { await cfgNav("digitization")(h); await h.click('[data-cfg-switch="digitization"]'); await h.wait(400); }, SVC),
      "dig-01c": svc("settings", async (h) => { await cfgNav("digitization")(h); await h.click('[data-cfg-switch="digitization"]'); await h.wait(300); await h.click("[data-cfg2-save]"); await h.find(".toast"); await h.wait(300); }, SVC),
      "dig-01d": svc("settings", async (h) => { await cfgNav("digitization")(h); await h.click('[data-cfg-switch="digitization"]'); await h.wait(300); await h.click("[data-cfg2-save]"); await h.wait(600); window.location.hash = `#serviciu/${SVC}/events`; await h.wait(900); }, SVC),
      "dig-01e": { flow: "back-office", as: "ansp-local-admin", hash: "#serviciu/003000118/settings", ready: ".e-permits-empty, .permits-profile", run: null },
      /* US-415 EVO Cabinet: 10 „Digitalizează un act istoric” next to the acts list (AC-02) · 10a no service allows it = no action */
      "dig-10": { page: CAB, params: { view: "acte" }, ready: "[data-cab-card], [data-cab-digitize]", run: async (h) => { await h.wait(500); } },
      "dig-10a": { page: CAB, params: { view: "acte", ["dig-permisa"]: "0" }, ready: "[data-cab-card]", run: async (h) => { await h.wait(500); } },
      /* US-415 FrontOffice: 11 the service choice (AC-02) · 11a none chosen · 11b before MPass (AC-01) · 12 the form, service
         prefilled (AC-04…08, AC-12) · 12a one subdivision = read-only (AC-07) · 12b required fields missing (AC-10) ·
         12c „Valabil până la” before „Data emiterii” (AC-11) · 12d step „Acte necesare” with the copy + an annex (AC-14) ·
         12e „Acte necesare” without the copy (AC-13; dig-steps-v1: the act data and the documents are two steps) · 13 Verificare și semnare
         (AC-15) · 13a MSign error · 14 „Dosarul a fost depus cu succes.” (AC-16) · 15 the service does not allow it
         (US-414 AC-05) · 16 „Ce vrei să soliciți?” = „Digitalizează un act istoric” next to „Solicitare nouă” (AC-03) ·
         16a no «Digitalizare permisă» = only „Solicitare nouă” */
      "dig-11": fo("1"),
      "dig-11a": fo("1", async (h) => { await h.click("[data-fo-dig-service-next]"); await h.wait(300); }),
      "dig-11b": fo("1", null, { ["dig-auth"]: "0" }),
      /* dig-one-service-v1: 11c only ONE service allows digitization = no service choice, the form opens prefilled */
      "dig-11c": fo("1", null, { ["dig-permisa"]: "09" }),
      "dig-12": fo("09"),
      "dig-12a": fo("10"),
      "dig-12b": fo("09", foNext),
      "dig-12c": fo("09", async (h) => { await foFill(h); await foDate("dig-valabil", "01/01/2019")(h); await foNext(h); }),
      "dig-12d": fo("09", async (h) => { await toDocs(h); await foUpload("dig-copie", "copia-ASF-0315-2020.pdf")(h); await foUpload("dig-anexe", "anexa-1-planul-incaperilor.pdf")(h); }),
      "dig-12e": fo("09", async (h) => { await toDocs(h); await docsNext(h); }),
      "dig-13": fo("09", toSign),
      "dig-13a": fo("09", async (h) => { await toSign(h); await h.click("[data-fo-dig-sign]"); await h.find("[data-fo-dig-status]"); await h.wait(200); }, { msign: "eroare" }),
      "dig-14": fo("09", sign),
      "dig-15": fo("618"),
      "dig-16": { ...ppIntent(), params: { solicitant: "pj-global-trader" } },
      "dig-16a": { ...ppIntent(), params: { solicitant: "pj-global-trader", ["dig-permisa"]: "0" } },
      /* US-415 AC-17 / US-417 AC-18 / AC-22 in EVO Cabinet: 17 back from the FO = the request first, toast · 18 rejected =
         the reason + „Depune o cerere nouă” (AC-21) · 18a confirmed · 19 the digitized act's profile (source) · 19a the act in
         „Ce vrei să soliciți?” with its post-processes (AC-13) */
      "dig-17": sm(null, { digitalizat: "GEAP-2026-009-04893", ["dig-serviciu"]: "09", ["dig-tip"]: "Autorizație sanitară de funcționare", ["dig-numar"]: "ASF-0315/2020" }),
      "dig-18": smDosar("d-dig-respinsa", settle, { ["dig-cerere"]: "respinsa" }),
      "dig-18a": smDosar("d-dig-confirmata", settle, { ["dig-cerere"]: "confirmata" }),
      "dig-18b": sm(null, { ["dig-cerere"]: "toate" }),
      "dig-19": { page: CAB, params: { act: "act-cofetaria", ["dig-cerere"]: "confirmata" }, ready: "#cab-act-title", run: async (h) => { await h.wait(400); } },
      "dig-19a": { ...ppIntent(), params: { solicitant: "pj-global-trader", ["dig-cerere"]: "confirmata" } },
      /* US-416 Ghișeu: 20 „Ce se solicită?” = the process next to „Solicitare nouă” (AC-03) · 20a not allowed · 21 Detalii
         (AC-04 / AC-05) · 21a one subdivision = read-only (AC-05) · 21b required (AC-07) · 22 Acte necesare = copy + annexes
         (AC-09) · 23 Verificare without MSign (AC-10) · 24 Confirmare „Depune” · 24a submitted (AC-11 / AC-12) · 25 no right */
      "dig-20": gh(seq(service("003000118"), pjAdmin, cont)),
      "dig-20a": gh(seq(service("003000118"), pjAdmin, cont), { ["dig-permisa"]: "0" }),
      "dig-21": gh(seq(digitize(), panel("detalii"))),
      "dig-21a": gh(seq(digitize("003000519"), panel("detalii"))),
      "dig-21b": gh(seq(digitize(), panel("detalii"), ghNext), { prefill: "0" }),
      "dig-22": gh(seq(digitize(), panel("documente"))),
      "dig-23": gh(seq(digitize(), panel("verificare"))),
      "dig-24": gh(seq(digitize(), panel("verificare"), ghPaper, ghOlograf, panel("confirmare"))),
      "dig-24a": gh(seq(digitize(), panel("verificare"), ghPaper, ghOlograf, panel("confirmare"), async (h) => { await h.click("[data-gh-submit]"); await h.wait(700); })),
      "dig-25": { flow: "back-office", as: SPEC, hash: "#ghiseu/nou", ready: ".e-permits-empty, #gh-start-modal.is-active", run: null },
      /* US-417 BackOffice: 30 spre distribuire (AC-02 / AC-03) · 30a the distribution · 31 under examination = „Actul declarat”
         + register check (AC-04) · 31a the step's actions (AC-05) · 31b Detalii solicitare = copy + annexes · 32 „Confirmă
         digitalizarea” prefilled (AC-06…08) · 32a required (AC-07) · 32b confirmed = success toast, „Dosar finalizat” (AC-12 /
         AC-23) · 32c the journal (AC-24) · 32d the act in the register card (AC-15…17) · 33 „Respinge” · 33a reason required
         (AC-10) · 33b rejected = info toast (AC-20) · 34 suspension for clarifications (AC-09) · 35 the act already in the
         register · 35a confirm blocked · 36 confirmed seed · 36a its act card · 37 rejected seed · 38 another specialist
         (AC-01) */
      "dig-30": prof(NEW, SUP),
      "dig-30a": prof(NEW, SUP, "general", async (h) => { await h.click(".e-permits-case-actions__trigger"); await h.find("#case-actions-menu:not([hidden])"); await h.click("[data-case-action='distribuie']"); await h.find(MODAL); await h.wait(300); }),
      "dig-31": prof(EXAM, SPEC),
      "dig-31a": prof(EXAM, SPEC, "general", async (h) => { await h.click(".e-permits-case-actions__trigger"); await h.find("#case-actions-menu:not([hidden])"); await h.wait(200); }),
      "dig-31b": prof(EXAM, SPEC, "solicitare"),
      "dig-32": prof(EXAM, SPEC, "general", action("confirmaDigitalizarea")),
      "dig-32a": prof(EXAM, SPEC, "general", async (h) => { await action("confirmaDigitalizarea")(h); await submitDrawer(h); }),
      "dig-32b": prof(EXAM, SPEC, "general", async (h) => { await confirmFilled(h); await submitDrawer(h); await h.find(".toast"); await h.wait(300); }),
      "dig-32c": prof(EXAM, SPEC, "general", async (h) => { await confirmFilled(h); await submitDrawer(h); await h.wait(600); window.location.hash = `#dosar/${EXAM}/jurnal`; await h.wait(900); }),
      "dig-32d": prof(EXAM, SPEC, "general", async (h) => { await confirmFilled(h); await submitDrawer(h); await h.wait(600); window.location.hash = "#registru/reg-acte/act-dig-101/generale"; await h.wait(1400); }),
      "dig-33": prof(EXAM, SPEC, "general", action("respingeDigitalizarea")),
      "dig-33a": prof(EXAM, SPEC, "general", async (h) => { await action("respingeDigitalizarea")(h); await submitModal(h); }),
      "dig-33b": prof(EXAM, SPEC, "general", async (h) => { await action("respingeDigitalizarea")(h); await h.fill("#case-motiv", "Copia scanată nu conține pagina a doua a actului; numărul nu se poate verifica.", { leave: false }); await submitModal(h); await h.find(".toast"); await h.wait(300); }),
      "dig-34": prof(EXAM, SPEC, "general", action("suspendare")),
      "dig-35": prof(DUP, SPEC),
      "dig-35a": prof(DUP, SPEC, "general", async (h) => { await action("confirmaDigitalizarea")(h); await h.fill("#case-temei", LEGAL, { leave: false }); await submitDrawer(h); }),
      "dig-36": prof(OK, SPEC),
      "dig-36a": { flow: "back-office", as: SPEC, hash: "#registru/reg-acte/act-dig-001/generale", ready: "#reg-panel .e-permits-dosar-profil__section, #reg-panel .e-permits-empty", run: async (h) => { await h.wait(400); } },
      "dig-37": prof(NO, SPEC),
      "dig-38": prof(EXAM, "ansp-specialist-balti"),
      /* dig-fo-v1 (BA 2026-12-07: US-415 flow 8 / AC-19…21, US-417 AC-10 / AC-11 / AC-13 / AC-23 / AC-24) — FO + EVO Cabinet after the
         submission: 01 Confirmare → „Mergi la Actele permisive” · 02 back in Cabinet = toast + the act «În validare» first ·
         02a its „Postprocese ⌄” (the «În validare» set) · 03 the start dialog = the linked-dossier note · 04 the act profile ·
         04a with a linked Reperfectare waiting · 05 the list: «În validare» + «Nevalidat» + the confirmed act · 06 «Nevalidat»
         profile (reason, „Depune o cerere nouă”, no post-processes) · 07 the FO post-process on the act «În validare» (linked
         note) · 08 the linked request waiting · 08a the digitization request with its linked dossier · 09 the linked request
         ended by «Respingere» · 10 the linked request continuing after the confirmation · 11 phone list */
      "dig-fo-01": fo("09", sign),
      "dig-fo-02": { page: CAB, params: DIG_BACK, ready: "[data-cab-card]", run: async (h) => { await h.find(".toast"); await h.wait(400); } },
      "dig-fo-02a": { page: CAB, params: DIG_BACK, ready: "[data-cab-card]", run: async (h) => { await h.wait(500); await clearToasts(h); await h.click('[data-cab-card="act-dig-nou"] [data-cab-menu-trigger]'); await h.wait(300); } },
      "dig-fo-03": { page: CAB, params: DIG_BACK, ready: "[data-cab-card]", run: async (h) => { await h.wait(500); await clearToasts(h); await h.click('[data-cab-card="act-dig-nou"] [data-cab-menu-trigger]'); await h.wait(200); await h.click('[data-cab-card="act-dig-nou"] [data-cab-pp="reperfectare"]'); await h.find(".modal-overlay.is-active"); await h.wait(400); } },
      "dig-fo-04": { page: CAB, params: { act: "act-dig-validare", ["dig-cerere"]: "depusa" }, ready: "#cab-act-title", run: async (h) => { await h.wait(400); } },
      "dig-fo-04a": { page: CAB, params: { act: "act-dig-validare", ["dig-cerere"]: "depusa", ["dig-legat"]: "1" }, ready: "#cab-act-title", run: async (h) => { await h.wait(400); } },
      "dig-fo-05": { page: CAB, params: { view: "acte", ["dig-cerere"]: "toate", ["dig-legat"]: "1" }, ready: "[data-cab-card]", run: async (h) => { await h.wait(400); await cabFind(h, "act-dig-validare"); } },
      "dig-fo-06": { page: CAB, params: { act: "act-dig-nevalidat", ["dig-cerere"]: "respinsa", ["dig-legat"]: "1" }, ready: "#cab-act-title", run: async (h) => { await h.wait(400); } },
      "dig-fo-07": { page: PP_FO, flow: "full", params: { pp: "reperfectare", act: "act-dig-validare", ["dig-cerere"]: "depusa" }, hash: "#request-step-2", ready: "body[data-fo-postprocess] [data-fo-step-panel]:not([hidden]) h1", run: async (h) => { await clearToasts(h); await h.wait(300); } },
      "dig-fo-08": smDosar("d-dig-pp", settle, { ["dig-cerere"]: "depusa", ["dig-legat"]: "1" }),
      "dig-fo-08a": smDosar("d-dig-depusa", settle, { ["dig-cerere"]: "depusa", ["dig-legat"]: "1" }),
      "dig-fo-09": smDosar("d-dig-pp-respins", settle, { ["dig-cerere"]: "respinsa", ["dig-legat"]: "1" }),
      "dig-fo-10": smDosar("d-dig-pp-confirmat", settle, { ["dig-cerere"]: "confirmata", ["dig-legat"]: "1" }),
      "dig-fo-11": { page: CAB, params: { view: "acte", ["dig-cerere"]: "toate", ["dig-legat"]: "1" }, ready: "[data-cab-card]", run: async (h) => { await h.wait(400); await cabFind(h, "act-dig-nevalidat"); } }
    };
  }

  function conDemoStates() {
    const ADMIN = "ansp-central-admin", SPEC = "ansp-specialist-chisinau", SUP = "ansp-supervisor-chisinau", DIR = "ansp-director-chisinau";
    const EXAM = "D-2026-004598", OK = "D-2026-004647", NO = "D-2026-004631", NEW = "D-2026-004474", DONE = "D-2026-004693";
    const C_EXAM = "D-2026-004729", C_DONE = "D-2026-004734";
    const PROFILE = ".e-permits-trajectory, .e-permits-dosar-profil__section";
    const MODAL = "#case-action-modal.is-active";
    const prof = (id, as, tab = "general", run, params) => ({ flow: "back-office", as, hash: `#dosar/${id}/${tab}`, params, ready: PROFILE, run });
    /* a step action: the header button when it is one, else the step menu */
    const action = (id) => async (h) => {
      const sel = `[data-case-action='${id}']`;
      const visible = [...document.querySelectorAll(sel)].find((el) => el.getClientRects().length && !el.closest("#case-actions-menu"));
      if (visible) visible.click();
      else { await h.click(".e-permits-case-actions__trigger"); await h.find("#case-actions-menu:not([hidden])"); await h.click(`#case-actions-menu ${sel}`); }
      await h.find(MODAL); await h.wait(300);
    };
    const submit = async (h) => { await h.click(`${MODAL} [data-case-submit]`); await h.wait(500); };
    const choose = (value) => async (h) => { await h.click(`${MODAL} [data-case-choice="${value}"]`); await h.wait(200); };
    const signed = (id) => async (h) => { await action(id)(h); await submit(h); await h.find(".toast"); await h.wait(300); };
    const WHY = "Buletinul de analiză nr. 2211 este emis de un laborator acreditat (certificat MOLDAC LÎ-118); motivul refuzului nu se confirmă.";
    const toProject = (value) => async (h) => { await action("dosarExaminat")(h); await choose(value)(h); await submit(h); await action("inainteRespingere")(h); };
    const scrollTo = (text) => async (h) => { await h.scroll(".e-permits-dosar-profil__section-title", text); await h.wait(200); };
    return {
      /* AC-04: the appeal dossier — „Dosarul contestat” + „Cererea de contestare” read-only; AC-13: the contested dossier
         keeps its status and shows its appeal; Redeschide hidden while the appeal is in processing (US-411 AC-04) */
      "con-20": prof(EXAM, SPEC),
      "con-20a": prof(EXAM, SPEC, "general", scrollTo("Cererea de contestare")),
      "con-20b": prof(C_EXAM, SPEC, "general", scrollTo("Contestație")),
      "con-20c": prof(EXAM, SPEC, "jurnal"),
      /* AC-02 / AC-03: the appeal dossier „Spre distribuire” — the supervisor distributes it (US-114) */
      "con-21": prof(NEW, SUP),
      "con-21a": prof(NEW, SUP, "general", async (h) => { await h.click(".e-permits-case-actions__trigger"); await h.find("#case-actions-menu:not([hidden])"); await h.click("[data-case-action='distribuie']"); await h.find(`${MODAL} #case-instructiuni`); await h.wait(250); }),
      /* AC-06: „Dosar examinat” = „Aprobarea contestației” / „Respingerea contestației” · AC-05 the suspension */
      "con-22": prof(EXAM, SPEC, "general", action("dosarExaminat")),
      "con-22a": prof(EXAM, SPEC, "general", async (h) => { await action("dosarExaminat")(h); await choose("respingere")(h); }),
      "con-22b": prof(EXAM, SPEC, "general", action("suspendare")),
      /* the decision project (US-121): empty → „Câmpul este obligatoriu.”, filled; sent to coordination (AC-07) */
      "con-23": prof(EXAM, SPEC, "general", toProject("aprobare")),
      "con-23a": prof(EXAM, SPEC, "general", async (h) => { await toProject("aprobare")(h); await submit(h); }),
      "con-23b": prof(EXAM, SPEC, "general", async (h) => { await toProject("respingere")(h); await h.fill("#case-motiv", WHY, { leave: false }); }),
      "con-23c": prof(EXAM, SPEC, "general", async (h) => { await toProject("aprobare")(h); await h.fill("#case-motiv", WHY, { leave: false }); await submit(h); await h.find(".toast"); await h.wait(300); }),
      /* AC-08 / AC-09: the approval signed → success toast + the reopen of the contested dossier „În confirmare” + the task;
         AC-10: the rejection signed → info toast, no task; AC-12 „Dosar finalizat”; AC-14 the journal */
      "con-24": prof(OK, SUP, "general", action("semneaza")),
      "con-24a": prof(OK, SUP, "general", signed("semneaza")),
      "con-24b": prof(OK, SUP, "general", async (h) => { await signed("semneaza")(h); window.location.hash = "#sarcini"; await h.find("[data-registry-kind='sarcini'] tr[data-workplace-row]"); await h.wait(300); await h.click('[data-workplace-tab="redeschidere"]'); await h.wait(400); }),
      "con-24c": prof(OK, SUP, "general", async (h) => { await signed("semneaza")(h); window.location.hash = `#dosar/${OK}/jurnal`; await h.wait(900); }),
      "con-25": prof(NO, SUP, "general", signed("semneaza")),
      "con-25a": prof(NO, SUP, "general", async (h) => { await signed("semneaza")(h); window.location.hash = "#sarcini"; await h.find("[data-registry-kind='sarcini'] tr[data-workplace-row]"); await h.wait(300); await h.click('[data-workplace-tab="redeschidere"]'); await h.wait(400); }),
      /* the finished appeal (approved) and the dossier it reopens — the reopen task of SIA GEAP (US-412) */
      "con-26": prof(DONE, SUP),
      "con-26a": prof(C_DONE, SUP, "general", scrollTo("Contestație")),
      /* a role without the right to sign / examine sees the step without actions */
      "con-27": prof(OK, SPEC)
    };
  }

  /* bulk-v1 (2026-12-03, js/bulk-action.js): ONE bulk-action pattern for dossiers — selection bar → shared dialog (form →
     warning „nu participă” → result / success toast). bulk-400 arhivare (Registru Dosare) · bulk-424 distribuire (Dosare
     nedistribuite) · bulk-425 redistribuire (Dosarele subdiviziunii) · bulk-426 / bulk-428 radiere / redeschidere (Registru
     Dosare) · bulk-427 / bulk-429 confirmarea lor (Sarcinile mele) · bulk-430 transfer administrativ (Registru Dosare).
     Per story: 01 bar · 02 dialog · 03 not eligible (warning) · 04 validation / none eligible · 05 all done (toast) ·
     06 partial result · 07 no right (direct address = „Acces interzis”) */
  /* avz-119-v1: interinstitutional avizare (US-119 / US-130…133, section „Avizare interinstituțională” in
     js/e-permits-shell.js) — avz-130 the Specialist's composer · avz-131 revocation · avz-132 the Expert's list ·
     avz-133 the avizare fee + expertise; dossier D-2026-004575 (service 003000207: IGSU + AM default avize) */
  function avzDemoStates() {
    const SPEC = "ansp-specialist-chisinau", SUP = "ansp-supervisor-chisinau", EXP = "igsu-expert-chisinau";
    const DOSAR = "D-2026-004575";
    const DRW = "[data-case-drawer]:not([hidden])";
    const PROFILE = ".e-permits-trajectory, .e-permits-dosar-profil__section";
    const tabOf = (as, params, run, tab = "avize") => ({ flow: "back-office", as, params: { stare: "inExaminare", ...params }, hash: `#dosar/${DOSAR}/${tab}`, ready: PROFILE, delay: 600, run });
    const reg = (nav, run, params, as = EXP) => ({ flow: "back-office", as, hash: `#${nav}`, params, ready: "[data-registry-kind] tr[data-workplace-row], [data-registry-kind] .e-permits-empty, [data-reg-page]:not([hidden]) .e-permits-empty", delay: 700, run });
    const seq = (...steps) => async (h) => { for (const step of steps) await step(h); };
    const click = (sel, text) => async (h) => { await h.click(sel, text); await h.wait(450); };
    const ask = click("[data-avz-request]");
    const act = (a) => click(`${DRW} [data-avz-act="${a}"], #case-action-modal.is-active [data-avz-act="${a}"]`);
    const fill = (sel, text) => async (h) => { await h.fill(sel, text, { leave: false }); await h.wait(150); };
    const pick = (sel, label) => async (h) => { await h.choose(sel, label); await h.wait(300); };
    const files = (key, names) => async (h) => {
      const input = document.querySelector(key ? `${DRW} [data-avz-file-input="${key}"]` : `${DRW} [data-avz-file-input]`);
      const list = new DataTransfer();
      names.forEach((n) => list.items.add(new File([new Uint8Array(180000)], n, { type: "application/pdf" })));
      input.files = list.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      await h.wait(400);
    };
    const fillDefaults = async (h) => {
      const tips = [...document.querySelectorAll(`${DRW} [data-case-select^="tip-"]`)];
      for (const [i, s] of tips.entries()) { s.value = ["Ordinară", "Inițială"][i % 2]; s.dispatchEvent(new Event("change", { bubbles: true })); await h.wait(200); }
      const texts = [...document.querySelectorAll(`${DRW} textarea[data-case-field^="text-"]`)];
      const say = ["Verifică respectarea normelor de securitate la incendiu în spațiul comercial și în depozit.", "Evaluează impactul asupra mediului al depozitării ambalajelor."];
      for (const [i, t] of texts.entries()) { t.value = say[i % 2]; t.dispatchEvent(new Event("input", { bubbles: true })); }
      await h.wait(200);
    };
    const addAviz = seq(click(`${DRW} [data-avz-add]`), async (h) => {
      const auth = [...document.querySelectorAll(`${DRW} [data-case-select^="auth-"]`)].pop();
      auth.value = auth.options[1].value; auth.dispatchEvent(new Event("change", { bubbles: true })); await h.wait(350);
      const sub = [...document.querySelectorAll(`${DRW} [data-case-select^="sub-"]`)].pop();
      sub.value = sub.options[1]?.value || ""; sub.dispatchEvent(new Event("change", { bubbles: true })); await h.wait(300);
    });
    const toast = async (h) => { await h.find(".toast"); await h.wait(300); };
    const openRow = async (h) => { await h.click("[data-registry-kind] tr[data-workplace-row]"); await h.find(DRW); await h.wait(500); };
    const confirm = click("[data-service-confirm-ok]");
    const reason = fill(`${DRW} textarea, #case-action-modal.is-active textarea`, "Avizul de mediu nu mai este necesar: solicitantul a renunțat la depozitul de ambalaje.");
    const feeDa = seq(click(`${DRW} [data-avz-plata="da"]`));
    const fee = click(`${DRW} [data-avz-fee]:not(:disabled)`);
    const mixt = { "avize-demo": "mixt" };
    const sent = { "avize-demo": "trimise" };
    const toFee = seq(openRow, act("take"));
    const P437 = { "avz-profil": "1" };
    const prof = (id, run = null, as = EXP) => ({ flow: "back-office", as, hash: `#aviz/${id}`, params: P437, ready: `${DRW} .drawer__body > *`, delay: 900, run });

    return {
      /* ---- US-130 Inițierea avizării (Specialist) */
      "avz-130-01": tabOf(SPEC, {}, null),
      "avz-130-02": tabOf(SPEC, {}, ask),
      "avz-130-03": tabOf(SPEC, {}, seq(ask, act("send"))),
      "avz-130-04": tabOf(SPEC, {}, seq(ask, fillDefaults, addAviz)),
      "avz-130-05": tabOf(SPEC, {}, seq(ask, fillDefaults, files("", ["planul-incaperilor.pdf", "schema-evacuare.pdf"]))),
      "avz-130-06": tabOf(SPEC, { "avz-fara-implicite": "1" }, ask),
      "avz-130-07": tabOf(SPEC, {}, seq(ask, fillDefaults, act("save"), toast)),
      "avz-130-08": tabOf(SPEC, { "avize-demo": "schita" }, null),
      "avz-130-09": tabOf(SPEC, {}, seq(ask, fillDefaults, act("send"), toast)),
      "avz-130-10": tabOf(SPEC, sent, click(".e-permits-case-actions__trigger")),
      "avz-130-11": tabOf(SPEC, { "avz-eroare": "trimitere" }, seq(ask, fillDefaults, act("send"), toast)),
      "avz-130-12": { flow: "back-office", as: SUP, params: { stare: "inExaminare" }, hash: `#dosar/${DOSAR}/avize/solicitare`, ready: PROFILE, delay: 900 },
      "avz-130-13": tabOf(SPEC, sent, null, "jurnal"),
      /* ---- US-131 Revocarea avizelor */
      "avz-131-01": tabOf(SPEC, sent, click(".e-permits-stack-section [data-stack-menu-trigger]")),
      "avz-131-02": tabOf(SPEC, sent, click("[data-avz-revoke-all]")),
      "avz-131-03": tabOf(SPEC, sent, seq(click("[data-avz-revoke-all]"), act("revoke"))),
      "avz-131-04": tabOf(SPEC, sent, seq(click("[data-avz-revoke-all]"), reason, act("revoke"), toast)),
      "avz-131-05": tabOf(SPEC, { ...sent, "avz-eroare": "revocare" }, seq(click("[data-avz-revoke-all]"), reason, act("revoke"), toast)),
      "avz-131-06": tabOf(SPEC, { "avize-demo": "finale" }, null),
      "avz-131-07": tabOf(SPEC, mixt, null),
      "avz-131-08": reg("avize-anulate", null, { stare: "inExaminare", "avize-demo": "finale" }),
      /* ---- US-132 Expertul: solicitările de avizare */
      "avz-132-01": reg("solicitari-avizare", null),
      "avz-132-02": reg("solicitari-avizare", openRow),
      "avz-132-03": reg("solicitari-avizare", seq(openRow, fill(`${DRW} textarea[data-case-field="estimare"]`, "Două zile: verificarea planului și o vizită la fața locului."), act("save-estimate"), toast)),
      "avz-132-04": reg("solicitari-avizare", seq(toFee, toast)),
      "avz-132-05": reg("avize-in-proces", null),
      "avz-132-06": reg("solicitari-avizare", null, { "avz-gol": "1" }),
      "avz-132-07": reg("solicitari-avizare", null, undefined, SPEC),
      "avz-132-08": reg("solicitari-avizare", seq(openRow, act("take"), toast), { "avz-eroare": "preluare" }),
      "avz-132-09": reg("solicitari-avizare", seq(openRow, click(`${DRW} [data-avz-doc]`))),
      /* ---- US-133 Taxa de avizare + expertiza */
      "avz-133-01": reg("solicitari-avizare", toFee),
      "avz-133-02": reg("solicitari-avizare", seq(toFee, feeDa)),
      "avz-133-03": reg("solicitari-avizare", seq(toFee, feeDa, act("fee-next"), async (h) => { await h.scroll(`${DRW} .is-error, ${DRW} .message--error`); })),
      "avz-133-04": reg("solicitari-avizare", seq(toFee, feeDa, fee, act("fee-next"))),
      "avz-133-05": reg("solicitari-avizare", seq(toFee, feeDa, fee, act("fee-next"), confirm, toast)),
      "avz-133-06": reg("solicitari-avizare", seq(toFee, feeDa, fee, act("fee-next"), confirm, click('[data-nav-id="avize-spre-achitare"]'))),
      "avz-133-07": tabOf(SPEC, mixt, null, "general"),
      "avz-133-08": reg("solicitari-avizare", toFee, { "avz-taxa": "automata" }),
      "avz-133-09": reg("solicitari-avizare", seq(toFee, act("fee-next"))),
      "avz-133-10": reg("solicitari-avizare", seq(toFee, act("fee-next"), act("finalize"))),
      "avz-133-11": reg("solicitari-avizare", seq(toFee, act("fee-next"), fill(`${DRW} textarea[data-case-field="rezultat"]`, "Aviz favorabil: încăperile respectă normele de securitate la incendiu."), files("rezultat", ["aviz-securitate-incendiu.pdf"]), act("finalize"), toast)),
      "avz-133-12": reg("solicitari-avizare", seq(toFee, feeDa, fee, act("fee-next"), confirm, toast), { "avz-eroare": "confirmare" }),
      "avz-133-13": reg("solicitari-avizare", seq(toFee, feeDa, fee, act("fee-next"), confirm, click('[data-nav-id="avize-spre-achitare"]'), openRow, act("pay"), toast)),

      /* ---- US-437 Profilul avizului (avz-437-v1, ?avz-profil=1 seeds one aviz per status on D-2026-004575): 01 Dosare
         avizate · 02 finalizat (AC-10/12) · 03 tab Note de plată (AC-08) · 04 document dialog (AC-13) · 05 finalizat fără
         taxă, alt expert · 06 expirat · 07 revocat (AC-11) · 08 în așteptarea plății (AC-09) · 09 în proces → expertiză
         (AC-07) · 10 trimis → preluare (AC-06) · 11 profilul dosarului doar citire (AC-05) · 11b înapoi în aviz · 12 altă subdiviziune (AC-02) ·
         13 fără permisiune (AC-01) */
      "avz-437-01": reg("dosare-avizate", null, P437),
      "avz-437-02": prof("AV-43701"),
      "avz-437-03": prof("AV-43701", click(`${DRW} [data-avz-tab="note"]`)),
      "avz-437-04": prof("AV-43701", async (h) => { await h.click(`${DRW} [data-avz-doc*="|rezultat|0"]`); await h.find("#dosar-detail-modal.is-active, #dosar-detail-modal[aria-hidden=false]"); await h.wait(500); }),
      "avz-437-05": prof("AV-43702"),
      "avz-437-06": prof("AV-43703"),
      "avz-437-07": prof("AV-43704"),
      "avz-437-08": prof("AV-43705"),
      "avz-437-09": prof("AV-43706"),
      "avz-437-10": reg("solicitari-avizare", openRow, P437),
      "avz-437-11": prof("AV-43701", async (h) => { await h.click(`${DRW} [data-avz-dosar]`); await h.find(PROFILE); await h.wait(700); }),
      "avz-437-11b": prof("AV-43701", async (h) => { await h.click(`${DRW} [data-avz-dosar]`); await h.find(PROFILE); await h.wait(600); await h.click("[data-topbar-back]"); await h.find(DRW); await h.wait(700); }),
      "avz-437-12": prof("AV-43707"),
      "avz-437-13": prof("AV-43701", null, SPEC)
    };
  }

  function bulkDemoStates() {
    const ADMIN = "ansp-central-admin", SPEC = "ansp-specialist-chisinau", SUP = "ansp-supervisor-chisinau", DIR = "ansp-director-chisinau";
    const LIST = "[data-registry-kind='reg-dosare'] tr[data-workplace-row], [data-registry-kind='reg-dosare'] .e-permits-empty";
    const DOS = "[data-registry-kind='dossiers'] tr[data-workplace-row], [data-registry-kind='dossiers'] .e-permits-empty";
    const TASKS = "[data-registry-kind='sarcini'] tr[data-workplace-row], [data-registry-kind='sarcini'] .e-permits-empty";
    const DENIED = "[data-reg-page]:not([hidden]) .e-permits-empty";
    const MODAL = "#case-action-modal.is-active";
    const reg = (as, run, params) => ({ flow: "back-office", as, hash: "#reg-dosare", params, ready: LIST, run });
    const dos = (as, hash, run, params) => ({ flow: "back-office", as, hash, params, ready: DOS, run });
    const tasks = (as, run, params) => ({ flow: "back-office", as, hash: "#sarcini", params, ready: TASKS, run });
    const denied = (as, slug) => ({ flow: "back-office", as, hash: `#bulk/${slug}`, ready: DENIED });
    /* the selection of given dossiers (they sit on several pages; the selection bar hides the search while it shows): the
       shell selection set in this order (= „primul dosar selectat”), then the list redrawn — the 01 states click real boxes */
    const pick = (ids) => async (h) => {
      const A = window.GEAPShellApi;
      ids.forEach((id) => A.workplaceState.selected.add(id));
      A.renderWorkplace();
      window.GEAPBulkAction?.sync();
      await h.find("[data-bulk-bar]:not([hidden])");
      await h.wait(200);
    };
    const pickRows = (n) => async (h) => { for (let i = 0; i < n; i += 1) await h.nth("[data-workplace-select-row]", i); await h.find("[data-bulk-bar]:not([hidden])"); };
    const barAct = (key) => async (h) => { await h.click(`[data-bulk-bar]:not([hidden]) [data-bulk-action="${key}"]`); await h.find(MODAL); await h.wait(300); };
    const submit = async (h) => { await h.click(`${MODAL} [data-bulk-submit], ${MODAL} [data-case-submit]`); await h.wait(400); };
    const cont = async (h) => { await h.click(`${MODAL} [data-bulk-continue]`); await h.wait(400); };
    const toast = async (h) => { await h.find(".toast"); await h.wait(300); };
    const seqOf = (...steps) => async (h) => { for (const step of steps) await step(h); };
    const reason = (text) => async (h) => { await h.fill(`${MODAL} #crq-reason`, text, { leave: false }); };
    const blur = async (h) => { document.activeElement?.blur?.(); await h.wait(150); };
    /* dist-picker-v1 combobox of the case form */
    const combo = (id) => async (h) => {
      await h.click(`${MODAL} #case-specialist`); await h.find("#case-specialist-menu:not([hidden]) .e-permits-fo-caem__option"); await h.wait(250);
      const opt = await h.find(`#case-specialist-menu .e-permits-fo-caem__option[data-code="${id}"]`);
      opt.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true })); await h.wait(400);
    };

    /* Registru Dosare (Administrator central): eligible / not eligible dossiers of the seed */
    const ARH_OK = ["D-2026-004716", "D-2026-004722", "D-2026-004726"];
    const ARH_BAD = ["D-2026-004498", "D-2026-004746"];
    const RAD_OK = ["D-2026-004559", "D-2026-004490", "D-2026-004615"];
    const RAD_BAD = ["D-2026-004707", "D-2026-004561", "D-2026-004566"];
    const RED_OK = ["D-2026-004717", "D-2026-004713", "D-2026-004711"]; /* finished, no appeal in processing (js/contestatie.js SEED contests 004716 / 22 / 26 / 29) */
    const RED_BAD = ["D-2026-004498", "D-2026-004719", "D-2026-004726"];
    const PUSH_OK = ["D-2026-004498", "D-2026-004526", "D-2026-004615"];
    const PUSH_BAD = ["D-2026-004575", "D-2026-004604"];
    const STRIKE_WHY = "Dosare depuse din eroare la ghișeu, dubluri ale cererilor înregistrate în aceeași zi.";
    const REOPEN_WHY = "Eroare materială în deciziile emise: suprafața încăperilor a fost preluată greșit din cereri.";
    const PUSH_WHY = "Pasul automat de emitere a eșuat; dosarele revin la coordonarea deciziei.";
    const pushFill = (step = "coordonare") => async (h) => {
      await h.click(`${MODAL} input[name="reg-push-step"][value="${step}"]`);
      await h.fill(`${MODAL} #fo-reg-push-reason`, PUSH_WHY, { leave: false });
    };
    /* Sarcinile mele (Supervizor CSP Chișinău): the seeded confirmation tasks */
    const T_STRIKE = ["S-2026-000409", "S-2026-000411"];
    const T_REOPEN = ["S-2026-000412", "S-2026-000415"];
    const tab = (id) => async (h) => { await h.click(`[data-workplace-tab="${id}"]`); await h.wait(300); };
    /* Registrul actelor permisive (US-431): newest acts — three „Valabil” / „Anulat”, two already „Suspendat” */
    const ACTE = "[data-registry-kind='reg-acte'] tr[data-workplace-row], [data-registry-kind='reg-acte'] .e-permits-empty";
    const acte = (as, run, params) => ({ flow: "back-office", as, hash: "#reg-acte", params, ready: ACTE, run });
    const ACT_OK = ["act-069", "act-035", "act-043"];
    const ACT_SUSP = ["act-047", "act-045"];
    const actFill = (status = "Suspendat") => async (h) => {
      await h.choose(`${MODAL} select[data-act-status-new]`, status);
      await h.fill(`${MODAL} #act-status-reason`, "Statut stabilit eronat: controlul de verificare a constatat abateri nesoluționate la unitate.", { leave: false });
    };
    const tick = (ids) => async (h) => { for (const id of ids) { const box = await h.find(`[data-workplace-select-row="${id}"]`); if (!box.checked) { box.click(); await h.wait(200); } } await h.find("[data-bulk-bar]:not([hidden])"); };

    return {
      /* ---- US-400 Arhivarea manuală multiplă (Registru Dosare) */
      "bulk-400-01": reg(ADMIN, pickRows(3)),
      "bulk-400-02": reg(ADMIN, seqOf(pick(ARH_OK), barAct("archive"))),
      "bulk-400-03": reg(ADMIN, seqOf(pick([...ARH_OK, ...ARH_BAD, "D-2026-004425"]), barAct("archive"), submit), { ["bulk-fara-drept"]: "D-2026-004425" }),
      "bulk-400-04": reg(ADMIN, seqOf(pick(ARH_BAD), barAct("archive"), submit)),
      "bulk-400-05": reg(ADMIN, seqOf(pick(ARH_OK), barAct("archive"), submit, toast)),
      "bulk-400-05a": reg(ADMIN, seqOf(pick(ARH_OK), barAct("archive"), submit, toast, async (h) => { await h.click(".toast button", "Vezi rezultatul"); await h.find(MODAL); await h.wait(300); })),
      "bulk-400-06": reg(ADMIN, seqOf(pick([...ARH_OK, ...ARH_BAD]), barAct("archive"), submit, cont), { ["bulk-eroare"]: "D-2026-004722" }),
      "bulk-400-07": reg(SPEC, pickRows(2)),
      "bulk-400-07a": denied(SPEC, "arhivare"),

      /* ---- US-424 Distribuirea multiplă (Dosare nedistribuite) */
      "bulk-424-01": dos(SUP, "#unassigned", pickRows(3)),
      "bulk-424-02": dos(SUP, "#unassigned", seqOf(pickRows(3), barAct("distribute"))),
      "bulk-424-03": dos(SUP, "#unassigned", seqOf(pickRows(6), barAct("distribute"), combo("sp2"), submit)),
      "bulk-424-04": dos(SUP, "#unassigned", seqOf(pickRows(3), barAct("distribute"), submit)),
      "bulk-424-05": dos(SUP, "#unassigned", seqOf(pick(["D-2026-004428", "D-2026-004479"]), barAct("distribute"), combo("sp2"), submit, toast)),
      "bulk-424-06": dos(SUP, "#unassigned", seqOf(pickRows(6), barAct("distribute"), combo("sp2"), submit, cont)),
      "bulk-424-06a": dos(SPEC, "#unassigned", seqOf(pickRows(3), barAct("distribute"))),
      "bulk-424-07": denied(DIR, "distribuire"),
      /* dist-load-v1 (Alexandru, 2026-11-10): the bulk „Specialist desemnat” list open — each specialist with the dossiers in
         work + the „Încărcarea echipei” load (meter + „h / max”), lowest load first, absent last */
      "bulk-424-02a": dos(SUP, "#unassigned", seqOf(pickRows(3), barAct("distribute"), async (h) => { await h.click(`${MODAL} #case-specialist`); await h.find("#case-specialist-menu:not([hidden]) .e-permits-fo-caem__option"); await h.wait(300); })),

      /* ---- US-425 Redistribuirea multiplă (Dosarele subdiviziunii) */
      "bulk-425-01": dos(SUP, "#subdivision-cases", pickRows(3)),
      "bulk-425-02": dos(SUP, "#subdivision-cases", seqOf(pickRows(4), barAct("redistribute"))),
      "bulk-425-03": dos(SUP, "#subdivision-cases", seqOf(pickRows(4), barAct("redistribute"), combo("sp2"), async (h) => { await h.fill(`${MODAL} #case-motiv`, "Echilibrarea încărcării: specialistul curent are prea multe dosare deschise.", { leave: false }); }, submit)),
      "bulk-425-04": dos(SUP, "#subdivision-cases", seqOf(pickRows(3), barAct("redistribute"), submit)),
      "bulk-425-05": dos(SUP, "#subdivision-cases", seqOf(pickRows(3), barAct("redistribute"), async (h) => { await h.click(`${MODAL} [data-case-choice='automat']`); await h.fill(`${MODAL} #case-motiv`, "Specialistul curent este în concediu medical până la 15 august.", { leave: false }); }, submit, toast)),
      "bulk-425-06": dos(SUP, "#subdivision-cases", seqOf(pickRows(4), barAct("redistribute"), combo("sp2"), async (h) => { await h.fill(`${MODAL} #case-motiv`, "Echilibrarea încărcării: specialistul curent are prea multe dosare deschise.", { leave: false }); }, submit, cont), { ["bulk-eroare"]: "D-2026-004526" }),
      "bulk-425-07": denied(SPEC, "redistribuire"),

      /* ---- US-426 Solicitarea radierii multiple (Registru Dosare) */
      "bulk-426-01": reg(ADMIN, pick(RAD_OK)),
      "bulk-426-02": reg(ADMIN, seqOf(pick(RAD_OK), barAct("strike"))),
      "bulk-426-03": reg(ADMIN, seqOf(pick([...RAD_OK, ...RAD_BAD, "D-2026-004746"]), barAct("strike"), reason(STRIKE_WHY), submit)),
      "bulk-426-04": reg(ADMIN, seqOf(pick(RAD_OK), barAct("strike"), submit)),
      "bulk-426-04a": reg(ADMIN, seqOf(pick(RAD_BAD), barAct("strike"), reason(STRIKE_WHY), submit)),
      "bulk-426-05": reg(ADMIN, seqOf(pick(RAD_OK), barAct("strike"), reason(STRIKE_WHY), submit, toast)),
      "bulk-426-06": reg(ADMIN, seqOf(pick([...RAD_OK, ...RAD_BAD]), barAct("strike"), reason(STRIKE_WHY), submit, cont), { ["bulk-eroare"]: "D-2026-004490" }),
      "bulk-426-07": reg(DIR, null),
      "bulk-426-07a": denied(DIR, "radiere"),

      /* ---- US-427 Confirmarea radierii multiple (Sarcinile mele) */
      "bulk-427-01": tasks(SUP, seqOf(tab("radiere"), tick(T_STRIKE))),
      "bulk-427-01a": tasks(SUP, tick([T_STRIKE[0], T_REOPEN[0]])),
      "bulk-427-02": tasks(SUP, seqOf(tab("radiere"), tick(T_STRIKE), barAct("confirm-strike"))),
      "bulk-427-03": tasks(SUP, seqOf(tab("radiere"), tick(T_STRIKE), barAct("confirm-strike"), submit), { ["bulk-neeligibil"]: "S-2026-000411" }),
      "bulk-427-04": tasks(SUP, seqOf(tab("radiere"), tick(T_STRIKE), barAct("confirm-strike"), submit), { ["bulk-neeligibil"]: T_STRIKE.join(",") }),
      "bulk-427-05": tasks(SUP, seqOf(tab("radiere"), tick(T_STRIKE), barAct("confirm-strike"), submit, toast)),
      "bulk-427-06": tasks(SUP, seqOf(tab("radiere"), tick(T_STRIKE), barAct("confirm-strike"), submit), { ["bulk-eroare"]: "S-2026-000411" }),
      "bulk-427-07": denied(DIR, "confirmare-radiere"),

      /* ---- US-428 Solicitarea redeschiderii multiple (Registru Dosare) */
      "bulk-428-01": reg(ADMIN, pick(RED_OK)),
      "bulk-428-02": reg(ADMIN, seqOf(pick(RED_OK), barAct("reopen"))),
      "bulk-428-03": reg(ADMIN, seqOf(pick([...RED_OK, ...RED_BAD, "D-2026-004704"]), barAct("reopen"), reason(REOPEN_WHY), submit), { ["bulk-alt-flux"]: "D-2026-004704" }),
      "bulk-428-04": reg(ADMIN, seqOf(pick(RED_OK), barAct("reopen"), submit)),
      "bulk-428-05": reg(ADMIN, seqOf(pick(RED_OK), barAct("reopen"), reason(REOPEN_WHY), submit, toast)),
      "bulk-428-06": reg(ADMIN, seqOf(pick([...RED_OK, ...RED_BAD]), barAct("reopen"), reason(REOPEN_WHY), submit, cont), { ["bulk-eroare"]: "D-2026-004713" }),
      "bulk-428-07": denied(DIR, "redeschidere"),

      /* ---- US-429 Confirmarea redeschiderii multiple (Sarcinile mele) */
      "bulk-429-01": tasks(SUP, seqOf(tab("redeschidere"), tick(T_REOPEN))),
      "bulk-429-02": tasks(SUP, seqOf(tab("redeschidere"), tick(T_REOPEN), barAct("confirm-reopen"))),
      "bulk-429-03": tasks(SUP, seqOf(tab("redeschidere"), tick(T_REOPEN), barAct("confirm-reopen"), submit), { ["red-contestatie"]: "D-2026-004719" }),
      "bulk-429-04": tasks(SUP, seqOf(tab("redeschidere"), tick(T_REOPEN), barAct("confirm-reopen"), submit), { ["bulk-neeligibil"]: T_REOPEN.join(",") }),
      "bulk-429-05": tasks(SUP, seqOf(tab("redeschidere"), tick(T_REOPEN), barAct("confirm-reopen"), submit, toast)),
      "bulk-429-06": tasks(SUP, seqOf(tab("redeschidere"), tick(T_REOPEN), barAct("confirm-reopen"), submit), { ["bulk-eroare"]: "S-2026-000415" }),
      "bulk-429-07": denied(SPEC, "confirmare-redeschidere"),

      /* ---- US-430 Transferul administrativ multiplu (Registru Dosare) */
      "bulk-430-01": reg(ADMIN, pick(PUSH_OK)),
      "bulk-430-02": reg(ADMIN, seqOf(pick(PUSH_OK), barAct("push"))),
      "bulk-430-03": reg(ADMIN, seqOf(pick([...PUSH_OK, ...PUSH_BAD]), barAct("push"), pushFill(), blur, submit), { ["bulk-alt-flux"]: "D-2026-004575", ["bulk-versiune"]: "D-2026-004604" }),
      "bulk-430-04": reg(ADMIN, seqOf(pick(PUSH_OK), barAct("push"), submit)),
      "bulk-430-05": reg(ADMIN, seqOf(pick(PUSH_OK), barAct("push"), pushFill(), blur, submit, toast)),
      "bulk-430-06": reg(ADMIN, seqOf(pick([...PUSH_OK, ...PUSH_BAD]), barAct("push"), pushFill(), blur, submit, cont), { ["bulk-alt-flux"]: "D-2026-004575", ["bulk-eroare"]: "D-2026-004526" }),
      "bulk-430-07": denied(SUP, "transfer"),

      /* ---- trf-adm-v1 (2026-12-08): PO Alexandru's 5 questions on GEAP 16995:109663 (US-430 AC-04 / AC-11 / AC-15, panel
         US-195), answered in the UI. 01 selection bar „Transfer administrativ (3)” (like „Arhivează (N)”) · 02 the panel:
         Nr. dosar · Procesul / Etapa curentă · Termenul curent above „Transferă la etapa”, stages differ → nothing marked ·
         02a all at „Examinarea dosarului” → marked · 03 „Verificarea dosarelor selectate” in the same dialog after
         „Transferă dosarele” (AC-10 / AC-11) · 04 „Renunță” → back in the panel, values kept · 05 none eligible (AC-15):
         only the message + „Închide” */
      "trf-adm-01": reg(ADMIN, pick(PUSH_OK)),
      "trf-adm-02": reg(ADMIN, seqOf(pick(PUSH_OK), barAct("push"))),
      "trf-adm-02a": reg(ADMIN, seqOf(pick(PUSH_OK.slice(0, 2)), barAct("push"))),
      "trf-adm-03": reg(ADMIN, seqOf(pick([...PUSH_OK, ...PUSH_BAD]), barAct("push"), pushFill(), blur, submit), { ["bulk-alt-flux"]: "D-2026-004575", ["bulk-versiune"]: "D-2026-004604" }),
      "trf-adm-04": reg(ADMIN, seqOf(pick([...PUSH_OK, ...PUSH_BAD]), barAct("push"), pushFill(), blur, submit, async (h) => { await h.click(`${MODAL} [data-bulk-close]`, "Renunță"); await h.find(`${MODAL} [data-bulk-submit]`); await h.wait(300); document.querySelector(`${MODAL} input[name="reg-push-step"]:checked`)?.scrollIntoView({ block: "start" }); await h.wait(200); }), { ["bulk-alt-flux"]: "D-2026-004575", ["bulk-versiune"]: "D-2026-004604" }),
      "trf-adm-05": reg(ADMIN, seqOf(pick(PUSH_OK), barAct("push"), pushFill(), blur, submit), { ["bulk-versiune"]: PUSH_OK.join(",") }),

      /* ---- US-431 Modificarea multiplă a statutului actelor (Registrul actelor permisive) + US-324 one act (row ⋮).
         01 bar · 02 dialog filled · 03 warning (one already „Suspendat”) · 04 none eligible · 05 toast + tags ·
         06 no right (direct #bulk/statut-acte) · 06a no right in the register (no checkboxes) · 07 row ⋮ · 08 one act ·
         09 validation „Câmp obligatoriu.” · 10 the act's Jurnalul evenimentelor after the change · 02a / 08a „Statut nou” open
         (status tags in the options; one act without its current status) */
      "bulk-431-01": acte(ADMIN, pick(ACT_OK)),
      "bulk-431-02": acte(ADMIN, seqOf(pick(ACT_OK), barAct("status"), actFill())),
      "bulk-431-02a": acte(ADMIN, seqOf(pick(ACT_OK), barAct("status"), actFill(), async (h) => { await h.click(`${MODAL} #act-status-new`); await h.find(".e-permits-fo-select__list.is-floating [role='option']"); await h.wait(250); })),
      "bulk-431-08a": acte(ADMIN, seqOf(async (h) => { await h.click('tr[data-workplace-row="act-035"] [data-stack-menu-trigger]'); await h.wait(250); await h.click('tr[data-workplace-row="act-035"] [data-reg-action="status"]'); await h.find(MODAL); await h.wait(300); await h.click(`${MODAL} #act-status-new`); await h.find(".e-permits-fo-select__list.is-floating [role='option']"); await h.wait(250); })),
      "bulk-431-03": acte(ADMIN, seqOf(pick([...ACT_OK, ...ACT_SUSP]), barAct("status"), actFill(), blur, submit)),
      "bulk-431-04": acte(ADMIN, seqOf(pick(ACT_SUSP), barAct("status"), actFill(), blur, submit)),
      "bulk-431-05": acte(ADMIN, seqOf(pick(ACT_OK), barAct("status"), actFill(), blur, submit, toast)),
      "bulk-431-06": denied(SPEC, "statut-acte"),
      "bulk-431-06a": acte(SPEC, null),
      "bulk-431-07": acte(ADMIN, async (h) => { await h.click('tr[data-workplace-row="act-035"] [data-stack-menu-trigger]'); await h.wait(250); }),
      "bulk-431-08": acte(ADMIN, seqOf(async (h) => { await h.click('tr[data-workplace-row="act-035"] [data-stack-menu-trigger]'); await h.wait(250); await h.click('tr[data-workplace-row="act-035"] [data-reg-action="status"]'); await h.find(MODAL); await h.wait(300); }, actFill())),
      "bulk-431-09": acte(ADMIN, seqOf(pick(ACT_OK), barAct("status"), submit)),
      "bulk-431-10": acte(ADMIN, seqOf(pick(ACT_OK), barAct("status"), actFill(), blur, submit, toast, async (h) => { window.location.hash = "#registru/reg-acte/act-035/jurnal"; await h.find("#reg-panel .e-permits-dosar-profil__section, #reg-panel .e-permits-empty"); await h.wait(600); }))
    };
  }

  function crqDemoStates() {
    const ADMIN = "ansp-central-admin", SPEC = "ansp-specialist-chisinau", SUP = "ansp-supervisor-chisinau", DIR = "ansp-director-chisinau";
    const LIST = "[data-registry-kind='reg-dosare'] tr[data-workplace-row], [data-registry-kind='reg-dosare'] .e-permits-empty";
    const CARD = "#reg-panel .e-permits-dosar-profil__section, #reg-panel .e-permits-empty";
    const DENIED = "[data-reg-page]:not([hidden]) .e-permits-empty";
    const PROFILE = ".e-permits-trajectory, .e-permits-dosar-profil__section";
    const MODAL = "#case-action-modal.is-active";
    const R_NEW = "D-2026-004707", R_PEND = "D-2026-004719", R_AUTO = "D-2026-004734", R_REJ = "D-2026-004713", R_APPEAL = "D-2026-004704";
    const S_NEW = "D-2026-004559", S_PEND = "D-2026-004566", S_DONE = "D-2026-004561", ELIB = "D-2026-004704", ARCH = "D-2026-004746", OUT = "D-2026-004717";
    const T_REOPEN = "S-2026-000412", T_AUTO = "S-2026-000415", T_STRIKE = "S-2026-000409";
    const reg = (as, run, params) => ({ flow: "back-office", as, hash: "#reg-dosare", params, ready: LIST, run });
    const card = (id, tab, as, run, params) => ({ flow: "back-office", as, hash: `#registru/reg-dosare/${id}/${tab}`, params, ready: CARD, run });
    const tasks = (as, run, params) => ({ flow: "back-office", as, hash: "#sarcini", params, ready: "[data-registry-kind='sarcini'] tr[data-workplace-row], [data-registry-kind='sarcini'] .e-permits-empty", run });
    const search = async (h, id) => { await h.fill("[data-workplace-search]", id); await h.wait(300); };
    const rowMenu = (id) => async (h) => { await search(h, id); await h.click(`tr[data-workplace-row="${id}"] [data-stack-menu-trigger]`); await h.wait(200); };
    const act = (id, key) => async (h) => { await rowMenu(id)(h); await h.click(`[data-reg-action="${key}"][data-reg-row="${id}"]`); await h.find(`${MODAL} [data-crq-submit]`); await h.wait(250); };
    const fillReason = (sel, text) => async (h) => { await h.fill(sel, text, { leave: false }); };
    const REOPEN_WHY = "Eroare materială în decizie: suprafața încăperilor a fost preluată greșit din cerere (48 m² în loc de 84 m²).";
    const STRIKE_WHY = "Dosar depus din eroare, dublură a dosarului D-2026-004566 (aceeași cerere, înregistrată de două ori la ghișeu).";
    const submitted = (id, key, why) => async (h) => { await act(id, key)(h); await fillReason("#crq-reason", why)(h); await h.click(`${MODAL} [data-crq-submit]`); await h.find(".toast"); await h.wait(300); };
    const toCard = (id, tab) => async (h) => { window.location.hash = `#registru/reg-dosare/${id}/${tab}`; await h.find(CARD); await h.wait(700); };
    /* a task: the row of „Sarcinile mele” opens its dialog */
    const task = (id) => async (h) => { await h.click(`tr[data-workplace-row="${id}"]`); await h.find(`${MODAL} [data-crq-confirm]`); await h.wait(250); };
    const tab = (id) => async (h) => { await h.click(`[data-workplace-tab="${id}"]`); await h.wait(300); };
    const confirmOpen = (id) => async (h) => { await task(id)(h); await h.click(`${MODAL} [data-crq-confirm]`); await h.find(`${MODAL} [data-crq-confirm-final]`); await h.wait(250); };
    const confirmed = (id) => async (h) => { await confirmOpen(id)(h); await h.click(`${MODAL} [data-crq-confirm-final]`); await h.find(".toast"); await h.wait(300); };
    const rejectOpen = (id) => async (h) => { await task(id)(h); await h.click(`${MODAL} [data-crq-reject]`); await h.find(`${MODAL} #crq-reject-reason`); await h.wait(250); };
    const rejected = (id, why) => async (h) => { await rejectOpen(id)(h); await fillReason("#crq-reject-reason", why)(h); await h.click(`${MODAL} [data-crq-reject-final]`); await h.find(".toast"); await h.wait(300); };
    const openCase = (id) => async (h) => { await task(id)(h); await h.click(`${MODAL} [data-crq-open-case]`); await h.find(PROFILE); await h.wait(600); };
    const toProfile = (id) => async (h) => { if (!document.querySelector("[data-registry-kind='sarcini']")) { window.location.hash = "#sarcini"; await h.wait(900); } window.location.hash = `#dosar/${id}/general`; await h.find(PROFILE); await h.wait(700); };
    const then = (...steps) => async (h) => { for (const step of steps) await step(h); };
    /* the journal tab needs „Audit.Journal.View” (not the supervisor's): the Administrator central (implicit confirmation
       permission, no „Sarcinile mele” item) opens the task by its address */
    const adminTask = (id, run) => ({ flow: "back-office", as: ADMIN, hash: `#sarcina/${id}`, ready: `${MODAL} [data-crq-confirm]`, run });
    return {
      /* US-411 Solicitarea redeschiderii — ⋮ only on a finished dossier (AC-03), not with an appeal (AC-04), archived (AC-05),
         nor with a reopen „În confirmare” (AC-06); a rejected one can be asked again */
      "red-01": reg(ADMIN, rowMenu(R_NEW)),
      "red-01a": reg(ADMIN, rowMenu(S_NEW)),
      "red-01b": reg(ADMIN, rowMenu(R_APPEAL), { ["red-contestatie"]: R_APPEAL }),
      "red-01c": reg(ADMIN, rowMenu(ARCH)),
      "red-01d": reg(ADMIN, rowMenu(R_PEND)),
      "red-01e": reg(ADMIN, rowMenu(R_REJ)),
      /* the dialog (AC-07), the required reason (AC-08), filled, Anulează (AC-09), sent (AC-10), the card (AC-11 / AC-12 task) and the journal (AC-13) */
      "red-02": reg(ADMIN, act(R_NEW, "reopen")),
      "red-02a": reg(ADMIN, async (h) => { await act(R_NEW, "reopen")(h); await h.click(`${MODAL} [data-crq-submit]`); await h.wait(300); }),
      "red-02b": reg(ADMIN, async (h) => { await act(R_NEW, "reopen")(h); await fillReason("#crq-reason", REOPEN_WHY)(h); }),
      "red-02c": reg(ADMIN, async (h) => { await act(R_NEW, "reopen")(h); await h.click(`${MODAL} [data-case-close]`); await h.wait(400); await rowMenu(R_NEW)(h); }),
      "red-03": reg(ADMIN, submitted(R_NEW, "reopen", REOPEN_WHY)),
      "red-03a": reg(ADMIN, then(submitted(R_NEW, "reopen", REOPEN_WHY), toCard(R_NEW, "detalii"))),
      "red-03b": reg(ADMIN, then(submitted(R_NEW, "reopen", REOPEN_WHY), toCard(R_NEW, "jurnal"))),
      /* status-profile-v1: the dossier PROFILE while the reopen is „În confirmare” (statut unchanged „Eliberat” — US-411) */
      "red-03c": reg(SUP, then(submitted(R_NEW, "reopen", REOPEN_WHY), toProfile(R_NEW))),
      /* AC-01 / AC-02: the director has no „Redeschide”; the direct call without the right / outside the perimeter = „Acces interzis”;
         with the right the direct call opens the dialog */
      "red-04": reg(DIR, rowMenu(R_NEW)),
      "red-04a": { flow: "back-office", as: DIR, hash: `#registru/reg-dosare/${R_NEW}/redeschidere`, ready: DENIED },
      "red-04b": { flow: "back-office", as: SPEC, hash: `#registru/reg-dosare/${OUT}/redeschidere`, ready: DENIED },
      "red-04c": { flow: "back-office", as: SPEC, hash: `#registru/reg-dosare/${R_NEW}/redeschidere`, ready: `${MODAL} [data-crq-submit]` },
      /* US-412 Confirmarea redeschiderii — „Sarcinile mele” of the Supervizor (AC-02) / Director, the task (AC-03), SIA GEAP's
         reopen at an approved appeal (AC-04), the dossier from the task (AC-05) */
      "red-05": tasks(SUP),
      "red-05a": tasks(SUP, tab("redeschidere")),
      "red-05b": tasks(SUP, task(T_REOPEN)),
      "red-05c": tasks(SUP, task(T_AUTO)),
      "red-05d": tasks(SUP, openCase(T_REOPEN)),
      "red-05e": tasks(DIR),
      "red-05f": tasks(SUP, async (h) => { await h.click("[data-workplace-filter-toggle], .e-permits-workplace__advanced"); await h.wait(500); }),
      /* confirm (AC-06), Anulează keeps it (AC-07), confirmed (AC-08 / AC-09 / AC-10 / AC-13 / AC-14), act „Redeschis” (AC-11), journal (AC-20) */
      "red-06": tasks(SUP, confirmOpen(T_REOPEN)),
      "red-06a": tasks(SUP, async (h) => { await confirmOpen(T_REOPEN)(h); await h.click(`${MODAL} [data-case-close]`); await h.wait(400); }),
      "red-06b": tasks(SUP, confirmed(T_REOPEN)),
      "red-06c": tasks(SUP, then(confirmed(T_REOPEN), toProfile(R_PEND))),
      "red-06d": tasks(SUP, then(confirmed(T_REOPEN), toCard(R_PEND, "detalii"))),
      "red-06e": adminTask(T_REOPEN, then(async (h) => { await h.click(`${MODAL} [data-crq-confirm]`); await h.click(`${MODAL} [data-crq-confirm-final]`); await h.find(".toast"); }, toCard(R_PEND, "jurnal"))),
      "red-06f": tasks(SUP, then(confirmed(T_REOPEN), async (h) => { window.location.hash = "#reg-acte"; await h.find("[data-registry-kind='reg-acte'] tr[data-workplace-row]"); await h.wait(500); await search(h, "AUT-2026-004719"); })),
      /* reject: the dialog, the required „Motivul respingerii” (AC-17), rejected = the dossier stays „Eliberat” (AC-18) */
      "red-07": tasks(SUP, rejectOpen(T_REOPEN)),
      "red-07a": tasks(SUP, async (h) => { await rejectOpen(T_REOPEN)(h); await h.click(`${MODAL} [data-crq-reject-final]`); await h.wait(300); }),
      "red-07b": tasks(SUP, rejected(T_REOPEN, "Eroarea se corectează prin reperfectarea actului; redeschiderea nu este necesară.")),
      "red-07d": tasks(SUP, then(rejected(T_REOPEN, "Eroarea se corectează prin reperfectarea actului; redeschiderea nu este necesară."), toProfile(R_PEND))),
      "red-07c": tasks(SUP, then(rejected(T_REOPEN, "Eroarea se corectează prin reperfectarea actului; redeschiderea nu este necesară."), toCard(R_PEND, "detalii"))),
      /* AC-19: an appeal arrived meanwhile → „Dosarul nu mai poate fi redeschis.” */
      "red-08": tasks(SUP, async (h) => { await confirmOpen(T_REOPEN)(h); await h.click(`${MODAL} [data-crq-confirm-final]`); await h.find(".toast"); await h.wait(300); }, { ["red-contestatie"]: R_PEND }),
      /* AC-01: the specialist has no confirmation tasks; the task opened directly = „Acces interzis” */
      "red-09": tasks(SPEC),
      "red-09a": { flow: "back-office", as: SPEC, hash: `#sarcina/${T_REOPEN}`, ready: DENIED },

      /* US-409 Solicitarea radierii — ⋮ in any status but „Eliberat” (AC-03), not archived (AC-04), not struck (AC-05, the row
         shows „Dosar radiat”), not with a strike „În confirmare” (AC-06) */
      "rad-01": reg(ADMIN, rowMenu(S_NEW)),
      "rad-01a": reg(ADMIN, rowMenu(ELIB)),
      "rad-01b": reg(ADMIN, rowMenu(ARCH)),
      "rad-01c": reg(ADMIN, rowMenu(S_DONE)),
      "rad-01d": reg(ADMIN, rowMenu(S_PEND)),
      "rad-02": reg(ADMIN, act(S_NEW, "strike")),
      "rad-02a": reg(ADMIN, async (h) => { await act(S_NEW, "strike")(h); await h.click(`${MODAL} [data-crq-submit]`); await h.wait(300); }),
      "rad-02b": reg(ADMIN, async (h) => { await act(S_NEW, "strike")(h); await fillReason("#crq-reason", STRIKE_WHY)(h); }),
      "rad-02c": reg(ADMIN, async (h) => { await act(S_NEW, "strike")(h); await h.click(`${MODAL} [data-case-close]`); await h.wait(400); await rowMenu(S_NEW)(h); }),
      "rad-03": reg(ADMIN, submitted(S_NEW, "strike", STRIKE_WHY)),
      "rad-03a": reg(ADMIN, then(submitted(S_NEW, "strike", STRIKE_WHY), toCard(S_NEW, "detalii"))),
      "rad-03b": reg(ADMIN, then(submitted(S_NEW, "strike", STRIKE_WHY), toCard(S_NEW, "jurnal"))),
      "rad-03c": reg(SUP, then(submitted(S_NEW, "strike", STRIKE_WHY), toProfile(S_NEW))),
      "rad-04": reg(DIR, rowMenu(S_NEW)),
      "rad-04a": { flow: "back-office", as: DIR, hash: `#registru/reg-dosare/${S_NEW}/radiere`, ready: DENIED },
      "rad-04b": { flow: "back-office", as: SPEC, hash: `#registru/reg-dosare/${OUT}/radiere`, ready: DENIED },
      /* US-410 Confirmarea radierii — the tab (AC-02), the task (AC-03), the dossier (AC-04), confirm (AC-05), Anulează (AC-06),
         confirmed (AC-07 / AC-17), the register row (AC-10 / AC-11), the card (AC-08 / AC-09 / AC-12 / AC-13 / AC-14), journal
         (AC-18), the profile (AC-09) */
      "rad-05": tasks(SUP, tab("radiere")),
      "rad-05a": tasks(SUP, task(T_STRIKE)),
      "rad-05b": tasks(SUP, openCase(T_STRIKE)),
      "rad-06": tasks(SUP, confirmOpen(T_STRIKE)),
      "rad-06a": tasks(SUP, async (h) => { await confirmOpen(T_STRIKE)(h); await h.click(`${MODAL} [data-case-close]`); await h.wait(400); await tab("radiere")(h); }),
      "rad-06b": tasks(SUP, confirmed(T_STRIKE)),
      "rad-06c": tasks(SUP, then(confirmed(T_STRIKE), async (h) => { window.location.hash = "#reg-dosare"; await h.find(LIST); await h.wait(500); await search(h, S_PEND); })),
      "rad-06d": tasks(SUP, then(confirmed(T_STRIKE), toCard(S_PEND, "detalii"))),
      "rad-06e": adminTask(T_STRIKE, then(async (h) => { await h.click(`${MODAL} [data-crq-confirm]`); await h.click(`${MODAL} [data-crq-confirm-final]`); await h.find(".toast"); }, toCard(S_PEND, "jurnal"))),
      "rad-06f": tasks(SUP, then(confirmed(T_STRIKE), toProfile(S_PEND))),
      /* reject: the dialog, the required reason (AC-15), rejected = no marker (AC-16) */
      "rad-07": tasks(SUP, rejectOpen(T_STRIKE)),
      "rad-07a": tasks(SUP, async (h) => { await rejectOpen(T_STRIKE)(h); await h.click(`${MODAL} [data-crq-reject-final]`); await h.wait(300); }),
      "rad-07b": tasks(SUP, then(rejected(T_STRIKE, "Dosarul nu este o dublură: cererile diferă prin adresa obiectului."), toCard(S_PEND, "detalii"))),
      /* AC-01: without the confirmation permission (specialist, director) the task opened directly = „Acces interzis” */
      "rad-08": { flow: "back-office", as: SPEC, hash: `#sarcina/${T_STRIKE}`, ready: DENIED },
      "rad-08a": { flow: "back-office", as: DIR, hash: `#sarcina/${T_STRIKE}`, ready: DENIED }
    };
  }

  function regDemoStates() {
    const ADMIN = "ansp-central-admin", LOCAL = "ansp-local-admin", SPEC = "ansp-specialist-chisinau", SUP = "ansp-supervisor-chisinau";
    const ANTA = "anta-specialist-chisinau", GHISEU = "ansp-ghiseu-chisinau";
    const LIST = (kind) => `[data-registry-kind='${kind}'] tr[data-workplace-row], [data-registry-kind='${kind}'] .e-permits-empty`;
    const CARD = "#reg-panel .e-permits-dosar-profil__section, #reg-panel .e-permits-empty";
    const reg = (kind, as = ADMIN, run, params) => ({ flow: "back-office", as, hash: `#${kind}`, params, ready: LIST(kind), run });
    const card = (kind, id, tab = "detalii", as = ADMIN, run, params) => ({ flow: "back-office", as, hash: `#registru/${kind}/${id}/${tab}`, params, ready: CARD, run });
    const page = (hash, as = ADMIN, run, params) => ({ flow: "back-office", as, hash, params, ready: "[data-reg-page]:not([hidden]) .e-permits-stack__item, [data-reg-page]:not([hidden]) .e-permits-empty", run });
    /* a row's ⋮: search its number first (it may be on another page), then open the menu */
    const rowMenu = (id) => async (h) => {
      await h.fill("[data-workplace-search]", id); await h.wait(300);
      await h.click(`tr[data-workplace-row="${id}"] [data-stack-menu-trigger]`); await h.wait(200);
    };
    const act = (id, key) => async (h) => { await rowMenu(id)(h); await h.click(`[data-reg-action="${key}"][data-reg-row="${id}"]`); await h.wait(400); };
    /* the record card's header ⋮ */
    const cardAct = (id, key) => async (h) => {
      await h.click(".e-permits-page-header [data-stack-menu-trigger]"); await h.wait(200);
      await h.click(`[data-reg-action="${key}"][data-reg-row="${id}"]`); await h.wait(400);
    };
    /* facet filters applied the way the shell keeps them (sessionStorage per register), then the register redrawn */
    const filtered = (kind, applied) => async (h) => {
      window.GEAPShellApi.setRegistryFilters(kind, applied);
      /* the side menu is hidden on phones: click the item itself (same handler) */
      document.querySelector(`[data-nav-item][data-nav-id="${kind}"]`).click(); await h.wait(600);
    };
    const fillReason = (sel, text) => async (h) => { await h.fill(sel, text, { leave: false }); };
    const ELIBERAT = "D-2026-004704", EXAM = "D-2026-004498", RESPINS = "D-2026-004726";
    const anonymize = async (h) => {
      await cardAct(ELIBERAT, "anonymize")(h);
      await fillReason("#fo-reg-anon-reason", "Cererea nr. 112 din 20 octombrie 2026 a solicitantului")(h);
      await h.click("[data-reg-confirm]"); await h.wait(600);
    };
    const pushOpen = (id) => cardAct(id, "push");
    const pushFill = async (h) => {
      await h.click('input[name="reg-push-step"][value="semnare"]');
      await h.fill("#fo-reg-push-reason", "Pasul automat de emitere a eșuat; dosarul revine la semnare.", { leave: false });
    };
    /* „Înregistrează retragerea cererii” (rtr-v1, US-422 97587): sanitară = motiv obligatoriu (VIS in examination,
       SIGN „Spre semnare” = blocked), alcool = until the examination starts / motiv opțional (OPT filed, PAST in
       examination = hidden); the dialog empty / errors / non-PDF / filled, done (Detalii · Documente · Jurnal), the
       director without the right + the direct call */
    const VIS = "D-2026-004490", SIGN = "D-2026-004640", OPT = "D-2026-004476", PAST = "D-2026-004526", DIRECTOR = "ansp-director-chisinau";
    const W_MODAL = "#case-action-modal.is-active";
    const wdOpen = (id) => act(id, "withdraw");
    const wdAttach = (name, type, size = 245760) => async (h) => {
      const input = await h.find(`${W_MODAL} [data-reg-wd-file]`);
      const dt = new DataTransfer(); dt.items.add(new File([new Uint8Array(size)], name, { type }));
      input.files = dt.files; input.dispatchEvent(new Event("change", { bubbles: true })); await h.wait(300);
    };
    const wdFill = async (h) => { await fillReason("#reg-wd-reason", "Solicitantul a renunțat la deschiderea unității (cererea nr. 418 din 10 iulie 2026, depusă la ghișeu).")(h); await wdAttach("cerere-retragere-D-2026-004490.pdf", "application/pdf")(h); };
    const wdCard = (tab) => async (h) => { await wdOpen(VIS)(h); await wdFill(h); await h.click(`${W_MODAL} [data-reg-confirm]`); await h.wait(600); window.location.hash = `#registru/reg-dosare/${VIS}/${tab}`; await h.find(CARD); await h.wait(700); };
    return {
      "rtr-10": reg("reg-dosare", ADMIN, rowMenu(VIS)),
      "rtr-10a": reg("reg-dosare", ADMIN, async (h) => { await rowMenu(SIGN)(h); await h.hover(`[data-reg-action="withdraw"][data-reg-row="${SIGN}"]`); }),
      "rtr-10b": reg("reg-dosare", ADMIN, rowMenu(VIS), { ["rtr-continuare"]: VIS }),
      "rtr-10c": reg("reg-dosare", ADMIN, rowMenu(PAST)),
      "rtr-11": reg("reg-dosare", ADMIN, wdOpen(VIS)),
      "rtr-11a": reg("reg-dosare", ADMIN, async (h) => { await wdOpen(VIS)(h); await h.click(`${W_MODAL} [data-reg-confirm]`); await h.wait(300); }),
      "rtr-11b": reg("reg-dosare", ADMIN, async (h) => { await wdOpen(VIS)(h); await wdAttach("cerere-retragere.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document")(h); }),
      "rtr-11c": reg("reg-dosare", ADMIN, async (h) => { await wdOpen(VIS)(h); await wdFill(h); }),
      "rtr-11d": reg("reg-dosare", ADMIN, wdOpen(OPT)),
      "rtr-11e": reg("reg-dosare", ADMIN, wdOpen(VIS), { ["rtr-motiv"]: "exclus" }),
      "rtr-12": reg("reg-dosare", ADMIN, wdCard("detalii")),
      "rtr-12a": reg("reg-dosare", ADMIN, wdCard("documente")),
      "rtr-12b": reg("reg-dosare", ADMIN, wdCard("jurnal")),
      /* rtr-profile-v1: the BO dossier PROFILE of the withdrawn dossier (statut „Retras”, trajectory closed as withdrawn) */
      "rtr-12d": reg("reg-dosare", "ansp-supervisor-chisinau", async (h) => { await wdOpen(VIS)(h); await wdFill(h); await h.click(`${W_MODAL} [data-reg-confirm]`); await h.wait(600); window.location.hash = "#sarcini"; await h.wait(900); window.location.hash = `#dosar/${VIS}/general`; await h.find(".e-permits-trajectory, .e-permits-dosar-profil__section"); await h.wait(700); }),
      "rtr-12c": reg("reg-dosare", ADMIN, async (h) => { await wdOpen(VIS)(h); await wdFill(h); await h.click(`${W_MODAL} [data-reg-confirm]`); await h.wait(500); await h.fill("[data-workplace-search]", VIS); await h.wait(400); }),
      "rtr-13": reg("reg-dosare", DIRECTOR, rowMenu(VIS)),
      "rtr-13a": reg("reg-dosare", DIRECTOR, async (h) => { window.location.hash = `#registru/reg-dosare/${VIS}/retragere`; await h.find("[data-reg-page]:not([hidden]) .e-permits-empty"); await h.wait(300); }),
      "rtr-14": card("reg-dosare", VIS, "detalii", ADMIN, async (h) => { await h.click(".e-permits-page-header [data-stack-menu-trigger]"); await h.wait(250); }),
      /* catalog „Toate registrele” (Feature 91139 § UX): icon, name, category, perimeter count, description; Solicitanți „În curând” */
      "reg-01": page("#registre"),
      "reg-01a": page("#registre", SPEC),
      "reg-01b": page("#registre", LOCAL),
      /* registers-30-v1 (30 registers, user decision 2026-10-31): menu = ONE item „Registre” (active inside every register);
         catalog = search + library tabs per object (Toate grouped by object, sorted by „Poziția în listă”); header switcher */
      "reg-01c": page("#registre", ADMIN, async (h) => { await h.fill("[data-reg-cat-search]", "ANSA", { leave: false }); await h.wait(200); }),
      "reg-01d": page("#registre", ADMIN, async (h) => { await h.click('[data-reg-cat-tab="Permit"]'); }),
      /* Registru Dosare (US-194): admin — every ANSP dossier, ⋮ with the configured actions */
      "reg-02": reg("reg-dosare"),
      "reg-02a": reg("reg-dosare", SPEC),
      "reg-02b": reg("reg-dosare", ADMIN, filtered("reg-dosare", { statut: ["Eliberat", "Respins"] })),
      "reg-02c": reg("reg-dosare", ADMIN, rowMenu(ELIBERAT)),
      "reg-02d": reg("reg-dosare", ADMIN, async (h) => { await h.fill("[data-workplace-search]", "zzz"); await h.wait(400); }),
      "reg-02e": reg("reg-dosare", ANTA),
      "reg-02f": reg("reg-dosare", SPEC, rowMenu("D-2026-004566")),
      /* Registrul actelor permisive (US-196) */
      "reg-03": reg("reg-acte"),
      "reg-03e": reg("reg-acte", ADMIN, async (h) => { await h.fill("[data-workplace-search]", "zzz", { leave: false }); await h.wait(400); }),
      "reg-03a": reg("reg-acte", ANTA),
      "reg-03b": reg("reg-acte", ADMIN, async (h) => { await h.hover("[data-workplace-export]"); }),
      /* back-arrow-v1: the arrow left of the register title = „Înapoi la Registre” (hovered; click → the catalog) */
      "reg-03b2": reg("reg-acte", ADMIN, async (h) => { await h.hover("[data-reg-back]"); }),
      "reg-03c": reg("reg-acte", ADMIN, async (h) => { await filtered("reg-acte", { status: ["Suspendat", "Retras", "Anulat"] })(h); await h.click("[data-workplace-export]"); }),
      "reg-03d": reg("reg-acte", SPEC),
      /* Registru note de plată (US-197) */
      "reg-04": reg("reg-note"),
      "reg-04a": reg("reg-note", SPEC),
      "reg-04b": reg("reg-note", ADMIN, filtered("reg-note", { statutNota: ["Parțial achitată", "Neachitată", "Expirată"] })),
      /* Registru Avize (US-198): no actions configured → no ⋮ (AC-07) */
      "reg-05": reg("reg-avize"),
      "reg-05a": reg("reg-avize", SPEC),
      /* record cards (US-196 AC-07, US-197 AC-05, US-273) */
      "reg-06": card("reg-acte", "act-045"),
      "reg-06a": card("reg-acte", "act-002", "versiuni"),
      "reg-06b": card("reg-acte", "act-045", "jurnal"),
      "reg-06c": card("reg-acte", "act-045", "jurnal", ADMIN, async (h) => { await h.click("[data-reg-ev-open] .e-permits-timeline__link"); }),
      /* US-153 (act journal): 01 default (views hidden) · 02 „Arată vizualizările” on · 03 „Comentarii” chip · 04 event detail ·
         05 no events (?jurnal=gol) · 06 load error (?jurnal=eroare) · 07 no journal permission + direct URL → „Acces interzis” */
      "reg-153-01": card("reg-acte", "act-045", "jurnal"),
      "reg-153-02": card("reg-acte", "act-045", "jurnal", ADMIN, async (h) => { await h.click("[data-reg-ev-views]"); await h.wait(200); }),
      "reg-153-03": card("reg-acte", "act-045", "jurnal", ADMIN, async (h) => { await h.click('[data-reg-ev-filter="comentariu"]'); await h.wait(200); }),
      "reg-153-04": card("reg-acte", "act-045", "jurnal", ADMIN, async (h) => { await h.click("[data-reg-ev-open] .e-permits-timeline__link"); await h.find("#case-action-modal.is-active"); }),
      "reg-153-05": card("reg-acte", "act-045", "jurnal", ADMIN, undefined, { jurnal: "gol" }),
      "reg-153-06": card("reg-acte", "act-045", "jurnal", ADMIN, undefined, { jurnal: "eroare" }),
      "reg-153-07": card("reg-acte", "act-045", "jurnal", SPEC),
      "reg-06d": card("reg-acte", "act-005", "detalii", SPEC),
      "reg-07": card("reg-note", "np-032"),
      "reg-07a": card("reg-note", "np-023"),
      "reg-07b": card("reg-note", "np-032", "jurnal"),
      "reg-08": card("reg-avize", "av-022"),
      "reg-08a": card("reg-avize", "av-001", "jurnal"),
      "reg-09": card("reg-dosare", ELIBERAT),
      "reg-09a": card("reg-dosare", ELIBERAT, "jurnal"),
      "reg-09b": card("reg-dosare", ELIBERAT, "jurnal", ADMIN, async (h) => { await h.click('[data-reg-ev-filter="modificare"]'); await h.fill("[data-reg-ev-search]", "telefon", { leave: false }); }),
      /* US-195 Push Case — the drawer, filled, refused (concurrent), done */
      "reg-10": card("reg-dosare", EXAM, "detalii", ADMIN, pushOpen(EXAM)),
      "reg-10a": card("reg-dosare", EXAM, "detalii", ADMIN, async (h) => { await pushOpen(EXAM)(h); await pushFill(h); await h.click('[data-reg-push-block="sub"]'); await h.click('[data-reg-push-block="term"]'); await h.scroll("[data-reg-push] .drawer__footer"); }),
      "reg-10b": card("reg-dosare", EXAM, "detalii", ADMIN, async (h) => { await pushOpen(EXAM)(h); await pushFill(h); await h.click("[data-reg-push-submit]"); }, { concurent: "1" }),
      "reg-10c": card("reg-dosare", EXAM, "detalii", ADMIN, async (h) => { await pushOpen(EXAM)(h); await pushFill(h); await h.click("[data-reg-push-submit]"); await h.wait(500); }),
      "reg-10d": card("reg-dosare", RESPINS, "detalii", ADMIN, async (h) => { await pushOpen(RESPINS)(h); await h.click('input[name="reg-push-step"][value="examinare"]'); await h.fill("#fo-reg-push-reason", "Respins din eroare: documentul lipsă era în dosar.", { leave: false }); await h.click("[data-reg-push-submit]"); await h.wait(500); }),
      /* Arhivare — confirm with reason; refused when the dossier changed meanwhile (US-194 AC-11/12) */
      "reg-11": reg("reg-dosare", ADMIN, act(ELIBERAT, "archive")),
      "reg-11a": reg("reg-dosare", ADMIN, async (h) => { await act(ELIBERAT, "archive")(h); await fillReason("#fo-reg-archive-reason", "Termenul de păstrare activă a expirat")(h); await h.click("[data-reg-confirm]"); await h.wait(500); }, { modificat: ELIBERAT }),
      "reg-11b": reg("reg-dosare", ADMIN, async (h) => { await act(ELIBERAT, "archive")(h); await h.click("[data-reg-confirm]"); }),
      /* Radiere dosar */
      "reg-12": reg("reg-dosare", ADMIN, act(EXAM, "strike")),
      /* Anonimizare (US-277): the confirm, then the card, the redacted journal and one redacted event */
      "reg-13": card("reg-dosare", ELIBERAT, "detalii", ADMIN, cardAct(ELIBERAT, "anonymize")),
      "reg-13a": card("reg-dosare", ELIBERAT, "detalii", ADMIN, anonymize),
      "reg-13b": card("reg-dosare", ELIBERAT, "detalii", ADMIN, async (h) => { await anonymize(h); await h.click('[data-reg-tab="jurnal"]'); }),
      "reg-13c": card("reg-dosare", ELIBERAT, "detalii", ADMIN, async (h) => { await anonymize(h); await h.click('[data-reg-tab="jurnal"]'); await h.click("[data-reg-ev-open] .e-permits-timeline__link", "Depunere dosar"); }),
      /* aud-263-v1 + US-277: after the anonymisation a personal change reads „‹redactat›” (neutral Small tag + note) */
      "aud-263-07": card("reg-dosare", ELIBERAT, "detalii", ADMIN, async (h) => { await anonymize(h); await h.click('[data-reg-tab="jurnal"]'); await h.click("[data-reg-ev-open] .e-permits-timeline__link", "Actualizare date de contact"); (await h.find("#case-action-modal .e-permits-audit-changes")).scrollIntoView({ block: "start" }); await h.wait(200); }),
      "aud-263-07a": card("reg-dosare", ELIBERAT, "jurnal", ADMIN, async (h) => { await h.click("[data-reg-ev-open] .e-permits-timeline__link", "Actualizare date de contact"); (await h.find("#case-action-modal .e-permits-audit-changes")).scrollIntoView({ block: "start" }); await h.wait(200); }),
      "reg-13d": reg("reg-dosare", ADMIN, async (h) => { await h.hash(`#registru/reg-dosare/${ELIBERAT}/detalii`); await anonymize(h); await h.click("[data-dosar-profil-crumb-back]"); await h.fill("[data-workplace-search]", ELIBERAT); }),
      /* no access: Specialist ghișeu has no „Registre”; Administrator local has no Registru Dosare grant (AC-01) */
      "reg-14": { flow: "back-office", as: GHISEU, hash: "#reg-acte", ready: "[data-reg-page]:not([hidden]) .e-permits-empty" },
      "reg-14a": { flow: "back-office", as: LOCAL, hash: "#reg-dosare", ready: "[data-reg-page]:not([hidden]) .e-permits-empty" },
      /* a source field gone (?lipsa=actor): the column is simply absent (AC-08) */
      "reg-15": reg("reg-dosare", ADMIN, null, { lipsa: "actor" }),
      /* empty source (?registre=gol) */
      "reg-16": reg("reg-acte", ADMIN, null, { registre: "gol" }),
      "reg-16a": reg("reg-acte", SUP),

      /* US-317 „Vizualizarea detaliilor actului” (Feature 96367): the act card — title «Act: <nr>», the 6 tabs of the model
         (Date generale default), «Închide» back to the register with search / filters / sort kept, read-only; Jurnal
         evenimente only with the audit permission; no access → «Nu ai permisiunea…» (role, authority perimeter) */
      "reg-17": { flow: "back-office", as: ADMIN, hash: "#registru/reg-acte/act-045", ready: CARD },
      "reg-17a": card("reg-acte", "act-045", "specifice"),
      "reg-17b": card("reg-acte", "act-045", "dosare"),
      "reg-17c": card("reg-acte", "act-002", "plati"),
      "reg-17d": card("reg-acte", "act-045", "plati"),
      "reg-17e": card("reg-acte", "act-002", "istoria"),
      "reg-17f": card("reg-acte", "act-045", "jurnal"),
      "reg-17g": card("reg-acte", "act-002", "generale", SUP),
      "reg-17h": reg("reg-acte", ADMIN, async (h) => { await h.fill("[data-workplace-search]", "AUT-2025-002828"); await h.wait(300); await h.click('tr[data-workplace-row="act-045"] [data-stack-menu-trigger]'); await h.wait(200); }),
      "reg-17i": reg("reg-acte", ADMIN, async (h) => {
        await h.fill("[data-workplace-search]", "Termoenergia"); await h.wait(300);
        await h.click('tr[data-workplace-row="act-045"] [data-stack-menu-trigger]'); await h.wait(200);
        await h.click('[data-reg-action="open"][data-reg-row="act-045"]'); await h.wait(400);
        await h.click("[data-dosar-profil-crumb-back]"); await h.wait(400);
      }),
      "reg-17j": { flow: "back-office", as: GHISEU, hash: "#registru/reg-acte/act-045/generale", ready: "[data-reg-page]:not([hidden]) .e-permits-empty" },
      "reg-17k": { flow: "back-office", as: SPEC, hash: "#registru/reg-acte/act-006", ready: CARD },
      /* act-card-tabs-v1 (US-318…322): tab contents. reg-17 = Date generale (printed document), reg-17a = Date specifice
         grouped by the passport sections, reg-17b = Dosare (4, one active), reg-17d = Plăți (3), reg-17e = Istoria with the
         current act only (AC-10); edge states below */
      "reg-17l": card("reg-acte", "act-078", "generale"),
      /* sort-chip-v1: the Jurnal's „Sortează” chip + its open menu (same control as reg-17m) */
      "reg-17f1": card("reg-acte", "act-045", "jurnal", ADMIN, async (h) => { await h.click("[data-reg-ev-sort]"); await h.wait(300); }),
      "reg-17m": card("reg-acte", "act-045", "dosare", ADMIN, async (h) => { await h.click("[data-reg-act-sort]"); await h.wait(300); }),
      "reg-17s": card("reg-acte", "act-045", "dosare", ADMIN, async (h) => { await h.click("[data-reg-act-sort]"); await h.wait(300);
        const item = document.querySelector('#reg-act-sort-menu:not([hidden]) [data-reg-sort-key="process"]');
        if (item) item.click(); else { document.querySelector('input[name="geap-sort-sheet-key"][value="process"]')?.click(); await h.wait(100); document.querySelector(".e-permits-filter-sheet__apply")?.click(); }
        await h.wait(400); }),
      "reg-17n": card("reg-acte", "act-001", "plati"),
      "reg-17o": card("reg-acte", "act-075", "istoria"),
      "reg-17p": card("reg-acte", "act-045", "specifice", ADMIN, async (h) => { await h.click("[data-reg-act-mdocs]"); await h.wait(1400); }),
      "reg-17q": card("reg-acte", "act-002", "specifice"),
      "reg-17t": card("reg-acte", "act-045", "plati", ADMIN, async (h) => { await h.click('[data-reg-note="np-055"]'); await h.wait(500); }),
      "reg-17u": card("reg-acte", "act-075", "istoria", ADMIN, async (h) => { await h.click('[data-reg-act-data="act-074"]'); await h.wait(600); }),
      "reg-17r": card("reg-acte", "act-045", "dosare", ADMIN, async (h) => { await h.click('[data-reg-open-dossier="D-2026-006451"]'); await h.wait(900); })
    };
  }

  function modalScrollDemoStates() {
    const LOCAL = "ansp-local-admin", ADMIN = "ansp-central-admin";
    const KPI = "#dosar-detail-modal";
    const kpiAlert = (run) => ({ flow: "back-office", as: LOCAL, hash: "#kpi/kpi-t01/alerte", ready: "#kpi-panel", delay: 900,
      run: async (h) => { await h.click('#kpi-panel [data-kpi-alert="0"] .e-permits-timeline__link'); await h.find(`${KPI}.is-active`); await h.wait(300); if (run) await run(h); } });
    return {
      "modal-scroll-01": kpiAlert(),
      "modal-scroll-01a": kpiAlert(async (h) => { const body = await h.find(`${KPI}.is-active .modal-content`); body.scrollTop = body.scrollHeight; await h.wait(400); }),
      "modal-scroll-02": { flow: "back-office", as: "ansp-ghiseu-chisinau", hash: "#dosare-noi", ready: "[data-registry-kind='ghiseu'] tr[data-workplace-row]",
        run: async (h) => { await h.click("[data-workplace-export]"); await h.find("#case-action-modal.is-active"); await h.wait(300); } },
      "modal-scroll-03": { flow: "back-office", as: ADMIN, hash: `#serviciu/${SVC}/events`,
        run: async (h) => { await h.click("[data-svc-event] .e-permits-timeline__link"); await h.find(".modal-overlay.is-active .modal-content"); await h.wait(300); } }
    };
  }

  function notifDemoStates() {
    const SPEC = "ansp-specialist-chisinau";
    const OPEN = "#notif-drawer:not([hidden]) [data-notif-body] .e-permits-notif__panel";
    const notif = (run, params) => ({
      flow: "back-office", as: SPEC, params, ready: "tr[data-workplace-row], .e-permits-empty",
      run: async (h) => { await h.wait(400); await h.click(".e-permits-shell__icon-button--notification"); await h.find(OPEN); await h.wait(300); if (run) await run(h); }
    });
    return {
      "notif-01": notif(),
      "notif-02": notif(async (h) => { await h.click('[data-notif-tab="necitite"]'); }),
      "notif-03": notif(async (h) => { await h.click("[data-notif-more]"); }),
      "notif-04": notif(null, { notificari: "gol" }),
      /* notif-drawer-v2: the search under the tabs — matches (the story dossier) · no match */
      "notif-06": notif(async (h) => { await h.fill("#notif-drawer [data-notif-search]", "004575", { leave: false }); await h.wait(500); }),
      "notif-07": notif(async (h) => { await h.fill("#notif-drawer [data-notif-search]", "autorizatie xyz", { leave: false }); await h.wait(500); }),
      "notif-05": notif(async (h) => { const g = [...document.querySelectorAll("#notif-drawer .e-permits-notif__group-title")].find((el) => el.textContent === "Mai vechi"); g?.scrollIntoView({ block: "start" }); await h.wait(200); })
    };
  }

  /* Din oficiu (Feature 95769): the desk wizard in its „oficiu” mode, as the Specialist (CSP Chișinău) — the seeded drafts
     ofc-4741 (Reluare, Date titular) · ofc-4736 (Prelungire, Verificare) · ofc-4728 (Suspendare, Detalii serviciu) ·
     ofc-4719 (Retragere, Acte necesare, removed in 5 days); ofc-4710 belongs to another user (not listed) */
  function ofcDemoStates() {
    const SPEC = "ansp-specialist-chisinau";
    const READY = "#gh-start-modal.is-active .e-permits-empty, #gh-request-modal.is-active [data-gh-panel]";
    const W = "#gh-request-modal";
    const ofc = (hash, run, params, as = SPEC) => ({ flow: "back-office", as, hash, params, ready: READY, run: async (h) => { await h.wait(300); if (run) await run(h); } });
    const ofcList = (run, params, as = SPEC) => ({ flow: "back-office", as, hash: "#office", params, ready: "[data-registry-kind='oficiu'] tr[data-workplace-row], [data-registry-kind='oficiu'] .e-permits-empty", run });
    const seq = (...steps) => async (h) => { for (const step of steps) await step(h); };
    const next = async (h) => { await h.click(`${W} [data-gh-next]`); await h.wait(500); };
    const at = (step) => async (h) => { await h.find(`${W}.is-active [data-gh-panel="${step}"]`); await h.wait(300); };
    /* „Nou” on the list → the act search; an act's ⋮ → a post-process starts the draft at „Date titular” */
    const nou = async (h) => { await h.click('[data-workplace-add-product="ofc-new"]'); await at("intent")(h); };
    /* search-first (ofc-search-first-v1): an act is on screen only after a search — reveal it by a word of its name */
    const ACT_Q = { "act-izvoras": "Izvoraș", "act-ofc-gustul": "ASF-2025-03318", "act-ofc-biogel": "BioClean Gel" };
    const reveal = (id) => async (h) => { if (!document.querySelector(`${W} [data-fo-intent-act="${id}"]`)) await search(ACT_Q[id] || id)(h); };
    const actMenu = (id) => async (h) => { await reveal(id)(h); await h.click(`${W} [data-fo-intent-act="${id}"] [data-fo-intent-trigger]`); await h.wait(250); };
    /* oficiu-v3 (US-242 AC-11): ⋮ › a post-process asks „Inițiezi <tip>?” (ask); „Inițiază” creates the draft (choose) */
    /* start-dialog-v1 (2026-10-29): the shared „Before you start” dialog (#start-dialog) replaces „Inițiezi <tip>?” */
    const ask = (id, type) => seq(actMenu(id), async (h) => { await actMenuPick(`[data-fo-intent-act="${id}"] [data-fo-intent-postprocess="${type}"]`)(h); await h.find("#start-dialog.is-active [data-start-dialog-start]"); await h.wait(300); });
    const choose = (id, type) => seq(ask(id, type), async (h) => { await h.click("#start-dialog.is-active [data-start-dialog-start]"); }, at("identificare"));
    const save = async (h) => { await h.click(`${W} [data-gh-save]`); await h.wait(400); };
    const typed = (q) => async (h) => { await h.fill("#gh-ofc-q", q, { leave: false }); await h.wait(300); };
    const search = (q) => async (h) => { await typed(q)(h); await h.click("#gh-ofc-q ~ .btn-group .btn-search:not([disabled])"); await h.wait(1000); };
    const more = async (h) => { await h.click("[data-gh-ofc-more]"); await h.wait(400); };
    const service = (text) => async (h) => { await h.click("#fo-gh-ofc-service"); await h.click("#fo-gh-ofc-service-list .e-permits-fo-select__option", text); await h.wait(700); };
    /* results wait = debounce 300 + simulated load 400; ofc-02d freezes the load (?latency=freeze) to show the skeleton */
    /* a real file into the decision's boxed PDF field: the FO document modal, „Încarcă” tab */
    const upload = (name, size = 480000) => async (h) => {
      await h.click(`${W} [data-gh-ofc-pdf] [data-fo-open-doc-modal]`); await h.wait(300);
      const tab = document.querySelector('[data-fo-doc-tab="upload"]');
      if (tab && !tab.closest("[hidden]")) { tab.click(); await h.wait(300); }
      const input = document.querySelector("[data-fo-doc-file-input]");
      const files = new DataTransfer();
      files.items.add(new File([new Uint8Array(size)], name, { type: name.endsWith(".pdf") ? "application/pdf" : "application/octet-stream" }));
      input.files = files.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      await h.wait(200); await h.click("[data-fo-doc-modal-submit]:not(:disabled)"); await h.wait(500);
      await h.scroll(`${W} [data-gh-ofc-pdf]`);
    };
    const headerMenu = async (h) => { await h.click(`${W} .e-permits-gh-sheet__actions [data-stack-menu-trigger]`); await h.wait(250); };
    /* the stepper is hidden on phones: dispatch the row's click directly */
    const stepRow = (stepId) => async (h) => {
      const index = window.GEAPGhiseu.steps.indexOf(stepId);
      document.querySelector(`${W} [data-gh-step="${index}"] [data-gh-goto]`)?.click();
      await at(stepId)(h);
    };
    const submitDraft = seq(next, at("livrare"), next, at("confirmare"), async (h) => { await h.click(`${W} [data-gh-submit]`); await h.wait(600); });
    return {
      /* US-249 — the list: the user's own drafts (AC-04), columns AC-02, removal date + notification (AC-03) */
      "ofc-01": ofcList(),
      "ofc-01a": ofcList(async (h) => { await h.fill("[data-workplace-search]", "zzz"); await h.wait(500); }),
      "ofc-01b": ofcList(null, { gol: "1" }),
      "ofc-01c": ofcList(async (h) => { await h.click("[data-workplace-filter-toggle]"); }),
      "ofc-01d": ofcList(async (h) => { await h.click("[data-workplace-export]"); await h.find("#case-action-modal.is-active [data-gh-export-confirm]"); await h.wait(300); }),
      "ofc-01e": ofcList(async (h) => { await h.click("[data-workplace-export]"); await h.click("#case-action-modal.is-active [data-gh-export-confirm]"); await h.find(".toast"); await h.wait(300); }),
      /* US-248 — the lone trash → the confirmation (AC-02) → removed (AC-03) */
      "ofc-01f": ofcList(async (h) => { await h.click("tr[data-workplace-row='ofc-4741'] [data-gh-remove]"); await h.find(".modal-overlay.is-active [data-confirm-ok], .modal-overlay.is-active .btn-destructive"); await h.wait(300); }),
      "ofc-01g": ofcList(async (h) => { await h.click("tr[data-workplace-row='ofc-4741'] [data-gh-remove]"); await h.click(".modal-overlay.is-active .btn-destructive"); await h.find(".toast"); await h.wait(400); }),
      /* AC-01: a role without the permission (Director) sees the item's no-rights state */
      "ofc-01h": ofcList(null, null, "ansp-director-chisinau"),
      /* the Administrator central has the permission by default (Feature 95769) */
      "ofc-01i": ofcList(null, null, "ansp-central-admin"),
      /* US-248 AC-04: „Anulează” in the confirmation → the draft stays in the list */
      "ofc-01j": ofcList(async (h) => { await h.click("tr[data-workplace-row='ofc-4741'] [data-gh-remove]"); await h.click("#service-confirm-modal.is-active .modal--footer [data-close]"); await h.wait(500); await h.find("tr[data-workplace-row='ofc-4741']"); }),
      /* US-249 AC-07: sorted by „Data eliminării automate” (the default = „Data ultimei modificări”, newest first) */
      "ofc-01k": ofcList(async (h) => { await h.click("[data-registry-kind='oficiu'] [data-workplace-sort='eliminare']"); await h.wait(400); }),

      /* US-242 — „Nou” → the act search (AC-02…09) */
      "ofc-02": ofcList(nou),
      /* search-first (2026-10-31): start = empty state only · a query → results · a service → 20 + „Se afișează 20 din N” · no match · loading */
      "ofc-02a": ofcList(seq(nou, search("Gustul"))),
      "ofc-02a2": ofcList(seq(nou, search("1008600031457"))),
      "ofc-02b": ofcList(seq(nou, service("sanitară"))),
      "ofc-02b3": ofcList(seq(nou, service("sanitară"), more)),
      "ofc-02a3": ofcList(seq(nou, typed("1008600031457"))),
      "ofc-02b2": ofcList(seq(nou, service("biocide"))),
      "ofc-02c": ofcList(seq(nou, search("zzzz"))),
      "ofc-02d": ofcList(seq(nou, service("sanitară")), { latency: "freeze" }),
      "ofc-02d2": ofcList(seq(nou, actMenu("act-izvoras"))),
      "ofc-02e": ofcList(seq(nou, search("BIO-2023"), actMenu("act-ofc-biogel"))),
      /* AC-01: the Specialist ghișeu (desk permission only) opening #oficiu/nou */
      "ofc-02f": ofc("#oficiu/nou", null, null, "ansp-ghiseu-chisinau"),
      /* a locked act (one active post-process): a dossier in progress on it (no ⋮); expired / withdrawn acts have none either (AC-09) */
      "ofc-02g": ofcList(seq(nou, search("ASF-2025-07734"))),
      /* AC-10 / AC-11 (start-dialog-v1, was oficiu-v3 „Inițiezi Prelungire?”): ⋮ › Prelungire → the shared „Before you
         start” dialog «Prelungire act» (start-dialog-v2: name, one sentence, fee · term, nothing saved yet); ofc-02h2
         Suspendare = the consequence notice + red „Începe” */
      "ofc-02h": ofcList(seq(nou, ask("act-ofc-gustul", "Prelungire"))),
      /* „Anulează”: nothing saved, focus back on the ⋮, the act search unchanged („Nesalvat”) */
      "ofc-02h2": ofcList(seq(nou, ask("act-izvoras", "Suspendare valabilitate"))),
      "ofc-02i": ofcList(seq(nou, ask("act-ofc-gustul", "Prelungire"), async (h) => { await h.click("#start-dialog.is-active [data-start-dialog-cancel]"); await h.wait(500); })),
      /* „Inițiază” = the AC-11 / AC-13 moment: number + tags in the header, „Date titular” */
      "ofc-02j": ofcList(seq(nou, choose("act-ofc-gustul", "Prelungire"))),
      /* AC-12: the new draft in «Dosare inițiate din oficiu» after × */
      "ofc-02k": ofcList(seq(nou, choose("act-izvoras", "Suspendare valabilitate"), async (h) => { await h.click(`${W} [data-gh-sheet-close]`); await h.wait(600); await h.find("[data-registry-kind='oficiu'] tr[data-workplace-row]"); await h.wait(300); })),
      /* AC-04: only the acts of the user's authority — an ANTA specialist sees none of ANSP's acts */
      "ofc-02l": ofc("#oficiu/nou", null, null, "anta-specialist-chisinau"),

      /* US-243 — Date titular: the holder read-only, contacts from the act, editable (AC-02/03) */
      "ofc-03": ofcList(seq(nou, choose("act-izvoras", "Suspendare valabilitate"))),
      "ofc-03a": ofcList(seq(nou, choose("act-izvoras", "Suspendare valabilitate"), async (h) => { await h.fill("#fo-gh-phone", "123", { leave: false }); await h.fill("#fo-gh-email", "office@izvoras.ru", { leave: false }); }, next)),
      "ofc-03b": ofcList(seq(nou, choose("act-ofc-biogel", "Reluare valabilitate"), async (h) => { await h.fill("#fo-gh-phone", "", { leave: false }); await h.fill("#fo-gh-email", "office@bioclean", { leave: false }); }, next)),

      /* US-244 — Detalii serviciu: the act prefilled, the post-process fields, the decision (form | PDF), the subdivision */
      "ofc-04": ofc("#oficiu/ofc-4736/detalii"),
      "ofc-04a": ofcList(seq(nou, choose("act-izvoras", "Suspendare valabilitate"), next, at("detalii"), next), { prefill: "0" }),
      "ofc-04b": ofc("#oficiu/ofc-4736/detalii", async (h) => { await h.click(`${W} [data-gh-ofc-mode] .segment-item[data-value="pdf"]`); await h.scroll(`${W} [data-gh-ofc-pdf]`); }),
      "ofc-04c": ofc("#oficiu/ofc-4736/detalii", seq(async (h) => { await h.click(`${W} [data-gh-ofc-mode] .segment-item[data-value="pdf"]`); }, upload("decizie-DA-2026-0736.pdf"))),
      "ofc-04d": ofc("#oficiu/ofc-4736/detalii", seq(async (h) => { await h.click(`${W} [data-gh-ofc-mode] .segment-item[data-value="pdf"]`); }, upload("decizie-semnata.docx", 240000))),
      "ofc-04e": ofc("#oficiu/ofc-4736/detalii", seq(async (h) => { await h.fill("#fo-gh-ofc-until", "01/01/2027"); }, next)),
      "ofc-04f": ofc("#oficiu/ofc-4728/detalii"),

      /* US-20 — Acte necesare (the ex-officio documents) */
      "ofc-05": ofc("#oficiu/ofc-4719/documente"),
      "ofc-05a": ofc("#oficiu/ofc-4719/documente", next),

      /* US-245 — Verificare: the four sections, the permanent hint (AC-02…05), the decision preview */
      "ofc-06": ofc("#oficiu/ofc-4736/verificare"),
      "ofc-06a": ofc("#oficiu/ofc-4736/verificare", async (h) => { await h.click(`${W} [data-gh-preview="decizie"]`); await h.find("#dosar-detail-modal.is-active [data-dosar-doc-canvas]"); await h.wait(400); }),
      /* AC-08 / AC-09: from Livrare to the confirmation with „Detalii serviciu” empty → the toast + back to it */
      "ofc-06b": ofc("#oficiu/ofc-4741/identificare", seq(stepRow("livrare"), next)),
      /* AC-07: Corectează › Date titular, a new e-mail, back to Verificare by the stepper → the summary shows it */
      "ofc-06c": ofc("#oficiu/ofc-4736/verificare", seq(async (h) => { await h.click(`${W} [data-gh-goto="${window.GEAPGhiseu.steps.indexOf("identificare")}"]:not([data-gh-free])`); await at("identificare")(h); await h.fill("#fo-gh-email", "control@gustulcasei.md", { leave: false }); }, stepRow("verificare"), async (h) => { await h.scroll(`${W} [aria-label="Corectează: Date despre titular"]`); })),
      /* AC-04: the predefined documents with «Atașat» Da / Nu — the required one missing (danger) */
      "ofc-06d": ofc("#oficiu/ofc-4728/detalii", seq(stepRow("verificare"), async (h) => { await h.scroll(`${W} [aria-label="Documente predefinite"]`); })),

      /* US-16 Livrare (the holder; no MDelivery — it would need a payment note) */
      "ofc-07": ofc("#oficiu/ofc-4736/verificare", next),
      "ofc-07a": ofc("#oficiu/ofc-4736/verificare", seq(next, async (h) => { await h.click(`${W} .e-permits-fo-delivery-paper`); await h.wait(400); })),

      /* US-246 — the confirmation (no MSign, no note: AC-02/03), submitted (AC-04/05), error + Reîncearcă (AC-08) */
      "ofc-08": ofc("#oficiu/ofc-4736/verificare", seq(next, at("livrare"), next)),
      "ofc-08a": ofc("#oficiu/ofc-4736/verificare", submitDraft),
      "ofc-08b": ofc("#oficiu/ofc-4736/verificare", submitDraft, { depunere: "eroare" }),
      "ofc-08c": ofc("#oficiu/ofc-4736/verificare", seq(submitDraft, async (h) => { await h.click(`${W} [data-gh-close-sheet]`); await h.find("[data-registry-kind='oficiu'] tr[data-workplace-row]"); await h.find(".toast"); await h.wait(300); })),
      /* AC-06: the dossier in „Dosarele mele” (origin „Din oficiu”) and its BO profile */
      "ofc-08d": ofc("#oficiu/ofc-4736/verificare", seq(submitDraft, async (h) => { await h.click(`${W} [data-gh-close-sheet]`); await h.wait(500); document.querySelector('[data-nav-item][data-nav-id="my-cases"]')?.click(); await h.wait(600); await h.fill("[data-workplace-search]", "C201172/2026"); await h.find("tr[data-workplace-row='C201172/2026']"); await h.wait(300); })),
      "ofc-08e": ofc("#oficiu/ofc-4736/verificare", seq(submitDraft, async (h) => { await h.click(`${W} [data-ofc-open-dossier]`); await h.find(".e-permits-trajectory, .e-permits-dosar-profil__section"); await h.wait(600); })),
      /* one active post-process per act: after the submission its act is locked in the act search */
      "ofc-08f": ofc("#oficiu/ofc-4736/verificare", seq(submitDraft, async (h) => { await h.click(`${W} [data-gh-close-sheet]`); await h.find("[data-registry-kind='oficiu'] tr[data-workplace-row]"); await h.wait(400); }, nou, search("ASF-2025-03318"))),
      /* AC-03: the dossier not fully valid (Detalii serviciu empty) → „Confirmă depunerea” disabled */
      "ofc-08g": ofc("#oficiu/ofc-4741/identificare", stepRow("confirmare")),
      /* AC-06: the submitted dossier in „Dosarele mele” › „Toate” too */
      "ofc-08h": ofc("#oficiu/ofc-4736/verificare", seq(submitDraft, async (h) => { await h.click(`${W} [data-gh-close-sheet]`); await h.wait(500); document.querySelector('[data-nav-item][data-nav-id="my-cases"]')?.click(); await h.wait(600); await h.click('[data-workplace-tab="toate"]'); await h.wait(400); await h.fill("[data-workplace-search]", "C201172/2026"); await h.find("tr[data-workplace-row='C201172/2026']"); await h.wait(300); })),

      /* US-247 — a draft from the list opens at its last step (AC-05); „Salvează schița” (AC-04); the header ⋮ */
      "ofc-09": ofcList(async (h) => { await h.click("tr[data-workplace-row='ofc-4736']"); await at("verificare")(h); }),
      "ofc-09a": ofc("#oficiu/ofc-4736/detalii", async (h) => { await h.fill("#fo-gh-ofc-dec-nr", "DA-2026-0731", { leave: false }); await h.click(`${W} [data-gh-save]`); await h.find(".toast"); await h.wait(300); }),
      "ofc-09b": ofc("#oficiu/ofc-4728/detalii", headerMenu),
      "ofc-09c": ofc("#oficiu/ofc-4728/detalii", seq(headerMenu, async (h) => { await h.click("[data-gh-change-process]"); await h.wait(400); })),
      "ofc-09d": ofc("#oficiu/ofc-4728/detalii", seq(headerMenu, async (h) => { await h.click(`${W} [data-gh-remove]`); await h.find(".modal-overlay.is-active .btn-destructive"); await h.wait(300); })),
      "ofc-09e": ofc("#oficiu/ofc-4728/detalii", seq(headerMenu, async (h) => { await h.click(`${W} [data-gh-remove]`); await h.click(".modal-overlay.is-active .btn-destructive"); await h.wait(600); await h.hash("#oficiu/ofc-4728"); await h.find("#gh-start-modal.is-active .e-permits-empty"); })),
      "ofc-09f": ofc("#oficiu/ofc-4736/verificare", seq(headerMenu, async (h) => { await h.click("[data-gh-history]"); await h.find("#case-action-modal.is-active"); await h.wait(300); })),
      /* AC-08: past the retention period SIA GEAP removed ofc-4702 at load („Schiță” · „Eliminat”, access off) */
      "ofc-09g": ofc("#oficiu/ofc-4702"),
      /* AC-03: „Salvează schița” with errors — every error at once, nothing saved, no toast */
      "ofc-09h": ofc("#oficiu/ofc-4728/detalii", seq(async (h) => { await h.fill("#fo-gh-ofc-dec-nr", "", { leave: false }); await h.fill("#fo-gh-ofc-content", "", { leave: false }); }, save)),

      /* AC-01 of US-243…248: a role without the permission (Director) opening a step / draft URL directly */
      "ofc-10a": ofc("#oficiu/ofc-4741/identificare", null, null, "ansp-director-chisinau"),
      "ofc-10b": ofc("#oficiu/ofc-4736/detalii", null, null, "ansp-director-chisinau"),
      "ofc-10c": ofc("#oficiu/ofc-4736/verificare", null, null, "ansp-director-chisinau"),
      "ofc-10d": ofc("#oficiu/ofc-4736/confirmare", null, null, "ansp-director-chisinau"),
      "ofc-10e": ofc("#oficiu/ofc-4728", null, null, "ansp-director-chisinau"),

      /* US-247 AC-09: the removal warning in the BO bell (internal notification + MNotify mention), the item opens the draft */
      "ofc-11": ofcList(async (h) => { await h.click(".e-permits-shell__icon-button--notification"); (await h.find('#notif-drawer:not([hidden]) [data-notif-open^="ofc:"]')).closest("li").scrollIntoView({ block: "center" }); await h.wait(300); }),
      "ofc-11a": ofcList(async (h) => { await h.click(".e-permits-shell__icon-button--notification"); await h.click('#notif-drawer [data-notif-open^="ofc:"]'); await at("documente")(h); }),

      /* the flow's audit journal (US-242 AC-14, US-243 AC-08, US-244 AC-09, US-245 AC-11, US-247 AC-10): a new draft
         (first save), a contact change, the steps up to Verificare, then ⋮ › „Istoricul cererii” */
      "ofc-12": ofcList(seq(nou, choose("act-izvoras", "Suspendare valabilitate"), async (h) => { await h.fill("#fo-gh-phone", "69 123 456", { leave: false }); }, next, at("detalii"), next, at("documente"), next, at("verificare"), headerMenu, async (h) => { await h.click("[data-gh-history]"); await h.find("#case-action-modal.is-active"); await h.wait(300); }))
    };
  }

  function ghDemoStates() {
    const GH = "ansp-ghiseu-chisinau";
    /* the picker (#gh-start-modal, modal--md) or the request sheet (#gh-request-modal, modal--fullscreen) */
    const READY = "#gh-start-modal.is-active [data-gh-panel], #gh-start-modal.is-active .e-permits-empty, #gh-request-modal.is-active [data-gh-panel]";
    const gh = (hash, run, params) => ({ flow: "back-office", as: GH, hash, params, ready: READY, run: async (h) => { await h.wait(300); if (run) await run(h); } });
    const ghList = (run, params) => ({ flow: "back-office", as: GH, hash: "#dosare-noi", params, ready: "[data-registry-kind='ghiseu'] tr[data-workplace-row], [data-registry-kind='ghiseu'] .e-permits-empty", run });
    /* US-255 „Dosare suspendate” */
    const ghSusp = (run, params) => ({ flow: "back-office", as: GH, hash: "#dosare-suspendate", params, ready: "[data-registry-kind='ghsusp'] tr[data-workplace-row], [data-registry-kind='ghsusp'] .e-permits-empty", run });
    const down = (el) => el.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    /* the clicks a clerk makes on the initiation screen */
    const service = (code) => async (h) => { await h.click("#fo-gh-serviciu"); down(await h.find(`.e-permits-fo-caem__option[data-code="${code}"]`)); await h.wait(400); };
    /* a service with one person type shows it read-only: nothing to click */
    const type = (v) => async (h) => { await h.wait(200); if (document.querySelector("[data-gh-type]")) await h.click(`[data-gh-type] .segment-item[data-value="${v}"]`); };
    /* a code typed, then the arrow (the explicit MConnect search) */
    const typeCode = (kind, value) => async (h) => { await h.fill(`[data-gh-code="${kind}"]`, value, { leave: false }); await h.wait(100); };
    const code = (kind, value) => async (h) => { await typeCode(kind, value)(h); await h.click(`[data-gh-search="${kind}"]`); await h.wait(1300); };
    const seq = (...steps) => async (h) => { for (const step of steps) await step(h); };
    const next = async (h) => { await h.click("[data-gh-next]"); await h.wait(500); };
    /* the small modal's „Continuă”: the draft is created and the request window opens on „Ce se solicită?” */
    const cont = async (h) => { await h.click("[data-gh-start-next]"); await h.find('#gh-request-modal.is-active [data-gh-panel="intent"]'); await h.wait(400); };
    const atStep1 = async (h) => { await h.find('#gh-request-modal.is-active [data-gh-panel="identificare"]'); await h.wait(300); };
    /* a choice on the intent screen starts the request at „Solicitant și reprezentare” */
    const primar = async (h) => { await h.click("[data-gh-intent-new]"); await atStep1(h); };
    const openActMenu = (id) => async (h) => { await h.click(`[data-fo-intent-act="${id}"] [data-fo-intent-trigger]`); await h.wait(200); };
    /* the picker: who (PJ = IDNO + the person filing; PF is preselected) */
    const pjAdmin = seq(type("PJ"), code("company", "1012600000002"), code("applicant", "2002005006007"));
    const pjNoLink = seq(type("PJ"), code("company", "1014600099887"), code("applicant", "2002005006007"));
    const pjMpower = seq(type("PJ"), code("company", "1003600012345"), code("applicant", "2004001234567"));
    const pf = (idnp) => code("applicant", idnp);
    /* ?mconnect=0: the search opens the names, the clerk types them */
    const pfManual = (idnp) => seq(pf(idnp), async (h) => { await h.fill('[data-gh-target="applicant:last"]', "Ceban", { leave: false }); await h.fill('[data-gh-target="applicant:first"]', "Maria", { leave: false }); });
    /* the modal filled (service + applicant) → Continuă → intent: „Solicitare nouă” (or a post-process) → the request */
    const start = (who, svc = "003000118", choice = primar) => seq(service(svc), who, cont, choice);
    /* start-dialog-v1: ⋮ › a post-process → the „Before you start” dialog (askAct) → „Începe” creates the draft (chooseAct) */
    const askAct = (id, type) => async (h) => { await openActMenu(id)(h); await actMenuPick(`[data-fo-intent-act="${id}"] [data-fo-intent-postprocess="${type}"]`)(h); await h.find("#start-dialog.is-active [data-start-dialog-start]"); await h.wait(300); };
    const chooseAct = (id, type) => async (h) => { await askAct(id, type)(h); await h.click("#start-dialog.is-active [data-start-dialog-start]"); await atStep1(h); };
    /* a row's ⋮ (rows whose only action is „Elimină schița” show the lone trash instead — lone-trash-v1: nothing to open) */
    const menu = (sel) => async (h) => { (await h.find(sel)).closest(".e-permits-stack__item, tr").querySelector("[data-stack-menu-trigger]")?.click(); await h.wait(300); };
    /* a real file into a document field: the FO document modal, „Încarcă” tab */
    const ghUpload = (fieldSel, name, size = 1200000) => async (h) => {
      await h.click(`${fieldSel} [data-fo-open-doc-modal]`); await h.wait(300);
      const tab = document.querySelector('[data-fo-doc-tab="upload"]');
      if (tab && !tab.closest("[hidden]")) { tab.click(); await h.wait(300); }
      const input = document.querySelector("[data-fo-doc-file-input]");
      const files = new DataTransfer();
      files.items.add(new File([new Uint8Array(size)], name, { type: name.endsWith(".pdf") ? "application/pdf" : "application/octet-stream" }));
      input.files = files.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      await h.wait(200); await h.click("[data-fo-doc-modal-submit]:not(:disabled)"); await h.wait(500);
    };
    /* other-doc-saved-v1: „Adaugă fișier” on the first desk document without a file → the FO picker, on a tab */
    const ghPicker = (tab) => async (h) => {
      const add = [...document.querySelectorAll("#gh-request-modal [data-gh-doc] .e-permits-fo-doc-field__add")].find((b) => b.getBoundingClientRect().height);
      add.scrollIntoView({ block: "center" }); add.click(); await h.wait(300);
      const button = document.querySelector(`[data-fo-doc-tab="${tab}"]`);
      if (button && !button.closest("[hidden]")) { button.click(); await h.wait(300); }
    };
    /* other-doc-saved-v1: one „Alte documente” entry at the desk — named, described, a scanned file; then saved */
    const ghOtherEdit = async (h) => {
      await h.click("#gh-request-modal [data-fo-add-other-doc]"); await h.wait(300);
      await h.fill("#gh-request-modal [data-fo-other-doc-name]", "Certificat de conformitate");
      await h.fill("#gh-request-modal [data-fo-other-doc-desc]", "Prezentat de solicitant la ghișeu, copie scanată.");
      await ghUpload("#gh-request-modal [data-fo-other-doc-card]", "certificat-conformitate.pdf")(h);
      await h.find("#gh-request-modal [data-fo-other-doc-card] [data-fo-doc]");
      await h.scroll("#gh-request-modal [data-fo-other-doc-card]");
      document.activeElement?.blur?.();
    };
    const ghOtherSaved = async (h) => {
      await ghOtherEdit(h);
      await h.click("#gh-request-modal [data-fo-other-doc-card] [data-fo-save-other-doc]"); await h.wait(200);
      await h.scroll("#gh-request-modal [data-fo-other-doc-card]");
      document.activeElement?.blur?.();
    };
    /* Verificare done: paper request generated, signed scan attached, signed in MSign */
    /* „Generează cererea pe hârtie”: MDocs answers after ~0.9 s in the preview, which is then closed */
    const ghPaper = async (h) => { await h.click("[data-gh-paper]"); await h.find("#dosar-detail-modal.is-active [data-dosar-doc-canvas]"); document.querySelector("#dosar-detail-modal [data-close]")?.click(); await h.wait(400); };
    const ghReady = async (h) => {
      await ghPaper(h);
      await ghUpload("[data-gh-olograf]", "cerere-C201226-2026-semnata.pdf")(h);
      await h.click("[data-gh-msign]"); await h.click("[data-gh-msign-ok]"); await h.wait(400);
    };
    return {
      /* US-241 Dosare noi (gh-01h: a draft saved before identification shows „—”) */
      "gh-01": ghList(),
      "gh-01a": ghList(async (h) => { await h.fill("[data-workplace-search]", "zzz"); await h.wait(500); }),
      "gh-01b": ghList(null, { gol: "1" }),
      "gh-01c": ghList(async (h) => { await h.click("[data-workplace-filter-toggle]"); }),
      /* lone-trash-v1: a draft row whose only action is „Elimină schița” = ONE grey trash (hovered: tooltip „Elimină schița”) */
      "gh-01d": ghList(async (h) => { await h.hover("tr[data-workplace-row='gh-4771'] .e-permits-gh-row-remove"); await h.wait(600); }),
      /* CSV only (ghiseu-autosave-csv-v1) + the dialog back (export-modal-csv-v1): gh-01e = the export button hovered
         („Exportă CSV” tooltip); gh-01e2 = the click → „Exportă dosarele” dialog (count + scope, CSV hint, personal-data
         note, Anulează / Exportă CSV); gh-01e1 = „Exportă CSV” confirmed → dosare-noi.csv + the success toast */
      "gh-01e": ghList(async (h) => { await h.hover("[data-workplace-export]"); await h.wait(600); }),
      "gh-01e2": ghList(async (h) => { await h.click("[data-workplace-export]"); await h.find("#case-action-modal.is-active [data-gh-export-confirm]"); await h.wait(300); }),
      "gh-01e1": ghList(async (h) => { await h.click("[data-workplace-export]"); await h.click("#case-action-modal.is-active [data-gh-export-confirm]"); await h.find(".toast"); await h.wait(300); }),
      "gh-01f": ghList(async (h) => { await h.click('[data-workplace-tab="submitted"]'); }),
      "gh-01g": { flow: "back-office", as: "ansp-specialist-chisinau", hash: "#ghiseu/nou", ready: "#gh-start-modal.is-active .e-permits-empty" },
      /* ---- US-255 (Azure 95793) „Dosare suspendate” (bo-dossier-flows-v1): s01 the list (nearest supplement term
         first) · s01a search without a match (AC-09) · s01b none suspended (AC-08, ?suspendate=0) · s01c „Filtrare
         avansată” open (AC-05) · s01d the export dialog · s01e exported (AC-07 / AC-11) · s01f a role without the
         permission on #dosare-suspendate (AC-01) · s01g a row opens the case: the „Suspendare” card (AC-10) */
      "gh-s01": ghSusp(),
      "gh-s01a": ghSusp(async (h) => { await h.fill("[data-workplace-search]", "zzz", { leave: false }); await h.wait(500); }),
      "gh-s01b": ghSusp(null, { suspendate: "0" }),
      "gh-s01c": ghSusp(async (h) => { await h.click("[data-workplace-filter-toggle]"); }),
      "gh-s01d": ghSusp(async (h) => { await h.click("[data-workplace-export]"); await h.find("#case-action-modal.is-active [data-gh-export-confirm]"); await h.wait(300); }),
      "gh-s01e": ghSusp(async (h) => { await h.click("[data-workplace-export]"); await h.click("#case-action-modal.is-active [data-gh-export-confirm]"); await h.find(".toast"); await h.wait(300); }),
      "gh-s01f": { flow: "back-office", as: "ansp-specialist-chisinau", hash: "#dosare-suspendate", ready: "[data-registry-kind='ghsusp'] .e-permits-empty" },
      "gh-s01g": ghSusp(async (h) => { await h.click("[data-registry-kind='ghsusp'] tr[data-workplace-row]"); await h.scroll(".e-permits-dosar-profil__section", "Motivul suspendării"); }),
      /* ---- Suplinire informații la ghișeu (Feature 95770: US-250 … US-254, suplinire-bo-v1, 2026-11-07). Entry = the
         „Dosare suspendate” row's ONE labelled action (US-250 AC-03); the window = the desk request window in its third
         mode. sup-01 the list (hover on the action) · 02 „Mesajul Specialistului” (US-250 AC-04, US-251 AC-02) · 02a no
         permission (AC-01) · 02b a dossier that is not suspended (US-250 AC-02) · 03 the filed form prefilled (US-251
         AC-03) · 03a required emptied + Înainte (AC-04 / AC-06) · 03b a Form Designer rule on blur (AC-05) · 03c
         „Salvează” on an invalid step (US-254 AC-03) · 03d saved (US-254 AC-04 toast) · 04 Atașamente (US-251 AC-07) ·
         04a the Specialist's documents missing · 05 Verificare: the updated request + olograf + MSign (US-252 AC-02 /
         05 / 08 / 15) · 05a MDocs down (AC-06) · 05b signed (AC-10) · 05c MSign cancelled (AC-11) · 05d MSign down
         (AC-13) · 05e data changed after signing + olograf (AC-12 / AC-20) · 05f wrong extension (AC-17) · 05g > 60 MB
         (AC-18) · 05h no MSign / no olograf in the service settings (AC-14 / AC-19) · 05i Înainte without the signed
         scan (AC-16) · 06 confirmation blocked (US-253 AC-02) · 06a ready · 06b the error (AC-08) · 06c confirmed →
         back on the list + the success toast, the row gone (AC-03 / AC-06) · 07 saved → „Continuă suplinirea” (US-254
         AC-05) · 07a reopened at the saved step · 08 „Istoricul suplinirii” (the audit entries) */
      ...(() => {
        const SUP_READY = "#gh-request-modal.is-active [data-gh-panel]";
        /* pick = open a dossier whose suspension asks for documents (US-251: the Specialist's documents are required
           unless the request data alone was wrong), instead of the first row */
        const withDocsRequired = () => [...document.querySelectorAll("[data-registry-kind='ghsusp'] [data-gh-sup]")].find((b) => {
          const row = window.GEAPShellApi.dossierStore().runtimeRows.find((r) => r.id === b.dataset.ghSup);
          return !/^Date incorecte/.test(window.GEAPShellApi.dosarSuspension(row)?.categorie || "");
        });
        const sup = (run, params = {}, pick) => ({ flow: "back-office", as: GH, hash: "#dosare-suspendate", params: { ghseed: "1", ...params }, ready: "[data-registry-kind='ghsusp'] tr[data-workplace-row]", run: async (h) => {
          if (pick) pick().click(); else await h.click("[data-registry-kind='ghsusp'] [data-gh-sup]");
          await h.find(SUP_READY); await h.wait(400);
          if (run) await run(h);
        } });
        const at = (id) => async (h) => { await h.find(`#gh-request-modal.is-active [data-gh-panel="${id}"]`); await h.wait(400); };
        const toDetalii = seq(next, at("detalii"));
        const toDocs = seq(toDetalii, next, at("documente"));
        const specialistDoc = async (h) => { await ghUpload('#gh-request-modal [data-gh-doc="suplimentar"]', "plan-incaperi-legenda.pdf")(h); };
        const toVerif = seq(toDocs, specialistDoc, next, at("verificare"));
        const olograf = (name = "cerere-actualizata-semnata.pdf", size) => ghUpload("[data-gh-olograf]", name, size);
        /* a file the picker refuses (US-252 AC-17 / AC-18): the error shows under it, „Adaugă fișier” stays disabled */
        const olografRefused = (name, size = 1200000) => async (h) => {
          await h.click("[data-gh-olograf] [data-fo-open-doc-modal]"); await h.wait(300);
          const input = document.querySelector("[data-fo-doc-file-input]");
          const files = new DataTransfer();
          files.items.add(new File([new Uint8Array(size)], name, { type: name.endsWith(".pdf") ? "application/pdf" : "application/octet-stream" }));
          input.files = files.files;
          input.dispatchEvent(new Event("change", { bubbles: true }));
          await h.wait(400);
        };
        const sign = async (h) => { await h.click("[data-gh-msign]"); await h.click("[data-gh-msign-ok]"); await h.wait(400); };
        const toConfirm = seq(toVerif, olograf(), sign, next, at("confirmare"));
        const scrollTo = (sel) => async (h) => { (await h.find(sel)).scrollIntoView({ block: "center" }); await h.wait(300); document.activeElement?.blur?.(); };
        const save = async (h) => { await h.click("#gh-request-modal [data-gh-save]"); await h.wait(400); };
        return {
          "gh-sup-01": ghSusp(async (h) => { await h.hover("[data-registry-kind='ghsusp'] [data-gh-sup]"); await h.wait(400); }, { ghseed: "1" }),
          "gh-sup-02": sup(),
          "gh-sup-02a": { flow: "back-office", as: "ansp-specialist-chisinau", hash: "#suplinire-ghiseu/D-2026-000001", ready: "#gh-start-modal.is-active .e-permits-empty" },
          "gh-sup-02b": { flow: "back-office", as: GH, hash: "#suplinire-ghiseu/D-2026-999999", ready: "#gh-start-modal.is-active .e-permits-empty" },
          "gh-sup-03": sup(toDetalii),
          "gh-sup-03a": sup(seq(toDetalii, async (h) => { await h.fill("#fo-gh-obiect", ""); await h.click("[data-gh-next]"); await h.wait(300); })),
          "gh-sup-03b": sup(seq(toDetalii, async (h) => { await h.fill("#fo-gh-obiect", "Ab"); await h.wait(300); })),
          "gh-sup-03c": sup(seq(toDetalii, async (h) => { await h.fill("#fo-gh-obiect", "", { leave: false }); await save(h); })),
          "gh-sup-03d": sup(seq(toDetalii, async (h) => { await h.fill("#fo-gh-obiect", "Cafeneaua „La Izvor” — terasa de vară", { leave: false }); await save(h); await h.find(".toast"); })),
          "gh-sup-04": sup(toDocs),
          "gh-sup-04a": sup(seq(toDocs, next, async (h) => { await h.wait(300); }), {}, withDocsRequired),
          "gh-sup-05": sup(toVerif),
          "gh-sup-05a": sup(seq(toVerif, scrollTo("#gh-request-modal [data-gh-paper]")), { mdocs: "0" }),
          "gh-sup-05b": sup(seq(toVerif, olograf(), sign, scrollTo("#gh-request-modal [data-gh-preview='signed']"))),
          "gh-sup-05c": sup(seq(toVerif, async (h) => { await h.click("[data-gh-msign]"); await h.click("[data-gh-msign-cancel]"); await h.wait(400); }, scrollTo("#gh-request-modal [data-gh-msign]"))),
          "gh-sup-05d": sup(seq(toVerif, async (h) => { await h.click("[data-gh-msign]"); await h.wait(400); }, scrollTo("#gh-request-modal [data-gh-msign]")), { msignerr: "1" }),
          "gh-sup-05e": sup(seq(toVerif, olograf(), sign, async (h) => { await h.click(`#gh-request-modal [data-gh-goto="${window.GEAPGhiseu.steps.indexOf("detalii")}"]`); await h.find('#gh-request-modal [data-gh-panel="detalii"]'); await h.fill("#fo-gh-obiect", "Cafeneaua „La Izvor” — sala nouă", { leave: false }); await h.click("[data-gh-next]"); await at("documente")(h); await h.click("[data-gh-next]"); await at("verificare")(h); })),
          "gh-sup-05f": sup(seq(toVerif, olografRefused("cerere-semnata.docx"))),
          "gh-sup-05g": sup(seq(toVerif, olografRefused("cerere-semnata.pdf", 64 * 1024 * 1024))),
          "gh-sup-05h": sup(seq(toVerif, scrollTo("#gh-request-modal [data-gh-next]")), { msign: "0", olograf: "0" }),
          "gh-sup-05i": sup(seq(toVerif, sign, async (h) => { await h.click("[data-gh-next]"); await h.wait(300); })),
          "gh-sup-06": sup(seq(toVerif, olograf(), async (h) => { await h.click(`#gh-request-modal [data-gh-goto="${window.GEAPGhiseu.steps.indexOf("confirmare")}"]`); await at("confirmare")(h); })),
          "gh-sup-06a": sup(toConfirm),
          "gh-sup-06b": sup(seq(toConfirm, async (h) => { await h.click("[data-gh-submit]"); await h.wait(400); }), { depunere: "eroare" }),
          "gh-sup-06c": sup(seq(toConfirm, async (h) => { await h.click("[data-gh-submit]"); await h.find("[data-registry-kind='ghsusp'] tr[data-workplace-row]"); await h.find(".toast"); await h.wait(300); })),
          "gh-sup-07": sup(seq(toDocs, save, async (h) => { await h.click("#gh-request-modal [data-gh-sheet-close]"); await h.find("[data-registry-kind='ghsusp'] [data-gh-sup]"); await h.wait(400); document.querySelector(".toast [data-toast-close], .toast .toast__close")?.click(); })),
          "gh-sup-07a": sup(seq(toDocs, save, async (h) => { await h.click("#gh-request-modal [data-gh-sheet-close]"); await h.find("[data-registry-kind='ghsusp'] [data-gh-sup]"); await h.wait(300); await h.click("[data-registry-kind='ghsusp'] [data-gh-sup]"); await at("documente")(h); })),
          "gh-sup-08": sup(seq(toDetalii, async (h) => { await h.fill("#fo-gh-obiect", "Cafeneaua „La Izvor” — terasa de vară", { leave: false }); await save(h); await h.click("#gh-request-modal .e-permits-gh-sheet__actions [data-stack-menu-trigger]"); await h.wait(200); await h.click("[data-gh-history]"); await h.find("#case-action-modal.is-active"); await h.wait(300); }))
        };
      })(),
      /* ghiseu-picker-toast-v1: a dossier submitted (gh-10a) → „Înapoi la Dosare noi” → the list with the library success toast */
      "gh-01t": gh("#ghiseu/gh-4771/plata", seq(async (h) => { await h.click("[data-gh-mpay]"); }, next, async (h) => { await h.click("[data-gh-submit]"); await h.wait(400); await h.click("[data-gh-close-sheet]"); await h.find("[data-registry-kind='ghiseu'] tr[data-workplace-row]"); await h.find(".toast"); await h.wait(300); })),
      /* US-233 small modal „Dosar nou” (one screen): empty, list search, service, PF / PJ found, not found
         (9999999999999), registry down, lookup running, 13 digits typed (arrow enabled), short code + Enter,
         Continuă with nothing, PJ-only service */
      "gh-02": gh("#ghiseu/nou"),
      "gh-02a": gh("#ghiseu/nou", async (h) => { await h.click("#fo-gh-serviciu"); await h.fill("[data-fo-caem-search]", "zzz", { leave: false }); }),
      "gh-02b": gh("#ghiseu/nou", service("003000118")),
      /* US-423 (Azure 97968): the service authority. gh423-01 default (user's authority pre-filled) · 02 the authority list
         open · 03 MEC chosen + its services open · 04 search inside it · 05 the service cleared after an authority change
         (live note) · 06 Dosare noi with the MEC / AMDM drafts · 07 the fee note of the MEC draft (beneficiary) ·
         08 unfiltered service list of the user's authority · 09 filed for another authority (gone from Dosare noi) */
      "gh423-01": gh("#ghiseu/nou"),
      "gh423-02": gh("#ghiseu/nou", async (h) => { await h.click("#fo-gh-autoritate"); await h.wait(300); }),
      "gh423-03": gh("#ghiseu/nou", async (h) => { await h.click("#fo-gh-autoritate"); await h.click("#fo-gh-autoritate-list .e-permits-fo-select__option", "Ministerul Economiei"); await h.wait(500); await h.click("#fo-gh-serviciu"); await h.wait(300); }),
      "gh423-04": gh("#ghiseu/nou", async (h) => { await h.click("#fo-gh-autoritate"); await h.click("#fo-gh-autoritate-list .e-permits-fo-select__option", "Agenția Medicamentului și Dispozitivelor Medicale"); await h.wait(500); await h.click("#fo-gh-serviciu"); await h.fill("[data-fo-caem-search]", "import", { leave: false }); await h.wait(300); }),
      "gh423-05": gh("#ghiseu/nou", seq(service("003000118"), async (h) => { await h.click("#fo-gh-autoritate"); await h.click("#fo-gh-autoritate-list .e-permits-fo-select__option", "Ministerul Economiei"); await h.wait(500); })),
      "gh423-06": ghList(),
      "gh423-07": gh("#ghiseu/gh-4796/plata"),
      "gh423-09": gh("#ghiseu/gh-4796/plata", seq(async (h) => { await h.click("[data-gh-mpay]"); }, next, async (h) => { await h.click("[data-gh-submit]"); await h.wait(400); await h.click("[data-gh-close-sheet]"); await h.find("[data-registry-kind='ghiseu'] tr[data-workplace-row]"); await h.find(".toast"); await h.wait(300); })),
      "gh423-08": gh("#ghiseu/nou", async (h) => { await h.click("#fo-gh-serviciu"); await h.wait(300); }),
      "gh-02c": gh("#ghiseu/nou", seq(service("003000118"), pf("2001002003004"))),
      "gh-02d": gh("#ghiseu/nou", seq(service("003000118"), pjAdmin)),
      "gh-02e": gh("#ghiseu/nou", seq(service("003000118"), pf("9999999999999"))),
      "gh-02f": gh("#ghiseu/nou", seq(service("003000118"), pf("2001002003004")), { mconnect: "0" }),
      /* registry down (registry-down-alert-v1): ONE warning notice above the lookups, clean fields — PJ (two
         lookups, one notice), Continuă with the names empty (only the real „required” errors), before any search
         (no notice yet) */
      "gh-02f2": gh("#ghiseu/nou", seq(service("003000118"), type("PJ"), code("company", "1012600000002"), code("applicant", "2002005006007")), { mconnect: "0" }),
      "gh-02f3": gh("#ghiseu/nou", seq(service("003000118"), pf("2001002003004"), async (h) => { await h.click("[data-gh-start-next]"); await h.wait(300); }), { mconnect: "0" }),
      "gh-02f4": gh("#ghiseu/nou", seq(service("003000118"), typeCode("applicant", "2001002003004")), { mconnect: "0" }),
      "gh-02g": gh("#ghiseu/nou", seq(service("003000118"), typeCode("applicant", "2001002003004"), async (h) => { await h.click('[data-gh-search="applicant"]'); await h.wait(300); }), { registru: "asteptare" }),
      "gh-02v": gh("#ghiseu/nou", seq(service("003000118"), typeCode("applicant", "2001002003004"))),
      "gh-02h": gh("#ghiseu/nou", seq(service("003000118"), async (h) => { await h.fill('[data-gh-code="applicant"]', "20010", { leave: false }); const el = document.querySelector('[data-gh-code="applicant"]'); el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); await h.wait(300); })),
      "gh-02s": gh("#ghiseu/nou", async (h) => { await h.click("[data-gh-start-next]"); await h.wait(200); }),
      "gh-02m": gh("#ghiseu/nou", seq(service("003000519"))),
      /* the request window's first screen „Ce se solicită?” (FO intent, US-233 AC-24…32): acts + menus (a locked
         row „în curs”), a menu open with a disabled reason, no acts (code starting with 0), a generated identity,
         the holder changed after a choice (notice), a draft saved before the process (resumed on this screen) */
      "gh-02i": gh("#ghiseu/nou", seq(service("003000118"), pjAdmin, cont)),
      /* tacit-tag-v1: Izvoraș (Valabil, tacit) = „Aprobare tacită” only; Piața Mare (Suspendat, tacit) = „Suspendat” only */
      "gh-02y": gh("#ghiseu/nou", seq(service("003000118"), pjAdmin, cont), { tacit: "act-izvoras,act-piata-mare" }),
      /* ghiseu-picker-toast-v1: many acts (?acte=multe, 15) → the search above the rows; a query without diacritics
         („izvoras” finds „Izvoraș”); a query with no match → „Niciun rezultat” */
      "gh-02z": gh("#ghiseu/nou", seq(service("003000118"), pjAdmin, cont), { acte: "multe" }),
      "gh-02z1": gh("#ghiseu/nou", seq(service("003000118"), pjAdmin, cont, async (h) => { await h.fill("[data-gh-acts-search]", "izvoras", { leave: false }); await h.wait(600); }), { acte: "multe" }),
      "gh-02z2": gh("#ghiseu/nou", seq(service("003000118"), pjAdmin, cont, async (h) => { await h.fill("[data-gh-acts-search]", "zzz", { leave: false }); await h.wait(600); }), { acte: "multe" }),
      "gh-02j": gh("#ghiseu/nou", seq(service("003000118"), pjAdmin, cont, openActMenu("act-piata-mare"), async (h) => { if (window.matchMedia("(max-width: 760px)").matches) return; /* phones: the reason is a line in the item */ await h.hover('[data-fo-intent-act="act-piata-mare"] [data-fo-intent-postprocess="Prelungire"]'); await h.wait(600); })),
      /* start-dialog-v1: ⋮ › Reperfectare → „Before you start” («Reperfectare act»: one sentence, 120 lei · 10 zile
         lucrătoare · olograf sau MSign) · j3 Retragere: the consequence notice + red „Începe” */
      "gh-02j2": gh("#ghiseu/nou", seq(service("003000118"), pjAdmin, cont, askAct("act-izvoras", "Reperfectare"))),
      "gh-02j3": gh("#ghiseu/nou", seq(service("003000118"), pjAdmin, cont, askAct("act-izvoras", "Retragere"))),
      /* a locked act (Reperfectare în curs): the notice, no ⋮ (nothing can start — ghiseu-picker-toast-v1) */
      "gh-02t": gh("#ghiseu/nou", seq(service("003000118"), pjAdmin, cont, async (h) => { await h.scroll('[data-fo-intent-act="act-depozit"]'); await h.wait(300); })),
      "gh-02l": gh("#ghiseu/nou", seq(service("003000118"), pf("0990001234567"), cont)),
      "gh-02u": gh("#ghiseu/nou", seq(service("003000118"), pf("2123456789018"), cont)),
      "gh-02n": gh("#ghiseu/nou", seq(service("003000118"), pjAdmin, cont, chooseAct("act-izvoras", "Reperfectare"), async (h) => { await h.click('#gh-request-modal .e-permits-fo-selected-role__change'); await h.find("#gh-start-modal.is-active [data-gh-panel]"); await h.click('[data-gh-reset="company"]'); }, code("company", "1014600099887"), cont)),
      "gh-02x": gh("#ghiseu/gh-4818"),
      /* a choice starts the request at once: from „Solicitare nouă” · from „Reperfectare” on ASF-2026-04521 ·
         ⋮ „Schimbă procesul” (confirm when data would be lost) */
      "gh-02r": gh("#ghiseu/nou", seq(service("003000118"), pjAdmin, cont, primar)),
      /* gh-02k-step2-v1: „Reperfectare” on ASF-2026-04521 → Continuă → step 2 „Detalii serviciu” (notice + object / address pre-filled, as Figma GH-02k) */
      /* con-v1 (US-419 97584 „Inițierea contestației la ghișeu”): 10 the decision's ⋮ offers „Contestație” (AC-02) · 10a an
         appeal already in processing = disabled + reason (AC-11) · 11 Detalii = the contested dossier / decision / type
         read-only (AC-04 / AC-05) + „Motivele contestației” · 11a required (AC-06) · 12 the optional supporting documents
         (AC-07) · 13 Verificare (AC-08) · 14 submitted: the new appeal dossier, channel Ghișeu (AC-09 / AC-10) · 15 no right
         = the desk's no-rights state (AC-01) */
      ...(() => {
        const appeal = seq(service("003000118"), pjAdmin, cont, chooseAct("dec-terasa", "Contestație"), next, async (h) => { await h.find('#gh-request-modal.is-active [data-gh-panel="detalii"]'); await h.wait(300); });
        const reason = async (h) => { await h.fill("#fo-gh-con-reason", "Avizul de securitate la incendiu nr. 412 din 3 mai 2026 a fost depus cu cererea; refuzul îl declară lipsă.", { leave: false }); };
        const panel = (name) => async (h) => { for (let i = 0; i < 6 && !document.querySelector(`#gh-request-modal.is-active [data-gh-panel="${name}"]`); i += 1) await next(h); await h.find(`#gh-request-modal.is-active [data-gh-panel="${name}"]`); await h.wait(300); };
        return {
          "con-10": gh("#ghiseu/nou", seq(service("003000118"), pjAdmin, cont, openActMenu("dec-terasa"))),
          "con-10a": gh("#ghiseu/nou", seq(service("003000118"), pjAdmin, cont, async (h) => { await h.scroll('[data-fo-intent-act="dec-terasa"]'); await h.wait(300); }), { ["con-in-procesare"]: "dec-terasa" }),
          "con-11": gh("#ghiseu/nou", appeal),
          "con-11a": gh("#ghiseu/nou", seq(appeal, next)),
          "con-12": gh("#ghiseu/nou", seq(appeal, reason, panel("documente"))),
          "con-13": gh("#ghiseu/nou", seq(appeal, reason, panel("verificare"))),
          "con-14": gh("#ghiseu/nou", seq(appeal, reason, panel("verificare"), ghReady, panel("confirmare"), async (h) => { await h.click("[data-gh-submit]"); await h.wait(600); })),
          "con-15": { flow: "back-office", as: "ansp-specialist-chisinau", hash: "#ghiseu/nou", ready: ".e-permits-empty, #gh-start-modal.is-active", run: null }
        };
      })(),
      "gh-02k": gh("#ghiseu/nou", seq(service("003000118"), pjAdmin, cont, chooseAct("act-izvoras", "Reperfectare"), next, async (h) => { await h.find('#gh-request-modal.is-active [data-gh-panel="detalii"]'); await h.wait(300); })),
      "gh-02w": gh("#ghiseu/gh-4790/detalii", async (h) => { await h.click("#gh-request-modal .e-permits-gh-sheet__actions [data-stack-menu-trigger]"); await h.click("[data-gh-change-process]"); }),
      /* the service list open (a fixed layer over the dialog: never cut by the modal body) */
      "gh-02q": gh("#ghiseu/nou", async (h) => { await h.click("#fo-gh-serviciu"); await h.wait(300); }),
      /* the sheet autosaves (ghiseu-autosave-csv-v1, as the FO): an edit → 1 s later „Salvat ca schiță · hh:mm” in the
         header (gh-02o); × right after an edit closes straight to «Dosare noi», the row's „Data ultimei modificări” =
         now (gh-02o1) — no „Salvezi schița?” dialog any more. „Schimbă” on the identity reopens the picker (gh-02p) */
      "gh-02o": gh("#ghiseu/gh-4812/detalii", seq(async (h) => { await h.fill("#fo-gh-obiect", "Cafeneaua „La Izvor”", { leave: false }); await h.wait(1500); })),
      "gh-02o1": gh("#ghiseu/gh-4812/detalii", seq(async (h) => { await h.fill("#fo-gh-obiect", "Cafeneaua „La Izvor”", { leave: false }); await h.click("[data-gh-sheet-close]"); await h.find("[data-registry-kind='ghiseu'] tr[data-workplace-row]"); await h.wait(400); })),
      "gh-02p": gh("#ghiseu/gh-4812/identificare", async (h) => { await h.click('#gh-request-modal .e-permits-fo-selected-role__change'); await h.find("#gh-start-modal.is-active [data-gh-panel]"); }),
      /* the request's first step „Date solicitant” (FO fo-01): identity cards, representative + basis (US-233 AC-15…22) and, on the same page, the contact (US-234) */
      "gh-03": gh("#ghiseu/nou", start(pjAdmin)),
      "gh-03a": gh("#ghiseu/nou", start(pjNoLink)),
      "gh-03b": gh("#ghiseu/nou", start(pjMpower)),
      "gh-03c": gh("#ghiseu/nou", seq(start(pf("2001002003004")), async (h) => { await h.click("[data-gh-rep-toggle]"); }, code("rep", "2004001234567"))),
      "gh-03d": gh("#ghiseu/nou", seq(start(pf("2001002003004")), async (h) => { await h.click("[data-gh-rep-toggle]"); }, code("rep", "9999999999999"))),
      "gh-03e": gh("#ghiseu/nou", seq(start(pjNoLink), next)),
      "gh-03f": gh("#ghiseu/nou", seq(start(pjNoLink), async (h) => { await h.click("[data-gh-procura]"); }, async (h) => { await h.click("#gh-request-modal [data-gh-save]"); })),
      "gh-03g": gh("#ghiseu/nou", seq(start(pjNoLink), async (h) => { await h.click("[data-gh-procura]"); }, async (h) => { await h.click("#gh-request-modal [data-gh-save]"); await h.wait(300); }, async (h) => { await h.click("#gh-request-modal .e-permits-gh-sheet__actions [data-stack-menu-trigger]"); await h.click("[data-gh-history]"); })),
      "gh-03h": gh("#ghiseu/nou", start(pjAdmin, "003000118", chooseAct("act-izvoras", "Prelungire"))),
      "gh-03i": gh("#ghiseu/nou", start(pjAdmin, "003000519")),
      /* „Prin procură” ticked: the FO boxed procură upload (empty · attached here · then Documente însoțitoare
         shows it already attached, without the „atașează copia” notice) — 2026-10-16 */
      "gh-03j": gh("#ghiseu/nou", seq(start(pjNoLink), async (h) => { await h.click("[data-gh-procura]"); await h.scroll("[data-gh-procura-doc]"); })),
      "gh-03k": gh("#ghiseu/nou", seq(start(pjNoLink), async (h) => { await h.click("[data-gh-procura]"); }, ghUpload("[data-gh-procura-doc]", "procura-scan.pdf", 640000), async (h) => { await h.scroll("[data-gh-procura-doc]"); })),
      "gh-03l": gh("#ghiseu/nou", seq(start(pjNoLink), async (h) => { await h.click("[data-gh-procura]"); }, ghUpload("[data-gh-procura-doc]", "procura-scan.pdf", 640000), async (h) => { /* the stepper is hidden on phones: dispatch the row's click directly */ document.querySelector('#gh-request-modal [data-gh-step="4"] [data-gh-goto]').click(); await h.wait(400); await h.find('[data-gh-doc="procura"] [data-fo-doc]'); })),
      /* registry down in the request's first step: the representative's lookup gets the same notice (gh-03m);
         a holder typed by hand keeps its „Introdus manual” tag on the role card (gh-03n) */
      "gh-03m": gh("#ghiseu/nou", seq(start(pfManual("2001002003004")), async (h) => { await h.click("[data-gh-rep-toggle]"); }, code("rep", "2004001234567")), { mconnect: "0" }),
      "gh-03n": gh("#ghiseu/nou", start(pfManual("2001002003004")), { mconnect: "0" }),
      /* ghiseu-roles-as-fo-v1 (user 2026-10-23): the FO role groups' „ⓘ” open — „Temeiul reprezentării” with MPower (gh-03b1),
         with the paper procură fallback (gh-03a1) and the PF „Reprezentant” (gh-03c1) */
      "gh-03b1": gh("#ghiseu/nou", seq(start(pjMpower), async (h) => { const b = document.querySelector("#gh-request-modal .e-permits-gh__basis .e-permits-fo-role-info"); b.click(); await h.wait(200); })),
      "gh-03a1": gh("#ghiseu/nou", seq(start(pjNoLink), async (h) => { const b = document.querySelector("#gh-request-modal .e-permits-gh__basis .e-permits-fo-role-info"); b.click(); await h.wait(200); })),
      "gh-03c1": gh("#ghiseu/nou", seq(start(pf("2001002003004")), async (h) => { await h.click("[data-gh-rep-toggle]"); }, code("rep", "2004001234567"), async (h) => { const b = document.querySelector("#gh-request-modal .e-permits-gh__rep .e-permits-fo-role-info"); b.click(); await h.wait(200); })),
      /* US-234 „Date de contact” on the same step: seed draft (scrolled to the contact), wrong phone / .ru email, MNotify missing values */
      "gh-04": gh("#ghiseu/gh-4812/identificare", async (h) => { await h.scroll("#gh-contact-title"); }),
      "gh-04a": gh("#ghiseu/nou", seq(start(pf("2001002003004")), async (h) => { await h.fill("#fo-gh-phone", "123", { leave: false }); await h.fill("#fo-gh-email", "maria.ceban@mail.ru", { leave: false }); }, next)),
      "gh-04b": gh("#ghiseu/nou", seq(start(pf("2004001234567")), async (h) => { await h.scroll("#gh-contact-title"); })),
      /* US-235 Detalii serviciu */
      "gh-05": gh("#ghiseu/gh-4812/detalii"),
      "gh-05a": gh("#ghiseu/gh-4812/detalii", next),
      "gh-05b": gh("#ghiseu/gh-4812/detalii", seq(async (h) => { await h.fill("#fo-gh-obiect", "Patiseria „Dulce Cahul”", { leave: false }); document.querySelector("[data-gh-panel] [data-fo-address-search]").foCascadeAddressFill({ district: "Raionul Cahul", locality: "Cahul" }); await h.wait(500); })),
      "gh-05c": gh("#ghiseu/gh-4790/detalii"),
      "gh-05d": gh("#ghiseu/gh-4812/detalii", seq(async (h) => { await h.click("#fo-gh-term"); await h.click("#fo-gh-term-list .e-permits-fo-select__option", "urgență"); await h.click('[data-gh-reduction="imm"]'); })),
      /* US-20 Documente însoțitoare */
      "gh-06": gh("#ghiseu/gh-4790/documente"),
      /* doc-name-open-v1 (GEAP 2.0 11818:21893 „cum descarcăm / previzualizăm documentele?”): the document NAME is the way
         into the viewer — hovered = underlined (gh-06h); a click on an uploaded one (gh-06i) / the signed MDocs extract
         (gh-06j, + signature card) opens the desk's document viewer with „Descarcă”. doc-card-hover-v1: the WHOLE card is
         the target (stretched name) → gh-06h = the hovered card (darker grey + underlined name), gh-06k = keyboard focus
         on the name = the focus ring on the card */
      "gh-06h": gh("#ghiseu/gh-4790/documente", async (h) => { (await h.find("#gh-request-modal [data-gh-doc] .e-permits-fo-doc-name")).setAttribute("data-demo-hover", ""); await h.wait(200); }),
      "gh-06k": gh("#ghiseu/gh-4790/documente", async (h) => { (await h.find("#gh-request-modal [data-gh-doc] .e-permits-fo-doc-name")).focus(); await h.wait(200); }),
      /* other-doc-saved-v1 (2026-10-25): „Alte documente” at the desk = the FO lifecycle — gh-06l a new one in EDIT (name,
         description, file, „Salvează”) · gh-06m SAVED = the required fields' look + „Editează” / red „Elimină” · gh-06n
         „Editează” again (+ „Anulează”) · gh-06o the saved one › „Elimină” = the confirm */
      /* other-doc-saved-v1 · how the desk uploads (Alexandr, GEAP 2.0): the same FO picker and upload flow — gh-06c
         „Adaugă fișier” → the picker on the device tab · gh-06d the picker on the MDocs tab · gh-06e a file uploading
         (the file-item Uploading card, progress held at 62 %) */
      "gh-06c": gh("#ghiseu/gh-4790/documente", ghPicker("upload")),
      "gh-06d": gh("#ghiseu/gh-4790/documente", ghPicker("library")),
      "gh-06e": gh("#ghiseu/gh-4790/documente", seq(ghPicker("upload"), async (h) => {
        const input = document.querySelector("[data-fo-doc-file-input]");
        const files = new DataTransfer();
        files.items.add(new File([new Uint8Array(2400000)], "planul-incaperilor-parter.pdf", { type: "application/pdf" }));
        input.files = files.files;
        input.dispatchEvent(new Event("change", { bubbles: true }));
        /* upload-modal-v1: the upload runs in the picker (held at 62 %) */
        await h.wait(900); document.activeElement?.blur?.();
      }), { incarcare: "pauza" }),
      "gh-06l": gh("#ghiseu/gh-4790/documente", ghOtherEdit),
      "gh-06m": gh("#ghiseu/gh-4790/documente", ghOtherSaved),
      "gh-06n": gh("#ghiseu/gh-4790/documente", seq(ghOtherSaved, async (h) => { await h.click("#gh-request-modal [data-fo-other-doc-card] [data-fo-edit-other-doc]"); await h.scroll("#gh-request-modal [data-fo-other-doc-card]"); })),
      "gh-06o": gh("#ghiseu/gh-4790/documente", seq(ghOtherSaved, async (h) => { await h.click("#gh-request-modal [data-fo-other-doc-card] .e-permits-fo-doc-field__actions [data-fo-remove-other-doc]"); await h.find("[data-fo-grid-confirm]:not([hidden])"); })),
      "gh-06i": gh("#ghiseu/gh-4790/documente", async (h) => { await h.click("#gh-request-modal [data-gh-doc] .e-permits-fo-doc-name"); await h.find("#dosar-detail-modal.is-active [data-dosar-doc-canvas]"); }),
      "gh-06j": gh("#ghiseu/gh-4790/documente", async (h) => { await h.click("#gh-request-modal [data-gh-doc] .e-permits-fo-mdocs__attachment .e-permits-fo-doc-name"); await h.find("#dosar-detail-modal.is-active [data-dosar-doc-canvas]"); }),
      "gh-06a": gh("#ghiseu/gh-4812/detalii", seq(async () => { window.GEAPGhiseu.fill("detalii"); }, (h) => h.wait(600), next, next)),
      "gh-06b": gh("#ghiseu/nou", seq(start(pjNoLink), async (h) => { await h.click("[data-gh-procura]"); }, next, async () => { window.GEAPGhiseu.fill("detalii"); }, (h) => h.wait(600), next)),
      /* US-236 Verificare */
      "gh-07": gh("#ghiseu/gh-4790/verificare"),
      "gh-07a": gh("#ghiseu/gh-4790/verificare", async (h) => { await h.click("[data-gh-paper]"); await h.find("#dosar-detail-modal.is-active [data-dosar-doc-canvas]"); }),
      "gh-07b": gh("#ghiseu/gh-4790/verificare", seq(async (h) => { await ghPaper(h); await h.click("[data-gh-msign]"); })),
      "gh-07c": gh("#ghiseu/gh-4790/verificare", ghReady),
      "gh-07d": gh("#ghiseu/gh-4790/verificare", next),
      /* doc-print-v1 (2026-12-08, Olesea on gh-07d): the print form in the shared viewer — Previzualizare + „Imprimă” ·
         „Descarcă” (gh-07a), the Detalii tab */
      "gh-07k": gh("#ghiseu/gh-4790/verificare", async (h) => { await h.click("[data-gh-paper]"); await h.find("#dosar-detail-modal.is-active [data-doc-viewer-print]"); await h.click('#dosar-detail-modal [data-doc-viewer-tab="data"]'); await h.find("#dosar-detail-modal .e-permits-doc-viewer--data"); }),
      /* a new request (demo prefill) jumped to Verificare from the stepper: every earlier step completed */
      "gh-07j": gh("#ghiseu/nou", seq(start(pjAdmin), async (h) => {
        /* the stepper row (desktop); phones hide the stepper (FO ≤960) — the same jump through the demo API */
        const row = document.querySelector('#gh-request-modal [data-gh-step] [data-gh-goto="5"][data-gh-free]');
        if (row && row.offsetParent) await h.click('#gh-request-modal [data-gh-step] [data-gh-goto="5"][data-gh-free]'); else window.GEAPGhiseu.go("verificare");
        await h.find('[data-gh-panel="verificare"]'); await h.wait(300);
      })),
      /* back with the footer (the stepper is hidden on phones), edit, forward again: signature + scan voided */
      "gh-07e": gh("#ghiseu/gh-4790/verificare", seq(ghReady, async (h) => { await h.click("[data-gh-prev]"); await h.click("[data-gh-prev]"); await h.fill("#fo-gh-obiect", "Cafeneaua „Izvoraș” (terasă nouă)", { leave: false }); await h.click("[data-gh-next]"); await h.click("[data-gh-next]"); })),
      "gh-07f": gh("#ghiseu/gh-4790/verificare", null, { msign: "0", olograf: "0" }),
      "gh-07g": gh("#ghiseu/gh-4790/verificare", async (h) => { await h.click("[data-gh-paper]"); await h.find("#dosar-detail-modal.is-active [data-gh-paper-retry]"); }, { mdocs: "0" }),
      /* document preview (2026-10-17): MDocs generating · the error closed (inline retry in the step) · page 2 of the
         paper request · the signed request (MSign JSON) */
      "gh-07g1": gh("#ghiseu/gh-4790/verificare", async (h) => { await h.click("[data-gh-paper]"); await h.find("#dosar-detail-modal.is-active [data-gh-paper-retry]"); document.querySelector("#dosar-detail-modal [data-close]")?.click(); await h.wait(400); }, { mdocs: "0" }),
      "gh-07a1": gh("#ghiseu/gh-4790/verificare", async (h) => { await h.click("[data-gh-paper]"); await h.find("#dosar-detail-modal.is-active .e-permits-empty"); }, { mdocs: "incarcare" }),
      "gh-07a2": gh("#ghiseu/gh-4790/verificare", async (h) => { await h.click("[data-gh-paper]"); const canvas = await h.find("#dosar-detail-modal.is-active [data-dosar-doc-canvas]"); await h.wait(200); const pages = canvas.querySelectorAll(".e-permits-doc-page"); canvas.scrollTop += pages[pages.length - 1].getBoundingClientRect().top - canvas.getBoundingClientRect().top - 16; }),
      "gh-07a3": gh("#ghiseu/gh-4790/verificare", seq(ghReady, async (h) => { await h.click('[data-gh-preview="signed"]'); await h.find("#dosar-detail-modal.is-active [data-dosar-doc-canvas]"); })),
      "gh-07h": gh("#ghiseu/gh-4790/verificare", seq(async (h) => { await ghPaper(h); }, ghUpload("[data-gh-olograf]", "cerere-semnata.pdf", 240000))),
      "gh-07i": gh("#ghiseu/gh-4790/verificare", seq(async (h) => { await ghPaper(h); await h.click("[data-gh-msign]"); }), { msignerr: "1" }),
      /* US-16 Livrare */
      "gh-08": gh("#ghiseu/gh-4790/verificare", seq(ghReady, next)),
      "gh-08a": gh("#ghiseu/gh-4790/verificare", seq(ghReady, next, async (h) => { await h.click("#gh-request-modal .e-permits-fo-delivery-paper"); await h.wait(300); await h.click('#gh-request-modal .e-permits-fo-delivery-option:has(input[value="courier"])'); await h.wait(400); })),
      /* US-237 Notă de plată (+ US-256 regenerare) */
      "gh-09": gh("#ghiseu/gh-4771/plata"),
      "gh-09a": gh("#ghiseu/gh-4771/plata", async (h) => { await h.click("[data-gh-mpay]"); }),
      "gh-09b": gh("#ghiseu/gh-4702/plata"),
      "gh-09c": gh("#ghiseu/gh-4702/plata", async (h) => { await h.click("[data-gh-regenerate]"); }),
      "gh-09d": gh("#ghiseu/gh-4771/livrare", seq(async (h) => { await h.click("#gh-request-modal .e-permits-fo-delivery-paper"); await h.wait(300); await h.click('#gh-request-modal .e-permits-fo-delivery-option:has(input[value="courier"])'); await h.wait(400); }, next), { taxa: "incompleta" }),
      /* US-238 Confirmare */
      "gh-10": gh("#ghiseu/gh-4765/plata", next),
      "gh-10a": gh("#ghiseu/gh-4771/plata", seq(async (h) => { await h.click("[data-gh-mpay]"); }, next, async (h) => { await h.click("[data-gh-submit]"); })),
      "gh-10b": gh("#ghiseu/gh-4765/plata", seq(next, async (h) => { await h.click("[data-gh-submit]"); }), { depunere: "eroare" }),
      "gh-10c": gh("#ghiseu/gh-4771/plata", seq(async (h) => { await h.click("[data-gh-mpay]"); }, next, async (h) => { await h.click("[data-gh-submit]"); }), { certerr: "1" }),
      /* finish-doc-error-filecard-v1: „Reîncearcă” → the generated certificate card, focus on „Vezi documentul” */
      "gh-10c1": gh("#ghiseu/gh-4771/plata", seq(async (h) => { await h.click("[data-gh-mpay]"); }, next, async (h) => { await h.click("[data-gh-submit]"); }, async (h) => { await h.click("[data-gh-cert-retry]"); }), { certerr: "1" }),
      "gh-10d": gh("#ghiseu/gh-4771/plata", seq(async (h) => { await h.click("[data-gh-mpay]"); }, next, async (h) => { await h.click("[data-gh-submit]"); }, async (h) => { await h.click('[data-gh-preview="cert"]'); })),
      "gh-10e": gh("#ghiseu/gh-4805"),
      /* US-240 Eliminare + US-239 reluare / eliminare automată */
      "gh-11": ghList(seq(menu("tr[data-workplace-row='gh-4812']"), async (h) => { await h.click('[data-gh-remove="gh-4812"]'); })),
      "gh-11a": ghList(seq(menu("tr[data-workplace-row='gh-4771']"), async (h) => { await h.click('[data-gh-remove="gh-4771"]'); }, async (h) => { await h.click("[data-gh-remove-confirm]"); })),
      "gh-11b": ghList(seq(menu("tr[data-workplace-row='gh-4812']"), async (h) => { await h.click('[data-gh-remove="gh-4812"]'); }, async (h) => { await h.fill("#fo-gh-remove-reason", "Solicitantul a renunțat la cerere."); }, async (h) => { await h.click("[data-gh-remove-confirm]"); })),
      /* row-menu-no-disabled-only-v1: the paid draft (C201201/2026) has no ⋮ — its only item („Elimină schița”) is unavailable */
      "gh-11c": ghList(async (h) => { await h.find("tr[data-workplace-row='gh-4765']"); }),
      "gh-11d": ghList(menu("tr[data-workplace-row='gh-4702']")),
      "gh-12": gh("#ghiseu/gh-4650"),
      /* no-continue-btn-v1: the draft ROW continues the request (no „Continuă” button) — gh-13 = Enter on the focused row,
         gh-13a = a click on the row, gh-13b = Space on a submitted row („Dosare nedistribuite”, no „Detalii”) */
      "gh-13": ghList(async (h) => { const row = await h.find("tr[data-workplace-row='gh-4790'][data-workplace-row-open]"); row.focus(); row.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); await h.find("[data-gh-panel='verificare']"); }),
      "gh-13a": ghList(async (h) => { await h.click("tr[data-workplace-row='gh-4790'] td[data-column='serviciu']"); await h.find("[data-gh-panel='verificare']"); }),
      "gh-13b": ghList(async (h) => { await h.click('[data-workplace-tab="submitted"]'); await h.wait(300); const row = await h.find("[data-registry-kind='ghiseu'] tr[data-workplace-row-open]"); row.focus(); row.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true })); await h.find("#gh-request-modal.is-active, [data-gh-panel]"); })
    };
  }
})();
