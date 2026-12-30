/* ---------------- Shared topbar popovers: Org switcher + Notifications ---------------- */

function closeAllTopbarPopovers(except) {
  document.querySelectorAll(".topbar-popover.open").forEach((p) => {
    if (p !== except) p.classList.remove("open");
  });
}

function wireTopbarToggle(btnId, popoverId) {
  const btn = document.getElementById(btnId);
  const popover = document.getElementById(popoverId);
  if (!btn || !popover) return;
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const willOpen = !popover.classList.contains("open");
    closeAllTopbarPopovers();
    popover.classList.toggle("open", willOpen);
  });
  popover.addEventListener("click", (e) => e.stopPropagation());
}

document.addEventListener("click", () => closeAllTopbarPopovers());

/* ---------------- Prototype control: organisation type ----------------
   Prototype only. The profile avatar opens a small menu to switch the
   organisation type the clinic portal is viewed as. Saved in localStorage
   and exposed as <html data-org-type="..."> plus window.isCommercialOrg().
   Pages react to the "orgtypechange" event. */
const ORG_TYPES = ["Commercial", "R&D", "Study"];
const ORG_TYPE_KEY = "protoOrgType";
function getOrgType() {
  let v = null;
  try { v = localStorage.getItem(ORG_TYPE_KEY); } catch (e) {}
  return ORG_TYPES.includes(v) ? v : "Study";
}
window.getOrgType = getOrgType;
window.isCommercialOrg = () => getOrgType() === "Commercial";
document.documentElement.dataset.orgType = getOrgType();

/* ---------------- Prototype control: medication configuration ----------------
   The two organisation settings set in the Backoffice (Organization > Display
   Settings). Together they give the version the clinic portal runs as:
     Demo              Medication Module on,  Care Recommendation on
                       -> clinic + patient medications, add / edit, Care Recommendations
     Commercial        Medication Module off, Care Recommendation off
                       -> no medication area, no Care Recommendation
     Commercial (new)  Medication Module on,  Care Recommendation off
                       -> view only: the medications the patient entered in the app
   Until changed here, the settings follow the organisation type (Commercial ->
   Commercial (new), R&D / Study -> Demo). Exposed as <html data-med-module,
   data-care-rec, data-med-mode> and window.getMedConfig(); pages react to the
   "medconfigchange" event. */
const MED_CFG_KEY = "protoMedConfig";
function getMedConfig() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(MED_CFG_KEY) || "null"); } catch (e) {}
  const commercial = getOrgType() === "Commercial";
  return {
    medicationModule: typeof saved?.medicationModule === "boolean" ? saved.medicationModule : true,
    careRec: typeof saved?.careRec === "boolean" ? saved.careRec : !commercial,
  };
}
/* "clinic" = Demo medications, "patient" = view-only patient list, "off" = no medication area */
const medModeOf = (c) => (!c.medicationModule ? "off" : c.careRec ? "clinic" : "patient");
function medVersionOf(c) {
  if (c.medicationModule && c.careRec) return "Demo";
  if (!c.medicationModule && !c.careRec) return "Commercial";
  if (c.medicationModule) return "Commercial (new)";
  return "Care Recommendation only";
}
function applyMedConfig() {
  const c = getMedConfig();
  const el = document.documentElement;
  el.dataset.medModule = c.medicationModule ? "on" : "off";
  el.dataset.careRec = c.careRec ? "on" : "off";
  el.dataset.medMode = medModeOf(c);
  return c;
}
function setMedConfig(next) {
  try {
    if (next) localStorage.setItem(MED_CFG_KEY, JSON.stringify(next));
    else localStorage.removeItem(MED_CFG_KEY);
  } catch (e) {}
  const c = applyMedConfig();
  document.dispatchEvent(new CustomEvent("medconfigchange", { detail: c }));
  return c;
}
window.getMedConfig = getMedConfig;
window.medVersion = () => medVersionOf(getMedConfig());
window.isPatientOwnedMeds = () => medModeOf(getMedConfig()) === "patient";
window.setMedConfig = setMedConfig;
applyMedConfig();

