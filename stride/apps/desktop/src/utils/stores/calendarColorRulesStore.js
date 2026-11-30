// Stage 7 Batch B (V05): calendar color rules + list visibility, device-local
// storage adapter. Device-local ONLY: excluded from sync, extras, selective
// sync and backups (not in backupKeys.js; the synced calendarColorRules field
// is upstream awaiting GO). When approved, this module is the ONE file that changes.
import { useStorage } from "../../hooks/useStorage";
import { normalizeColorRules } from "@stride/shared";

export const CALENDAR_COLOR_RULES_KEY = "stride_local_calendar_color_rules";

const EMPTY = { rules: [], visible: null };
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isValidStore = (v) => isObj(v) && Array.isArray(v.rules) && (v.visible === null || (Array.isArray(v.visible) && v.visible.every((x) => typeof x === "string")));

export function normalizeStore(v) {
  if (!isValidStore(v)) return EMPTY;
  return { rules: normalizeColorRules(v.rules), visible: v.visible };
}

export function addColorRule(store, rule) {
  const rules = normalizeColorRules([...store.rules, rule]);
  return rules.length === store.rules.length ? store : { ...store, rules };
}

export function removeColorRule(store, index) {
  return { ...store, rules: store.rules.filter((_, i) => i !== index) };
}

// visible === null means every list shows. Toggling a list flips its membership;
// when every known list is visible again the store goes back to null.
export function toggleListVisible(store, listId, allListIds) {
  const current = store.visible === null ? [...allListIds] : [...store.visible];
  const next = current.includes(listId) ? current.filter((x) => x !== listId) : [...current, listId];
  const allVisible = allListIds.every((id) => next.includes(id));
  return { ...store, visible: allVisible ? null : next };
}

// React binding: [store, setStore, loaded, readFailed, writesPaused] where
// store = { rules: ColorRule[], visible: string[] | null }.
export function useCalendarColorRules() {
  const [raw, setRaw, ...rest] = useStorage(CALENDAR_COLOR_RULES_KEY, EMPTY, isValidStore);
  return [isValidStore(raw) ? normalizeStore(raw) : EMPTY, setRaw, ...rest];
}
