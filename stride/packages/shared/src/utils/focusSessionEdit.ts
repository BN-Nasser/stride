/**
 * Edit a finished focus session: change its note, add extra time, or set a new duration.
 * Keeps totalFocusSecs and the daily log in step with focusRecords (the log key is the day the session ended,
 * so a longer session can move its seconds to the next day). Pure; builds on FocusState from focusRecords.
 */
import { FOCUS_MANUAL_MAX_MIN, focusRecordLogKey } from "./focusRecords";
import type { FocusRec, FocusState } from "./focusRecords";

export const FOCUS_NOTE_MAX = 500;
const secsOf = (r: FocusRec): number => Math.max(0, Math.floor(Number(r?.durationSec) || 0));

export function cleanNote(v: unknown): string {
  return typeof v === "string" ? v.replace(/\r\n?/g, "\n").trim().slice(0, FOCUS_NOTE_MAX) : "";
}

/** Set or clear the note of one record. Seconds and logs are untouched. */
export function setFocusNote(s: FocusState, id: string, note: unknown): FocusState {
  if (!(s.records || []).some((r) => r.id === id)) return s;
  const n = cleanNote(note);
  return { ...s, records: s.records.map((r) => (r.id === id ? { ...r, note: n } : r)) };
}

export type DurationError = "missing" | "duration";
/**
 * Give a record a new duration in minutes (1..FOCUS_MANUAL_MAX_MIN, whole minutes).
 * The old seconds leave the old log day, the new seconds go to the new log day, and the total changes by the difference.
 */
export function setFocusDuration(s: FocusState, id: string, minutes: number): { ok: true; state: FocusState; deltaSec: number } | { ok: false; error: DurationError } {
  const rec = (s.records || []).find((r) => r.id === id);
  if (!rec) return { ok: false, error: "missing" };
  const m = Math.round(Number(minutes));
  if (!Number.isFinite(m) || m < 1 || m > FOCUS_MANUAL_MAX_MIN) return { ok: false, error: "duration" };
  const next: FocusRec = { ...rec, durationSec: m * 60 };
  const oldSec = secsOf(rec);
  const newSec = m * 60;
  const log: Record<string, number> = { ...(s.dailyLog || {}) };
  const oldKey = focusRecordLogKey(rec);
  if (oldKey in log) {
    const v = Math.max(0, (Number(log[oldKey]) || 0) - oldSec);
    if (v > 0) log[oldKey] = v; else delete log[oldKey];
  }
  const newKey = focusRecordLogKey(next);
  log[newKey] = Math.max(0, Number(log[newKey]) || 0) + newSec;
  const total = Math.max(0, Math.floor(Number(s.totalFocusSecs) || 0) - oldSec) + newSec;
  return { ok: true, deltaSec: newSec - oldSec, state: { records: s.records.map((r) => (r.id === id ? next : r)), totalFocusSecs: total, dailyLog: log } };
}

/** Add extra minutes to a record (negative takes time off). The result must stay within 1..FOCUS_MANUAL_MAX_MIN. */
export function addFocusMinutes(s: FocusState, id: string, extraMinutes: number): ReturnType<typeof setFocusDuration> {
  const rec = (s.records || []).find((r) => r.id === id);
  if (!rec) return { ok: false, error: "missing" };
  const add = Math.round(Number(extraMinutes));
  if (!Number.isFinite(add)) return { ok: false, error: "duration" };
  return setFocusDuration(s, id, Math.round(secsOf(rec) / 60) + add);
}
