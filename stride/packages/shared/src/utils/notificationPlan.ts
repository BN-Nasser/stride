/** Pure notification plan for mobile LOCAL notifications. No clock, no I/O, no new stored fields: input is tasks + MobileSettings (mobileSettings.ts) + injected now and timezone.
 *  Output is the list of notifications that should be scheduled (stable id, fire time, EN and AR text), capped at 64 (iOS limit, soonest first), and a diff helper (previous plan vs new plan).
 *  Kinds planned: taskReminder, dueToday, overdue, habit, course, digest. focusEnd is NOT planned: it fires at runtime when a focus session ends, using shouldNotify(settings, "focusEnd", now) (it ignores quiet hours).
 *  Task reminder codes follow desktop useTaskReminders.js: "at_time", "15m", "60m", "1d" (also the long names before15, before60, beforeDay); sources: task.reminder and task.reminderList.
 *  The desktop "constant reminder" (every 10 minutes) is NOT planned: it would eat the 64 slots. */
import { type MobileSettings, type NotifKind, isQuietTime, minutesNow, timeToMinutes, todayKeyIn, addDaysKey } from './mobileSettings';

export const MAX_SCHEDULED = 64;
export type PlanKind = Exclude<NotifKind, 'focusEnd'>;
export interface PlanTask { id: string; title: string; dueDate?: string | null; dueTime?: string | null; done?: boolean; status?: string; reminder?: string; reminderList?: string[]; location?: string }
export interface PlanHabit { id: string; name?: string; nameEn?: string; nameAr?: string; archived?: boolean }
export interface PlanCourse { id: string; name: string; nameAr?: string; remaining: number }
export interface Bilingual { en: string; ar: string }
export interface PlannedNotification { id: string; kind: PlanKind; fireAt: number; title: Bilingual; body: Bilingual; sig: string; data: { kind: PlanKind; day: string; taskId?: string; habitId?: string; courseId?: string } }
export interface PlanInput {
  tasks: readonly PlanTask[]; settings: MobileSettings; nowMs: number;
  habits?: readonly PlanHabit[]; courses?: readonly PlanCourse[];
  /** Has this habit been done on this day key? Injected (habit history lives elsewhere). Default: not done. */
  habitDone?: (habitId: string, day: string) => boolean;
}
export interface PlanOptions {
  horizonDays?: number; maxItems?: number;
  /** "HH:MM" local times for notifications that have no time of their own (ASSUMED defaults, not stored settings). */
  dateOnlyTime?: string; dueTodayTime?: string; overdueTime?: string; habitTime?: string; courseTime?: string;
  /** Quiet hours: "shift" moves a notification to the end of the quiet window (default), "drop" removes it. A shifted task reminder that would land after its due moment is dropped. */
  quietPolicy?: 'shift' | 'drop';
}
export const DEFAULT_PLAN_OPTIONS: Required<PlanOptions> = { horizonDays: 14, maxItems: MAX_SCHEDULED, dateOnlyTime: '09:00', dueTodayTime: '08:30', overdueTime: '09:00', habitTime: '20:00', courseTime: '18:00', quietPolicy: 'shift' };

