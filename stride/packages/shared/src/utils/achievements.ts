/**
 * P04: achievements. Pure scoring over what the app already counts - tasks finished,
 * days in a row, focus time, notes, habit check-ins. Nothing is stored: the badges
 * are recomputed from the current data, so they cannot drift from it.
 */
export interface AchievementInput {
  tasksDone: number;
  bestDayDone: number;
  streakDays: number;
  focusMinutes: number;
  notes: number;
  habitChecks: number;
}

export interface Achievement {
  id: string;
  label: string;
  labelAr: string;
  hint: string;
  hintAr: string;
  value: number;
  target: number;
  points: number;
  unlocked: boolean;
}

const BADGES: { id: string; label: string; labelAr: string; hint: string; hintAr: string; target: number; points: number; of: keyof AchievementInput }[] = [
  { id: "first", label: "First one done", labelAr: "أول واحدة", hint: "Finish a task", hintAr: "خلّص مهمة", target: 1, points: 5, of: "tasksDone" },
  { id: "ten", label: "Ten down", labelAr: "عشرة خلصوا", hint: "Finish 10 tasks", hintAr: "خلّص ١٠ مهام", target: 10, points: 10, of: "tasksDone" },
  { id: "fifty", label: "Fifty down", labelAr: "خمسين خلصوا", hint: "Finish 50 tasks", hintAr: "خلّص ٥٠ مهمة", target: 50, points: 25, of: "tasksDone" },
  { id: "hundred", label: "Century", labelAr: "المية", hint: "Finish 100 tasks", hintAr: "خلّص ١٠٠ مهمة", target: 100, points: 50, of: "tasksDone" },
  { id: "bigDay", label: "Big day", labelAr: "يوم كبير", hint: "Finish 8 tasks in one day", hintAr: "خلّص ٨ مهام في يوم", target: 8, points: 20, of: "bestDayDone" },
  { id: "streak3", label: "Three in a row", labelAr: "تلاتة ورا بعض", hint: "Finish something 3 days in a row", hintAr: "خلّص حاجة ٣ أيام ورا بعض", target: 3, points: 15, of: "streakDays" },
  { id: "streak7", label: "A full week", labelAr: "أسبوع كامل", hint: "Finish something 7 days in a row", hintAr: "خلّص حاجة ٧ أيام ورا بعض", target: 7, points: 30, of: "streakDays" },
  { id: "streak30", label: "A month of days", labelAr: "شهر كامل", hint: "Finish something 30 days in a row", hintAr: "خلّص حاجة ٣٠ يوم ورا بعض", target: 30, points: 100, of: "streakDays" },
  { id: "focus60", label: "An hour of focus", labelAr: "ساعة تركيز", hint: "Focus for 60 minutes", hintAr: "ركّز ٦٠ دقيقة", target: 60, points: 10, of: "focusMinutes" },
  { id: "focus600", label: "Ten hours of focus", labelAr: "عشر ساعات تركيز", hint: "Focus for 10 hours in total", hintAr: "ركّز ١٠ ساعات", target: 600, points: 40, of: "focusMinutes" },
  { id: "notes25", label: "Notebook going", labelAr: "الدفتر شغال", hint: "Write 25 notes", hintAr: "اكتب ٢٥ ملاحظة", target: 25, points: 15, of: "notes" },
  { id: "habit50", label: "Habit builder", labelAr: "باني العادات", hint: "Check a habit 50 times", hintAr: "علّم على عادة ٥٠ مرة", target: 50, points: 20, of: "habitChecks" },
];

const count = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
};

/** Every badge with its progress, in a fixed order so the grid does not jump around. */
export function achievementList(input: Partial<AchievementInput> | null | undefined): Achievement[] {
  const src = input || {};
  return BADGES.map((b) => {
    const value = count((src as Record<string, unknown>)[b.of]);
    return {
      id: b.id,
      label: b.label,
      labelAr: b.labelAr,
      hint: b.hint,
      hintAr: b.hintAr,
      value: Math.min(value, b.target),
      target: b.target,
      points: b.points,
      unlocked: value >= b.target,
    };
  });
}

export function achievementScore(list: Achievement[]): number {
  return (list || []).reduce((sum, a) => sum + (a.unlocked ? a.points : 0), 0);
}

/** Level 1 at 0 points, then one level per 50 points. */
export function achievementLevel(score: number): { level: number; intoLevel: number; nextAt: number } {
  const s = count(score);
  const per = 50;
  return { level: Math.floor(s / per) + 1, intoLevel: s % per, nextAt: (Math.floor(s / per) + 1) * per };
}

const dayMs = (key: string): number | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ""));
  if (!m) return null;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isFinite(t) ? t : null;
};

/** Tasks finished per day and the longest run of consecutive days with at least one. */
export function completionStats(tasks: { done?: boolean; completedOn?: string | null }[] | null | undefined): { tasksDone: number; bestDayDone: number; streakDays: number } {
  const perDay = new Map<string, number>();
  let tasksDone = 0;
  for (const t of tasks || []) {
    if (!t || !t.done) continue;
    tasksDone += 1;
    const key = typeof t.completedOn === "string" ? t.completedOn : "";
    if (dayMs(key) === null) continue;
    perDay.set(key, (perDay.get(key) || 0) + 1);
  }
  const bestDayDone = [...perDay.values()].reduce((max, n) => Math.max(max, n), 0);
  const days = [...perDay.keys()].map(dayMs).filter((n): n is number => n !== null).sort((a, b) => a - b);
  let streak = 0;
  let run = 0;
  let prev: number | null = null;
  for (const day of days) {
    run = prev !== null && day - prev === 86400000 ? run + 1 : 1;
    streak = Math.max(streak, run);
    prev = day;
  }
  return { tasksDone, bestDayDone, streakDays: streak };
}
