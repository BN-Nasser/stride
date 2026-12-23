// Stage 7 Batch C (Z25): task board group/sort preference. A setting, so it
// belongs to the account: synced under mlpv4_group_sort (backupKeys.js
// extras), migrated once from the old device-local stride_local_group_sort
// key, which is left untouched.
import { useSyncedSetting, SYNCED_SETTINGS, isSyncedSettingObject } from "./syncedSetting.js";

export const GROUP_SORT_KEY = SYNCED_SETTINGS.groupSort.key;
export const GROUP_SORT_LEGACY_KEY = SYNCED_SETTINGS.groupSort.legacyKey;

const GROUP_KEYS = ["list", "tag", "priority", "dueDate", "assignee", "created", "none"];
const SORT_KEYS = ["order", "dueDate", "priority", "title", "created", "modified"];

const DEFAULTS = { groupBy: "none", sortBy: "created" };
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isValidGroupSort = (v) => isObj(v) && GROUP_KEYS.includes(v.groupBy) && SORT_KEYS.includes(v.sortBy);

export function normalizeGroupSort(v) {
  return isValidGroupSort(v) ? { groupBy: v.groupBy, sortBy: v.sortBy } : DEFAULTS;
}

// React binding: [pref, setPref, loaded, readFailed, writesPaused] where
// pref = { groupBy: GroupKey, sortBy: SortKey }.
export function useGroupSort() {
  return useSyncedSetting("groupSort", { init: DEFAULTS, validate: isSyncedSettingObject, normalize: normalizeGroupSort });
}

export { GROUP_KEYS, SORT_KEYS };
