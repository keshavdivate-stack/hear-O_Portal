/* ---------------- Ticket Detail page ----------------
   Full-screen view of a single ticket, laid out like the developed app: ID and
   type badge, then Ticket Info, Issue, Patient Device Info (Clinic Info on
   clinic tickets) and History. View-only: clinic users don't handle tickets
   here (no Handling panel) -- status, level, priority and assignment are
   managed in the back office. Ported from
   backoffice1/js/ticket-detail.js and adapted to the clinic portal's ticket
   shape (ticketList: ticketId, type, who, patientName, severity, state,
   created "dd.mm.yyyy", ...). */

function getTicketIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const id = Number(params.get("id"));
  return Number.isFinite(id) ? id : null;
}

const ticket = ticketList.find((t) => t.id === getTicketIdFromUrl());

/* The Back arrow returns to wherever the user actually came from (Support
   list, a notification, etc.) instead of always landing on the Tickets tab.
   When the referring page is part of this app, that page's URL wins --
   history.back() is used on click for a true back-nav, and the link's href
   falls back to that same URL for reload/new-tab cases with no history entry
   to go back to. With no usable in-app referrer, the link keeps its default
   "Support" destination. */
(function initTicketDetailBackLink() {
  const backLink = document.getElementById("ticketDetailBack");
  if (!backLink) return;
  const ref = document.referrer;
  if (!ref) return;
  try {
    const refUrl = new URL(ref);
    if (refUrl.origin !== location.origin) return;
    backLink.setAttribute("href", refUrl.pathname + refUrl.search);
    backLink.addEventListener("click", (e) => {
      if (window.history.length > 1) {
        e.preventDefault();
        window.history.back();
      }
    });
  } catch (e) {}
})();

