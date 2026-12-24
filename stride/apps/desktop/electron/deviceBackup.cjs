"use strict";
// Independent device backup: a scheduled one-way snapshot of THIS DEVICE's stored app data into one user-chosen file.
//
// It reads only the local store snapshot handed in by the host. It never touches sign-in, account binding, sync baselines or the
// network, and it never takes part in any local/cloud reconciliation. Restore is a separate, explicit user action (not here).
//
// Safety rules:
//  - The target is only ever replaced by an atomic rename of a fully written, fsynced and read-back-verified temp file in the same
//    folder. Any failure leaves the previous target byte-identical.
//  - A blocked or unreadable store is never backed up (nothing to snapshot), and it never replaces a good file.
//  - A private last-good copy in the app data folder is refreshed only after the target replacement was verified.
//  - Backup metadata carries no uid, email, baseline or account fields. Sync bookkeeping keys are excluded from the data.
const nodeFs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const FORMAT = "stride-backup"; // the same format the in-app Export/Import uses, so Import can read these files
const VERSION = 2;
const MIN_INTERVAL_MIN = 5;
const MAX_INTERVAL_MIN = 10080;
// Allowlist, mirrored from src/utils/backupKeys.js (CORE_STORAGE_KEYS and BACKUP_EXTRAS; a test checks they stay equal).
// Anything else in the store (sync baselines, owner/uid markers, tokens, notification logs) is never read into a backup.
const CORE = { settings: "mlpv4_settings", icons: "mlpv5_icons", iconLibrary: "mlpv6_icon_library", courseDefs: "mlpv5_course_defs", habitDefs: "mlpv5_habit_defs",
  folders: "mlpv4_folders", folderPages: "mlpv4_folder_pages", tasks: "mlpv4_tasks", graphSettings: "mlpv4_graph_settings", progress: "mlpv4_prog",
  subProg: "mlpv4_sub", habits: "mlpv4_hab", habHist: "mlpv4_hist", notes: "mlpv4_notes", recStart: "mlpv4_rec" };
const EXTRAS = { customFilters: "mlpv4_custom_filters", customTags: "mlpv4_custom_tags", coreFolderPages: "mlpv4_core_folder_pages", folderPageItems: "mlpv4_folder_page_items",
  folderPageNotebooks: "mlpv4_folder_page_notebooks", focusRecords: "mlpv4_pomo_records", focusDailyLog: "mlpv4_pomo_daily", quotesLibrary: "mlpv4_quotes_library", quotesPrefs: "mlpv4_quotes_prefs",
  journalEntries: "mlpv4_journal_entries", countdowns: "mlpv4_countdowns",
  // Synced settings (account-owned). The four synced-set envelopes stay out on
  // purpose: an envelope can carry the account owner, and a backup file must not.
  addBarPrefs: "mlpv4_addbar_prefs", focusPresets: "mlpv4_focus_presets", groupSort: "mlpv4_group_sort",
  listPrefs: "mlpv4_list_prefs", smartListModes: "mlpv4_smart_list_modes", calendarVisible: "mlpv4_calendar_visible",
  sketchScope: "mlpv4_sketch_surfaces",
  // Reading tab saved links/sections: light text only, no account fields.
  reading: "mlpv4_reading" };
// Names that hold the user's own content. Settings, icons and the like are present on a fresh device, so they do not count as "has data".
const CONTENT_NAMES = new Set(["courseDefs","habitDefs","folders","folderPages","tasks","progress","subProg","habits","habHist","notes","customFilters","customTags","coreFolderPages","folderPageItems","folderPageNotebooks","focusRecords","focusDailyLog","journalEntries","countdowns","reading"]);

function sha256(text) { return crypto.createHash("sha256").update(text, "utf8").digest("hex"); }
function nonEmpty(v) { return Array.isArray(v) ? v.length > 0 : v && typeof v === "object" ? Object.keys(v).length > 0 : typeof v === "string" ? v.length > 0 : v !== undefined && v !== null; }

// Turns the raw key/value map into the data/extras objects Import reads. A recognized key whose value cannot be parsed is an error, never silently dropped.
function sanitizeData(map) {
  const data = {}, extras = {};
  for (const [name, key] of Object.entries(CORE)) {
    if (!Object.prototype.hasOwnProperty.call(map || {}, key) || typeof map[key] !== "string") continue;
    try { data[name] = JSON.parse(map[key]); } catch { return { error: "unreadable-data", key }; }
  }
  for (const [name, key] of Object.entries(EXTRAS)) {
    if (!Object.prototype.hasOwnProperty.call(map || {}, key) || typeof map[key] !== "string") continue;
    try { extras[name] = JSON.parse(map[key]); } catch { return { error: "unreadable-data", key }; }
  }
  const all = { ...data, ...extras };
  const contentCount = Object.keys(all).filter((n) => CONTENT_NAMES.has(n) && nonEmpty(all[n])).length;
  return { data, extras, keyCount: Object.keys(all).length, contentCount };
}

