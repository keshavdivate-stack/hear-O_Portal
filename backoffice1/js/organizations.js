/* ---------------- Data ---------------- (see js/orgs-data.js, loaded before this file) */

/* ---------------- State ---------------- */
const ORG_PAGE_SIZE = 20;
let orgCurrentPage = 1;
let orgSortField = "fullName";
let orgSortDir = "asc";
let orgSearchTerm = "";
/* Active/Archived is its own tab, not a filter dropdown value -- archiving an
   org hides it from the working list without deleting it, and this is the
   only place it's still reachable (to review it or Unarchive it back in). */
let orgViewTab = "active";

function filteredOrgs() {
  const inView = orgs.filter((o) => !!o.archived === (orgViewTab === "archived"));
  if (!orgSearchTerm) return inView;
  const q = orgSearchTerm.toLowerCase();
  return inView.filter((o) => o.fullName.toLowerCase().includes(q) || o.name.toLowerCase().includes(q) || o.tag.toLowerCase().includes(q) || o.study.toLowerCase().includes(q));
}

/* dateCreated is stored "DD/MM/YYYY" -- parsed to a timestamp so Date
   Created sorts chronologically instead of lexicographically. */
function orgSortValue(o, field) {
  if (field === "target") return Number(o.target) || 0;
  if (field === "dateCreated") {
    const [d, m, y] = o.dateCreated.split("/").map(Number);
    return new Date(y, m - 1, d).getTime();
  }
  return o[field];
}

function sortedOrgs() {
  const list = [...filteredOrgs()];
  list.sort((a, b) => {
    const av = orgSortValue(a, orgSortField);
    const bv = orgSortValue(b, orgSortField);
    if (typeof av === "string") {
      return orgSortDir === "asc" ? av.localeCompare(bv, undefined, { numeric: true }) : bv.localeCompare(av, undefined, { numeric: true });
    }
    return orgSortDir === "asc" ? av - bv : bv - av;
  });
  return list;
}

const orgEsc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* ---------------- Render ---------------- */
/* On/off columns show a toggle that is disabled (read-only): on = blue, off = grey.
   Values are changed from Edit Organization, not from the table. */
const orgCheck = (id, field, on) =>
  `<label class="bo-switch bo-switch-readonly" title="Change from Edit Organization"><input type="checkbox" ${on ? "checked" : ""} disabled aria-label="${on ? "On" : "Off"}" /><span class="bo-switch-track"></span></label>`;
const orgKebabIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="5" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="19" r="1.7" fill="currentColor"/></svg>`;

/* Organizations without stored values: EHR is on when it has connections,
   Medication module off and Support on (as the developed table shows). */
orgs.forEach((o) => {
  if (o.ehrEnabled === undefined) o.ehrEnabled = (o.ehr || []).length > 0;
  if (o.medicationModule === undefined) o.medicationModule = false;
  if (o.supportModule === undefined) o.supportModule = true;
});

/* Switch changes are remembered in this browser (keyed by organization name),
   so flipping one sticks across reloads instead of snapping back. */
const ORG_SWITCH_FIELDS = ["onDashboard", "careRec", "ehrEnabled", "medicationModule", "supportModule"];
const ORG_SWITCH_STORE = "hearo_org_switches";
function loadOrgSwitches() {
  try { return JSON.parse(localStorage.getItem(ORG_SWITCH_STORE)) || {}; } catch (e) { return {}; }
}
function saveOrgSwitches(org) {
  try {
    const all = loadOrgSwitches();
    all[org.name] = Object.fromEntries(ORG_SWITCH_FIELDS.map((k) => [k, !!org[k]]));
    localStorage.setItem(ORG_SWITCH_STORE, JSON.stringify(all));
  } catch (e) { /* storage unavailable: the change still applies until reload */ }
}
(function applySavedOrgSwitches() {
  const saved = loadOrgSwitches();
  orgs.forEach((o) => {
    if (saved[o.name]) ORG_SWITCH_FIELDS.forEach((k) => { if (k in saved[o.name]) o[k] = saved[o.name][k]; });
  });
})();

function renderOrgs() {
  const list = sortedOrgs();
  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / ORG_PAGE_SIZE));
  orgCurrentPage = Math.min(orgCurrentPage, totalPages);

  const start = (orgCurrentPage - 1) * ORG_PAGE_SIZE;
  const pageItems = list.slice(start, start + ORG_PAGE_SIZE);

  document.getElementById("orgsRows").innerHTML = pageItems
    .map(
      (o) => `
      <tr>
        <td>${orgEsc(o.fullName)}</td>
        <td>${orgEsc(o.name)}</td>
        <td>${o.tag}</td>
        <td>${o.study}</td>
        <td>${o.target}</td>
        <td>${o.dateCreated}</td>
        <td>${o.authType}</td>
        <td>${o.type}</td>
        <td>${orgEsc(o.phone) || "&mdash;"}</td>
        <td class="mono">${orgEsc(o.latLng)}</td>
        <td>${orgEsc(o.docPath) || "&mdash;"}</td>
        <td>${orgCheck(o.id, "onDashboard", o.onDashboard)}</td>
        <td>${orgCheck(o.id, "careRec", o.careRec)}</td>
        <td>${orgCheck(o.id, "ehrEnabled", o.ehrEnabled)}</td>
        <td>${orgCheck(o.id, "medicationModule", o.medicationModule)}</td>
        <td>${orgCheck(o.id, "supportModule", o.supportModule)}</td>
        <td>
          <div class="bo-row-actions">
            <button class="bo-action-icon row-menu-trigger" data-id="${o.id}" aria-label="Row actions">${orgKebabIcon}</button>
          </div>
        </td>
      </tr>`
    )
    .join("");

  const rangeEnd = total === 0 ? 0 : Math.min(start + ORG_PAGE_SIZE, total);
  const rangeStart = total === 0 ? 0 : start + 1;
  document.getElementById("orgPageRangeLabel").textContent = `${rangeStart} – ${rangeEnd} of ${total}`;

  document.getElementById("orgFirstPage").disabled = orgCurrentPage === 1;
  document.getElementById("orgPrevPage").disabled = orgCurrentPage === 1;
  document.getElementById("orgNextPage").disabled = orgCurrentPage === totalPages;
  document.getElementById("orgLastPage").disabled = orgCurrentPage === totalPages;
}

renderOrgs();

/* ---------------- Search ---------------- */
document.getElementById("orgSearchInput").addEventListener("input", (e) => {
  orgSearchTerm = e.target.value.trim();
  orgCurrentPage = 1;
  renderOrgs();
});

/* ---------------- Active / Archived tabs ---------------- */
document.getElementById("orgViewTabs").addEventListener("click", (e) => {
  const btn = e.target.closest(".bo-tab");
  if (!btn || btn.classList.contains("active")) return;
  orgViewTab = btn.dataset.view;
  document.querySelectorAll("#orgViewTabs .bo-tab").forEach((b) => b.classList.toggle("active", b === btn));
  orgCurrentPage = 1;
  renderOrgs();
});

/* ---------------- Sort ---------------- */
document.querySelectorAll(".bo-list-table th.sortable").forEach((th) => {
  th.addEventListener("click", () => {
    const field = th.dataset.field;
    orgSortDir = orgSortField === field && orgSortDir === "asc" ? "desc" : "asc";
    orgSortField = field;
    renderOrgs();
  });
});

/* ---------------- Pagination ---------------- */
document.getElementById("orgFirstPage").addEventListener("click", () => { orgCurrentPage = 1; renderOrgs(); });
document.getElementById("orgPrevPage").addEventListener("click", () => { orgCurrentPage -= 1; renderOrgs(); });
document.getElementById("orgNextPage").addEventListener("click", () => { orgCurrentPage += 1; renderOrgs(); });
document.getElementById("orgLastPage").addEventListener("click", () => {
  orgCurrentPage = Math.ceil(filteredOrgs().length / ORG_PAGE_SIZE);
  renderOrgs();
});

/* ---------------- Row action dropdown ---------------- */
const orgRowMenu = document.getElementById("orgRowMenu");
let activeOrgRowId = null;

const orgRowMenuArchiveBtn = document.getElementById("orgRowMenuArchiveBtn");
const orgRowMenuSendUpdateBtn = document.getElementById("orgRowMenuSendUpdateBtn");
const orgRowMenuEditBtn = document.getElementById("orgRowMenuEditBtn");

document.getElementById("orgsRows").addEventListener("click", (e) => {
  const trigger = e.target.closest(".row-menu-trigger");
  if (!trigger) return;
  e.stopPropagation();
  activeOrgRowId = Number(trigger.dataset.id);

  const org = orgs.find((o) => o.id === activeOrgRowId);
  const isArchived = !!org?.archived;

  /* An archived organization is read-only -- the only action left for it is
     to bring it back, so every other row action is hidden while it's archived. */
  orgRowMenuSendUpdateBtn.hidden = isArchived;
  orgRowMenuEditBtn.hidden = isArchived;

  if (org) {
    orgRowMenuArchiveBtn.textContent = isArchived ? "Unarchive Organization" : "Archive Organization";
    orgRowMenuArchiveBtn.dataset.action = isArchived ? "unarchive" : "archive";
    orgRowMenuArchiveBtn.classList.toggle("danger", !isArchived);
  }

  const rect = trigger.getBoundingClientRect();
  orgRowMenu.style.top = `${rect.bottom + 6}px`;
  orgRowMenu.style.left = `${rect.right - 190}px`;
  orgRowMenu.classList.add("open");
});

document.addEventListener("click", (e) => {
  if (!orgRowMenu.contains(e.target)) orgRowMenu.classList.remove("open");
});

orgRowMenu.addEventListener("click", (e) => {
  const item = e.target.closest(".bo-row-menu-item");
  if (!item) return;
  orgRowMenu.classList.remove("open");
  if (item.dataset.action === "edit") openEditOrgModal(activeOrgRowId);
  if (item.dataset.action === "archive") {
    const org = orgs.find((o) => o.id === activeOrgRowId);
    if (!org) return;
    if (!confirm(`Archive organization "${org.name}"? It will move to the Archived Organizations tab.`)) return;
    org.archived = true;
    renderOrgs();
  }
  if (item.dataset.action === "unarchive") {
    const org = orgs.find((o) => o.id === activeOrgRowId);
    if (!org) return;
    org.archived = false;
    renderOrgs();
  }
});

/* ---------------- Custom selects (used inside the Add Organization drawer) ---------------- */
function setBoSelectValue(select, value, { silent = false } = {}) {
  const hiddenInput = select.querySelector("input[type=hidden]");
  const trigger = select.querySelector(".bo-select-value");
  const option = select.querySelector(`.bo-select-option[data-value="${CSS.escape(value)}"]`);

  select.querySelectorAll(".bo-select-option").forEach((o) => o.classList.remove("selected"));

  if (option) {
    option.classList.add("selected");
    /* Options with a second line (RPM Billing Model) keep both lines when picked. */
    const twoLine = option.querySelector(".bo-opt-two");
    if (twoLine) trigger.innerHTML = twoLine.outerHTML;
    else trigger.textContent = option.dataset.display || option.textContent.trim();
    trigger.classList.remove("placeholder");
  } else {
    trigger.textContent = trigger.dataset.placeholder || trigger.textContent;
    trigger.classList.add("placeholder");
  }

  hiddenInput.value = value || "";
  if (!silent) hiddenInput.dispatchEvent(new Event("change", { bubbles: true }));
}

function positionBoSelectMenu(select) {
  const trigger = select.querySelector(".bo-select-trigger");
  const menu = select.querySelector(".bo-select-menu");
  const rect = trigger.getBoundingClientRect();
  const menuHeight = Math.min(menu.scrollHeight, 220) + 12;
  const spaceBelow = window.innerHeight - rect.bottom;
  const openUpward = spaceBelow < menuHeight && rect.top > menuHeight;

  menu.style.position = "fixed";
  menu.style.left = `${rect.left}px`;
  menu.style.width = `${rect.width}px`;
  menu.style.top = openUpward ? "auto" : `${rect.bottom + 6}px`;
  menu.style.bottom = openUpward ? `${window.innerHeight - rect.top + 6}px` : "auto";
}

function resetBoSelect(select) {
  const hiddenInput = select.querySelector("input[type=hidden]");
  setBoSelectValue(select, "", { silent: true });
}

function closeAllBoSelects() {
  document.querySelectorAll(".bo-select.open").forEach((s) => s.classList.remove("open"));
}

function initBoSelects(root = document) {
  root.querySelectorAll(".bo-select").forEach((select) => {
    const trigger = select.querySelector(".bo-select-trigger");
    const valueEl = select.querySelector(".bo-select-value");

    valueEl.dataset.placeholder = valueEl.textContent.trim();

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = !select.classList.contains("open");
      closeAllBoSelects();
      if (willOpen) {
        select.classList.add("open");
        positionBoSelectMenu(select);
      }
    });

    select.addEventListener("click", (e) => {
      const option = e.target.closest(".bo-select-option");
      if (!option) return;
      setBoSelectValue(select, option.dataset.value);
      select.classList.remove("open");
    });
  });
}

document.addEventListener("click", closeAllBoSelects);
/* Capturing so a scroll of the page (which the menu, positioned fixed, would
   otherwise drift away from) closes it -- but ignore scrolls that happen
   inside the menu itself, i.e. someone scrolling its own option list. */
document.addEventListener("scroll", (e) => { if (!e.target.closest?.(".bo-select")) closeAllBoSelects(); }, true);
window.addEventListener("resize", closeAllBoSelects);

/* Phone country pickers: the value is the ISO code (several countries share a
   dial code), the closed box shows "IN +91". */
document.querySelectorAll("#addOrgForm .bo-select--country").forEach((select) => {
  select.querySelector(".bo-select-menu").innerHTML = COUNTRY_CODES.map(
    ([iso, name, dial]) =>
      `<div class="bo-select-option bo-country-option" data-value="${iso}" data-display="${iso} ${dial}"><span class="bo-country-iso">${iso}</span><span class="bo-country-name">${orgEsc(name)}</span><span class="bo-country-dial">${dial}</span></div>`
  ).join("");
});

initBoSelects();
document.querySelectorAll("#addOrgForm .bo-select--country").forEach((select) => addBoSelectSearch(select, "Search countries"));

/* ---------------- EHR Connection cards (up to 3 — Athena, ECW, Epic) ---------------- */
const EHR_OPTIONS_HTML = `
  <div class="bo-select-option" data-value="Athena">Athena<svg class="option-check" width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M4 12L9 17L20 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
  <div class="bo-select-option" data-value="ECW">ECW<svg class="option-check" width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M4 12L9 17L20 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
  <div class="bo-select-option" data-value="Epic">Epic<svg class="option-check" width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M4 12L9 17L20 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
