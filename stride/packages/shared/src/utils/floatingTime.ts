/** T14: floating vs time-zoned task times. A floating due time means 9:00 wherever the user is;
 *  a zoned one is a fixed instant. Pure conversion helpers; the stored contract decision is on the line. */

export interface FloatingDateTime { date: string; time: string | null; floating: boolean }

const pad = (n: number) => String(n).padStart(2, '0');
/** Local wall-clock of a fixed instant in a zone (for display of zoned times). */
export function instantToWall(instantMs: number, timeZone: string): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date(instantMs));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00';
  return { date: `${get('year')}-${get('month')}-${get('day')}`, time: `${get('hour')}:${get('minute')}` };
}
/** A floating wall-clock read as an instant in a zone. */
export function wallToInstant(date: string, time: string, timeZone: string): number {
  const guess = Date.parse(`${date}T${time}:00Z`);
  const wall = instantToWall(guess, timeZone);
  const asUtc = Date.parse(`${wall.date}T${wall.time}:00Z`);
  return guess + (guess - asUtc);
}
/** What a task time shows when the user travels: floating never changes, zoned follows the zone. */
export function displayTime(dt: FloatingDateTime, instantMs: number | null, viewerZone: string): { date: string; time: string | null } {
  if (dt.floating || instantMs == null) return { date: dt.date, time: dt.time };
  const w = instantToWall(instantMs, viewerZone);
  return { date: w.date, time: dt.time == null ? null : w.time };
}
export const isValidWallTime = (s: string): boolean => /^([01]\d|2[0-3]):[0-5]\d$/.test(s) && pad(0) === '00';
