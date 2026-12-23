/** X3: optional Hijri date, calculated on device via Intl islamic-umalqura. Per-user day adjustment (-1, 0, +1)
 *  because moon-sighting announcements can shift the official date. Always label it as calculated. Pure. */

export type HijriAdjust = -1 | 0 | 1;
export const normalizeHijriAdjust = (v: unknown): HijriAdjust => (v === -1 || v === 1 ? v : 0);

export interface HijriParts { day: number; month: number; year: number; monthName: string; label: string; calculated: true }

const DAY_MS = 86400000;

/** Resolve the input to the UTC midnight of the calendar day it names, so the conversion below
 *  gives the same answer in every time zone. Date-only values reach here in two encodings:
 *  exactly UTC midnight (Date.UTC(...), an ISO date-only string) names that UTC day, and any
 *  other instant (the app passes local midnight built from a date key) names its local calendar
 *  day. Formatting that resolved day in UTC keeps a UTC-midnight date from sliding a day back
 *  west of UTC, and keeps a local-midnight date in Cairo on the day the user picked. */
export function utcCalendarDayMs(gregorian: Date | number): number {
  const t = typeof gregorian === 'number' ? gregorian : gregorian.getTime();
  if (t % DAY_MS === 0) return t;
  const d = new Date(t);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
}

function hijriFrom(date: Date, lang: 'ar' | 'en'): HijriParts | null {
  try {
    const loc = lang === 'ar' ? 'ar-SA-u-ca-islamic-umalqura' : 'en-u-ca-islamic-umalqura';
    const parts = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }).formatToParts(date);
    const num = (t: string) => {
      const raw = (parts.find((p) => p.type === t)?.value ?? '').replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660)).replace(/[^\d]/g, '');
      return raw ? Number(raw) : 0;
    };
    const monthName = new Intl.DateTimeFormat(loc, { month: 'long', timeZone: 'UTC' }).formatToParts(date).find((p) => p.type === 'month')?.value ?? '';
    const day = num('day'), month = num('month'), year = num('year');
    if (!day || !month || !year) return null;
    const label = lang === 'ar' ? `${day} ${monthName} ${year} هـ` : `${day} ${monthName} ${year} AH`;
    return { day, month, year, monthName, label, calculated: true };
  } catch { return null; }
}

/** Hijri date for a Gregorian date with the per-user sighting adjustment applied. */
export function hijriDate(gregorian: Date | number, adjust: HijriAdjust = 0, lang: 'ar' | 'en' = 'ar'): HijriParts | null {
  return hijriFrom(new Date(utcCalendarDayMs(gregorian) + adjust * DAY_MS), lang);
}

/** Calculated-date disclaimer for the UI label. */
export const hijriNote = (lang: 'ar' | 'en'): string => (lang === 'ar' ? 'تاريخ محسوب' : 'Calculated date');