`;
const EHR_ENV_OPTIONS_HTML = `
  <div class="bo-select-option" data-value="Sandbox">Sandbox<svg class="option-check" width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M4 12L9 17L20 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
  <div class="bo-select-option" data-value="Production">Production<svg class="option-check" width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M4 12L9 17L20 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
`;
const EHR_MAX = 3;

function ehrConnNameFieldHtml(prefix, n) {
  return `
    <div class="bo-modal-field">
      <label>Connection Name</label>
      <input type="text" name="${prefix}${n}ConnName" placeholder="Enter Connection Name" />
    </div>`;
}

function ehrBaseUrlFieldHtml(prefix, n) {
  return `
    <div class="bo-modal-field full" data-base-url-field hidden>
      <label>Base URL</label>
      <input type="text" name="${prefix}${n}Url" placeholder="Enter Base URL" />
    </div>`;
}

/* Base URL only applies to a live Production connection -- shown/hidden as the
   Environment select changes, driven off the "change" event setBoSelectValue fires. */
function wireEhrBaseUrlToggle(card, prefix, n) {
  const envInput = card.querySelector(`input[type=hidden][name="${prefix}${n}Env"]`);
  const baseUrlField = card.querySelector("[data-base-url-field]");
  if (!envInput || !baseUrlField) return;
  const sync = () => { baseUrlField.hidden = envInput.value !== "Production"; };
  envInput.addEventListener("change", sync);
  sync();
}

/* Scopes granted by the EHR (as listed on the URL the EHR/Epic sends back). */
const EHR_SCOPE_OPTIONS = ["openid", "fhirUser", "offline_access", "user/Patient.read", "user/Patient.write", "user/Practitioner.read", "user/PractitionerRole.read", "user/Organization.read", "user/Encounter.read", "user/RelatedPerson.read", "user/CareTeam.read", "user/CarePlan.read", "user/Goal.read", "user/Flag.read", "user/List.read", "user/AllergyIntolerance.read", "user/AllergyIntolerance.write", "user/Condition.read", "user/Condition.write", "user/Observation.read", "user/Observation.write", "user/MedicationRequest.read", "user/Medication.read", "user/MedicationDispense.read", "user/MedicationAdministration.read", "user/DocumentReference.read", "user/DocumentReference.write", "user/Binary.read"];
const EHR_SCOPE_CHECK_ICON = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M4 12L9 17L20 6" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function ehrScopeFieldHtml(prefix, n) {
  return `
    <div class="bo-modal-field full">
      <label>Scope</label>
      <div class="bo-multiselect" data-ehr-scope>
        <button type="button" class="bo-multiselect-trigger">
          <span class="bo-multiselect-value placeholder">Choose scope</span>
          <svg class="bo-select-caret" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
        </button>
        <div class="bo-multiselect-menu"></div>
        <input type="hidden" name="${prefix}${n}Scope" />
      </div>
    </div>`;
}

/* Menu is still display:none at this point (its "open" class hasn't been added
   yet), so scrollHeight would read 0 -- use the CSS max-height instead. */
const BO_SCOPE_MENU_MAX_HEIGHT = 174;
function positionEhrScopeMenu(container, maxHeight = BO_SCOPE_MENU_MAX_HEIGHT) {
  const rect = container.querySelector(".bo-multiselect-trigger").getBoundingClientRect();
  const menu = container.querySelector(".bo-multiselect-menu");
  const menuHeight = maxHeight + 12;
  const openUpward = window.innerHeight - rect.bottom < menuHeight && rect.top > menuHeight;

  menu.style.position = "fixed";
  menu.style.left = `${rect.left}px`;
  menu.style.width = `${rect.width}px`;
  menu.style.top = openUpward ? "auto" : `${rect.bottom + 6}px`;
  menu.style.bottom = openUpward ? `${window.innerHeight - rect.top + 6}px` : "auto";
}

function closeAllEhrScopes() {
  document.querySelectorAll(".bo-multiselect.open").forEach((el) => el.classList.remove("open"));
}

function initEhrScopes(root = document) {
  root.querySelectorAll("[data-ehr-scope]").forEach((container) => {
    const trigger = container.querySelector(".bo-multiselect-trigger");
    const valueEl = container.querySelector(".bo-multiselect-value");
    const menu = container.querySelector(".bo-multiselect-menu");
    const hidden = container.querySelector("input[type=hidden]");
    const placeholderText = valueEl.textContent.trim();
    const selected = new Set();

    function render() {
      menu.innerHTML = EHR_SCOPE_OPTIONS.map(
        (v) => `<label class="bo-multiselect-option${selected.has(v) ? " checked" : ""}" data-value="${v}">
          <span class="bo-multiselect-checkbox">${EHR_SCOPE_CHECK_ICON}</span> ${v}
        </label>`
      ).join("");
      const chosen = EHR_SCOPE_OPTIONS.filter((v) => selected.has(v));
      if (chosen.length) {
        valueEl.innerHTML = chosen
          .map((v) => `<span class="scope-chip">${v}<span class="scope-chip-x" role="button" aria-label="Remove ${v}" data-remove="${v}"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6L18 18M6 18L18 6"/></svg></span></span>`)
          .join("");
      } else {
        valueEl.textContent = placeholderText;
      }
      valueEl.classList.toggle("placeholder", chosen.length === 0);
      valueEl.classList.toggle("has-chips", chosen.length > 0);
      hidden.value = chosen.join(",");
    }

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const removeBtn = e.target.closest("[data-remove]");
      if (removeBtn) {
        selected.delete(removeBtn.dataset.remove);
        render();
        if (container.classList.contains("open")) positionEhrScopeMenu(container);
        return;
      }
      const willOpen = !container.classList.contains("open");
      closeAllEhrScopes();
      closeAllBoSelects();
      if (willOpen) {
        positionEhrScopeMenu(container);
        container.classList.add("open");
      }
    });

    menu.addEventListener("click", (e) => {
      const option = e.target.closest(".bo-multiselect-option");
      if (!option) return;
      e.stopPropagation();
      const v = option.dataset.value;
      if (selected.has(v)) selected.delete(v);
      else selected.add(v);
      render();
      positionEhrScopeMenu(container);
    });

    container.clearScope = () => { selected.clear(); render(); };
    render();
  });
}