function buildBackupText(map, meta) {
  const s = sanitizeData(map);
  if (s.error) return { error: s.error, key: s.key };
  const sha = sha256(JSON.stringify({ data: s.data, extras: s.extras }));
  const doc = { format: FORMAT, version: VERSION, exportedAt: meta.createdAt, data: s.data, extras: s.extras,
    device: { appVersion: meta.appVersion || "", keyCount: s.keyCount, contentCount: s.contentCount, sha256: sha } };
  return { text: JSON.stringify(doc), keyCount: s.keyCount, contentCount: s.contentCount, dataSha256: sha };
}

// Reads and checks a backup file. Used for the write-back verification, and later by an explicit restore action.
function verifyBackupText(text) {
  let doc;
  try { doc = JSON.parse(text); } catch { return { ok: false, reason: "unparseable" }; }
  if (!doc || doc.format !== FORMAT || doc.version !== VERSION || !doc.data || typeof doc.data !== "object" || !doc.extras || typeof doc.extras !== "object" || !doc.device) return { ok: false, reason: "wrong-format" };
  if (sha256(JSON.stringify({ data: doc.data, extras: doc.extras })) !== doc.device.sha256) return { ok: false, reason: "checksum" };
  return { ok: true, doc };
}

function validateConfig(cfg, protectedPaths) {
  if (!cfg || typeof cfg !== "object") return { ok: false, reason: "bad-config" };
  const interval = Number(cfg.intervalMinutes);
  if (!Number.isFinite(interval) || interval < MIN_INTERVAL_MIN || interval > MAX_INTERVAL_MIN) return { ok: false, reason: "bad-interval" };
  if (typeof cfg.filePath !== "string" || !cfg.filePath || !path.isAbsolute(cfg.filePath)) return { ok: false, reason: "bad-path" };
  const target = path.resolve(cfg.filePath);
  for (const p of protectedPaths || []) if (path.resolve(p) === target) return { ok: false, reason: "protected-path" };
  return { ok: true, value: { enabled: Boolean(cfg.enabled), intervalMinutes: Math.floor(interval), filePath: target } };
}

