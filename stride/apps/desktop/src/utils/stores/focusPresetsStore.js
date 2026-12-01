// Stage 7 Batch B (F05): custom focus timer presets, device-local storage
// adapter. Device-local ONLY: excluded from sync, extras, selective sync and
// backups (not in backupKeys.js; no synced field exists yet). DEFAULT_FOCUS_PRESETS
// stay bundled in the shared module; this store holds only user-made presets.
import { useStorage } from "../../hooks/useStorage";
import { normalizeFocusTimerPreset } from "@stride/shared";

export const FOCUS_PRESETS_KEY = "stride_local_focus_presets";

export const isValidFocusPresets = (v) => Array.isArray(v) && v.every((e) => normalizeFocusTimerPreset(e) !== null);

export function addFocusPreset(list, preset, now = Date.now()) {
  const p = normalizeFocusTimerPreset({ ...preset, id: `fp_${now}` });
  return p ? [...list, p] : list;
}

export function deleteFocusPreset(list, id) {
  return list.filter((p) => p.id !== id);
}

// React binding: [customPresets, setCustomPresets, loaded, readFailed, writesPaused].
export function useFocusPresets() {
  return useStorage(FOCUS_PRESETS_KEY, [], isValidFocusPresets);
}
