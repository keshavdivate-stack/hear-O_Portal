/* ---------------- Notifications bell (shared across all backoffice pages) ----------------
   Same panel as the developed app: each row is what happened, a type pill, the
   time, and a circle (filled = unread, hollow = read). The box in the header
   marks everything as read. The bell badge counts unread rows only. Read state
   is kept for the browser session so it carries across pages. */
(function () {
  const notifBtn = document.getElementById("notifBtn");
  const notifList = document.getElementById("notifList");
  const notifPopover = document.getElementById("notifPopover");
  if (!notifBtn || !notifList || !notifPopover) return;

  const READ_KEY = "boNotificationsRead";
  /* Also loaded from backoffice1/clinic/*.html, one folder deeper. */
  const base = /\/clinic\//.test(location.pathname) ? "../" : "";

  /* Newest first. Ticket and incident numbers match support-data.js and
     support-incidents-data.js so every row opens a real record. */
  const notifications = [
    { id: "n4", text: "CRITICAL incident INC-000139 affects 1 organisation(s) and 2 patient(s)", type: "Critical incident", time: "12/30/2026, 02:05 PM", href: "incident-detail.html?id=INC-000139", read: true },
    { id: "n5", text: "CRITICAL severity ticket #TCK-1050 was assigned to you", type: "Ticket assigned", time: "12/28/2026, 09:15 AM", href: "ticket-detail.html?ticket=TCK-1050&source=patient" },
    { id: "n3", text: "CRITICAL severity ticket #TCK-1042 was assigned to you", type: "Ticket assigned", time: "12/24/2026, 02:03 PM", href: "ticket-detail.html?ticket=TCK-1042&source=patient", read: true },
    { id: "n2", text: "API Server is not responding", type: "Server down", time: "12/23/2026, 04:39 PM", href: "overview-dashboard.html", read: true },
    { id: "n1", text: "MEDIUM severity ticket #TCK-2015 was assigned to you", type: "Ticket assigned", time: "12/18/2026, 04:06 PM", href: "ticket-detail.html?ticket=TCK-2015&source=clinic", read: true },
  ];

  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem(READ_KEY)) || {}; } catch (err) {}
  notifications.forEach((n) => { n.read = n.id in saved ? saved[n.id] : !!n.read; });

  function save() {
    const state = {};
    notifications.forEach((n) => { state[n.id] = n.read; });
    try { sessionStorage.setItem(READ_KEY, JSON.stringify(state)); } catch (err) {}
  }

  /* Header: title + "mark all as read" box (added here so the pages' markup stays the same). */
  const head = notifPopover.querySelector(".bo-notif-head");
  head.innerHTML = `
    <span>Notifications</span>
    <label class="bo-notif-all" data-tip="Mark all notifications as read">
      <input type="checkbox" id="notifMarkAll" aria-label="Mark all notifications as read" />
    </label>`;
  const markAll = head.querySelector("#notifMarkAll");

  notifList.innerHTML = notifications
    .map(
      (n) => `
    <div class="bo-notif-item" data-id="${n.id}">
      <a class="bo-notif-link" href="${base}${n.href}">
        <span class="bo-notif-text">${n.text.replace(/#?(TCK|INC)-\d+/, '<span class="bo-notif-ref">$&</span>')}</span>
        <span class="bo-notif-type">${n.type}</span>
        <span class="bo-notif-time">${n.time}</span>
      </a>
      <button type="button" class="bo-notif-dot"></button>
    </div>`
    )
    .join("");

  function refresh() {
    const unread = notifications.filter((n) => !n.read).length;
    notifBtn.dataset.count = unread;
    notifBtn.classList.toggle("badge", unread > 0);
    markAll.checked = unread === 0;
    markAll.disabled = unread === 0;
    head.querySelector(".bo-notif-all").dataset.tip = unread ? "Mark all notifications as read" : "All notifications are read";
    notifications.forEach((n) => {
      const row = notifList.querySelector(`[data-id="${n.id}"]`);
      const label = n.read ? "Mark as unread" : "Mark as read";
      row.classList.toggle("unread", !n.read);
      const dot = row.querySelector(".bo-notif-dot");
      dot.title = label;
      dot.setAttribute("aria-label", `${label}: ${n.text}`);
    });
  }

  notifList.addEventListener("click", (e) => {
    const row = e.target.closest(".bo-notif-item");
    if (!row) return;
    const item = notifications.find((n) => n.id === row.dataset.id);
    if (e.target.closest(".bo-notif-dot")) item.read = !item.read;
    else if (e.target.closest(".bo-notif-link")) item.read = true;
    else return;
    save();
    refresh();
  });

  markAll.addEventListener("change", () => {
    notifications.forEach((n) => { n.read = true; });
    save();
    refresh();
  });

  refresh();
})();
