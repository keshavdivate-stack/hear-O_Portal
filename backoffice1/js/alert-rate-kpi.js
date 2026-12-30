/* ---------------- Dashboard > Alert Rate KPI ----------------
   How many active patients got a Low / High / no alert, split by organization,
   language and operating system, plus the organizations and patients behind
   those numbers. Same fields and layout as the developed app. Everything is
   counted from the one patient list below, so charts and tables always agree. */

const ARK_NO_LANGUAGE = "Not set";
const ARK_NO_OS = "No recordings yet";

/* Sample patients, as groups: [org, language, OS, alert, eligible, usernames] */
const ARK_GROUPS = [
  ["ATP", "HE", "Android", "low", true, ["0033", "0530", "0580", "0590", "0640", "0940", "0950"]],
  ["ATP", "HE", "iOS", "low", true, ["0540"]],
  ["ATP", "RU", "Android", "low", true, ["0650", "0660"]],
  ["ATP", "EN", "Android", "low", true, ["0930", "0960", "0970", "0980", "1010", "1020", "1030"]],
  ["ATP", "EN", "iOS", "low", true, ["1040", "1050"]],
  ["ATP", "ES", "Android", "low", true, ["1110", "1120", "1130", "1140"]],
  ["B01", "EN", "Android", "low", true, ["2001", "2002", "2003", "2004"]],
  ["B01", "EN", "iOS", "low", true, ["2005", "2006"]],
  ["B01", "ES", "Android", "low", true, ["2007", "2008", "2009"]],
  ["B01", ARK_NO_LANGUAGE, ARK_NO_OS, "low", true, ["2010"]],
  ["B01", "EN", "iOS", "high", true, ["2011"]],
  ["B01", "EN", "iOS", "none", true, ["2012", "2013"]],
  ["B01", "HE", "Android", "none", true, ["2014"]],
  ["B01", "EN", "Android", "none", false, ["2015"]],
  ["DEV", "EN", "Android", "none", true, ["0001"]],
  ["IGO", "EN", ARK_NO_OS, "low", true, ["0001"]],
  ["KOK", "EN", "iOS", "none", false, ["0001"]],
  ["MKT", "HE", "Android", "low", true, ["0101"]],
  ["MKT", "EN", "Android", "low", true, ["0102"]],
  ["MKT", "EN", "iOS", "low", true, ["0103", "0104"]],
  ["Q01", "EN", "iOS", "none", false, ["0001", "0002", "0003"]],
  ["Q01", "EN", "Android", "none", false, ["0004"]],
  ["Q01", "HE", "Android", "none", false, ["0005"]],
  ["Q11", "EN", "iOS", "none", false, ["0001"]],
  ["ZTS", "HE", "Android", "low", true, ["0001"]],
];

/* Organization-level result. Only organizations with enough eligible patients
   are evaluated; the rest show "Not evaluated". highOnly = patients eligible
   for the High check but not the Low one. */
const ARK_ORG_RESULTS = {
  ATP: { low: "Flagged", high: "Not flagged" },
  B01: { low: "Flagged", high: "Not flagged" },
  MKT: { low: "Flagged", high: "Not flagged" },
  Q01: { highOnly: 1 },
  Q11: { highOnly: 1 },
};

const arkPatients = ARK_GROUPS.flatMap(([org, language, os, alert, eligible, ids]) =>
  ids.map((id) => {
    const seed = mktHash(`${org}-${id}`);
    const flag = (level) => (alert === level ? "Flagged" : eligible ? "Not flagged" : "Not evaluated");
    return {
      username: `${org}-${id}`, org, language, os, alert,
      low: flag("low"),
      high: flag("high"),
      eligible: eligible ? "Yes" : "No",
      notifications: alert === "high" ? 3 : 0,
      followUpDays: org === "ATP" ? 1875 - (seed % 9) : eligible ? 120 + (seed % 700) : 3 + (seed % 25),
      unmonitoredDays: 1 + (seed % 10),
    };
  })
);

const arkOrgs = [...new Set(arkPatients.map((p) => p.org))].map((org) => {
  const patients = arkPatients.filter((p) => p.org === org);
  const result = ARK_ORG_RESULTS[org] || {};
  const lowEligible = patients.filter((p) => p.eligible === "Yes").length;
  return {
    org,
    active: patients.length,
    lowEligible,
    highEligible: lowEligible + (result.highOnly || 0),
    low: result.low || "Not evaluated",
    high: result.high || "Not evaluated",
  };
});

