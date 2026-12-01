/**
 * Quick-add text parser (English and Arabic). Pure: no clock, no I/O. The caller passes `now` (a Date or a "YYYY-MM-DD" key).
 *
 * parseQuickAdd("Call mom tomorrow at 5pm every week !high #family") gives the cleaned title and the fields it found, plus the
 * exact character spans of each recognised phrase (in the ORIGINAL text) so a UI can highlight them and let the user cancel one
 * (pass its kind in `disable` and parse again; the phrase then stays in the title).
 *
 * Defaults that are choices, not facts (each is an option; all are provisional, pending the product owner's confirmation):
 *  - a bare weekday name means today when today is that weekday, else the next one; "next <weekday>" is strictly after today.
 *  - English "every weekday" means Monday to Friday (same as the legacy repeat value). The Arabic "كل ايام العمل" (every work day) uses
 *    `workWeek`, provisional default Sunday to Thursday (Egypt); it is expected to become a setting.
 *  - slash dates like 5/12 are read day first ("dmy") by default (provisional default, pending confirmation); pass dateOrder "mdy" to flip it
 *    or "none" to not parse them at all. ISO dates always work.
 *  - a bare "at 5" without am/pm or a colon is NOT parsed as a time.
 */
import { addDays, addMonthsClamped, daysInMonth, isDateKey, weekdayOf, normalizeRule } from "./repeat";
import type { RepeatRule, WeekdayNum } from "./repeat";

export type QuickAddKind = "date" | "time" | "repeat" | "priority" | "tag";

export interface QuickAddMatch {
  kind: QuickAddKind;
  /** Offsets into the original input string, end exclusive. */
  start: number;
  end: number;
  text: string;
}

export interface QuickAddOptions {
  now: Date | string;
  /** Kinds the user cancelled; those phrases are left in the title. */
  disable?: QuickAddKind[];
  /** Order of slash dates such as 5/12. Default "dmy". "none" turns slash dates off. */
  dateOrder?: "dmy" | "mdy" | "none";
  /** Weekdays that "كل ايام العمل" means. Default Sunday to Thursday. */
  workWeek?: WeekdayNum[];
}

export interface QuickAddResult {
  title: string;
  dueDate?: string;
  /** "HH:MM", 24 hour. */
  dueTime?: string;
  repeatRule?: RepeatRule;
  priority?: "low" | "medium" | "high" | "urgent";
  tags: string[];
  matches: QuickAddMatch[];
}

// ---------- normalisation (length preserving, so offsets stay valid) ----------

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

function normalize(s: string): string {
  let out = "";
  for (const ch of s) {
    let c = ch;
    const a = AR_DIGITS.indexOf(c);
    const f = FA_DIGITS.indexOf(c);
    if (a >= 0) c = String(a);
    else if (f >= 0) c = String(f);
    else if (c === "أ" || c === "إ" || c === "آ" || c === "ٱ") c = "ا";
    else if (c === "ى") c = "ي";
    else if (c === "ة") c = "ه";
    else if (c === "،") c = ",";
    else {
      const low = c.toLowerCase();
      if (low.length === c.length) c = low;
    }
    out += c;
  }
  return out;
}

// Same length guarantee relies on every mapped char being a single UTF-16 unit, which holds for the characters above.

// Combining marks (\p{Mn}, e.g. Arabic tanween) count as word characters at
// the boundary: without this "غدًا" matched "غد" and left a dangling "ًا" in
// the title. The vocabulary below also spells the common tanween forms out so
// they parse as a whole.
const B = "(?<![\\p{L}\\p{N}_\\p{Mn}])"; // word start
const E = "(?![\\p{L}\\p{N}_\\p{Mn}])"; // word end

// ---------- vocabulary ----------

