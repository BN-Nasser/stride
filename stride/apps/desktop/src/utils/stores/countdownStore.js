// Stage 7b Batch 1 (V07): countdown / important dates, device-local storage
// adapter. Device-local ONLY: excluded from sync, extras, selective sync and
// backups (not in backupKeys.js). If a synced countdown list is ever approved
// upstream, this module is the ONE file that changes.
import { useStorage } from "../../hooks/useStorage";

export const COUNTDOWNS_KEY = "stride_local_countdowns";

const TYPES = ["countdown", "holiday", "birthday", "anniversary"];
const REPEATS = ["none", "monthly", "yearly"];
const SHOW_IN_TODAY = ["never", "dayof", "3", "7", "always"];

const isDayKey = (s) =>
  typeof s === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  !Number.isNaN(new Date(`${s}T00:00:00`).getTime());

// One entry, or null when it cannot be shown safely. Unknown optional fields
// are dropped; enums fall back to the shared defaults.
export function normalizeCountdown(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  if (typeof v.id !== "string" || !v.id) return null;
  if (typeof v.title !== "string" || !v.title.trim()) return null;
  if (!isDayKey(v.date)) return null;
  const out = {
    id: v.id,
    title: v.title.trim(),
    date: v.date,
    type: TYPES.includes(v.type) ? v.type : "countdown",
    repeat: REPEATS.includes(v.repeat) ? v.repeat : "none",
  };
  if (v.countUp === true) out.countUp = true;
  if (v.includeStartDay === true) out.includeStartDay = true;
  if (v.pinned === true) out.pinned = true;
  if (v.archived === true) out.archived = true;
  if (SHOW_IN_TODAY.includes(v.showInToday)) out.showInToday = v.showInToday;
  return out;
}

export function normalizeCountdowns(v) {
  if (!Array.isArray(v)) return [];
  return v.map(normalizeCountdown).filter(Boolean);
}

// React binding: [countdowns, setCountdowns, loaded, readFailed, writesPaused].
export function useCountdowns() {
  const [raw, setRaw, ...rest] = useStorage(COUNTDOWNS_KEY, [], (v) => Array.isArray(v));
  return [normalizeCountdowns(raw), setRaw, ...rest];
}

export { TYPES as COUNTDOWN_TYPES, REPEATS as COUNTDOWN_REPEATS, SHOW_IN_TODAY as COUNTDOWN_SHOW_IN_TODAY };
