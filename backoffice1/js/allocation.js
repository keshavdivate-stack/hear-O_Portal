/* ---------------- Tabs ---------------- */
document.querySelectorAll("#allocTabs .bo-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll("#allocTabs .bo-tab").forEach((t) => t.classList.remove("active"));
    document.querySelectorAll(".bo-tab-panel").forEach((p) => p.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add("active");
    /* Production applies to Current Patients, the search to Future Patients. */
    const isFuture = tab.dataset.tab === "future";
    document.getElementById("allocProductionField").hidden = isFuture;
    document.getElementById("allocOrgSearch").hidden = !isFuture;
  });
});

/* ---------------- Options ---------------- */
const allocConfigs = ["Final_Cordio_Testing_Main_Config_Updated", "90", "Main New8 no HQ Sensors Train 4.0 Zaza", "Main New8 HQ Sensors Train 4.0", "Legacy Config 3.2"];
const allocLangs = ["EN", "HE", "AR", "ES"];

/* Production on = production sites only; off = every site. */
const ALLOC_TEST_SITES = ["MKT", "Q01"];
const allocProductionToggle = document.getElementById("allocProductionToggle");
const allocInScope = (site) => !allocProductionToggle.checked || !ALLOC_TEST_SITES.includes(site);

/* "12/21/2026, 07:26 PM" */
function allocNow() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const h = d.getHours();
  return `${pad(d.getMonth() + 1)}/${pad(d.getDate())}/${d.getFullYear()}, ${pad(h % 12 || 12)}:${pad(d.getMinutes())} ${h < 12 ? "AM" : "PM"}`;
}

