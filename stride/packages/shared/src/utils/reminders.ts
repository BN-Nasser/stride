/**
 * Task reminder engine logic (desktop). Pure: no clock, no I/O, no storage.
 * The host injects `nowMs`; device-local persistence (snooze map, quiet hours)
 * lives in the host (desktop: utils/stores/reminderPrefsStore.js) and passes
 * plain data in.
 *
 * Codes: "at_time", "15m", "60m", "1d" (long aliases before15 / before60 /
 * beforeDay are accepted), plus "at_end": fires once the due moment has passed
 * (the task's time has ended), which also catches reminders the app missed
 * while it was closed. Sources on a task: `reminder` (single code) and
 * `reminderList` (array of codes); both are merged and deduped.
 *
 * Constant reminder: one nag per CONSTANT_NAG_INTERVAL_MS bucket while the
 * task is open, starting CONSTANT_NAG_LEAD_MS before the due moment and
 * continuing after it until the task is done. Quiet hours skip nag buckets
 * (default 22:00 to 08:00 local; the host stores the setting device-locally).
 *
 * Snooze: a plain map of reminderAlertKey -> untilMs. Because the host
 * persists the map, snoozed alerts stay quiet across app reloads.
 */

export interface ReminderTaskState {
  id: string;
  title?: string;
  status?: string;
  done?: boolean;
  dueDate?: string | null;
  dueTime?: string | null;
  reminder?: string | null;
  reminderList?: string[] | null;
  constantReminder?: boolean;
  location?: string | null;
}

/** Offset before the due moment for each reminder code. */
export const REMINDER_CODE_OFFSETS_MS: Record<string, number> = {
  at_time: 0,
  "0": 0,
  "15m": 15 * 60000,
  before15: 15 * 60000,
  "60m": 60 * 60000,
  before60: 60 * 60000,
  "1d": 24 * 60 * 60000,
  beforeDay: 24 * 60 * 60000,
};

/** Fires once the due moment has passed (end-of-time notification). */
export const REMINDER_AT_END = "at_end";

export const CONSTANT_NAG_INTERVAL_MS = 10 * 60000;
export const CONSTANT_NAG_LEAD_MS = 24 * 60 * 60000;

export function reminderTaskIsOpen(t: ReminderTaskState): boolean {
  return (t.status || (t.done ? "done" : "open")) === "open";
}

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;
const TIME_KEY = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Local epoch ms of the due moment (dueTime, or end of day when no time is set). null when unusable. */
export function reminderDueMomentMs(t: ReminderTaskState): number | null {
  const d = typeof t.dueDate === "string" && DAY_KEY.test(t.dueDate) ? t.dueDate : null;
  if (!d) return null;
  const time = typeof t.dueTime === "string" && TIME_KEY.test(t.dueTime) ? t.dueTime : "23:59";
  const ms = new Date(`${d}T${time}:00`).getTime();
  return Number.isNaN(ms) ? null : ms;
}

/** Merged, deduped reminder codes from `reminderList` + `reminder`; "none" and unknown codes are dropped. */
export function reminderCodesForTask(t: ReminderTaskState): string[] {
  const raw = [...(Array.isArray(t.reminderList) ? t.reminderList : []), t.reminder];
  const seen = new Set<string>();
  for (const c of raw) {
    if (typeof c !== "string" || !c || c === "none") continue;
    if (c !== REMINDER_AT_END && !Object.prototype.hasOwnProperty.call(REMINDER_CODE_OFFSETS_MS, c)) continue;
    seen.add(c);
  }
  return [...seen];
}

/** [start, end] window in which `code` may fire. at_end: [dueAt, +Infinity). null when unusable. */
export function reminderWindowMs(t: ReminderTaskState, code: string): { start: number; end: number } | null {
  const dueAt = reminderDueMomentMs(t);
  if (dueAt === null) return null;
  if (code === REMINDER_AT_END) return { start: dueAt, end: Number.POSITIVE_INFINITY };
  const off = REMINDER_CODE_OFFSETS_MS[code];
  if (off === undefined) return null;
  return { start: dueAt - off, end: dueAt };
}