if (!ticket) {
  document.getElementById("ticketDetailTitle").textContent = "Ticket not found";
  document.getElementById("ticketDetailLayout").innerHTML = `<div class="ticket-detail-card"><p style="margin:0; color:var(--gray-text);">This ticket doesn't exist or has been removed. <a href="support.html">Back to Support</a></p></div>`;
} else {
  ensureTicketHistory(ticket);
  deriveDefaultTier(ticket);

  function escapeHtml(text) {
    return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  /* One grey tile per field: [label, html] */
  const fieldTiles = (rows) => rows
    .map(([label, html]) => `<div class="ticket-detail-field"><label>${label}</label><span>${html || "—"}</span></div>`)
    .join("");

  /* ---------------- Header + Ticket Info ---------------- */
  function renderHeader() {
    document.getElementById("ticketDetailTitle").textContent = ticket.ticketId;
    const typeBadge = document.getElementById("ticketDetailType");
    typeBadge.textContent = ticket.type;
    typeBadge.hidden = false;
    document.title = `HearO | ${ticket.ticketId}`;

    /* Patient tickets link through to the patient's chart and show the contact
       details; clinic tickets were raised by a clinic user. */
    const isPatient = ticket.type === "Patient";
    const contact = isPatient ? patientContactInfo(ticket) : null;
    const createdFor = isPatient
      ? `<a class="ticket-view-link" href="patient-data.html?patient=${encodeURIComponent(ticket.patientName || ticket.who)}&pid=${encodeURIComponent(ticket.who)}">${escapeHtml(ticket.who)}</a>`
      : escapeHtml(ticket.who);
    document.getElementById("ticketInfoGrid").innerHTML = fieldTiles([
      ["Source", ticket.type],
      ["Status", `<span class="ticket-pill ${stateCellClass(ticket.state)}">${ticket.state}</span>`],
      ["Created For", createdFor],
      ...(contact ? [["Patient Mobile", contact.phone], ["Patient Email", contact.email]] : []),
      ["Origin", ticket.origin],
      ["Created", ticket.created],
    ]);
  }

  /* Patient contact: there's no real patient directory here, so the email is
     built from the patient's name on the ticket and the mobile is seeded off
     the patient ID -- the same patient always shows the same contact. */
  function patientContactInfo(t) {
    const rand = seededRandom(t.who || "patient");
    const [first, ...rest] = (t.patientName || "patient").toLowerCase().split(/\s+/);
    const local = [first, ...rest].join(".").replace(/[^a-z.]/g, "");
    return {
      email: `${local}@gmail.com`,
      phone: `+972-5${String(10000000 + Math.floor(rand() * 89999999)).slice(0, 8)}`,
    };
  }

  /* ---------------- Clinic Info ----------------
     The clinic/organization the ticket belongs to (ticket.organization is its
     org code). Values mirror the Organizations page's list
     (js/organizations.js: 121 / ATP / B01) and, for codes that list doesn't
     have, the HMO flag and date created from backoffice's org allocation list
     (backoffice1/js/allocation.js: 104 / B03 / 105). Anything still missing
     (phone, language) is seeded off the org code, so the same clinic always
     shows the same details on every one of its tickets. */
  const CLINIC_DIRECTORY = {
    "121": { study: "CHF", isHmo: true, phone: "08-6745431", lng: "AR", dateCreated: "06/06/2023" },
    "ATP": { study: "CHF", isHmo: false, phone: "0542199636", lng: "ES", dateCreated: "14/08/2019" },
    "B01": { study: "CHF", isHmo: true, phone: "0545030772", lng: "ES", dateCreated: "26/06/2024" },
    "104": { isHmo: false, dateCreated: "12/06/2023" },
    "B03": { isHmo: true, dateCreated: "24/04/2022" },
    "105": { isHmo: false, dateCreated: "03/05/2022" },
  };
  const CLINIC_LANGUAGES = { AR: "Arabic", EN: "English", ES: "Spanish" };

  function clinicInfoFor(orgCode) {
    const rand = seededRandom(`clinic-${orgCode}`);
    const digits = (n) => Array.from({ length: n }, () => Math.floor(rand() * 10)).join("");
    const seeded = {
      study: "CHF",
      isHmo: rand() < 0.5,
      phone: `05${Math.floor(rand() * 10)}-${digits(7)}`,
      lng: pickFrom(rand, Object.keys(CLINIC_LANGUAGES)),
      dateCreated: `${String(1 + Math.floor(rand() * 28)).padStart(2, "0")}/${String(1 + Math.floor(rand() * 12)).padStart(2, "0")}/${2019 + Math.floor(rand() * 6)}`,
    };
    return { ...seeded, ...CLINIC_DIRECTORY[orgCode] };
  }

  /* Software versions the clinic user was running when they raised a clinic
     ticket -- seeded off the ticket ID so a ticket always shows the same ones. */
  const CORDIO_SYSTEM_VERSIONS = ["3.1.5", "3.2.0", "3.2.7", "3.3.0", "3.4.1"];
  const CLINIC_PORTAL_VERSIONS = ["2.4.0", "2.5.1", "2.6.0", "2.6.3", "2.7.0"];

  function renderClinicInfo() {
    const info = clinicInfoFor(ticket.organization);
    const isClinicTicket = ticket.type === "Clinic";
    document.getElementById("clinicInfo").hidden = !isClinicTicket;
    document.getElementById("ticketClinicCordioField").hidden = !isClinicTicket;
    document.getElementById("ticketClinicPortalField").hidden = !isClinicTicket;
    if (isClinicTicket) {
      const rand = seededRandom(`${ticket.ticketId}-versions`);
      document.getElementById("ticketClinicCordioVersion").textContent = ticket.cordioVersion || pickFrom(rand, CORDIO_SYSTEM_VERSIONS);
      document.getElementById("ticketClinicPortalVersion").textContent = ticket.portalVersion || pickFrom(rand, CLINIC_PORTAL_VERSIONS);
    }
    document.getElementById("ticketClinicOrg").textContent = ticket.organization || "—";
    document.getElementById("ticketClinicStudy").textContent = info.study || "—";
    document.getElementById("ticketClinicHmo").textContent = info.isHmo ? "Yes" : "No";
    document.getElementById("ticketClinicPhone").textContent = info.phone || "—";
    document.getElementById("ticketClinicLanguage").textContent = CLINIC_LANGUAGES[info.lng] || info.lng || "—";
    document.getElementById("ticketClinicSince").textContent = info.dateCreated || "—";
  }

  /* ---------------- Issue ---------------- */
  function renderIssue() {
    document.getElementById("ticketDetailCategory").innerHTML = ticket.category
      ? `<span class="ticket-category-tag">${escapeHtml(ticket.category)}</span>`
      : "—";
    document.getElementById("ticketDetailIssueType").textContent = ticket.issueType || "—";
    document.getElementById("ticketDetailDescription").textContent = ticket.description || "—";
  }

  /* ---------------- Patient Device Info (patient tickets only) ---------------- */
  function renderDeviceInfo() {
    if (ticket.type !== "Patient") return;
    document.getElementById("patientDeviceInfo").hidden = false;
    document.getElementById("patientDeviceGrid").innerHTML = fieldTiles(
      buildDeviceInfo(ticket).map(([label, value]) => [label, value === "Denied" ? `<span class="is-disabled">${value}</span>` : value])
    );
  }

  /* ---------------- History ---------------- */
  function renderHistory() {
    document.getElementById("ticketDetailHistory").innerHTML = ticket.history
      .slice()
      .reverse()
      .map(
        (h) => `
        <div class="ticket-history-item">
          <span class="ticket-history-title">${h.title}</span>
          ${h.detail ? `<div class="ticket-history-detail">${escapeHtml(h.detail)}</div>` : ""}
          <span class="ticket-history-date">${h.date}</span>
        </div>`
      )
      .join("");
  }

  function renderAll() {
    renderHeader();
    renderClinicInfo();
    renderIssue();
    renderDeviceInfo();
    renderHistory();
  }
  renderAll();
}