(function initOrgTypeControl() {
  const btn = document.getElementById("profileBtn");
  if (!btn || document.getElementById("profilePopover")) return;
  const pop = document.createElement("div");
  pop.className = "topbar-popover org-popover proto-popover";
  pop.id = "profilePopover";
  pop.innerHTML = `
    <p class="proto-popover-title">Prototype controls</p>
    <p class="proto-popover-sub">Organisation type</p>
    ${ORG_TYPES.map((t) => `
      <label class="org-radio-item">
        <input type="radio" name="protoOrgType" value="${t}" ${t === getOrgType() ? "checked" : ""} />
        <span class="radio-dot"></span>
        ${t}
      </label>`).join("")}`;
  btn.after(pop);
  pop.addEventListener("change", (e) => {
    if (e.target.name !== "protoOrgType") return;
    try { localStorage.setItem(ORG_TYPE_KEY, e.target.value); } catch (err) {}
    document.documentElement.dataset.orgType = e.target.value;
    document.dispatchEvent(new CustomEvent("orgtypechange", { detail: { type: e.target.value } }));
    // A new organisation type starts from its own default configuration.
    setMedConfig(null);
    closeAllTopbarPopovers();
  });
})();

/* Configuration switches, in the same Prototype controls menu (every page
   with the profile avatar). Switching keeps the menu open so both can be set. */
(function initMedConfigControl() {
  const pop = document.getElementById("profilePopover");
  if (!pop || pop.querySelector(".proto-config")) return;
  const box = document.createElement("div");
  box.className = "proto-popover-section proto-config";
  const row = (key, label) => `
    <label class="proto-config-row">
      <span>${label}</span>
      <span class="switch"><input type="checkbox" data-med-config="${key}" /><span class="switch-track"></span></span>
    </label>`;
  box.innerHTML = `
    <p class="proto-popover-sub">Configuration</p>
    ${row("medicationModule", "Medication Module")}
    ${row("careRec", "Display Care Recommendation")}
    <p class="proto-config-version">Version: <b></b></p>`;
  pop.append(box);
  const sync = () => {
    const c = getMedConfig();
    box.querySelectorAll("[data-med-config]").forEach((i) => { i.checked = !!c[i.dataset.medConfig]; });
    box.querySelector(".proto-config-version b").textContent = medVersionOf(c);
  };
  box.addEventListener("change", (e) => {
    const key = e.target.dataset.medConfig;
    if (!key) return;
    e.stopPropagation();
    setMedConfig({ ...getMedConfig(), [key]: e.target.checked });
  });
  document.addEventListener("medconfigchange", sync);
  sync();
})();

/* ---------------- EHR connection status (next to the page title) ----------------
   Same pill as the developed app: linked icon + green dot when at least one EHR
   is connected, broken-link icon + red dot when none is. Opens the EHR page,
   whose Connect / Disconnect actions save the state (js/ehr.js). */
(function initEhrStatus() {
  const title = document.querySelector(".topbar .page-title");
  if (!title || document.getElementById("ehrStatusLink")) return;
  const icon = (paths) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const LINK = `<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>`;
  const link = document.createElement("a");
  link.id = "ehrStatusLink";
  link.className = "topbar-ehr";
  link.href = "ehr.html";
  title.after(link);

  function render() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem("protoEhrConnections") || "null"); } catch (e) {}
    // Nothing saved yet: the EHR page starts with Epic connected.
    const names = Array.isArray(saved) ? saved.filter((c) => c.connected).map((c) => c.ehr) : ["Epic"];
    const on = names.length > 0;
    const text = on ? `EHR connected: ${names.join(", ")}` : "EHR not connected";
    link.classList.toggle("connected", on);
    link.title = text;
    link.setAttribute("aria-label", text);
    link.innerHTML = `${icon(on ? LINK : LINK + '<path d="M3 3l18 18"/>')}<span>EHR</span><span class="topbar-ehr-dot"></span>`;
  }
  document.addEventListener("ehrconnectionchange", render);
  window.addEventListener("storage", render);
  render();
})();

