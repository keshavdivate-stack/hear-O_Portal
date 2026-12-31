/* ---------------- Settings > Application Config: shared popups ----------------
   Used by components.html and session-data.html:
   - field builders, whose data-key is a path into the form's draft object
     ("name", "messages.AR.0", ...)
   - cfgCreateForm(): the create / edit popup
   - cfgOpenDetails(): the read-only popup a table row opens */

const cfgIcon = (paths, size = 16) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
const CFG_EDIT_ICON = cfgIcon('<path d="M17 3a2.83 2.83 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>', 15);
const CFG_ARCHIVE_ICON = cfgIcon('<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8"/><path d="M10 13h4"/>');
const CFG_X_ICON = cfgIcon('<path d="M5 5L19 19M5 19L19 5"/>', 18);
const CFG_CLOCK_ICON = cfgIcon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>');
const CFG_CARET_ICON = cfgIcon('<path d="M6 9l6 6 6-6"/>');

const CFG_PAGER = { pageSize: 10, pageSizes: [10, 20, 50] };
const CFG_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

function cfgEsc(v) {
  return String(v == null ? "" : v)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
const cfgOrDash = (v) => (v === undefined || v === null || v === "" ? "—" : cfgEsc(v));

/* "12/21/2026, 07:26 PM" */
function cfgNow() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const h = d.getHours();
  return `${pad(d.getMonth() + 1)}/${pad(d.getDate())}/${d.getFullYear()}, ${pad(h % 12 || 12)}:${pad(d.getMinutes())} ${h < 12 ? "AM" : "PM"}`;
}

const cfgGet = (obj, path) => path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
function cfgSet(obj, path, value) {
  const keys = path.split(".");
  const last = keys.pop();
  keys.reduce((o, k) => (o[k] = o[k] || {}), obj)[last] = value;
}

/* ---------------- Table rows ---------------- */
function cfgRowActions(tabKey, idx, canEdit = true) {
  return `
    <div class="bo-row-actions">
      ${canEdit ? `<button type="button" class="bo-action-icon blue" data-act="edit" data-tab="${tabKey}" data-idx="${idx}" aria-label="Edit">${CFG_EDIT_ICON}</button>` : ""}
      <button type="button" class="bo-action-icon archive" data-act="archive" data-tab="${tabKey}" data-idx="${idx}" aria-label="Archive">${CFG_ARCHIVE_ICON}</button>
    </div>`;
}
const cfgRowOpen = (tabKey, idx) => `class="bo-row-clickable" tabindex="0" data-open-tab="${tabKey}" data-open-idx="${idx}"`;

/* actions: { edit, archive, open } -- each called with (tabKey, index). */
function cfgWireTables(actions) {
  const openRow = (tr) => actions.open(tr.dataset.openTab, Number(tr.dataset.openIdx));
  document.querySelectorAll(".bo-list-table tbody").forEach((tbody) => {
    tbody.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-act]");
      if (btn) { actions[btn.dataset.act](btn.dataset.tab, Number(btn.dataset.idx)); return; }
      const tr = e.target.closest("tr[data-open-tab]");
      if (tr) openRow(tr);
    });
    tbody.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target.matches("tr[data-open-tab]")) openRow(e.target);
    });
  });
}

/* ---------------- Field builders ---------------- */
const cfgLabel = (label, required) => `${cfgEsc(label)}${required ? ' <span class="cfg-required">*</span>' : ""}`;

function cfgInput(draft, key, label, { type = "text", required = true, placeholder = "" } = {}) {
  return `
    <div class="bo-modal-field">
      <label for="cfg-${key}">${cfgLabel(label, required)}</label>
      <input type="${type}" id="cfg-${key}" data-key="${key}" value="${cfgEsc(cfgGet(draft, key))}" placeholder="${cfgEsc(placeholder)}" dir="auto"${type === "number" ? ' step="any"' : ""}${required ? " data-required" : ""} />
    </div>`;
}

