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

export type ReadResult = { env: Envelope<any>; status: "ok" | "empty" | "unreadable"; dropped: number };

// Reads one list. A missing key is "empty". Text that does not parse is "unreadable": callers must not overwrite it.
export function readList(storage: StorageLike, kind: SyncedKind, now: number): ReadResult {
  let raw: string | null = null;
  try { raw = storage.getItem(WEB_LIST_KEYS[kind]); } catch { return { env: emptyEnvelope(kind, null), status: "unreadable", dropped: 0 }; }
  if (raw == null) return { env: emptyEnvelope(kind, null), status: "empty", dropped: 0 };
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return { env: emptyEnvelope(kind, null), status: "unreadable", dropped: 0 }; }
  const { env, dropped } = normalizeEnvelope(kind, parsed, now);
  return { env, status: "ok", dropped };
}

// Writes one list after the size caps pass, then reads it back. Returns false and leaves storage as it was if the caps
// fail or the write does not read back identically.
export function writeList(storage: StorageLike, kind: SyncedKind, env: Envelope<any>): boolean {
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
export function viewOfList(kind: SyncedKind, env: Envelope<any>) {
  if (kind === "savedFilters") return viewSavedFilters(env);
  if (kind === "tagDefs") return viewTagDefs(env);
  if (kind === "taskDefaults") return viewTaskDefaults(env);
  return viewColorRules(env);
}

export { SYNCED_KINDS };
