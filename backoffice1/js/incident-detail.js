/* ---------------- Incident Detail page ----------------
   One system-generated Incident, laid out like the developed app: Incident
   Summary, Impact (organizations and their patients) and Timeline. Reached
   from the Incidents tab's Incident ID link (?id=INC-000140). Read-only
   except for Escalate & Create Ticket. */
initBoSelects();

const params = new URLSearchParams(location.search);
const requestedId = params.get("id");
let currentIncident = incidents.find((i) => i.id === requestedId) || incidents[0];

function renderIncidentHeader() {
  document.getElementById("incDetailId").textContent = currentIncident.id;
  /* Already escalated or resolved: nothing left to escalate. */
  document.getElementById("incDetailCreateTaskBtn").hidden = currentIncident.status !== "Active";
  document.title = `HearO Backoffice | ${currentIncident.id}`;
}

function renderIncidentSummary() {
  document.getElementById("incDetailSummaryText").textContent = currentIncident.summary;
  document.getElementById("incDetailDetected").textContent = currentIncident.detectedAt;
  document.getElementById("incDetailPriorityKv").innerHTML = incPriorityPill(currentIncident.priority);
  document.getElementById("incDetailStatusKv").innerHTML = incStatusPill(currentIncident.status);
  document.getElementById("incDetailCategory").innerHTML = `<span class="td-category-tag">${currentIncident.category}</span>`;
  document.getElementById("incDetailIssueType").textContent = incIssueType(currentIncident);
}

/* ---------------- Impact ----------------
   Patient ids start with their organization's code (B03-5000), which is how
   they are grouped. Incidents raised per patient have no organization: all
   their patients are listed together. */
const INC_PATIENT_PAGE = 100;
let impactOrg = currentIncident.orgs[0] || "";
let impactShown = INC_PATIENT_PAGE;

function impactPatients() {
  const { orgs, patients } = currentIncident;
  return orgs.length > 1 ? patients.filter((p) => p.startsWith(`${impactOrg}-`)) : patients;
}

function renderImpactOrgs() {
  const { orgs } = currentIncident;
  const query = document.getElementById("incOrgSearch").value.trim().toLowerCase();
  const matches = orgs.filter((o) => o.toLowerCase().includes(query));
  document.getElementById("incOrgCount").textContent = `Organizations affected (${orgs.length})`;
  document.getElementById("incOrgHint").textContent = orgs.length ? "Select an organization to view its patients" : "This incident is not linked to an organization";
  document.getElementById("incOrgSearchWrap").hidden = orgs.length < 2;
  document.getElementById("incOrgList").innerHTML = matches.length || !orgs.length
    ? matches
        .map(
          (o) => `<button type="button" class="inc-org${o === impactOrg ? " selected" : ""}" data-org="${o}" aria-pressed="${o === impactOrg}">${o}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg></button>`
        )
        .join("")
    : `<p class="td-empty">No organizations match your search</p>`;
}

function renderImpactPatients() {
  const all = impactPatients();
  const query = document.getElementById("incPatientSearch").value.trim().toLowerCase();
  const matches = all.filter((p) => p.toLowerCase().includes(query));
  const left = matches.length - impactShown;
  document.getElementById("incPatientsTitle").textContent = impactOrg ? `Affected patients in ${impactOrg}` : "Affected patients";
  document.getElementById("incPatientsCount").textContent = `${all.length} ${all.length === 1 ? "patient" : "patients"}`;
  document.getElementById("incPatientGrid").innerHTML = matches.length
    ? matches.slice(0, impactShown).map((p) => `<span class="inc-patient">${p}</span>`).join("")
    : `<p class="td-empty">${query ? "No patients match your search" : "No affected patients"}</p>`;
  const more = document.getElementById("incShowMore");
  more.hidden = left <= 0;
  more.textContent = `Show more (${left} remaining)`;
}

