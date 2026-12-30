/* ---------------- Shared by support.html and ticket-detail.html ----------------
   Ticket handling defaults (Level) and the seeded patient device info --
   ported from backoffice1/js/support-tickets-common.js and adapted to the
   clinic portal's ticket shape (ticketList entries: ticketId, organization,
   type, who, patientName, category, issueType, origin, severity, state,
   assignedTo, created, description, history -- no separate patientId field,
   so `who` doubles as the patient id for Patient-type tickets; `created` is
   "dd.mm.yyyy", not backoffice's "dd/mm/yyyy hh:mm"). */

/* ---------------- Ticket history ----------------
   Clinic's ticketList already seeds t.history = [{ date, title, detail }]
   for every ticket at load time (see js/support-data.js), so unlike
   backoffice this never needs to be back-filled lazily -- this helper just
   gives ticket-detail.js the same call shape backoffice's ticket-detail.js
   uses, in case a ticket is ever added without history attached. */
function ensureTicketHistory(ticket) {
  if (!ticket.history) {
    ticket.history = [{ date: ticket.created, title: "Ticket Created" }];
  }
  return ticket.history;
}

/* ---------------- Handling: default Level ----------------
   The clinic's ticketList has no `tier`/`level` field -- unlike backoffice's
   seeded data. Give every ticket a one-time default the first time its
   Handling form is opened: prefer whatever Level the ticket's current
   assignedTo agent actually belongs to (TIER_AGENTS/AGENT_LEVEL, see
   support-data.js), so the Handling form doesn't show a Level that
   immediately reassigns the ticket away from its existing owner. Only
   falls back to a severity-based guess when assignedTo isn't a recognized
   support-team member. */
function deriveDefaultTier(ticket) {
  if (ticket.tier) return ticket.tier;
  const agentLevel = AGENT_LEVEL[ticket.assignedTo];
  if (agentLevel) {
    ticket.tier = agentLevel;
    return ticket.tier;
  }
  const bySeverity = { Critical: "Level 3", High: "Level 2", Medium: "Level 1", Low: "Level 1" };
  ticket.tier = bySeverity[ticket.severity] || "Level 1";
  return ticket.tier;
}

/* ---------------- Handling: Organization choices ----------------
   Backoffice draws Level 3's Organization select from a dedicated `orgs`
   list (orgs-data.js). Clinic has no such reference list, so the choices
   are simply every organization code already used across ticketList. */
const TICKET_ORG_CODES = [...new Set(ticketList.map((t) => t.organization))].sort();

/* ---------------- Seeded random (same algorithm as backoffice) ---------------- */
function seededRandom(seed) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return () => {
    hash = (hash * 1103515245 + 12345) >>> 0;
    return hash / 4294967296;
  };
}

function pickFrom(rand, arr) {
  return arr[Math.floor(rand() * arr.length)];
}

/* Like buildCustomSelectOptions (js/custom-select.js), but for a list of
   support team member names -- the option (and the trigger, once selected)
   displays "Name (Level X)" via agentLabel() while the underlying stored
   value stays the plain name. Mirrors backoffice's buildAgentSelectOptions. */
function buildAgentSelectOptions(names) {
  return names
    .map(
      (n) => `
      <div class="custom-select-option" data-value="${n}">${agentLabel(n)}
        <svg class="option-check" width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M4 12L9 17L20 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </div>`
    )
    .join("");
}

/* ---------------- Patient device info ----------------
   App, device and permission details for the ticket page's "Patient Device
   Info" card -- same fields, order and wording as the developed app. Seeded
   off the patient, so the same patient always shows the same device. */
const LOG_DEVICES = [
  { deviceId: "iPhone17-5", os: "iOS 26.5", platform: "iOS" },
  { deviceId: "iPhone16-2", os: "iOS 18.4", platform: "iOS" },
  { deviceId: "iPhone14-7", os: "iOS 17.6", platform: "iOS" },
  { deviceId: "SM-G991B", os: "Android 14", platform: "Android" },
  { deviceId: "Pixel-7", os: "Android 14", platform: "Android" },
];
const LOG_APP_VERSIONS = ["3.1.5", "3.2.0", "3.2.7", "3.3.0", "3.4.1"];

function buildDeviceInfo(ticket) {
  const rand = seededRandom(ticket.who || ticket.ticketId);
  const device = pickFrom(rand, LOG_DEVICES);
  const appVersion = pickFrom(rand, LOG_APP_VERSIONS);
  const buildNumber = 80 + Math.floor(rand() * 20);
  const storageGb = (8 + rand() * 180).toFixed(1);
  const permission = (deniedChance) => (rand() < deniedChance ? "Denied" : "Granted");
  /* Voice Engine tickets skew toward a denied microphone, a common cause. */
  const microphone = permission(ticket.category === "Voice Engine" ? 0.6 : 0.1);
  const hour = 8 + Math.floor(rand() * 12);
  const minute = String(Math.floor(rand() * 60)).padStart(2, "0");
  const time = `${String(hour % 12 || 12).padStart(2, "0")}:${minute} ${hour < 12 ? "AM" : "PM"}`;

  return [
    ["App Version", appVersion],
    ["Build Number", String(buildNumber)],
    ["Platform", device.platform],
    ["Device Model", device.deviceId],
    ["OS Version", device.os.replace(/^\D+/, "")],
    ["Available Storage", `${storageGb} GB`],
    ["Device Language", "English"],
    ["Last Active", `${ticket.created}, ${time}`],
    ["Microphone", microphone],
    ["Notifications", permission(0.15)],
    ["Health Data Access", permission(0.15)],
    ["Blood Pressure Data Access", permission(0.15)],
    ["Chat Consent", permission(0.4)],
  ];
}
