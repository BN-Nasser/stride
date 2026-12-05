/** X2: one 12h/24h time-of-day formatter for every screen (desktop, web, mobile). Pure. */

export type TimeFormatPref = '12h' | '24h';
export const normalizeTimeFormat = (v: unknown): TimeFormatPref => (v === '12h' ? '12h' : '24h');

/** "HH:MM" minutes-of-day or "HH:MM" string -> formatted label. lang 'ar' uses Arabic-Indic-free Latin digits with Arabic AM/PM words to stay readable in RTL. */
export function formatTimeOfDay(minutes: number, pref: TimeFormatPref, lang: 'ar' | 'en' = 'en'): string {
  const m = Math.max(0, Math.min(1439, Math.round(minutes)));
  const h24 = Math.floor(m / 60), mm = m % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (pref === '24h') return `${pad(h24)}:${pad(mm)}`;
  const am = h24 < 12;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const suffix = lang === 'ar' ? (am ? 'ص' : 'م') : am ? 'AM' : 'PM';
  return `${h12}:${pad(mm)} ${suffix}`;
}

export function formatTimeDate(d: Date | number | string, pref: TimeFormatPref, lang: 'ar' | 'en' = 'en'): string {
  const dt = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(dt.getTime())) return "";
  return formatTimeOfDay(dt.getHours() * 60 + dt.getMinutes(), pref, lang);
}

/** "9:05 PM" / "21:05" / "9:05 م" -> minutes of day, or null. */
export function parseTimeOfDay(s: string): number | null {
  const m = /^\s*(\d{1,2}):([0-5]\d)\s*(AM|PM|am|pm|ص|م)?\s*$/.exec(s);
  if (!m) return null;
  let h = Number(m[1]);
  const mm = Number(m[2]);
  const suf = m[3];
  if (suf) {
    if (h < 1 || h > 12) return null;
    const pm = suf === 'PM' || suf === 'pm' || suf === 'م';
    h = (h % 12) + (pm ? 12 : 0);
  } else if (h > 23) return null;
  return h * 60 + mm;
}