/* 24-hour HH:MM box; the colon is added while typing. */
function cfgTime(draft, key, label) {
  return `
    <div class="bo-modal-field">
      <label for="cfg-${key}">${cfgLabel(label, true)}</label>
      <div class="cfg-time">
        ${CFG_CLOCK_ICON}
        <input type="text" inputmode="numeric" maxlength="5" id="cfg-${key}" data-key="${key}" data-time data-required value="${cfgEsc(cfgGet(draft, key))}" placeholder="--:--" />
        <button type="button" data-clear="${key}" aria-label="Clear ${cfgEsc(label)}">${cfgIcon('<path d="M6 6L18 18M6 18L18 6"/>', 14)}</button>
      </div>
    </div>`;
}

/* options: strings, or { value, label }. Long lists get a
   search box; pass search (its placeholder) to always have one. */
function cfgSelectBox(draft, key, options, { required = false, placeholder = "Select", search } = {}) {
  const cur = cfgGet(draft, key) || "";
  const list = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  const chosen = list.find((o) => o.value === cur);
  return `
    <div class="bo-select">
      <button type="button" class="bo-select-trigger" id="cfg-${key}">
        <span class="bo-select-value${cur ? "" : " placeholder"}">${cur ? cfgEsc(chosen ? chosen.label : cur) : placeholder}</span>
        <svg class="bo-select-caret" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
      </button>
      <div class="bo-select-menu">${search || list.length > 6 ? `
        <div class="bo-multiselect-search cfg-search"><input type="text" placeholder="${search || "Search..."}" aria-label="${search || "Search"}" autocomplete="off" /></div>` : ""}${list.map((o) => `
        <div class="bo-select-option${o.value === cur ? " selected" : ""}" data-value="${cfgEsc(o.value)}">${cfgEsc(o.label)}
          <svg class="option-check" width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M4 12L9 17L20 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </div>`).join("")}</div>
      <input type="hidden" data-key="${key}" value="${cfgEsc(cur)}"${required ? " data-required" : ""} />
    </div>`;
}

const cfgSelect = (draft, key, label, options, opts = {}) => `
    <div class="bo-modal-field">
      <label for="cfg-${key}">${cfgLabel(label, opts.required !== false)}</label>
      ${cfgSelectBox(draft, key, options, { required: true, ...opts })}
    </div>`;

/* Message for lists that need at least one pick. listKeys: one or more draft
   lists, space separated; a pick in any of them is enough. The form keeps Save
   off until then. onEmpty: only show it once the list has no pickers left. */
const cfgNeedOne = (listKeys, text, onEmpty) =>
  `<p class="bo-field-error cfg-need" data-need="${listKeys}"${onEmpty ? " data-on-empty" : ""} hidden>${text}</p>`;

/* List of pickers, each with an × beside it, and an "+ Add" button.
   listKey points at an array in the draft; need is the message shown when
   the list is empty. */
function cfgPickList(draft, listKey, itemLabel, options, { need, search } = {}) {
  return cfgGet(draft, listKey).map((_, i) => `
    <div class="bo-dyn-list-item">
      <label for="cfg-${listKey}.${i}">${itemLabel} ${i + 1}</label>
      <div class="cfg-row">
        ${cfgSelectBox(draft, `${listKey}.${i}`, options, { search })}
        <button type="button" class="cfg-remove" data-list-remove="${listKey}" data-idx="${i}" aria-label="Remove ${itemLabel} ${i + 1}">${CFG_X_ICON}</button>
      </div>
    </div>`).join("") + (need ? cfgNeedOne(listKey, need, true) : "") + `<button type="button" class="cfg-add" data-list-add="${listKey}">+ Add ${itemLabel}</button>`;
}

function cfgWireSearch(input) {
  const select = input.closest(".bo-select");
  const options = [...select.querySelectorAll(".bo-select-option")];
  const filter = () => {
    const q = input.value.trim().toLowerCase();
    options.forEach((o) => { o.hidden = !o.textContent.toLowerCase().includes(q); });
  };
  input.addEventListener("input", filter);
  input.addEventListener("click", (e) => e.stopPropagation());
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") e.preventDefault(); });
  select.querySelector(".bo-select-trigger").addEventListener("click", () => {
    if (!select.classList.contains("open")) return;
    input.value = "";
    filter();
    input.focus({ preventScroll: true });
  });
}

