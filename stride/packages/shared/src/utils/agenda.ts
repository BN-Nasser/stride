/** Agenda view: a date-grouped list of what is coming up from an anchor day. Pure. Read only: it never edits an item or a date. */
import { addDaysKey, isDayKey } from "./dayKeys";
export interface AgendaItem { id: string; date: string; title: string; kind: string; color?: string; done?: boolean }
export interface AgendaGroup { date: string; items: AgendaItem[] }
export const AGENDA_SPAN = 14;
function safeSpan(span: unknown): number { const n = Math.floor(Number(span)); return Number.isFinite(n) && n >= 1 && n <= 90 ? n : AGENDA_SPAN; }
/** Day keys the agenda covers, starting at the anchor. */
export function agendaRange(anchor: string, span: number = AGENDA_SPAN): string[] {
  if (!isDayKey(anchor)) return [];
  const n = safeSpan(span);
  return Array.from({ length: n }, (_, i) => addDaysKey(anchor, i));
}
export function stepAgenda(anchor: string, dir: 1 | -1, span: number = AGENDA_SPAN): string {
  return addDaysKey(anchor, safeSpan(span) * dir);
}
/** Group items by day inside the range. Empty days are left out. Open items come before done ones, the original order is kept otherwise. */
export function buildAgenda(items: AgendaItem[], anchor: string, span: number = AGENDA_SPAN): AgendaGroup[] {
  const keys = agendaRange(anchor, span);
  if (!keys.length) return [];
  const by = new Map<string, AgendaItem[]>();
  for (const it of items || []) {
    if (!it || typeof it.date !== "string" || !isDayKey(it.date)) continue;
    if (it.date < keys[0] || it.date > keys[keys.length - 1]) continue;
    const arr = by.get(it.date) || []; arr.push(it); by.set(it.date, arr);
  }
  return keys.filter((k) => by.has(k)).map((k) => {
    const arr = by.get(k) as AgendaItem[];
    return { date: k, items: [...arr.filter((i) => !i.done), ...arr.filter((i) => i.done)] };
  });
}
