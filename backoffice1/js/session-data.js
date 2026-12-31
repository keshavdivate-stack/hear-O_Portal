/* ---------------- Settings > Application Config > Session Data ----------------
   Needs session-data-data.js and config-common.js. */
const SD_DATA = {
  sentences: sentencesData,
  questions: questionsData,
  answers: answersData,
  iaErrors: iaErrorsData,
  reminderTimeRange: reminderTimeRangeData,
};

/* ---------------- Questions: what each type asks for ---------------- */
const SD_HEALTH_TYPES = ["Yes / No", "Yes / No with keyboard"];
const sdHasRange = (type) => /keyboard/i.test(type);
const sdHasAnswers = (type) => type === "Radio buttons";

const sdText = cfgEsc;
const sdDash = (v) => (v === undefined || v === null || v === "" ? "---" : sdText(v));

/* ---------------- Form bodies ---------------- */
const sdLangInputs = (draft, key, suffix, opts) => SD_LANGS.map((l) => cfgInput(draft, `${key}.${l}`, `${l}${suffix}`, opts)).join("");

const sdBodySentences = (draft) =>
  cfgSelect(draft, "language", "Language", SD_LANGS)
  + cfgInput(draft, "identifier", "Identifier")
  + cfgInput(draft, "sentence", "Sentence");

function sdBodyQuestions(draft) {
  const kinds = [["", "Question"], ["health", "Health Question"]].map(([value, label]) => {
    const active = (draft.health ? "health" : "") === value;
    return `<button type="button" class="bo-tab bo-seg-btn${active ? " active" : ""}" data-set-key="health" data-set-value="${value}" aria-pressed="${active}"${draft.id ? " disabled" : ""}>${label}</button>`;
  }).join("");
  return `
    <div class="bo-tabs bo-seg-toggle cfg-tabs">${kinds}</div>
    ${cfgSelect(draft, "type", "Type", draft.health ? SD_HEALTH_TYPES : SD_QUESTION_TYPES)}
    ${sdHasAnswers(draft.type) ? cfgSelect(draft, "answersName", "Answers name", answersData.map((a) => a.name)) : ""}
    ${sdHasRange(draft.type) ? `
    <label class="cfg-check"><input type="checkbox" class="bo-cell-checkbox" data-key="decimal"${draft.decimal ? " checked" : ""} /> Decimal</label>
    <div class="bo-modal-grid">
      ${cfgInput(draft, "min", "Min Value", { type: "number" })}
      ${cfgInput(draft, "max", "Max Value", { type: "number" })}
    </div>` : ""}
    ${sdLangInputs(draft, "questions", " Question")}`;
}

const sdBodyAnswers = (draft) => cfgInput(draft, "name", "Name")
  + sdLangInputs(draft, "answers", " Answers", { placeholder: "Split by ;" });

const sdBodyIaErrors = (draft) => `
    <div class="bo-modal-grid">
      ${cfgInput(draft, "name", "Name")}
      ${cfgInput(draft, "identifier", "Identifier")}
      ${cfgInput(draft, "priority", "Priority", { type: "number" })}
      ${cfgInput(draft, "rerecordAttempts", "Rerecord attempts", { type: "number" })}
      ${cfgInput(draft, "sessionRerecordAttempts", "Session rerecord attempts", { type: "number" })}
    </div>`
  + cfgHeading("Rerecord messages")
  + cfgLangCards(draft, "messages", [["regular", "Regular"], ["successful", "Successful"], ["unsuccessful", "Unsuccessful"]]);

const sdBodyReminderTimeRange = (draft) => `
    ${cfgInput(draft, "name", "Name")}
    <div class="bo-modal-grid">
      ${cfgTime(draft, "start", "Start Hour")}
      ${cfgTime(draft, "end", "End Hour")}
    </div>
    ${cfgTime(draft, "defaultTime", "Default Reminder Time")}
    ${cfgHeading("Text messages")}
    ${sdLangInputs(draft, "text", "")}`;

/* ---------------- Tabs ----------------
   cells: the row's cells; view: details popup (Questions and Answers only) */
const sdMessages = (r, key) => cfgLines(SD_LANGS.map((l) => r.messages[l][key]));

const SD_TABS = {
  sentences: {
    label: "Sentence",
    body: sdBodySentences,
    cells: (r) => [sdText(r.identifier), sdText(r.language), sdText(r.sentence)],
    archiveLabel: (r) => r.identifier || r.sentence,
  },
  questions: {
    label: "Question",
    body: sdBodyQuestions,
    cells: (r) => [
      sdText(r.type), sdDash(r.decimal), sdDash(r.min), sdDash(r.max),
      sdText(r.questions.EN) + (r.answersName ? `<div class="sd-answers-name">Answers: ${sdText(r.answersName)}</div>` : ""),
    ],
    archiveLabel: (r) => r.questions.EN || r.type,
    view: (r) => ({
      title: r.health ? "Health Question" : "Question",
      html: cfgInfoGrid([
        ["Type", r.type],
        ...(sdHasRange(r.type) ? [["Decimal", r.decimal], ["Min", r.min], ["Max", r.max]] : []),
        ...(r.answersName ? [["Answers name", r.answersName]] : []),
      ]) + cfgTable(["Language", "Question"], SD_LANGS.map((l) => [l, r.questions[l]])),
    }),
  },
  answers: {
    label: "Answer",
    body: sdBodyAnswers,
    cells: (r) => [sdText(r.name), sdText((r.answers.EN || "").replace(/;/g, ","))],
    archiveLabel: (r) => r.name,
    view: (r) => ({
      title: `Answer: ${r.name}`,
      html: cfgTable(["Language", "Answers"], SD_LANGS.map((l) => [l, r.answers[l]])),
    }),
  },
  iaErrors: {
    label: "IA Error",
    body: sdBodyIaErrors,
    wide: true,
    cells: (r) => [
      sdText(r.name), sdText(r.identifier), sdText(r.priority), sdText(r.rerecordAttempts), sdText(r.sessionRerecordAttempts),
      sdMessages(r, "regular"), sdMessages(r, "successful"), sdMessages(r, "unsuccessful"),
    ],
    archiveLabel: (r) => r.name,
  },
  reminderTimeRange: {
    label: "Reminder Time Range",
    body: sdBodyReminderTimeRange,
    cells: (r) => [sdText(r.name), sdText(r.start), sdText(r.end), sdText(r.defaultTime)],
    archiveLabel: (r) => r.name,
  },
};