document.addEventListener("click", (e) => {
  if (!e.target.closest(".bo-multiselect")) closeAllEhrScopes();
});
/* Ignore scrolls inside the menu itself -- otherwise scrolling its own
   option list bubbles up (in the capture phase) and closes the dropdown. */
document.addEventListener("scroll", (e) => { if (!e.target.closest?.(".bo-multiselect")) closeAllEhrScopes(); }, true);
window.addEventListener("resize", closeAllEhrScopes);

/* ---------------- Assign Users to Organization (Configuration step) ----------------
   Searchable checkbox list of the Manage Users directory. A new organization
   starts with the signed-in user assigned. */
const ORG_CURRENT_USER = "emily_carter";
const orgAssignUsers = document.getElementById("orgAssignUsers");
const orgAssignedUsernames = new Set();
const orgUserFullName = (u) => `${u.firstName} ${u.lastName}`.trim() || u.username;

/* The signed-in user is listed first, as in the developed app. */
const orgAssignableUsers = [...boUsers].sort((a, b) => (b.username === ORG_CURRENT_USER) - (a.username === ORG_CURRENT_USER));

orgAssignUsers.querySelector(".bo-multiselect-menu").innerHTML = `
  <div class="bo-multiselect-search"><input type="text" placeholder="Search users" aria-label="Search users" /></div>
  <div class="bo-multiselect-option" data-all><span class="bo-multiselect-checkbox">${EHR_SCOPE_CHECK_ICON}</span> All users</div>
  ${orgAssignableUsers.map((u) => `<div class="bo-multiselect-option" data-user="${u.username}"><span class="bo-multiselect-checkbox">${EHR_SCOPE_CHECK_ICON}</span><span class="bo-opt-two"><span>${orgUserFullName(u)}</span><small>${u.username}</small></span></div>`).join("")}
  <p class="bo-assign-empty" hidden>No users found</p>`;

