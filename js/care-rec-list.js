/* ---------------- Care Recommendations screen: list ----------------
   Same layout as the developed app: status tabs, then one card per
   recommendation with every medication field, both instructions and an
   expandable history. Used by care-recommendation.html and
   ehr-integration/care-recommendation.html; load before care-recommendation.js,
   which holds the data (careRecs) and the create form. */
const REC_TABS = {
  all: "No care recommendations yet",
  recommended: "No new recommendations",
  "in-progress": "No recommendations in progress",
  completed: "No completed recommendations",
};
const REC_CHANGE = {
  new: { label: "New medication", cls: "is-new" },
  dose: { label: "Dose change", cls: "is-dose" },
  same: { label: "Current medication", cls: "is-same" },
};
let careRecFilter = "all";
const openRecHistories = new Set();

const recEsc = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* "2026-08-05" or "05 Aug 2026, 09:10 AM" -> "Aug 5, 2026" */
function recDate(value) {
  if (!value) return "";
  const iso = /^\d{4}-\d{2}-\d{2}/.test(value);
  const d = new Date(iso ? `${value.slice(0, 10)}T00:00` : String(value).split(",")[0]);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/* New medication, dose change or already taken: set on the sample data,
   otherwise worked out against the patient's current medications. */
function recMedChange(m) {
  if (m.change) return { type: m.change, from: m.previousAmount || "" };
  const now = medications.find((x) => x.name.toLowerCase() === String(m.name).trim().toLowerCase());
  if (!now) return { type: "new", from: "" };
  const norm = (s) => String(s || "").replace(/\s+/g, "").toLowerCase();
  return m.amount && norm(m.amount) !== norm(now.dose) ? { type: "dose", from: now.dose } : { type: "same", from: "" };
}

function recMedBox(m) {
  const change = recMedChange(m);
  const tag = REC_CHANGE[change.type];
  const days = Array.isArray(m.days) ? m.days : String(m.days || "").split(",").filter(Boolean);
  const amount = change.from ? `${recEsc(change.from)} <span aria-label="changed to">→</span> <b>${recEsc(m.amount)}</b>` : recEsc(m.amount);
  const field = (label, html, wide) => `<div class="recl-field${wide ? " is-wide" : ""}"><dt>${label}</dt><dd>${html || "—"}</dd></div>`;
  return `
    <div class="recl-med">
      <div class="recl-med-head"><span class="recl-tag ${tag.cls}">${tag.label}</span><span class="recl-med-name">${recEsc(m.name)}</span></div>
      <dl class="recl-fields">
        ${field("Amount", amount)}
        ${field("Dose", recEsc(m.dose))}
        ${field("Dose Form", recEsc(m.doseForm))}
        ${field("Route", recEsc(m.route))}
        ${field("Frequency", recEsc(m.frequency))}
        ${field("Dose Times", recEsc((m.doseTimes || []).filter(Boolean).join(", ")))}
        ${field("How Often", recEsc(days.length ? days.join(", ") : m.howOften))}
        ${field("Effective Date", recEsc(recDate(m.effectiveDateTime)))}
        ${field("End Date", m.endDate ? recEsc(recDate(m.endDate)) : "Ongoing")}
        ${field("Status", recEsc(m.status))}
        ${field("Drug Code", m.drugCodeValue ? recEsc(`${m.drugCodeType || ""} ${m.drugCodeValue}`.trim()) : "")}
        ${field("Note", recEsc(m.sig), true)}
      </dl>
    </div>`;
}

function recCard(rec) {
  const status = CARE_REC_STATUS[rec.status];
  const meds = careRecMeds(rec).filter((m) => m.name);
  const history = rec.activity || [];
  const open = openRecHistories.has(rec.id);
  const text = (title, value) => (value ? `<h4 class="recl-label">${title}</h4><p class="recl-text">${recEsc(value)}</p>` : "");
  const owner = rec.status === "completed" && rec.completedBy
    ? ` · Completed by ${recEsc(rec.completedBy)} on ${recEsc(recDate(rec.completedOn))}`
    : rec.pickedUpBy ? ` · Picked up by ${recEsc(rec.pickedUpBy)}` : "";
  return `
    <article class="recl-card">
      <div class="recl-head">
        <h3 class="recl-title">${recEsc(rec.title)}</h3>
        <span class="recl-status is-${rec.status}">${status.label}</span>
      </div>
      ${meds.length ? `<h4 class="recl-label">${meds.length > 1 ? "Medications" : "Medication"}</h4>${meds.map(recMedBox).join("")}` : ""}
      ${text("Instructions for patient", rec.instructionsPatient)}
      ${text("Instructions for care team", rec.instructionsCareTeam)}
      ${text("Adherence", rec.adherenceValue)}
      <div class="recl-foot">
        <span>Created by ${recEsc(rec.createdBy)} on ${recEsc(recDate(rec.createdAt))}${owner}</span>
        <button type="button" class="recl-history-btn" data-history="${rec.id}" aria-expanded="${open}" aria-controls="recHistory${rec.id}">
          <span>${open ? "Hide" : "Show"} history (${history.length})</span>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
        </button>
      </div>
      <ol class="recl-history" id="recHistory${rec.id}"${open ? "" : " hidden"}>
        ${history.map((a) => `
        <li>
          <div class="recl-history-what">${recEsc(a.label || a.text)}</div>
          ${a.note ? `<div class="recl-history-note">${recEsc(a.note)}</div>` : ""}
          <div class="recl-history-who">${recEsc(a.who)} · ${recEsc(a.when)}</div>
        </li>`).join("")}
      </ol>
    </article>`;
}

function renderSummaryList() {
  const list = careRecs.filter((r) => careRecFilter === "all" || r.status === careRecFilter).sort((a, b) => b.id - a.id);
  document.getElementById("recSummaryList").innerHTML = list.length
    ? list.map(recCard).join("")
    : `<div class="recl-empty">${REC_TABS[careRecFilter]}</div>`;
}

document.getElementById("recSummaryList").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-history]");
  if (!btn) return;
  const id = Number(btn.dataset.history);
  const open = !openRecHistories.has(id);
  if (open) openRecHistories.add(id);
  else openRecHistories.delete(id);
  btn.setAttribute("aria-expanded", String(open));
  btn.querySelector("span").textContent = btn.querySelector("span").textContent.replace(/^\w+/, open ? "Hide" : "Show");
  document.getElementById(`recHistory${id}`).hidden = !open;
});

