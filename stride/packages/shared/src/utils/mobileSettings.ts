// S2: typed mobile settings model: notifications, date and time (timezone, week start, weekend), smart lists. Pure logic.
import { weekendOrDefault } from './workweek';

export const MOBILE_SETTINGS_KEY = 'stride_mobile_settings_v1';
export const WEEK_START_OPTIONS = [6, 0, 1] as const; // Saturday (default), Sunday, Monday. 0 = Sunday ... 6 = Saturday
export type WeekStart = 6 | 0 | 1;
export const DEFAULT_WEEK_START: WeekStart = 6;
export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

export interface NotificationSettings {
  enabled: boolean; // master switch
  taskReminders: boolean; dueToday: boolean; overdue: boolean; habits: boolean; courses: boolean; focusEnd: boolean;
  dailyDigest: boolean; dailyDigestTime: string; // "HH:MM" 24h
  quietHours: boolean; quietStart: string; quietEnd: string;
  sound: boolean; vibrate: boolean;
}
export const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  enabled: true, taskReminders: true, dueToday: true, overdue: true, habits: true, courses: true, focusEnd: true,
  dailyDigest: false, dailyDigestTime: '08:00', quietHours: false, quietStart: '22:00', quietEnd: '07:00', sound: true, vibrate: true,
};
export interface DateTimeSettings { timezone: string | null; weekStart: WeekStart; weekend: number[]; use24h: boolean }
export const DEFAULT_DATETIME: DateTimeSettings = { timezone: null, weekStart: DEFAULT_WEEK_START, weekend: [5], use24h: false };

export const SMART_LIST_IDS = ['today', 'tomorrow', 'next7', 'overdue', 'nodate', 'high', 'completed'] as const;
export type SmartListId = (typeof SMART_LIST_IDS)[number];
export interface SmartListPref { id: SmartListId; visible: boolean }
export interface MobileSettings { notifications: NotificationSettings; datetime: DateTimeSettings; smartLists: SmartListPref[] }

const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
export function isValidTime(s: unknown): s is string { return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s); }
export function timeToMinutes(s: string): number { const [h, m] = s.split(':').map(Number); return h * 60 + m; }
export function isValidTimezone(tz: unknown): tz is string {
  if (typeof tz !== 'string' || !tz) return false;
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch { return false; }
}

export function normalizeNotifications(v: any): NotificationSettings {
  const d = DEFAULT_NOTIFICATIONS; const o = v && typeof v === 'object' ? v : {};
  return {
    enabled: bool(o.enabled, d.enabled), taskReminders: bool(o.taskReminders, d.taskReminders), dueToday: bool(o.dueToday, d.dueToday), overdue: bool(o.overdue, d.overdue),
    habits: bool(o.habits, d.habits), courses: bool(o.courses, d.courses), focusEnd: bool(o.focusEnd, d.focusEnd), dailyDigest: bool(o.dailyDigest, d.dailyDigest),
    dailyDigestTime: isValidTime(o.dailyDigestTime) ? o.dailyDigestTime : d.dailyDigestTime, quietHours: bool(o.quietHours, d.quietHours),
    quietStart: isValidTime(o.quietStart) ? o.quietStart : d.quietStart, quietEnd: isValidTime(o.quietEnd) ? o.quietEnd : d.quietEnd, sound: bool(o.sound, d.sound), vibrate: bool(o.vibrate, d.vibrate),
  };
}
export function normalizeDateTime(v: any): DateTimeSettings {
  const o = v && typeof v === 'object' ? v : {};
  return { timezone: isValidTimezone(o.timezone) ? o.timezone : null, weekStart: (WEEK_START_OPTIONS as readonly number[]).includes(o.weekStart) ? o.weekStart : DEFAULT_WEEK_START, weekend: weekendOrDefault(o.weekend), use24h: bool(o.use24h, false) };
}
export function normalizeSmartLists(v: any): SmartListPref[] {
  const seen = new Set<string>(); const out: SmartListPref[] = [];
  for (const p of Array.isArray(v) ? v : []) if (p && (SMART_LIST_IDS as readonly string[]).includes(p.id) && !seen.has(p.id)) { seen.add(p.id); out.push({ id: p.id, visible: bool(p.visible, true) }); }
  for (const id of SMART_LIST_IDS) if (!seen.has(id)) out.push({ id, visible: id !== 'completed' ? true : false });
  return out;
}
export function normalizeMobileSettings(v: any): MobileSettings { const o = v && typeof v === 'object' ? v : {}; return { notifications: normalizeNotifications(o.notifications), datetime: normalizeDateTime(o.datetime), smartLists: normalizeSmartLists(o.smartLists) }; }
export const parseMobileSettings = (raw: string | null | undefined): MobileSettings => { try { return normalizeMobileSettings(raw ? JSON.parse(raw) : null); } catch { return normalizeMobileSettings(null); } };
export const serializeMobileSettings = (s: MobileSettings): string => JSON.stringify(normalizeMobileSettings(s));

