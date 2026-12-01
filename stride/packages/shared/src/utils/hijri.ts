/** X3: optional Hijri date, calculated on device via Intl islamic-umalqura. Per-user day adjustment (-1, 0, +1)
 *  because moon-sighting announcements can shift the official date. Always label it as calculated. Pure. */

export type HijriAdjust = -1 | 0 | 1;
export const normalizeHijriAdjust = (v: unknown): HijriAdjust => (v === -1 || v === 1 ? v : 0);

export interface HijriParts { day: number; month: number; year: number; monthName: string; label: string; calculated: true }

const DAY_MS = 86400000;
function hijriFrom(date: Date, lang: 'ar' | 'en'): HijriParts | null {
  try {
    const loc = lang === 'ar' ? 'ar-SA-u-ca-islamic-umalqura' : 'en-u-ca-islamic-umalqura';
    const parts = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(date);
    const num = (t: string) => {
      const raw = (parts.find((p) => p.type === t)?.value ?? '').replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660)).replace(/[^\d]/g, '');
      return raw ? Number(raw) : 0;
    };
    const monthName = new Intl.DateTimeFormat(loc, { month: 'long' }).formatToParts(date).find((p) => p.type === 'month')?.value ?? '';
    const day = num('day'), month = num('month'), year = num('year');
    if (!day || !month || !year) return null;
    const label = lang === 'ar' ? `${day} ${monthName} ${year} هـ` : `${day} ${monthName} ${year} AH`;
    return { day, month, year, monthName, label, calculated: true };
  } catch { return null; }
}

/** Hijri date for a Gregorian date with the per-user sighting adjustment applied. */
export function hijriDate(gregorian: Date | number, adjust: HijriAdjust = 0, lang: 'ar' | 'en' = 'ar'): HijriParts | null {
  const t = (typeof gregorian === 'number' ? gregorian : gregorian.getTime()) + adjust * DAY_MS;
  return hijriFrom(new Date(t), lang);
}

/** Calculated-date disclaimer for the UI label. */
export const hijriNote = (lang: 'ar' | 'en'): string => (lang === 'ar' ? 'تاريخ محسوب' : 'Calculated date');
