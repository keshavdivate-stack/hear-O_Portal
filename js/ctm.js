/* ================= HCP (care team caseload) =================
   Built to answer, in this order: how many patients does the team have, who
   carries how many, and how has that changed?
   - Current: four totals; a callout for patients no member is assigned to;
     then one row per active member -- a workload bar (split by status, with
     the team average marked), Priority, Unmonitored and Not in care.
   - Trends: four totals for the period; one row per member with a small
     column per month, then Now / Monthly average / Change in plain words.
     Deactivated members show for the months they were on the team.
   Data: js/ctm-data.js (ctmRoster, ctmPatients, ctmMemberSeries). */

const HCP_IN_CARE = ["priority", "active", "baseline"];
const HCP_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const HCP_PERIODS = [
  { value: "m3", label: "Last 3 months" },
  { value: "m6", label: "Last 6 months" },
  { value: "m12", label: "Last 12 months" },
  { value: "cy", label: "Last calendar year" },
  { value: "custom", label: "Custom range" },
];

const hcpState = {
  tab: "current",
  search: "",
  members: new Set(),
  period: "m12",
  from: "",
  to: "",
  currentSort: { key: "priority", dir: -1 },
  trendsSort: { key: "avg", dir: -1 },
  trendMetric: "all",
};

/* ---------------- Helpers ---------------- */
function hcpEsc(value) {
  return String(value ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

/* Data for the visual tooltip (see showTip): heading + Priority/Active/Baseline counts. */
function breakdownAttrs(heading, v, highlight = "", only = false) {
  return `data-mo="${heading}" data-p="${v.priority}" data-a="${v.active}" data-b="${v.baseline}" data-hl="${highlight}"${only ? ' data-only="1"' : ""}`;
}

function memberInitials(name) {
  const clean = name.replace(/^Dr\.\s*/, "").replace(/,\s*(RN|NP)$/, "");
  const parts = clean.trim().split(/\s+/);
  return ((parts[0] || "")[0] + (parts[parts.length - 1] || "")[0]).toUpperCase();
}

const isActiveMember = (m) => m.active !== false;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function todayLabel() {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
}

/* Caseload for one member (by name), or for unassigned patients (null). */
function caseloadOf(memberName) {
  const patients = ctmPatients.filter((p) => p.teamMember === memberName);
  const inCare = patients.filter((p) => p.account === "Enabled" && HCP_IN_CARE.includes(p.status));
  const count = (list, pred) => list.filter(pred).length;
  const paused = count(patients, (p) => p.account === "Paused");
  const discontinued = count(patients, (p) => p.account === "Discontinued");
  return {
    priority: count(inCare, (p) => p.status === "priority"),
    active: count(inCare, (p) => p.status === "active"),
    baseline: count(inCare, (p) => p.status === "baseline"),
    total: inCare.length,
    unmonitored: count(inCare, (p) => p.monitoring === "unmonitored"),
    paused,
    discontinued,
    notInCare: paused + discontinued,
  };
}

function filtersActive() {
  return Boolean(hcpState.search) || hcpState.members.size > 0;
}

function memberMatches(m) {
  if (hcpState.members.size && !hcpState.members.has(m.name)) return false;
  const q = hcpState.search.toLowerCase();
  if (q && !`${m.name} ${m.role}`.toLowerCase().includes(q)) return false;
  return true;
}

function compareBy(sort, valueOf) {
  return (a, b) => {
    if (sort.key === "name") return a.member.name.localeCompare(b.member.name) * sort.dir;
    const diff = valueOf(a) - valueOf(b);
    return diff !== 0 ? diff * sort.dir : a.member.name.localeCompare(b.member.name);
  };
}

/* ---------------- Shared cell markup ---------------- */
function memberCell(m) {
  const inactive = !isActiveMember(m);
  const pill = inactive ? `<span class="hcp-pill-inactive">Inactive since ${m.inactiveSince}</span>` : "";
  return `
    <div class="hcp-member${inactive ? " is-inactive" : ""}">
      <span class="hcp-avatar">${memberInitials(m.name)}</span>
      <span class="hcp-member-text">
        <span class="hcp-member-name">${hcpEsc(m.name)}${pill}</span>
        <span class="hcp-member-role">${hcpEsc(m.role)}</span>
      </span>
    </div>`;
}

function sortHeader(label, key, sort, extraClass = "", tip = "") {
  const active = sort.key === key;
  const ariaSort = active ? (sort.dir < 0 ? "descending" : "ascending") : "none";
  const icon = `<svg class="hcp-sort-icon" width="10" height="12" viewBox="0 0 10 12" aria-hidden="true"><path class="up" d="M5 1 8.5 5h-7z"/><path class="down" d="M5 11 1.5 7h7z"/></svg>`;
  const tipAttr = tip ? ` data-tip="${hcpEsc(tip)}"` : "";
  return `<th class="${extraClass}" aria-sort="${ariaSort}"><button type="button" class="hcp-sort${active ? ` is-sorted ${sort.dir < 0 ? "is-desc" : "is-asc"}` : ""}" data-sort="${key}"${tipAttr}>${label}${icon}</button></th>`;
}

const chevronCell = (clickable) =>
  `<td class="hcp-go">${clickable ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>` : ""}</td>`;

/* ---------------- Summary tiles ----------------
   Plain counts a clinic lead can read at a glance: one number, one label,
   one short line saying what it means. */
function statTile({ label, value, note, tone = "", action = "" }) {
  return `
    <article class="hcp-stat${tone ? ` hcp-stat-${tone}` : ""}">
      <h2 class="hcp-stat-label">${label}</h2>
      <b class="hcp-stat-value">${value}</b>
      <p class="hcp-stat-note">${note}</p>
      ${action}
    </article>`;
}

const round1 = (n) => Math.round(n * 10) / 10;

/* ================= CURRENT ================= */
function currentRows() {
  const rows = ctmRoster
    .filter(isActiveMember)
    .filter(memberMatches)
    .map((member) => ({ member, c: caseloadOf(member.name) }));
  const s = hcpState.currentSort;
  return rows.sort(compareBy(s, (r) => r.c[s.key]));
}

/* One bar per member: length = patients in care, split by status. The dashed
   marker is the team average, so a long bar past it reads as "more than most". */
function workloadBar(c, scale, avg) {
  const seg = (cls, n) =>
    n ? `<span class="hcp-seg hcp-seg-${cls}" style="flex:${n}" data-tip="x" ${breakdownAttrs("Patients in care now", c, cls)}></span>` : "";
  return `
    <div class="hcp-load">
      <div class="hcp-bar-wrap">
        <div class="hcp-bar" role="img" aria-label="${c.total} in care: Priority ${c.priority}, Active ${c.active}, Baseline ${c.baseline}">
          ${seg("p", c.priority)}${seg("a", c.active)}${seg("b", c.baseline)}
          <span class="hcp-bar-rest" style="flex:${Math.max(0, scale - c.total)}"></span>
        </div>
        ${avg ? `<i class="hcp-avg-mark" style="left:${(avg / scale) * 100}%" aria-hidden="true"></i>` : ""}
      </div>
      <b class="hcp-load-total">${c.total}</b>
    </div>`;
}

function priorityCell(n) {
  return n ? `<span class="hcp-num-p">${n}</span>` : `<span class="hcp-dash">0</span>`;
}

function unmonitoredCell(n) {
  return n
    ? `<span class="hcp-badge-unmon" data-tip="${plural(n, "patient", "patients")} not currently monitored&#10;(can also be Priority)">${n}</span>`
    : `<span class="hcp-dash">0</span>`;
}

function notInCareCell(c) {
  if (!c.notInCare) return `<span class="hcp-dash">None</span>`;
  const parts = [];
  if (c.paused) parts.push(`${c.paused} paused`);
  if (c.discontinued) parts.push(`${c.discontinued} discontinued`);
  return `<span class="hcp-nic" data-tip="Accounts that are paused or discontinued.&#10;Not counted in Patients in care.">${parts.join(" · ")}</span>`;
}

function renderUnassigned(u, show) {
  const box = document.getElementById("hcpUnassigned");
  if (!show) { box.hidden = true; return; }
  const bits = [];
  if (u.priority) bits.push(`<b class="hcp-u-p">${u.priority} Priority</b>`);
  if (u.unmonitored) bits.push(`${u.unmonitored} unmonitored`);
  if (u.notInCare) bits.push(`${u.notInCare} not in care`);
  box.hidden = false;
  box.innerHTML = `
    <span class="hcp-u-icon" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6"/><path d="M17 8v6M14 11h6"/></svg></span>
    <p class="hcp-u-text"><b>${plural(u.total, "patient in care is", "patients in care are")} not assigned</b> to a care team member, so the whole team shares them.${bits.length ? ` <span class="hcp-u-bits">${bits.join(" · ")}</span>` : ""}</p>
    <a class="hcp-u-link" href="patient-list.html?careTeam=none">View patients</a>`;
}

function renderCurrent() {
  const rows = currentRows();
  const unassigned = caseloadOf(null);
  const showUnassigned = !filtersActive() && unassigned.total + unassigned.notInCare > 0;
  const live = rows.filter((r) => r.c.total > 0);
  const avg = live.length ? round1(live.reduce((a, r) => a + r.c.total, 0) / live.length) : 0;
  const scale = Math.max(10, ...rows.map((r) => r.c.total));
  const s = hcpState.currentSort;

  const head = `
    <thead><tr>
      ${sortHeader("CARE TEAM MEMBER", "name", s, "hcp-col-member")}
      ${sortHeader("PATIENTS IN CARE", "total", s, "hcp-col-bar")}
      ${sortHeader("PRIORITY", "priority", s, "hcp-num")}
      ${sortHeader("UNMONITORED", "unmonitored", s, "hcp-num")}
      ${sortHeader("NOT IN CARE", "notInCare", s, "hcp-col-nic", "Paused or discontinued accounts")}
      <th class="hcp-go" aria-label="Open"></th>
    </tr></thead>`;

  let body;
  if (!rows.length) {
    const onlyInactive = [...hcpState.members].length && [...hcpState.members].every((n) => !isActiveMember(ctmRoster.find((m) => m.name === n)));
    body = `<tr class="hcp-empty-row"><td colspan="6"><div class="hcp-empty">
      <b>${onlyInactive ? "No current caseload" : "No care team members match these filters"}</b>
      <span>${onlyInactive ? "Inactive members have no patients today. Open <button type=\"button\" class=\"hcp-link\" data-goto=\"trends\">Trends</button> to see the months they were on the team." : "Try a different name, or clear the filters."}</span>
    </div></td></tr>`;
  } else {
    body = rows
      .map(({ member, c }) => `
      <tr class="hcp-row" tabindex="0" data-member="${hcpEsc(member.name)}" aria-label="${hcpEsc(member.name)}: open patient list">
        <td>${memberCell(member)}</td>
        <td>${c.total ? workloadBar(c, scale, avg) : `<span class="hcp-dash">No patients in care</span>`}</td>
        <td class="hcp-num">${priorityCell(c.priority)}</td>
        <td class="hcp-num">${unmonitoredCell(c.unmonitored)}</td>
        <td>${notInCareCell(c)}</td>
        ${chevronCell(true)}
      </tr>`)
      .join("");
  }

  document.getElementById("hcpCurrentTable").innerHTML = `${head}<tbody>${body}</tbody>`;
  document.getElementById("ctmPageRangeLabel").textContent = plural(rows.length, "care team member", "care team members");
  document.getElementById("hcpAvgLabel").textContent = avg ? `Team average · ${avg} patients` : "";
  document.getElementById("hcpAvgKey").hidden = !avg;
  renderUnassigned(unassigned, showUnassigned);

  /* Totals include the not-assigned patients when the whole team is shown. */
  const sum = (k) => rows.reduce((a, r) => a + r.c[k], 0) + (showUnassigned ? unassigned[k] : 0);
  const who = filtersActive() ? plural(rows.length, "selected member", "selected members") : `the whole team`;
  document.getElementById("hcpKpis").innerHTML =
    statTile({ label: "Patients in care", value: sum("total"), note: `Across ${who}` }) +
    statTile({ label: "Priority", value: sum("priority"), note: "Need attention first", tone: "p" }) +
    statTile({ label: "Unmonitored", value: sum("unmonitored"), note: "In care, but not currently monitored", tone: "m" }) +
    statTile({
      label: "Not assigned",
      value: showUnassigned ? unassigned.total : filtersActive() ? "–" : 0,
      note: showUnassigned ? "In care with no care team member" : filtersActive() ? "Shown for the whole team only" : "Every patient has a member",
      tone: showUnassigned && unassigned.total ? "u" : "",
    });
}

/* ================= TRENDS ================= */
function periodMonths() {
  const last = ctmLastCompleteMonth();
  const shift = (key, delta) => {
    let [y, m] = key.split("-").map(Number);
    m += delta;
    while (m < 1) { m += 12; y -= 1; }
    while (m > 12) { m -= 12; y += 1; }
    return ctmMonthKey(y, m);
  };
  let from;
  let to = last.key;
  if (hcpState.period === "m3") from = shift(to, -2);
  else if (hcpState.period === "m6") from = shift(to, -5);
  else if (hcpState.period === "m12") from = shift(to, -11);
  else if (hcpState.period === "cy") {
    const y = new Date().getFullYear() - 1;
    from = ctmMonthKey(y, 1);
    to = ctmMonthKey(y, 12);
  } else {
    from = hcpState.from || shift(to, -11);
    to = hcpState.to || last.key;
    if (from > to) [from, to] = [to, from];
  }
  const months = [];
  let [y, m] = from.split("-").map(Number);
  while (ctmMonthKey(y, m) <= to && months.length < 24) {
    months.push({ key: ctmMonthKey(y, m), year: y, month: m, index: y * 12 + m, short: HCP_MONTHS[m - 1], label: `${HCP_MONTHS[m - 1]} ${y}` });
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return months;
}

const HCP_METRIC_LABELS = { all: "Patients in care", priority: "Priority patients", active: "Active patients", baseline: "Baseline patients" };

function metricOf(v) {
  return hcpState.trendMetric === "all" ? v.total : v[hcpState.trendMetric];
}

function trendRows(months) {
  const rows = [];
  ctmRoster.filter(memberMatches).forEach((member) => {
    const series = ctmMemberSeries(member, months, caseloadOf(member.name));
    const present = series.filter(Boolean);
    if (!present.length) return;
    const sum = (f) => present.reduce((a, v) => a + f(v), 0);
    const lastIdx = series.length - 1;
    rows.push({
      member,
      series,
      avgTotal: round1(sum((v) => v.total) / present.length),
      avgPriority: round1(sum((v) => v.priority) / present.length),
      maxPriority: Math.max(...present.map((v) => v.priority)),
      // For the metric picked in "Show":
      avg: round1(sum(metricOf) / present.length),
      now: series[lastIdx] ? metricOf(series[lastIdx]) : null,
      change: present.length > 1 ? metricOf(present[present.length - 1]) - metricOf(present[0]) : null,
    });
  });
  const s = hcpState.trendsSort;
  return rows.sort(compareBy(s, (r) => (r[s.key] === null ? -Infinity : r[s.key])));
}

/* One small trend line per member (sparkline) for the number picked in
   "Show". All rows share one scale from 0, so a higher line means more
   patients. Months off the team are a faint dotted line; the latest month
   gets a dot. Each month has an invisible hover area for the tooltip. */
const HCP_SPARK = { w: 220, h: 34, pad: 4 };
const HCP_METRIC_COLORS = { all: "var(--blue)", priority: "var(--hcp-priority)", active: "var(--hcp-active)", baseline: "#7E8993" };

function sparkline(series, months, max) {
  const { w, h, pad } = HCP_SPARK;
  const n = series.length;
  const step = n > 1 ? (w - pad * 2) / (n - 1) : 0;
  const x = (i) => pad + i * step;
  const y = (v) => h - pad - (max ? (v / max) * (h - pad * 2) : 0);
  const color = HCP_METRIC_COLORS[hcpState.trendMetric];
  const metric = hcpState.trendMetric;
  const hl = { priority: "p", active: "a", baseline: "b" }[metric] || "";

  // Continuous runs of months on the team -> one line (and a soft area) each.
  const runs = [];
  let run = null;
  series.forEach((v, i) => {
    if (v) { if (!run) runs.push((run = [])); run.push(i); }
    else run = null;
  });
  const area = runs.map((r) => `M${x(r[0])},${h - pad} ${r.map((i) => `L${x(i)},${y(metricOf(series[i]))}`).join(" ")} L${x(r[r.length - 1])},${h - pad} Z`).join(" ");
  const lines = runs.map((r) => `<polyline points="${r.map((i) => `${x(i)},${y(metricOf(series[i]))}`).join(" ")}" />`).join("");
  const offRuns = [];
  let off = null;
  series.forEach((v, i) => {
    if (!v) { if (!off) offRuns.push((off = [])); off.push(i); }
    else off = null;
  });
  const offLines = offRuns.map((r) => `<line class="hcp-spark-off" x1="${x(Math.max(0, r[0] - (r[0] ? 1 : 0)))}" x2="${x(Math.min(n - 1, r[r.length - 1] + (r[r.length - 1] < n - 1 ? 1 : 0)))}" y1="${h - pad}" y2="${h - pad}" />`).join("");
  const lastIdx = series.map(Boolean).lastIndexOf(true);
  const dot = lastIdx >= 0 ? `<circle class="hcp-spark-dot" cx="${x(lastIdx)}" cy="${y(metricOf(series[lastIdx]))}" r="3.5" />` : "";
  const hits = series.map((v, i) => {
    const mo = months[i];
    const hx = Math.max(0, x(i) - step / 2);
    const hw = n > 1 ? step : w;
    return v
      ? `<rect class="hcp-spark-hit" x="${hx}" y="0" width="${hw}" height="${h}" data-tip="x" ${breakdownAttrs(mo.label, v, hl, metric !== "all")} />`
      : `<rect class="hcp-spark-hit" x="${hx}" y="0" width="${hw}" height="${h}" data-tip="${mo.label} · not on the team" />`;
  }).join("");
  const values = series.filter(Boolean).map(metricOf);
  const label = values.length ? `${HCP_METRIC_LABELS[metric]} from ${values[0]} to ${values[values.length - 1]}` : "No data";
  return `<svg class="hcp-spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="--spark:${color}" role="img" aria-label="${label}">
    <line class="hcp-spark-base" x1="${pad}" x2="${w - pad}" y1="${h - pad}" y2="${h - pad}" />
    ${offLines}<path class="hcp-spark-area" d="${area}" /><g class="hcp-spark-line">${lines}</g>${dot}${hits}
  </svg>`;
}

function changeCell(r) {
  if (r.change === null) return `<span class="hcp-dash">–</span>`;
  if (r.change === 0) return `<span class="hcp-change hcp-change-flat">No change</span>`;
  const up = r.change > 0;
  const tone = hcpState.trendMetric === "priority" ? (up ? "hcp-change-bad" : "hcp-change-good") : "hcp-change-flat";
  const arrow = up
    ? `<svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M5 1 9 7H1z" fill="currentColor"/></svg>`
    : `<svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M5 9 1 3h8z" fill="currentColor"/></svg>`;
  return `<span class="hcp-change ${tone}">${arrow}${Math.abs(r.change)} ${up ? "more" : "fewer"}</span>`;
}

