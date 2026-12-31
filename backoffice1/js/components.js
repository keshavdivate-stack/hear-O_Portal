/* ---------------- Settings > Application Config > Components ----------------
   Needs session-data-data.js (sentences, questions, IA errors and reminder
   time ranges the configs are built from) and config-common.js. */
const DATA = {
  main: mainConfigs,
  sentences: sentencesConfigs,
  questions: questionsConfigs,
  inputAssessment: inputAssessmentConfigs,
  generalParams: generalParamsConfigs,
  reminder: reminderConfigs,
  iaErrors: iaErrorsConfigs,
};

/* ---------------- Fields: [key, label, type] ----------------
   One list per config, used by both its form and its details popup. */
const INPUT_ASSESSMENT_FIELDS = [
  ["name", "Name"],
  ["noSpeechAfterStart", "No Speech After Start Threshold", "number"],
  ["noStopAfterSpeech", "No Stop After Speech Threshold", "number"],
  ["earlySpeech", "Early Speech Threshold", "number"],
  ["lateSpeech", "Late Speech Threshold", "number"],
  ["avgNoise", "Avg Noise Threshold", "number"],
  ["postNoSpeech", "Post No Speech Threshold", "number"],
  ["preNoSpeech", "Pre No Speech Threshold", "number"],
  ["noiseBufferLength", "Noise Buffer Length", "number"],
  ["snrThreshold", "SNR Threshold", "number"],
  ["softSpeaking", "Soft Speaking Threshold", "number"],
  ["loudSpeaking", "Loud Speaking Threshold", "number"],
  ["totalNoise", "Total Noise Threshold", "number"],
  ["variance", "Variance Threshold", "number"],
  ["postMargin", "Post Margin", "number"],
  ["preMargin", "Pre Margin", "number"],
  ["asrTimeout", "ASR Timeout", "number"],
  ["androidMicModel", "Android Mic Model"],
  ["reportIaErrors", "Report IA Errors", "yesno"],
  ["showPatientIaErrors", "Show Patient IA Errors", "yesno"],
  ["showMessageAtLast", "Show Message At Last", "yesno"],
];
const SESSION_MESSAGES = [["successful", "Successful Session"], ["unsuccessful", "Unsuccessful Session"]];

const GENERAL_PARAMS_FIELDS = [
  ["name", "Name"],
  ["appTimeout", "App Timeout (min)", "number"],
  ["recordingTimeout", "Recording Timeout (sec)", "number"],
  ["recordButtonAnimTimeout", "Record Button Animation Timeout (sec)", "number"],
  ["uploadMessageTimeout", "Upload Message Timeout (sec)", "number"],
  ["uploadCompleteMessageTimeout", "Upload Complete Message Timeout (sec)", "number"],
  ["chatMessageTimeout", "Chat Message Time Out", "number"],
  ["maxVideoDuration", "Maximum Video Recording Duration (sec)", "number"],
  ["getLocation", "Get Location", "yesno"],
  ["enableMessages", "Enable Messages", "yesno"],
  ["longPressAlert", "Is Long Press Alert Enabled", "yesno"],
  ["sensorsDataEnabled", "Is Sensors Data Enabled", "yesno"],
  ["notificationsOffAlarm", "Is Notifications Off Alarm Enabled", "yesno"],
  ["flightModeAlarm", "Is Flight Mode Alarm Enabled", "yesno"],
  ["networkSettingsOffAlarm", "Is Network Settings Off Alarm Enabled", "yesno"],
  ["filesNotUploadedAlarm", "Is Files Is Not Uploaded Alarm Enabled", "yesno"],
  ["noInternetAlarm", "Is No Internet Alarm Enabled", "yesno"],
  ["healthQuestionsEnabled", "Is Health Questions Enabled", "yesno"],
  ["healthQuestionsInterval", "Health Questions Interval (days)", "number"],
  ["commIssueFilesCount", "Comm Issue Files Count", "number"],
  ["trainingVersion", "Training Version"],
  ["lexiconsVersion", "Lexicons Version"],
  ["translationVersion", "Translation Version"],
];

