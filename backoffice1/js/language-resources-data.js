/* ---------------- Language Resources: sample sessions ----------------
   One entry per recording session, newest first; each holds its recordings.
   Dates are counted back from today (`daysAgo`) so the default "last 7 days"
   range always has data. `production` = the site is a live production site.
   `errors` maps a recording's position to its IA error codes ("ASR" = the
   recording passed input assessment but failed speech recognition).
   The patient and session pages show these same sessions. */
const LR_SESSION_SEEDS = [
  // [username, daysAgo, start, language, recordings, OS, model, app version, errors]
  ["007-0040", 0, "16:08:35", "EN", 6, "iOS27.0.1", "iPhone15-3", "3.2.0.030", {}],
  ["007-0040", 0, "16:06:35", "EN", 7, "iOS27.0.1", "iPhone15-3", "3.2.0.030", { 0: "R007 R200", 1: "R007 R200 R025", 2: "R010 R026 R200", 3: "R026 R200 R025", 6: "R200" }],
  ["B01-0246", 0, "11:47:02", "HE", 5, "Android16", "SM-S931B", "3.2.0.028", {}],
  ["ATP-0540", 0, "09:12:44", "HE", 6, "iOS26.5", "iPhone16-2", "3.2.0.030", {}],
  ["Q01-0004", 1, "18:30:21", "EN", 12, "Android15", "Pixel-9", "3.2.0.028", { 0: "R200", 1: "R007 R200", 4: "R063", 5: "R026 R200", 9: "R025" }],
  ["ATP-0650", 1, "15:05:09", "RU", 4, "Android14", "SM-A556E", "3.1.5.022", {}],
  ["007-0040", 1, "10:16:50", "EN", 6, "iOS27.0.1", "iPhone15-3", "3.2.0.030", {}],
  ["B01-0369", 2, "17:41:33", "ES", 5, "Android16", "Pixel-9", "3.2.0.030", {}],
  ["ATP-0033", 2, "12:58:27", "HE", 6, "Android14", "SM-G991B", "3.1.5.022", { 5: "ASR" }],
  ["Q01-0002", 2, "08:44:18", "EN", 6, "iOS26.5", "iPhone14-7", "3.2.0.028", {}],
  ["MKT-0219", 3, "15:53:05", "EN", 6, "iOS27.0.1", "iPhone17-3", "3.2.0.030", { 0: "R063 R200", 2: "R007", 3: "ASR" }],
  ["MKT-0219", 3, "14:10:27", "HE", 3, "iOS27.0.1", "iPhone17-3", "3.2.0.030", { 1: "R200" }],
  ["B01-0246", 3, "11:22:04", "HE", 5, "Android16", "SM-S931B", "3.2.0.028", {}],
  ["ATP-0930", 4, "16:40:12", "EN", 6, "Android15", "SM-A556E", "3.2.0.028", {}],
  ["007-0044", 4, "13:09:55", "ES", 4, "Android16", "Pixel-9", "3.2.0.030", {}],
  ["Q01-0083", 4, "09:15:30", "EN", 6, "iOS26.5", "iPhone16-2", "3.2.0.030", { 3: "R101" }],
  ["ATP-0660", 5, "17:33:19", "RU", 5, "Android14", "SM-G991B", "3.1.5.022", {}],
  ["B01-0345", 5, "13:48:02", "AR", 6, "Android15", "SM-S931B", "3.2.0.028", {}],
  ["007-0042", 5, "10:44:59", "EN", 6, "iOS26.5", "iPhone17-3", "3.2.0.030", {}],
  ["ATP-0540", 6, "15:12:38", "HE", 6, "iOS26.5", "iPhone16-2", "3.2.0.030", {}],
  ["MKT-0219", 6, "12:02:47", "DE", 3, "iOS27.0.1", "iPhone17-3", "3.2.0.028", {}],
  ["Q01-0004", 6, "08:55:41", "EN", 6, "Android15", "Pixel-9", "3.2.0.028", { 1: "ASR" }],
  ["B01-0369", 9, "16:27:36", "ES", 5, "Android16", "Pixel-9", "3.2.0.028", {}],
  ["ATP-0033", 12, "11:36:14", "HE", 6, "Android14", "SM-G991B", "3.1.5.022", { 2: "R017" }],
  ["007-0040", 16, "09:30:00", "EN", 6, "iOS27.0.1", "iPhone15-3", "3.2.0.028", {}],
  ["B01-0345", 21, "14:18:52", "AR", 6, "Android15", "SM-S931B", "3.2.0.028", {}],
  ["007-0040", 25, "10:05:12", "EN", 6, "iOS27.0.1", "iPhone15-3", "3.2.0.028", { 1: "R200" }],
];
const LR_PRODUCTION_SITES = ["007", "ATP", "B01"];

const lrSessions = LR_SESSION_SEEDS.map(([username, daysAgo, start, language, count, os, model, appVersion, errors], id) => {
  const day = new Date();
  day.setDate(day.getDate() - daysAgo);
  const site = username.split("-")[0];
  const [h, m, s] = start.split(":").map(Number);
  let seconds = h * 3600 + m * 60 + s;
  const clock = (t) => [t / 3600, (t / 60) % 60, t % 60].map((v) => String(Math.floor(v)).padStart(2, "0")).join(":");
  const recordings = Array.from({ length: count }, (_, i) => {
    const duration = 2 + ((id + i * 3) % 5);
    const rec = {
      id: `${id}-${i}`,
      identifier: `S${String(((id * 2) % 9) + 6 + i).padStart(4, "0")}`,
      time: clock(seconds),
      notes: "",
      iaVersion: "IA v2.0",
      iaErrors: errors[i] && errors[i] !== "ASR" ? errors[i].split(" ") : [],
      asrFailed: errors[i] === "ASR",
      duration,
    };
    seconds += duration + 3;
    return rec;
  });
  return {
    id, username, site, language, os, model, appVersion, recordings,
    production: LR_PRODUCTION_SITES.includes(site),
    date: boIsoDate(day),
    start: start.slice(0, 5),
    end: clock(seconds).slice(0, 5),
    startTime: start,
    endTime: clock(seconds),
  };
});

const LR_SITES = [...new Set(lrSessions.map((s) => s.site))].sort();
const LR_LANGS = [...new Set(lrSessions.map((s) => s.language))].sort();
