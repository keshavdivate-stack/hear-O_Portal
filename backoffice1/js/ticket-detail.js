/* ---------------- Ticket Detail page ----------------
   Full-screen view of one Ticket, laid out like the developed app: a single
   column of cards (Ticket Info, Clinic Info, Issue, Handling, Patient Device
   Info, Patient Log, History). Reached from the Tickets tab's row / "View
   Ticket" action, or a deep link from the Support Dashboard / notifications
   (?ticket=TCK-xxxx&source=patient|clinic). */
initBoSelects();

function resolveTicketFromUrl() {
  const params = new URLSearchParams(location.search);
  const idParam = params.get("id");
  const ticketNo = params.get("ticket");
  const sourceParam = params.get("source");
  let source = sourceParam === "clinic" ? "clinic" : sourceParam === "patient" ? "patient" : null;

  if (idParam !== null && source) {
    const list = source === "patient" ? patientTickets : clinicTickets;
    const ticket = list.find((t) => t.id === Number(idParam));
    if (ticket) return { source, ticket };
  }

  if (ticketNo) {
    let match = null;
    if (source) match = (source === "patient" ? patientTickets : clinicTickets).find((t) => t.ticketNo === ticketNo);
    if (!match) {
      match = patientTickets.find((t) => t.ticketNo === ticketNo);
      if (match) source = "patient";
    }
    if (!match) {
      match = clinicTickets.find((t) => t.ticketNo === ticketNo);
      if (match) source = "clinic";
    }
    if (match) return { source, ticket: match };
  }

  return { source: "patient", ticket: patientTickets[0] };
}

let { source: currentSource, ticket: currentTicket } = resolveTicketFromUrl();

/* The developed Handling panel only offers Level 1 / Level 2, so a ticket
   seeded at Level 3 is shown (and saved) as Level 2 on this page. Done once
   up front so Save doesn't log a spurious "Level changed" entry for it. */
const HANDLING_TIERS = TIERS.filter((t) => t !== "Level 3");
if (currentTicket.tier === "Level 3") currentTicket.tier = "Level 2";

/* The Back arrow returns to wherever the user actually came from (Support
   Dashboard, the Tickets tab, a notification, an incident's related ticket,
   etc.) instead of always landing on the Tickets tab. When the referring page
   is part of this app, that page's URL wins -- history.back() is used on
   click so it's a true back-nav (preserves scroll/tab state), and the link's
   href falls back to that same URL for reload/new-tab cases where there's no
   history entry to go back to. With no usable in-app referrer, the link keeps
   its default "Tickets tab" destination. */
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

document.querySelector('.bo-select[data-name="ticketLevel"] .bo-select-menu').innerHTML = buildSelectOptions(HANDLING_TIERS);
document.querySelector('.bo-select[data-name="ticketStatus"] .bo-select-menu').innerHTML = buildSelectOptions(STATUSES);
document.querySelector('.bo-select[data-name="ticketPriority"] .bo-select-menu').innerHTML = buildSelectOptions(PRIORITIES);

/* Assignee choices narrow to whichever tier is currently selected in the
   Level field, so a ticket always lands on someone who actually works
   that tier. */
function populateTicketDetailAssignees(tier) {
  const menu = document.querySelector('.bo-select[data-name="ticketAssignedTo"] .bo-select-menu');
  menu.innerHTML = buildAgentSelectOptions(TIER_AGENTS[tier] || SUPPORT_AGENTS);
}

/* Every ticket routes to a level, and every level has people on it (TIER_AGENTS) --
   so Assigned To should never sit empty. Falls back to the tier's first agent
   whenever the stored assignee isn't actually on the currently selected tier. */
function defaultAssigneeForTier(tier) {
  return (TIER_AGENTS[tier] || SUPPORT_AGENTS)[0] || "";
}

/* Resolved tickets no longer need routing info -- hide Level/Assigned To
   rather than asking for values that don't matter anymore. */
function applyTicketDetailStatusVisibility(status) {
  const resolved = status === "Resolved";
  document.getElementById("ticketDetailLevelField").hidden = resolved;
  document.getElementById("ticketDetailAssignedToField").hidden = resolved;
}

/* Handling is always editable, so Save Changes (page header) compares the
   form against what was last rendered: it stays disabled until something
   actually changes. Assigned To and Note are required, but are checked when
   Save is clicked (see the submit handler) so the button turns primary on any edit. */
let ticketHandlingBaseline = null;