function renderAssignedUsers() {
  const chosen = orgAssignableUsers.filter((u) => orgAssignedUsernames.has(u.username));
  const all = chosen.length === orgAssignableUsers.length;
  orgAssignUsers.querySelectorAll("[data-user]").forEach((o) => o.classList.toggle("checked", orgAssignedUsernames.has(o.dataset.user)));
  orgAssignUsers.querySelector("[data-all]").classList.toggle("checked", all);
  const valueEl = orgAssignUsers.querySelector(".bo-multiselect-value");
  valueEl.textContent = all ? "All users" : chosen.map(orgUserFullName).join(", ") || "Select users";
  valueEl.classList.toggle("placeholder", !chosen.length);
}

function setAssignedUsers(usernames) {
  orgAssignedUsernames.clear();
  usernames.forEach((u) => orgAssignedUsernames.add(u));
  renderAssignedUsers();
}

function filterAssignUsers(term) {
  const q = term.trim().toLowerCase();
  let shown = 0;
  orgAssignUsers.querySelectorAll("[data-user]").forEach((o) => {
    o.hidden = !o.textContent.toLowerCase().includes(q);
    if (!o.hidden) shown += 1;
  });
  orgAssignUsers.querySelector("[data-all]").hidden = !!q;
  orgAssignUsers.querySelector(".bo-assign-empty").hidden = shown > 0;
}

orgAssignUsers.querySelector(".bo-multiselect-trigger").addEventListener("click", () => {
  const willOpen = !orgAssignUsers.classList.contains("open");
  closeAllEhrScopes();
  if (!willOpen) return;
  const search = orgAssignUsers.querySelector(".bo-multiselect-search input");
  search.value = "";
  filterAssignUsers("");
  orgAssignUsers.classList.add("open");
  positionEhrScopeMenu(orgAssignUsers, 300);
  search.focus();
});
orgAssignUsers.querySelector(".bo-multiselect-search input").addEventListener("input", (e) => {
  e.stopPropagation();
  filterAssignUsers(e.target.value);
});
/* Enter in the search box must not submit the organization form. */
orgAssignUsers.querySelector(".bo-multiselect-search input").addEventListener("keydown", (e) => { if (e.key === "Enter") e.preventDefault(); });
orgAssignUsers.querySelector(".bo-multiselect-menu").addEventListener("click", (e) => {
  const option = e.target.closest(".bo-multiselect-option");
  if (!option) return;
  if ("all" in option.dataset) {
    setAssignedUsers(option.classList.contains("checked") ? [] : orgAssignableUsers.map((u) => u.username));
    return;
  }
  const { user } = option.dataset;
  if (!orgAssignedUsernames.delete(user)) orgAssignedUsernames.add(user);
  renderAssignedUsers();
});

/* Users who already have access to an organization (Manage Users > Organizations). */
function usersOfOrg(org) {
  return boUsers
    .filter((u) => u.allowedOrgs === "All Organizations" || String(u.allowedOrgs || "").split(" ").includes(org.name))
    .map((u) => u.username);
}

/* ---------------- Add Organization: full-screen stepper panel ---------------- */
const addOrgOverlay = document.getElementById("addOrgOverlay");
const addOrgForm = document.getElementById("addOrgForm");
const saveAddOrgBtn = document.getElementById("saveAddOrg");
const nextAddOrgBtn = document.getElementById("nextAddOrg");
const backAddOrgBtn = document.getElementById("backAddOrg");
const addOrgStepper = document.getElementById("addOrgStepper");
const addOrgStep5Btn = document.getElementById("addOrgStep5Btn");
const addOrgStep5Line = document.getElementById("addOrgStep5Line");
let addOrgStep = 1;

/* The EHR Connection Details step only exists while "Enable EHR connection"
   (Display Settings) is on -- so the step count isn't fixed, it depends on
   that toggle's current state. */
function addOrgStepCount() {
  return addOrgStep5Btn.hidden ? 4 : 5;
}

/* Shows/hides step 5 as the "Enable EHR connection" toggle changes. If the
   form is currently sitting on step 5 when it's switched off, step back to
   4 (the last real step) rather than leaving the user on a vanished step. */
function syncEhrStepVisibility() {
  const enabled = !!addOrgForm.enableEhrConnection?.checked;
  addOrgStep5Btn.hidden = !enabled;
  addOrgStep5Line.hidden = !enabled;
  if (!enabled && addOrgStep === 5) goToAddOrgStep(4);
}

function goToAddOrgStep(step) {
  const stepCount = addOrgStepCount();
  addOrgStep = Math.min(Math.max(step, 1), stepCount);

  addOrgForm.querySelectorAll(".bo-modal-section[data-step]").forEach((section) => {
    section.classList.toggle("step-active", Number(section.dataset.step) === addOrgStep);
  });

  addOrgStepper.querySelectorAll(".bo-step").forEach((step_) => {
    const n = Number(step_.dataset.stepNav);
    step_.classList.toggle("active", n === addOrgStep);
    step_.classList.toggle("done", n < addOrgStep);
  });
  addOrgStepper.querySelectorAll(".bo-step-line").forEach((line, i) => line.classList.toggle("done", i + 1 < addOrgStep));

  backAddOrgBtn.disabled = addOrgStep === 1;
  nextAddOrgBtn.hidden = addOrgStep === stepCount;
  saveAddOrgBtn.hidden = addOrgStep !== stepCount;

  addOrgForm.querySelector(".bo-fullscreen-body").scrollTo({ top: 0 });
}

/* Required fields of each step. Display Settings has none; the EHR step only
   counts while it is switched on. */
const ORG_REQUIRED = {
  1: ["fullName", "code", "defaultTag", "study"],
  2: ["statusChangeSettings", "target", "authType", "type", "defaultLanguage", "rpmBillingModel"],
  4: ["consentPath"],
  5: ["ehrName", "ehrEnv", "ehrClientId", "ehrClientSecret", "ehrConnName"],
};
const ORG_REQUIRED_FIELDS = Object.values(ORG_REQUIRED).flat();
const orgInput = (name) => addOrgForm.querySelector(`[name="${name}"]`);