const REMINDER_FIELDS = [
  ["name", "Name"],
  ["sessionSeparatorsHours", "Session Separators Hours", "optional"],
  ["reminderStiffness", "Reminder Stiffness", "number"],
  ["daysBackConsideration", "Days Back Consideration", "number"],
  ["daysBackCalc", "Days Back Calc", "number"],
  ["minSessionCalc", "Min Session Calc", "number"],
  ["startBlackout", "Start BlackOut Period", "time"],
  ["endBlackout", "End BlackOut Period", "time"],
];
const REMINDER_MESSAGES = [["first", "First Day Reminder"], ["second", "Second Day Reminder"], ["following", "Following Second Day Reminder"]];

const MAIN_LINKS = [
  ["sentencesConfig", "Sentences Config", "sentences"],
  ["questionsConfig", "Questions Config", "questions"],
  ["inputAssessmentConfig", "Input Assessment Config", "inputAssessment"],
  ["generalParamsConfig", "General Config", "generalParams"],
  ["reminderConfig", "Reminder Config", "reminder"],
  ["iaErrorsConfig", "IA Errors Config", "iaErrors"],
];

/* ---------------- Form bodies ---------------- */
function fieldGrid(draft, fields) {
  return `<div class="bo-modal-grid">${fields.map(([key, label, type]) => {
    if (type === "yesno") return cfgSelect(draft, key, label, [{ value: "Yes", label: "true" }, { value: "No", label: "false" }]);
    if (type === "time") return cfgTime(draft, key, label);
    if (type === "optional") return cfgInput(draft, key, label, { required: false, placeholder: "Separate with commas" });
    return cfgInput(draft, key, label, { type: type || "text" });
  }).join("")}</div>`;
}

const nameField = (draft) => cfgInput(draft, "name", "Name");

function bodyMain(draft) {
  return `
    <div class="bo-modal-field">
      <label for="cfg-existingMain">Existing main config</label>
      <div class="cfg-row">
        ${cfgSelectBox(draft, "existingMain", mainConfigs.map((c) => c.name), { placeholder: "Select a config to copy" })}
        <button type="button" class="bo-btn-primary" id="loadMainConfigBtn"${draft.existingMain ? "" : " disabled"}>Load</button>
      </div>
    </div>
    ${nameField(draft)}
    ${MAIN_LINKS.map(([key, label, tab]) => cfgSelect(draft, key, label, DATA[tab].map((c) => c.name))).join("")}`;
}

function bodySentences(draft) {
  return nameField(draft) + SD_LANGS.map((l) => `
    <section class="cfg-group">
      <h3>${l} Sentences</h3>
      ${cfgPickList(draft, `sentences.${l}`, "Sentence", sentencesData
        .filter((s) => s.language === l)
        .map((s) => ({ value: s.identifier, label: `${s.identifier}: ${s.sentence}` })),
        { need: "At least one sentence in each language is required", search: "Search sentences" })}
    </section>`).join("");
}

const QUESTION_TABS = [["questions", "Questions", "Question"], ["health", "Health Questions", "Health Question"]];

function bodyQuestions(draft) {
  const [active, , item] = QUESTION_TABS.find(([key]) => key === draft.tab);
  const isHealth = active === "health";
  return `${nameField(draft)}
    <div class="bo-tabs bo-seg-toggle cfg-tabs">${QUESTION_TABS.map(([key, label]) =>
      `<button type="button" class="bo-tab bo-seg-btn${key === active ? " active" : ""}" data-set-key="tab" data-set-value="${key}" aria-pressed="${key === active}">${label}</button>`).join("")}</div>
    ${isHealth ? `
    <label class="cfg-group cfg-trigger">
      <span>
        <b>Trigger On Priority</b>
        <small>Ask the patient these health questions when their priority is triggered</small>
      </span>
      <span class="bo-switch"><input type="checkbox" data-key="triggerOnPriority" ${draft.triggerOnPriority ? "checked" : ""} /><span class="bo-switch-track"></span></span>
    </label>` : ""}
    ${cfgPickList(draft, `lists.${active}`, item, questionsData
      .filter((q) => !!q.health === isHealth)
      .map((q) => ({ value: q.id, label: `${q.type}: ${q.questions.EN}` })), { search: isHealth ? "" : "Search questions" })}
    ${cfgNeedOne("lists.questions lists.health", "At least one question is required")}`;
}

