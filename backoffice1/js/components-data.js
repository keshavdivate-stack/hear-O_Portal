/* ---------------- Config data (Settings > Config > Components) ---------------- */
/* Archived items from any tab land here (shared by archived-configs.html) instead
   of being deleted outright, so a config can be restored without redoing it. */
let archivedConfigs = [
  { name: 'Legacy Main 01.03.20', sentencesConfig: 'CordioMedLanguages', questionsConfig: 'Default Questions', inputAssessmentConfig: 'Default IA', generalParamsConfig: 'Default General', reminderConfig: 'Default Reminder', iaErrorsConfig: 'Default IA Errors', creationDate: '03/01/2020, 09:12 AM', _tabKey: 'main', _type: 'Main Config', archivedDate: '08/18/2026, 11:05 AM' },
  { name: 'Old English Sentences', creationDate: '02/12/2020, 10:40 AM', _tabKey: 'sentences', _type: 'Sentences', archivedDate: '08/18/2026, 11:06 AM' },
  { name: 'Legacy Health Questions', creationDate: '02/15/2020, 02:22 PM', _tabKey: 'questions', _type: 'Questions', archivedDate: '08/18/2026, 11:07 AM' },
  { name: 'Old Input Assessment', creationDate: '02/20/2020, 08:51 AM', _tabKey: 'inputAssessment', _type: 'Input Assessment', archivedDate: '08/18/2026, 11:08 AM' },
  { name: 'Old General Params', creationDate: '02/22/2020, 04:33 PM', _tabKey: 'generalParams', _type: 'General Params', archivedDate: '08/18/2026, 11:09 AM' },
  { name: 'Old Reminder Config', creationDate: '02/25/2020, 12:10 PM', _tabKey: 'reminder', _type: 'Reminder', archivedDate: '08/18/2026, 11:10 AM' },
  { name: 'Old IA Errors Set', creationDate: '02/28/2020, 09:44 AM', _tabKey: 'iaErrors', _type: 'IA Errors', archivedDate: '08/18/2026, 11:11 AM' },
];

let sentencesConfigs = [
  { name: "Spanish Test 1.6.20", creationDate: "06/01/2020, 02:26 PM" },
  { name: "CordioMedLanguages_New6", creationDate: "07/07/2020, 07:49 AM" },
  { name: "CordioMedLanguages_New4", creationDate: "07/07/2020, 07:57 AM" },
  { name: "CordioMedLanguages_New2_ES", creationDate: "07/07/2020, 08:05 AM" },
  { name: "CordioMedLanguages", creationDate: "07/07/2020, 08:23 AM" },
  { name: "CordioMedLanguages_Corona", creationDate: "07/15/2020, 04:31 PM" },
  { name: "CordioMedLanguages_New6_no sentence with names", creationDate: "08/10/2020, 07:58 AM" },
  { name: "BYM-0013", creationDate: "08/10/2020, 08:40 AM" },
  { name: "RAM-0085", creationDate: "08/10/2020, 08:52 AM" },
  { name: "Spanish ATP 4.1.21", creationDate: "01/04/2021, 11:30 AM" },
];

let questionsConfigs = [
  { name: "MedicalQuestions 21.5.20", creationDate: "05/21/2020, 03:34 PM" },
  { name: "MedicalQuestions_Corona 16.7.20", creationDate: "07/16/2020, 06:17 AM" },
  { name: "Spanish ATP 4.1.21", creationDate: "01/04/2021, 06:25 AM" },
  { name: "radioTest", creationDate: "07/26/2021, 09:26 AM" },
  { name: "No questions at all 19.9.21", creationDate: "09/19/2021, 09:17 AM" },
  { name: "HQx3", creationDate: "11/11/2021, 04:00 PM" },
  { name: "HQx3_Feel_Breathe", creationDate: "04/24/2022, 08:40 AM" },
  { name: "HQx3 Update Text", creationDate: "01/03/2023, 09:55 AM" },
];

let inputAssessmentConfigs = [
  { name: "DefaultInputAssessmentConfig 21.05.20", creationDate: "08/14/2019, 07:35 AM" },
  { name: "InputAssessmentConfig_Pre_Zero 07.07.20", creationDate: "08/14/2019, 07:35 AM" },
  { name: "ATP Spanish Config no IA 5.01.21", creationDate: "08/14/2019, 07:35 AM" },
  { name: "DefaultInputAssessmentConfig 19.09.21", creationDate: "09/19/2021, 09:18 AM" },
  { name: "Bat Test no IA 5.01.21", creationDate: "11/29/2021, 08:16 AM" },
  { name: "Pre_Post_Zero", creationDate: "11/21/2022, 01:38 PM" },
  { name: "Pre_Post_2000", creationDate: "11/22/2022, 12:20 PM" },
  { name: "GermanATP_DefaultInputAssessmentConfig 19.09.21", creationDate: "12/08/2022, 01:38 PM" },
  { name: "GermanATP_DefaultInputAssessmentConfig 19.09.21- with IA errors messages", creationDate: "04/09/2024, 09:29 AM" },
  { name: "Mic Test Pre_Post_Zero", creationDate: "04/10/2024, 08:44 AM" },
];