function orgFieldMessage(name) {
  const value = orgInput(name).value.trim();
  if (!value) return "This field is required";
  if (name === "code" && !/^[A-Z0-9]{3}$/.test(value)) return "Organization code must be exactly 3 uppercase letters or digits";
  return "";
}

function showOrgFieldError(name, message) {
  const el = orgInput(name).closest(".bo-modal-field").querySelector(".bo-field-error");
  el.textContent = message;
  el.hidden = !message;
}

function checkOrgStep(step) {
  const messages = (ORG_REQUIRED[step] || []).map((name) => {
    const message = orgFieldMessage(name);
    showOrgFieldError(name, message);
    return message;
  });
  return !messages.some(Boolean);
}

/* Moves to a step; going forward stops at the first step on the way with
   something missing, with its fields marked. */
function tryGoToAddOrgStep(step) {
  for (let s = 1; s < step; s += 1) {
    if (!checkOrgStep(s)) return goToAddOrgStep(s);
  }
  goToAddOrgStep(step);
}

/* Production organizations have no care recommendations, so that switch is not
   offered for them, and Medication Module explains what it does instead. */
function syncOrgTypeSettings() {
  const production = orgInput("type").value === "Production";
  document.getElementById("orgCareRecField").hidden = production;
  document.getElementById("orgMedicationInfo").hidden = !production;
  if (production) addOrgForm.careRec.checked = false;
}

/* "+1-8778990636", "+18778990636" and local Israeli numbers ("052-2221836")
   all open as a country plus the rest of the number. */
const ORG_PREFERRED_COUNTRY = { "+1": "US", "+7": "RU", "+39": "IT", "+44": "GB", "+47": "NO", "+61": "AU" };
function splitOrgPhone(phone) {
  const text = String(phone || "").trim();
  if (!text) return { iso: "IN", number: "" };
  if (!text.startsWith("+")) return { iso: "IL", number: text.replace(/\D/g, "").replace(/^0/, "") };
  const digits = `+${text.replace(/\D/g, "")}`;
  const dial = COUNTRY_CODES.map((c) => c[2]).filter((d) => digits.startsWith(d)).sort((a, b) => b.length - a.length)[0];
  if (!dial) return { iso: "IN", number: digits.slice(1) };
  return { iso: ORG_PREFERRED_COUNTRY[dial] || COUNTRY_CODES.find((c) => c[2] === dial)[0], number: digits.slice(dial.length) };
}
function setOrgPhone(n, phone) {
  const { iso, number } = splitOrgPhone(phone);
  setBoSelectValue(addOrgForm.querySelector(`.bo-select[data-name="phone${n}Country"]`), iso, { silent: true });
  orgInput(`phone${n}`).value = number;
}
function getOrgPhone(n) {
  const number = orgInput(`phone${n}`).value.replace(/\D/g, "");
  return number ? `${COUNTRY_CODES.find((c) => c[0] === orgInput(`phone${n}Country`).value)[2]}-${number}` : "";
}

/* Add and Edit share this panel; editingOrgId is the organization being
   edited, or null when adding a new one. */
let editingOrgId = null;

function openAddOrgModal() {
  editingOrgId = null;
  document.getElementById("addOrgTitle").textContent = "Add Organization";
  saveAddOrgBtn.textContent = "Save";
  addOrgForm.reset();
  addOrgForm.querySelectorAll(".bo-select").forEach(resetBoSelect);
  syncEhrStepVisibility();
  Object.entries({ statusChangeSettings: "Automatic", authType: "Patient Clinic Report", rpmBillingModel: "RPM Treatment Management", ehrName: "Epic", ehrEnv: "Sandbox" }).forEach(([name, value]) =>
    setBoSelectValue(addOrgForm.querySelector(`.bo-select[data-name="${name}"]`), value, { silent: true })
  );
  setAssignedUsers([ORG_CURRENT_USER]);
  setOrgPhone(1, "");
  setOrgPhone(2, "");
  addOrgForm.querySelectorAll("[data-legacy]").forEach((o) => { o.hidden = true; });
  addOrgForm.querySelectorAll(".bo-secret-field").forEach((f) => {
    f.querySelector("input").type = "password";
    f.querySelector(".bo-secret-toggle").classList.remove("is-shown");
  });
  ORG_REQUIRED_FIELDS.forEach((name) => showOrgFieldError(name, ""));
  syncOrgTypeSettings();
  goToAddOrgStep(1);
  addOrgOverlay.classList.add("open");
}

/* Edit Organization: the same steps and fields as Add Organization,
   pre-filled with what the organization already has. */