function renderTrends() {
  const months = periodMonths();
  const rows = trendRows(months);
  const s = hcpState.trendsSort;
  const metric = hcpState.trendMetric;
  const metricLabel = HCP_METRIC_LABELS[metric];
  const max = Math.max(1, ...rows.flatMap((r) => r.series.filter(Boolean).map(metricOf)));
  const first = months[0];
  const last = months[months.length - 1];
  const range = months.length ? `${first.label} – ${last.label}` : "";

  const head = `
    <thead><tr>
      ${sortHeader("CARE TEAM MEMBER", "name", s, "hcp-col-member")}
      <th class="hcp-col-chart"><span class="hcp-spark-head">TREND<small>${first ? `${first.short} ${first.year} – ${last.short} ${last.year}` : ""}</small></span></th>
      ${sortHeader("NOW", "now", s, "hcp-num", last ? `${last.label}, the last month in the period` : "")}
      ${sortHeader("MONTHLY AVERAGE", "avg", s, "hcp-num")}
      ${sortHeader("CHANGE", "change", s, "hcp-num", first ? `Compared with ${first.label}` : "")}
      <th class="hcp-go" aria-label="Open"></th>
    </tr></thead>`;

  const body = rows.length
    ? rows
        .map((r) => {
          const clickable = isActiveMember(r.member);
          return `
      <tr class="hcp-row${clickable ? "" : " is-static"}"${clickable ? ` tabindex="0" data-member="${hcpEsc(r.member.name)}" aria-label="${hcpEsc(r.member.name)}: open patient list"` : ""}>
        <td>${memberCell(r.member)}</td>
        <td class="hcp-col-chart">${sparkline(r.series, months, max)}</td>
        <td class="hcp-num">${r.now === null ? `<span class="hcp-dash" data-tip="Not on the team in ${last.label}">–</span>` : `<b class="hcp-total${metric === "priority" ? " hcp-total-p" : ""}">${r.now}</b>`}</td>
        <td class="hcp-num">${r.avg}</td>
        <td class="hcp-num">${changeCell(r)}</td>
        ${chevronCell(clickable)}
      </tr>`;
        })
        .join("")
    : `<tr class="hcp-empty-row"><td colspan="6"><div class="hcp-empty"><b>No care team members match these filters</b><span>Try a different name or period, or clear the filters.</span></div></td></tr>`;

  document.getElementById("hcpTrendsTable").innerHTML = `${head}<tbody>${body}</tbody>`;
  document.getElementById("hcpTrendsRangeLabel").textContent = plural(rows.length, "care team member", "care team members");
  document.getElementById("hcpTrendsTitle").textContent = `${metricLabel} each month`;

  /* Legend: the line colour for the number being shown. */
  const key = document.getElementById("hcpSparkKey");
  key.style.setProperty("--spark", HCP_METRIC_COLORS[metric]);
  document.getElementById("hcpSparkKeyLabel").textContent = metricLabel;

  const avgAll = rows.length ? round1(rows.reduce((a, r) => a + r.avg, 0) / rows.length) : 0;
  const top = rows.reduce((a, r) => (!a || r.avg > a.avg ? r : a), null);
  const rise = rows.filter((r) => r.change > 0).reduce((a, r) => (!a || r.change > a.change ? r : a), null);
  const lower = metric === "all" ? "patients in care" : metricLabel.toLowerCase();
  document.getElementById("hcpKpis").innerHTML =
    statTile({ label: "Average per member", value: avgAll, note: `${lower[0].toUpperCase() + lower.slice(1)} in a typical month` }) +
    statTile({ label: "Highest average", value: top ? top.avg : "–", note: top ? hcpEsc(top.member.name) : "No members", tone: metric === "priority" ? "p" : "" }) +
    statTile({ label: "Biggest increase", value: rise ? `+${rise.change}` : "0", note: rise ? `${hcpEsc(rise.member.name)}, since ${first.short}` : "No one went up in this period", tone: rise && metric === "priority" ? "p" : "" }) +
    statTile({ label: "Period", value: plural(months.length, "month", "months"), note: range });

  return months;
}

