/**
 * Repeat model for tasks. Pure functions, no dependencies, no clock access (callers pass dates).
 * Dates are local calendar dates as "YYYY-MM-DD" strings, the same shape as StrideTask.dueDate.
 *
 * Backward compatibility: StrideTask.repeat stays the legacy string ("none" | "daily" | "weekdays" | "weekly" | "monthly").
 * A rule that a legacy value can express exactly is stored ONLY as that string, so older clients keep working unchanged.
 * Any other rule is stored in the new optional field StrideTask.repeatRule (a RepeatRule object) and `repeat` is "none",
 * so an older client that does not know the field neither repeats it wrongly nor spawns a same-day copy.
 * (Not verified: whether older clients keep an unknown task field when they re-save the task.)
 */
import { DEFAULT_WEEK_START } from "./weekStart";

export type RepeatFreq = "daily" | "weekly" | "monthly" | "yearly";
/** 0 = Sunday ... 6 = Saturday (same as Date.getDay). */
export type WeekdayNum = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface RepeatRule {
  freq: RepeatFreq;
  /** Every N days / weeks / months / years. Integer >= 1. */
  interval: number;
  /** "due": the next date is computed from the due date. "completion": from the day the task was completed. Default "due". */
  mode?: "due" | "completion";
  /** weekly: the weekdays to repeat on. Default: the weekday of the base date. */
  byWeekday?: WeekdayNum[];
  /** monthly: day of month 1..31, or -1 for the last day. Short months use their last day. Default: day of the base date. */
  byMonthDay?: number;
  /** monthly: nth weekday of the month (n 1..4, or -1 for last), e.g. the 2nd Tuesday. Takes precedence over byMonthDay. */
  byNthWeekday?: { n: number; weekday: WeekdayNum };
  /** Last allowed date (inclusive). */
  until?: string;
  /** Number of further occurrences that may still be created after the current one. 0 = this is the last one. */
  remaining?: number;
}

export interface RepeatOptions {
  /** First day of the week for "every N weeks" alignment. 0 = Sunday ... 6 = Saturday. Default 1 (Monday). */
  weekStart?: WeekdayNum;
}

// ---------- date helpers (UTC arithmetic on y/m/d, so DST never shifts a date) ----------

const KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isDateKey(s: unknown): s is string {
  if (typeof s !== "string") return false;
  const m = KEY_RE.exec(s);
  if (!m) return false;
  const y = +m[1], mo = +m[2], d = +m[3];
  return mo >= 1 && mo <= 12 && d >= 1 && d <= daysInMonth(y, mo);
}

