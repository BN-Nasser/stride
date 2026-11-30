import { useStrideStore } from "@stride/shared";

/** Web-only labels for the graph page. Kept local because lib/i18n.ts is owned by another workstream. */
const EN = {
  tasks: "Tasks",
  habits: "Habits",
  courses: "Courses",
  empty: "Nothing to show yet. Add tasks, habits or courses.",
  unlinked: "Overview of your items. Links between items are not drawn, because no verified relationship data is used here.",
  listView: "List view",
  showing: "Showing",
  of: "of",
};

const AR: Record<keyof typeof EN, string> = {
  tasks: "المهام",
  habits: "العادات",
  courses: "الدورات",
  empty: "لا يوجد شيء للعرض بعد. أضف مهام أو عادات أو دورات.",
  unlinked: "نظرة عامة على عناصرك. لا تُرسم الروابط بين العناصر لأنه لا توجد بيانات علاقات موثقة هنا.",
  listView: "عرض القائمة",
  showing: "عرض",
  of: "من",
};

export type GraphTextKey = keyof typeof EN;

export function useGraphText(): (key: GraphTextKey) => string {
  const lang = useStrideStore((s) => s.settings.lang);
  const dict = lang === "ar" ? AR : EN;
  return (key) => dict[key];
}
