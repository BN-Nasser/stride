// Stage 7b Batch 3 (Y09): add-bar customization prefs. A setting, so it
// belongs to the account: it lives under the synced mlpv4_addbar_prefs key
// (backupKeys.js extras) and migrates once from the old device-local
// stride_local_addbar_prefs localStorage key, which is left untouched.
import { createSyncedSettingStore, SYNCED_SETTINGS } from "./syncedSetting.js";

export const ADD_BAR_PREFS_KEY = SYNCED_SETTINGS.addBarPrefs.key;
export const ADD_BAR_PREFS_LEGACY_KEY = SYNCED_SETTINGS.addBarPrefs.legacyKey;

// Every reorderable field block of the advanced add form, in default order.
export const ADD_BAR_FIELD_IDS = [
  "type", "due", "start", "time", "repeat", "repeatRule",
  "reminder", "reminder2", "channel", "sound", "constant",
  "estimate", "tags", "subtasks", "location", "note",
];

export const ADD_BAR_INPUT_STYLES = ["filled", "outline", "soft"];

// Input shape, Enter behavior, and which advanced fields show. All optional, so old saved prefs still load.
export const ADD_BAR_SHAPES = ["single", "multi", "card"];
export const ADD_BAR_ENTER_MODES = ["enter-adds", "enter-newline"];

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

export function normalizeAddBarPrefs(raw) {
  const src = isObj(raw) ? raw : {};
  const order = Array.isArray(src.order)
    ? src.order.filter((id) => ADD_BAR_FIELD_IDS.includes(id))
    : [];
  // Missing fields append in default order so new fields appear automatically.
  const fullOrder = [...order, ...ADD_BAR_FIELD_IDS.filter((id) => !order.includes(id))];
  const inputStyle = ADD_BAR_INPUT_STYLES.includes(src.inputStyle) ? src.inputStyle : "filled";
  const templates = Array.isArray(src.templates)
    ? src.templates.filter((t) => isObj(t) && typeof t.id === "string" && typeof t.name === "string" && isObj(t.fields))
    : [];
  const hidden = Array.isArray(src.hidden)
    ? src.hidden.filter((id, i, arr) => ADD_BAR_FIELD_IDS.includes(id) && arr.indexOf(id) === i)
    : [];
  const shape = ADD_BAR_SHAPES.includes(src.shape) ? src.shape : "single";
  const enterMode = ADD_BAR_ENTER_MODES.includes(src.enterMode) ? src.enterMode : "enter-adds";
  const rowsN = Math.floor(Number(src.rows));
  const rows = Number.isFinite(rowsN) ? Math.max(2, Math.min(8, rowsN)) : 3;
  return { order: fullOrder, inputStyle, templates, hidden, shape, enterMode, rows };
}

const addBarPrefsStore = createSyncedSettingStore("addBarPrefs", { normalize: normalizeAddBarPrefs });

export function readAddBarPrefs() {
  return addBarPrefsStore.read();
}

export function writeAddBarPrefs(prefs) {
  return addBarPrefsStore.write(prefs);
}

// React binding: [prefs, updatePrefs] where updatePrefs takes the next prefs
// or a function of the current ones, like the old useState pair in TaskBoard.
export function useAddBarPrefs() {
  const prefs = addBarPrefsStore.useValue();
  const update = (up) => writeAddBarPrefs(typeof up === "function" ? up(readAddBarPrefs()) : up);
  return [prefs, update];
}

// dir: -1 up, +1 down. No-op at the edges.
export function moveAddBarField(prefs, fieldId, dir) {
  const clean = normalizeAddBarPrefs(prefs);
  const i = clean.order.indexOf(fieldId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= clean.order.length) return clean;
  const order = clean.order.slice();
  [order[i], order[j]] = [order[j], order[i]];
  return { ...clean, order };
}

export function resetAddBarOrder(prefs) {
  const clean = normalizeAddBarPrefs(prefs);
  return { ...clean, order: ADD_BAR_FIELD_IDS.slice() };
}

export function setAddBarInputStyle(prefs, inputStyle) {
  const clean = normalizeAddBarPrefs(prefs);
  return { ...clean, inputStyle: ADD_BAR_INPUT_STYLES.includes(inputStyle) ? inputStyle : clean.inputStyle };
}

// Templates keep only the fields a template can meaningfully prefill.
export const TEMPLATE_FIELD_ALLOWLIST = [
  "taskType", "priority", "dueTime", "repeat", "repeatRule",
  "reminder", "reminder2", "reminderChannel", "reminderSound",
  "constantReminder", "estimateMin", "tags", "note",
];

export function saveAddBarTemplate(prefs, name, fields) {
  const clean = normalizeAddBarPrefs(prefs);
  const trimmed = String(name ?? "").trim();
  if (!trimmed) return clean;
  const kept = {};
  for (const k of TEMPLATE_FIELD_ALLOWLIST) {
    if (fields && fields[k] !== undefined) kept[k] = fields[k];
  }
  const id = `tpl_${Date.now()}`;
  const templates = [...clean.templates.filter((t) => t.name !== trimmed), { id, name: trimmed, fields: kept }].slice(-20);
  return { ...clean, templates };
}

export function deleteAddBarTemplate(prefs, templateId) {
  const clean = normalizeAddBarPrefs(prefs);
  return { ...clean, templates: clean.templates.filter((t) => t.id !== templateId) };
}

// Show or hide one advanced field. Hiding keeps its place in the order, so turning it back on restores it where it was.
export function toggleAddBarField(prefs, fieldId, on) {
  const clean = normalizeAddBarPrefs(prefs);
  if (!ADD_BAR_FIELD_IDS.includes(fieldId)) return clean;
  const hidden = on ? clean.hidden.filter((id) => id !== fieldId) : [...clean.hidden.filter((id) => id !== fieldId), fieldId];
  return { ...clean, hidden };
}

export function setAddBarShape(prefs, shape) {
  const clean = normalizeAddBarPrefs(prefs);
  return { ...clean, shape: ADD_BAR_SHAPES.includes(shape) ? shape : clean.shape };
}

export function setAddBarEnterMode(prefs, enterMode) {
  const clean = normalizeAddBarPrefs(prefs);
  return { ...clean, enterMode: ADD_BAR_ENTER_MODES.includes(enterMode) ? enterMode : clean.enterMode };
}

// Fields that show in the advanced grid, in saved order.
export function visibleAddBarFields(prefs) {
  const clean = normalizeAddBarPrefs(prefs);
  return clean.order.filter((id) => !clean.hidden.includes(id));
}
