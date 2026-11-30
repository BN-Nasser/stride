/** Google/phone calendar read-only link: parse an .ics feed into plain events. Read-only: this module never writes.
 *  Handles unfolded lines, DTSTART/DTEND (date, UTC datetime, and naive local datetime), SUMMARY, UID. Pure. */

export interface IcsEvent { uid: string; summary: string; start: number; end: number | null; allDay: boolean }

export function unfoldIcs(text: string): string[] {
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const out: string[] = [];
  for (const l of lines) {
    if ((l.startsWith(' ') || l.startsWith('\t')) && out.length) out[out.length - 1] += l.slice(1);
    else out.push(l);
  }
  return out;
}

function parseDateValue(v: string): { t: number; allDay: boolean } | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(v.trim());
  if (!m) return null;
  const [_, y, mo, d, hh, mm, ss, z] = m;
  if (hh === undefined) return { t: new Date(Number(y), Number(mo) - 1, Number(d)).getTime(), allDay: true };
  const t = z
    ? Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(hh), Number(mm), Number(ss))
    : new Date(Number(y), Number(mo) - 1, Number(d), Number(hh), Number(mm), Number(ss)).getTime();
  return Number.isFinite(t) ? { t, allDay: false } : null;
}

const DAY_MS = 86400000;
export function parseIcs(text: string): IcsEvent[] {
  const lines = unfoldIcs(text);
  const events: IcsEvent[] = [];
  let cur: { uid?: string; summary?: string; start?: { t: number; allDay: boolean }; end?: { t: number; allDay: boolean } } | null = null;
  for (const l of lines) {
    if (l === 'BEGIN:VEVENT') { cur = {}; continue; }
    if (l === 'END:VEVENT') {
      if (cur && cur.uid && cur.start) {
        const end = cur.end ? cur.end.t : cur.start.allDay ? cur.start.t + DAY_MS : null;
        events.push({ uid: cur.uid, summary: cur.summary ?? '', start: cur.start.t, end, allDay: cur.start.allDay });
      }
      cur = null; continue;
    }
    if (!cur) continue;
    const i = l.indexOf(':');
    if (i < 0) continue;
    const key = l.slice(0, i).split(';')[0].toUpperCase();
    const val = l.slice(i + 1);
    if (key === 'UID') cur.uid = val.trim();
    else if (key === 'SUMMARY') cur.summary = val.replace(/\\n/g, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\');
    else if (key === 'DTSTART') { const p = parseDateValue(val); if (p) cur.start = p; }
    else if (key === 'DTEND') { const p = parseDateValue(val); if (p) cur.end = p; }
  }
  return events.sort((a, b) => a.start - b.start);
}
