// Stage 7 Batch C (Z25): task board group/sort preference, device-local
// storage adapter. Device-local ONLY: excluded from sync, extras, selective
// sync and backups (not in backupKeys.js). If a synced group/sort preference
// is ever approved upstream, this module is the ONE file that changes.
import { useStorage } from "../../hooks/useStorage";

export const GROUP_SORT_KEY = "stride_local_group_sort";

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
  const [raw, setRaw, ...rest] = useStorage(GROUP_SORT_KEY, DEFAULTS, isValidGroupSort);
  return [normalizeGroupSort(raw), setRaw, ...rest];
}

export { GROUP_KEYS, SORT_KEYS };