/* ================= Render / view switch ================= */
function renderHcp() {
  const trends = hcpState.tab === "trends";
  document.getElementById("hcpCurrentView").hidden = trends;
  document.getElementById("hcpTrendsView").hidden = !trends;
  document.querySelector('.checkbox-filter[data-name="hcpPeriod"]').hidden = !trends;
  document.querySelector('.checkbox-filter[data-name="hcpStatus"]').hidden = !trends;
  document.getElementById("hcpCustomRange").hidden = !(trends && hcpState.period === "custom");

  if (trends) renderTrends();
  else renderCurrent();
}

function setTab(tab) {
  hcpState.tab = tab;
  [["current", "hcpTabCurrent"], ["trends", "hcpTabTrends"]].forEach(([key, id]) => {
    const btn = document.getElementById(id);
    btn.classList.toggle("active", key === tab);
    btn.setAttribute("aria-selected", String(key === tab));
    btn.tabIndex = key === tab ? 0 : -1;
  });
  renderHcp();
}

document.getElementById("hcpTabCurrent").addEventListener("click", () => setTab("current"));
document.getElementById("hcpTabTrends").addEventListener("click", () => setTab("trends"));
document.querySelector(".hcp-head .filter-tabs").addEventListener("keydown", (e) => {
  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
  const next = hcpState.tab === "current" ? "trends" : "current";
  setTab(next);
  document.getElementById(next === "current" ? "hcpTabCurrent" : "hcpTabTrends").focus();
});