export function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function toKey(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function parseKey(k: string): { y: number; m: number; d: number } {
  const m = KEY_RE.exec(k)!;
  return { y: +m[1], m: +m[2], d: +m[3] };
}

function dayNumber(k: string): number {
  const { y, m, d } = parseKey(k);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

function fromDayNumber(n: number): string {
  const dt = new Date(n * 86400000);
  return toKey(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function addDays(k: string, n: number): string {
  return fromDayNumber(dayNumber(k) + n);
}

export function weekdayOf(k: string): WeekdayNum {
  return (((dayNumber(k) + 4) % 7 + 7) % 7) as WeekdayNum; // 1970-01-01 was a Thursday (4)
}

/** Add whole months; a day that does not exist in the target month becomes that month's last day (Jan 31 + 1 month = Feb 28/29). */
export function addMonthsClamped(k: string, n: number): string {
  const { y, m, d } = parseKey(k);
  const idx = y * 12 + (m - 1) + n;
  const ny = Math.floor(idx / 12), nm = (idx % 12 + 12) % 12 + 1;
  return toKey(ny, nm, Math.min(d, daysInMonth(ny, nm)));
}

// ---------- normalisation and legacy mapping ----------

const LEGACY = ["none", "daily", "weekdays", "weekly", "monthly"] as const;

function sortedUniqueWeekdays(a: unknown): WeekdayNum[] | undefined {
  if (!Array.isArray(a)) return undefined;
  const set = new Set<number>();
  for (const v of a) if (Number.isInteger(v) && v >= 0 && v <= 6) set.add(v as number);
  return set.size ? (Array.from(set).sort((x, y) => x - y) as WeekdayNum[]) : undefined;
}

/** Returns a clean rule or null when the input is not a usable rule. Never throws. */
export function normalizeRule(input: unknown): RepeatRule | null {
  if (!input || typeof input !== "object") return null;
  const r = input as Record<string, unknown>;
  if (r.freq !== "daily" && r.freq !== "weekly" && r.freq !== "monthly" && r.freq !== "yearly") return null;
  const interval = Number.isInteger(r.interval) && (r.interval as number) >= 1 ? (r.interval as number) : 1;
  const out: RepeatRule = { freq: r.freq, interval };
  if (interval > 1000) return null;
  if (r.mode === "completion") out.mode = "completion";
  if (r.freq === "weekly") {
    const w = sortedUniqueWeekdays(r.byWeekday);
    if (w) out.byWeekday = w;
  }
  if (r.freq === "monthly") {
    const nw = r.byNthWeekday as { n?: unknown; weekday?: unknown } | undefined;
    if (nw && typeof nw === "object" && Number.isInteger(nw.weekday) && (nw.weekday as number) >= 0 && (nw.weekday as number) <= 6 && Number.isInteger(nw.n) && ((nw.n as number) === -1 || ((nw.n as number) >= 1 && (nw.n as number) <= 4))) {
      out.byNthWeekday = { n: nw.n as number, weekday: nw.weekday as WeekdayNum };
    } else if (Number.isInteger(r.byMonthDay) && ((r.byMonthDay as number) === -1 || ((r.byMonthDay as number) >= 1 && (r.byMonthDay as number) <= 31))) {
      out.byMonthDay = r.byMonthDay as number;
    }
  }
  if (isDateKey(r.until)) out.until = r.until;
  if (Number.isInteger(r.remaining) && (r.remaining as number) >= 0) out.remaining = r.remaining as number;
  return out;
}

/**
 * Next date for a legacy repeat string ("daily" | "weekdays" | "weekly" | "monthly"). Anything else returns the date
 * unchanged, the same contract the old desktop helper had. "weekdays" skips Friday only: the work week here runs
 * Saturday to Thursday. Month arithmetic clamps, so 31 January + 1 month is 28 February, not 3 March. Pure.
 */
export function nextLegacyRepeatDate(dateKey: string, repeat: unknown): string {
  if (!isDateKey(dateKey)) return dateKey;
  if (repeat === "daily") return addDays(dateKey, 1);
  if (repeat === "weekly") return addDays(dateKey, 7);
  if (repeat === "monthly") return addMonthsClamped(dateKey, 1);
  if (repeat === "weekdays") {
    let next = addDays(dateKey, 1);
    let guard = 0;
    while (weekdayOf(next) === 5 && guard++ < 7) next = addDays(next, 1);
    return next;
  }
  return dateKey;
}

/** Legacy string to rule. "none", unknown and non-string values give null. */
export function legacyToRule(repeat: unknown): RepeatRule | null {
  switch (repeat) {
    case "daily": return { freq: "daily", interval: 1 };
    case "weekdays": return { freq: "weekly", interval: 1, byWeekday: [1, 2, 3, 4, 5] };
    case "weekly": return { freq: "weekly", interval: 1 };
    case "monthly": return { freq: "monthly", interval: 1 };
    default: return null;
  }
}

/** The legacy string that means exactly this rule, or null when none does. */
export function ruleToLegacy(rule: RepeatRule): "daily" | "weekdays" | "weekly" | "monthly" | null {
  const r = normalizeRule(rule);
  if (!r || r.interval !== 1 || r.mode === "completion" || r.until || r.remaining !== undefined) return null;
  if (r.freq === "daily") return "daily";
  if (r.freq === "monthly") return r.byMonthDay === undefined && !r.byNthWeekday ? "monthly" : null;
  if (r.freq === "weekly") {
    if (!r.byWeekday) return "weekly";
    if (r.byWeekday.join() === "1,2,3,4,5") return "weekdays";
  }
  return null;
}

/** What to store on a task for this rule (null clears repeating). */
export function toTaskRepeatFields(rule: RepeatRule | null): { repeat: string; repeatRule?: RepeatRule } {
  if (!rule) return { repeat: "none" };
  const r = normalizeRule(rule);
  if (!r) return { repeat: "none" };
  const legacy = ruleToLegacy(r);
  return legacy ? { repeat: legacy } : { repeat: "none", repeatRule: r };
}

/**
 * A monthly rule that names no day keeps the day of the date it started on. That only matters for the 29th to the 31st,
 * where a short month would otherwise move the series for good (31 January gives 28 February, and the next month would
 * then be the 28th). Pinning the day at creation keeps the series on the day the user chose. Pure.
 */
export function pinRuleToDueDate(rule: RepeatRule, dueDate?: string): RepeatRule {
  const r = normalizeRule(rule);
  if (!r) return rule;
  if (r.freq !== "monthly" || r.byMonthDay !== undefined || r.byNthWeekday) return r;
  if (!isDateKey(dueDate)) return r;
  const day = parseKey(dueDate).d;
  if (day <= 28) return r;
  return { ...r, byMonthDay: day };
}

/** The repeat fields to store on a task created with this legacy string or rule and this due date. Pure. */
export function repeatFieldsForDate(
  repeatIn: unknown,
  ruleIn: unknown,
  dueDate?: string,
): { repeat: string; repeatRule?: RepeatRule } {
  const rule = normalizeRule(ruleIn) || legacyToRule(repeatIn);
  if (!rule) return { repeat: "none" };
  return toTaskRepeatFields(pinRuleToDueDate(rule, dueDate));
}

/** The effective rule of a task: repeatRule when valid, else the legacy string, else null. */
export function readTaskRepeat(task: { repeat?: unknown; repeatRule?: unknown } | null | undefined): RepeatRule | null {
  if (!task) return null;
  return normalizeRule(task.repeatRule) || legacyToRule(task.repeat);
}

export function isLegacyRepeat(v: unknown): boolean {
  return typeof v === "string" && (LEGACY as readonly string[]).includes(v);
}

// ---------- next occurrence ----------

function nthWeekdayOfMonth(y: number, m: number, weekday: WeekdayNum, n: number): string | null {
  if (n === -1) {
    for (let d = daysInMonth(y, m); d >= 1; d--) if (weekdayOf(toKey(y, m, d)) === weekday) return toKey(y, m, d);
    return null;
  }
  let seen = 0;
  for (let d = 1; d <= daysInMonth(y, m); d++) {
    if (weekdayOf(toKey(y, m, d)) === weekday && ++seen === n) return toKey(y, m, d);
  }
  return null; // e.g. 5th weekday that does not exist is not allowed by normalizeRule, kept for safety
}

/**
 * The first date strictly after `base` that the rule produces, ignoring until/remaining. `base` is the due date (mode "due",
 * default) or the completion date (mode "completion"). Returns null for an invalid rule or base.
 */
export function nextDateAfter(ruleIn: RepeatRule, base: string, opts: RepeatOptions = {}): string | null {
  const rule = normalizeRule(ruleIn);
  if (!rule || !isDateKey(base)) return null;
  const { freq, interval } = rule;
  if (freq === "daily") return addDays(base, interval);
  if (freq === "weekly") {
    if (!rule.byWeekday) return addDays(base, 7 * interval);
    const ws = opts.weekStart ?? DEFAULT_WEEK_START;
    const baseDn = dayNumber(base);
    const weekStartDn = baseDn - ((weekdayOf(base) - ws + 7) % 7);
    for (let i = 1; i <= 7 * interval + 7; i++) {
      const dn = baseDn + i;
      const block = Math.floor((dn - weekStartDn) / 7);
      if (block % interval === 0 && rule.byWeekday.includes(weekdayOf(fromDayNumber(dn)))) return fromDayNumber(dn);
    }
    return null;
  }
  if (freq === "monthly") {
    const b = parseKey(base);
    for (let k = 0; k <= 400; k++) {
      const idx = b.y * 12 + (b.m - 1) + k * interval;
      const y = Math.floor(idx / 12), m = idx % 12 + 1;
      let cand: string | null;
      if (rule.byNthWeekday) cand = nthWeekdayOfMonth(y, m, rule.byNthWeekday.weekday, rule.byNthWeekday.n);
      else {
        const want = rule.byMonthDay ?? b.d;
        const dim = daysInMonth(y, m);
        cand = toKey(y, m, want === -1 ? dim : Math.min(want, dim));
      }
      if (cand && cand > base) return cand;
    }
    return null;
  }
  // yearly: same month and day (Feb 29 becomes Feb 28 in a non-leap year)
  const b = parseKey(base);
  const y = b.y + interval;
  return toKey(y, b.m, Math.min(b.d, daysInMonth(y, b.m)));
}

export interface Advance {
  dueDate: string;
  /** The rule to store on the new occurrence (with `remaining` reduced by one when it is counted). */
  rule: RepeatRule;
}

/**
 * Called when a repeating task is completed. Gives the next due date and the rule for the new occurrence, or null when the series
 * has ended (until passed, no occurrences remaining) or the inputs are unusable.
 * `dueDate` is the task's current due date; `completedOn` the local date of completion. Mode "due" uses dueDate (falls back to
 * completedOn when the task had no due date); mode "completion" uses completedOn.
 * Overdue catch-up is NOT applied: a task that was due last week and repeats daily gets the day after its old due date, which is
 * the behaviour of the existing nextDateFromRepeat. (The product owner has not decided overdue carry-over; do not change it here.)
 */
export function advanceOnComplete(ruleIn: RepeatRule, dueDate: string | undefined, completedOn: string, opts: RepeatOptions = {}): Advance | null {
  const rule = normalizeRule(ruleIn);
  if (!rule || !isDateKey(completedOn)) return null;
  if (rule.remaining !== undefined && rule.remaining <= 0) return null;
  const base = rule.mode === "completion" ? completedOn : isDateKey(dueDate) ? dueDate : completedOn;
  const next = nextDateAfter(rule, base, opts);
  if (!next) return null;
  if (rule.until && next > rule.until) return null;
  const out: RepeatRule = { ...rule };
  if (out.remaining !== undefined) out.remaining = out.remaining - 1;
  return { dueDate: next, rule: out };
}

/** The next `count` dates of a rule from a start date (the start date itself is not included). For previews. Stops at until/remaining. */
export function previewDates(ruleIn: RepeatRule, start: string, count: number, opts: RepeatOptions = {}): string[] {
  const out: string[] = [];
  let rule = normalizeRule(ruleIn);
  let cur = start;
  const n = Math.max(0, Math.min(366, Math.floor(count)));
  while (rule && out.length < n) {
    const adv = advanceOnComplete(rule, cur, cur, opts); // completion mode previews from the same date, which is the best a preview can do
    if (!adv) break;
    out.push(adv.dueDate);
    cur = adv.dueDate;
    rule = adv.rule;
  }
  return out;
}

// ---------- plain-language description ----------

const EN_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const AR_DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

function ordEn(n: number): string {
  const v = n % 100;
  const s = ["th", "st", "nd", "rd"];
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function arUnit(n: number, one: string, two: string, few: string, many: string): string {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
}

export function describeRule(ruleIn: RepeatRule, lang: "en" | "ar" = "en"): string {
  const r = normalizeRule(ruleIn);
  if (!r) return "";
  const comp = r.mode === "completion";
  if (lang === "ar") {
    const unit =
      r.freq === "daily" ? arUnit(r.interval, "يوم", "يومين", "أيام", "يومًا")
      : r.freq === "weekly" ? arUnit(r.interval, "أسبوع", "أسبوعين", "أسابيع", "أسبوعًا")
      : r.freq === "monthly" ? arUnit(r.interval, "شهر", "شهرين", "أشهر", "شهرًا")
      : arUnit(r.interval, "سنة", "سنتين", "سنوات", "سنة");
    let s = `كل ${unit}`;
    if (r.freq === "weekly" && r.byWeekday) s += ` يوم ${r.byWeekday.map((d) => AR_DAYS[d]).join(" و")}`;
    if (r.freq === "monthly" && r.byNthWeekday) s += ` في ${r.byNthWeekday.n === -1 ? "آخر" : "الأسبوع " + r.byNthWeekday.n} ${AR_DAYS[r.byNthWeekday.weekday]}`;
    else if (r.freq === "monthly" && r.byMonthDay !== undefined) s += r.byMonthDay === -1 ? " في آخر يوم" : ` في يوم ${r.byMonthDay}`;
    if (comp) s += " بعد الإنجاز";
    if (r.until) s += ` حتى ${r.until}`;
    return s;
  }
  const unit = r.freq === "daily" ? "day" : r.freq === "weekly" ? "week" : r.freq === "monthly" ? "month" : "year";
  let s = r.interval === 1 ? `Every ${unit}` : `Every ${r.interval} ${unit}s`;
  if (r.freq === "weekly" && r.byWeekday) s += ` on ${r.byWeekday.map((d) => EN_DAYS[d]).join(", ")}`;
  if (r.freq === "monthly" && r.byNthWeekday) s += ` on the ${r.byNthWeekday.n === -1 ? "last" : ordEn(r.byNthWeekday.n)} ${EN_DAYS[r.byNthWeekday.weekday]}`;
  else if (r.freq === "monthly" && r.byMonthDay !== undefined) s += r.byMonthDay === -1 ? " on the last day" : ` on the ${ordEn(r.byMonthDay)}`;
  if (comp) s += " after completion";
  if (r.until) s += ` until ${r.until}`;
  return s;
}
