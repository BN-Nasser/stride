/**
 * Pure helpers for editing the desktop focus records list (add by hand, filter, bulk delete).
 * Mirrors the writer in usePomodoroCore: records are newest first, capped at 200, seconds go to
 * totalFocusSecs and to focusDailyLog under the UTC date the time was tracked. Pomodoro counters are never touched here.
 */

export interface FocusRec { id: string; mode?: string; label?: string; startedAt: number; durationSec: number; note?: string }
export interface FocusState { records: FocusRec[]; totalFocusSecs: number; dailyLog: Record<string, number> }

export const FOCUS_RECORDS_CAP = 200;
export const FOCUS_MANUAL_MAX_MIN = 720;
export const FOCUS_LABEL_MAX = 60;

const secsOf = (r: FocusRec) => Math.max(0, Math.floor(Number(r?.durationSec) || 0));
const startOf = (r: FocusRec) => Number(r?.startedAt) || 0;

/** The daily-log key the writer used: the UTC date when the seconds were tracked, which is the end of the session. */
export function focusRecordLogKey(r: FocusRec): string {
  return new Date(startOf(r) + secsOf(r) * 1000).toISOString().slice(0, 10);
}

/** Local calendar day (YYYY-MM-DD) the session started. */
export function focusRecordLocalDay(r: FocusRec): string {
  const d = new Date(startOf(r));
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export interface FocusFilter { text?: string; from?: string; to?: string; minMinutes?: number }

export function focusFilter(records: FocusRec[], f: FocusFilter): FocusRec[] {
  const text = String(f?.text || "").trim().toLowerCase();
  const min = Math.max(0, Number(f?.minMinutes) || 0) * 60;
  return (records || []).filter((r) => {
    if (text && !String(r?.label || "").toLowerCase().includes(text) && !String(r?.note || "").toLowerCase().includes(text)) return false;
    if (min && secsOf(r) < min) return false;
    const day = focusRecordLocalDay(r);
    if (f?.from && day < f.from) return false;
    if (f?.to && day > f.to) return false;
    return true;
  });
}

export type FocusManualError = "label" | "date" | "duration" | "future";
export interface FocusManualInput { label: string; date: string; time: string; minutes: number }

/** Validate a hand-entered session and build the record. `now` and `newId` are passed in so this stays pure. */
export function focusManualRecord(input: FocusManualInput, now: number, newId: () => string): { ok: true; rec: FocusRec } | { ok: false; error: FocusManualError } {
  const label = String(input?.label ?? "").trim();
  if (label.length > FOCUS_LABEL_MAX) return { ok: false, error: "label" };
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(input?.date || ""));
  const tm = /^(\d{2}):(\d{2})$/.exec(String(input?.time || ""));
  if (!dm || !tm) return { ok: false, error: "date" };
  const [y, mo, d, h, mi] = [dm[1], dm[2], dm[3], tm[1], tm[2]].map(Number);
  const dt = new Date(y, mo - 1, d, h, mi, 0, 0);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d || h > 23 || mi > 59) return { ok: false, error: "date" };
  const minutes = Number(input?.minutes);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > FOCUS_MANUAL_MAX_MIN) return { ok: false, error: "duration" };
  const startedAt = dt.getTime();
  if (startedAt + minutes * 60000 > now) return { ok: false, error: "future" };
  return { ok: true, rec: { id: newId(), mode: "work", label, startedAt, durationSec: minutes * 60, note: "" } };
}

/**
 * Add one record: insert newest first, keep the cap, add the seconds to the total and the daily log.
 * If the cap pushes the new record straight out (it is older than all 200 kept), nothing changes and `kept` is false.
 */
export function focusApplyAdd(s: FocusState, rec: FocusRec): { state: FocusState; kept: boolean } {
  const list = [...(s.records || []), rec].sort((a, b) => startOf(b) - startOf(a));
  const next = list.slice(0, FOCUS_RECORDS_CAP);
  if (!next.includes(rec)) return { state: s, kept: false };
  const secs = secsOf(rec);
  const key = focusRecordLogKey(rec);
  return {
    kept: true,
    state: {
      records: next,
      totalFocusSecs: Math.max(0, Math.floor(Number(s.totalFocusSecs) || 0)) + secs,
      dailyLog: { ...(s.dailyLog || {}), [key]: Math.max(0, Number(s.dailyLog?.[key]) || 0) + secs },
    },
  };
}

/** Delete records by id: take their seconds out of the total and the daily log (never below 0, zero keys dropped). */
export function focusApplyDelete(s: FocusState, ids: Iterable<string>): { state: FocusState; removed: number; secs: number } {
  const set = new Set(ids);
  const gone = (s.records || []).filter((r) => set.has(r.id));
  if (!gone.length) return { state: s, removed: 0, secs: 0 };
  const log: Record<string, number> = { ...(s.dailyLog || {}) };
  let secs = 0;
  for (const r of gone) {
    const x = secsOf(r); secs += x;
    const k = focusRecordLogKey(r);
    if (k in log) { const v = Math.max(0, (Number(log[k]) || 0) - x); if (v > 0) log[k] = v; else delete log[k]; }
  }
  return {
    removed: gone.length, secs,
    state: {
      records: (s.records || []).filter((r) => !set.has(r.id)),
      totalFocusSecs: Math.max(0, Math.floor(Number(s.totalFocusSecs) || 0) - secs),
      dailyLog: log,
    },
  };
}