/* ---------------- Table interactions: sort, open member, empty-state link ---------------- */
function wireTable(tableId, sortState) {
  const table = document.getElementById(tableId);
  table.addEventListener("click", (e) => {
    const sortBtn = e.target.closest("[data-sort]");
    if (sortBtn) {
      const key = sortBtn.dataset.sort;
      if (sortState.key === key) sortState.dir = -sortState.dir;
      else {
        sortState.key = key;
        sortState.dir = key === "name" ? 1 : -1;
      }
      renderHcp();
      return;
    }
    const goto = e.target.closest("[data-goto]");
    if (goto) {
      setTab(goto.dataset.goto);
      return;
    }
    const row = e.target.closest("tr[data-member]");
    if (row) openMember(row.dataset.member);
  });
  table.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const row = e.target.closest("tr[data-member]");
    if (!row || e.target !== row) return;
    e.preventDefault();
    openMember(row.dataset.member);
  });
}

function openMember(name) {
  location.href = `patient-list.html?careTeam=${encodeURIComponent(name)}`;
}

wireTable("hcpCurrentTable", hcpState.currentSort);
wireTable("hcpTrendsTable", hcpState.trendsSort);

/* ---------------- Tooltip (one floating element, so it isn't clipped by the scrolling table) ---------------- */
const hcpTip = document.createElement("div");
hcpTip.className = "hcp-tip";
hcpTip.setAttribute("role", "tooltip");
document.body.appendChild(hcpTip);
let hcpTipTarget = null;

