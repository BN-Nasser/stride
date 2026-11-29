import { useStrideStore } from "@stride/shared";

/** Web-only labels for the Courses page. Kept local because lib/i18n.ts is owned by another workstream. */
const EN = {
  courses: "Courses",
  coursesSub: "Courses, sessions and the lessons inside them.",
  newCourse: "New course name",
  addCourse: "Add course",
  folder: "Folder",
  noFolder: "No folder",
  noCourses: "No courses yet. Add one above.",
  sessions: "Sessions",
  newSession: "New session name",
  addSession: "Add session",
  noSessions: "No sessions yet.",
  newLesson: "New item",
  addLesson: "Add",
  remove: "Remove",
  deleteCourse: "Delete course",
  confirmDeleteCourse: "Delete this course and all its sessions? This cannot be undone.",
  open: "Open",
  back: "All courses",
  locked: "Locked",
  items: "items",
  untitledSession: "Session",
  subItem: "Add sub-item",
  rename: "Rename",
  save: "Save",
  cancel: "Cancel",
  deleteSession: "Delete session",
  confirmDeleteSession: "Delete this session and its items? This cannot be undone.",
  sessionsDone: "sessions done",
  sessionDone: "Done",
};

const AR: Record<keyof typeof EN, string> = {
  courses: "الكورسات",
  coursesSub: "الكورسات والجلسات والدروس بداخلها.",
  newCourse: "اسم الكورس الجديد",
  addCourse: "إضافة كورس",
  folder: "المجلد",
  noFolder: "بدون مجلد",
  noCourses: "لا توجد كورسات بعد. أضف واحدا بالأعلى.",
  sessions: "الجلسات",
  newSession: "اسم الجلسة الجديدة",
  addSession: "إضافة جلسة",
  noSessions: "لا توجد جلسات بعد.",
  newLesson: "عنصر جديد",
  addLesson: "إضافة",
  remove: "حذف",
  deleteCourse: "حذف الكورس",
  confirmDeleteCourse: "حذف هذا الكورس وكل جلساته؟ لا يمكن التراجع.",
  open: "فتح",
  back: "كل الكورسات",
  locked: "مقفل",
  items: "عناصر",
  untitledSession: "جلسة",
  subItem: "إضافة عنصر فرعي",
  rename: "إعادة تسمية",
  save: "حفظ",
  cancel: "إلغاء",
  deleteSession: "حذف الجلسة",
  confirmDeleteSession: "حذف هذه الجلسة وعناصرها؟ لا يمكن التراجع.",
  sessionsDone: "جلسات مكتملة",
  sessionDone: "مكتملة",
};

export type CourseTextKey = keyof typeof EN;

export function useCourseText(): (key: CourseTextKey) => string {
  const lang = useStrideStore((s) => s.settings.lang);
  const dict = lang === "ar" ? AR : EN;
  return (key) => dict[key];
}

export const COURSE_FIELD =
  "rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white";

/** Number of finished sessions that still exist, for display only. Uses the shared helper on the stored value. */
export function finishedSessionCount(finished: number[], sessionCount: number): number {
  return finished.filter((i) => i < sessionCount).length;
}