let generalParamsConfigs = [
  { name: "DefaultGeneralConfig 16.01.20", creationDate: "08/14/2019, 07:35 AM" },
  { name: "General Params 21.5.20", creationDate: "05/21/2020, 12:07 PM" },
  { name: "General Params with Alerts19.9.21", creationDate: "09/19/2021, 09:19 AM" },
  { name: "General Params with Alerts 5.10.21", creationDate: "10/05/2021, 01:02 PM" },
  { name: "General Params with Alerts 11.11.21", creationDate: "11/11/2021, 04:08 PM" },
  { name: "Test Params with Alerts 5 min system timer 23.1.22", creationDate: "01/23/2022, 07:23 AM" },
  { name: "General Params with Alerts HQ every day 19.2.22", creationDate: "02/19/2022, 10:25 AM" },
  { name: "General Params no HQ 31.5.22", creationDate: "05/31/2022, 01:01 PM" },
  { name: "Test Params with Alerts 4 min system timer 18.10.22", creationDate: "10/19/2022, 10:30 AM" },
  { name: "animation +long_press_enabled", creationDate: "10/31/2022, 09:36 AM" },
];

let reminderConfigs = [
  { name: "Reminder 31.05.20", creationDate: "01/16/2020, 09:44 AM" },
  { name: "Reminder Spanish ATP 4.1.21", creationDate: "01/16/2020, 09:44 AM" },
  { name: "Reminder 20.01.21 (90 days; Stiff 1)", creationDate: "01/16/2020, 09:44 AM" },
  { name: "Reminder 19.09.21 (90 days; Stiff 1)", creationDate: "09/19/2021, 09:25 AM" },
  { name: "Reminder 19.09.21 (90 days; Stiff 1) - no reminder", creationDate: "11/16/2023, 05:44 PM" },
  { name: "Reminder 19.09.21 (90 days; Stiff 1) + German", creationDate: "01/29/2024, 04:46 PM" },
  { name: "Reminder 30.06.26 (90 days; Stiff 1) test", creationDate: "09/19/2021, 09:25 AM" },
  { name: "test", creationDate: "07/05/2026, 12:17 PM" },
];

let iaErrorsConfigs = [
  { name: "Default", creationDate: "09/19/2021, 09:31 AM" },
  { name: "testigor4", creationDate: "07/07/2026, 01:23 PM" },
  { name: "New R200", creationDate: "07/07/2026, 01:38 PM" },
];

let mainConfigs = [
  { name: "DefaultAppConfig", iaErrorsConfig: "Default", creationDate: "08/14/2019, 07:35 AM" },
  { name: "NewDefault", iaErrorsConfig: "Default", creationDate: "01/16/2020, 12:23 PM" },
  { name: "Default Main 16.01.20", iaErrorsConfig: "Default", creationDate: "01/16/2020, 12:59 PM" },
  { name: "Main Short 22.01.20", iaErrorsConfig: "Default", creationDate: "01/22/2020, 09:31 AM" },
  { name: "Main Based on New2 sentences 02.02.20", iaErrorsConfig: "Default", creationDate: "02/02/2020, 12:42 PM" },
  { name: "Short Sentences_Pre_Zero 04.02.20", iaErrorsConfig: "Default", creationDate: "02/04/2020, 08:59 AM" },
  { name: "Default Main 13.2.20", iaErrorsConfig: "Default", creationDate: "02/13/2020, 10:35 AM" },
  { name: "Main 21.5.20", iaErrorsConfig: "Default", creationDate: "05/21/2020, 09:04 PM" },
  { name: "Main Test Ilan 31.5.20", sentencesConfig: "CordioMedLanguages", questionsConfig: "MedicalQuestions 21.5.20", inputAssessmentConfig: "DefaultInputAssessmentConfig 21.05.20", generalParamsConfig: "General Params 21.5.20", reminderConfig: "Reminder 31.05.20", iaErrorsConfig: "Default", creationDate: "05/31/2020, 05:47 PM" },
  { name: "Spanish Test Bar 1.6.20", sentencesConfig: "Spanish Test 1.6.20", questionsConfig: "HQx3", inputAssessmentConfig: "ATP Spanish Config no IA 5.01.21", generalParamsConfig: "General Params with Alerts HQ every day 19.2.22", reminderConfig: "Reminder Spanish ATP 4.1.21", iaErrorsConfig: "Default", creationDate: "06/01/2020, 02:26 PM" },
];

/* ---------------- What each config holds ----------------
   The lists above only name the configs; this fills in their settings.
   Sentences are identifiers, questions are ids, IA errors and time ranges
   are names -- all from session-data-data.js. */
const everyLang = (value) => Object.fromEntries(["AR", "EN", "HE", "RU", "ES", "DE"].map((l) => [l, { ...value }]));
const fillConfigs = (list, defaults) => list.forEach((c) => {
  Object.assign(c, { ...JSON.parse(JSON.stringify(defaults)), ...c });
});

