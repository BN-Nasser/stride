// Web storage layer for the four synced lists (saved filters, tag defs, task defaults, calendar color rules).
// THIS DEVICE ONLY for now: the shared sync payload does not carry these envelopes yet, so nothing here reaches the
// cloud. Same envelope shape and same local key names as desktop, so a later sync hook can move them unchanged.
// Imports synced-list logic only from @stride/shared. Pure functions over an injected Storage-like object.
import {
  SYNCED_KINDS,
  emptyEnvelope,
  normalizeEnvelope,
  upsertSyncedEntry,
  deleteEntry,
  validateCaps,
  viewSavedFilters,
  viewTagDefs,
  viewTaskDefaults,
  viewColorRules,
  type ColorRulePayload,
  type Envelope,
  type SyncedKind,
} from "@stride/shared";

export const WEB_LIST_KEYS: Record<SyncedKind, string> = {
  savedFilters: "mlpv4_saved_filters_v1",
  tagDefs: "mlpv4_tag_defs_v1",
  taskDefaults: "mlpv4_task_defaults_v1",
  calendarColorRules: "mlpv4_calendar_color_rules_v1",
};

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

type SavedFilterEnv = Parameters<typeof viewSavedFilters>[0];
type TagDefEnv = Parameters<typeof viewTagDefs>[0];
type TaskDefaultsEnv = Parameters<typeof viewTaskDefaults>[0];
type ColorRuleEnv = Parameters<typeof viewColorRules>[0];
// One envelope of any of the four lists. Which payload type it holds follows the kind.
export type ListEnvelope = SavedFilterEnv | TagDefEnv | TaskDefaultsEnv | ColorRuleEnv;

// A fresh, empty envelope for any kind (no entries, so the payload type does not matter).
const emptyList = (kind: SyncedKind): ListEnvelope => emptyEnvelope<ColorRulePayload>(kind, null);

export type ReadResult = { env: ListEnvelope; status: "ok" | "empty" | "unreadable"; dropped: number };

// Reads one list. A missing key is "empty". Text that does not parse is "unreadable": callers must not overwrite it.
export function readList(storage: StorageLike, kind: SyncedKind, now: number): ReadResult {
  let raw: string | null = null;
  try { raw = storage.getItem(WEB_LIST_KEYS[kind]); } catch { return { env: emptyList(kind), status: "unreadable", dropped: 0 }; }
  if (raw == null) return { env: emptyList(kind), status: "empty", dropped: 0 };
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return { env: emptyList(kind), status: "unreadable", dropped: 0 }; }
  const { env, dropped } = normalizeEnvelope(kind, parsed, now);
  return { env, status: "ok", dropped };
}

// Writes one list after the size caps pass, then reads it back. Returns false and leaves storage as it was if the caps
// fail or the write does not read back identically.
export function writeList(storage: StorageLike, kind: SyncedKind, env: Envelope<unknown>): boolean {
  if (!validateCaps(kind, env).ok) return false;
  const text = JSON.stringify(env);
  try {
    storage.setItem(WEB_LIST_KEYS[kind], text);
    return storage.getItem(WEB_LIST_KEYS[kind]) === text;
  } catch {
    return false;
  }
}

export function upsertLocal(storage: StorageLike, kind: SyncedKind, id: string, payload: unknown, now: number): boolean {
  const cur = readList(storage, kind, now);
  if (cur.status === "unreadable") return false;
  return writeList(storage, kind, upsertSyncedEntry(kind, cur.env, id, payload, now));
}

export function deleteLocal(storage: StorageLike, kind: SyncedKind, id: string, now: number): boolean {
  const cur = readList(storage, kind, now);
  if (cur.status === "unreadable") return false;
  return writeList(storage, kind, deleteEntry(kind, cur.env, id, now));
}

// What the UI shows for each list.
export function viewOfList(kind: SyncedKind, env: ListEnvelope) {
  if (kind === "savedFilters") return viewSavedFilters(env as SavedFilterEnv);
  if (kind === "tagDefs") return viewTagDefs(env as TagDefEnv);
  if (kind === "taskDefaults") return viewTaskDefaults(env as TaskDefaultsEnv);
  return viewColorRules(env as ColorRuleEnv);
}

export { SYNCED_KINDS };