function readTicketHandlingForm() {
  const val = (name) => document.querySelector(`.bo-select[data-name="${name}"] input[type=hidden]`).value;
  return {
    status: val("ticketStatus"),
    priority: val("ticketPriority"),
    tier: val("ticketLevel"),
    assignedTo: val("ticketAssignedTo"),
    note: document.getElementById("ticketDetailRootCause").value.trim(),
  };
}

function validateTicketDetailForm() {
  const form = readTicketHandlingForm();
  applyTicketDetailStatusVisibility(form.status);
  const changed = !ticketHandlingBaseline || Object.keys(form).some((k) => form[k] !== ticketHandlingBaseline[k]);
  document.getElementById("saveTicketDetail").disabled = !changed;
  if (form.note !== "") document.getElementById("ticketDetailNoteError").hidden = true;
}

function renderTicketHeader() {
  document.getElementById("ticketDetailTitle").textContent = currentTicket.ticketNo;
  document.getElementById("ticketDetailTypeTag").textContent = ticketType(currentTicket);
  document.title = `HearO Backoffice | ${currentTicket.ticketNo}`;
}

/* Ticket Info + Issue cards. Patient tickets also show the patient's own
   contact info, so an agent can reach them without leaving the ticket. */
function renderTicketInfo() {
  const isPatient = currentSource === "patient";
  const contact = isPatient ? patientContactInfo(currentTicket.patientId) : null;
  const rows = [
    ["Type", ticketType(currentTicket)],
    ["Status", statusPill(currentTicket.status)],
    ["Priority", priorityPill(currentTicket.priority)],
    ["Organization", currentTicket.organization],
    ["Created For", currentTicket.who || (isPatient ? currentTicket.patientId : currentTicket.raisedBy)],
    ...(isPatient ? [["Patient Mobile", contact.phone], ["Patient Email", contact.email]] : []),
    ["Origin", originLabel[currentTicket.origin] || currentTicket.origin],
    ["Created", formatTicketCreated(currentTicket.createdDate)],
  ];
  document.getElementById("ticketDetailInfoGrid").innerHTML = rows
    .map(([k, v]) => `<div class="bo-kv-cell"><span class="k">${k}</span><span class="v">${v || "—"}</span></div>`)
    .join("");

  const category = ticketCategory(currentTicket);
  document.getElementById("ticketDetailCategory").innerHTML = category ? `<span class="td-category-tag">${category}</span>` : "—";
  document.getElementById("ticketDetailIssueType").textContent = currentTicket.issueType || "—";
  document.getElementById("ticketDetailDescription").textContent = currentTicket.description || "—";
}

/* ---------------- Recording (Voice Engine tickets only) ----------------
   Voice Engine issues are about the patient's spoken recording failing
   somewhere in the ASR pipeline, so the Issue card lets an agent listen to
   what the patient recorded. Every other category has nothing to play. */
const lrPlayIcon = `<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M6 4L20 12L6 20Z"/></svg>`;
const lrPauseIcon = `<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`;

function isRecordingIssue() {
  return currentSource === "patient" && ticketCategory(currentTicket) === "Voice Engine";
}


function formatRecordingTime(sec) {
  const s = Math.floor(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/* Fake playback for a list of .bo-rec-part rows (no real audio in the
   prototype): play animates that part's time + progress line, pause keeps
   its position, and playing one part stops any other in the same list.
   The recording is split into parts (Part 1, Part 2, ...). */
function createRecordingPlayer(partsEl) {
  let timer = null;

  function stop() {
    clearInterval(timer);
    timer = null;
    partsEl.querySelectorAll(".bo-rec-part").forEach((row) => {
      const btn = row.querySelector(".bo-rec-play");
      btn.classList.remove("playing");
      btn.innerHTML = lrPlayIcon;
      btn.setAttribute("aria-label", "Play");
      row.dataset.elapsedMs = 0;
      row.querySelector(".bo-rec-fill").style.width = "0%";
      row.querySelector(".bo-rec-time").textContent = `0:00 / ${formatRecordingTime(Number(row.dataset.durationMs) / 1000)}`;
    });
  }

  partsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".bo-rec-play");
    if (!btn) return;
    const row = btn.closest(".bo-rec-part");
    const wasPlaying = btn.classList.contains("playing");
    const resumeFromMs = Number(row.dataset.elapsedMs) || 0;

    /* Pausing keeps this part's position; playing a part stops any other. */
    clearInterval(timer);
    if (wasPlaying) {
      btn.classList.remove("playing");
      btn.innerHTML = lrPlayIcon;
      btn.setAttribute("aria-label", "Play");
      return;
    }
    stop();
    row.dataset.elapsedMs = resumeFromMs;

    const durationMs = Number(row.dataset.durationMs);
    const fillEl = row.querySelector(".bo-rec-fill");
    const timeEl = row.querySelector(".bo-rec-time");
    btn.classList.add("playing");
    btn.innerHTML = lrPauseIcon;
    btn.setAttribute("aria-label", "Pause");

    const startedAt = Date.now() - resumeFromMs;
    timer = setInterval(() => {
      const elapsedMs = Math.min(Date.now() - startedAt, durationMs);
      row.dataset.elapsedMs = elapsedMs;
      fillEl.style.width = `${(elapsedMs / durationMs) * 100}%`;
      timeEl.textContent = `${formatRecordingTime(elapsedMs / 1000)} / ${formatRecordingTime(durationMs / 1000)}`;
      if (elapsedMs >= durationMs) stop();
    }, 100);
  });

  return { stop };
}