function showTip(target) {
  hcpTipTarget = target;
  const d = target.dataset;
  if (d.p !== undefined) {
    const p = +d.p, a = +d.a, b = +d.b, total = p + a + b;
    const row = (cls, label, n) => `
      <div class="hcp-tip-row${d.hl === cls ? " is-hl" : ""}">
        <i class="hcp-tip-dot hcp-mix-${cls}"></i><span>${label}</span>
        <span class="hcp-tip-track"><b class="hcp-mix-${cls}" style="width:${total ? (n / total) * 100 : 0}%"></b></span>
        <strong>${n}</strong>
      </div>`;
    if (d.only) {
      const names = { p: "Priority", a: "Active", b: "Baseline" };
      const n = { p, a, b }[d.hl];
      hcpTip.innerHTML = `
      <div class="hcp-tip-head"><span>${hcpEsc(d.mo)}</span></div>
      ${row(d.hl, names[d.hl], n)}
      <div class="hcp-tip-foot">of ${total} patients in care</div>`;
      hcpTip.classList.add("is-rich");
      positionTip(target);
      return;
    }
    hcpTip.innerHTML = `
      <div class="hcp-tip-head"><span>${hcpEsc(d.mo)}</span><span class="hcp-tip-total"><strong>${total}</strong> in care</span></div>
      ${row("p", "Priority", p)}${row("a", "Active", a)}${row("b", "Baseline", b)}`;
    hcpTip.classList.add("is-rich");
  } else {
    hcpTip.textContent = d.tip;
    hcpTip.classList.remove("is-rich");
  }
  positionTip(target);
}

