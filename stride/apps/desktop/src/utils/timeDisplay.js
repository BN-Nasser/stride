// Stage 3: one clock-display path for the desktop app. Every view routes clock
// rendering through these helpers -> shared formatTimeOfDay/formatTimeDate with
// the existing synced settings.timeFormat. Storage formats (dueTime "HH:MM",
// ISO date keys) are never touched by display formatting.
import { formatTimeOfDay, formatTimeDate, parseTimeOfDay, normalizeTimeFormat } from "@stride/shared";

export const timePref = (settings) => normalizeTimeFormat(settings && settings.timeFormat);
export const timeLang = (settings) => ((settings && settings.lang) === "ar" ? "ar" : "en");

/** Minutes-of-day -> label per the user's 12/24h preference. */
export function fmtClock(minutes, settings) {
  return formatTimeOfDay(minutes, timePref(settings), timeLang(settings));
}

/** "HH:MM" stored time -> label per the user's preference (raw string back if unparsable). */
export function fmtStoredTime(hhmm, settings) {
  if (!hhmm) return "";
  const mins = parseTimeOfDay(hhmm);
  return mins == null ? String(hhmm) : formatTimeOfDay(mins, timePref(settings), timeLang(settings));
}

/** Date/timestamp -> time-of-day label per the user's preference. */
export function fmtDateTime(d, settings) {
  return formatTimeDate(d, timePref(settings), timeLang(settings));
}