/* Markup for one part row. */
function recordingPartRow(durationSec, index) {
  return `
      <div class="bo-rec-part" data-duration-ms="${durationSec * 1000}" data-elapsed-ms="0">
        <button type="button" class="bo-rec-play" aria-label="Play">${lrPlayIcon}</button>
        <span class="bo-rec-time">0:00 / ${formatRecordingTime(durationSec)}</span>
        <div class="bo-rec-track"><div class="bo-rec-fill"></div></div>
        <span class="bo-rec-label">Part ${index + 1}</span>
      </div>`;
}

/* Handling is always editable (see "Handling form wiring"). Resolved
   tickets drop the routing fields. */
function renderTicketHandling() {
  document.getElementById("ticketDetailRootCause").value = currentTicket.rootCause || "";
  setBoSelectValue(document.querySelector('.bo-select[data-name="ticketStatus"]'), currentTicket.status, { silent: true });
  setBoSelectValue(document.querySelector('.bo-select[data-name="ticketPriority"]'), currentTicket.priority, { silent: true });
  setBoSelectValue(document.querySelector('.bo-select[data-name="ticketLevel"]'), currentTicket.tier, { silent: true });
  populateTicketDetailAssignees(currentTicket.tier);
  const tierAgents = TIER_AGENTS[currentTicket.tier] || SUPPORT_AGENTS;
  const assignee = tierAgents.includes(currentTicket.assignedTo) ? currentTicket.assignedTo : defaultAssigneeForTier(currentTicket.tier);
  setBoSelectValue(document.querySelector('.bo-select[data-name="ticketAssignedTo"]'), assignee, { silent: true });
  ticketHandlingBaseline = readTicketHandlingForm();
  validateTicketDetailForm();
}

/* Newest first. A change reads "who, when", then one "Field: old → new" line
   per changed field and the note in a box. */
function renderTicketHistory() {
  const entries = ensureTicketHistory(currentTicket);
  const historyDate = (d) => (/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/.test(d) ? formatTicketCreated(d) : d);
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  document.getElementById("ticketDetailHistory").innerHTML = entries
    .slice()
    .reverse()
    .map(
      (h) => `
      <div class="td-history-item">
        <div class="td-history-head"><b>${h.title || h.by}</b><span>${historyDate(h.date)}</span></div>
        ${(h.changes || []).map((c) => `<div class="td-history-change"><b>${c.field}:</b> ${c.from} &rarr; <b>${c.to}</b></div>`).join("")}
        ${h.note ? `<div class="td-history-note">${esc(h.note)}</div>` : ""}
        ${h.title && h.by ? `<div class="td-history-by">by ${h.by}</div>` : ""}
      </div>`
    )
    .join("");
}

/* ---------------- Patient Log ----------------
   Matches the developed screen: From / To dates + "Clear dates" on top,
   then the app's daily SUPPORT.log files listed on the left (newest first)
   with the selected file's lines on the right. None of it is real telemetry -- files and recordings are seeded
   off the ticket's "Created For" id (same ticket, same data), and dated
   relative to today so the default last-30-days range always has files. */
let currentPatientLog = null;

