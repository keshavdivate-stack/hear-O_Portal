/* ---------------- Config data (Settings > Config > Session Data) ---------------- */
/* Archived entries from any tab land here (shared by archived-session-data.html)
   instead of being deleted outright. */
let archivedSessionData = [
  { identifier: 'ar-old1', language: 'AR', sentence: 'مرحبا بكم', _tabKey: 'sentences', _type: 'Sentence', _label: 'ar-old1', archivedDate: '08/18/2026, 11:15 AM' },
  { id: 'q0', type: 'Yes / No', decimal: '', min: '', max: '', questions: { AR: 'هل تشعر بالتحسن؟', EN: 'Are you feeling better?', HE: '', RU: '', ES: '', DE: '' }, _tabKey: 'questions', _type: 'Question', _label: 'Are you feeling better?', archivedDate: '08/18/2026, 11:16 AM' },
  { name: 'Old Yes Answer', answers: { AR: 'نعم', EN: 'Yes', HE: '', RU: '', ES: '', DE: '' }, _tabKey: 'answers', _type: 'Answer', _label: 'Old Yes Answer', archivedDate: '08/18/2026, 11:17 AM' },
  { name: 'Legacy Low SNR', identifier: 'ia-old-1', priority: '2', rerecordAttempts: '3', sessionRerecordAttempts: '5', messages: { AR: { regular: '', successful: '', unsuccessful: '' }, EN: { regular: 'Please try again', successful: 'Thanks!', unsuccessful: 'Session ended' }, HE: { regular: '', successful: '', unsuccessful: '' }, RU: { regular: '', successful: '', unsuccessful: '' }, ES: { regular: '', successful: '', unsuccessful: '' }, DE: { regular: '', successful: '', unsuccessful: '' } }, _tabKey: 'iaErrors', _type: 'IA Error', _label: 'Legacy Low SNR', archivedDate: '08/18/2026, 11:18 AM' },
  { name: 'Old Evening Range', start: '18:00:00', end: '21:00:00', defaultTime: '19:00:00', text: { AR: '', EN: '', HE: '', RU: '', ES: '', DE: '' }, _tabKey: 'reminderTimeRange', _type: 'Reminder Time Range', _label: 'Old Evening Range', archivedDate: '08/18/2026, 11:19 AM' },
];
const SD_LANGS = ["AR", "EN", "HE", "RU", "ES", "DE"];
const SD_QUESTION_TYPES = ["Yes / No", "Three smileys", "Six smileys", "Radio buttons", "Keyboard", "Yes / No with keyboard"];

let sentencesData = [
  { identifier: "ar1", language: "AR", sentence: "مرحبا" },
  { identifier: "S0001", language: "AR", sentence: "عفيف, دلال, جمال, فوزي, شادي, سيف, حنان" },
  { identifier: "S0002", language: "AR", sentence: "بدي اشرب مي" },
  { identifier: "S0003", language: "AR", sentence: "بعدين منفكر بالموضوع" },
  { identifier: "S0004", language: "AR", sentence: "في كمان مخدة وحرام؟" },
  { identifier: "S0005", language: "AR", sentence: "خلينا نشوف ابتسامتك الحلوه" },
  { identifier: "S0006", language: "AR", sentence: "نزل على الشغل اليوم" },
  { identifier: "S0007", language: "AR", sentence: "كوخ بادي دافي" },
  { identifier: "S0008", language: "AR", sentence: "فاتنة شايفة ديب" },
  { identifier: "S0006", language: "EN", sentence: "The puppy sat on the ship" },
  { identifier: "S0007", language: "EN", sentence: "My dad is a big chef" },
  { identifier: "S0008", language: "EN", sentence: "Cook the food" },
  { identifier: "S0009", language: "EN", sentence: "The shy boy cut a lemon" },
  { identifier: "S0007", language: "HE", sentence: "אפקט הדומינו" },
  { identifier: "S0008", language: "HE", sentence: "מידע סודי ביותר" },
  { identifier: "S0006", language: "RU", sentence: "Дети поломали машину" },
  { identifier: "S0007", language: "RU", sentence: "Попугай поломал коготь" },
  { identifier: "S0001", language: "ES", sentence: "El perro duerme en la casa" },
  { identifier: "S0002", language: "ES", sentence: "Mi madre cocina la cena" },
  { identifier: "S0001", language: "DE", sentence: "Der Hund schläft im Haus" },
  { identifier: "S0002", language: "DE", sentence: "Meine Mutter kocht das Essen" },
];