function positionTip(target) {
  hcpTip.classList.add("show");
  const r = target.getBoundingClientRect();
  const t = hcpTip.getBoundingClientRect();
  let top = r.top - t.height - 8;
  if (top < 8) top = r.bottom + 8;
  const left = Math.min(window.innerWidth - t.width - 8, Math.max(8, r.left + r.width / 2 - t.width / 2));
  hcpTip.style.top = `${top}px`;
  hcpTip.style.left = `${left}px`;
}

function hideTip() {
  hcpTipTarget = null;
  hcpTip.classList.remove("show");
}

document.addEventListener("mouseover", (e) => {
  const target = e.target.closest("[data-tip]");
  if (target && target !== hcpTipTarget) showTip(target);
  else if (!target && hcpTipTarget) hideTip();
});
document.addEventListener("focusin", (e) => {
  const target = e.target.closest("[data-tip]");
  if (target) showTip(target);
});
document.addEventListener("focusout", hideTip);
document.addEventListener("scroll", hideTip, true);

/* ---------------- Search ---------------- */
document.getElementById("ctmSearchInput").addEventListener("input", (e) => {
  hcpState.search = e.target.value.trim();
  renderHcp();
});

/* ---------------- Filter menus (portaled so the scrolling filter bar can't clip them) ---------------- */
const ctmPortaledMenus = new Map();

function positionMenu(trigger, menu) {
  const rect = trigger.getBoundingClientRect();
  const menuHeight = Math.min(menu.scrollHeight || 280, 320) + 12;
  const openUpward = window.innerHeight - rect.bottom < menuHeight && rect.top > menuHeight;
  menu.style.position = "fixed";
  menu.style.left = `${rect.left}px`;
  menu.style.minWidth = `${rect.width}px`;
  menu.style.top = openUpward ? "auto" : `${rect.bottom + 6}px`;
  menu.style.bottom = openUpward ? `${window.innerHeight - rect.top + 6}px` : "auto";
}

function openMenu(wrap, menu) {
  if (!ctmPortaledMenus.has(menu)) ctmPortaledMenus.set(menu, { parent: menu.parentNode, next: menu.nextSibling });
  document.body.appendChild(menu);
  menu.classList.add("checkbox-filter-menu-portaled");
  positionMenu(wrap.querySelector(".filter-btn"), menu);
}

function closeMenu(menu) {
  const original = ctmPortaledMenus.get(menu);
  if (original && menu.parentNode === document.body) {
    if (original.next && original.next.parentNode === original.parent) original.parent.insertBefore(menu, original.next);
    else original.parent.appendChild(menu);
  }
  menu.classList.remove("checkbox-filter-menu-portaled");
  ["position", "left", "top", "bottom", "minWidth"].forEach((k) => (menu.style[k] = ""));
}

function closeAllMenus() {
  document.querySelectorAll(".checkbox-filter.open").forEach((el) => el.classList.remove("open"));
  document.querySelectorAll(".checkbox-filter-menu-portaled").forEach(closeMenu);
}

