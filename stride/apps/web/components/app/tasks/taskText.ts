import { useStrideStore } from "@stride/shared";

/** Web-only labels for the task editor. Kept local because lib/i18n.ts is owned by another workstream. */
const EN = {
  folder: "Folder",
  allFolders: "All folders",
  priority: "Priority",
  start: "Start",
  due: "Due",
  dueTime: "Time",
  tags: "Tags (comma separated)",
  note: "Note",
  subtasks: "Subtasks",
  addSubtask: "Add subtask",
  newSubtaskPlaceholder: "New subtask",
  subtasksOnePerLine: "Subtasks (one per line)",
  details: "Details",
  hideDetails: "Hide details",
  more: "More options",
  less: "Fewer options",
  remove: "Remove",
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
  noFolder: "No folder",
  dragHandle: "Drag to reorder",
  confirmDeleteTask: "Delete this task?",
};

const AR: Record<keyof typeof EN, string> = {
  folder: "المجلد",
  allFolders: "كل المجلدات",
  priority: "الأولوية",
  start: "البداية",
  due: "الاستحقاق",
  dueTime: "الوقت",
  tags: "الوسوم (مفصولة بفاصلة)",
  note: "ملاحظة",
  subtasks: "المهام الفرعية",
  addSubtask: "إضافة مهمة فرعية",
  newSubtaskPlaceholder: "مهمة فرعية جديدة",
  subtasksOnePerLine: "المهام الفرعية (واحدة في كل سطر)",
  details: "التفاصيل",
  hideDetails: "إخفاء التفاصيل",
  more: "خيارات أكثر",
  less: "خيارات أقل",
  remove: "حذف",
  low: "منخفضة",
  medium: "متوسطة",
  high: "عالية",
  urgent: "عاجلة",
  noFolder: "بدون مجلد",
  dragHandle: "اسحب لإعادة الترتيب",
  confirmDeleteTask: "حذف هذه المهمة؟",
};

export type TaskTextKey = keyof typeof EN;

export function useTaskText(): (key: TaskTextKey) => string {
  const lang = useStrideStore((s) => s.settings.lang);
  const dict = lang === "ar" ? AR : EN;
  return (key) => dict[key];
}

export const INPUT_CLASS =
  "rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white";
