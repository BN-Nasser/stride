// Stage 7 Batch B (F05): custom focus timer presets. A setting, so it
// belongs to the account: synced under mlpv4_focus_presets (backupKeys.js
// extras), migrated once from the old device-local stride_local_focus_presets
// key, which is left untouched. DEFAULT_FOCUS_PRESETS stay bundled in the
// shared module; this store holds only user-made presets.
import { normalizeFocusTimerPreset } from "@stride/shared";
import { useSyncedSetting, SYNCED_SETTINGS, isSyncedSettingArray } from "./syncedSetting.js";

export const FOCUS_PRESETS_KEY = SYNCED_SETTINGS.focusPresets.key;
export const FOCUS_PRESETS_LEGACY_KEY = SYNCED_SETTINGS.focusPresets.legacyKey;

export const isValidFocusPresets = (v) => Array.isArray(v) && v.every((e) => normalizeFocusTimerPreset(e) !== null);

// One bad entry from another client drops out instead of failing the whole list.
export function normalizeFocusPresets(v) {
  if (!Array.isArray(v)) return [];
  const out = [];
  for (const e of v) {
    const p = normalizeFocusTimerPreset(e);
    if (p && !out.some((x) => x.id === p.id)) out.push(p);
  }
  return out;
}

export function addFocusPreset(list, preset, now = Date.now()) {
  const p = normalizeFocusTimerPreset({ ...preset, id: `fp_${now}` });
  return p ? [...list, p] : list;
}

export function deleteFocusPreset(list, id) {
  return list.filter((p) => p.id !== id);
}

// React binding: [customPresets, setCustomPresets, loaded, readFailed, writesPaused].
export function useFocusPresets() {
  return useSyncedSetting("focusPresets", { init: [], validate: isSyncedSettingArray, normalize: normalizeFocusPresets });
}