function openEditOrgModal(id) {
  const org = orgs.find((o) => o.id === id);
  if (!org) return;
  openAddOrgModal();
  editingOrgId = id;
  document.getElementById("addOrgTitle").textContent = "Edit Organization";

  const f = addOrgForm;
  const select = (name, value) => {
    const el = f.querySelector(`.bo-select[data-name="${name}"]`);
    if (el && value) setBoSelectValue(el, value, { silent: true });
  };
  f.fullName.value = org.fullName;
  f.code.value = org.name;
  f.target.value = org.target ?? "";
  f.onDashboard.checked = !!org.onDashboard;
  f.careRec.checked = !!org.careRec;
  f.logTimeConfirmation.checked = !!org.logTimeConfirmation;
  f.medicationModule.checked = !!org.medicationModule;
  f.supportModule.checked = !!org.supportModule;
  setOrgPhone(1, org.phone);
  setOrgPhone(2, org.phone2);
  const [lat, lng] = (org.latLng || "").split("/").map((v) => v.trim());
  f.lat.value = lat || "";
  f.lng.value = lng || "";
  f.consentPath.value = org.docPath || "";
  select("type", org.type);
  select("study", org.study);
  select("defaultTag", org.tag);
  select("authType", org.authType);
  const legacyLanguage = f.querySelector(`[data-legacy][data-value="${org.lng}"]`);
  if (legacyLanguage) legacyLanguage.hidden = false;
  select("defaultLanguage", org.lng);
  select("statusChangeSettings", org.statusChangeSettings);
  select("rpmBillingModel", org.rpmBillingModel);
  setAssignedUsers(org.assignedUsers || usersOfOrg(org));

  /* EHR connection on turns on the EHR step, first connection pre-filled. */
  if (org.ehrEnabled) {
    f.enableEhrConnection.checked = true;
    syncEhrStepVisibility();
    const conn = org.ehrConnection || (org.ehr[0] && { name: org.ehr[0], env: "Sandbox", clientId: `${org.name.toLowerCase()}-client`, clientSecret: "sample-secret", connName: `${org.ehr[0]} ${org.name}` });
    if (conn) {
      select("ehrName", conn.name);
      select("ehrEnv", conn.env);
      f.ehrClientId.value = conn.clientId;
      f.ehrClientSecret.value = conn.clientSecret;
      f.ehrConnName.value = conn.connName;
    }
  }
  syncOrgTypeSettings();
}

function closeAddOrgModal() {
  addOrgOverlay.classList.remove("open");
}

/* A message goes away as soon as its field is right (the code's format is only
   checked again on Next, or while it is already marked). */
["input", "change"].forEach((type) =>
  addOrgForm.addEventListener(type, (e) => {
    const { name } = e.target;
    if (name === "type") syncOrgTypeSettings();
    if (ORG_REQUIRED_FIELDS.includes(name) && !orgFieldMessage(name)) showOrgFieldError(name, "");
  })
);
/* Leaving the code field checks its format straight away. */
orgInput("code").addEventListener("blur", (e) => { if (e.target.value.trim()) showOrgFieldError("code", orgFieldMessage("code")); });
addOrgForm.enableEhrConnection.addEventListener("change", syncEhrStepVisibility);

addOrgStepper.addEventListener("click", (e) => {
  const step = e.target.closest(".bo-step");
  if (!step) return;
  tryGoToAddOrgStep(Number(step.dataset.stepNav));
});

nextAddOrgBtn.addEventListener("click", () => {
  tryGoToAddOrgStep(addOrgStep + 1);
});

backAddOrgBtn.addEventListener("click", () => {
  goToAddOrgStep(addOrgStep - 1);
});

addOrgForm.addEventListener("submit", (e) => {
  e.preventDefault();
  /* Enter in a field on an earlier step acts as Next. */
  if (addOrgStep < addOrgStepCount()) { tryGoToAddOrgStep(addOrgStep + 1); return; }
  tryGoToAddOrgStep(addOrgStep);
  if (addOrgStep < addOrgStepCount() || !checkOrgStep(addOrgStep)) return;

  const f = addOrgForm;
  const value = (name) => orgInput(name).value.trim();
  let org = editingOrgId !== null && orgs.find((o) => o.id === editingOrgId);
  if (!org) {
    const today = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    org = { id: Math.max(...orgs.map((o) => o.id)) + 1, ehr: [], dateCreated: `${pad(today.getDate())}/${pad(today.getMonth() + 1)}/${today.getFullYear()}` };
    orgs.push(org);
  }
  Object.assign(org, {
    fullName: value("fullName"),
    name: value("code"),
    tag: value("defaultTag"),
    study: value("study"),
    statusChangeSettings: value("statusChangeSettings"),
    target: Number(value("target")) || 0,
    authType: value("authType"),
    type: value("type"),
    lng: value("defaultLanguage"),
    rpmBillingModel: value("rpmBillingModel"),
    assignedUsers: [...orgAssignedUsernames],
    onDashboard: f.onDashboard.checked,
    careRec: f.careRec.checked,
    logTimeConfirmation: f.logTimeConfirmation.checked,
    supportModule: f.supportModule.checked,
    medicationModule: f.medicationModule.checked,
    ehrEnabled: f.enableEhrConnection.checked,
    phone: getOrgPhone(1),
    phone2: getOrgPhone(2),
    latLng: `${value("lat") || 0} / ${value("lng") || 0}`,
    docPath: value("consentPath"),
  });
  if (org.ehrEnabled) {
    org.ehrConnection = { name: value("ehrName"), env: value("ehrEnv"), clientId: value("ehrClientId"), clientSecret: value("ehrClientSecret"), connName: value("ehrConnName") };
    org.ehr = [org.ehrConnection.name, ...org.ehr.slice(1).filter((n) => n !== org.ehrConnection.name)];
  }
  saveOrgSwitches(org);
  renderOrgs();
  closeAddOrgModal();
});

document.getElementById("openAddOrgBtn").addEventListener("click", openAddOrgModal);
document.getElementById("cancelAddOrg").addEventListener("click", closeAddOrgModal);
document.getElementById("closeAddOrgX").addEventListener("click", closeAddOrgModal);
addOrgOverlay.addEventListener("click", (e) => { if (e.target === addOrgOverlay) closeAddOrgModal(); });

/* ---------------- EHR Connection drawer (row-menu action) ----------------
   Shows only the "EHR Connection Details" fields directly, no stepper.
   Prefilled with the organization's existing EHR connections; capped at EHR_MAX. */
const ehrConnDrawerOverlay = document.getElementById("ehrConnDrawerOverlay");
const ehrConnForm = document.getElementById("ehrConnForm");
const ehrConnRowsWrap = document.getElementById("ehrConnRowsWrap");
const addEhrConnRowBtn = document.getElementById("addEhrConnRowBtn");
let ehrConnOrgId = null;
let ehrConnRowCount = 0;