function renderIncidentImpact() {
  renderImpactOrgs();
  renderImpactPatients();
}

document.getElementById("incOrgSearch").addEventListener("input", renderImpactOrgs);
document.getElementById("incPatientSearch").addEventListener("input", () => {
  impactShown = INC_PATIENT_PAGE;
  renderImpactPatients();
});
document.getElementById("incOrgList").addEventListener("click", (e) => {
  const btn = e.target.closest(".inc-org");
  if (!btn) return;
  impactOrg = btn.dataset.org;
  impactShown = INC_PATIENT_PAGE;
  document.getElementById("incPatientSearch").value = "";
  document.querySelectorAll(".inc-org").forEach((b) => {
    b.classList.toggle("selected", b === btn);
    b.setAttribute("aria-pressed", b === btn);
  });
  renderImpactPatients();
});
document.getElementById("incShowMore").addEventListener("click", () => {
  impactShown += INC_PATIENT_PAGE;
  renderImpactPatients();
});

/* Timeline entries read like the developed screen: what happened (with who
   did it), a detail line, the full date and time, and -- for an escalation --
   a link to the ticket it created. Seeded entries only carry a clock time or
   a step name, so the date comes from when the incident was detected (or
   resolved). */
function incTimelineDate(incident, time) {
  const detectedDay = incident.detectedAt.split(", ")[0];
  if (/^\d{1,2}:\d{2} [AP]M$/.test(time)) return `${detectedDay}, ${time}`;
  if (time === "Resolved" && incident.resolution) return incident.resolution.resolvedAt;
  if (time === "Detected" || time === "Acknowledged" || time === "Resolved") return incident.detectedAt;
  return time;
}

/* A resolved incident ends with who resolved it and how. */
function incTimelineEntries(incident) {
  const r = incident.status === "Resolved" && incident.resolution;
  if (!r) return incident.timeline;
  return [
    ...incident.timeline.filter((t) => !/incident resolved/i.test(t.text)),
    { time: "Resolved", text: `${r.resolvedBy} resolved incident`, detail: r.summary },
  ];
}

function renderIncidentTimeline() {
  const incident = currentIncident;
  document.getElementById("incDetailTimeline").innerHTML = incTimelineEntries(incident)
    .map((t) => {
      const detail = t.detail || (t.text === "Incident detected automatically" ? incident.summary : "");
      const ticketNo = t.ticketNo || (/escalated incident|moved to Escalated/i.test(t.text) && incident.relatedTickets && incident.relatedTickets.length ? incident.relatedTickets[incident.relatedTickets.length - 1].ticketNo : "");
      const ticket = ticketNo && (incident.relatedTickets || []).find((r) => r.ticketNo === ticketNo);
      return `<div class="bo-ticket-history-item">
        <span class="bo-history-title">${t.text}</span>
        ${detail ? `<div class="bo-history-detail">${detail}</div>` : ""}
        ${ticket ? `<a class="bo-history-link" href="${incTicketHref(ticket)}">Ticket ${ticketNo}</a>` : ""}
        <span class="bo-history-date">${incTimelineDate(incident, t.time)}</span>
      </div>`;
    })
    .join("");
}

function renderAll() {
  renderIncidentHeader();
  renderIncidentSummary();
  renderIncidentImpact();
  renderIncidentTimeline();
}
renderAll();

/* Deep link into a specific section, e.g. incident-detail.html?id=...#timeline */
if (location.hash) {
  const target = document.querySelector(location.hash);
  if (target) setTimeout(() => target.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
}

/* ---------------- Escalate & Create Ticket popup ----------------
   Fields and behavior live in support-incidents-common.js (shared with the
   Incidents list's row menu). */
const openEscalateDrawer = wireEscalateDrawer(() => currentIncident, renderAll);
document.getElementById("incDetailCreateTaskBtn").addEventListener("click", () => openEscalateDrawer(currentIncident));