document.addEventListener("click", closeAllMenus);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAllMenus(); });

function wireMenu(name, menu) {
  const wrap = document.querySelector(`.checkbox-filter[data-name="${name}"]`);
  wrap.querySelector(".filter-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    const willOpen = !wrap.classList.contains("open");
    closeAllMenus();
    wrap.classList.toggle("open", willOpen);
    if (willOpen) openMenu(wrap, menu);
  });
  menu.addEventListener("click", (e) => e.stopPropagation());
  return wrap;
}

/* Care Team Member (multi-select; inactive members are listed and tagged) */
const ctmTeamMemberMenu = document.getElementById("ctmTeamMemberMenu");
ctmTeamMemberMenu.innerHTML = ctmRoster
  .map(
    (m) => `<label class="checkbox-filter-option"><input type="checkbox" value="${hcpEsc(m.name)}" /><span class="hcp-opt-name">${hcpEsc(m.name)}</span>${isActiveMember(m) ? "" : `<span class="hcp-opt-tag">Inactive</span>`}</label>`
  )
  .join("");
const ctmTeamMemberWrap = wireMenu("ctmTeamMember", ctmTeamMemberMenu);
const ctmTeamMemberLabel = ctmTeamMemberWrap.querySelector(".checkbox-filter-label");

function syncMemberLabel() {
  const n = hcpState.members.size;
  ctmTeamMemberLabel.textContent = n ? `Care Team Member (${n})` : "Care Team Member";
  ctmTeamMemberWrap.querySelector(".filter-btn").classList.toggle("hcp-filter-on", n > 0);
}

ctmTeamMemberMenu.addEventListener("change", (e) => {
  const cb = e.target.closest('input[type="checkbox"]');
  if (!cb) return;
  if (cb.checked) hcpState.members.add(cb.value);
  else hcpState.members.delete(cb.value);
  syncMemberLabel();
  renderHcp();
});

/* Time range (Trends) */
const hcpPeriodMenu = document.getElementById("hcpPeriodMenu");
wireMenu("hcpPeriod", hcpPeriodMenu);

function renderPeriodMenu() {
  hcpPeriodMenu.innerHTML = HCP_PERIODS.map(
    (p) => `<button type="button" class="hcp-period-opt${p.value === hcpState.period ? " is-selected" : ""}" role="option" aria-selected="${p.value === hcpState.period}" data-period="${p.value}">${p.label}<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="5 12 10 17 19 7"/></svg></button>`
  ).join("");
  document.getElementById("hcpPeriodLabel").textContent = HCP_PERIODS.find((p) => p.value === hcpState.period).label;
}

hcpPeriodMenu.addEventListener("click", (e) => {
  const opt = e.target.closest("[data-period]");
  if (!opt) return;
  hcpState.period = opt.dataset.period;
  renderPeriodMenu();
  closeAllMenus();
  renderHcp();
  if (hcpState.period === "custom") document.getElementById("hcpRangeFrom").focus();
});

const rangeFrom = document.getElementById("hcpRangeFrom");
const rangeTo = document.getElementById("hcpRangeTo");
function resetRange() {
  const last = ctmLastCompleteMonth();
  const y = last.year - 1;
  hcpState.from = ctmMonthKey(y, 1);
  hcpState.to = ctmMonthKey(y, 12);
  rangeFrom.value = hcpState.from;
  rangeTo.value = hcpState.to;
  [rangeFrom, rangeTo].forEach((input) => {
    input.min = "2024-01";
    input.max = last.key;
  });
}
[rangeFrom, rangeTo].forEach((input) =>
  input.addEventListener("change", () => {
    hcpState.from = rangeFrom.value;
    hcpState.to = rangeTo.value;
    renderHcp();
  })
);

/* Show (Trends): which number the monthly columns, Now, Average and Change use */
const HCP_STATUSES = [
  { value: "all", label: "All patients in care" },
  { value: "priority", label: "Priority only" },
  { value: "active", label: "Active only" },
  { value: "baseline", label: "Baseline only" },
];
const hcpStatusMenu = document.getElementById("hcpStatusMenu");
const hcpStatusWrap = wireMenu("hcpStatus", hcpStatusMenu);

function renderStatusMenu() {
  hcpStatusMenu.innerHTML = HCP_STATUSES.map(
    (o) => `<button type="button" class="hcp-period-opt${o.value === hcpState.trendMetric ? " is-selected" : ""}" role="option" aria-selected="${o.value === hcpState.trendMetric}" data-status="${o.value}">${o.label}<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="5 12 10 17 19 7"/></svg></button>`
  ).join("");
  document.getElementById("hcpStatusLabel").textContent = HCP_STATUSES.find((o) => o.value === hcpState.trendMetric).label;
  hcpStatusWrap.querySelector(".filter-btn").classList.toggle("hcp-filter-on", hcpState.trendMetric !== "all");
}

hcpStatusMenu.addEventListener("click", (e) => {
  const opt = e.target.closest("[data-status]");
  if (!opt) return;
  hcpState.trendMetric = opt.dataset.status;
  renderStatusMenu();
  closeAllMenus();
  renderHcp();
});