const bodyInputAssessment = (draft) => fieldGrid(draft, INPUT_ASSESSMENT_FIELDS)
  + cfgHeading("Session messages") + cfgLangCards(draft, "messages", SESSION_MESSAGES, 2);

const bodyGeneralParams = (draft) => fieldGrid(draft, GENERAL_PARAMS_FIELDS);

const bodyReminder = (draft) => fieldGrid(draft, REMINDER_FIELDS)
  + cfgHeading("Reminder messages") + cfgLangCards(draft, "messages", REMINDER_MESSAGES)
  + cfgHeading("Reminder time ranges") + cfgPickList(draft, "timeRanges", "Reminder Time Range", reminderTimeRangeData.map((r) => r.name),
    { need: "At least one reminder time range is required" });

const bodyIaErrors = (draft) => nameField(draft)
  + cfgPickList(draft, "iaErrors", "IA Error", iaErrorsData.map((r) => r.name), { need: "At least one IA error is required" });

/* ---------------- Details bodies ---------------- */
const boolText = (v) => (v === "Yes" ? "true" : v === "No" ? "false" : v);
const fieldPairs = (record, fields) => fields.map(([key, label, type]) => {
  const v = record[key];
  return [label, type === "yesno" ? boolText(v) : type === "time" && v ? `${v}:00` : v];
});
const messageTable = (record, parts) => cfgTable(["Language / Message", ...parts.map((p) => p[1])],
  SD_LANGS.map((l) => [l, ...parts.map(([key]) => cfgGet(record, `messages.${l}.${key}`))]));

/* "Yes / No with keyboard" -> YES_NO_WITH_KEYBOARD */
const questionCode = (type) => type.toUpperCase().replace(/[^A-Z]+/g, "_");
const pickQuestions = (ids) => ids.map((id) => questionsData.find((q) => q.id === id)).filter(Boolean);
const pickSentences = (record, l) => cfgGet(record, `sentences.${l}`)
  .map((id) => sentencesData.find((s) => s.language === l && s.identifier === id)).filter(Boolean);

const viewInputAssessment = (r) => cfgInfoGrid(fieldPairs(r, INPUT_ASSESSMENT_FIELDS)) + messageTable(r, SESSION_MESSAGES);
const viewGeneralParams = (r) => cfgInfoGrid(fieldPairs(r, GENERAL_PARAMS_FIELDS));
const viewReminder = (r) => cfgInfoGrid([
  ...fieldPairs(r, REMINDER_FIELDS),
  ...r.timeRanges.map((name, i) => [`Reminder Time Range ${i + 1}`, name]),
]) + messageTable(r, REMINDER_MESSAGES);
const viewIaErrors = (r) => cfgIaErrorTable(r.iaErrors.map((name) => iaErrorsData.find((e) => e.name === name)).filter(Boolean));

const viewSentences = (r) => SD_LANGS.map((l, i) => cfgAccordion(`${l} Sentences`,
  cfgTable(["Identifier", "Text"], pickSentences(r, l).map((s) => [s.identifier, s.sentence])), i === 0)).join("");

function viewQuestions(r) {
  const sections = QUESTION_TABS
    .map(([key, label]) => [label, pickQuestions(r.lists[key])])
    .filter(([, list]) => list.length);
  if (!sections.length) return '<p class="cfg-empty">This config has no questions.</p>';
  return sections.map(([label, list], i) => cfgAccordion(label, cfgTable(["#", "Type", "Text"],
    list.map((q, n) => [n + 1, questionCode(q.type), SD_LANGS.map((l) => q.questions[l]).filter(Boolean)])), i === 0)).join("");
}

