// Pure helpers for Pomodoro history, shaped like the desktop's "focusRecords" / "focusDailyLog" extras so both apps
// can sync the same cloud document. No React Native imports here, so it can be checked with plain node.
//
// Desktop record: { id, mode: "work" | "stopwatch", label, startedAt (ms), durationSec, note }, newest first, max 200.
// Desktop daily log: { "YYYY-MM-DD" (UTC date, as desktop writes it): seconds }.
// Unknown fields on records and unknown days in the log are never rewritten or dropped.

export type PomoRecord = {
  id: string;
  mode: string;
  label: string;
  startedAt: number;
  durationSec: number;
  note: string;
  [k: string]: unknown;
};

export const MAX_RECORDS = 200;

const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v);

/** The cloud value can be malformed; render only entries that look like records, but keep the original list untouched. */
export function readableRecords(v: unknown): PomoRecord[] {
  if (!Array.isArray(v)) return [];
  return v.filter((r) => isObj(r) && typeof r.mode === "string" && Number.isFinite(Number(r.durationSec)) && Number.isFinite(Number(r.startedAt))) as PomoRecord[];
}

export function utcDayKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function makeRecord(kind: "work" | "stopwatch", endedAt: number, secs: number, label: string): PomoRecord {
  const suffix = kind === "work" ? "m" : "s";
  return { id: `pomo_${endedAt}_${suffix}`, mode: kind, label, startedAt: endedAt - secs * 1000, durationSec: secs, note: "" };
}

/** Adds a record at the front (newest first, capped). Returns the same list and added=false when the id already exists. */
export function addRecord(list: unknown, rec: PomoRecord): { list: unknown[]; added: boolean } {
  const cur = Array.isArray(list) ? list : [];
  if (cur.some((r) => isObj(r) && r.id === rec.id)) return { list: cur, added: false };
  return { list: [rec, ...cur].slice(0, MAX_RECORDS), added: true };
}

export function bumpDaily(log: unknown, endedAt: number, secs: number): Record<string, unknown> {
  const cur = isObj(log) ? log : {};
  const k = utcDayKey(endedAt);
  const prev = Number(cur[k]);
  return { ...cur, [k]: (Number.isFinite(prev) ? prev : 0) + secs };
}

export type LegacyRec = { at: number; mode: string; secs: number };

/**
 * One-time migration of the old mobile-only list ({at, mode "focus"|"stopwatch", secs}, oldest first) into the
 * desktop shape. Idempotent: ids are derived from the old timestamp, and existing ids are never duplicated.
 * Existing records (including ones with unknown fields) are kept as they are.
 */
export function migrateLegacy(legacy: unknown, existing: unknown): { list: unknown[]; changed: boolean; daily: Record<string, number> } {
  const cur = Array.isArray(existing) ? existing : [];
  const daily: Record<string, number> = {};
  if (!Array.isArray(legacy)) return { list: cur, changed: false, daily };
  const ids = new Set(cur.filter(isObj).map((r) => r.id));
  const add: PomoRecord[] = [];
  for (const l of legacy) {
    if (!isObj(l)) continue;
    const at = Number(l.at);
    const secs = Number(l.secs);
    if (!Number.isFinite(at) || !Number.isFinite(secs) || secs <= 0) continue;
    const kind = l.mode === "stopwatch" ? "stopwatch" : "work";
    const rec = makeRecord(kind, at, Math.floor(secs), "Focus session");
    if (ids.has(rec.id)) continue;
    ids.add(rec.id);
    add.push(rec);
  }
  if (!add.length) return { list: cur, changed: false, daily };
  for (const r of add) {
    const k = utcDayKey(r.startedAt + r.durationSec * 1000);
    daily[k] = (daily[k] || 0) + r.durationSec;
  }
  const merged = [...cur, ...add].sort((a, b) => (Number(isObj(b) ? b.startedAt : 0) || 0) - (Number(isObj(a) ? a.startedAt : 0) || 0));
  return { list: merged.slice(0, MAX_RECORDS), changed: true, daily };
}