/* ---------------- Dates ---------------- */
const arkPad = (n) => String(n).padStart(2, "0");
const arkIso = (d) => `${d.getFullYear()}-${arkPad(d.getMonth() + 1)}-${arkPad(d.getDate())}`;
const arkDisplay = (iso) => { const [y, m, d] = iso.split("-"); return `${m}/${d}/${y}`; };

const arkNow = new Date();
const arkToday = arkIso(arkNow);
const arkFromInput = document.getElementById("arkFromDate");
const arkToInput = document.getElementById("arkToDate");
const arkApplyBtn = document.getElementById("arkApplyBtn");
const arkDateError = document.getElementById("arkDateError");
let arkEvaluationDate = arkToday;

arkFromInput.value = arkIso(new Date(arkNow.getFullYear(), arkNow.getMonth(), 1));
arkToInput.value = arkToday;
arkFromInput.max = arkToday;
arkToInput.max = arkToday;

function arkValidateDates() {
  const from = arkFromInput.value;
  const to = arkToInput.value;
  const wrongOrder = !!from && !!to && from > to;
  const inFuture = from > arkToday || to > arkToday;
  arkDateError.textContent = wrongOrder ? "From date must be on or before the To date." : inFuture ? "Dates can't be in the future." : "";
  arkApplyBtn.disabled = !from || !to || wrongOrder || inFuture;
  /* The native box would follow the browser's own date format, so the value is
     shown as MM/DD/YYYY on top of it. */
  document.querySelectorAll("[data-ark-value]").forEach((el) => {
    const value = document.getElementById(el.dataset.arkValue).value;
    el.textContent = value ? arkDisplay(value) : "MM/DD/YYYY";
    el.classList.toggle("placeholder", !value);
  });
  document.querySelectorAll("[data-ark-clear]").forEach((b) => { b.hidden = !document.getElementById(b.dataset.arkClear).value; });
}

/* ---------------- Charts ---------------- */
const ARK_SERIES = [
  { key: "low", label: "Low", color: "#0E96D6" },
  { key: "high", label: "High", color: "#E11D48" },
  { key: "none", label: "No alert", color: "#C4BFBB" },
];
const ARK_CHARTS = [
  { id: "arkOrgChart", field: "org", title: "Organization", file: "organization", last: "" },
  { id: "arkLanguageChart", field: "language", title: "Language", file: "language", last: ARK_NO_LANGUAGE },
  { id: "arkOsChart", field: "os", title: "Operating system", file: "operating-system", last: ARK_NO_OS },
];

function arkCountBy({ field, last }) {
  return [...new Set(arkPatients.map((p) => p[field]))]
    .sort((a, b) => (a === last) - (b === last) || a.localeCompare(b))
    .map((name) => {
      const group = arkPatients.filter((p) => p[field] === name);
      const row = { name, total: group.length };
      ARK_SERIES.forEach((s) => { row[s.key] = group.filter((p) => p.alert === s.key).length; });
      return row;
    });
}

function renderArkChart(chart) {
  const el = document.getElementById(chart.id);
  const rows = arkCountBy(chart);
  const width = el.clientWidth || 400;
  const height = 230;
  const padL = 30, padR = 2, padT = 8, padB = 26;
  const plotH = height - padT - padB;
  const slot = (width - padL - padR) / rows.length;
  const barW = Math.min(64, slot * 0.72);
  const yMax = Math.max(5, Math.ceil(Math.max(...rows.map((r) => r.total)) / 5) * 5);
  const yAt = (v) => padT + plotH - (v / yMax) * plotH;

  let grid = "";
  for (let v = 0; v <= yMax; v += 5) {
    grid += `<line x1="${padL}" y1="${yAt(v)}" x2="${width - padR}" y2="${yAt(v)}" stroke="${v ? "#EEF1F4" : "#C9CFD6"}"/>
      <text x="${padL - 8}" y="${yAt(v) + 4}" text-anchor="end">${v}</text>`;
  }
  const bars = rows.map((r, i) => {
    const mid = padL + slot * (i + 0.5);
    let below = 0;
    const parts = ARK_SERIES.filter((s) => r[s.key]).map((s) => {
      const top = yAt(below + r[s.key]);
      const rect = `<rect x="${mid - barW / 2}" y="${top}" width="${barW}" height="${yAt(below) - top}" fill="${s.color}"/>`;
      below += r[s.key];
      return rect;
    }).join("");
    return `<g data-i="${i}"><rect x="${padL + slot * i}" y="${padT}" width="${slot}" height="${plotH}" fill="transparent"/>${parts}
      <text x="${mid}" y="${height - 8}" text-anchor="middle">${r.name}</text></g>`;
  }).join("");

  const summary = rows.map((r) => `${r.name}: ${ARK_SERIES.map((s) => `${s.label} ${r[s.key]}`).join(", ")}`).join("; ");
  el.innerHTML = `<svg width="${width}" height="${height}" role="img" aria-label="Alerts by ${chart.title.toLowerCase()}. ${summary}">${grid}${bars}</svg><div class="ark-tooltip" hidden></div>`;

  const tip = el.querySelector(".ark-tooltip");
  el.querySelectorAll("g[data-i]").forEach((g) => {
    const r = rows[g.dataset.i];
    g.addEventListener("mouseenter", () => {
      tip.innerHTML = `<b>${r.name}</b>${ARK_SERIES.map((s) => `<span><i style="background:${s.color}"></i>${s.label}: ${r[s.key]}</span>`).join("")}`;
      tip.hidden = false;
      const mid = padL + slot * (Number(g.dataset.i) + 0.5);
      tip.style.left = `${Math.min(Math.max(mid, tip.offsetWidth / 2), width - tip.offsetWidth / 2)}px`;
      tip.style.top = `${Math.max(0, yAt(r.total) - tip.offsetHeight - 6)}px`;
    });
    g.addEventListener("mouseleave", () => { tip.hidden = true; });
  });
}