const sdLangFilterSelect = document.getElementById("sentenceLangFilterSelect");
let sdActiveTab = "sentences";
let sentenceLangFilter = "";

document.querySelectorAll("#sessionDataTabs .bo-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    sdActiveTab = tab.dataset.tab;
    document.querySelectorAll("#sessionDataTabs .bo-tab").forEach((t) => t.classList.toggle("active", t === tab));
    document.querySelectorAll(".bo-tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${sdActiveTab}`));
    document.getElementById("sdAddConfigBtnLabel").textContent = SD_TABS[sdActiveTab].label;
    document.getElementById("sdViewArchivedLink").href = `archived-session-data.html?tab=${sdActiveTab}`;
    sdLangFilterSelect.hidden = sdActiveTab !== "sentences";
  });
});

/* ---------------- Tables ---------------- */
const sdPagers = {};
Object.entries(SD_TABS).forEach(([tabKey, tab]) => {
  const table = document.getElementById(`rows-${tabKey}`).closest("table");
  sdPagers[tabKey] = boCreatePager(
    `rows-${tabKey}`,
    () => SD_DATA[tabKey].map((r, i) => ({ r, i }))
      .filter(({ r }) => tabKey !== "sentences" || !sentenceLangFilter || r.language === sentenceLangFilter),
    ({ r, i }) => `
      <tr ${tab.view ? cfgRowOpen(tabKey, i) : ""}>
        ${tab.cells(r).map((c) => `<td>${c}</td>`).join("")}
        <td>${cfgRowActions(tabKey, i)}</td>
      </tr>`,
    { ...CFG_PAGER, emptyColspan: table.tHead.rows[0].cells.length, emptyText: "No entries yet." }
  );
  sdPagers[tabKey]();
});

document.getElementById("sentenceLangFilterMenu").innerHTML = buildBoFilterSelectOptions(SD_LANGS, "All");
document.getElementById("sentenceLangFilter").addEventListener("change", (e) => {
  sentenceLangFilter = e.target.value;
  sdPagers.sentences.resetPage();
  sdPagers.sentences();
});

cfgWireTables({
  open: (tabKey, idx) => cfgOpenDetails(SD_TABS[tabKey].view(SD_DATA[tabKey][idx])),
  edit: (tabKey, idx) => sdOpenForm(tabKey, SD_DATA[tabKey][idx]),
  archive(tabKey, idx) {
    const [record] = SD_DATA[tabKey].splice(idx, 1);
    const { label, archiveLabel } = SD_TABS[tabKey];
    archivedSessionData.push({ ...record, _tabKey: tabKey, _type: label, _label: archiveLabel(record) || "—", archivedDate: cfgNow() });
    sdPagers[tabKey]();
  },
});

/* ---------------- Create / edit ---------------- */
const sdForm = cfgCreateForm(document.getElementById("sdDrawerOverlay"));
const SD_TIMES = ["start", "end", "defaultTime"];

function sdToDraft(tabKey, record) {
  const draft = JSON.parse(JSON.stringify(record || {}));
  if (tabKey === "questions" && !record) draft.type = SD_QUESTION_TYPES[0];
  /* Stored as HH:MM:SS, edited as HH:MM. */
  if (tabKey === "reminderTimeRange" && record) SD_TIMES.forEach((k) => { draft[k] = draft[k].slice(0, 5); });
  return draft;
}

function sdToRecord(tabKey, draft) {
  if (tabKey === "reminderTimeRange") SD_TIMES.forEach((k) => { draft[k] += ":00"; });
  if (tabKey === "questions") {
    /* Drop what the chosen type doesn't use. */
    draft.id = draft.id || `q${Date.now()}`;
    if (sdHasRange(draft.type)) draft.decimal = !!draft.decimal;
    else ["decimal", "min", "max"].forEach((k) => { draft[k] = ""; });
    if (!sdHasAnswers(draft.type)) draft.answersName = "";
  }
  return draft;
}

function sdOpenForm(tabKey, record) {
  const { label, body, wide } = SD_TABS[tabKey];
  sdForm.open({
    title: `${record ? "Edit" : "Create"} ${label}`,
    wide,
    draft: sdToDraft(tabKey, record),
    render: body,
    editing: !!record,
    saveLabel: "Save",
    onChange(key, draft) {
      if (tabKey !== "questions") return false;
      if (key === "health" && draft.health && !SD_HEALTH_TYPES.includes(draft.type)) draft.type = SD_HEALTH_TYPES[0];
      return key === "type";
    },
    onSave(draft) {
      const saved = sdToRecord(tabKey, draft);
      if (record) Object.assign(record, saved);
      else SD_DATA[tabKey].push(saved);
      sdPagers[tabKey]();
    },
  });
}

document.getElementById("sdAddConfigBtn").addEventListener("click", () => sdOpenForm(sdActiveTab, null));