wireTopbarToggle("orgSwitchBtn", "orgPopover");
wireTopbarToggle("notifBtn", "notifPopover");
wireTopbarToggle("messagesBtn", "messagesPopover");
wireTopbarToggle("langBtn", "langPopover");
wireTopbarToggle("moreBtn", "morePopover");
wireTopbarToggle("profileBtn", "profilePopover");

const langPopoverEl = document.getElementById("langPopover");
if (langPopoverEl) {
  langPopoverEl.addEventListener("change", (e) => {
    if (e.target.name !== "lang") return;
    closeAllTopbarPopovers();
  });
}

/* ---------------- Notifications ---------------- */
const notifData = {
  foryou: [
    { avatar: "ER", cls: "notif-av-red", title: "New priority for Eric Rosso", time: "Today", unread: true },
    { avatar: "JH", cls: "notif-av-gray", title: "Dr. Ellen sent a message to John Hill", time: "1d", unread: false },
    { avatar: "JH", cls: "notif-av-gray", title: "Dr. Ellen sent a message to John Hill", time: "1d", unread: false },
    { avatar: "JH", cls: "notif-av-gray", title: "Dr. Ellen sent a message to John Hill", time: "1d", unread: false },
    { avatar: "JH", cls: "notif-av-gray", title: "Dr. Ellen sent a message to John Hill", time: "1d", unread: false },
  ],
  team: [
    { avatar: "AW", cls: "notif-av-darkgray", title: 'Abe Wong responded "Yes" to at least one of the clinical questions in the app', time: "Today", unread: false },
    { avatar: "JH", cls: "notif-av-gray", title: "Dr. Ellen created a care recommendation for John Hill", time: "1d", unread: false },
  ],
};

const notifUnreadTabCount = { team: 1, foryou: 1 };
let activeNotifTab = "foryou";

function renderNotifTabs() {
  const tabs = document.getElementById("notifTabs");
  if (!tabs) return;
  tabs.querySelectorAll(".notif-tab").forEach((tab) => {
    const key = tab.dataset.tab;
    const count = notifUnreadTabCount[key];
    const label = key === "team" ? "Team" : "For you";
    tab.textContent = count ? `${label} (${count} new)` : label;
    tab.classList.toggle("active", key === activeNotifTab);
  });
}

function renderNotifList() {
  const list = document.getElementById("notifList");
  if (!list) return;
  list.innerHTML = notifData[activeNotifTab]
    .map(
      (n) => `
      <div class="notif-item">
        <span class="notif-avatar ${n.cls}">${n.avatar}</span>
        <div class="notif-body">
          <p class="notif-item-title">${n.title}</p>
          <div class="notif-item-time">${n.time}</div>
        </div>
        <span class="notif-dot ${n.unread ? "unread" : "read"}"></span>
      </div>`
    )
    .join("");
}

function renderNotifications() {
  renderNotifTabs();
  renderNotifList();
}

renderNotifications();

const notifTabsEl = document.getElementById("notifTabs");
if (notifTabsEl) {
  notifTabsEl.addEventListener("click", (e) => {
    const tab = e.target.closest(".notif-tab");
    if (!tab) return;
    activeNotifTab = tab.dataset.tab;
    notifUnreadTabCount[activeNotifTab] = 0;
    renderNotifications();
  });
}

/* ---------------- Messages ---------------- */
const messagesData = [
  { avatar: "SM", cls: "notif-av-red", title: "Dr. Sarah Mitchell: Can you check John Hill's latest reading?", time: "10m", unread: true },
  { avatar: "JC", cls: "notif-av-gray", title: "Dr. James Carter: Thanks, following up with the patient now.", time: "1h", unread: true },
  { avatar: "AL", cls: "notif-av-darkgray", title: "Amanda Lee, RN: Care plan updated for Eric Rosso.", time: "3h", unread: false },
  { avatar: "EC", cls: "notif-av-gray", title: "Dr. Emily Chen: Shared a note on the compliance dashboard.", time: "1d", unread: false },
];