/* health: set on health questions, "" or missing on regular ones */
let questionsData = [
  { id: "q1", type: "Three smileys", questions: { AR: "كيف أشعر هذا الصباح؟", EN: "How do I feel this morning?", HE: "איך אני מרגיש הבוקר?", RU: "Как я чувствую себя сегодня утром?", ES: "¿Cómo me siento esta mañana?", DE: "Wie fühle ich mich heute Morgen?" } },
  { id: "q2", type: "Six smileys", questions: { AR: "كيف أتنفّس هذا الصباح؟", EN: "How do I breathe this morning?", HE: "איך אני נושם הבוקר?", RU: "Как я дышу сегодня утром?", ES: "¿Cómo respiro esta mañana?", DE: "Wie atme ich heute Morgen?" } },
  { id: "q3", type: "Yes / No", questions: { AR: "ضيق في التنفس", EN: "Shortness of breath", HE: "קוצר נשימה", RU: "Одышка", ES: "Falta de aire", DE: "Atemnot" } },
  { id: "q4", type: "Radio buttons", answersName: "Opinion", questions: { AR: "زيادة في الوزن", EN: "Weight gain", HE: "עלייה במשקל", RU: "Увеличение веса", ES: "Aumento de peso", DE: "Gewichtszunahme" } },
  { id: "q5", type: "Keyboard", decimal: true, min: "35", max: "180", questions: { AR: "وزن", EN: "Weight", HE: "משקל", RU: "Вес", ES: "Peso", DE: "Gewicht" } },
  { id: "q6", type: "Keyboard", decimal: false, min: "50", max: "99", questions: { AR: "تشبع الأكسجين", EN: "Saturation", HE: "סטורציה", RU: "Насыщение", ES: "Saturación", DE: "Sauerstoffsättigung" } },
  { id: "h1", type: "Yes / No", health: "health", questions: { AR: "هل تشعر بضيق في التنفس أكثر من المعتاد؟", EN: "Do you feel more short of breath than usual?", HE: "האם יש לך קוצר נשימה יותר מהרגיל?", RU: "Вы чувствуете одышку сильнее, чем обычно?", ES: "¿Siente más falta de aire de lo habitual?", DE: "Haben Sie mehr Atemnot als sonst?" } },
  { id: "h2", type: "Yes / No", health: "health", questions: { AR: "هل أقمت في المستشفى خلال الأيام الأخيرة؟", EN: "Were you hospitalized in the last few days?", HE: "האם אושפזת בימים האחרונים?", RU: "Были ли вы госпитализированы в последние дни?", ES: "¿Estuvo hospitalizado recientemente?", DE: "Waren Sie in den letzten Tagen im Krankenhaus?" } },
  { id: "h3", type: "Yes / No", health: "health", questions: { AR: "هل بدأت علاجًا بالمضادات الحيوية في الأيام الأخيرة؟", EN: "In the last days, did you start an antibiotic treatment?", HE: "האם התחלת טיפול אנטיביוטי בימים האחרונים?", RU: "Начали ли вы лечение антибиотиками в последнее время?", ES: "¿Ha comenzado algún tratamiento antibiótico recientemente?", DE: "Haben Sie in den letzten Tagen eine Antibiotikabehandlung begonnen?" } },
];

let answersData = [
  { name: "Opinion", answers: { AR: "أوافق جدًا;أوافق;بدون رأي;لا أوافق;لا أوافق بتاتًا", EN: "Strongly agree;Agree;No opinion;Disagree;Strongly disagree", HE: "מסכים מאוד;מסכים;ללא דעה;לא מסכים;מאוד לא מסכים", RU: "Полностью согласен;Согласен;Не знаю;Не согласен;Полностью не согласен", ES: "", DE: "" } },
];

let iaErrorsData = [
  {
    name: "Default 19.9.21+DE", identifier: "R007,R008", priority: "1", rerecordAttempts: "1", sessionRerecordAttempts: "10",
    messages: {
      AR: { regular: "لم يتم تسجيل الجملة. الرجاء تجنب أي ضجيج في الخلفية والمحاولة من جديد", successful: "None", unsuccessful: "None" },
      EN: { regular: "The phrase was not received. Please verify no background noise and record again in a loud and clear voice.", successful: "None", unsuccessful: "None" },
      HE: { regular: "משפט לא נקלט. יש לודא שאין רעש שאין רקע, ולהקליט שוב בקול ברור", successful: "None", unsuccessful: "None" },
      RU: { regular: "Запись предложения не удалась. Убедитесь, что в помещении нет шума и произведите запись снова громким и чистым голосом.", successful: "None", unsuccessful: "None" },
      ES: { regular: "La frase no fue recibida. Verifique que no haya ruido de fondo y vuelva a grabarla con voz clara.", successful: "None", unsuccessful: "None" },
      DE: { regular: "Der Satz wurde nicht empfangen. Bitte vergewissern Sie sich, dass keine Hintergrundgeräusche vorhanden sind, und nehmen Sie mit lauter und klarer Stimme erneut auf.", successful: "None", unsuccessful: "None" },
    },
  },
  {
    name: "Error200Test - need to be replaced", identifier: "R200", priority: "2", rerecordAttempts: "1", sessionRerecordAttempts: "12",
    messages: {
      AR: { regular: "Partial Recording, please record again", successful: "None", unsuccessful: "None" },
      EN: { regular: "Partial Recording, please record again", successful: "None", unsuccessful: "None" },
      HE: { regular: "Partial Recording, please record again", successful: "None", unsuccessful: "None" },
      RU: { regular: "Partial Recording, please record again", successful: "None", unsuccessful: "None" },
      ES: { regular: "Partial Recording, please record again", successful: "None", unsuccessful: "None" },
      DE: { regular: "Partial Recording, please record again", successful: "None", unsuccessful: "None" },
    },
  },
];

let reminderTimeRangeData = [
  { name: "Morning", start: "04:00:00", end: "14:00:00", defaultTime: "11:00:00", text: { AR: "صباح", EN: "Morning", HE: "בוקר", RU: "Утро", ES: "Mañana", DE: "Morgen" } },
  { name: "Evening", start: "16:00:00", end: "23:59:00", defaultTime: "21:00:00", text: { AR: "مساء", EN: "Evening", HE: "ערב", RU: "Вечер", ES: "Noche", DE: "Abend" } },
  { name: "All Day", start: "04:00:00", end: "23:59:00", defaultTime: "11:00:00", text: { AR: "طوال اليوم", EN: "All Day", HE: "כל היום", RU: "Весь день", ES: "Todo el día", DE: "Ganztägig" } },
];
