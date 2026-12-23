// Stage 7b Batch 1 (O04): smart-list visibility modes. A setting, so it
// belongs to the account: synced under mlpv4_smart_list_modes (backupKeys.js
// extras), migrated once from the old device-local
// stride_local_smart_list_modes key, which is left untouched.
import { normalizeMode } from "@stride/shared";
import { useSyncedSetting, SYNCED_SETTINGS, isSyncedSettingObject } from "./syncedSetting.js";

export const SMART_LIST_MODES_KEY = SYNCED_SETTINGS.smartListModes.key;
export const SMART_LIST_MODES_LEGACY_KEY = SYNCED_SETTINGS.smartListModes.legacyKey;

// Every smart list the board toolbar can show. "all" is always visible and
// has no mode. Mode per id: "show" | "hide" | "showIfNotEmpty".
export const SMART_LIST_IDS = [
  "today",
  "daily_focus",
  "tomorrow",
  "next7",
  "upcoming",
  "overdue",
  "due_soon",
  "high",
  "repeating",
  "pinned",
];

export function normalizeSmartListModes(v) {
  const out = {};
  const src = v !== null && typeof v === "object" && !Array.isArray(v) ? v : {};
  for (const id of SMART_LIST_IDS) out[id] = normalizeMode(src[id]);
  return out;
}

// React binding: [modes, setModes, loaded, readFailed, writesPaused] where
// modes = { [smartListId]: SmartListMode } with every known id present.
export function useSmartListModes() {
  return useSyncedSetting("smartListModes", { init: {}, validate: isSyncedSettingObject, normalize: normalizeSmartListModes });
}
