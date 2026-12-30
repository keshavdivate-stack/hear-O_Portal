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
  link.href = "../ehr.html";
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
wireTopbarToggle("langBtn", "langPopover");
wireTopbarToggle("moreBtn", "morePopover");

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