/* ---------- time zone math (no libraries) ---------- */
function offsetMs(ms: number, tz: string | null): number {
  if (!tz) return -new Date(ms).getTimezoneOffset() * 60000;
  const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(ms));
  const g = (t: string) => Number(p.find((x) => x.type === t)!.value);
  return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute'), g('second')) - Math.floor(ms / 1000) * 1000;
}
/** Epoch ms of a wall-clock time (day key + minutes since midnight) in `tz` (device zone when null). A time that does not exist (spring-forward gap) moves forward by the gap (02:30 becomes 03:30); a repeated time (fall back) uses the first occurrence. */
export function zonedToEpoch(dayKey: string, minutes: number, tz: string | null): number {
  const [y, m, d] = dayKey.split('-').map(Number), guess = Date.UTC(y, m - 1, d, Math.floor(minutes / 60), minutes % 60);
  if (!tz) return new Date(y, m - 1, d, Math.floor(minutes / 60), minutes % 60).getTime();
  const offsets = new Set([offsetMs(guess - 86400000, tz), offsetMs(guess, tz), offsetMs(guess + 86400000, tz)]);
  const candidates = [...offsets].map((off) => guess - off);
  const exact = candidates.filter((t) => t + offsetMs(t, tz) === guess);
  return exact.length ? Math.min(...exact) : Math.max(...candidates);
}
const OFFSETS: Record<string, number> = { at_time: 0, '0': 0, '15m': 15, before15: 15, '60m': 60, before60: 60, '1d': 1440, beforeDay: 1440 };
export const reminderOffsetMinutes = (code: string): number | null => (Object.prototype.hasOwnProperty.call(OFFSETS, code) ? OFFSETS[code] : null);
const isOpen = (t: PlanTask) => (t.status || (t.done ? 'done' : 'open')) === 'open';
const validDay = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
const validTime = (s: unknown): s is string => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const clip = (s: string, n = 80) => (s.length > n ? s.slice(0, n - 1) + '\u2026' : s);
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const arNum = (n: number): string => String(n).replace(/\d/g, (c) => AR_DIGITS[Number(c)]);
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const mk = (id: string, kind: PlanKind, fireAt: number, title: Bilingual, body: Bilingual, data: PlannedNotification['data']): PlannedNotification => ({ id, kind, fireAt, title, body, data, sig: hash(JSON.stringify([fireAt, title, body, data])) });

/** Is this kind switched on (master + per-kind toggle)? Same rule as shouldNotify without the quiet-hours part, which the plan applies per fire time. */
export function kindEnabled(s: MobileSettings, kind: PlanKind): boolean {
  const n = s.notifications; if (!n.enabled) return false;
  return { taskReminder: n.taskReminders, dueToday: n.dueToday, overdue: n.overdue, habit: n.habits, course: n.courses, digest: n.dailyDigest }[kind];
}
const KIND_RANK: Record<PlanKind, number> = { taskReminder: 0, dueToday: 1, overdue: 2, digest: 3, habit: 4, course: 5 };