function viewMain(r) {
  const linked = {};
  MAIN_LINKS.forEach(([key, , tab]) => { linked[tab] = DATA[tab].find((c) => c.name === r[key]); });
  const { sentences, questions, inputAssessment, generalParams, reminder, iaErrors } = linked;
  const none = '<p class="cfg-empty">No config selected.</p>';
  const nameOnly = (c) => (c ? cfgInfoGrid([["Name", c.name]]) : none);
  const health = questions ? pickQuestions(questions.lists.health) : [];

  return cfgInfoGrid([["Name", r.name]]) + [
    ["Input Assessment", inputAssessment ? viewInputAssessment(inputAssessment) : none],
    ["General Parameters", generalParams ? viewGeneralParams(generalParams) : none],
    ["Reminder Configs", reminder ? viewReminder(reminder) : none],
    ["Sentences Name Config", nameOnly(sentences)],
    ["Questions Config", nameOnly(questions)],
    ["IA Errors Config", iaErrors ? nameOnly(iaErrors) + viewIaErrors(iaErrors) : none],
    ...SD_LANGS.map((l) => [`${l} Components`, cfgTable(["Type", "Text", "Details"], [
      ...(sentences ? pickSentences(sentences, l).map((s) => ["SENTENCE", s.sentence, s.identifier]) : []),
      ...(questions ? pickQuestions(questions.lists.questions).map((q) => [questionCode(q.type), q.questions[l], ""]) : []),
    ])]),
    ["Health Components", cfgInfoGrid([
      ["Enabled", generalParams && generalParams.healthQuestionsEnabled],
      ["Days interval", generalParams && generalParams.healthQuestionsInterval],
      ["Trigger On Priority", questions && (questions.triggerOnPriority ? "Yes" : "No")],
    ]) + cfgTable(["Type", "Text", "Language"], health.flatMap((q) =>
      SD_LANGS.filter((l) => q.questions[l]).map((l) => [questionCode(q.type), q.questions[l], l])))],
  ].map(([title, html]) => cfgAccordion(title, html)).join("");
}

/* ---------------- Tabs ---------------- */
const TAB_META = {
  main: { title: "Main Config", addLabel: "Main Config", view: viewMain, body: bodyMain },
  sentences: { title: "Sentences", addLabel: "Sentences Config", view: viewSentences, body: bodySentences },
  questions: { title: "Questions", addLabel: "Questions Config", view: viewQuestions, body: bodyQuestions },
  inputAssessment: { title: "Input Assessment", addLabel: "Input Assessment Config", view: viewInputAssessment, body: bodyInputAssessment, wide: true },
  generalParams: { title: "General Params", addLabel: "General Params Config", view: viewGeneralParams, body: bodyGeneralParams, wide: true },
  reminder: { title: "Reminder", addLabel: "Reminder Config", view: viewReminder, body: bodyReminder, wide: true },
  iaErrors: { title: "IA Errors", addLabel: "IA Errors Config", view: viewIaErrors, body: bodyIaErrors },
};

const addConfigBtn = document.getElementById("addConfigBtn");
const viewArchivedLink = document.getElementById("viewArchivedLink");
let activeTab = "main";

document.querySelectorAll("#componentsTabs .bo-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    activeTab = tab.dataset.tab;
    document.querySelectorAll("#componentsTabs .bo-tab").forEach((t) => t.classList.toggle("active", t === tab));
    document.querySelectorAll(".bo-tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${activeTab}`));
    document.getElementById("addConfigBtnLabel").textContent = TAB_META[activeTab].addLabel;
    /* View Archived opens on the tab you were looking at. */
    viewArchivedLink.href = `archived-configs.html?tab=${activeTab}`;
  });
});

/* ---------------- Tables ---------------- */
const configPagers = {};
Object.keys(DATA).forEach((tabKey) => {
  const isMain = tabKey === "main";
  configPagers[tabKey] = boCreatePager(
    `rows-${tabKey}`,
    () => DATA[tabKey].map((r, i) => ({ r, i })),
    ({ r, i }) => `
      <tr ${cfgRowOpen(tabKey, i)}>
        <td>${cfgEsc(r.name)}</td>
        ${isMain ? MAIN_LINKS.map(([key]) => `<td>${cfgOrDash(r[key])}</td>`).join("") : ""}
        <td>${cfgEsc(r.creationDate)}</td>
        <td>${cfgRowActions(tabKey, i, !isMain)}</td>
      </tr>`,
    { ...CFG_PAGER, emptyColspan: isMain ? 9 : 3, emptyText: "No configs yet." }
  );
  configPagers[tabKey]();
});