function sameDay(a, b) {
  return !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

const pad2 = (n) => String(n).padStart(2, "0");
function startOfDay(d) {
  const day = new Date(d);
  day.setHours(0, 0, 0, 0);
  return day;
}
/* Patient Log dates read US-style like the developed screen: 10/13/2026, 11:59 AM */
function formatUsDate(d) {
  return `${pad2(d.getMonth() + 1)}/${pad2(d.getDate())}/${d.getFullYear()}`;
}
function formatUsDateTime(d) {
  return `${formatUsDate(d)}, ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
}
/* 2026-10-13 -> "261013", the date stamp the app puts in log file names. */
function logDateStamp(d) {
  return `${String(d.getFullYear()).slice(2)}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
}
/* Either end may be empty (= open range). */
function inPatientLogRange(date, from, to) {
  const day = startOfDay(date);
  return (!from || day >= from) && (!to || day <= to);
}

/* ~9 log files over the last ~2 weeks, named the way the app writes them:
   <CreatedFor>_<YYMMDD>_000000_<Platform>_SUPPORT.log. Mostly from the
   patient's own device platform; now and then (and always today) a second
   file from the other platform, as when the patient also signs in on
   another phone. */
function buildPatientLogFiles(createdFor, platform) {
  const rand = seededRandom(`${createdFor}#log-files`);
  const otherPlatform = platform === "iOS" ? "Android" : "iOS";
  const now = new Date();
  const today = startOfDay(now);
  const files = [];
  let offset = 0;
  while (files.length < 9) {
    const day = new Date(today);
    day.setDate(today.getDate() - offset);
    const platforms = offset === 0 || rand() < 0.2 ? [otherPlatform, platform] : [platform];
    platforms.forEach((p, i) => {
      const modified = new Date(day);
      modified.setHours(8 + Math.floor(rand() * 12), Math.floor(rand() * 60));
      if (modified > now) modified.setTime(now.getTime() - (i + 1) * 7 * 60000); // today's files can't be from later today
      files.push({ name: `${createdFor}_${logDateStamp(day)}_000000_${p}_SUPPORT.log`, platform: p, day, modified, lines: null });
    });
    offset += 1 + Math.floor(rand() * 2);
  }
  return files.sort((a, b) => b.modified - a.modified);
}

const PATIENT_LOG_HEALTH_METRICS = ["Flights", "Sleep", "Steps", "Heart Rate", "Blood Pressure", "Weight", "Oxygen Saturation"];
const PATIENT_LOG_WARNINGS = ["Low storage - 1.2 GB available", "Network unreachable - retry scheduled", "Background App Refresh disabled by OS"];
const PATIENT_LOG_INCIDENTS = ["Sensors Data Failure detected", "Upload queue stalled - recordings pending", "Microphone unavailable - recording aborted"];

/* One file's lines ("HH:MM:SS : LEVEL - message"), seeded by the file name
   so a file always reads the same. Health reads go through HealthKit on
   iOS and Health Connect on Android. Some files end with the app's
   multi-line "Session Incident" block. */
function buildPatientLogFileLines(file) {
  const rand = seededRandom(file.name);
  const healthSource = file.platform === "Android" ? "Health Connect" : "HealthKit";
  const prevDay = new Date(file.day);
  prevDay.setDate(prevDay.getDate() - 1);
  let sec = Math.max(0, file.modified.getHours() - 1) * 3600 + Math.floor(rand() * 1800);
  const clock = () => `${pad2(Math.floor(sec / 3600) % 24)}:${pad2(Math.floor(sec / 60) % 60)}:${pad2(sec % 60)}`;
  const stamp = () => `${file.day.getFullYear()}-${pad2(file.day.getMonth() + 1)}-${pad2(file.day.getDate())} | ${clock()} IST`;
  /* Every file opens with the app's own device and permission blocks. */
  const info = (label) => (currentPatientLog.deviceCard.find((r) => r.label === label) || {}).value;
  const permission = (label) => (info(label) === "Denied" ? "Disabled" : "Enabled");
  const ownDevice = file.platform === info("Platform");
  const lines = [
    `${stamp()} | Device and App Info`,
    ...(ownDevice ? [`Device : ${info("Device Model")}`] : []),
    `App Version : ${info("App Version")}`,
    `Build Number : ${info("Build Number")}`,
    ...(ownDevice ? [`${file.platform} Version : ${info("OS Version")}`, `Available Storage : ${info("Available Storage")}`] : []),
    `Device Language : ${info("Device Language")}`,
    `${stamp()} | Permissions`,
    `Microphone : ${permission("Microphone")}`,
    `Notifications : ${permission("Notifications")}`,
    `Health Data Access : ${permission("Health Data Access")}`,
    `Chat : ${permission("Chat Consent")}`,
  ];
  const count = 16 + Math.floor(rand() * 12);
  for (let i = 0; i < count; i++) {
    sec += Math.floor(rand() * 25);
    const roll = rand();
    let entry;
    if (roll < 0.4) entry = `INFO - ${pickFrom(rand, LOG_HISTORY_TEMPLATES)}`;
    else if (roll < 0.68) entry = `ERROR - ${pickFrom(rand, PATIENT_LOG_HEALTH_METRICS)} read failed for ${logDateStamp(prevDay)} - ${healthSource}: Data requesting - failed: no data`;
    else if (roll < 0.8) entry = `PERMISSION - Health permission denied for ${pickFrom(rand, PATIENT_LOG_HEALTH_METRICS)}`;
    else if (roll < 0.9) entry = `WARNING - ${pickFrom(rand, PATIENT_LOG_WARNINGS)}`;
    else entry = `INCIDENT - ${pickFrom(rand, PATIENT_LOG_INCIDENTS)}`;
    lines.push(`${clock()} : ${entry}`);
  }
  if (rand() < 0.6) {
    const gapDays = 2 + Math.floor(rand() * 3);
    const lastActivity = new Date(file.day);
    lastActivity.setDate(lastActivity.getDate() - gapDays);
    sec += 60 + Math.floor(rand() * 120);
    lines.push(
      `${stamp()} | Session Incident`,
      "INCIDENT    : No Recording Session",
      `DESCRIPTION : No recording session for ${gapDays} days - last activity ${logDateStamp(lastActivity)}`
    );
  }
  return lines;
}

/* ~5 recent recording sessions (newest first), each split into 7-9 parts. */
function buildPatientRecordingSessions(createdFor) {
  const rand = seededRandom(`${createdFor}#recordings`);
  const today = startOfDay(new Date());
  const sessions = [];
  let offset = 1 + Math.floor(rand() * 2);
  for (let i = 0; i < 5; i++) {
    const morning = rand() < 0.6;
    const at = new Date(today);
    at.setDate(today.getDate() - offset);
    at.setHours(morning ? 7 + Math.floor(rand() * 4) : 18 + Math.floor(rand() * 3), Math.floor(rand() * 60));
    const partCount = 7 + Math.floor(rand() * 3);
    sessions.push({
      name: morning ? "Morning recording" : "Evening recording",
      at,
      parts: Array.from({ length: partCount }, () => 3 + Math.floor(rand() * 7)), // 3-9 s each
    });
    offset += 2 + Math.floor(rand() * 5);
  }
  return sessions;
}

/* Four date fields share one state object and one mini calendar:
   logFrom / logTo filter the log files, recFrom / recTo the recordings. */
const patientLogDates = { logFrom: null, logTo: null, recFrom: null, recTo: null };
let patientLogFiles = [];
let patientLogSelectedFile = null;
let patientRecordingSessions = [];
let patientLogCalendarField = null;
let patientLogCalendarViewDate = new Date();
const patientLogCalendarEl = document.getElementById("plogCalendar");
const patientRecordingPlayer = createRecordingPlayer(document.getElementById("plogRecParts"));

function patientLogFieldEl(field) {
  return document.querySelector(`.td-plog-date-field[data-plog-field="${field}"]`);
}
function patientLogRangeFields(field) {
  return field.startsWith("log") ? ["logFrom", "logTo"] : ["recFrom", "recTo"];
}

function updatePatientLogDateField(field) {
  const el = patientLogFieldEl(field);
  const date = patientLogDates[field];
  el.querySelector(".bo-date-field-value").textContent = date ? formatUsDate(date) : "Select date";
  el.classList.toggle("placeholder", !date);
  el.querySelector(".td-plog-date-clear").hidden = !date;
  const [fromKey, toKey] = patientLogRangeFields(field);
  document.getElementById(field.startsWith("log") ? "plogClearDates" : "plogRecClearDates").hidden = !patientLogDates[fromKey] && !patientLogDates[toKey];
}

/* Files in the From..To range, newest first; keeps the current selection if
   it's still in range, otherwise selects the newest file. */
function renderPatientLogFiles() {
  const listEl = document.getElementById("plogFileList");
  const viewerEl = document.getElementById("plogFileViewer");
  const { logFrom, logTo } = patientLogDates;
  const badRange = logFrom && logTo && logFrom > logTo;
  const files = badRange ? [] : patientLogFiles.filter((f) => inPatientLogRange(f.day, logFrom, logTo));
  if (!files.includes(patientLogSelectedFile)) patientLogSelectedFile = files[0] || null;

  /* Nothing in range: just the message. A single file: no list to pick from. */
  document.getElementById("plogContent").hidden = !files.length;
  const emptyEl = document.getElementById("plogEmpty");
  emptyEl.hidden = files.length > 0;
  emptyEl.textContent = badRange ? "From date must be on or before the To date." : "No logs available for this date range";
  document.getElementById("plogPanes").classList.toggle("is-single", files.length === 1);

  listEl.innerHTML = files
    .map(
      (f) => `
  <button type="button" class="td-plog-file${f === patientLogSelectedFile ? " selected" : ""}" data-file="${f.name}">
    <span class="td-plog-file-name" title="${f.name}">${f.name}</span>
    <span class="td-plog-file-time">${formatUsDateTime(f.modified)}</span>
  </button>`
    )
    .join("");

  if (patientLogSelectedFile) {
    patientLogSelectedFile.lines = patientLogSelectedFile.lines || buildPatientLogFileLines(patientLogSelectedFile);
    viewerEl.innerHTML = patientLogSelectedFile.lines.map((l) => `<div class="td-plog-line">${l}</div>`).join("");
    viewerEl.scrollTop = 0;
  }
}

/* No dates picked: the patient's last session. With a range: the latest
   session inside it. */
function renderPatientLogRecording() {
  patientRecordingPlayer.stop();
  const captionEl = document.getElementById("plogRecCaption");
  const partsEl = document.getElementById("plogRecParts");
  const { recFrom, recTo } = patientLogDates;
  const session = patientRecordingSessions.find((s) => inPatientLogRange(s.at, recFrom, recTo));
  if (!session) {
    captionEl.hidden = true;
    partsEl.innerHTML = `<p class="td-empty">No recordings available for this date range</p>`;
    return;
  }
  captionEl.hidden = false;
  captionEl.innerHTML = `${recFrom || recTo ? "Session" : "Last Session"} &mdash; ${session.name} &middot; ${formatUsDateTime(session.at)}`;
  partsEl.innerHTML = session.parts.map((sec, i) => recordingPartRow(sec, i)).join("");
}

/* Patient Device Info card. A denied permission is highlighted -- usually the
   reason the patient's data isn't coming through. */
function renderDeviceInfo() {
  document.getElementById("deviceInfo").hidden = false;
  document.getElementById("ticketDetailDeviceInfo").innerHTML = currentPatientLog.deviceCard
    .map((r) => `<div class="bo-kv-cell"><span class="k">${r.label}</span><span class="v${r.value === "Denied" ? " is-denied" : ""}">${r.value}</span></div>`)
    .join("");
}

function renderPatientLog() {
  const section = document.getElementById("patientLog");
  document.getElementById("ticketRecording").hidden = !isRecordingIssue();
  if (currentSource !== "patient") {
    section.hidden = true;
    document.getElementById("deviceInfo").hidden = true;
    currentPatientLog = null;
    return;
  }
  section.hidden = false;
  currentPatientLog = buildPatientLog(currentTicket);
  renderDeviceInfo();

  /* File names use the same "Created For" id the header shows. */
  const createdFor = currentTicket.who || currentTicket.patientId;
  const platform = currentPatientLog.appVersion.find((r) => r.label === "Platform").value;
  patientLogFiles = buildPatientLogFiles(createdFor, platform);
  patientRecordingSessions = buildPatientRecordingSessions(createdFor);
  patientLogSelectedFile = null;

  /* Logs default to the last 30 days ending today; Recording starts empty. */
  const today = startOfDay(new Date());
  patientLogDates.logTo = today;
  patientLogDates.logFrom = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 30);
  patientLogDates.recFrom = null;
  patientLogDates.recTo = null;
  Object.keys(patientLogDates).forEach(updatePatientLogDateField);
  renderPatientLogFiles();
  renderPatientLogRecording();
}