const cfgHeading = (text) => `<h3 class="cfg-heading">${text}</h3>`;

/* One grey card per language. parts: [[key, label], ...] */
function cfgLangCards(draft, key, parts, columns) {
  return SD_LANGS.map((l) => `
    <section class="cfg-group">
      <h3>${l}</h3>
      <div class="cfg-lang-fields"${columns ? ` style="grid-template-columns:repeat(${columns},minmax(0,1fr))"` : ""}>
        ${parts.map(([part, label]) => cfgInput(draft, `${key}.${l}.${part}`, label)).join("")}
      </div>
    </section>`).join("");
}

/* ---------------- Create / edit popup ----------------
   open({ title, wide, draft, render, saveLabel, saveAsNew, onSave, onChange })
   - render(draft) returns the form's HTML
   - Save is off until every required field is filled; when editing, also
     until something changed. "Save As New" only needs the required fields.
   - onSave(draft, asNew)
   - onChange(key, draft) may return true to redraw the form */
function cfgCreateForm(overlay) {
  const form = overlay.querySelector("form");
  const body = overlay.querySelector(".bo-drawer-body");
  const title = overlay.querySelector("h2");
  const saveBtn = overlay.querySelector('[type="submit"]');
  const saveNewBtn = overlay.querySelector("[data-save-new]");
  let cfg = null;
  let initial = "";

  function validate() {
    const changed = JSON.stringify(cfg.draft) !== initial;
    let complete = [...body.querySelectorAll("[data-required]")].every((i) =>
      i.value.trim() && (!("time" in i.dataset) || CFG_TIME.test(i.value)));
    body.querySelectorAll("[data-need]").forEach((msg) => {
      const lists = msg.dataset.need.split(" ").map((key) => cfgGet(cfg.draft, key));
      const picked = lists.some((list) => list.some(Boolean));
      msg.hidden = picked || !("onEmpty" in msg.dataset ? !lists[0].length : changed || cfg.editing);
      if (!picked) complete = false;
    });
    saveBtn.disabled = !complete || (cfg.editing && !changed);
    saveNewBtn.disabled = !complete;
  }

  function render() {
    body.innerHTML = cfg.render(cfg.draft);
    body.querySelectorAll(".bo-select").forEach(wireBoSelect);
    body.querySelectorAll(".cfg-search input").forEach(cfgWireSearch);
    validate();
  }

  function close() { overlay.classList.remove("open"); }

  function save(asNew) {
    cfg.onSave(cfg.draft, asNew);
    close();
  }

  function setValue(key, value) {
    cfgSet(cfg.draft, key, value);
    if (cfg.onChange && cfg.onChange(key, cfg.draft)) render();
    else validate();
  }

  body.addEventListener("input", (e) => {
    const t = e.target;
    if (!t.dataset.key || t.type === "checkbox" || t.type === "hidden") return;
    if ("time" in t.dataset && e.inputType !== "deleteContentBackward") {
      const digits = t.value.replace(/\D/g, "").slice(0, 4);
      t.value = digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits;
    }
    setValue(t.dataset.key, t.value);
  });

  body.addEventListener("change", (e) => {
    const t = e.target;
    if (!t.dataset.key) return;
    if (t.type === "checkbox") setValue(t.dataset.key, t.checked);
    else if (t.type === "hidden") setValue(t.dataset.key, t.value);
  });

  body.addEventListener("click", (e) => {
    const add = e.target.closest("[data-list-add]");
    const remove = e.target.closest("[data-list-remove]");
    const clear = e.target.closest("[data-clear]");
    const set = e.target.closest("[data-set-key]");
    if (add) {
      cfgGet(cfg.draft, add.dataset.listAdd).push("");
    } else if (remove) {
      const list = cfgGet(cfg.draft, remove.dataset.listRemove);
      list.splice(Number(remove.dataset.idx), 1);
    } else if (clear) {
      cfgSet(cfg.draft, clear.dataset.clear, "");
    } else if (set) {
      cfgSet(cfg.draft, set.dataset.setKey, set.dataset.setValue);
      if (cfg.onChange) cfg.onChange(set.dataset.setKey, cfg.draft);
    } else {
      return;
    }
    render();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!saveBtn.disabled) save(false);
  });
  saveNewBtn.addEventListener("click", () => save(true));
  overlay.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", close));
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

  return {
    open(options) {
      cfg = options;
      title.textContent = cfg.title;
      overlay.classList.toggle("is-compact-form", !cfg.wide);
      overlay.classList.toggle("is-wide-form", !!cfg.wide);
      saveBtn.textContent = cfg.saveLabel;
      saveNewBtn.hidden = !cfg.saveAsNew;
      initial = JSON.stringify(cfg.draft);
      render();
      overlay.classList.add("open");
      body.scrollTop = 0;
    },
    render,
    get draft() { return cfg.draft; },
  };
}