/* ---------------- Status tabs ---------------- */
const recStatusTabs = document.getElementById("recStatusTabs");
function setRecFilter(value) {
  careRecFilter = value;
  recStatusTabs.querySelectorAll("[data-status]").forEach((t) => {
    const on = t.dataset.status === value;
    t.classList.toggle("active", on);
    t.setAttribute("aria-selected", String(on));
    t.tabIndex = on ? 0 : -1;
  });
  renderSummaryList();
}
recStatusTabs.addEventListener("click", (e) => {
  const tab = e.target.closest("[data-status]");
  if (tab) setRecFilter(tab.dataset.status);
});
recStatusTabs.addEventListener("keydown", (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step) return;
  const tabs = [...recStatusTabs.querySelectorAll("[data-status]")];
  const next = tabs[(tabs.indexOf(e.target.closest("[data-status]")) + step + tabs.length) % tabs.length];
  setRecFilter(next.dataset.status);
  next.focus();
});

/* ---------------- List <-> Create ---------------- */
function showRecPanel(name) {
  const create = name === "create";
  document.querySelectorAll(".rec-tab-panel").forEach((p) => p.classList.toggle("open", p.dataset.recPanel === name));
  document.querySelector(".rec-page-title").textContent = create ? "Create Care Recommendation" : "Care Recommendations";
  document.getElementById("recCreateBtn").hidden = create;
  document.querySelector(".rec-page-back").setAttribute("aria-label", create ? "Back to Care Recommendations" : "Back to Patient Chart");
  window.scrollTo(0, 0);
}
document.getElementById("recCreateBtn").addEventListener("click", () => showRecPanel("create"));
document.querySelector(".rec-page-back").addEventListener("click", (e) => {
  // View / Edit (opened from a chart) set their own back link.
  if (new URLSearchParams(location.search).get("mode")) return;
  if (!document.querySelector('.rec-tab-panel[data-rec-panel="create"]').classList.contains("open")) return;
  e.preventDefault();
  showRecPanel("summary");
});

/* View / Edit fills the form row by row, which moves focus down the page: start at the top */
if (new URLSearchParams(location.search).get("mode")) {
  window.addEventListener("load", () => {
    document.activeElement?.blur();
    window.scrollTo(0, 0);
  });
}
