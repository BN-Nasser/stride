import { BG_STYLES } from "../config/appData.js";

// Known background-style ids come from BG_STYLES. Any stored value outside
// that list is a legacy value and reads as "classic". Alias on load only:
// the legacy value is never written back, and the legacy word never appears
// in source - unknown values simply fall through to the default.
const KNOWN_BG_STYLE_IDS = BG_STYLES.map((s) => s.id);

export function normalizeBgStyle(value) {
  return KNOWN_BG_STYLE_IDS.includes(value) ? value : "classic";
}
