import { useStrideStore } from "@stride/shared";

/** Web-only labels for the stats page. Kept local because lib/i18n.ts is owned by another workstream. */
const EN = {
  other: "Other",
  noTasks: "No tasks yet.",
  noCompleted: "No tasks completed in this range.",
  noHabits: "No habits yet.",
  noHabitChecks: "No habit check-ins yet.",
  total: "Total",
};

const AR: Record<keyof typeof EN, string> = {
  other: "أخرى",
  noTasks: "لا توجد مهام بعد.",
  noCompleted: "لا توجد مهام مكتملة في هذه الفترة.",
  noHabits: "لا توجد عادات بعد.",
  noHabitChecks: "لا توجد تسجيلات للعادات بعد.",
  total: "الإجمالي",
};

export type StatsTextKey = keyof typeof EN;

export function useStatsText(): (key: StatsTextKey) => string {
  const lang = useStrideStore((s) => s.settings.lang);
  const dict = lang === "ar" ? AR : EN;
  return (key) => dict[key];
}
