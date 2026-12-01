// Stage 7 Batch A (T03): task defaults (app-wide + per-list), device-local
// storage adapter. Device-local ONLY: this key is excluded from sync, extras,
// selective sync and backups (not in backupKeys.js; no synced taskDefaults or
// taskDefaultsPerList field exists yet). When those fields are approved
// upstream, this module is the ONE file that changes.
import { useSyncedList } from "./useSyncedList.js";
import { DEFAULT_TASK_DEFAULTS, normalizeTaskDefaults } from "@stride/shared";

// LEGACY key: frozen backup, read once by the migration, never written. The live key is LIST_KINDS.taskDefaults.key.
export const TASK_DEFAULTS_KEY = "stride_local_task_defaults";

const EMPTY = { app: DEFAULT_TASK_DEFAULTS, perList: {} };
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

const isValidStore = (v) => isObj(v) && isObj(v.app) && isObj(v.perList) && Object.values(v.perList).every(isObj);

export function normalizeStore(v) {
  if (!isValidStore(v)) return EMPTY;
  const perList = {};
  for (const [listId, d] of Object.entries(v.perList)) perList[listId] = normalizeTaskDefaults(d);
  return { app: normalizeTaskDefaults(v.app), perList };
}

export function setAppDefaults(store, defaults) {
  return { ...store, app: normalizeTaskDefaults(defaults) };
}

export function setListDefaults(store, listId, defaults) {
  if (!listId) return store;
  return { ...store, perList: { ...store.perList, [listId]: normalizeTaskDefaults(defaults) } };
}

export function clearListDefaults(store, listId) {
  if (!listId || !(listId in store.perList)) return store;
  const perList = { ...store.perList };
  delete perList[listId];
  return { ...store, perList };
}

// React binding: [store, setStore, loaded, readFailed, writesPaused] where
// store = { app: TaskDefaults, perList: { [listId]: TaskDefaults } }.
export function useTaskDefaultsStore() {
  const [raw, setRaw, ...rest] = useSyncedList("taskDefaults");
  return [isValidStore(raw) ? normalizeStore(raw) : EMPTY, setRaw, ...rest];
}
