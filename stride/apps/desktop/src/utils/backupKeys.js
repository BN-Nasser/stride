// Shared description of the data a Stride backup covers, plus import validation and crash recovery helpers.
export const BACKUP_KEYS = ["settings","icons","iconLibrary","courseDefs","habitDefs","folders","folderPages","tasks","graphSettings","progress","subProg","habits","habHist","notes","recStart"];
export const CORE_STORAGE_KEYS = {
  settings: "mlpv4_settings", icons: "mlpv5_icons", iconLibrary: "mlpv6_icon_library", courseDefs: "mlpv5_course_defs", habitDefs: "mlpv5_habit_defs",
  folders: "mlpv4_folders", folderPages: "mlpv4_folder_pages", tasks: "mlpv4_tasks", graphSettings: "mlpv4_graph_settings", progress: "mlpv4_prog",
  subProg: "mlpv4_sub", habits: "mlpv4_hab", habHist: "mlpv4_hist", notes: "mlpv4_notes", recStart: "mlpv4_rec",
};
export const BACKUP_EXTRAS = {
  customFilters: ["mlpv4_custom_filters", "array"], customTags: ["mlpv4_custom_tags", "array"],
  coreFolderPages: ["mlpv4_core_folder_pages", "any"], folderPageItems: ["mlpv4_folder_page_items", "object"],
  folderPageNotebooks: ["mlpv4_folder_page_notebooks", "object"], focusRecords: ["mlpv4_pomo_records", "array"],
  focusDailyLog: ["mlpv4_pomo_daily", "object"], quotesLibrary: ["mlpv4_quotes_library", "any"], quotesPrefs: ["mlpv4_quotes_prefs", "any"],
  journalEntries: ["mlpv4_journal_entries", "array"], countdowns: ["mlpv4_countdowns", "array"],
  // A1-A4: per-set envelopes {v, owner, entries, tombs}; they sync by per-entry merge, not as plain extras.
  savedFilters: ["mlpv4_saved_filters_v1", "object"], tagDefs: ["mlpv4_tag_defs_v1", "object"],
  taskDefaults: ["mlpv4_task_defaults_v1", "object"], calendarColorRules: ["mlpv4_calendar_color_rules_v1", "object"],
  // Settings that belong to the account, not the device. Each migrated once from
  // its old stride_local_* key (see utils/stores/syncedSetting.js); the old key
  // is left in place, never written again. quotesPrefs above already synced.
  addBarPrefs: ["mlpv4_addbar_prefs", "object"], focusPresets: ["mlpv4_focus_presets", "array"],
  groupSort: ["mlpv4_group_sort", "object"], listPrefs: ["mlpv4_list_prefs", "object"],
  smartListModes: ["mlpv4_smart_list_modes", "object"], calendarVisible: ["mlpv4_calendar_visible", "object"],
  sketchScope: ["mlpv4_sketch_surfaces", "object"],
  // Reading tab: saved links + sections, light text only (image is a URL).
  reading: ["mlpv4_reading", "object"],
};
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isStr = (v) => typeof v === "string";
const idOk = (v) => typeof v === "string" || typeof v === "number";
const arrOfObjs = (v, strFields = []) => Array.isArray(v) && v.every((e) => isObj(e) && (e.id === undefined || idOk(e.id)) && strFields.every((f) => e[f] === undefined || e[f] === null || isStr(e[f])));
// progress/subProg values: a finite count (legacy) or an array of finite session numbers (what desktop markSessionDone writes).
const progOk = (x) => (typeof x === "number" && Number.isFinite(x)) || (Array.isArray(x) && x.every((n) => typeof n === "number" && Number.isFinite(n)));
const dayMap = (v) => isObj(v) && Object.values(v).every((d) => isObj(d) && Object.values(d).every((x) => typeof x === "boolean" || typeof x === "number"));
// Deep-enough shape check so wrongly shaped nested data is rejected BEFORE it is stored (stored bad shapes can crash rendering).
// Returns an error string or "" when fine.
export function checkShape(key, v) {
  switch (key) {
    case "settings": return isObj(v) && (v.lang === undefined || v.lang === "en" || v.lang === "ar") && (v.theme === undefined || isStr(v.theme)) ? "" : "settings";
    case "graphSettings": return isObj(v) ? "" : "graphSettings";
    case "icons": return isObj(v) && Object.values(v).every(isStr) ? "" : "icons";
    case "progress": case "subProg": return isObj(v) && Object.values(v).every(progOk) ? "" : key;
    case "habits": case "habHist": return dayMap(v) ? "" : key;
    case "tasks": return arrOfObjs(v, ["text", "title", "list", "dueDate"]) && v.every((e) => e.text !== undefined || e.title !== undefined) ? "" : "tasks";
    case "courseDefs": case "habitDefs": case "folders": return arrOfObjs(v, ["name", "nameAr", "title"]) && v.every((e) => e.id !== undefined) ? "" : key;
    case "folderPages": return arrOfObjs(v, ["name", "nameAr", "folderId", "pageType"]) && v.every((e) => e.id !== undefined) ? "" : key;
    case "iconLibrary": return Array.isArray(v) && v.every((e) => isStr(e) || (isObj(e) && (e.id === undefined || idOk(e.id)))) ? "" : key;
    case "notes": return Array.isArray(v) ? (arrOfObjs(v, ["title"]) ? "" : key) : isObj(v) ? "" : key;
    case "recStart": return isStr(v) && (v === "" || /^\d{4}-\d{2}-\d{2}/.test(v)) ? "" : key;
    case "customFilters": case "customTags": return arrOfObjs(v, ["name", "label"]) ? "" : key;
    case "focusRecords": return arrOfObjs(v) ? "" : key;
    case "journalEntries": return Array.isArray(v) && v.every((e) => isObj(e) && isStr(e.date) && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && (e.text === undefined || isStr(e.text))) ? "" : key;
    case "countdowns": return arrOfObjs(v, ["title", "date"]) && v.every((e) => e.id !== undefined) ? "" : key;
    case "folderPageItems": case "folderPageNotebooks": case "focusDailyLog": return isObj(v) ? "" : key;
    // A newer build may write v > 1: accept the outer shape, the sync layer carries such envelopes untouched.
    case "savedFilters": case "tagDefs": case "taskDefaults": case "calendarColorRules": return isObj(v) && typeof v.v === "number" && isObj(v.entries) && isObj(v.tombs) ? "" : key;
    // Synced settings: outer shape only here; each store normalizes its own value on read.
    case "addBarPrefs": case "groupSort": case "listPrefs": case "smartListModes": case "sketchScope": return isObj(v) ? "" : key;
    case "focusPresets": return arrOfObjs(v) ? "" : key;
    case "reading": return isObj(v) && Array.isArray(v.sections) && Array.isArray(v.links) ? "" : key;
    case "calendarVisible": return isObj(v) && (v.visible === null || (Array.isArray(v.visible) && v.visible.every(isStr))) ? "" : key;
    default: return "";
  }
}

