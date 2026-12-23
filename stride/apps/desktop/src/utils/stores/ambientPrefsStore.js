// F06: focus sounds preference. Device-local only - which sound and how loud is a
// property of this machine, not of the account, so it is not synced or backed up.
import { useStorage } from "../../hooks/useStorage";
import { AMBIENT_PREFS_DEFAULT, normalizeAmbientPrefs } from "@stride/shared";

export const AMBIENT_PREFS_KEY = "stride_local_ambient_prefs";

export const isValidAmbientPrefs = (v) => !!v && typeof v === "object" && !Array.isArray(v);

// React binding: [prefs, setPrefs, loaded, readFailed, writesPaused].
export function useAmbientPrefs() {
  const [raw, setRaw, loaded, readFailed, writesPaused] = useStorage(AMBIENT_PREFS_KEY, AMBIENT_PREFS_DEFAULT, isValidAmbientPrefs);
  const setPrefs = (next) => setRaw((cur) => normalizeAmbientPrefs(typeof next === "function" ? next(normalizeAmbientPrefs(cur)) : next));
  return [normalizeAmbientPrefs(raw), setPrefs, loaded, readFailed, writesPaused];
}