/* ---------------- Read-only details popup ---------------- */
const cfgDetailsOverlay = document.createElement("div");
cfgDetailsOverlay.className = "bo-center-modal-overlay";
cfgDetailsOverlay.innerHTML = `
  <div class="bo-center-modal bo-info-modal cfg-details" role="dialog" aria-modal="true" aria-labelledby="cfgDetailsTitle">
    <div class="bo-center-modal-head">
      <div><h2 id="cfgDetailsTitle"></h2><p class="cfg-details-date"></p></div>
      <button type="button" class="bo-drawer-close" data-close aria-label="Close">${CFG_X_ICON}</button>
    </div>
    <div class="bo-info-body"></div>
    <div class="bo-center-modal-foot bo-center-modal-foot-divided">
      <button type="button" class="bo-btn-text" data-close>Close</button>
    </div>
  </div>`;
document.body.appendChild(cfgDetailsOverlay);
cfgDetailsOverlay.addEventListener("click", (e) => {
  if (e.target === cfgDetailsOverlay || e.target.closest("[data-close]")) cfgDetailsOverlay.classList.remove("open");
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") cfgDetailsOverlay.classList.remove("open"); });

function cfgOpenDetails({ title, created, html }) {
  cfgDetailsOverlay.querySelector("h2").textContent = title;
  const date = cfgDetailsOverlay.querySelector(".cfg-details-date");
  date.textContent = created ? `Date created: ${created}` : "";
  date.hidden = !created;
  const body = cfgDetailsOverlay.querySelector(".bo-info-body");
  body.innerHTML = html;
  cfgDetailsOverlay.classList.add("open");
  body.scrollTop = 0;
}

/* pairs: [[label, value], ...] */
const cfgInfoGrid = (pairs) => `<div class="bo-info-grid">${pairs.map(([label, value]) =>
  `<div class="bo-info-item"><span class="label">${cfgEsc(label)}</span><span class="value">${cfgOrDash(value)}</span></div>`).join("")}</div>`;

/* A cell given as an array shows one line per entry. */
const cfgLines = (list) => list.map((v) => `<div class="cfg-line">${cfgOrDash(v)}</div>`).join("");
function cfgTable(head, rows) {
  return `
    <div class="cfg-table">
      <table>
        <thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead>
        <tbody>${rows.length
          ? rows.map((r) => `<tr>${r.map((c) => `<td>${Array.isArray(c) ? cfgLines(c) : cfgLines([c])}</td>`).join("")}</tr>`).join("")
          : `<tr><td colspan="${head.length}" class="cfg-table-empty">No items</td></tr>`}</tbody>
      </table>
    </div>`;
}

const cfgAccordion = (title, html, open) => `
  <details class="cfg-acc"${open ? " open" : ""}>
    <summary>${title}${CFG_CARET_ICON}</summary>
    <div class="cfg-acc-body">${html}</div>
  </details>`;

/* IA error rows, shared by the IA Errors config and Main Config details. */
const cfgIaErrorTable = (errors) => cfgTable(
  ["Name", "Identifier", "Priority", "Rerecord Attempts", "Session Rerecord Attempts", "Rerecord Message", "Successful Rerecord Message", "Unsuccessful Rerecord Message"],
  errors.map((r) => [r.name, r.identifier, r.priority, r.rerecordAttempts, r.sessionRerecordAttempts,
    ...["regular", "successful", "unsuccessful"].map((k) => SD_LANGS.map((l) => r.messages[l][k]))])
);
