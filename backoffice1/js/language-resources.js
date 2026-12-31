/* ---------------- Language Resources ----------------
   Recording sessions, each opening to its recordings, laid out like the
   developed app. Searching a sentence identifier lists the matching
   recordings instead of sessions. */
const LR_MAX_RANGE_DAYS = 30;
const LR_DEFAULT_RANGE_DAYS = 7;

const lrEsc = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const lrFindRecording = (id) => lrSessions.flatMap((s) => s.recordings).find((r) => r.id === id);
const lrTerms = (text) => text.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean);

const lrPlayIcon = `<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M6 4L20 12L6 20Z"/></svg>`;
const lrPauseIcon = `<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`;
const lrVolumeIcon = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="M17 9a4 4 0 0 1 0 6"/></svg>`;
const lrVolumeMutedIcon = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="M17 9l5 5"/><path d="M22 9l-5 5"/></svg>`;
const lrKebabIcon = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="5" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="19" r="1.7" fill="currentColor"/></svg>`;
const lrSpeedIcon = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21a9 9 0 1 1 6.36-2.64"/><path d="M12 7v5l3 2"/><path d="M21 3v5h-5"/></svg>`;
const lrChevronIcon = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>`;
const lrBackChevronIcon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>`;
const lrCheckIcon = `<svg class="option-check" width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M4 12L9 17L20 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const LR_SPEEDS = ["0.5x", "0.75x", "1x", "1.25x", "1.5x", "2x"];

/* ---------------- Filters ----------------
   Staged: they only take effect when Apply is clicked. */
const lrInput = (id) => document.getElementById(id);
const lrProductionToggle = lrInput("lrProductionToggle");
const lrEditToggle = lrInput("lrEditToggle");
lrInput("lrSiteFilterMenu").innerHTML = buildBoFilterSelectOptions(LR_SITES, "All");
lrInput("lrLangFilterMenu").innerHTML = buildBoFilterSelectOptions(LR_LANGS, "All");

let lrFilters = {};
const lrOpenSessions = new Set();

function lrSetDefaultDates() {
  const today = new Date();
  const from = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (LR_DEFAULT_RANGE_DAYS - 1));
  lrInput("lrFromDate").value = boIsoDate(from);
  lrInput("lrToDate").value = boIsoDate(today);
  boSyncDateFields();
}

function lrValidateDates() {
  const from = lrInput("lrFromDate").value;
  const to = lrInput("lrToDate").value;
  const days = from && to ? Math.round((new Date(to) - new Date(from)) / 86400000) + 1 : 0;
  const error = !from || !to ? "Choose a From and a To date."
    : days < 1 ? "From date must be on or before the To date."
    : days > LR_MAX_RANGE_DAYS ? `Date range is limited to ${LR_MAX_RANGE_DAYS} days. This range is ${days} days.`
    : "";
  const hint = lrInput("lrDateHint");
  hint.textContent = error || `Date range is limited to ${LR_MAX_RANGE_DAYS} days`;
  hint.classList.toggle("is-error", !!error);
  lrInput("lrApplyBtn").disabled = !!error;
}

function lrReadFilters() {
  lrFilters = {
    site: lrInput("lrSiteFilter").value,
    language: lrInput("lrLangFilter").value,
    identifiers: lrTerms(lrInput("lrIdentifierFilter").value),
    usernames: lrTerms(lrInput("lrUsernameFilter").value),
    from: lrInput("lrFromDate").value,
    to: lrInput("lrToDate").value,
  };
}

/* Production on = production sites only; off = every site. */
function lrFilteredSessions() {
  const f = lrFilters;
  return lrSessions.filter((s) =>
    (!lrProductionToggle.checked || s.production) &&
    (!f.site || s.site === f.site) &&
    (!f.language || s.language === f.language) &&
    (!f.usernames.length || f.usernames.some((n) => s.username.toLowerCase().includes(n))) &&
    s.date >= f.from && s.date <= f.to
  );
}

const lrFilteredRecordings = () => lrFilteredSessions().flatMap((session) =>
  session.recordings
    .filter((r) => lrFilters.identifiers.some((id) => r.identifier.toLowerCase().includes(id)))
    .map((r) => ({ session, r }))
);

/* ---------------- Rows ---------------- */
const lrPill = (ok, text) => `<span class="lr-pill ${ok ? "is-ok" : "is-bad"}">${text}</span>`;

function lrIssuesPill(session) {
  const ia = session.recordings.filter((r) => r.iaErrors.length).length;
  const asr = session.recordings.filter((r) => r.asrFailed).length;
  const parts = [ia && `${ia} IA`, asr && `${asr} ASR`].filter(Boolean);
  return parts.length ? lrPill(false, parts.join(" · ")) : lrPill(true, "No issues");
}

const lrSessionNotes = (session) => session.recordings.map((r) => r.notes.trim()).filter(Boolean).join("; ");

/* Notes / Input assessment / IA error / ASR / Audio: shared by both tables. */
function lrRecordingCells(r) {
  const muted = r.muted || lrVolumeOf(r) === 0;
  const notes = lrEditToggle.checked
    ? `<input type="text" class="lr-note-input" data-id="${r.id}" value="${lrEsc(r.notes)}" aria-label="Notes for ${r.identifier}" />`
    : lrEsc(r.notes) || "&mdash;";
  return `
    <td>${notes}</td>
    <td>${lrPill(!r.iaErrors.length, r.iaErrors.length ? "Failed" : "Passed")}<span class="lr-version">${r.iaVersion}</span></td>
    <td>${r.iaErrors.map((c) => `<span class="lr-code">${c}</span>`).join("") || "&mdash;"}</td>
    <td>${lrPill(!r.asrFailed, r.asrFailed ? "Failed" : "Passed")}</td>
    <td>
      <div class="bo-audio-player">
        <button class="bo-audio-play" type="button" data-id="${r.id}" aria-label="Play">${lrPlayIcon}</button>
        <span class="bo-audio-time">0:00 / 0:${String(r.duration).padStart(2, "0")}</span>
        <div class="bo-audio-track"><div class="bo-audio-fill"></div></div>
        <button class="bo-action-icon lr-volume-btn" type="button" data-id="${r.id}" aria-label="Volume">${muted ? lrVolumeMutedIcon : lrVolumeIcon}</button>
        <button class="bo-action-icon lr-more-btn" type="button" data-id="${r.id}" aria-label="Playback options">${lrKebabIcon}</button>
      </div>
    </td>`;
}

function lrSessionRow(s) {
  const open = lrOpenSessions.has(s.id);
  /* That patient's sessions are listed newest first there, as they are here. */
  const sessionIndex = lrSessions.filter((x) => x.username === s.username).indexOf(s);
  const sessionUrl = `session-detail.html?${new URLSearchParams({ patient: s.username, session: sessionIndex, return: "language-resources.html" })}`;
  const row = `
    <tr class="lr-session${open ? " is-open" : ""}" data-session="${s.id}">
      <td><button type="button" class="lr-toggle" aria-expanded="${open}" aria-label="Recordings of ${s.username}, ${boDisplayDate(s.date)} ${s.start}">${lrChevronIcon}</button></td>
      <td><b>${s.username}</b></td>
      <td>${boDisplayDate(s.date)}</td>
      <td>${s.start} &ndash; ${s.end}</td>
      <td><span class="lr-lang">${s.language}</span></td>
      <td><b>${s.recordings.length}</b></td>
      <td>${lrIssuesPill(s)}</td>
      <td>${s.os}</td>
      <td>${s.model}</td>
      <td>${s.appVersion}</td>
      <td class="lr-session-notes">${lrEsc(lrSessionNotes(s)) || "&mdash;"}</td>
    </tr>`;
  if (!open) return row;
  return `${row}
    <tr class="lr-detail">
      <td colspan="11">
        <div class="lr-detail-head">
          <h3>Recordings <span>(${s.recordings.length})</span></h3>
          <a class="bo-btn-primary" href="${sessionUrl}">Open in patient page</a>
        </div>
        <table class="lr-recordings">
          <thead><tr>${["IDENTIFIER", "TIME", "NOTES", "INPUT ASSESSMENT", "IA ERROR", "ASR", "AUDIO"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
          <tbody>${s.recordings.map((r) => `<tr><td><b>${r.identifier}</b></td><td>${r.time}</td>${lrRecordingCells(r)}</tr>`).join("")}</tbody>
        </table>
      </td>
    </tr>`;
}

const lrRecordingRow = ({ session, r }) => `
  <tr>
    <td>${session.username}</td>
    <td>${boDisplayDate(session.date)}</td>
    <td><span class="lr-lang">${session.language}</span></td>
    <td><b>${r.identifier}</b></td>
    <td>${r.time}</td>${lrRecordingCells(r)}
  </tr>`;

const lrPagerOptions = { pageSize: 20, pageSizes: [10, 20, 50] };
const lrSessionPager = boCreatePager("lrSessionRows", lrFilteredSessions, lrSessionRow,
  { ...lrPagerOptions, emptyColspan: 11, emptyText: "No sessions found for the selected filters." });
const lrRecordingPager = boCreatePager("lrRecordingRows", lrFilteredRecordings, lrRecordingRow,
  { ...lrPagerOptions, emptyColspan: 10, emptyText: "No recordings found for the selected filters." });

function renderLanguageResources() {
  lrStopPlayback();
  const byIdentifier = lrFilters.identifiers.length > 0;
  const count = byIdentifier ? lrFilteredRecordings().length : lrFilteredSessions().length;
  lrInput("lrCount").textContent = `${count} ${byIdentifier ? "recording" : "session"}${count === 1 ? "" : "s"}`;
  lrInput("lrSub").textContent = byIdentifier
    ? "Recordings matching the sentence identifier. Clear it to list sessions instead."
    : "Open a session to hear its recordings. Search a sentence identifier to list recordings instead.";
  lrInput("lrSessionsCard").hidden = byIdentifier;
  lrInput("lrRecordingsCard").hidden = !byIdentifier;
  (byIdentifier ? lrRecordingPager : lrSessionPager)();
}

function lrShowFirstPage() {
  lrSessionPager.resetPage();
  lrRecordingPager.resetPage();
  renderLanguageResources();
}

/* ---------------- Playback (simulated: there is no real audio here) ----------------
   One recording plays at a time, at its chosen speed. */
let lrPlaying = null;

function lrStopPlayback() {
  if (!lrPlaying) return;
  clearInterval(lrPlaying.timer);
  const { btn, rec } = lrPlaying;
  btn.classList.remove("playing");
  btn.innerHTML = lrPlayIcon;
  btn.setAttribute("aria-label", "Play");
  lrDrawProgress(btn, rec, 0);
  lrPlaying = null;
}

function lrDrawProgress(btn, rec, sec) {
  const player = btn.closest(".bo-audio-player");
  const clock = (t) => `0:${String(Math.floor(t)).padStart(2, "0")}`;
  player.querySelector(".bo-audio-time").textContent = `${clock(sec)} / ${clock(rec.duration)}`;
  player.querySelector(".bo-audio-fill").style.width = `${(sec / rec.duration) * 100}%`;
}

function lrTogglePlayback(btn) {
  const wasPlaying = lrPlaying && lrPlaying.btn === btn;
  lrStopPlayback();
  if (wasPlaying) return;
  const rec = lrFindRecording(btn.dataset.id);
  btn.classList.add("playing");
  btn.innerHTML = lrPauseIcon;
  btn.setAttribute("aria-label", "Stop");
  let sec = 0;
  const timer = setInterval(() => {
    sec += 0.1 * parseFloat(rec.speed || "1x");
    if (sec >= rec.duration) lrStopPlayback();
    else lrDrawProgress(btn, rec, sec);
  }, 100);
  lrPlaying = { btn, rec, timer };
}

/* ---------------- Table clicks and notes ---------------- */
document.querySelectorAll(".lr-card").forEach((card) => {
  card.addEventListener("click", (e) => {
    const playBtn = e.target.closest(".bo-audio-play");
    if (playBtn) return lrTogglePlayback(playBtn);

    const volumeBtn = e.target.closest(".lr-volume-btn");
    if (volumeBtn) { e.stopPropagation(); return openLrVolumeMenu(volumeBtn.dataset.id, volumeBtn); }

    const moreBtn = e.target.closest(".lr-more-btn");
    if (moreBtn) { e.stopPropagation(); return openLrSpeedMenu(moreBtn.dataset.id, moreBtn); }

    const row = e.target.closest(".lr-session");
    if (!row) return;
    const id = Number(row.dataset.session);
    if (!lrOpenSessions.delete(id)) lrOpenSessions.add(id);
    renderLanguageResources();
    document.querySelector(`.lr-session[data-session="${id}"] .lr-toggle`).focus({ preventScroll: true });
  });

  /* Notes are kept while the page is open, and show on the session's row too. */
  card.addEventListener("input", (e) => {
    const input = e.target.closest(".lr-note-input");
    if (!input) return;
    lrFindRecording(input.dataset.id).notes = input.value;
    const session = lrSessions[Number(input.dataset.id.split("-")[0])];
    const cell = document.querySelector(`.lr-session[data-session="${session.id}"] .lr-session-notes`);
    if (cell) cell.textContent = lrSessionNotes(session) || "—";
  });
});

/* ---------------- "More" popover: Playback speed ----------------
   Opens straight to a single "Playback speed" row; clicking it drills the
   same popover into the speed list with a check on the active value and a
   back row to return, instead of popping a second menu next to the first. */
const lrSpeedMenu = document.getElementById("lrSpeedMenu");
let lrSpeedMenuRecId = null;

function lrSpeedMenuRootHtml() {
  return `
    <button type="button" class="bo-row-menu-item" data-step="speed" style="display:flex; align-items:center; gap:8px;">
      ${lrSpeedIcon}
      <span style="flex:1;">Playback speed</span>
      ${lrChevronIcon}
    </button>`;
}

function lrSpeedMenuListHtml(rec) {
  const current = rec.speed || "1x";
  return `
    <button type="button" class="bo-row-menu-back" data-step="back">
      ${lrBackChevronIcon}
      <span>Playback speed</span>
    </button>
    <div class="bo-row-menu-divider"></div>
    <div class="bo-row-menu-scroll">
      ${LR_SPEEDS.map(
        (v) => `<div class="bo-select-option${v === current ? " selected" : ""}" data-speed="${v}">${v}${lrCheckIcon}</div>`
      ).join("")}
    </div>`;
}

let lrSpeedMenuAnchor = null;

function lrPositionSpeedMenu() {
  if (!lrSpeedMenuAnchor) return;
  const rect = lrSpeedMenuAnchor.getBoundingClientRect();
  const margin = 12;
  const menuHeight = lrSpeedMenu.offsetHeight;
  const spaceBelow = window.innerHeight - rect.bottom;
  const openUpward = spaceBelow < menuHeight + margin && rect.top > spaceBelow;
  lrSpeedMenu.style.top = openUpward ? "auto" : `${rect.bottom + 6}px`;
  lrSpeedMenu.style.bottom = openUpward ? `${window.innerHeight - rect.top + 6}px` : "auto";
  lrSpeedMenu.style.left = `${rect.right - 190}px`;
}

function openLrSpeedMenu(id, anchorBtn) {
  const rec = lrFindRecording(id);
  if (!rec) return;
  closeLrVolumeMenu();
  lrSpeedMenuRecId = id;
  lrSpeedMenuAnchor = anchorBtn;
  lrSpeedMenu.innerHTML = lrSpeedMenuRootHtml();
  lrSpeedMenu.classList.add("open");
  lrPositionSpeedMenu();
}

function closeLrSpeedMenu() {
  lrSpeedMenu.classList.remove("open");
  lrSpeedMenuRecId = null;
  lrSpeedMenuAnchor = null;
}

lrSpeedMenu.addEventListener("click", (e) => {
  /* Stop this click from also reaching the document-level "click outside
     closes the menu" listener below. Without this, swapping innerHTML here
     detaches e.target from the DOM, so that listener's `lrSpeedMenu.contains
     (e.target)` check sees a detached node, reads it as "outside", and
     closes the menu we just opened/drilled into in the same tick. */
  e.stopPropagation();
  const rec = lrFindRecording(lrSpeedMenuRecId);
  if (!rec) return;

  const backBtn = e.target.closest('[data-step="back"]');
  if (backBtn) {
    lrSpeedMenu.innerHTML = lrSpeedMenuRootHtml();
    lrPositionSpeedMenu();
    return;
  }

  const stepBtn = e.target.closest('[data-step="speed"]');
  if (stepBtn) {
    lrSpeedMenu.innerHTML = lrSpeedMenuListHtml(rec);
    lrPositionSpeedMenu();
    return;
  }

  const speedOption = e.target.closest("[data-speed]");
  if (speedOption) {
    rec.speed = speedOption.dataset.speed;
    closeLrSpeedMenu();
  }
});

/* ---------------- Volume popover ----------------
   Opens on the volume icon, holds a slider (0-100) plus a mute toggle so the
   level itself can be adjusted rather than only muting/unmuting. */
const lrVolumeMenu = document.getElementById("lrVolumeMenu");
let lrVolumeMenuRecId = null;

function lrVolumeOf(rec) {
  return typeof rec.volume === "number" ? rec.volume : 100;
}

function lrRowVolumeBtn(id) {
  return document.querySelector(`.lr-volume-btn[data-id="${id}"]`);
}

function lrRefreshVolumeBtnIcon(rec) {
  const btn = lrRowVolumeBtn(rec.id);
  if (!btn) return;
  const isMuted = rec.muted || lrVolumeOf(rec) === 0;
  btn.innerHTML = isMuted ? lrVolumeMutedIcon : lrVolumeIcon;
  btn.setAttribute("aria-label", isMuted ? "Unmute" : "Mute");
}

function lrVolumeMenuHtml(rec) {
  const vol = rec.muted ? 0 : lrVolumeOf(rec);
  const isMuted = rec.muted || lrVolumeOf(rec) === 0;
  return `
    <div class="bo-volume-menu-row">
      <button type="button" class="bo-action-icon" id="lrVolumeMuteToggle" aria-label="${isMuted ? "Unmute" : "Mute"}">${isMuted ? lrVolumeMutedIcon : lrVolumeIcon}</button>
      <input type="range" class="bo-volume-slider" id="lrVolumeSlider" min="0" max="100" value="${vol}" />
      <span class="bo-volume-value" id="lrVolumeValue">${vol}%</span>
    </div>`;
}

function openLrVolumeMenu(id, anchorBtn) {
  const rec = lrFindRecording(id);
  if (!rec) return;
  closeLrSpeedMenu();
  lrVolumeMenuRecId = id;
  lrVolumeMenu.innerHTML = lrVolumeMenuHtml(rec);

  const rect = anchorBtn.getBoundingClientRect();
  lrVolumeMenu.style.top = `${rect.bottom + 6}px`;
  lrVolumeMenu.style.left = `${rect.right - 190}px`;
  lrVolumeMenu.classList.add("open");
}

function closeLrVolumeMenu() {
  lrVolumeMenu.classList.remove("open");
  lrVolumeMenuRecId = null;
}

lrVolumeMenu.addEventListener("click", (e) => {
  /* Same reason as lrSpeedMenu's listener: this re-renders lrVolumeMenu's
     innerHTML, which would detach e.target and fool the document-level
     "click outside" listener into closing the popup immediately. */
  e.stopPropagation();
  if (e.target.id !== "lrVolumeMuteToggle") return;
  const rec = lrFindRecording(lrVolumeMenuRecId);
  if (!rec) return;
  rec.muted = !rec.muted;
  lrVolumeMenu.innerHTML = lrVolumeMenuHtml(rec);
  lrRefreshVolumeBtnIcon(rec);
});

lrVolumeMenu.addEventListener("input", (e) => {
  if (e.target.id !== "lrVolumeSlider") return;
  const rec = lrFindRecording(lrVolumeMenuRecId);
  if (!rec) return;
  rec.volume = Number(e.target.value);
  rec.muted = rec.volume === 0;
  document.getElementById("lrVolumeValue").textContent = `${rec.volume}%`;
  const muteBtn = document.getElementById("lrVolumeMuteToggle");
  muteBtn.innerHTML = rec.muted ? lrVolumeMutedIcon : lrVolumeIcon;
  muteBtn.setAttribute("aria-label", rec.muted ? "Unmute" : "Mute");
  lrRefreshVolumeBtnIcon(rec);
});

document.addEventListener("click", (e) => {
  if (!lrSpeedMenu.contains(e.target)) closeLrSpeedMenu();
  if (!lrVolumeMenu.contains(e.target)) closeLrVolumeMenu();
});

/* ---------------- Toolbar ---------------- */
["lrFromDate", "lrToDate"].forEach((id) => lrInput(id).addEventListener("input", lrValidateDates));
lrEditToggle.addEventListener("change", renderLanguageResources);
lrProductionToggle.addEventListener("change", lrShowFirstPage);

lrInput("lrApplyBtn").addEventListener("click", () => {
  lrReadFilters();
  lrShowFirstPage();
});

lrInput("lrClearFiltersBtn").addEventListener("click", () => {
  document.querySelectorAll(".lr-filters .bo-select").forEach(resetBoSelect);
  lrInput("lrIdentifierFilter").value = "";
  lrInput("lrUsernameFilter").value = "";
  lrSetDefaultDates();
  lrValidateDates();
  lrReadFilters();
  lrShowFirstPage();
});

lrSetDefaultDates();
lrValidateDates();
lrReadFilters();
renderLanguageResources();
