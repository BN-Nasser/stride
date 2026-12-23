// Stage 7 Batch B (V05): calendar color rules + list visibility. Both belong
// to the account: rules sync as the calendarColorRules envelope, and the
// visible-lists choice syncs under mlpv4_calendar_visible as
// { visible: string[] | null }, migrated once from the old device-local
// stride_local_calendar_visible key (or the even older visible field inside
// the legacy rules value), which is left untouched.
import { useCallback, useMemo, useRef } from "react";
import { useStorage } from "../../hooks/useStorage";
import { useSyncedList } from "./useSyncedList.js";
import { isVisibleShape, legacyVisible } from "./syncedListsLocal.js";
import { useSyncedSetting, isSyncedSettingObject } from "./syncedSetting.js";
import { normalizeColorRules } from "@stride/shared";

// LEGACY key: frozen backup, read once by the migration, never written. Rules live under LIST_KINDS.calendarColorRules.key.
export const CALENDAR_COLOR_RULES_KEY = "stride_local_calendar_color_rules";

// Stored shape is a wrapper so "all lists show" (visible: null) is a real
// synced value, distinct from the key being absent. The legacy key held the
// bare array-or-null, which normalize also accepts.
export function normalizeCalendarVisible(v) {
  if (Array.isArray(v)) return { visible: v.filter((x) => typeof x === "string") };
  if (v && typeof v === "object" && isVisibleShape(v.visible)) return { visible: v.visible };
  return { visible: null };
}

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
  const [legacy, , lLoaded, lFailed] = useStorage(CALENDAR_COLOR_RULES_KEY, null);
  const [vis, setVis, vLoaded, vFailed, vPaused] = useSyncedSetting("calendarVisible", {
    init: { visible: null },
    validate: isSyncedSettingObject,
    normalize: normalizeCalendarVisible,
    // Seed from the even older shape only when the device-local key is absent.
    seed: lLoaded && !lFailed ? legacyVisible(legacy) : undefined,
    seedReady: lLoaded,
    legacyMayBeNull: true,
  });
  const visible = vis.visible;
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
    if (isVisibleShape(next.visible) && JSON.stringify(next.visible) !== JSON.stringify(cur.visible)) acks.push(setVis({ visible: next.visible }));
    return Promise.all(acks).then((r) => r.every((x) => x === true));
  }, [setRules, setVis]);
  return [isValidStore(store) ? normalizeStore(store) : EMPTY, setStore, rLoaded && vLoaded, rFailed || vFailed, rPaused || vPaused];
}