document.querySelectorAll(".ark-legend").forEach((el) => {
  el.innerHTML = ARK_SERIES
    .map((s) => `<span><i style="background:${s.color}"></i>${s.label} <b>${arkPatients.filter((p) => p.alert === s.key).length}</b></span>`)
    .join("");
});

/* ---------------- Tables ---------------- */
const arkFlagPill = (v) => `<span class="ark-flag ${v === "Flagged" ? "is-flagged" : v === "Not evaluated" ? "is-not-evaluated" : ""}">${v}</span>`;
const arkEvalColumn = { key: "evaluationDate", label: "Evaluation date", value: () => arkDisplay(arkEvaluationDate) };

const ARK_ORG_COLUMNS = [
  { key: "org", label: "Organization" },
  { key: "active", label: "Active patients" },
  { key: "lowEligible", label: "Low-eligible patients" },
  { key: "highEligible", label: "High-eligible patients" },
  { key: "low", label: "Low", html: arkFlagPill },
  { key: "high", label: "High", html: arkFlagPill },
  arkEvalColumn,
];
const ARK_PATIENT_COLUMNS = [
  { key: "username", label: "Username" },
  { key: "org", label: "Organization" },
  { key: "language", label: "Language" },
  { key: "os", label: "OS" },
  { key: "low", label: "Low", html: arkFlagPill },
  { key: "high", label: "High", html: arkFlagPill },
  { key: "eligible", label: "Eligible" },
  { key: "notifications", label: "Priority notifications" },
  { key: "followUpDays", label: "Follow-up days" },
  { key: "unmonitoredDays", label: "Unmonitored days" },
  arkEvalColumn,
];
const arkValue = (col, row) => (col.value ? col.value(row) : row[col.key]);

/* Sortable, paged table: click a heading to sort, again to reverse. */
function arkCreateTable(tableId, columns, getRows, emptyText) {
  const table = document.getElementById(tableId);
  const sort = { col: columns[0], dir: 1 };
  const sortedRows = () => getRows().slice().sort((a, b) => {
    const x = arkValue(sort.col, a);
    const y = arkValue(sort.col, b);
    return sort.dir * (typeof x === "number" ? x - y : String(x).localeCompare(String(y)));
  });

  table.innerHTML = `<thead><tr>${columns.map((c, i) => `<th><button type="button" class="ark-sort" data-i="${i}">${c.label}<svg width="9" height="6" viewBox="0 0 9 6" fill="currentColor"><path d="M4.5 0 9 6H0Z"/></svg></button></th>`).join("")}</tr></thead><tbody id="${tableId}Rows"></tbody>`;
  const renderRows = boCreatePager(`${tableId}Rows`, sortedRows,
    (row) => `<tr>${columns.map((c) => `<td>${c.html ? c.html(arkValue(c, row)) : arkValue(c, row)}</td>`).join("")}</tr>`,
    { pageSize: 10, pageSizes: [5, 10, 25, 50], emptyColspan: columns.length, emptyText });

  function render() {
    table.querySelectorAll("th").forEach((th, i) => {
      const active = columns[i] === sort.col;
      th.setAttribute("aria-sort", active ? (sort.dir === 1 ? "ascending" : "descending") : "none");
    });
    renderRows();
  }
  table.querySelector("thead").addEventListener("click", (e) => {
    const btn = e.target.closest(".ark-sort");
    if (!btn) return;
    const col = columns[btn.dataset.i];
    sort.dir = col === sort.col ? -sort.dir : 1;
    sort.col = col;
    renderRows.resetPage();
    render();
  });
  return { render, resetPage: renderRows.resetPage, sortedRows };
}

