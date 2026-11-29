import { useStrideStore } from "@stride/shared";

/** Web-only labels for the calendar page. Kept local because lib/i18n.ts is owned by another workstream. */
const EN = {
  title: "Calendar",
  today: "Today",
  prevMonth: "Previous month",
  nextMonth: "Next month",
  insights: "Month at a glance",
  dueItems: "Due",
  doneItems: "Done",
  task: "Task",
  completed: "Done",
  noItems: "No items for this day",
  items: "items",
  dueAt: "Due at",
  priorityHigh: "High priority",
  priorityUrgent: "Urgent",
  grid: "Calendar month",
  completedOn: "Completed this day",
  habitsDone: "Habits done",
  habits: "Habit",
};

const AR: Record<keyof typeof EN, string> = {
  title: "التقويم",
  today: "اليوم",
  prevMonth: "الشهر السابق",
  nextMonth: "الشهر التالي",
  insights: "نظرة على الشهر",
  dueItems: "مستحقة",
  doneItems: "مكتملة",
  task: "مهمة",
  completed: "مكتملة",
  noItems: "لا عناصر لهذا اليوم",
  items: "عناصر",
  dueAt: "تستحق عند",
  priorityHigh: "أولوية عالية",
  priorityUrgent: "عاجل",
  grid: "شهر التقويم",
  completedOn: "اكتملت في هذا اليوم",
  habitsDone: "عادات تمت",
  habits: "عادة",
};

export type CalendarTextKey = keyof typeof EN;

export function useCalendarText(): (key: CalendarTextKey) => string {
  const lang = useStrideStore((s) => s.settings.lang);
  const dict = lang === "ar" ? AR : EN;
  return (key) => dict[key];
}

/** Sunday-first, as on desktop (CalendarView.jsx line 216). Short names for the header row. */
export function weekdayLabels(lang: string): string[] {
  return lang === "ar" ? ["ح", "ن", "ث", "ر", "خ", "ج", "س"] : ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
}

export function monthTitle(year: number, month0: number, lang: string): string {
  return new Date(year, month0, 1).toLocaleDateString(lang === "ar" ? "ar" : "en", { month: "long", year: "numeric" });
}

/** Long label for a "YYYY-MM-DD" key. Parsed as local midnight, as on desktop (line 231). */
export function dayTitle(key: string, lang: string): string {
  try {
    return new Date(`${key}T00:00:00`).toLocaleDateString(lang === "ar" ? "ar" : "en", { weekday: "long", day: "numeric", month: "short" });
  } catch {
    return key;
  }
}
