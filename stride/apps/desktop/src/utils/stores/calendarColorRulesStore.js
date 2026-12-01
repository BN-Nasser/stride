// Stage 7 Batch B (V05): calendar color rules + list visibility, device-local
// storage adapter. Device-local ONLY: excluded from sync, extras, selective
// sync and backups (not in backupKeys.js; the synced calendarColorRules field
// is upstream awaiting GO). When approved, this module is the ONE file that changes.
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useStorage } from "../../hooks/useStorage";
import { useSyncedList } from "./useSyncedList.js";
import { CALENDAR_VISIBLE_KEY, isVisibleShape, legacyVisible } from "./syncedListsLocal.js";
import { normalizeColorRules } from "@stride/shared";

// LEGACY key: frozen backup, read once by the migration, never written. Rules live under LIST_KINDS.calendarColorRules.key;
// the visible-lists choice stays device-local under CALENDAR_VISIBLE_KEY (never synced).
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
  const [rules, setRules, rLoaded, rFailed, rPaused] = useSyncedList("calendarColorRules");
  // visible === undefined means the device-local key does not exist yet (migrate it from the legacy value once).
  const [vis, setVis, vLoaded, vFailed, vPaused] = useStorage(CALENDAR_VISIBLE_KEY, undefined, isVisibleShape);
  const [legacy, , lLoaded, lFailed] = useStorage(CALENDAR_COLOR_RULES_KEY, null);
  const migrating = useRef(false);
  const ready = vLoaded && lLoaded && !vFailed && !vPaused && !lFailed;
  useEffect(() => {
    if (!ready || vis !== undefined || migrating.current) return;
    migrating.current = true;
    Promise.resolve(setVis(legacyVisible(legacy))).finally(() => { migrating.current = false; });
  }, [ready, vis, legacy, setVis]);
  const visible = vis === undefined ? (lLoaded && !lFailed ? legacyVisible(legacy) : null) : vis;
  const latest = useRef({ rules, visible });
  latest.current = { rules, visible };
  const store = useMemo(() => ({ rules, visible }), [rules, visible]);
  const setStore = useCallback((up) => {
    const cur = latest.current;
    const next = typeof up === "function" ? up(cur) : up;
    const acks = [];
    if (!next || !Array.isArray(next.rules)) return Promise.resolve(false);
    latest.current = { rules: next.rules, visible: isVisibleShape(next.visible) ? next.visible : cur.visible };
    acks.push(setRules(next.rules));
    if (isVisibleShape(next.visible) && JSON.stringify(next.visible) !== JSON.stringify(cur.visible)) acks.push(setVis(next.visible));
    return Promise.all(acks).then((r) => r.every((x) => x === true));
  }, [setRules, setVis]);
  return [isValidStore(store) ? normalizeStore(store) : EMPTY, setStore, rLoaded && vLoaded, rFailed || vFailed, rPaused || vPaused];
}
