/**
 * Z42: journal (daily diary) logic. One entry per local day. Pure logic; the stored shape is a plain array
 * so it can be added to backups and sync after the sync gate closes (a new stored field is NOT added by this file).
 */
export interface JournalEntry {
  /** local day key YYYY-MM-DD, also the id */
  date: string;
  text: string;
  mood?: 1 | 2 | 3 | 4 | 5;
  createdAt: number;
  updatedAt: number;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export function isDay(s: string): boolean {
  if (!DATE_RE.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

export function shiftDay(day: string, delta: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + delta));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}-${String(t.getUTCDate()).padStart(2, "0")}`;
}

export function getEntry(entries: JournalEntry[], day: string): JournalEntry | undefined {
  return (entries || []).find((e) => e.date === day);
}

/** Creates or updates the entry for a day. An entry with empty text and no mood is removed, so no blank days pile up. */
export function upsertEntry(entries: JournalEntry[], day: string, patch: { text?: string; mood?: JournalEntry["mood"] | null }, now: number): JournalEntry[] {
  if (!isDay(day)) throw new Error("Invalid day");
  const list = (entries || []).filter((e) => e.date !== day);
  const old = getEntry(entries, day);
  const text = patch.text !== undefined ? patch.text : old?.text ?? "";
  const mood = patch.mood === null ? undefined : patch.mood !== undefined ? patch.mood : old?.mood;
  if (!text.trim() && !mood) return list.sort((a, b) => (a.date < b.date ? 1 : -1));
  const next: JournalEntry = { date: day, text, mood, createdAt: old?.createdAt ?? now, updatedAt: now };
  return [...list, next].sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function entriesForMonth(entries: JournalEntry[], ym: string): JournalEntry[] {
  return (entries || []).filter((e) => e.date.startsWith(ym + "-")).sort((a, b) => (a.date < b.date ? -1 : 1));
}

/** Current streak of consecutive written days ending today, or ending yesterday if today is still empty. */
export function currentStreak(entries: JournalEntry[], today: string): number {
  const days = new Set((entries || []).filter((e) => e.text.trim()).map((e) => e.date));
  let cur = days.has(today) ? today : shiftDay(today, -1);
  let n = 0;
  while (days.has(cur)) {
    n += 1;
    cur = shiftDay(cur, -1);
  }
  return n;
}

function norm(s: string): string {
  return String(s ?? "").normalize("NFKD").replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[\u0622\u0623\u0625]/g, "\u0627").toLowerCase();
}

export function searchEntries(entries: JournalEntry[], q: string): JournalEntry[] {
  const k = norm(q).trim();
  if (!k) return [];
  return (entries || []).filter((e) => norm(e.text).includes(k)).sort((a, b) => (a.date < b.date ? 1 : -1));
}

/** The day's digest used to show links under an entry: tasks, habit ticks and notes of that local day. */
export function dayDigest(
  day: string,
  src: {
    tasks: { id: string; title: string; done: boolean; completedOn?: string | null; dueDate?: string }[];
    habitDays: Record<string, Record<string, boolean>>; // habitId -> day -> done
    notes: { id: string; title?: string; updatedAt?: number }[];
    dayOfMs: (ms: number) => string; // local day of a timestamp, supplied by the host
  }
) {
  return {
    completed: src.tasks.filter((t) => t.done && t.completedOn === day).map((t) => ({ id: t.id, title: t.title })),
    due: src.tasks.filter((t) => !t.done && t.dueDate === day).map((t) => ({ id: t.id, title: t.title })),
    habitsDone: Object.keys(src.habitDays || {}).filter((h) => src.habitDays[h]?.[day]),
    notesTouched: src.notes.filter((n) => n.updatedAt && src.dayOfMs(n.updatedAt) === day).map((n) => ({ id: n.id, title: n.title || "" })),
  };
}