/** Codes whose fire window contains nowMs (open tasks with a usable due moment only). */
export function dueReminderCodesNow(t: ReminderTaskState, nowMs: number): string[] {
  if (!reminderTaskIsOpen(t) || !Number.isFinite(nowMs)) return [];
  return reminderCodesForTask(t).filter((code) => {
    const w = reminderWindowMs(t, code);
    return w !== null && nowMs >= w.start && nowMs <= w.end;
  });
}

/** Stable per-fire key, the same shape the desktop engine already used: task_date_time_code. */
export function reminderAlertKey(t: ReminderTaskState, code: string): string {
  return `${t.id}_${t.dueDate || ""}_${t.dueTime || ""}_${code}`;
}

/* ---------------- quiet hours (constant nag only) ---------------- */

export interface ReminderQuietHours {
  enabled: boolean;
  /** Minutes since midnight, local. */
  startMin: number;
  /** Minutes since midnight, local. */
  endMin: number;
}

/** Default: skip the constant nag from 22:00 to 08:00 local. */
export const DEFAULT_REMINDER_QUIET_HOURS: ReminderQuietHours = { enabled: true, startMin: 22 * 60, endMin: 8 * 60 };

const clampMin = (v: unknown, fb: number): number =>
  typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(1439, Math.round(v))) : fb;

export function normalizeReminderQuietHours(raw: unknown): ReminderQuietHours {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    enabled: typeof o.enabled === "boolean" ? o.enabled : DEFAULT_REMINDER_QUIET_HOURS.enabled,
    startMin: clampMin(o.startMin, DEFAULT_REMINDER_QUIET_HOURS.startMin),
    endMin: clampMin(o.endMin, DEFAULT_REMINDER_QUIET_HOURS.endMin),
  };
}

/** Local minutes since midnight for nowMs (host timezone). */
export function reminderMinutesOfDay(nowMs: number): number {
  const d = new Date(nowMs);
  return d.getHours() * 60 + d.getMinutes();
}

/** Is `minute` inside the quiet window? Handles overnight windows; equal start and end means never quiet. */
export function isReminderQuietMinute(minute: number, q: ReminderQuietHours): boolean {
  if (!q.enabled || q.startMin === q.endMin) return false;
  if (q.startMin < q.endMin) return minute >= q.startMin && minute < q.endMin;
  return minute >= q.startMin || minute < q.endMin;
}

/* ---------------- constant nag ---------------- */

/**
 * The 10-minute nag bucket firing now, or null. Window: from CONSTANT_NAG_LEAD_MS
 * before the due moment, with no upper bound while the task stays open. Quiet
 * hours suppress the bucket entirely (no catch-up afterwards).
 */
export function constantNagBucketNow(t: ReminderTaskState, nowMs: number, quiet?: ReminderQuietHours | null): number | null {
  if (!t.constantReminder || !reminderTaskIsOpen(t) || !Number.isFinite(nowMs)) return null;
  const dueAt = reminderDueMomentMs(t);
  if (dueAt === null || nowMs < dueAt - CONSTANT_NAG_LEAD_MS) return null;
  const q = quiet ? normalizeReminderQuietHours(quiet) : null;
  if (q && isReminderQuietMinute(reminderMinutesOfDay(nowMs), q)) return null;
  return Math.floor(nowMs / CONSTANT_NAG_INTERVAL_MS);
}

/* ---------------- snooze map (device-local, persisted by the host) ---------------- */

export type ReminderSnoozeMap = Record<string, number>;

export const REMINDER_SNOOZE_MAX = 200;

export function normalizeReminderSnoozeMap(raw: unknown): ReminderSnoozeMap {
  const out: ReminderSnoozeMap = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === "number" && Number.isFinite(v) && v > 0) out[k] = v;
  }
  return out;
}

