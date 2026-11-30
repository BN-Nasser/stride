import { useStrideStore } from "@stride/shared";

/** Web-only labels for the habits page. Kept local because lib/i18n.ts is owned by another workstream. */
const EN = {
  remove: "Delete",
  confirmDelete: "Delete this habit and its history?",
  last7: "Last 7 days",
  dayDone: "done",
  dayMissed: "not done",
};

const AR: Record<keyof typeof EN, string> = {
  remove: "حذف",
  confirmDelete: "حذف هذه العادة وسجلها؟",
  last7: "آخر ٧ أيام",
  dayDone: "تمت",
  dayMissed: "لم تتم",
};

export type HabitTextKey = keyof typeof EN;

export function useHabitText(): (key: HabitTextKey) => string {
  const lang = useStrideStore((s) => s.settings.lang);
  const dict = lang === "ar" ? AR : EN;
  return (key) => dict[key];
}