const readKey = async (key) => {
  try {
    if (window.storage && typeof window.storage.get === "function") { const r = await window.storage.get(key); return r && r.value != null ? r.value : undefined; }
    const raw = window.localStorage.getItem(key); return raw == null ? undefined : raw;
  } catch { return undefined; }
};
const writeKey = async (key, str) => {
  if (window.storage && typeof window.storage.set === "function") await window.storage.set(key, str); else window.localStorage.setItem(key, str);
};
export const PREIMPORT_PREFIX = "stride_preimport_backup_";
export const FAILED_PREFIX = "stride_failed_payload_";
export const newestPreimport = () => {
  try { const k = Object.keys(localStorage).filter((x) => x.startsWith(PREIMPORT_PREFIX)).sort().pop(); return k || ""; } catch { return ""; }
};
// Crash recovery, always explicit (user clicks): first keep the current (failed) data under a FAILED_PREFIX key, then put back the newest pre-import copy. No cloud access.
export async function restoreLastPreimport() {
  const k = newestPreimport();
  if (!k) return { ok: false, error: "No pre-import copy on this device" };
  let copy; try { copy = JSON.parse(localStorage.getItem(k)); } catch { return { ok: false, error: "Pre-import copy unreadable" }; }
  if (!copy || !copy.data) return { ok: false, error: "Pre-import copy unreadable" };
  const failed = { savedAt: new Date().toISOString(), core: {}, extras: {} };
  for (const [n, key] of Object.entries(CORE_STORAGE_KEYS)) { const v = await readKey(key); if (v !== undefined) failed.core[n] = v; }
  for (const [n, [key]] of Object.entries(BACKUP_EXTRAS)) { const v = await readKey(key); if (v !== undefined) failed.extras[n] = v; }
  try {
    localStorage.setItem(FAILED_PREFIX + failed.savedAt, JSON.stringify(failed));
    Object.keys(localStorage).filter((x) => x.startsWith(FAILED_PREFIX)).sort().slice(0, -3).forEach((x) => localStorage.removeItem(x));
  } catch { return { ok: false, error: "Could not keep the current data first. Nothing was changed." }; }
  for (const n of BACKUP_KEYS) if (Object.prototype.hasOwnProperty.call(copy.data, n)) await writeKey(CORE_STORAGE_KEYS[n], JSON.stringify(copy.data[n]));
  const emptyFor = { array: "[]", object: "{}" };
  for (const [n, [key, kind]] of Object.entries(BACKUP_EXTRAS)) {
    if (copy.extras && Object.prototype.hasOwnProperty.call(copy.extras, n)) await writeKey(key, JSON.stringify(copy.extras[n]));
    else if (emptyFor[kind] && failed.extras[n] !== undefined) await writeKey(key, emptyFor[kind]);
  }
  return { ok: true, from: k.slice(PREIMPORT_PREFIX.length) };
}