export function buildPlan(inp: PlanInput, opts: PlanOptions = {}): PlannedNotification[] {
  const o = { ...DEFAULT_PLAN_OPTIONS, ...opts }, s = inp.settings, tz = s.datetime.timezone, now = inp.nowMs;
  const limit = Number.isFinite(o.maxItems) ? Math.min(MAX_SCHEDULED, Math.max(0, Math.floor(o.maxItems))) : MAX_SCHEDULED;
  if (!s.notifications.enabled || !Number.isFinite(now) || !limit) return [];
  const today = todayKeyIn(now, tz), days = Array.from({ length: Number.isFinite(o.horizonDays) ? Math.max(1, Math.min(60, Math.floor(o.horizonDays))) : 14 }, (_, i) => addDaysKey(today, i));
  const timeMin = (v: string, fb: string) => timeToMinutes(validTime(v) ? v : fb);
  const horizonEnd = zonedToEpoch(addDaysKey(days[days.length - 1], 1), 0, tz);
  const out: PlannedNotification[] = [];
  const at = (day: string, minutes: number) => zonedToEpoch(day, minutes, tz);
  /** Apply quiet hours to a fire time. Returns the final time or null when dropped. */
  const quiet = (fireAt: number, notAfter?: number): number | null => {
    const n = s.notifications; if (!isQuietTime(n, minutesNow(fireAt, tz))) return fireAt;
    if (o.quietPolicy === 'drop') return null;
    const endMin = timeToMinutes(n.quietEnd), day = todayKeyIn(fireAt, tz);
    let t = at(day, endMin); if (t < fireAt) t = at(addDaysKey(day, 1), endMin);
    return notAfter !== undefined && t > notAfter ? null : t;
  };
  const push = (n: PlannedNotification | null, notAfter?: number) => { if (!n) return; const t = quiet(n.fireAt, notAfter); if (t === null || t <= now || t >= horizonEnd) return; const body = t !== n.fireAt && n.kind === 'taskReminder' ? { en: `Task due ${n.data.day}`, ar: `مهمة مستحقة ${n.data.day}` } : n.body; out.push(t === n.fireAt ? n : mk(n.id, n.kind, t, n.title, body, n.data)); };
  const openTasks = inp.tasks.filter((t) => isOpen(t) && validDay(t.dueDate)).slice().sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

  if (kindEnabled(s, 'taskReminder')) for (const t of openTasks) {
    const offsets = Array.from(new Set([...(t.reminderList || []), t.reminder || ''].map(reminderOffsetMinutes).filter((n): n is number => n !== null)));
    const dueMin = validTime(t.dueTime) ? timeToMinutes(t.dueTime) : timeMin(o.dateOnlyTime, '09:00'), dueAt = at(t.dueDate as string, dueMin);
    for (const off of offsets) {
      // a date-only task has no clock time: relative offsets (15m, 60m) make no sense, only "at_time" and "1d" are kept
      if (!validTime(t.dueTime) && (off === 15 || off === 60)) continue;
      const fireAt = dueAt - off * 60000, when = off === 0 ? { en: 'now', ar: 'الآن' } : off === 15 ? { en: 'in 15 min', ar: 'بعد ١٥ دقيقة' } : off === 60 ? { en: 'in 1 hour', ar: 'بعد ساعة' } : { en: 'tomorrow', ar: 'غدًا' };
      const detail = [t.dueTime || '', t.location || ''].filter(Boolean).join(' \u2022 ');
      push(mk(`task:${t.id}:${t.dueDate}:${t.dueTime || ''}:${off}`, 'taskReminder', fireAt, { en: clip(t.title), ar: clip(t.title) }, { en: `Due ${when.en}${detail ? ' \u2022 ' + detail : ''}`, ar: `الموعد ${when.ar}${detail ? ' \u2022 ' + detail : ''}` }, { kind: 'taskReminder', day: t.dueDate as string, taskId: t.id }), dueAt);
    }
  }
  const dueOn = (day: string) => openTasks.filter((t) => t.dueDate === day);
  const overdueAt = (day: string) => openTasks.filter((t) => (t.dueDate as string) < day);
  const list = (ts: readonly PlanTask[]) => ts.slice(0, 3).map((t) => clip(t.title, 40)).join(', ') + (ts.length > 3 ? ` +${ts.length - 3}` : '');
  const listAr = (ts: readonly PlanTask[]) => ts.slice(0, 3).map((t) => clip(t.title, 40)).join('، ') + (ts.length > 3 ? ` +${arNum(ts.length - 3)}` : '');
  if (kindEnabled(s, 'dueToday')) for (const day of days) { const ts = dueOn(day); if (!ts.length) continue;
    push(mk(`dueToday:${day}`, 'dueToday', at(day, timeMin(o.dueTodayTime, '08:30')), { en: ts.length === 1 ? '1 task due today' : `${ts.length} tasks due today`, ar: ts.length === 1 ? 'مهمة واحدة مستحقة اليوم' : `${arNum(ts.length)} مهام مستحقة اليوم` }, { en: list(ts), ar: listAr(ts) }, { kind: 'dueToday', day })); }
  if (kindEnabled(s, 'overdue')) for (const day of days.slice(0, 3)) { const ts = overdueAt(day); if (!ts.length) continue;
    push(mk(`overdue:${day}`, 'overdue', at(day, timeMin(o.overdueTime, '09:00')), { en: ts.length === 1 ? '1 overdue task' : `${ts.length} overdue tasks`, ar: ts.length === 1 ? 'مهمة متأخرة' : `${arNum(ts.length)} مهام متأخرة` }, { en: list(ts), ar: listAr(ts) }, { kind: 'overdue', day })); }
  if (kindEnabled(s, 'digest')) for (const day of days) { const a = dueOn(day), b = day === today ? overdueAt(day) : []; if (!a.length && !b.length) continue;
    const nm = (n: number, en: string, ar: string) => (n ? { en: `${n} ${en}`, ar: `${arNum(n)} ${ar}` } : null);
    const parts = [nm(a.length, 'due', 'مستحقة'), nm(b.length, 'overdue', 'متأخرة')].filter(Boolean) as Bilingual[];
    push(mk(`digest:${day}`, 'digest', at(day, timeMin(s.notifications.dailyDigestTime, '08:00')), { en: 'Your day', ar: 'يومك' }, { en: parts.map((p) => p.en).join(' \u2022 '), ar: parts.map((p) => p.ar).join(' \u2022 ') }, { kind: 'digest', day })); }
  if (kindEnabled(s, 'habit')) { const hs = (inp.habits || []).filter((h) => !h.archived).slice().sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0); if (hs.length) for (const day of days.slice(0, 3)) {
    const left = hs.filter((h) => !(inp.habitDone && inp.habitDone(h.id, day))); if (!left.length) continue; const nm = (h: PlanHabit, ar: boolean) => (ar ? h.nameAr || h.name || h.nameEn : h.nameEn || h.name || h.nameAr) || 'Habit';
    push(mk(`habit:${day}`, 'habit', at(day, timeMin(o.habitTime, '20:00')), { en: left.length === 1 ? 'Habit not done yet' : `${left.length} habits not done yet`, ar: left.length === 1 ? 'عادة لم تكتمل بعد' : `${arNum(left.length)} عادات لم تكتمل بعد` }, { en: left.slice(0, 3).map((h) => nm(h, false)).join(', '), ar: left.slice(0, 3).map((h) => nm(h, true)).join('، ') }, { kind: 'habit', day })); } }
  if (kindEnabled(s, 'course')) { const cs = (inp.courses || []).filter((c) => c.remaining > 0).sort((a, b) => a.id.localeCompare(b.id)); if (cs.length) days.slice(0, 3).forEach((day) => {
    const c = cs[Math.floor(Date.parse(day) / 86400000) % cs.length]; // rotates through unfinished courses, one per day
    push(mk(`course:${day}`, 'course', at(day, timeMin(o.courseTime, '18:00')), { en: 'Keep going with your course', ar: 'واصل دورتك' }, { en: `${clip(c.name, 50)}: ${c.remaining} left`, ar: `${clip(c.nameAr || c.name, 50)}: متبقي ${arNum(c.remaining)}` }, { kind: 'course', day, courseId: c.id })); }); }

  // dedupe by id (keep the earliest), order soonest first (ties: kind rank, then id), cap
  out.sort((a, b) => a.fireAt - b.fireAt || KIND_RANK[a.kind] - KIND_RANK[b.kind] || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const seen = new Set<string>(), res: PlannedNotification[] = [];
  for (const n of out) { if (seen.has(n.id)) continue; seen.add(n.id); res.push(n); if (res.length >= limit) break; }
  return res;
}
export const localize = (n: PlannedNotification, lang: 'en' | 'ar') => ({ id: n.id, fireAt: n.fireAt, title: n.title[lang], body: n.body[lang], data: n.data });