/* Archiving moves the row into archivedConfigs (components-data.js), so it
   can be restored from the View Archived page. */
cfgWireTables({
  open(tabKey, idx) {
    const record = DATA[tabKey][idx];
    const { title, view } = TAB_META[tabKey];
    cfgOpenDetails({
      title: `${tabKey === "main" ? title : `${title} Config`}: ${record.name}`,
      created: record.creationDate,
      html: view(record),
    });
  },
  edit: (tabKey, idx) => openConfigForm(tabKey, DATA[tabKey][idx]),
  archive(tabKey, idx) {
    const [record] = DATA[tabKey].splice(idx, 1);
    archivedConfigs.push({ ...record, _tabKey: tabKey, _type: TAB_META[tabKey].addLabel, archivedDate: cfgNow() });
    configPagers[tabKey]();
  },
});

/* ---------------- Create / edit ---------------- */
const configOverlay = document.getElementById("configDrawerOverlay");
const configForm = cfgCreateForm(configOverlay);

/* The form works on a copy. A new config starts with one blank picker per list. */
function toDraft(tabKey, record) {
  const orBlank = (list) => list || (record ? [] : [""]);
  const draft = JSON.parse(JSON.stringify(record || {}));
  if (tabKey === "sentences") {
    draft.sentences = Object.fromEntries(SD_LANGS.map((l) => [l, orBlank(cfgGet(draft, `sentences.${l}`))]));
  }
  if (tabKey === "questions") {
    draft.tab = "questions";
    draft.lists = { questions: orBlank(cfgGet(draft, "lists.questions")), health: orBlank(cfgGet(draft, "lists.health")) };
  }
  if (tabKey === "reminder") draft.timeRanges = orBlank(draft.timeRanges);
  if (tabKey === "iaErrors") draft.iaErrors = orBlank(draft.iaErrors);
  return draft;
}

function toRecord(tabKey, { tab, existingMain, ...record }) {
  const filled = (list) => list.filter(Boolean);
  if (tabKey === "sentences") SD_LANGS.forEach((l) => { record.sentences[l] = filled(record.sentences[l]); });
  if (tabKey === "questions") record.lists = { questions: filled(record.lists.questions), health: filled(record.lists.health) };
  if (tabKey === "reminder") record.timeRanges = filled(record.timeRanges);
  if (tabKey === "iaErrors") record.iaErrors = filled(record.iaErrors);
  return record;
}

function openConfigForm(tabKey, record) {
  const { title, body, wide } = TAB_META[tabKey];
  configForm.open({
    title: `${record ? "Edit" : "Create"} ${title}`,
    wide,
    draft: toDraft(tabKey, record),
    render: body,
    editing: !!record,
    saveLabel: record ? "Save" : "Create",
    saveAsNew: !!record,
    onChange: (key) => key === "existingMain",
    onSave(draft, asNew) {
      const saved = toRecord(tabKey, draft);
      if (record && !asNew) {
        /* Main configs point at the others by name. */
        const link = MAIN_LINKS.find(([, , tab]) => tab === tabKey);
        if (link) mainConfigs.forEach((m) => { if (m[link[0]] === record.name) m[link[0]] = saved.name; });
        Object.assign(record, saved);
        configPagers.main();
      } else {
        DATA[tabKey].push({ ...saved, creationDate: cfgNow() });
      }
      configPagers[tabKey]();
    },
  });
}

addConfigBtn.addEventListener("click", () => openConfigForm(activeTab, null));

/* Load: copies the chosen main config's selections into the new one. */
configOverlay.addEventListener("click", (e) => {
  if (!e.target.closest("#loadMainConfigBtn")) return;
  const { draft } = configForm;
  const source = mainConfigs.find((c) => c.name === draft.existingMain);
  MAIN_LINKS.forEach(([key]) => { draft[key] = source[key] || ""; });
  configForm.render();
});
