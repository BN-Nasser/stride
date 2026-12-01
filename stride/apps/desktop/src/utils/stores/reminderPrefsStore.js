// Item 1 (T10/T11/Y12): device-local reminder prefs. Holds the persisted
// snooze map (alertKey -> untilMs) and the constant-nag quiet hours.
// Key uses the stride_local_ prefix so it stays out of sync, extras,
// selective sync and backups (same rule as addBarPrefsStore.js).
import {
  DEFAULT_REMINDER_QUIET_HOURS,
  normalizeReminderQuietHours,
  normalizeReminderSnoozeMap,
  withReminderSnooze,
} from "@stride/shared";

export const REMINDER_PREFS_KEY = "stride_local_reminder_prefs_v1";

export function normalizeReminderPrefs(raw) {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  return {
    snooze: normalizeReminderSnoozeMap(src.snooze),
    quiet: normalizeReminderQuietHours(src.quiet || DEFAULT_REMINDER_QUIET_HOURS),
  };
}

export function readReminderPrefs() {
  try {
    const raw = window.localStorage.getItem(REMINDER_PREFS_KEY);
    return normalizeReminderPrefs(raw ? JSON.parse(raw) : null);
  } catch {
    return normalizeReminderPrefs(null);
  }
}

export function writeReminderPrefs(prefs) {
  const clean = normalizeReminderPrefs(prefs);
  try { window.localStorage.setItem(REMINDER_PREFS_KEY, JSON.stringify(clean)); } catch { /* storage full/blocked */ }
  return clean;
}

export function snoozeAlertInPrefs(prefs, key, untilMs, nowMs) {
  const clean = normalizeReminderPrefs(prefs);
  return { ...clean, snooze: withReminderSnooze(clean.snooze, key, untilMs, nowMs) };
}

export function setQuietHoursInPrefs(prefs, quiet) {
  const clean = normalizeReminderPrefs(prefs);
  return { ...clean, quiet: normalizeReminderQuietHours(quiet) };
}
