// Stage 7b Batch 3 (Y09): add-bar customization prefs, device-local only.
// Key uses the stride_local_ prefix so it stays out of sync, extras,
// selective sync and backups (see backupKeys.js / the stage7f test).

export const ADD_BAR_PREFS_KEY = "stride_local_addbar_prefs";

// Every reorderable field block of the advanced add form, in default order.
export const ADD_BAR_FIELD_IDS = [
  "type", "due", "start", "time", "repeat", "repeatRule",
  "reminder", "reminder2", "channel", "sound", "constant",
  "estimate", "tags", "subtasks", "location", "note",
];

export const ADD_BAR_INPUT_STYLES = ["filled", "outline", "soft"];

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
  return { order: fullOrder, inputStyle, templates };
}

export function readAddBarPrefs() {
  try {
    const raw = window.localStorage.getItem(ADD_BAR_PREFS_KEY);
    return normalizeAddBarPrefs(raw ? JSON.parse(raw) : null);
  } catch {
    return normalizeAddBarPrefs(null);
  }
}

export function writeAddBarPrefs(prefs) {
  const clean = normalizeAddBarPrefs(prefs);
  try { window.localStorage.setItem(ADD_BAR_PREFS_KEY, JSON.stringify(clean)); } catch { /* storage full/blocked */ }
  return clean;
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
