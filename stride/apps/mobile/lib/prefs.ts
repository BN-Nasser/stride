import { ACCENT_PRESETS, useStrideStore } from "@stride/shared";

export type Lang = "en" | "ar";

/** Strings for the mobile app. Screens listed in languageHint are bilingual; the rest are still English. */
const DICT = {
  en: {
    settings: "Settings", signedInAs: "Signed in as", notSignedIn: "Not signed in — cloud sync is off until you log in.",
    email: "Email", github: "GitHub", linkedin: "LinkedIn", repo: "Repo",
    language: "Language", languageHint: "Applies to Settings, the tab bar, Pomodoro, and parts of Tasks and Habits. Notes, Stats and Explore are still in English.",
    accent: "Accent color", accentHint: "Applies to Settings, the tab bar, and parts of Tasks, Habits and Today. Other screens keep their own colors.",
    graph: "Graph (Explore)", showHabits: "Show habits", showCourses: "Show courses",
    welcome: "Welcome back,", dailyProductivity: "Daily Productivity", habitsLbl: "Habits", doneLbl: "Done", myDay: "My Day", focus: "Focus", deepFocus: "Deep Focus", seePlan: "See Plan", openTasksTitle: "Open tasks", noOpenTasks: "No open tasks yet. Add one in Tasks.", quote: "Stay consistent. Stay focused.", prioHigh: "High priority", prioUrgent: "Urgent", prioMed: "Medium", prioLow: "Low",
    tkAllOpen: "All Open", tkAllTasks: "All tasks", tkHeroSub: "Folders · courses · nested subtasks", tkSearch: "Search title & notes", tkAddTask: "Add a task…", tkNothing: "Nothing here", tkTitle: "Task title",
    hbTitle: "Habits", hbSub: "Daily check-ins, streaks, 7-day glance · long press to archive", hbNew: "New habit name…", hbAdd: "Add", hbEmpty: "Start a streak", hbEmptySub: "Create your first habit — we will track today and the last 7 days.", hbLast7: "Last 7 Days",
    viewAllOpen: "View all {n} open tasks",
    tkDesc: "Description / note", tkTags: "Tags (comma separated)", tkDates: "Dates (YYYY-MM-DD)", tkFolder: "Folder", tkNone: "None", tkPriority: "Priority", tkPinned: "Pinned", tkSave: "Save task", tkToggle: "Toggle completed", tkDeletedElsewhere: "This task was removed or replaced elsewhere. Your edits cannot be saved.", tkChangedElsewhere: "Also changed outside this editor:", tkSaveKeepsEdits: "Saving keeps your edits for those fields.", tkRepeat: "Repeat", rep_none: "No repeat", rep_daily: "Daily", rep_weekdays: "Weekdays", rep_weekly: "Weekly", rep_monthly: "Monthly", ft_today: "Today", ft_next7: "Next 7 days", ft_completed: "Completed", ft_high_priority: "High priority", ft_no_date: "No date", ft_daily_focus: "Daily focus", ft_repeating: "Repeating",
    tabHome: "Home", tabTasks: "Tasks", tabHabits: "Habits", tabNotes: "Notes", tabStats: "Stats", tabExplore: "Explore", tabMore: "More",
    hbEditor: "Habit editor", hbNamePh: "Habit name", hbChangeIcon: "Change icon", hbArchive: "Archive", hbCancel: "Cancel", hbSave: "Save", hbArchiveTitle: "Archive habit", hbHideQ: "Hide this habit from the list?", hbDayStreak: "Day Streak", hbBest: "Best",
    stTitle: "Statistics", stSub: "Live summary from your local workspace", stProductivity: "Productivity", stOpenTasks: "Open tasks", stCompleted: "Completed", stNotes: "Notes", stHabitsToday: "Habits today", stCourseSessions: "Course sessions", stSyncStatus: "Sync status",
    exNavExplore: "Explore", exNavToday: "Today", exNavGraph: "Graph", exNavCourses: "Courses", exNavPomodoro: "Pomodoro", exNavFolders: "Life folders",
    exCommandHub: "Command Hub", exSearchPh: "Search tasks, notes, folders...", exQuickNav: "QUICK NAVIGATION", exTips: "TIPS", exNoResults: "No results found for", exTip1: "Long-press any task to archive it or move it to a different folder.",
    tkAddBtn: "Add", tkClearParent: "Clear \u201cadd under\u201d target", tkSubtasks: "Subtasks", tkRootLevel: "(root level)", tkUnderChild: "(under child)", tkNewRootSub: "New root subtask\u2026", tkNewUnderSub: "New under selected\u2026", tkTagsPh: "work, deep", tkStartPh: "Start", tkDuePh: "Due", tkNewSubfolder: "New subfolder name\u2026", tkAddCourse: "Add a course\u2026", tkAddHabitPh: "Add a habit\u2026", tkPageName: "Page name",
    signOut: "Sign out", goToSignIn: "Go to sign in", exportData: "Export data (share / console)", reset: "Reset onboarding & cache",
  },
  ar: {
    settings: "الإعدادات", signedInAs: "تم تسجيل الدخول بـ", notSignedIn: "لم يتم تسجيل الدخول — المزامنة السحابية متوقفة حتى تسجّل الدخول.",
    email: "البريد", github: "GitHub", linkedin: "لينكدإن", repo: "المستودع",
    language: "اللغة", languageHint: "يُطبَّق على الإعدادات وشريط التبويب والبومودورو وأجزاء من المهام والعادات. ما زالت الملاحظات والإحصائيات واستكشاف بالإنجليزية.",
    accent: "لون التمييز", accentHint: "يُطبَّق على الإعدادات وشريط التبويب وأجزاء من المهام والعادات واليوم. تحتفظ الشاشات الأخرى بألوانها.",
    graph: "الرسم البياني (استكشاف)", showHabits: "إظهار العادات", showCourses: "إظهار المقررات",
    welcome: "أهلًا بعودتك،", dailyProductivity: "الإنتاجية اليومية", habitsLbl: "العادات", doneLbl: "منجزة", myDay: "يومي", focus: "تركيز", deepFocus: "التركيز العميق", seePlan: "عرض الخطة", openTasksTitle: "المهام المفتوحة", noOpenTasks: "لا توجد مهام مفتوحة بعد. أضف واحدة من المهام.", quote: "حافظ على الاستمرار. حافظ على تركيزك.", prioHigh: "أولوية عالية", prioUrgent: "عاجلة", prioMed: "متوسطة", prioLow: "منخفضة",
    tkAllOpen: "كل المفتوحة", tkAllTasks: "كل المهام", tkHeroSub: "مجلدات · مقررات · مهام فرعية متداخلة", tkSearch: "ابحث في العنوان والملاحظات", tkAddTask: "أضف مهمة…", tkNothing: "لا شيء هنا", tkTitle: "عنوان المهمة",
    hbTitle: "العادات", hbSub: "تسجيل يومي، سلاسل، نظرة على 7 أيام · اضغط مطولًا للأرشفة", hbNew: "اسم العادة الجديدة…", hbAdd: "إضافة", hbEmpty: "ابدأ سلسلة", hbEmptySub: "أنشئ أول عادة لك، وسنتتبع اليوم وآخر 7 أيام.", hbLast7: "آخر 7 أيام",
    viewAllOpen: "عرض كل المهام المفتوحة ({n})",
    tkDesc: "الوصف / ملاحظة", tkTags: "الوسوم (مفصولة بفواصل)", tkDates: "التواريخ (YYYY-MM-DD)", tkFolder: "المجلد", tkNone: "بدون", tkPriority: "الأولوية", tkPinned: "مثبّتة", tkSave: "حفظ المهمة", tkToggle: "تبديل الإنجاز", tkDeletedElsewhere: "حُذفت هذه المهمة أو استُبدلت في مكان آخر. لا يمكن حفظ تعديلاتك.", tkChangedElsewhere: "تغيّرت أيضًا خارج هذا المحرر:", tkSaveKeepsEdits: "الحفظ يُبقي تعديلاتك لهذه الحقول.", tkRepeat: "التكرار", rep_none: "بدون تكرار", rep_daily: "يومي", rep_weekdays: "أيام العمل", rep_weekly: "أسبوعي", rep_monthly: "شهري", ft_today: "اليوم", ft_next7: "الـ 7 أيام القادمة", ft_completed: "المكتملة", ft_high_priority: "أولوية عالية", ft_no_date: "بدون تاريخ", ft_daily_focus: "تركيز اليوم", ft_repeating: "متكرر",
    tabHome: "الرئيسية", tabTasks: "المهام", tabHabits: "العادات", tabNotes: "الملاحظات", tabStats: "الإحصائيات", tabExplore: "استكشاف", tabMore: "المزيد",
    hbEditor: "محرر العادة", hbNamePh: "اسم العادة", hbChangeIcon: "تغيير الأيقونة", hbArchive: "أرشفة", hbCancel: "إلغاء", hbSave: "حفظ", hbArchiveTitle: "أرشفة العادة", hbHideQ: "إخفاء هذه العادة من القائمة؟", hbDayStreak: "يوم متواصل", hbBest: "الأفضل",
    stTitle: "الإحصائيات", stSub: "ملخص مباشر من مساحة عملك المحلية", stProductivity: "الإنتاجية", stOpenTasks: "المهام المفتوحة", stCompleted: "المنجزة", stNotes: "الملاحظات", stHabitsToday: "عادات اليوم", stCourseSessions: "جلسات المقررات", stSyncStatus: "حالة المزامنة",
    exNavExplore: "استكشاف", exNavToday: "اليوم", exNavGraph: "الجراف", exNavCourses: "الدورات", exNavPomodoro: "بومودورو", exNavFolders: "مجلدات الحياة",
    exCommandHub: "مركز القيادة", exSearchPh: "ابحث في المهام والملاحظات والمجلدات...", exQuickNav: "التنقل السريع", exTips: "نصائح", exNoResults: "لا توجد نتائج لـ", exTip1: "اضغط مطولًا على أي مهمة لأرشفتها أو نقلها إلى مجلد آخر.",
    tkAddBtn: "إضافة", tkClearParent: "مسح هدف «الإضافة تحت»", tkSubtasks: "المهام الفرعية", tkRootLevel: "(المستوى الجذري)", tkUnderChild: "(تحت عنصر)", tkNewRootSub: "مهمة فرعية جذرية جديدة\u2026", tkNewUnderSub: "جديدة تحت العنصر المحدد\u2026", tkTagsPh: "عمل، تركيز", tkStartPh: "البدء", tkDuePh: "الموعد", tkNewSubfolder: "اسم المجلد الفرعي\u2026", tkAddCourse: "إضافة مقرر\u2026", tkAddHabitPh: "إضافة عادة\u2026", tkPageName: "اسم الصفحة",
    signOut: "تسجيل الخروج", goToSignIn: "الذهاب لتسجيل الدخول", exportData: "تصدير البيانات (مشاركة / وحدة التحكم)", reset: "إعادة ضبط التهيئة والذاكرة المؤقتة",
  },
} as const;

export type Key = keyof (typeof DICT)["en"];

export function useLang(): Lang {
  return useStrideStore((s) => s.settings.lang) === "ar" ? "ar" : "en";
}
export function useT() {
  const lang = useLang();
  return (k: Key): string => DICT[lang][k];
}
export function useAccent(): string {
  const id = useStrideStore((s) => s.settings.accent);
  return (ACCENT_PRESETS.find((a) => a.id === id) ?? ACCENT_PRESETS[0]).color;
}
export { ACCENT_PRESETS };
