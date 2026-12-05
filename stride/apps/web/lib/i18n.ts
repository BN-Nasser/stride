"use client";

import { useEffect } from "react";
import { ACCENT_PRESETS, useStrideStore } from "@stride/shared";

export type Lang = "en" | "ar";

/** Strings for the web app (shell, Settings and the six app pages). Quill editor toolbar tooltips and the graph node labels stay as stored. */
const DICT = {
  en: {
    dashboard: "Dashboard", tasks: "Tasks", habits: "Habits", notes: "Notes", stats: "Stats", graph: "Graph",
    settings: "Settings", signOut: "Sign out", loading: "Loading…", redirecting: "Redirecting…",
    demo: "Demo · add Firebase keys",
    theme: "Theme", light: "Light", dark: "Dark", system: "System",
    accent: "Accent color", language: "Language", languageHint: "Applies to the app shell and pages. Editor toolbar tooltips are still English.",
    notifications: "Notifications", notificationsHint: "Browser notifications for reminders (request permission).",
    smartQuickAdd: "Smart quick add", smartQuickAddHint: "Reads dates, priorities and #tags out of the new-task title on the web. Off by default.",
    enableNotifications: "Enable notifications", export: "Export", exportBtn: "Download all data as JSON",
    developer: "Developer", repository: "Repository", githubProfile: "GitHub profile", linkedin: "LinkedIn",
    danger: "Danger zone", deleteAll: "Delete all my data",
    syncedLists: "Synced lists", deviceOnly: "Synced with your account",
    syncedListsHint: "Saved filters, tag definitions, task defaults and calendar color rules. They sync across the devices on this account while you are signed in. The copy in this browser is the source of truth.",
    listSavedFilters: "Saved filters", listTagDefs: "Tag definitions", listTaskDefaults: "Task defaults", listColorRules: "Calendar color rules",
    entriesN: "entries", unreadableList: "unreadable, left untouched",
    savedFilters: "Saved filters", noSavedFilters: "No saved filters yet.", filterName: "Filter name", saveCurrentFilter: "Save current filter", deleteFilter: "Delete filter",
    syncChoose: "Choose what to sync", syncChooseHint: "Ticked lists sync across this account's devices while you are signed in. Unticked lists stay on this device only.",
    dashSub: "Overview of your productivity.", productivity: "Productivity", score: "0–100 score", total: "total", unitTasks: "tasks", saved: "saved",
    doneToday: "Done today", goTasks: "Go to tasks",
    tasksSub: "Create, filter, reorder, and complete tasks.", fAll: "all", fOpen: "open", fDone: "done", newTask: "New task title", add: "Add",
    noTasks: "No tasks yet — add one above.", delete: "Delete", toggleDone: "Toggle done",
    habitsSub: "Track streaks and mark today complete.", newHabit: "New habit", markDone: "Mark done", doneBtn: "Done", noHabits: "No habits yet.", daily: "daily",
    editHabit: "Edit habit", daysPerWeek: "Days per week", frequency: "Frequency", reminder: "Reminder", desktopOnly: "fires on desktop only",
    save: "Save", cancel: "Cancel", thisWeek: "this week",
    newNote: "New note", untitled: "Untitled", noteTitle: "Note title", deleteNote: "Delete note", selectNote: "Select or create a note.",
    editorPlaceholder: "Write with headings, lists, code blocks…", saving: "Saving…", savedState: "Saved",
    noteToolbar: "Note formatting", undo: "Undo", redo: "Redo", insertBlock: "Insert block", noMatches: "No matches",
    searchNotes: "Search notes", folders: "Folders", allNotes: "All notes", newFolder: "New folder", noteFolder: "Folder",
    pinNote: "Pin", unpinNote: "Unpin", exportHtml: "Export HTML", printNote: "Print", noNotesMatch: "No notes match.",
    statistics: "Statistics", productivityScore: "Productivity score", daysShort: "D", tasksPerDay: "Tasks completed / day", habitTouches: "Habit touches (all-time counts)", byPriority: "Tasks by priority",
    pLow: "low", pMed: "med", pHigh: "high", pUrgent: "urgent",
    subtasks: "Subtasks", addSubtask: "Add a subtask", addChildSubtask: "Add a nested subtask", removeSubtask: "Remove subtask",
    restoreKind: "restore", kindDate: "date", kindTime: "time", kindRepeat: "repeat", kindPriority: "priority", kindTag: "tag",
    quickAddExample: "e.g. report tomorrow 5pm !high #work",
    confirm1: "Delete ALL local Stride data in this browser?", confirm2: "This cannot be undone. Continue?",
  },
  ar: {
    dashboard: "لوحة التحكم", tasks: "المهام", habits: "العادات", notes: "الملاحظات", stats: "الإحصائيات", graph: "الرسم البياني",
    settings: "الإعدادات", signOut: "تسجيل الخروج", loading: "جارٍ التحميل…", redirecting: "جارٍ إعادة التوجيه…",
    demo: "وضع تجريبي · أضف مفاتيح Firebase",
    theme: "السمة", light: "فاتح", dark: "داكن", system: "النظام",
    accent: "لون التمييز", language: "اللغة", languageHint: "يُطبَّق على إطار التطبيق وصفحاته. تلميحات شريط محرر الملاحظات ما زالت بالإنجليزية.",
    notifications: "الإشعارات", notificationsHint: "إشعارات المتصفح للتذكيرات (يتطلب إذنًا).",
    smartQuickAdd: "إضافة سريعة ذكية", smartQuickAddHint: "تفهم التاريخ والأولوية والوسوم داخل عنوان المهمة الجديدة على الويب. معطَّلة افتراضيًا.",
    enableNotifications: "تفعيل الإشعارات", export: "التصدير", exportBtn: "تنزيل كل البيانات بصيغة JSON",
    developer: "المطوّر", repository: "المستودع", githubProfile: "حساب GitHub", linkedin: "لينكدإن",
    danger: "منطقة الخطر", deleteAll: "حذف كل بياناتي",
    syncedLists: "القوائم المتزامنة", deviceOnly: "متزامنة مع حسابك",
    syncedListsHint: "الفلاتر المحفوظة وتعريفات الوسوم والإعدادات الافتراضية للمهام وقواعد ألوان التقويم. تتم مزامنتها بين أجهزة هذا الحساب أثناء تسجيل الدخول. النسخة في هذا المتصفح هي المرجع.",
    listSavedFilters: "الفلاتر المحفوظة", listTagDefs: "تعريفات الوسوم", listTaskDefaults: "الإعدادات الافتراضية للمهام", listColorRules: "قواعد ألوان التقويم",
    entriesN: "عنصر", unreadableList: "غير مقروءة، لم تُعدَّل",
    savedFilters: "الفلاتر المحفوظة", noSavedFilters: "لا توجد فلاتر محفوظة بعد.", filterName: "اسم الفلتر", saveCurrentFilter: "حفظ الفلتر الحالي", deleteFilter: "حذف الفلتر",
    syncChoose: "اختر ما تريد مزامنته", syncChooseHint: "القوائم المحددة تتم مزامنتها بين أجهزة هذا الحساب أثناء تسجيل الدخول. القوائم غير المحددة تبقى على هذا الجهاز فقط.",
    dashSub: "نظرة عامة على إنتاجيتك.", productivity: "الإنتاجية", score: "من 0 إلى 100", total: "الإجمالي", unitTasks: "مهام", saved: "محفوظة",
    doneToday: "أُنجزت اليوم", goTasks: "اذهب إلى المهام",
    tasksSub: "أنشئ المهام وصفّها ورتّبها وأكملها.", fAll: "الكل", fOpen: "المفتوحة", fDone: "المنجزة", newTask: "عنوان مهمة جديدة", add: "إضافة",
    noTasks: "لا توجد مهام بعد — أضف واحدة بالأعلى.", delete: "حذف", toggleDone: "تبديل الإنجاز",
    habitsSub: "تابع سلاسلك وأكمل عادات اليوم.", newHabit: "عادة جديدة", markDone: "إتمام", doneBtn: "تم", noHabits: "لا توجد عادات بعد.", daily: "يومي",
    editHabit: "تعديل العادة", daysPerWeek: "أيام في الأسبوع", frequency: "التكرار", reminder: "التذكير", desktopOnly: "يُطلَق على سطح المكتب فقط",
    save: "حفظ", cancel: "إلغاء", thisWeek: "هذا الأسبوع",
    newNote: "ملاحظة جديدة", untitled: "بدون عنوان", noteTitle: "عنوان الملاحظة", deleteNote: "حذف الملاحظة", selectNote: "اختر ملاحظة أو أنشئ واحدة.",
    editorPlaceholder: "اكتب بعناوين وقوائم وكتل برمجية…", saving: "جارٍ الحفظ…", savedState: "تم الحفظ",
    noteToolbar: "تنسيق الملاحظة", undo: "تراجع", redo: "إعادة", insertBlock: "إدراج كتلة", noMatches: "لا نتائج",
    searchNotes: "ابحث في الملاحظات", folders: "المجلدات", allNotes: "كل الملاحظات", newFolder: "مجلد جديد", noteFolder: "المجلد",
    pinNote: "تثبيت", unpinNote: "إلغاء التثبيت", exportHtml: "تصدير HTML", printNote: "طباعة", noNotesMatch: "لا توجد ملاحظات مطابقة.",
    statistics: "الإحصائيات", productivityScore: "درجة الإنتاجية", daysShort: " يوم", tasksPerDay: "المهام المنجزة يوميًا", habitTouches: "مرات تنفيذ العادات (إجمالي)", byPriority: "المهام حسب الأولوية",
    pLow: "منخفضة", pMed: "متوسطة", pHigh: "عالية", pUrgent: "عاجلة",
    subtasks: "مهام فرعية", addSubtask: "أضف مهمة فرعية", addChildSubtask: "أضف مهمة فرعية داخلية", removeSubtask: "إزالة المهمة الفرعية",
    restoreKind: "إرجاع", kindDate: "تاريخ", kindTime: "وقت", kindRepeat: "تكرار", kindPriority: "أولوية", kindTag: "وسم",
    quickAddExample: "مثال: تقرير غدا 5م !high #عمل",
    confirm1: "هل تريد حذف كل بيانات Stride المحلية في هذا المتصفح؟", confirm2: "لا يمكن التراجع عن هذا. هل تريد المتابعة؟",
  },
} as const;

export type Key = keyof (typeof DICT)["en"];

export function useLang(): Lang {
  const lang = useStrideStore((s) => s.settings.lang);
  return lang === "ar" ? "ar" : "en";
}

export function useT() {
  const lang = useLang();
  return (k: Key): string => DICT[lang][k];
}

export function accentColor(id: string | undefined): string {
  return ACCENT_PRESETS.find((a) => a.id === id)?.color ?? ACCENT_PRESETS[0].color;
}

/** Mirrors the saved language and accent onto <html> (dir, lang, --stride-accent). */
export function useApplyPrefs() {
  const lang = useLang();
  const accent = useStrideStore((s) => s.settings.accent);
  useEffect(() => {
    const el = document.documentElement;
    el.lang = lang;
    el.dir = lang === "ar" ? "rtl" : "ltr";
    el.style.setProperty("--stride-accent", accentColor(accent));
  }, [lang, accent]);
}