fillConfigs(sentencesConfigs, {
  sentences: {
    AR: ["S0007", "S0008", "S0002", "S0003"],
    EN: ["S0006", "S0007", "S0008", "S0009"],
    HE: ["S0007", "S0008"],
    RU: ["S0006", "S0007"],
    ES: ["S0001", "S0002"],
    DE: ["S0001", "S0002"],
  },
});

fillConfigs(questionsConfigs, { lists: { questions: ["q1", "q2", "q5"], health: ["h1"] }, triggerOnPriority: false });
[
  ["No questions at all 19.9.21", { lists: { questions: [], health: [] } }],
  ["MedicalQuestions 21.5.20", { triggerOnPriority: true }],
  ["HQx3", { lists: { questions: [], health: ["h1", "h2", "h3"] } }],
  ["HQx3_Feel_Breathe", { lists: { questions: ["q1", "q2"], health: ["h1", "h2", "h3"] } }],
  ["radioTest", { lists: { questions: ["q4"], health: [] } }],
].forEach(([name, values]) => Object.assign(questionsConfigs.find((c) => c.name === name), values));

fillConfigs(inputAssessmentConfigs, {
  noSpeechAfterStart: "100", noStopAfterSpeech: "100", earlySpeech: "100", lateSpeech: "100", avgNoise: "1000",
  postNoSpeech: "1000", preNoSpeech: "1000", noiseBufferLength: "50", snrThreshold: "10", softSpeaking: "14",
  loudSpeaking: "7", totalNoise: "9", variance: "30", postMargin: "300", preMargin: "500", asrTimeout: "4000",
  androidMicModel: "MIC", reportIaErrors: "Yes", showPatientIaErrors: "Yes", showMessageAtLast: "No",
  messages: everyLang({ successful: "None", unsuccessful: "None" }),
});

fillConfigs(generalParamsConfigs, {
  appTimeout: "120", recordingTimeout: "17", recordButtonAnimTimeout: "0", uploadMessageTimeout: "3",
  uploadCompleteMessageTimeout: "3", chatMessageTimeout: "20", maxVideoDuration: "60", getLocation: "Yes",
  enableMessages: "No", longPressAlert: "Yes", sensorsDataEnabled: "No", notificationsOffAlarm: "No",
  flightModeAlarm: "No", networkSettingsOffAlarm: "No", filesNotUploadedAlarm: "No", noInternetAlarm: "No",
  healthQuestionsEnabled: "No", healthQuestionsInterval: "0", commIssueFilesCount: "32",
  trainingVersion: "2.0", lexiconsVersion: "1.0", translationVersion: "1.0",
});
Object.assign(generalParamsConfigs.find((c) => c.name === "General Params with Alerts HQ every day 19.2.22"), {
  healthQuestionsEnabled: "Yes", healthQuestionsInterval: "1", notificationsOffAlarm: "Yes", noInternetAlarm: "Yes",
});

fillConfigs(reminderConfigs, {
  sessionSeparatorsHours: "", reminderStiffness: "1", daysBackConsideration: "2", daysBackCalc: "90", minSessionCalc: "0",
  startBlackout: "00:01", endBlackout: "05:00", timeRanges: ["All Day"],
  messages: {
    AR: { first: "لم تسجّل هذا الصباح. الرجاء التسجيل الآن.", second: "لم تسجّل البارحة. الرجاء التسجيل كل يوم.", following: "لم تسجّل منذ مدة. الرجاء التسجيل كل يوم." },
    EN: { first: "You haven't recorded today. Please record now.", second: "You didn't record yesterday. Please record every day.", following: "You haven't recorded lately. Please record every day." },
    HE: { first: "לא הקלטת הבוקר. נא להקליט כעת.", second: "לא הקלטת אתמול. נא להקליט כל יום.", following: "לא הקלטת לאחרונה. נא להקליט כל יום." },
    RU: { first: "Сегодня нет записи. Пожалуйста, запишитесь сейчас.", second: "Вчера не было записи. Пожалуйста, записывайтесь каждый день.", following: "В последнее время нет записей. Пожалуйста, записывайтесь каждый день." },
    ES: { first: "Hoy no ha grabado. Por favor, grabe ahora.", second: "Ayer no grabó. Por favor, grabe todos los días.", following: "No ha grabado últimamente. Por favor, grabe todos los días." },
    DE: { first: "Sie haben heute nicht aufgenommen. Bitte nehmen Sie jetzt auf.", second: "Sie haben gestern nicht aufgenommen. Bitte nehmen Sie täglich auf.", following: "Sie haben zuletzt nicht aufgenommen. Bitte nehmen Sie täglich auf." },
  },
});

fillConfigs(iaErrorsConfigs, { iaErrors: ["Default 19.9.21+DE"] });
iaErrorsConfigs.find((c) => c.name === "New R200").iaErrors.push("Error200Test - need to be replaced");
