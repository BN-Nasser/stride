/** Z37: subscribed calendar events also show in Today and Next 7 Days. Pure; read-only items, never tasks. */
export interface SubEvent { id: string; calendarId: string; title: string; date: string; endDate?: string; startMin?: number }
export function eventsForDays(events: SubEvent[], from: string, to: string, hiddenCalendars: string[] = []): SubEvent[] {
  const hide = new Set(hiddenCalendars);
  return events
    .filter((e) => !hide.has(e.calendarId) && e.date <= to && (e.endDate || e.date) >= from)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.startMin ?? -1) - (b.startMin ?? -1) || a.id.localeCompare(b.id));
}
export function eventsToday(events: SubEvent[], today: string, hidden: string[] = []): SubEvent[] { return eventsForDays(events, today, today, hidden); }
export function eventsNext7(events: SubEvent[], today: string, addDays: (k: string, n: number) => string, hidden: string[] = []): SubEvent[] {
  return eventsForDays(events, today, addDays(today, 6), hidden);
}
