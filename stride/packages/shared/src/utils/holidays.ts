/** X4: occasions and holidays, computed on device. Islamic occasions come from the calculated Hijri date
 *  (sighting-dependent ones are marked "expected"). Fixed Egyptian dates are a bundled list (manual yearly review). Pure. */

import { hijriDate, utcCalendarDayMs, type HijriAdjust } from './hijri';

export interface Holiday { id: string; en: string; ar: string; kind: 'islamic' | 'national'; expected: boolean }

/** Islamic occasions by Hijri month/day. Sighting-dependent => expected: true. */
const ISLAMIC: { m: number; d: number; id: string; en: string; ar: string; expected: boolean }[] = [
  { m: 1, d: 1, id: 'hijri-new-year', en: 'Islamic New Year', ar: 'رأس السنة الهجرية', expected: true },
  { m: 1, d: 10, id: 'ashura', en: 'Ashura', ar: 'عاشوراء', expected: true },
  { m: 3, d: 12, id: 'mawlid', en: 'Mawlid al-Nabi', ar: 'المولد النبوي', expected: true },
  { m: 7, d: 27, id: 'isra-miraj', en: 'Isra and Miraj', ar: 'الإسراء والمعراج', expected: true },
  { m: 9, d: 1, id: 'ramadan-start', en: 'Ramadan begins', ar: 'بداية رمضان', expected: true },
  { m: 10, d: 1, id: 'eid-fitr', en: 'Eid al-Fitr', ar: 'عيد الفطر', expected: true },
  { m: 10, d: 2, id: 'eid-fitr-2', en: 'Eid al-Fitr (day 2)', ar: 'عيد الفطر (اليوم الثاني)', expected: true },
  { m: 10, d: 3, id: 'eid-fitr-3', en: 'Eid al-Fitr (day 3)', ar: 'عيد الفطر (اليوم الثالث)', expected: true },
  { m: 12, d: 9, id: 'arafah', en: 'Day of Arafah', ar: 'يوم عرفة', expected: true },
  { m: 12, d: 10, id: 'eid-adha', en: 'Eid al-Adha', ar: 'عيد الأضحى', expected: true },
  { m: 12, d: 11, id: 'eid-adha-2', en: 'Eid al-Adha (day 2)', ar: 'عيد الأضحى (اليوم الثاني)', expected: true },
  { m: 12, d: 12, id: 'eid-adha-3', en: 'Eid al-Adha (day 3)', ar: 'عيد الأضحى (اليوم الثالث)', expected: true },
];

/** Fixed Gregorian Egyptian dates (month is 1-based). */
const EGYPT_FIXED: { m: number; d: number; id: string; en: string; ar: string }[] = [
  { m: 1, d: 1, id: 'new-year', en: "New Year's Day", ar: 'رأس السنة الميلادية' },
  { m: 1, d: 7, id: 'coptic-christmas', en: 'Coptic Christmas', ar: 'عيد الميلاد المجيد' },
  { m: 1, d: 25, id: 'revolution-police-day', en: '25 January Revolution / Police Day', ar: 'ثورة ٢٥ يناير وعيد الشرطة' },
  { m: 4, d: 25, id: 'sinai-liberation', en: 'Sinai Liberation Day', ar: 'عيد تحرير سيناء' },
  { m: 5, d: 1, id: 'labour-day', en: 'Labour Day', ar: 'عيد العمال' },
  { m: 6, d: 30, id: 'june-30', en: '30 June Day', ar: 'عيد ٣٠ يونيو' },
  { m: 7, d: 23, id: 'july-revolution', en: '23 July Revolution Day', ar: 'ثورة ٢٣ يوليو' },
  { m: 10, d: 6, id: 'armed-forces-day', en: 'Armed Forces Day', ar: 'عيد القوات المسلحة' },
];

/** Holidays on a Gregorian date. Islamic occasions follow the calculated Hijri date with the user's sighting adjustment. */
export function holidaysOn(gregorian: Date | number, adjust: HijriAdjust = 0): Holiday[] {
  // Same calendar-day resolution as hijriDate, so fixed and Islamic occasions
  // land on the same day in every time zone.
  const dayMs = utcCalendarDayMs(gregorian);
  const d = new Date(dayMs);
  const out: Holiday[] = [];
  const m = d.getUTCMonth() + 1, day = d.getUTCDate();
  for (const f of EGYPT_FIXED) if (f.m === m && f.d === day) out.push({ id: f.id, en: f.en, ar: f.ar, kind: 'national', expected: false });
  const h = hijriDate(dayMs, adjust, 'en');
  if (h) for (const i of ISLAMIC) if (i.m === h.month && i.d === h.day) out.push({ id: i.id, en: i.en, ar: i.ar, kind: 'islamic', expected: i.expected });
  return out;
}

/** Occasion label with the sighting caveat where it applies. */
export function holidayLabel(h: Holiday, lang: 'ar' | 'en'): string {
  return h.expected ? (lang === 'ar' ? `${h.ar} (متوقع)` : `${h.en} (expected)`) : lang === 'ar' ? h.ar : h.en;
}
