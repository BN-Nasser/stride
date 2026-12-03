// Modules on/off and Eisenhower matrix settings. Device-local only: not synced, not in backups.
import { useMemo, useCallback } from "react";
import { useStorage } from "../../hooks/useStorage";
import { MODULE_CONFIG_STORAGE_KEY, MATRIX_PREFS_STORAGE_KEY, modulesFromStored, normalizeMatrixPrefs, toggleModule } from "@stride/shared";

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

// [config, setModuleOn(id, on), reset]. Nothing stored yet means everything is on.
export function useModuleConfig() {
  const [raw, setRaw] = useStorage(MODULE_CONFIG_STORAGE_KEY, undefined, (v) => v === undefined || isObj(v));
  const config = useMemo(() => modulesFromStored(raw), [raw]);
  const setModuleOn = useCallback((id, on) => {
    setRaw((cur) => toggleModule(modulesFromStored(cur), id, on));
  }, [setRaw]);
  const reset = useCallback(() => setRaw(undefined), [setRaw]);
  return [config, setModuleOn, reset];
}

export function useMatrixPrefs() {
  const [raw, setRaw] = useStorage(MATRIX_PREFS_STORAGE_KEY, undefined, (v) => v === undefined || isObj(v));
  const prefs = useMemo(() => normalizeMatrixPrefs(raw), [raw]);
  const setPrefs = useCallback((patch) => setRaw((cur) => normalizeMatrixPrefs({ ...normalizeMatrixPrefs(cur), ...patch })), [setRaw]);
  return [prefs, setPrefs];
}