export interface PlanDiff { cancel: string[]; schedule: PlannedNotification[]; keep: string[]; changed: string[] }
/** Previous plan (or just its {id, sig} pairs, as stored by the scheduler) vs the new plan. cancel = ids to cancel (gone or changed); schedule = new or changed items to schedule; keep = unchanged ids. `changed` lists ids that appear in both cancel and schedule. */
export function diffPlans(prev: readonly { id: string; sig: string }[] | null | undefined, next: readonly PlannedNotification[]): PlanDiff {
  const p = new Map((prev || []).map((x) => [x.id, x.sig])), n = new Map(next.map((x) => [x.id, x]));
  const cancel: string[] = [], schedule: PlannedNotification[] = [], keep: string[] = [], changed: string[] = [];
  for (const [id] of p) if (!n.has(id)) cancel.push(id);
  for (const x of next) { const old = p.get(x.id); if (old === undefined) schedule.push(x); else if (old !== x.sig) { cancel.push(x.id); schedule.push(x); changed.push(x.id); } else keep.push(x.id); }
  return { cancel: cancel.sort(), schedule, keep, changed };
}
export const planIndex = (plan: readonly PlannedNotification[]): { id: string; sig: string }[] => plan.map((x) => ({ id: x.id, sig: x.sig }));
