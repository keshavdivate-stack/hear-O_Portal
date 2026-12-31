/* ---------------- Shared MM/DD/YYYY date box (.bo-date-field.is-formatted) ----------------
   A native date input always follows the browser's own date format, so the value
   is drawn as MM/DD/YYYY on top of it, with a clear button. Markup per box:
     <span class="bo-date-value" data-date-value="inputId"></span>
     <input type="date" id="inputId" />
     <button type="button" class="bo-date-clear" data-date-clear="inputId">
   Call boSyncDateFields() after setting an input's value from code. */
const boPad2 = (n) => String(n).padStart(2, "0");
const boIsoDate = (d) => `${d.getFullYear()}-${boPad2(d.getMonth() + 1)}-${boPad2(d.getDate())}`;
const boDisplayDate = (iso) => { const [y, m, d] = iso.split("-"); return `${m}/${d}/${y}`; };

function boSyncDateFields() {
  document.querySelectorAll("[data-date-value]").forEach((el) => {
    const value = document.getElementById(el.dataset.dateValue).value;
    el.textContent = value ? boDisplayDate(value) : "MM/DD/YYYY";
    el.classList.toggle("placeholder", !value);
  });
  document.querySelectorAll("[data-date-clear]").forEach((b) => { b.hidden = !document.getElementById(b.dataset.dateClear).value; });
}

document.querySelectorAll(".bo-date-field.is-formatted input").forEach((input) => {
  input.addEventListener("input", boSyncDateFields);
  input.addEventListener("click", () => { try { input.showPicker(); } catch (e) {} });
});
document.querySelectorAll("[data-date-clear]").forEach((btn) => btn.addEventListener("click", () => {
  const input = document.getElementById(btn.dataset.dateClear);
  input.value = "";
  input.dispatchEvent(new Event("input", { bubbles: true }));
}));
boSyncDateFields();
