// Stage 7 Batch A (O06/O07): saved filters, device-local storage adapter.
// Device-local ONLY: this key is excluded from sync, extras, selective sync and
// backups (not in backupKeys.js; no synced field exists for it yet). When the
// synced savedFilters field is approved upstream, this module is the ONE file
// that changes.
import { useSyncedList } from "./useSyncedList.js";
import { normalizeFilterGroup } from "@stride/shared";

// LEGACY key: frozen backup, read once by the migration, never written. The live key is LIST_KINDS.savedFilters.key.
export const SAVED_FILTERS_KEY = "stride_local_saved_filters";

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

// One saved filter: { id, name, group: FilterGroup, createdAt }. Returns null
// for anything that cannot be faithfully represented.
export function normalizeSavedFilter(v) {
  if (!isObj(v) || typeof v.name !== "string" || !v.name.trim()) return null;
  const group = normalizeFilterGroup(v.group);
  if (!group.rules.length) return null;
  return {
    id: typeof v.id === "string" && v.id ? v.id : `sf_${typeof v.createdAt === "number" ? v.createdAt : 0}`,
    name: v.name.trim().slice(0, 64),
    group,
    createdAt: typeof v.createdAt === "number" && Number.isFinite(v.createdAt) ? v.createdAt : 0,
  };
}

export const isValidSavedFilters = (v) => Array.isArray(v) && v.every((e) => normalizeSavedFilter(e) !== null);

export function addSavedFilter(list, { name, group }, now = Date.now()) {
  const f = normalizeSavedFilter({ id: `sf_${now}`, name, group, createdAt: now });
  return f ? [...list, f] : list;
}

export function renameSavedFilter(list, id, name) {
  return list.map((f) => (f.id === id && typeof name === "string" && name.trim() ? { ...f, name: name.trim().slice(0, 64) } : f));
}

export function deleteSavedFilter(list, id) {
  return list.filter((f) => f.id !== id);
}

// React binding: [savedFilters, setSavedFilters, loaded, readFailed, writesPaused].
export function useSavedFilters() {
  return useSyncedList("savedFilters");
}