/* ---------------- Current patients ---------------- */
const ALLOC_PAGE_SIZE = 10;
const allocEditIcon = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.83 2.83 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>`;

const currentPatients = [
  { id: 0, username: "120-2001", language: "HE", creationDate: "10/31/2023", startDate: "11/01/2023", appConfig: "Final_Cordio_Testing_Main_Config_Updated", lastModified: "12/21/2026, 07:26 PM" },
  { id: 1, username: "120-2002", language: "EN", creationDate: "11/02/2023", startDate: "11/03/2023", appConfig: "Final_Cordio_Testing_Main_Config_Updated", lastModified: "12/21/2026, 07:26 PM" },
  { id: 2, username: "120-2003", language: "HE", creationDate: "11/12/2023", startDate: "", appConfig: "Final_Cordio_Testing_Main_Config_Updated", lastModified: "12/21/2026, 07:26 PM" },
  { id: 3, username: "120-2004", language: "HE", creationDate: "11/13/2023", startDate: "11/14/2023", appConfig: "Final_Cordio_Testing_Main_Config_Updated", lastModified: "12/21/2026, 07:26 PM" },
  { id: 4, username: "120-2005", language: "HE", creationDate: "11/20/2023", startDate: "11/21/2023", appConfig: "Final_Cordio_Testing_Main_Config_Updated", lastModified: "12/21/2026, 07:26 PM" },
  { id: 5, username: "120-2006", language: "HE", creationDate: "11/20/2023", startDate: "11/21/2023", appConfig: "Final_Cordio_Testing_Main_Config_Updated", lastModified: "12/21/2026, 07:26 PM" },
  { id: 6, username: "120-2007", language: "HE", creationDate: "11/23/2023", startDate: "11/24/2023", appConfig: "Final_Cordio_Testing_Main_Config_Updated", lastModified: "12/21/2026, 07:26 PM" },
  { id: 7, username: "120-2008", language: "HE", creationDate: "11/23/2023", startDate: "11/24/2023", appConfig: "Final_Cordio_Testing_Main_Config_Updated", lastModified: "12/21/2026, 07:26 PM" },
  { id: 8, username: "121-2001", language: "AR", creationDate: "01/05/2024", startDate: "01/05/2024", appConfig: "Main New8 no HQ Sensors Train 4.0 Zaza", lastModified: "09/20/2024, 12:05 PM" },
  { id: 9, username: "121-2002", language: "AR", creationDate: "01/07/2024", startDate: "01/07/2024", appConfig: "Main New8 HQ Sensors Train 4.0", lastModified: "01/07/2024, 08:00 AM" },
  { id: 10, username: "122-2001", language: "EN", creationDate: "02/11/2024", startDate: "02/11/2024", appConfig: "Legacy Config 3.2", lastModified: "09/21/2024, 02:22 PM" },
  { id: 11, username: "104-3001", language: "ES", creationDate: "02/18/2024", startDate: "02/19/2024", appConfig: "Main New8 no HQ Sensors Train 4.0 Zaza", lastModified: "10/02/2024, 10:15 AM" },
  { id: 12, username: "104-3002", language: "ES", creationDate: "02/22/2024", startDate: "02/22/2024", appConfig: "Main New8 HQ Sensors Train 4.0", lastModified: "11/15/2024, 05:30 PM" },
  { id: 13, username: "B03-4001", language: "HE", creationDate: "03/01/2024", startDate: "03/01/2024", appConfig: "Legacy Config 3.2", lastModified: "03/01/2024, 09:00 AM" },
  { id: 14, username: "B03-4002", language: "EN", creationDate: "03/04/2024", startDate: "03/05/2024", appConfig: "Main New8 no HQ Sensors Train 4.0 Zaza", lastModified: "12/19/2024, 01:45 PM" },
  { id: 15, username: "105-5001", language: "AR", creationDate: "03/10/2024", startDate: "03/10/2024", appConfig: "Main New8 HQ Sensors Train 4.0", lastModified: "02/03/2025, 11:00 AM" },
  { id: 16, username: "105-5002", language: "ES", creationDate: "03/14/2024", startDate: "03/15/2024", appConfig: "Legacy Config 3.2", lastModified: "03/14/2024, 08:30 AM" },
  { id: 17, username: "MKT-0219", language: "EN", creationDate: "04/15/2024", startDate: "04/16/2024", appConfig: "90", lastModified: "11/18/2026, 10:42 AM" },
  { id: 18, username: "Q01-0004", language: "EN", creationDate: "05/06/2024", startDate: "", appConfig: "90", lastModified: "12/02/2026, 03:15 PM" },
];

const allocSiteOf = (p) => p.username.split("-")[0];
const allocSites = [...new Set(currentPatients.map(allocSiteOf))].sort();
document.getElementById("allocSiteFilterMenu").innerHTML = buildBoFilterSelectOptions(allocSites, "All");
document.getElementById("allocLangFilterMenu").innerHTML = buildBoFilterSelectOptions(allocLangs, "All");

/* Staged: filters only take effect when Apply is clicked. */
let allocFilters = { site: "", language: "", search: "" };

function filteredCurrentPatients() {
  const f = allocFilters;
  return currentPatients.filter((p) =>
    allocInScope(allocSiteOf(p)) &&
    (!f.site || allocSiteOf(p) === f.site) &&
    (!f.language || p.language === f.language) &&
    p.username.toLowerCase().includes(f.search)
  );
}

const allocCurrentPager = boCreatePager(
  "allocCurrentRows",
  () => filteredCurrentPatients().map((r, i) => ({ r, i })),
  (e) => `
    <tr>
      <td>${e.r.username}</td>
      <td>${e.r.language}</td>
      <td>${e.r.creationDate}</td>
      <td>${e.r.startDate || "&mdash;"}</td>
      <td>${e.r.appConfig}</td>
      <td>${e.r.lastModified}</td>
      <td>
        <div class="bo-row-actions">
          <button class="bo-action-icon blue alloc-edit-btn" data-scope="current" data-id="${e.r.id}" aria-label="Edit">${allocEditIcon}</button>
        </div>
      </td>
    </tr>`,
  { pageSize: ALLOC_PAGE_SIZE, pageSizes: [10, 20, 50], emptyColspan: 7, emptyText: "No patients found." }
);

function applyAllocFilters() {
  allocFilters = {
    site: document.getElementById("allocSiteFilter").value,
    language: document.getElementById("allocLangFilter").value,
    search: document.getElementById("allocSearchInput").value.trim().toLowerCase(),
  };
  allocCurrentPager.resetPage();
  allocCurrentPager();
  allocBulkStatus.textContent = "";
  syncAllocBulkBtn();
}

document.getElementById("allocApplyBtn").addEventListener("click", applyAllocFilters);
document.getElementById("allocSearchInput").addEventListener("keydown", (e) => { if (e.key === "Enter") applyAllocFilters(); });
document.getElementById("allocClearFiltersBtn").addEventListener("click", () => {
  document.querySelectorAll("#allocFilters .bo-select").forEach(resetBoSelect);
  document.getElementById("allocSearchInput").value = "";
  applyAllocFilters();
});

/* ---------------- Update the list's configs ----------------
   Gives the selected config to every patient in the filtered list (all
   pages, not only the one on screen), after a confirmation. */
const allocBulkConfig = document.getElementById("allocBulkConfig");
const allocBulkBtn = document.getElementById("allocBulkBtn");
const allocBulkStatus = document.getElementById("allocBulkStatus");
const allocBulkOverlay = document.getElementById("allocBulkOverlay");
document.getElementById("allocBulkConfigMenu").innerHTML = buildBoSelectOptions(allocConfigs);

const allocPatientCount = (n) => `${n} ${n === 1 ? "patient" : "patients"}`;

function syncAllocBulkBtn() {
  allocBulkBtn.disabled = !allocBulkConfig.value || !filteredCurrentPatients().length;
}

function closeAllocBulk() {
  allocBulkOverlay.classList.remove("open");
  allocBulkBtn.focus();
}

allocBulkConfig.addEventListener("change", () => {
  allocBulkStatus.textContent = "";
  syncAllocBulkBtn();
});

allocBulkBtn.addEventListener("click", () => {
  document.getElementById("allocBulkText").textContent =
    `The app config of ${allocPatientCount(filteredCurrentPatients().length)} in the current list will change to "${allocBulkConfig.value}".`;
  allocBulkOverlay.classList.add("open");
  document.getElementById("allocBulkConfirm").focus();
});

document.getElementById("allocBulkConfirm").addEventListener("click", () => {
  const list = filteredCurrentPatients();
  const lastModified = allocNow();
  list.forEach((p) => Object.assign(p, { appConfig: allocBulkConfig.value, lastModified }));
  allocCurrentPager();
  allocBulkStatus.textContent = `${allocPatientCount(list.length)} updated.`;
  closeAllocBulk();
});

document.getElementById("allocBulkCancel").addEventListener("click", closeAllocBulk);
allocBulkOverlay.addEventListener("click", (e) => { if (e.target === allocBulkOverlay) closeAllocBulk(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && allocBulkOverlay.classList.contains("open")) closeAllocBulk(); });

applyAllocFilters();

/* ---------------- Future patients ---------------- */
const futurePatients = [
  { id: 0, name: "MKT", orgType: "R&D", dateCreated: "08/14/2019", appConfig: "Main New8 no HQ Sensors Train 4.0 Zaza", lastModified: "02/09/2025, 09:20 PM" },
  { id: 1, name: "120", orgType: "Production", dateCreated: "06/06/2023", appConfig: "Main New8 HQ Sensors Train 4.0", lastModified: "03/12/2025, 10:05 AM" },
  { id: 2, name: "121", orgType: "Production", dateCreated: "06/06/2023", appConfig: "Legacy Config 3.2", lastModified: "01/01/2025, 08:00 AM" },
  { id: 3, name: "ATP", orgType: "Study", dateCreated: "08/14/2019", appConfig: "Main New8 no HQ Sensors Train 4.0 Zaza", lastModified: "11/20/2024, 03:40 PM" },
  { id: 4, name: "B01", orgType: "Production", dateCreated: "06/26/2024", appConfig: "Main New8 HQ Sensors Train 4.0", lastModified: "02/05/2025, 09:20 AM" },
  { id: 5, name: "104", orgType: "Study", dateCreated: "06/12/2023", appConfig: "Legacy Config 3.2", lastModified: "09/17/2024, 01:11 PM" },
  { id: 6, name: "B03", orgType: "Production", dateCreated: "04/24/2022", appConfig: "Main New8 no HQ Sensors Train 4.0 Zaza", lastModified: "10/22/2024, 11:30 AM" },
  { id: 7, name: "105", orgType: "Production", dateCreated: "05/03/2022", appConfig: "Main New8 HQ Sensors Train 4.0", lastModified: "01/30/2025, 04:05 PM" },
  { id: 8, name: "MKT B01", orgType: "Production", dateCreated: "03/11/2021", appConfig: "Legacy Config 3.2", lastModified: "12/18/2024, 02:25 PM" },
  { id: 9, name: "ASF", orgType: "R&D", dateCreated: "03/11/2021", appConfig: "Main New8 no HQ Sensors Train 4.0 Zaza", lastModified: "04/09/2025, 12:00 PM" },
  { id: 10, name: "240", orgType: "Production", dateCreated: "04/24/2022", appConfig: "Main New8 HQ Sensors Train 4.0", lastModified: "02/27/2025, 10:45 AM" },
  { id: 11, name: "241", orgType: "Study", dateCreated: "05/03/2022", appConfig: "Legacy Config 3.2", lastModified: "01/14/2025, 09:55 AM" },
];

const allocOrgSearchInput = document.getElementById("allocOrgSearchInput");
const allocFuturePager = boCreatePager(
  "allocFutureRows",
  () => futurePatients.filter((p) => p.name.toLowerCase().includes(allocOrgSearchInput.value.trim().toLowerCase())).map((r, i) => ({ r, i })),
  (e) => `
    <tr>
      <td>${e.r.name}</td>
      <td>${e.r.orgType.replace("&", "&amp;")}</td>
      <td>${e.r.dateCreated}</td>
      <td>${e.r.appConfig}</td>
      <td>${e.r.lastModified}</td>
      <td>
        <div class="bo-row-actions">
          <button class="bo-action-icon blue alloc-edit-btn" data-scope="future" data-id="${e.r.id}" aria-label="Edit">${allocEditIcon}</button>
        </div>
      </td>
    </tr>`,
  { pageSize: ALLOC_PAGE_SIZE, pageSizes: [10, 20, 50], emptyColspan: 6, emptyText: "No organizations found." }
);
allocFuturePager();

allocProductionToggle.addEventListener("change", applyAllocFilters);
allocOrgSearchInput.addEventListener("input", () => {
  allocFuturePager.resetPage();
  allocFuturePager();
});

/* ---------------- Edit App Config popup ----------------
   Shared by both tabs: the patient or organization is shown read-only, only
   its app config can change. */
const allocEditOverlay = document.getElementById("allocEditOverlay");
const allocEditForm = document.getElementById("allocEditForm");
const allocEditUsername = document.getElementById("allocEditUsername");
const allocEditNameLabel = document.getElementById("allocEditNameLabel");
const allocSaveEditBtn = document.getElementById("allocSaveEdit");
const allocEditConfigSelect = document.querySelector('.bo-select[data-name="allocEditConfig"]');
let allocEditScope = null;
let allocEditId = null;

document.getElementById("allocEditConfigMenu").innerHTML = buildBoSelectOptions(allocConfigs);

function allocEditRow() {
  const list = allocEditScope === "future" ? futurePatients : currentPatients;
  return list.find((p) => p.id === allocEditId);
}

function openAllocEditModal(scope, id) {
  const list = scope === "future" ? futurePatients : currentPatients;
  const row = list.find((p) => p.id === id);
  if (!row) return;

  allocEditScope = scope;
  allocEditId = id;

  document.getElementById("allocEditTitle").textContent = scope === "future" ? "Edit Organization App Config" : "Edit Patient App Config";
  allocEditNameLabel.textContent = scope === "future" ? "Name" : "Username";
  allocEditUsername.value = scope === "future" ? row.name : row.username;
  setBoSelectValue(allocEditConfigSelect, row.appConfig, { silent: true });
  validateAllocEditForm();

  allocEditOverlay.classList.add("open");
}

function closeAllocEditModal() {
  allocEditOverlay.classList.remove("open");
  allocEditScope = null;
  allocEditId = null;
}

function validateAllocEditForm() {
  const row = allocEditRow();
  const config = allocEditConfigSelect.querySelector("input[type=hidden]").value;
  allocSaveEditBtn.disabled = !row || !config || config === row.appConfig;
}

allocEditForm.addEventListener("change", validateAllocEditForm);

function openAllocEdit(e) {
  const btn = e.target.closest(".alloc-edit-btn");
  if (!btn) return;
  openAllocEditModal(btn.dataset.scope, Number(btn.dataset.id));
}

document.getElementById("allocCurrentRows").addEventListener("click", openAllocEdit);
document.getElementById("allocFutureRows").addEventListener("click", openAllocEdit);

document.getElementById("allocCancelEdit").addEventListener("click", closeAllocEditModal);
document.getElementById("allocCloseEdit").addEventListener("click", closeAllocEditModal);
allocEditOverlay.addEventListener("click", (e) => { if (e.target === allocEditOverlay) closeAllocEditModal(); });

allocEditForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (allocSaveEditBtn.disabled) return;

  const scope = allocEditScope;
  const row = allocEditRow();
  if (row) {
    row.appConfig = allocEditConfigSelect.querySelector("input[type=hidden]").value;
    row.lastModified = allocNow();
  }

  closeAllocEditModal();
  if (scope === "future") allocFuturePager();
  else allocCurrentPager();
});