/* ---------------- Patient Log: shared mini calendar ---------------- */
function renderPatientLogCalendar() {
  const viewYear = patientLogCalendarViewDate.getFullYear();
  const viewMonth = patientLogCalendarViewDate.getMonth();
  document.getElementById("plogCalendarMonthLabel").textContent = patientLogCalendarViewDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const [fromKey, toKey] = patientLogRangeFields(patientLogCalendarField);
  const from = patientLogDates[fromKey];
  const to = patientLogDates[toKey];

  const firstOfMonth = new Date(viewYear, viewMonth, 1);
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstOfMonth.getDay(); i++) cells.push({ date: new Date(viewYear, viewMonth, i - firstOfMonth.getDay() + 1), muted: true });
  for (let d = 1; d <= daysInMonth; d++) cells.push({ date: new Date(viewYear, viewMonth, d), muted: false });
  while (cells.length % 7 !== 0) {
    const last = cells[cells.length - 1].date;
    cells.push({ date: new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1), muted: true });
  }

  document.getElementById("plogCalendarDays").innerHTML = cells
    .map(({ date, muted }) => {
      const classes = ["bo-mini-calendar-day"];
      if (muted) classes.push("muted");
      const isFrom = sameDay(date, from);
      const isTo = sameDay(date, to);
      if (isFrom || isTo) classes.push("selected");
      else if (from && to && date > from && date < to) classes.push("in-range");
      if (isFrom && to) classes.push("range-start");
      if (isTo && from) classes.push("range-end");
      return `<button type="button" class="${classes.join(" ")}" data-time="${date.getTime()}">${date.getDate()}</button>`;
    })
    .join("");
}