function renderMessages() {
  const list = document.getElementById("messagesList");
  if (!list) return;
  list.innerHTML = messagesData.length
    ? messagesData
        .map(
          (m) => `
      <div class="notif-item">
        <span class="notif-avatar ${m.cls}">${m.avatar}</span>
        <div class="notif-body">
          <p class="notif-item-title">${m.title}</p>
          <div class="notif-item-time">${m.time}</div>
        </div>
        <span class="notif-dot ${m.unread ? "unread" : "read"}"></span>
      </div>`
        )
        .join("")
    : `<p class="notif-empty">No messages.</p>`;
}

renderMessages();

/* ---------------- Support Ticket floating button ----------------
   Bottom-right floating shortcut to this clinic's own tickets (transcript:
   "if it is escalated we need a link to related support ticket" -- clinic
   staff need the same kind of quick access, scoped to tickets raised for
   their clinic rather than assigned to a patient). Skipped on support.html/
   ticket-detail.html since it would just be a shortcut to the page you're
   already on. Requires js/support-data.js (ticketList) loaded before this
   file. */
(function initSupportTicketFab() {
  return; // Disabled for now -- remove this line to bring the FAB back.
  if (typeof ticketList === "undefined") return;
  if (document.getElementById("supportTicketFab")) return;
  const page = location.pathname.split("/").pop();
  if (page === "support.html" || page === "ticket-detail.html") return;

  function currentOrg() {
    const checked = document.querySelector('input[name="org"]:checked');
    return (checked ? checked.value : "b01").toUpperCase();
  }

  function clinicTickets() {
    const org = currentOrg();
    return ticketList.filter((t) => t.type === "Clinic" && t.organization.toUpperCase() === org);
  }

  const fabIcon = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H3v-7a9 9 0 0 1 18 0v7h-3a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/><path d="M21 16v2a4 4 0 0 1-4 4h-5"/></svg>`;

  const wrap = document.createElement("div");
  wrap.className = "support-fab-wrap";
  wrap.id = "supportTicketFab";
  wrap.innerHTML = `
    <div class="support-fab-panel" id="supportFabPanel">
      <div class="support-fab-panel-head">
        <span>Clinic Support Tickets</span>
        <a href="support.html">View All</a>
      </div>
      <div class="support-fab-panel-list" id="supportFabList"></div>
    </div>
    <button type="button" class="support-fab" id="supportFabBtn" aria-label="Clinic support tickets">${fabIcon}</button>
  `;
  /* nurse-view.html and patient-data.html already have a bottom-right
     floating "+ Add Event" button -- stack this one above it instead of
     overlapping. */
  if (document.querySelector(".add-event-btn")) wrap.classList.add("support-fab-wrap-raised");

  document.body.appendChild(wrap);

  const fabBtn = document.getElementById("supportFabBtn");
  const fabList = document.getElementById("supportFabList");

  function renderFab() {
    const tickets = clinicTickets();
    const openCount = tickets.filter((t) => t.state !== "Resolved").length;
    fabBtn.classList.toggle("badge", openCount > 0);
    if (openCount > 0) fabBtn.dataset.count = openCount;
    else delete fabBtn.dataset.count;

    fabList.innerHTML = tickets.length
      ? tickets
          .slice(0, 5)
          .map(
            (t) => `
        <a class="support-fab-item" href="ticket-detail.html?id=${t.id}">
          <span class="support-fab-item-top">
            <span class="support-fab-item-id">${t.ticketId}</span>
            <span class="ticket-pill ${stateCellClass(t.state)}">${t.state}</span>
          </span>
          <span class="support-fab-item-issue">${t.issueType}</span>
        </a>`
          )
          .join("")
      : `<p class="support-fab-empty">No support tickets for this clinic.</p>`;
  }

  fabBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    closeAllTopbarPopovers();
    document.getElementById("supportFabPanel").classList.toggle("open");
  });
  wrap.addEventListener("click", (e) => e.stopPropagation());
  document.addEventListener("click", () => document.getElementById("supportFabPanel").classList.remove("open"));

  const orgPopoverEl = document.getElementById("orgPopover");
  if (orgPopoverEl) orgPopoverEl.addEventListener("change", (e) => { if (e.target.name === "org") renderFab(); });

  renderFab();
})();

/* ---------------- "More" menu info modals: View Version / Terms of Service /
   Privacy Notice / Instructions for Use. Built once and appended to <body>
   here (rather than duplicated into every page's HTML) since every clinic
   portal page loads this same script. */
(function initMoreMenuModals() {
  function buildModal(id, title, bodyHtml) {
    const overlay = document.createElement("div");
    overlay.className = "info-modal-overlay";
    overlay.id = id;
    overlay.innerHTML = `
      <div class="info-modal">
        <h2>${title}</h2>
        ${bodyHtml}
        <div class="info-modal-foot">
          <button type="button" class="btn-save enabled" data-close-info-modal>Close</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay || e.target.closest("[data-close-info-modal]")) overlay.classList.remove("open");
    });
    return overlay;
  }

  function wireInfoModal(triggerId, overlay) {
    const trigger = document.getElementById(triggerId);
    if (!trigger) return;
    trigger.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeAllTopbarPopovers();
      overlay.classList.add("open");
    });
  }

  const VERSIONS = [
    { label: "Client", value: "2.0.62.11" },
    { label: "Server", value: "2.0.203.9" },
    { label: "Report Microservice", value: "2.0.37.21" },
    { label: "Statistic Microservice", value: "1.0.39.2" },
    { label: "Audit Log Microservice", value: "2.0.3.2" },
    { label: "Settings Service", value: "1.0.35.5" },
    { label: "Session Recording Service", value: "1.0.22.10" },
    { label: "Engine Service", value: "2.0.33.19" },
    { label: "Clinic Microservice", value: "1.0.0.24" },
  ];

  wireInfoModal(
    "viewVersionBtn",
    buildModal(
      "viewVersionOverlay",
      "Versions",
      `<div class="version-list">${VERSIONS.map((v) => `<div class="version-row"><span>${v.label}</span><span>${v.value}</span></div>`).join("")}</div>`
    )
  );

  wireInfoModal(
    "termsOfServiceBtn",
    buildModal(
      "termsOfServiceOverlay",
      "Terms of Service",
      `<div class="info-modal-body">
        <p>By using the HearO clinic portal you agree to use it only for authorized patient care and administrative purposes, and to protect the confidentiality of any patient information you access.</p>
        <p>Full terms are provided to your organization at onboarding and are available from your account administrator.</p>
      </div>`
    )
  );

  wireInfoModal(
    "privacyNoticeBtn",
    buildModal(
      "privacyNoticeOverlay",
      "Privacy Notice",
      `<div class="info-modal-body">
        <p>Patient data in this portal is collected and processed solely to support clinical monitoring and care coordination, in line with applicable healthcare privacy regulations.</p>
        <p>Access is logged and limited to authorized care team members. Contact your privacy officer for the full policy.</p>
      </div>`
    )
  );

  wireInfoModal(
    "instructionsForUseBtn",
    buildModal(
      "instructionsForUseOverlay",
      "Instructions for Use",
      `<div class="info-modal-body">
        <p>Use the sidebar to navigate between the Dashboard, Patient List, Billing, Audit Trail, Manage Users, CTM and Support sections.</p>
        <p>For step-by-step device setup and monitoring guidance, see the Patient Onboarding Guide from the profile menu.</p>
      </div>`
    )
  );
})();
