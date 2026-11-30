// Stage 7b Batch 1 (O04): smart-list visibility modes, device-local storage
// adapter. Device-local ONLY: excluded from sync, extras, selective sync and
// backups (not in backupKeys.js). If a synced preference is ever approved
// upstream, this module is the ONE file that changes.
import { useStorage } from "../../hooks/useStorage";
import { normalizeMode } from "@stride/shared";

export const SMART_LIST_MODES_KEY = "stride_local_smart_list_modes";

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
  const [raw, setRaw, ...rest] = useStorage(SMART_LIST_MODES_KEY, {}, (v) => v !== null && typeof v === "object" && !Array.isArray(v));
  return [normalizeSmartListModes(raw), setRaw, ...rest];
}