/* The calendar element is moved under whichever field opened it. */
function openPatientLogCalendar(field) {
  patientLogCalendarField = field;
  const fieldEl = patientLogFieldEl(field);
  document.querySelectorAll(".td-plog-date-field").forEach((el) => el.classList.toggle("active", el === fieldEl));
  fieldEl.parentElement.appendChild(patientLogCalendarEl);
  const [fromKey, toKey] = patientLogRangeFields(field);
  const anchor = patientLogDates[field] || patientLogDates[fromKey] || patientLogDates[toKey] || new Date();
  patientLogCalendarViewDate = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  patientLogCalendarEl.hidden = false;
  renderPatientLogCalendar();
}
function closePatientLogCalendar() {
  patientLogCalendarField = null;
  document.querySelectorAll(".td-plog-date-field").forEach((el) => el.classList.remove("active"));
  patientLogCalendarEl.hidden = true;
}

/* Every date change re-filters its own list right away. */
function setPatientLogDate(field, date) {
  patientLogDates[field] = date ? startOfDay(date) : null;
  updatePatientLogDateField(field);
  if (field.startsWith("log")) renderPatientLogFiles();
  else renderPatientLogRecording();
}

/* Date field triggers / × clear buttons / log file rows. */
document.querySelector(".td-stack").addEventListener("click", (e) => {
  const trigger = e.target.closest(".td-plog-date-trigger");
  const clearBtn = e.target.closest(".td-plog-date-clear");
  const fileRow = e.target.closest(".td-plog-file");
  if (trigger) {
    e.stopPropagation();
    const field = trigger.closest(".td-plog-date-field").dataset.plogField;
    if (patientLogCalendarField === field) closePatientLogCalendar();
    else openPatientLogCalendar(field);
  } else if (clearBtn) {
    closePatientLogCalendar();
    setPatientLogDate(clearBtn.closest(".td-plog-date-field").dataset.plogField, null);
  } else if (fileRow) {
    patientLogSelectedFile = patientLogFiles.find((f) => f.name === fileRow.dataset.file) || null;
    renderPatientLogFiles();
  }
});
document.getElementById("plogCalendarPrev").addEventListener("click", (e) => {
  e.stopPropagation();
  patientLogCalendarViewDate = new Date(patientLogCalendarViewDate.getFullYear(), patientLogCalendarViewDate.getMonth() - 1, 1);
  renderPatientLogCalendar();
});
document.getElementById("plogCalendarNext").addEventListener("click", (e) => {
  e.stopPropagation();
  patientLogCalendarViewDate = new Date(patientLogCalendarViewDate.getFullYear(), patientLogCalendarViewDate.getMonth() + 1, 1);
  renderPatientLogCalendar();
});
document.getElementById("plogCalendarDays").addEventListener("click", (e) => {
  e.stopPropagation();
  const btn = e.target.closest(".bo-mini-calendar-day");
  if (!btn || !patientLogCalendarField) return;
  setPatientLogDate(patientLogCalendarField, new Date(Number(btn.dataset.time)));
  closePatientLogCalendar();
});
document.getElementById("plogCalendarClear").addEventListener("click", (e) => {
  e.stopPropagation();
  if (!patientLogCalendarField) return;
  setPatientLogDate(patientLogCalendarField, null);
  renderPatientLogCalendar();
});
document.getElementById("plogCalendarToday").addEventListener("click", (e) => {
  e.stopPropagation();
  if (!patientLogCalendarField) return;
  setPatientLogDate(patientLogCalendarField, new Date());
  closePatientLogCalendar();
});
document.addEventListener("click", (e) => {
  if (!patientLogCalendarEl.hidden && !e.target.closest("#plogCalendar") && !e.target.closest(".td-plog-date-trigger")) closePatientLogCalendar();
});