const EN_WD: Record<string, WeekdayNum> = {
  sunday: 0, sun: 0, monday: 1, mon: 1, tuesday: 2, tue: 2, tues: 2, wednesday: 3, wed: 3, thursday: 4, thu: 4, thur: 4, thurs: 4,
  friday: 5, fri: 5, saturday: 6, sat: 6,
};
const AR_WD: Record<string, WeekdayNum> = {
  "الاحد": 0, "احد": 0, "الاثنين": 1, "اثنين": 1, "الاتنين": 1, "اتنين": 1, "الثلاثاء": 2, "ثلاثاء": 2, "التلات": 2, "تلات": 2,
  "الاربعاء": 3, "اربعاء": 3, "الخميس": 4, "خميس": 4, "الجمعه": 5, "جمعه": 5, "السبت": 6, "سبت": 6,
};
const EN_MONTHS: Record<string, number> = {
  january: 1, jan: 1, february: 2, feb: 2, march: 3, mar: 3, april: 4, apr: 4, may: 5, june: 6, jun: 6, july: 7, jul: 7,
  august: 8, aug: 8, september: 9, sept: 9, sep: 9, october: 10, oct: 10, november: 11, nov: 11, december: 12, dec: 12,
};
const AR_MONTHS: Record<string, number> = {
  "يناير": 1, "كانون الثاني": 1, "فبراير": 2, "شباط": 2, "مارس": 3, "اذار": 3, "ابريل": 4, "نيسان": 4, "مايو": 5, "ايار": 5,
  "يونيو": 6, "يونيه": 6, "حزيران": 6, "يوليو": 7, "يوليه": 7, "تموز": 7, "اغسطس": 8, "سبتمبر": 9, "ايلول": 9,
  "اكتوبر": 10, "تشرين الاول": 10, "نوفمبر": 11, "تشرين الثاني": 11, "ديسمبر": 12, "كانون الاول": 12,
};
const AR_UNIT: Record<string, "d" | "w" | "m" | "y"> = {
  "يوم": "d", "ايام": "d", "يوما": "d", "اسبوع": "w", "اسابيع": "w", "اسبوعا": "w", "شهر": "m", "اشهر": "m", "شهور": "m", "شهرا": "m",
  "سنه": "y", "سنين": "y", "سنوات": "y", "عام": "y", "اعوام": "y",
};
const EN_UNIT: Record<string, "d" | "w" | "m" | "y"> = {
  day: "d", days: "d", week: "w", weeks: "w", month: "m", months: "m", year: "y", years: "y",
};

const alt = (keys: string[]) => keys.sort((a, b) => b.length - a.length).map((k) => k.replace(/ /g, "\\s+")).join("|");

const WD_ALL = alt([...Object.keys(EN_WD), ...Object.keys(AR_WD)]);
const MONTH_ALL = alt([...Object.keys(EN_MONTHS), ...Object.keys(AR_MONTHS)]);

function wdNum(word: string): WeekdayNum | undefined {
  const w = word.replace(/\s+/g, " ");
  return EN_WD[w] ?? AR_WD[w];
}
function monthNum(word: string): number | undefined {
  const w = word.replace(/\s+/g, " ");
  return EN_MONTHS[w] ?? AR_MONTHS[w];
}

// ---------- date helpers ----------