/* Clear all */
document.getElementById("ctmClearFilters").addEventListener("click", () => {
  document.getElementById("ctmSearchInput").value = "";
  hcpState.search = "";
  hcpState.members.clear();
  ctmTeamMemberMenu.querySelectorAll('input[type="checkbox"]').forEach((cb) => (cb.checked = false));
  syncMemberLabel();
  hcpState.period = "m12";
  hcpState.trendMetric = "all";
  renderStatusMenu();
  resetRange();
  renderPeriodMenu();
  Object.assign(hcpState.currentSort, { key: "priority", dir: -1 });
  Object.assign(hcpState.trendsSort, { key: "avg", dir: -1 });
  renderHcp();
});

/* ================= Export Report ================= */
const userStatus = (m) => (isActiveMember(m) ? "Active" : `Inactive since ${m.inactiveSince}`);

function describeCtmFilters() {
  const parts = [];
  if (hcpState.search) parts.push(`Search = "${hcpState.search}"`);
  if (hcpState.members.size) parts.push(`Care Team Member = ${[...hcpState.members].join(", ")}`);
  if (hcpState.tab === "trends") parts.push(`Period = ${HCP_PERIODS.find((p) => p.value === hcpState.period).label}`);
  return parts.length ? parts.join(", ") : "None";
}

function currentExport() {
  const rows = currentRows().map((r) => ({ name: r.member.name, role: r.member.role, status: userStatus(r.member), c: r.c }));
  const unassigned = caseloadOf(null);
  if (!filtersActive()) rows.unshift({ name: "Not assigned (shared with the whole team)", role: "", status: "", c: unassigned });
  const columns = [
    { label: "Care Team Member", value: (r) => r.name },
    { label: "Role", value: (r) => r.role },
    { label: "User Status", value: (r) => r.status },
    { label: "Patients in Care", value: (r) => r.c.total },
    { label: "Priority", value: (r) => r.c.priority },
    { label: "Active", value: (r) => r.c.active },
    { label: "Baseline", value: (r) => r.c.baseline },
    { label: "Unmonitored", value: (r) => r.c.unmonitored },
    { label: "Paused", value: (r) => r.c.paused },
    { label: "Discontinued", value: (r) => r.c.discontinued },
  ];
  return { rows, columns, reportLabel: `HCP · Current (as of ${todayLabel()})`, prefix: "hcp-current" };
}

function trendsExport() {
  const months = periodMonths();
  const rows = trendRows(months);
  const columns = [
    { label: "Care Team Member", value: (r) => r.member.name },
    { label: "Role", value: (r) => r.member.role },
    { label: "User Status", value: (r) => userStatus(r.member) },
    { label: "Avg In Care", value: (r) => r.avgTotal },
    { label: "Avg Priority", value: (r) => r.avgPriority },
    { label: "Max Priority", value: (r) => r.maxPriority },
  ];
  months.forEach((mo, i) => {
    columns.push({ label: `${mo.label} In Care`, value: (r) => (r.series[i] ? r.series[i].total : "") });
    columns.push({ label: `${mo.label} Priority`, value: (r) => (r.series[i] ? r.series[i].priority : "") });
  });
  const range = months.length ? `${months[0].label} – ${months[months.length - 1].label}` : "";
  return { rows, columns, reportLabel: `HCP · Trends (${range})`, prefix: "hcp-trends" };
}

function csvEscape(value) {
  const str = String(value ?? "");
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

function downloadCsv(prefix, columns, rowsData) {
  const header = columns.map((c) => csvEscape(c.label));
  const lines = [header.join(",")].concat(rowsData.map((r) => columns.map((c) => csvEscape(c.value(r))).join(",")));
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${prefix}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const exportReportOverlay = document.getElementById("exportReportOverlay");
let pendingCtmExport = null;

document.getElementById("exportCtmReportBtn").addEventListener("click", () => {
  pendingCtmExport = hcpState.tab === "trends" ? trendsExport() : currentExport();
  document.getElementById("exportSummaryBox").innerHTML = `
    <div><b>Report:</b> ${hcpEsc(pendingCtmExport.reportLabel)}</div>
    <div><b>Filters:</b> ${hcpEsc(describeCtmFilters())}</div>
    <div><b>Rows:</b> ${pendingCtmExport.rows.length}</div>
  `;
  exportReportOverlay.classList.add("open");
});

document.getElementById("cancelExportReport").addEventListener("click", () => exportReportOverlay.classList.remove("open"));
exportReportOverlay.addEventListener("click", (e) => { if (e.target === exportReportOverlay) exportReportOverlay.classList.remove("open"); });

document.getElementById("confirmExportReport").addEventListener("click", () => {
  if (!pendingCtmExport) return;
  const format = document.querySelector('input[name="exportFormat"]:checked')?.value || "CSV";
  if (format !== "CSV") {
    alert(`${format} export is coming soon — please use CSV for now.`);
    return;
  }
  downloadCsv(pendingCtmExport.prefix, pendingCtmExport.columns, pendingCtmExport.rows);
  exportReportOverlay.classList.remove("open");
});

/* ---------------- Init ---------------- */
resetRange();
renderPeriodMenu();
renderStatusMenu();
syncMemberLabel();
setTab("current");