function createDeviceBackup(opts) {
  const fs = opts.fs || nodeFs;
  const userDataDir = opts.userDataDir;
  const getSnapshot = opts.getSnapshot; // () => ({ blocked: boolean, map: Record<string,string> })
  const now = opts.now || (() => Date.now());
  const setTimer = opts.setTimer || ((fn, ms) => setInterval(fn, ms));
  const clearTimer = opts.clearTimer || ((t) => clearInterval(t));
  const appVersion = opts.appVersion || "";
  const protectedPaths = opts.protectedPaths || [];
  const CONFIG_FILE = path.join(userDataDir, "device-backup-config.json");
  const STATUS_FILE = path.join(userDataDir, "device-backup-status.json");
  const LASTGOOD_FILE = path.join(userDataDir, "device-backup-lastgood.json");
  let timer = null;
  let running = false;

  function writeAtomic(file, text) {
    const tmp = file + ".stride-tmp";
    let fd;
    try {
      fd = fs.openSync(tmp, "w");
      fs.writeSync(fd, text, 0, "utf8");
      fs.fsyncSync(fd);
      fs.closeSync(fd); fd = undefined;
      fs.renameSync(tmp, file);
    } catch (e) {
      try { if (fd !== undefined) fs.closeSync(fd); } catch {}
      try { fs.unlinkSync(tmp); } catch {}
      throw e;
    }
  }
  function readJson(file) { try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return null; } }

  function getConfig() {
    const c = readJson(CONFIG_FILE);
    if (!c) return { enabled: false, intervalMinutes: 1440, filePath: "" };
    return { enabled: Boolean(c.enabled), intervalMinutes: c.intervalMinutes, filePath: c.filePath || "" };
  }
  function getStatus() {
    const s = readJson(STATUS_FILE) || {};
    return { lastAttemptAt: s.lastAttemptAt || 0, lastSuccessAt: s.lastSuccessAt || 0, lastError: s.lastError || "", lastKeyCount: s.lastKeyCount || 0, lastBytes: s.lastBytes || 0, running };
  }
  function saveStatus(patch) {
    const cur = readJson(STATUS_FILE) || {};
    try { writeAtomic(STATUS_FILE, JSON.stringify({ ...cur, ...patch })); } catch {}
  }

  function setConfig(cfg) {
    const v = validateConfig(cfg, [...protectedPaths, CONFIG_FILE, STATUS_FILE, LASTGOOD_FILE]);
    if (!v.ok) return v;
    try { writeAtomic(CONFIG_FILE, JSON.stringify(v.value)); } catch { return { ok: false, reason: "config-write" }; }
    schedule();
    return { ok: true, config: v.value };
  }

  // One backup attempt. Never throws. A failure leaves the previous target file and the private copy untouched.
  function runNow() {
    if (running) return { ok: false, reason: "busy" };
    running = true;
    const startedAt = now();
    try {
      const cfg = validateConfig(getConfig(), [...protectedPaths, CONFIG_FILE, STATUS_FILE, LASTGOOD_FILE]);
      if (!cfg.ok) { saveStatus({ lastAttemptAt: startedAt, lastError: cfg.reason }); return { ok: false, reason: cfg.reason }; }
      let snap;
      try { snap = getSnapshot(); } catch { snap = null; }
      if (!snap || snap.blocked || !snap.map || typeof snap.map !== "object") { saveStatus({ lastAttemptAt: startedAt, lastError: "store-unavailable" }); return { ok: false, reason: "store-unavailable" }; }
      const built = buildBackupText(snap.map, { createdAt: new Date(startedAt).toISOString(), appVersion });
      if (built.error) { saveStatus({ lastAttemptAt: startedAt, lastError: built.error }); return { ok: false, reason: built.error }; }
      const target = cfg.value.filePath;
      // An empty snapshot never replaces a backup that still holds data: the usual way a device loses its data is by coming back empty,
      // and the next scheduled run must not turn that loss into a lost backup too.
      if (built.contentCount === 0) {
        let existing = null;
        try { existing = verifyBackupText(fs.readFileSync(target, "utf8")); } catch {}
        if (existing && existing.ok && existing.doc.device.contentCount > 0) { saveStatus({ lastAttemptAt: startedAt, lastError: "empty-snapshot-skipped" }); return { ok: false, reason: "empty-snapshot-skipped" }; }
      }
      const tmp = target + ".stride-tmp";
      let fd;
      try {
        fd = fs.openSync(tmp, "w");
        fs.writeSync(fd, built.text, 0, "utf8");
        fs.fsyncSync(fd);
        fs.closeSync(fd); fd = undefined;
        const back = fs.readFileSync(tmp, "utf8");
        const chk = verifyBackupText(back);
        if (!chk.ok || chk.doc.device.sha256 !== built.dataSha256 || back !== built.text) throw new Error("verify:" + (chk.ok ? "mismatch" : chk.reason));
        fs.renameSync(tmp, target);
      } catch (e) {
        try { if (fd !== undefined) fs.closeSync(fd); } catch {}
        try { fs.unlinkSync(tmp); } catch {}
        const reason = String(e && e.message || e).startsWith("verify:") ? "verify-failed" : "write-failed";
        saveStatus({ lastAttemptAt: startedAt, lastError: reason });
        return { ok: false, reason };
      }
      // Target replaced and verified. Refresh the private last-good copy; a failure here does not undo the good target.
      try { writeAtomic(LASTGOOD_FILE, built.text); } catch {}
      saveStatus({ lastAttemptAt: startedAt, lastSuccessAt: startedAt, lastError: "", lastKeyCount: built.keyCount, lastBytes: Buffer.byteLength(built.text, "utf8") });
      return { ok: true, keyCount: built.keyCount, bytes: Buffer.byteLength(built.text, "utf8"), dataSha256: built.dataSha256 };
    } finally { running = false; }
  }

  function schedule() {
    if (timer) { clearTimer(timer); timer = null; }
    const cfg = validateConfig(getConfig(), [...protectedPaths, CONFIG_FILE, STATUS_FILE, LASTGOOD_FILE]);
    if (!cfg.ok || !cfg.value.enabled) return;
    timer = setTimer(() => { runNow(); }, cfg.value.intervalMinutes * 60 * 1000);
    if (timer && typeof timer.unref === "function") timer.unref();
  }

  // Called once at app start: schedule, and run now when a scheduled backup is overdue (for example the app was closed).
  function start() {
    schedule();
    const cfg = validateConfig(getConfig(), [...protectedPaths, CONFIG_FILE, STATUS_FILE, LASTGOOD_FILE]);
    if (!cfg.ok || !cfg.value.enabled) return { scheduled: false };
    const last = getStatus().lastSuccessAt;
    const overdue = !last || now() - last >= cfg.value.intervalMinutes * 60 * 1000;
    return { scheduled: true, overdue };
  }
  function stop() { if (timer) { clearTimer(timer); timer = null; } }

  return { getConfig, setConfig, getStatus, runNow, start, stop, _paths: { CONFIG_FILE, STATUS_FILE, LASTGOOD_FILE } };
}

module.exports = { CORE, EXTRAS, CONTENT_NAMES, createDeviceBackup, buildBackupText, verifyBackupText, validateConfig, sanitizeData, FORMAT, VERSION };