function nowKey(now: Date | string): string {
  if (typeof now === "string") return now;
  return `${String(now.getFullYear()).padStart(4, "0")}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function keyOf(y: number, m: number, d: number): string | null {
  if (m < 1 || m > 12 || d < 1 || d > daysInMonth(y, m)) return null;
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** The next occurrence of month/day on or after `today` (this year, else next year). */
function monthDayUpcoming(today: string, m: number, d: number): string | null {
  const y = +today.slice(0, 4);
  const a = keyOf(y, m, d);
  if (a && a >= today) return a;
  return keyOf(y + 1, m, d);
}

function upcomingWeekday(today: string, wd: WeekdayNum, strictlyAfter: boolean): string {
  let diff = (wd - weekdayOf(today) + 7) % 7;
  if (diff === 0 && strictlyAfter) diff = 7;
  return addDays(today, diff);
}

// ---------- candidate collection ----------

interface Cand {
  kind: QuickAddKind;
  start: number;
  end: number;
  apply: (r: QuickAddResult) => void;
  weight: number; // higher wins on overlap, then longer span
}

const NUM = "(\\d{1,4})";

function ruleBase(freq: RepeatRule["freq"], interval: number, extra: Partial<RepeatRule> = {}): RepeatRule {
  return normalizeRule({ freq, interval, ...extra }) as RepeatRule;
}

export function parseQuickAdd(input: string, opts: QuickAddOptions): QuickAddResult {
  const text = typeof input === "string" ? input : "";
  const n = normalize(text);
  const today = nowKey(opts.now);
  const off = new Set(opts.disable || []);
  const work = (opts.workWeek && opts.workWeek.length ? opts.workWeek : [0, 1, 2, 3, 4]) as WeekdayNum[];
  const cands: Cand[] = [];

  const rx = (pattern: string) => new RegExp(pattern, "giu");
  const each = (pattern: string, fn: (m: RegExpExecArray) => void) => {
    const re = rx(pattern);
    let m: RegExpExecArray | null;
    while ((m = re.exec(n))) {
      fn(m);
      if (m[0].length === 0) re.lastIndex++;
    }
  };

  // ----- repeat -----
  if (!off.has("repeat")) {
    const completion = `(?:\\s+(?:after\\s+(?:i\\s+)?(?:complet\\w*|finish\\w*|done)|from\\s+completion|بعد\\s+(?:ال)?(?:انجاز|انهاء|الانتهاء)))?`;
    const addRepeat = (m: RegExpExecArray, rule: RepeatRule, weight = 10) => {
      const comp = /(after\s+(?:i\s+)?(?:complet|finish|done)|from\s+completion|بعد\s+(?:ال)?(?:انجاز|انهاء|الانتهاء))/.test(m[0]);
      const r = comp ? ({ ...rule, mode: "completion" } as RepeatRule) : rule;
      cands.push({ kind: "repeat", start: m.index, end: m.index + m[0].length, weight, apply: (res) => { res.repeatRule = r; } });
    };
    const wdList = `(${WD_ALL})((?:\\s*(?:,|and|&|و|،)?\\s*(?:${WD_ALL}))*)`;
    const parseWdList = (first: string, rest: string): WeekdayNum[] => {
      const out: WeekdayNum[] = [];
      const w = wdNum(first);
      if (w !== undefined) out.push(w);
      const re = new RegExp(WD_ALL, "giu");
      let mm: RegExpExecArray | null;
      while ((mm = re.exec(rest))) { const x = wdNum(mm[0]); if (x !== undefined) out.push(x); }
      return out;
    };

    // every weekday / every workday / كل أيام العمل
    each(`${B}(?:every|each)\\s+(?:week\\s*day|work\\s*day|business\\s+day)s?${completion}${E}`, (m) => addRepeat(m, ruleBase("weekly", 1, { byWeekday: [1, 2, 3, 4, 5] }), 12));
    each(`${B}كل\\s+ايام\\s+(?:ال)?عمل${E}`, (m) => addRepeat(m, ruleBase("weekly", 1, { byWeekday: work }), 12));
    // every [N] unit  (english)
    each(`${B}(?:every|each)\\s+(?:${NUM}\\s+)?(day|week|month|year)s?${completion}${E}`, (m) => {
      const k = +(m[1] || 1);
      if (k < 1) return;
      addRepeat(m, ruleBase(EN_UNIT[m[2]] === "d" ? "daily" : EN_UNIT[m[2]] === "w" ? "weekly" : EN_UNIT[m[2]] === "m" ? "monthly" : "yearly", k), 11);
    });
    each(`${B}(daily|weekly|monthly|yearly|annually)${completion}${E}`, (m) => {
      const w = m[1];
      addRepeat(m, ruleBase(w === "daily" ? "daily" : w === "weekly" ? "weekly" : w === "monthly" ? "monthly" : "yearly", 1), 9);
    });
    // every N weeks on <weekdays>   /   every <weekdays>
    each(`${B}(?:every|each)\\s+(?:${NUM}\\s+weeks?\\s+on\\s+|other\\s+|${NUM}\\s+)?${wdList}${completion}${E}`, (m) => {
      const interval = /other/.test(m[0].slice(0, 16)) ? 2 : +(m[1] || m[2] || 1);
      const days = parseWdList(m[3], m[4] || "");
      if (!days.length) return;
      addRepeat(m, ruleBase("weekly", Math.max(1, interval), { byWeekday: days }), 13);
    });
    // every [N] month on the Dth / every Dth
    each(`${B}(?:every|each)\\s+(?:(?:${NUM}\\s+months?\\s+on\\s+the\\s+)|(?:month\\s+on\\s+the\\s+)|(?:the\\s+))?${NUM}(?:st|nd|rd|th)${completion}${E}`, (m) => {
      const interval = +(m[1] || 1), day = +m[2];
      if (day < 1 || day > 31) return;
      addRepeat(m, ruleBase("monthly", interval, { byMonthDay: day }), 12);
    });
    each(`${B}(?:every|each)\\s+(?:month\\s+on\\s+the\\s+)?last\\s+day(?:\\s+of\\s+(?:the\\s+)?month)?${E}`, (m) => addRepeat(m, ruleBase("monthly", 1, { byMonthDay: -1 }), 12));
    each(`${B}monthly\\s+on\\s+the\\s+${NUM}(?:st|nd|rd|th)${E}`, (m) => { const d = +m[1]; if (d >= 1 && d <= 31) addRepeat(m, ruleBase("monthly", 1, { byMonthDay: d }), 12); });
    // arabic: كل يوم / كل يومين / كل 3 ايام / كل اسبوع / كل اسبوعين / كل شهر / كل سنه
    each(`${B}كل\\s+(?:${NUM}\\s+)?(يوم|ايام|اسبوع|اسابيع|شهر|اشهر|شهور|سنه|سنين|سنوات|عام|اعوام)${completion}${E}`, (m) => {
      const unit = AR_UNIT[m[2]];
      const k = +(m[1] || 1);
      if (k < 1) return;
      addRepeat(m, ruleBase(unit === "d" ? "daily" : unit === "w" ? "weekly" : unit === "m" ? "monthly" : "yearly", k), 11);
    });
    each(`${B}كل\\s+(يومين|اسبوعين|شهرين|سنتين|عامين)${completion}${E}`, (m) => {
      const u = m[1];
      addRepeat(m, ruleBase(u === "يومين" ? "daily" : u === "اسبوعين" ? "weekly" : u === "شهرين" ? "monthly" : "yearly", 2), 12);
    });
    each(`${B}(يوميا|اسبوعيا|شهريا|سنويا)${completion}${E}`, (m) => {
      const u = m[1];
      addRepeat(m, ruleBase(u === "يوميا" ? "daily" : u === "اسبوعيا" ? "weekly" : u === "شهريا" ? "monthly" : "yearly", 1), 9);
    });
    // arabic: كل سبت / كل سبت وثلاثاء / كل اسبوعين يوم السبت
    each(`${B}كل\\s+(?:(?:يوم\\s+)|(?:اسبوعين\\s+يوم\\s+))?${wdList}${completion}${E}`, (m) => {
      const interval = /اسبوعين/.test(m[0]) ? 2 : 1;
      const days = parseWdList(m[1], m[2] || "");
      if (!days.length) return;
      addRepeat(m, ruleBase("weekly", interval, { byWeekday: days }), 13);
    });
    // arabic: كل 15 من الشهر / يوم 15 من كل شهر
    each(`${B}(?:كل\\s+)?${NUM}\\s+(?:من\\s+)?(?:كل\\s+)?شهر${E}`, (m) => {
      const d = +m[1];
      if (d >= 1 && d <= 31 && /كل/.test(m[0])) addRepeat(m, ruleBase("monthly", 1, { byMonthDay: d }), 12);
    });
  }

  // ----- dates -----
  if (!off.has("date")) {
    const addDate = (m: RegExpExecArray, key: string | null, weight = 5) => {
      if (!key) return;
      cands.push({ kind: "date", start: m.index, end: m.index + m[0].length, weight, apply: (r) => { r.dueDate = key; } });
    };
    each(`${B}(?:the\\s+)?day\\s+after\\s+tomorrow${E}`, (m) => addDate(m, addDays(today, 2), 8));
    each(`${B}بعد\\s+(?:بكره|بكرا|غدًا|غداً|غد|غدا)${E}`, (m) => addDate(m, addDays(today, 2), 8));
    each(`${B}(?:tomorrow|tmrw|tmr)${E}`, (m) => addDate(m, addDays(today, 1)));
    each(`${B}(?:بكره|بكرا|غدًا|غداً|غدا|غد)${E}`, (m) => addDate(m, addDays(today, 1)));
    each(`${B}(?:today|tonight)${E}`, (m) => addDate(m, today));
    each(`${B}(?:اليوم|النهارده|النهاردا|الليله)${E}`, (m) => addDate(m, today));
    each(`${B}yesterday${E}`, (m) => addDate(m, addDays(today, -1)));
    each(`${B}امس${E}`, (m) => addDate(m, addDays(today, -1)));
    // in N units / after N units / بعد N ...
    each(`${B}(?:in|after)\\s+${NUM}\\s+(day|week|month|year)s?${E}`, (m) => {
      const k = +m[1]; const u = EN_UNIT[m[2]];
      addDate(m, u === "d" ? addDays(today, k) : u === "w" ? addDays(today, 7 * k) : u === "m" ? addMonthsClamped(today, k) : addMonthsClamped(today, 12 * k), 7);
    });
    each(`${B}بعد\\s+${NUM}\\s+(يوم|ايام|اسبوع|اسابيع|شهر|اشهر|شهور|سنه|سنين|سنوات)${E}`, (m) => {
      const k = +m[1]; const u = AR_UNIT[m[2]];
      addDate(m, u === "d" ? addDays(today, k) : u === "w" ? addDays(today, 7 * k) : u === "m" ? addMonthsClamped(today, k) : addMonthsClamped(today, 12 * k), 7);
    });
    each(`${B}بعد\\s+(يومين|اسبوعين|شهرين)${E}`, (m) => addDate(m, m[1] === "يومين" ? addDays(today, 2) : m[1] === "اسبوعين" ? addDays(today, 14) : addMonthsClamped(today, 2), 8));
    // next week / next month / next year (+7 days / +1 month / +1 year)
    each(`${B}next\\s+(week|month|year)${E}`, (m) => addDate(m, m[1] === "week" ? addDays(today, 7) : m[1] === "month" ? addMonthsClamped(today, 1) : addMonthsClamped(today, 12), 6));
    each(`${B}(?:ال)?(اسبوع|شهر|سنه|عام)\\s+(?:الجاي|القادم|الجايه|القادمه|المقبل|اللي\\s+جاي)${E}`, (m) => addDate(m, m[1] === "اسبوع" ? addDays(today, 7) : m[1] === "شهر" ? addMonthsClamped(today, 1) : addMonthsClamped(today, 12), 6));
    // weekdays. English: "next <wd>", "this <wd>", "on <wd>", or a full name alone; short forms (mon, sat...) need a cue word.
    const EN_FULL = new Set(["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]);
    each(`${B}(next|this|on|coming)?\\s*(${alt(Object.keys(EN_WD))})${E}`, (m) => {
      const w = EN_WD[m[2]];
      if (w === undefined) return;
      const kw = m[1] || "";
      if (!kw && !EN_FULL.has(m[2])) return;
      const lead = m[0].length - m[0].replace(/^\s+/, "").length;
      cands.push({ kind: "date", start: m.index + lead, end: m.index + m[0].length, weight: 5, apply: (r) => { r.dueDate = upcomingWeekday(today, w, kw === "next"); } });
    });
    // arabic: definite form (السبت), or after "يوم"; optional "الجاي/القادم" means strictly after today
    each(`${B}(?:يوم\\s+)?(${alt(Object.keys(AR_WD))})(?:\\s+(الجاي|القادم|الجايه|القادمه|اللي\\s+جاي))?${E}`, (m) => {
      const w = AR_WD[m[1]];
      if (w === undefined) return;
      const hasYom = /^يوم/.test(m[0]);
      if (!hasYom && !m[1].startsWith("ال")) return;
      cands.push({ kind: "date", start: m.index, end: m.index + m[0].length, weight: 5, apply: (r) => { r.dueDate = upcomingWeekday(today, w, Boolean(m[2])); } });
    });
    // month names: "dec 5", "5 december", "5th of december", "december 5th 2026"
    each(`${B}(${MONTH_ALL})\\s+${NUM}(?:st|nd|rd|th)?(?:\\s*,?\\s+(\\d{4}))?${E}`, (m) => {
      const mo = monthNum(m[1]); const d = +m[2];
      if (mo === undefined) return;
      if (m[3]) addDate(m, keyOf(+m[3], mo, d), 7);
      else addDate(m, monthDayUpcoming(today, mo, d), 7);
    });
    each(`${B}(?:the\\s+)?${NUM}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTH_ALL})(?:\\s*,?\\s+(\\d{4}))?${E}`, (m) => {
      const mo = monthNum(m[2]); const d = +m[1];
      if (mo === undefined) return;
      if (m[3]) addDate(m, keyOf(+m[3], mo, d), 7);
      else addDate(m, monthDayUpcoming(today, mo, d), 7);
    });
    // iso
    each(`${B}(\\d{4})-(\\d{2})-(\\d{2})${E}`, (m) => addDate(m, keyOf(+m[1], +m[2], +m[3]), 9));
    // slash dates only when the order is declared
    const order = opts.dateOrder ?? "dmy";
    if (order !== "none") {
      each(`${B}${NUM}/${NUM}(?:/(\\d{4}))?${E}`, (m) => {
        const a = +m[1], b = +m[2];
        const [d, mo] = order === "dmy" ? [a, b] : [b, a];
        if (m[3]) addDate(m, keyOf(+m[3], mo, d), 7);
        else addDate(m, monthDayUpcoming(today, mo, d), 7);
      });
    }
  }

  // ----- time -----
  if (!off.has("time")) {
    const addTime = (m: RegExpExecArray, hh: number, mm: number, weight = 5) => {
      if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return;
      const t = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
      cands.push({ kind: "time", start: m.index, end: m.index + m[0].length, weight, apply: (r) => { r.dueTime = t; } });
    };
    const to24 = (h: number, mer: string | undefined): number | null => {
      if (!mer) return h;
      const pm = /^(?:p|م|مساء|مساءا|العصر|عصرا|بالليل|ليلا|المغرب|الظهر|ظهرا|بعد\s+الظهر)/.test(mer) || mer === "pm" || mer === "p.m.";
      if (h < 1 || h > 12) return null;
      if (pm) return h === 12 ? 12 : h + 12;
      return h === 12 ? 0 : h;
    };
    const MER = "(a\\.?m\\.?|p\\.?m\\.?|ص|م|صباحا|الصبح|صباحاً|مساء|مساءا|مساءً|العصر|عصرا|بالليل|ليلا|الظهر|ظهرا|المغرب|بعد\\s+الظهر)";
    const clean = (s: string | undefined) => (s || "").replace(/\./g, "").replace(/\s+/g, " ").replace(/[ًٌٍ]/g, "");
    // 5:30pm, 17:30, at 5:30
    each(`${B}(?:at\\s+|الساعه\\s+|الساعة\\s+|@\\s*)?(\\d{1,2}):(\\d{2})\\s*${MER}?[\\u064B-\\u0652]*${E}`, (m) => {
      const mer = clean(m[3]);
      const h = to24(+m[1], mer || undefined);
      if (h === null) return;
      addTime(m, h, +m[2], 7);
    });
    // 5pm, at 5pm, 5 pm, الساعة 5 مساء, 5 العصر
    each(`${B}(?:at\\s+|الساعه\\s+|الساعة\\s+|@\\s*)?(\\d{1,2})\\s*${MER}[\\u064B-\\u0652]*${E}`, (m) => {
      const h = to24(+m[1], clean(m[2]));
      if (h === null) return;
      addTime(m, h, 0, 6);
    });
    // 24h with the word "at"/الساعة and a number above 12 is clear: "at 17"
    each(`${B}(?:at|الساعه|الساعة)\\s+(1[3-9]|2[0-3])${E}(?!\\s*:)`, (m) => addTime(m, +m[1], 0, 5));
    each(`${B}noon${E}`, (m) => addTime(m, 12, 0, 5));
    each(`${B}midnight${E}`, (m) => addTime(m, 0, 0, 5));
    each(`${B}(?:بعد\\s+)?(?:الظهر)${E}(?!\\s*\\d)`, (m) => { if (!/بعد/.test(m[0])) addTime(m, 12, 0, 3); });
  }

  // ----- priority -----
  if (!off.has("priority")) {
    const P: Record<string, QuickAddResult["priority"]> = { urgent: "urgent", high: "high", medium: "medium", med: "medium", low: "low", "1": "high", "2": "medium", "3": "low", "عاجل": "urgent", "عالي": "high", "مرتفع": "high", "متوسط": "medium", "منخفض": "low", "واطي": "low" };
    each(`(?<![\\p{L}\\p{N}_!])!(urgent|high|medium|med|low|[123]|عاجل|عالي|مرتفع|متوسط|منخفض|واطي)${E}`, (m) => {
      const p = P[m[1]];
      cands.push({ kind: "priority", start: m.index, end: m.index + m[0].length, weight: 20, apply: (r) => { r.priority = p; } });
    });
  }

  // ----- tags -----
  if (!off.has("tag")) {
    each(`(?<![\\p{L}\\p{N}_#&])#([\\p{L}\\p{N}_][\\p{L}\\p{N}_-]*)`, (m) => {
      const tag = text.slice(m.index + 1, m.index + m[0].length);
      cands.push({ kind: "tag", start: m.index, end: m.index + m[0].length, weight: 20, apply: (r) => { if (!r.tags.includes(tag)) r.tags.push(tag); } });
    });
  }

  // ----- choose non-overlapping candidates: higher weight, then longer span, then earlier -----
  const order = [...cands].sort((a, b) => b.weight - a.weight || (b.end - b.start) - (a.end - a.start) || a.start - b.start);
  const taken: Cand[] = [];
  for (const c of order) {
    // at most one date, one time, one repeat, one priority (tags can repeat)
    if (c.kind !== "tag" && taken.some((t) => t.kind === c.kind)) continue;
    if (taken.some((t) => c.start < t.end && t.start < c.end)) continue;
    taken.push(c);
  }
  taken.sort((a, b) => a.start - b.start);

  const res: QuickAddResult = { title: "", tags: [], matches: [] };
  for (const c of taken) {
    c.apply(res);
    res.matches.push({ kind: c.kind, start: c.start, end: c.end, text: text.slice(c.start, c.end) });
  }

  // A repeat on weekdays with no explicit date starts on the next such weekday (today counts).
  if (res.repeatRule && !res.dueDate) {
    const r = res.repeatRule;
    if (r.freq === "weekly" && r.byWeekday) {
      for (let i = 0; i < 7; i++) {
        const k = addDays(today, i);
        if (r.byWeekday.includes(weekdayOf(k))) { res.dueDate = k; break; }
      }
    }
  }

  // Title: the text with the matched spans removed (plus a connector word right before a date/time/repeat phrase), then tidied.
  const CONNECTOR = /(?:^|\s)(?:on|at|in|by|from|until|due|يوم|في|الساعه|الساعة)\s*$/i;
  let title = "";
  let pos = 0;
  for (const m of res.matches) {
    let start = m.start;
    if (m.kind === "date" || m.kind === "time" || m.kind === "repeat") {
      const before = text.slice(pos, start);
      const cm = CONNECTOR.exec(before);
      if (cm) start = pos + cm.index;
    }
    title += text.slice(pos, start);
    pos = m.end;
  }
  title += text.slice(pos);
  res.title = title.replace(/\s+/g, " ").replace(/\s+([,.;:?،])/g, "$1").replace(/[\s,;،-]+$/, "").replace(/^[\s,;،-]+/, "").trim();
  if (res.title === "" && text.trim() !== "") res.title = text.trim();
  if (res.dueDate && !isDateKey(res.dueDate)) delete res.dueDate;
  return res;
}
