// Local glue for the four synced lists (saved filters, tag defs, task defaults,
// calendar color rules). Pure functions, no React. Imports synced-list logic
// ONLY through the seam. Sync itself is NOT here: this layer only keeps each
// list in a per-set envelope in local storage so a later sync hook can move it.
import * as L from "./syncedListsSeam.js";

export const LIST_KINDS = {
  savedFilters: { key: "mlpv4_saved_filters_v1", legacyKey: "stride_local_saved_filters" },
  tagDefs: { key: "mlpv4_tag_defs_v1", legacyKey: "stride_local_tag_defs" },
  taskDefaults: { key: "mlpv4_task_defaults_v1", legacyKey: "stride_local_task_defaults" },
  calendarColorRules: { key: "mlpv4_calendar_color_rules_v1", legacyKey: "stride_local_calendar_color_rules" },
};
// Which calendar lists are visible stays device-local (decision D2). Not synced, not in backups.
export const CALENDAR_VISIBLE_KEY = "stride_local_calendar_visible";

export const isEnvelopeShape = (v) => v !== null && typeof v === "object" && !Array.isArray(v) && v.v === 1 && typeof v.entries === "object" && v.entries !== null && typeof v.tombs === "object" && v.tombs !== null;
export const isVisibleShape = (v) => v === null || (Array.isArray(v) && v.every((x) => typeof x === "string"));

export function viewOf(kind, env) {
  if (kind === "savedFilters") return L.viewSavedFilters(env);
  if (kind === "tagDefs") return L.viewTagDefs(env);
  if (kind === "taskDefaults") return L.viewTaskDefaults(env);
  return L.viewColorRules(env);
}

// The shared index has two exports named upsertEntry (journal.ts and syncedLists.ts), so `export *` drops both and
// the seam cannot supply it. Until the shared index exports an unambiguous name, upsert is built from the public
// normalizeEnvelope: same normalization and clamping, and the id's tombstone is cleared like upsertEntry does.
function upsertVia(kind, env, id, payload, now) {
  const { env: one } = L.normalizeEnvelope(kind, { v: 1, owner: null, entries: { [id]: { ...payload, updatedAt: now } }, tombs: {} }, now);
  if (!one.entries[id]) return env;
  const tombs = { ...env.tombs }; delete tombs[id];
  return { ...env, entries: { ...env.entries, [id]: one.entries[id] }, tombs };
}

const strip = (e) => { if (!e) return e; const { updatedAt, ...p } = e; return p; };
const same = (a, b) => L.stableStringify(a) === L.stableStringify(b);

// Desired entries { id -> payload } for a view value, in the shape the envelope stores.
function desiredEntries(kind, view) {
  const out = {};
  if (kind === "savedFilters") {
    for (const f of Array.isArray(view) ? view : []) if (f && typeof f.id === "string" && !out[f.id]) out[f.id] = { name: f.name, group: f.group, createdAt: f.createdAt };
  } else if (kind === "tagDefs") {
    let pin = 0;
    for (const t of Array.isArray(view) ? view : []) if (t && typeof t.id === "string" && !out[t.id]) out[t.id] = { name: t.name, color: t.color, pinned: !!t.pinned, pinOrder: t.pinned ? pin++ : 0 };
  } else if (kind === "taskDefaults") {
    if (view && view.app) out.app = view.app;
    if (view && view.perList) for (const k of Object.keys(view.perList)) out[`list:${k}`] = view.perList[k];
  } else {
    let i = 0;
    for (const r of Array.isArray(view) ? view : []) { const id = `${r.kind}:${r.key}`; if (!out[id]) out[id] = { kind: r.kind, key: r.key, color: r.color, pos: i * 1024 }; i++; }
  }
  return out;
}

// Turn "the whole list the UI now shows" into per-entry upserts and tombstones, so
// only entries that really changed get a new updatedAt (two devices editing
// different entries then merge without loss).
export function applyView(kind, env, nextView, now) {
  const want = desiredEntries(kind, nextView);
  let out = env;
  for (const id of Object.keys(want)) {
    const before = strip(out.entries[id]);
    const probe = upsertVia(kind, { ...out, entries: {}, tombs: {} }, id, want[id], now);
    const after = strip(probe.entries[id]);
    if (!after) continue; // not representable: ignored, like the old store
    if (before && same(before, after)) continue;
    out = upsertVia(kind, out, id, want[id], now);
  }
  for (const id of Object.keys(out.entries)) {
    if (!(id in want) && !(kind === "taskDefaults" && id === "app")) out = L.deleteEntry(kind, out, id, now);
  }
  return out;
}

// Plan the one-time move from the OLD shape. Legacy data is never modified or deleted here.
export function planMigration(kind, legacyValue) {
  if (kind === "calendarColorRules") return L.migrateLegacy(kind, { rules: legacyValue && Array.isArray(legacyValue.rules) ? legacyValue.rules : [] }, null);
  return L.migrateLegacy(kind, legacyValue, null);
}
export const legacyVisible = (legacyValue) => (legacyValue && typeof legacyValue === "object" && isVisibleShape(legacyValue.visible) ? legacyValue.visible : null);

// Storage-injected migration (get/set of raw strings) used by tests and by any non-React caller.
// Order: write new key, read it back and compare, only then report done. Failure leaves the legacy key as is
// and the next call retries. Returns { status: "migrated" | "already" | "retry" | "legacy-unreadable" }.
export function migrateStorage(io, kind) {
  const { key, legacyKey } = LIST_KINDS[kind];
  const existing = io.get(key);
  if (existing != null) return { status: "already" };
  const rawLegacy = io.get(legacyKey);
  let legacy;
  if (rawLegacy != null) { try { legacy = JSON.parse(rawLegacy); } catch { return { status: "legacy-unreadable" }; } }
  const env = planMigration(kind, legacy);
  const text = JSON.stringify(env);
  try { io.set(key, text); } catch { return { status: "retry" }; }
  if (io.get(key) !== text) return { status: "retry" };
  if (kind === "calendarColorRules" && io.get(CALENDAR_VISIBLE_KEY) == null) {
    try { io.set(CALENDAR_VISIBLE_KEY, JSON.stringify(legacyVisible(legacy))); } catch { return { status: "retry" }; }
  }
  return { status: "migrated" };
}