/* ---------- setters (return a new valid settings object; invalid input is ignored) ---------- */
export const setNotification = <K extends keyof NotificationSettings>(s: MobileSettings, k: K, val: NotificationSettings[K]): MobileSettings => normalizeMobileSettings({ ...s, notifications: { ...s.notifications, [k]: val } });
export const setWeekStart = (s: MobileSettings, w: number): MobileSettings => normalizeMobileSettings({ ...s, datetime: { ...s.datetime, weekStart: w } });
export const setTimezone = (s: MobileSettings, tz: string | null): MobileSettings => normalizeMobileSettings({ ...s, datetime: { ...s.datetime, timezone: tz } });
/** Weekend days are a set of 0..6; at least one work day must remain. */
export function toggleWeekendDay(s: MobileSettings, dow: number): MobileSettings {
  if (!Number.isInteger(dow) || dow < 0 || dow > 6) return s;
  const cur = new Set(s.datetime.weekend); cur.has(dow) ? cur.delete(dow) : cur.add(dow);
  if (cur.size > 6) return s; return normalizeMobileSettings({ ...s, datetime: { ...s.datetime, weekend: [...cur].sort() } });
}
export function moveSmartList(s: MobileSettings, id: SmartListId, dir: -1 | 1): MobileSettings {
  const a = [...s.smartLists]; const i = a.findIndex((x) => x.id === id); const j = i + dir; if (i < 0 || j < 0 || j >= a.length) return s;
  [a[i], a[j]] = [a[j], a[i]]; return { ...s, smartLists: a };
}
export const toggleSmartList = (s: MobileSettings, id: SmartListId): MobileSettings => ({ ...s, smartLists: s.smartLists.map((x) => (x.id === id ? { ...x, visible: !x.visible } : x)) });

/* ---------- derived behaviour ---------- */
/** Minutes since midnight in the chosen timezone (device zone when null). */
export function minutesNow(nowMs: number, tz: string | null): number {
  const parts = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', ...(tz ? { timeZone: tz } : {}) }).formatToParts(new Date(nowMs));
  return Number(parts.find((p) => p.type === 'hour')!.value) * 60 + Number(parts.find((p) => p.type === 'minute')!.value);
}
/** Quiet hours wrap past midnight (22:00 to 07:00). Start equal to end means no quiet window. */
export function isQuietTime(n: NotificationSettings, minutes: number): boolean {
  if (!n.enabled || !n.quietHours) return false;
  const a = timeToMinutes(n.quietStart), b = timeToMinutes(n.quietEnd); if (a === b) return false;
  return a < b ? minutes >= a && minutes < b : minutes >= a || minutes < b;
}
export type NotifKind = 'taskReminder' | 'dueToday' | 'overdue' | 'habit' | 'course' | 'focusEnd' | 'digest';
/** Should this notification be delivered now? Focus-end ignores quiet hours (user is actively in a session). */
export function shouldNotify(s: MobileSettings, kind: NotifKind, nowMs: number): boolean {
  const n = s.notifications; if (!n.enabled) return false;
  const on = { taskReminder: n.taskReminders, dueToday: n.dueToday, overdue: n.overdue, habit: n.habits, course: n.courses, focusEnd: n.focusEnd, digest: n.dailyDigest }[kind];
  if (!on) return false; if (kind === 'focusEnd') return true;
  return !isQuietTime(n, minutesNow(nowMs, s.datetime.timezone));
}
/** Start of the week (YYYY-MM-DD) containing dateKey for the chosen week start. */
export function weekStartKey(dateKey: string, weekStart: number): string {
  const [y, m, d] = dateKey.split('-').map(Number); const dt = new Date(Date.UTC(y, m - 1, d)); const diff = (dt.getUTCDay() - weekStart + 7) % 7; dt.setUTCDate(dt.getUTCDate() - diff);
  return dt.toISOString().slice(0, 10);
}
export function weekdayOrder(weekStart: number): number[] { return Array.from({ length: 7 }, (_, i) => (weekStart + i) % 7); }
/** Today's date key in the chosen timezone. */
export function todayKeyIn(nowMs: number, tz: string | null): string {
  const p = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', ...(tz ? { timeZone: tz } : {}) }).formatToParts(new Date(nowMs));
  return `${p.find((x) => x.type === 'year')!.value}-${p.find((x) => x.type === 'month')!.value}-${p.find((x) => x.type === 'day')!.value}`;
}
export function addDaysKey(key: string, n: number): string { const [y, m, d] = key.split('-').map(Number); const dt = new Date(Date.UTC(y, m - 1, d + n)); return dt.toISOString().slice(0, 10); }

export interface SmartTask { done?: boolean; dueDate?: string | null; priority?: string | null }
export function matchesSmartList(t: SmartTask, id: SmartListId, todayKey: string): boolean {
  const due = t.dueDate || ''; const open = !t.done;
  switch (id) {
    case 'today': return open && due === todayKey;
    case 'tomorrow': return open && due === addDaysKey(todayKey, 1);
    case 'next7': return open && due > todayKey && due <= addDaysKey(todayKey, 7);
    case 'overdue': return open && !!due && due < todayKey;
    case 'nodate': return open && !due;
    case 'high': return open && (t.priority === 'high' || t.priority === 'urgent');
    default: return !!t.done;
  }
}
/** Visible smart lists in the user's order with counts. */
export function smartListCounts(s: MobileSettings, tasks: SmartTask[], todayKey: string): { id: SmartListId; count: number }[] {
  return s.smartLists.filter((p) => p.visible).map((p) => ({ id: p.id, count: tasks.filter((t) => matchesSmartList(t, p.id, todayKey)).length }));
}
