/**
 * Z28 (free version): build an .ics file from tasks, so other calendar apps can import them.
 * A live subscription URL needs a server and is not part of this. Tasks with a due date become events.
 * Times are "floating" (no time zone), which is how Stride stores dueTime. RFC 5545 line folding at 75 octets.
 */
import type { StrideTask } from "../types";

export interface IcsOptions {
  calendarName?: string;
  /** ms epoch used for DTSTAMP; pass it in so output is deterministic */
  now: number;
  includeDone?: boolean;
  /** default length of a timed event when the task has no estimate */
  defaultMinutes?: number;
}

export function escapeText(s: string): string {
  return String(s ?? "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Fold one logical line to 75 octets per physical line, never splitting a UTF-8 character. */
export function foldLine(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out: string[] = [];
  let cur = "";
  let curBytes = 0;
  let limit = 75;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (curBytes + b > limit) {
      out.push(cur);
      cur = "";
      curBytes = 0;
      limit = 74; // continuation lines start with one space
    }
    cur += ch;
    curBytes += b;
  }
  if (cur) out.push(cur);
  return out.join("\r\n ");
}

function p2(n: number): string {
  return String(n).padStart(2, "0");
}

function dateParts(d: string): [number, number, number] | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || "");
  if (!m) return null;
  const y = +m[1], mo = +m[2], da = +m[3];
  const t = new Date(Date.UTC(y, mo - 1, da));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === da ? [y, mo, da] : null;
}

function ymd(y: number, m: number, d: number): string {
  return `${y}${p2(m)}${p2(d)}`;
}

function nextDay(y: number, m: number, d: number): string {
  const t = new Date(Date.UTC(y, m - 1, d + 1));
  return ymd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

function stamp(ms: number): string {
  const t = new Date(ms);
  return `${ymd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate())}T${p2(t.getUTCHours())}${p2(t.getUTCMinutes())}${p2(t.getUTCSeconds())}Z`;
}

const RRULE: Record<string, string> = {
  daily: "FREQ=DAILY",
  weekdays: "FREQ=WEEKLY;WKST=SA;BYDAY=SA,SU,MO,TU,WE,TH", // week starts Saturday; work week Sat-Thu, weekend Friday only
  weekly: "FREQ=WEEKLY;WKST=SA",
  monthly: "FREQ=MONTHLY",
};

export function taskToEventLines(t: StrideTask, o: IcsOptions): string[] | null {
  const dp = dateParts(t.dueDate || "");
  if (!dp) return null;
  if (t.done && !o.includeDone) return null;
  const [y, m, d] = dp;
  const lines = ["BEGIN:VEVENT", `UID:${String(t.id).replace(/[^\w\-.:]/g, "_")}@stride.local`, `DTSTAMP:${stamp(o.now)}`];
  const tm = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(t.dueTime || "");
  if (tm) {
    const mins = Math.max(5, Math.min(24 * 60, Number(t.estimateMin) || o.defaultMinutes || 60));
    const start = Date.UTC(y, m - 1, d, +tm[1], +tm[2]);
    const e = new Date(start + mins * 60000);
    lines.push(`DTSTART:${ymd(y, m, d)}T${tm[1]}${tm[2]}00`);
    lines.push(`DTEND:${ymd(e.getUTCFullYear(), e.getUTCMonth() + 1, e.getUTCDate())}T${p2(e.getUTCHours())}${p2(e.getUTCMinutes())}00`);
  } else {
    lines.push(`DTSTART;VALUE=DATE:${ymd(y, m, d)}`);
    lines.push(`DTEND;VALUE=DATE:${nextDay(y, m, d)}`); // end date is exclusive
  }
  lines.push(`SUMMARY:${escapeText(t.title || "Untitled")}`);
  if (t.note && t.note.trim()) lines.push(`DESCRIPTION:${escapeText(t.note.trim())}`);
  if (t.tags && t.tags.length) lines.push(`CATEGORIES:${t.tags.map((x) => escapeText(String(x).replace(/^#/, ""))).join(",")}`);
  const rr = RRULE[String(t.repeat || "none")];
  if (rr) lines.push(`RRULE:${rr}`);
  if (t.done) lines.push("STATUS:CONFIRMED", "TRANSP:TRANSPARENT");
  lines.push("END:VEVENT");
  return lines;
}

export function buildIcs(tasks: StrideTask[], o: IcsOptions): string {
  const head = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Stride//Tasks//EN", "CALSCALE:GREGORIAN", `X-WR-CALNAME:${escapeText(o.calendarName || "Stride")}`];
  const body: string[] = [];
  for (const t of tasks || []) {
    const ev = taskToEventLines(t, o);
    if (ev) body.push(...ev);
  }
  return [...head, ...body, "END:VCALENDAR"].map(foldLine).join("\r\n") + "\r\n";
}