/* The Recording section's own "Clear dates" drops its range -- the last session shows. */
document.getElementById("plogRecClearDates").addEventListener("click", () => {
  closePatientLogCalendar();
  setPatientLogDate("recFrom", null);
  setPatientLogDate("recTo", null);
});

/* "Clear dates" drops the log range -- every log file shows. */
document.getElementById("plogClearDates").addEventListener("click", () => {
  closePatientLogCalendar();
  setPatientLogDate("logFrom", null);
  setPatientLogDate("logTo", null);
});

/* Download Log saves the selected file as-is, under its own name. */
document.getElementById("downloadPatientLogBtn").addEventListener("click", () => {
  if (!patientLogSelectedFile) return;
  const blob = new Blob([`${patientLogSelectedFile.lines.join("\n")}\n`], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = patientLogSelectedFile.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
});
/* Clinic tickets show the Cordio System and Clinic Portal versions the clinic
   user was running when they raised the ticket (patient tickets have no such card). */
function renderClinicInfo() {
  const isClinic = ticketType(currentTicket) === "Clinic";
  document.getElementById("clinicInfo").hidden = !isClinic;
  if (!isClinic) return;
  document.getElementById("ticketClinicCordioVersion").textContent = currentTicket.cordioVersion || "—";
  document.getElementById("ticketClinicPortalVersion").textContent = currentTicket.portalVersion || "—";
}

function renderAll() {
  renderTicketHeader();
  renderClinicInfo();
  renderTicketInfo();
  renderTicketHandling();
  renderPatientLog();
  renderTicketHistory();
}
renderAll();

/* ---------------- Handling form wiring ----------------
   Handling is always editable -- no Edit button or read-only mode, matching
   the developed screen. The header's "Save Changes" button submits the
   form (via its form="ticketDetailForm" attribute). */
const ticketDetailForm = document.getElementById("ticketDetailForm");

document.querySelector('.bo-select[data-name="ticketLevel"] input[type=hidden]').addEventListener("change", (e) => {
  const tier = e.target.value;
  populateTicketDetailAssignees(tier);
  setBoSelectValue(document.querySelector('.bo-select[data-name="ticketAssignedTo"]'), defaultAssigneeForTier(tier), { silent: true });
  validateTicketDetailForm();
});

ticketDetailForm.addEventListener("input", validateTicketDetailForm);
ticketDetailForm.addEventListener("change", validateTicketDetailForm);

/* The signed-in Backoffice user shown in the page header -- History says
   who made each change. */
const CURRENT_BO_USER = "Emily Carter";

function formatChangeDate() {
  const now = new Date();
  return `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

ticketDetailForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (document.getElementById("saveTicketDetail").disabled) return;

  /* Required fields are enforced here rather than by disabling Save. */
  const formNow = readTicketHandlingForm();
  if (formNow.status !== "Resolved" && formNow.assignedTo === "") return;
  if (formNow.note === "") {
    document.getElementById("ticketDetailNoteError").hidden = false;
    document.getElementById("ticketDetailRootCause").focus();
    return;
  }

  const history = ensureTicketHistory(currentTicket);
  const changeDate = formatChangeDate();

  const rootCause = document.getElementById("ticketDetailRootCause").value.trim();
  const nextAssignee = document.querySelector('.bo-select[data-name="ticketAssignedTo"] input[type=hidden]').value;
  const nextTier = document.querySelector('.bo-select[data-name="ticketLevel"] input[type=hidden]').value || currentTicket.tier;
  const nextStatus = document.querySelector('.bo-select[data-name="ticketStatus"] input[type=hidden]').value || currentTicket.status;
  const nextPriority = document.querySelector('.bo-select[data-name="ticketPriority"] input[type=hidden]').value || currentTicket.priority;

  /* Everything one Save touches goes into a single history entry: the
     changed fields plus the note explaining them. */
  const changes = [
    { field: "Status", from: currentTicket.status, to: nextStatus },
    { field: "Level", from: currentTicket.tier, to: nextTier },
    { field: "Priority", from: currentTicket.priority, to: nextPriority },
    { field: "Assigned To", from: currentTicket.assignedTo || "Unassigned", to: nextAssignee || "Unassigned" },
  ].filter((c) => c.from !== c.to);
  const noteChanged = rootCause !== (currentTicket.rootCause || "");
  if (changes.length || noteChanged) history.push({ changes, note: rootCause, date: changeDate, by: CURRENT_BO_USER });

  currentTicket.rootCause = rootCause;
  currentTicket.assignedTo = nextAssignee;
  currentTicket.tier = nextTier;
  currentTicket.status = nextStatus;
  currentTicket.priority = nextPriority;

  renderTicketHeader();
  renderTicketInfo();
  renderTicketHandling();
  renderTicketHistory();
});
