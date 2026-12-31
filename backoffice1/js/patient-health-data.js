/* ---------------- Patient profile builder ---------------- */
const PATIENT_HEALTH_DEFAULT = "120-2001";

function phHash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}

const PH_GENDERS = ["Male", "Female"];
const PH_LANG_NAMES = { HE: "Hebrew", EN: "English", AR: "Arabic" };
const PH_DEVICE_MODELS = ["SMA346E", "SMN985F", "SMA525F", "Redmi8", "SMA720F"];
const PH_MONTHS = ["Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul"];
const PH_WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const PH_OS_VERSIONS = ["Android33", "Android29", "Android31", "iOS17", "Android30"];
const PH_MOBILE_MODELS = ["Pixel6", "SMA307FN", "SMA505F", "SMN985F", "Redmi8"];

function buildPatientProfile(username) {
  const base = (typeof patients !== "undefined" && patients.concat(PM_EXTRA_PATIENTS).find((p) => p.username === username)) || null;
  const seed = phHash(username);

  const lang = base ? base.lang : ["HE", "EN", "AR"][seed % 3];
  const status = base ? base.status : "Registered";
  const recordingQuality = base && base.recordingQuality != null ? base.recordingQuality : Math.round((40 + (seed % 55)) * 100) / 100;
  const compliance = base && base.compliance != null ? base.compliance : Math.round((40 + (seed % 55)) * 100) / 100;

  const totalAvailableDays = 250 + (seed % 120);
  const unrecordedDays = 5 + (seed % 30);
  const totalRecordedDays = totalAvailableDays - unrecordedDays;
  const nonValidAsrDays = seed % 4;
  const validRecordingDays = totalRecordedDays - nonValidAsrDays;

  const monthlyCompliance = PH_MONTHS.map((m, i) => ({
    month: m,
    compliance: Math.max(50, Math.min(100, Math.round(compliance + Math.sin((seed + i) / 2) * 8))),
    quality: Math.max(45, Math.min(100, Math.round(recordingQuality + Math.cos((seed + i) / 2) * 8))),
    /* Justified = compliance plus days excused for a documented reason
       (hospitalization, device issue, etc.) -- always at or above the raw
       compliance line since it only adds excused days back in. */
    justified: Math.max(55, Math.min(100, Math.round(compliance + Math.sin((seed + i) / 2) * 8 + 6 + (seed % 5)))),
  }));

  const seededSessions = Array.from({ length: 6 }, (_, i) => {
    const hasErrors = (seed + i * 7) % 5 === 0;
    const pad = (n) => String(n).padStart(2, "0");
    const day = 28 - i * 3;
    const month = ((seed + i) % 12) + 1;
    const year = 2021 + ((seed + i * 3) % 4);
    const startH = 8 + ((seed + i) % 10);
    const hasEnd = i % 3 !== 0;
    return {
      date: `${pad(month)}/${pad(day)}/${year}`,
      startTime: `${pad(startH)}:${pad((seed * (i + 1)) % 60)}:${pad((seed + i * 5) % 60)}`,
      endTime: hasEnd ? `${pad(startH + 1)}:${pad((seed * (i + 2)) % 60)}:${pad((seed + i * 3) % 60)}` : "",
      errors: hasErrors ? 1 + (seed % 3) : 0,
      vEngineNote: hasErrors ? "Low confidence flagged" : "",
      os: PH_OS_VERSIONS[(seed + i) % PH_OS_VERSIONS.length],
      mobileModel: PH_MOBILE_MODELS[(seed + i) % PH_MOBILE_MODELS.length],
      appVersion: ["1.169", "1.169", "2.1.2.0"][(seed + i) % 3],
    };
  });

  /* Patients with sessions in Language Resources show those same sessions
     (with their recordings); everyone else gets seeded ones. Newest first. */
  const recordedSessions = (typeof lrSessions !== "undefined" ? lrSessions : [])
    .filter((s) => s.username === username)
    .map((s) => ({
      date: boDisplayDate(s.date),
      startTime: s.startTime,
      endTime: s.endTime,
      errors: s.recordings.filter((r) => r.iaErrors.length || r.asrFailed).length,
      vEngineNote: "",
      os: s.os,
      mobileModel: s.model,
      appVersion: s.appVersion,
      language: s.language,
      recordings: s.recordings,
    }));
  const sessionSortKey = (s) => s.date.slice(6) + s.date.slice(0, 5) + s.startTime;
  const sessions = recordedSessions.length
    ? recordedSessions
    : seededSessions.sort((a, b) => sessionSortKey(b).localeCompare(sessionSortKey(a)));

  const errorSessions = sessions.filter((s) => s.errors > 0).length;
  const totalRecordings = sessions.length + (seed % 30);
  const recordingErrors = sessions.reduce((sum, s) => sum + s.errors, 0);
  const recordsQuality = totalRecordings ? Math.round(((totalRecordings - errorSessions) / totalRecordings) * 100) : 0;

  const nonRecordedByWeekday = PH_WEEKDAYS.map((d, i) => ({ label: d, value: (seed + i * 5) % 6 }));
  const errorsHistogram = Array.from({ length: 6 }, (_, i) => ({ label: `${i}`, value: (seed + i * 4) % 8 }));
  const recordedHoursHistogram = PH_WEEKDAYS.map((d, i) => ({ label: d, value: 1 + ((seed + i * 6) % 9) }));

  const voiceEngine = [
    { date: "2028-01-27", check: "ASR confidence", result: seed % 4 === 0 ? "Below threshold" : "Pass", notes: seed % 4 === 0 ? "Flagged for manual review" : "No action needed" },
    { date: "2028-01-20", check: "Noise cancellation", result: "Pass", notes: "No action needed" },
    { date: "2028-01-13", check: "Wake-word detection", result: seed % 5 === 0 ? "Below threshold" : "Pass", notes: seed % 5 === 0 ? "Retrained on latest sample" : "No action needed" },
  ];

  const events = (typeof peEvents !== "undefined" ? peEvents.filter((e) => e.username === username) : []);

  return {
    username,
    lang,
    langName: PH_LANG_NAMES[lang] || lang,
    tag: base ? base.tag : "CUR",
    status,
    recordingQuality,
    compliance,
    org: username.split("-")[0],

    registration: {
      gender: PH_GENDERS[seed % 2],
      motherTongue: PH_LANG_NAMES[lang] || lang,
      weight: `${58 + (seed % 40)} kg`,
      country: "Israel",
      creationDate: (base && base.statusStart) || "01/01/2024",
      lastHospitalized: seed % 6 === 0 ? "12/05/2024" : "--",
    },

    usage: {
      phone: `+972-5${String(10000000 + (seed % 89999999)).slice(0, 8)}`,
      version: "1.0.1.0",
      language: lang,
      reminderMode: seed % 2 === 0 ? "MANUAL" : "AUTO",
      autoManualTime: "06:23 / 06:00",
    },

    statusOverview: {
      account: status === "Paused" ? "Disabled" : "Enabled",
      accountSince: (base && base.statusStart) || "01/01/2024",
      status,
      statusSince: (base && base.statusStart) || "01/01/2024",
      monitoring: seed % 3 === 0 ? "Unmonitored" : "Monitored",
      monitoringSince: (base && base.statusStart) || "01/01/2024",
    },

    complianceInfo: {
      firstSignIn: (base && base.statusStart) || "01/01/2024",
      lastSignIn: (base && base.lastSession) || "--",
      lastSession: (base && base.lastSession) || "--",
      startedAt: (base && base.statusStart) || "01/01/2024",
      baselineComplete: seed % 2 === 0 ? "15/11/2023" : "--",
      leavingDate: status === "Paused" ? "--" : "",
      totalAvailableDays,
      totalRecordedDays,
      validRecordingDays,
      unrecordedDays,
      nonValidAsrDays,
      totalCompliance: compliance,
      recordingQualityInfo: recordingQuality,
    },

    recordsInfo: {
      totalRecordings,
      recordingsWithErrors: errorSessions,
      recordingErrors,
      recordsQuality,
    },

    histograms: {
      errors: errorsHistogram,
      nonRecordedByWeekday,
      recordedHours: recordedHoursHistogram,
    },

    monthlyCompliance,
    sessions,
    voiceEngine,
    events,
  };
}