export function reminderSnoozeActive(map: ReminderSnoozeMap, key: string, nowMs: number): boolean {
  const until = map[key];
  return typeof until === "number" && until > nowMs;
}

/** Set key -> untilMs, pruning expired entries and capping the map (oldest until first). */
export function withReminderSnooze(map: ReminderSnoozeMap, key: string, untilMs: number, nowMs: number): ReminderSnoozeMap {
  const clean = normalizeReminderSnoozeMap(map);
  for (const [k, v] of Object.entries(clean)) if (v <= nowMs) delete clean[k];
  clean[key] = untilMs;
  const keys = Object.keys(clean);
  if (keys.length > REMINDER_SNOOZE_MAX) {
    keys.sort((a, b) => clean[a] - clean[b]);
    for (const k of keys.slice(0, keys.length - REMINDER_SNOOZE_MAX)) delete clean[k];
  }
  return clean;
}

/** Snooze targets for the popup: "10m", "1h", or "tomorrow9" (next day at 09:00 local). */
export function reminderSnoozeUntilFor(option: "10m" | "1h" | "tomorrow9", nowMs: number): number {
  if (option === "10m") return nowMs + 10 * 60000;
  if (option === "1h") return nowMs + 60 * 60000;
  const d = new Date(nowMs);
  d.setDate(d.getDate() + 1);
  d.setHours(9, 0, 0, 0);
  return d.getTime();
}

/* ---------------- per-subtask reminders ---------------- */

/** Codes a subtask reminder may use (a subset of the task codes). */
export const SUBTASK_REMINDER_CODES = ["at_time", "15m", "60m", "1d"];

export interface SubtaskReminderState extends ReminderTaskState {
  parentTaskId: string;
  subtaskId: string;
  reminderChannel?: string;
  reminderSound?: string;
}

interface SubtaskReminderNode {
  id?: string;
  title?: string;
  done?: boolean;
  dueDate?: string | null;
  reminder?: string | null;
  subtasks?: SubtaskReminderNode[] | null;
}

/**
 * Reminder states for undone subtasks (any depth) of open parent tasks that have
 * their own dueDate and a reminder code. Same shape the engine already takes:
 * id is `${taskId}:${subId}`, dueDate is the subtask's, dueTime is the parent's
 * time (none = the engine's end-of-day rule). Pure; existing functions unchanged.
 */
export function subtaskReminderStates(tasks: unknown): SubtaskReminderState[] {
  const out: SubtaskReminderState[] = [];
  if (!Array.isArray(tasks)) return out;
  for (const raw of tasks) {
    const task = raw as (ReminderTaskState & { subtasks?: SubtaskReminderNode[] | null }) | null;
    if (!task || typeof task.id !== "string" || !reminderTaskIsOpen(task) || !Array.isArray(task.subtasks)) continue;
    const walk = (nodes: SubtaskReminderNode[]): void => {
      for (const n of nodes) {
        if (!n || typeof n.id !== "string") continue;
        if (!n.done && typeof n.dueDate === "string" && DAY_KEY.test(n.dueDate) && typeof n.reminder === "string" && SUBTASK_REMINDER_CODES.includes(n.reminder)) {
          out.push({
            id: `${task.id}:${n.id}`,
            parentTaskId: task.id,
            subtaskId: n.id,
            title: `${task.title || ""} > ${n.title || ""}`,
            status: "open",
            done: false,
            dueDate: n.dueDate,
            dueTime: task.dueTime || null,
            reminder: n.reminder,
            location: task.location || null,
            reminderChannel: (task as { reminderChannel?: string }).reminderChannel,
            reminderSound: (task as { reminderSound?: string }).reminderSound,
          });
        }
        if (Array.isArray(n.subtasks)) walk(n.subtasks);
      }
    };
    walk(task.subtasks);
  }
  return out;
}