const ARK_FILTERS = [
  { id: "arkOrgFilter", field: "org", label: "All organizations" },
  { id: "arkLanguageFilter", field: "language", label: "All languages" },
  { id: "arkOsFilter", field: "os", label: "All operating systems" },
];
const arkFilterValue = (f) => document.querySelector(`#${f.id} input`).value;
const arkFilteredPatients = () => arkPatients.filter((p) => ARK_FILTERS.every((f) => !arkFilterValue(f) || p[f.field] === arkFilterValue(f)));

const arkOrgTable = arkCreateTable("arkOrgTable", ARK_ORG_COLUMNS, () => arkOrgs, "No organizations found.");
const arkPatientTable = arkCreateTable("arkPatientTable", ARK_PATIENT_COLUMNS, arkFilteredPatients, "No patients match these filters.");

function renderArkPatients() {
  document.getElementById("arkPatientCount").textContent = arkFilteredPatients().length;
  arkPatientTable.render();
}

ARK_FILTERS.forEach((f) => {
  const select = document.getElementById(f.id);
  const values = arkCountBy({ field: f.field, last: f.field === "os" ? ARK_NO_OS : ARK_NO_LANGUAGE }).map((r) => r.name);
  select.querySelector(".bo-select-menu").innerHTML = buildBoFilterSelectOptions(values, f.label);
  select.querySelector("input").addEventListener("change", () => {
    arkPatientTable.resetPage();
    renderArkPatients();
  });
});

/* ---------------- Export CSV ---------------- */
function arkDownloadCsv(name, rows) {
  const cell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const url = URL.createObjectURL(new Blob([rows.map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `alert-rate-${name}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
const arkTableCsv = (columns, table) => [columns.map((c) => c.label), ...table.sortedRows().map((r) => columns.map((c) => arkValue(c, r)))];

document.querySelectorAll("[data-ark-export]").forEach((btn) => btn.addEventListener("click", () => {
  const name = btn.dataset.arkExport;
  if (name === "organizations") return arkDownloadCsv(name, arkTableCsv(ARK_ORG_COLUMNS, arkOrgTable));
  if (name === "patients") return arkDownloadCsv(name, arkTableCsv(ARK_PATIENT_COLUMNS, arkPatientTable));
  const chart = ARK_CHARTS.find((c) => c.file === name);
  arkDownloadCsv(`by-${name}`, [[chart.title, ...ARK_SERIES.map((s) => s.label), "Total"], ...arkCountBy(chart).map((r) => [r.name, ...ARK_SERIES.map((s) => r[s.key]), r.total])]);
}));

/* ---------------- Date range ----------------
   Sample data has no per-day history, so Apply updates the range and the
   evaluation date (the last day of the range); the counts stay the same. */
function applyArkRange() {
  arkEvaluationDate = arkToInput.value;
  const time = arkNow.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  document.getElementById("arkUpdated").textContent = `Last updated ${arkDisplay(arkToday)}, ${time} (evaluation date ${arkDisplay(arkEvaluationDate)})`;
  document.getElementById("arkRange").textContent = `${arkDisplay(arkFromInput.value)} – ${arkDisplay(arkToInput.value)}`;
  arkOrgTable.render();
  renderArkPatients();
}
[arkFromInput, arkToInput].forEach((input) => {
  input.addEventListener("input", arkValidateDates);
  input.addEventListener("click", () => { try { input.showPicker(); } catch (e) {} });
});
document.querySelectorAll("[data-ark-clear]").forEach((btn) => btn.addEventListener("click", () => {
  document.getElementById(btn.dataset.arkClear).value = "";
  arkValidateDates();
}));
arkApplyBtn.addEventListener("click", applyArkRange);

arkValidateDates();
applyArkRange();
const renderArkCharts = () => ARK_CHARTS.forEach(renderArkChart);
renderArkCharts();
window.addEventListener("resize", renderArkCharts);