function ehrConnRowFields() {
  return Array.from(ehrConnRowsWrap.querySelectorAll("[data-ehr-row]"));
}

function relabelEhrConnRows() {
  const fields = ehrConnRowFields();
  fields.forEach((field, i) => {
    field.querySelector(".bo-ehr-card-title").textContent = `EHR Connection ${i + 1}`;
    const removeBtn = field.querySelector(".bo-org-row-remove");
    removeBtn.hidden = fields.length === 1;
  });
  addEhrConnRowBtn.disabled = fields.length >= EHR_MAX;
  addEhrConnRowBtn.style.display = fields.length >= EHR_MAX ? "none" : "";
}

function addEhrConnRow(presetName) {
  if (ehrConnRowFields().length >= EHR_MAX) return;
  ehrConnRowCount += 1;
  const n = ehrConnRowCount;

  const card = document.createElement("div");
  card.className = "bo-ehr-card bo-ehr-card--plain";
  card.setAttribute("data-ehr-row", "");
  card.innerHTML = `
    <div class="bo-ehr-card-head">
      <span class="bo-ehr-card-title">EHR Connection</span>
      <button type="button" class="bo-org-row-remove" aria-label="Remove EHR connection">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6L18 18M6 18L18 6"/></svg>
      </button>
    </div>
    <div class="bo-modal-grid">
      <div class="bo-modal-field">
        <label>EHR Name</label>
        <div class="bo-select" data-name="ehrConn${n}Name">
          <button type="button" class="bo-select-trigger">
            <span class="bo-select-value placeholder">Choose</span>
            <svg class="bo-select-caret" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          <div class="bo-select-menu">${EHR_OPTIONS_HTML}</div>
          <input type="hidden" name="ehrConn${n}Name" />
        </div>
      </div>
      <div class="bo-modal-field">
        <label>Environment</label>
        <div class="bo-select" data-name="ehrConn${n}Env">
          <button type="button" class="bo-select-trigger">
            <span class="bo-select-value placeholder">Choose</span>
            <svg class="bo-select-caret" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          <div class="bo-select-menu">${EHR_ENV_OPTIONS_HTML}</div>
          <input type="hidden" name="ehrConn${n}Env" />
        </div>
      </div>
      <div class="bo-modal-field">
        <label>Client Id</label>
        <div class="bo-secret-field"><input type="password" name="ehrConn${n}ClientId" placeholder="Enter Client ID" autocomplete="off" /><button type="button" class="bo-secret-toggle" aria-label="Show value" title="Show"><svg class="eye-open" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg><svg class="eye-closed" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg></button></div>
      </div>
      <div class="bo-modal-field">
        <label>Client Secret</label>
        <div class="bo-secret-field"><input type="password" name="ehrConn${n}ClientSecret" placeholder="Enter Client Secret" autocomplete="off" /><button type="button" class="bo-secret-toggle" aria-label="Show value" title="Show"><svg class="eye-open" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg><svg class="eye-closed" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg></button></div>
      </div>
      <div class="bo-modal-field full">
        <label>Connection Name</label>
        <input type="text" name="ehrConn${n}ConnName" placeholder="Enter Connection Name" />
      </div>
      ${ehrScopeFieldHtml("ehrConn", n)}
      ${ehrBaseUrlFieldHtml("ehrConn", n)}
    </div>
  `;

  ehrConnRowsWrap.appendChild(card);
  initBoSelects(card);
  initEhrScopes(card);
  wireEhrBaseUrlToggle(card, "ehrConn", n);

  if (presetName) {
    setBoSelectValue(card.querySelector(`.bo-select[data-name="ehrConn${n}Name"]`), presetName, { silent: true });
  }

  card.querySelector(".bo-org-row-remove").addEventListener("click", () => {
    card.remove();
    relabelEhrConnRows();
  });

  relabelEhrConnRows();
}

addEhrConnRowBtn.addEventListener("click", () => addEhrConnRow());

function openEhrConnDrawer(orgId) {
  const org = orgs.find((o) => o.id === orgId);
  if (!org) return;
  ehrConnOrgId = orgId;

  ehrConnRowsWrap.innerHTML = "";
  ehrConnRowCount = 0;

  const existing = org.ehr && org.ehr.length ? org.ehr : [""];
  existing.forEach((name) => addEhrConnRow(name));

  ehrConnDrawerOverlay.classList.add("open");
}

function closeEhrConnDrawer() {
  ehrConnDrawerOverlay.classList.remove("open");
}

ehrConnForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const org = orgs.find((o) => o.id === ehrConnOrgId);
  if (!org) { closeEhrConnDrawer(); return; }

  const names = ehrConnRowFields()
    .map((field) => field.querySelector('input[type=hidden][name^="ehrConn"][name$="Name"]').value)
    .filter(Boolean);

  org.ehr = [...new Set(names)].slice(0, EHR_MAX);
  closeEhrConnDrawer();
  renderOrgs();
});

document.getElementById("cancelEhrConn").addEventListener("click", closeEhrConnDrawer);
document.getElementById("closeEhrConnX").addEventListener("click", closeEhrConnDrawer);
ehrConnDrawerOverlay.addEventListener("click", (e) => { if (e.target === ehrConnDrawerOverlay) closeEhrConnDrawer(); });

/* Client Id / Client Secret are hidden like a password; the eye shows or hides them. */
document.addEventListener("click", (e) => {
  const btn = e.target.closest(".bo-secret-toggle");
  if (!btn) return;
  const input = btn.parentElement.querySelector("input");
  const show = input.type === "password";
  input.type = show ? "text" : "password";
  btn.classList.toggle("is-shown", show);
  btn.setAttribute("aria-label", show ? "Hide value" : "Show value");
  btn.title = show ? "Hide" : "Show";
});
