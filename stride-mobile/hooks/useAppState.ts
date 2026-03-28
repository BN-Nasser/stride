import { useState, useEffect, useRef, useMemo } from "react";
import { useStorage } from "./useStorage";
import { toDateKey, reorderByIds } from "../utils/helpers";
import { flattenSubtasks, normalizeSubtasks } from "../utils/subtasks";

// Mocking Google Auth and Cloud Sync for now as they require Firebase setup
const useGoogleAuth = () => ({
  user: null,
  loading: false,
  error: "",
  configured: false,
  signIn: async () => {},
  logout: async () => {},
});

const useCloudSync = (args: any) => ({
  status: "idle",
});

export function useAppState({
  ROOT_MY_LIFE_ID,
  ROOT_MY_LIFE_NAME,
  ROOT_CONTENT_FOLDER_ID,
  ROOT_CONTENT_FOLDER_NAME,
  GRAPH_SETTINGS_DEFAULT,
  CORE_FOLDER_PAGES_DEFAULT,
  PAGE_TYPES,
  TODAY,
  COURSES_BASE,
  HABITS_BASE,
  THEMES,
  ACCENTS,
  FONTS,
  DEFAULT_ICONS,
  ICON_POOL,
  T,
}: any) {
  const { user, loading: authLoading, error: authError, configured, signIn, logout } = useGoogleAuth();
  const isDemoMode = !configured;
  const effectiveUser = user || (isDemoMode ? { uid: "local-device", displayName: "Local Mode" } : null);

  const [settings, setSettings, sL] = useStorage("mlpv4_settings", {
    lang: "en",
    theme: "midnight",
    accent: "blue",
    bgStyle: "circuit",
    font: "system",
    iconMode: "specific",
    sideNavPosition: "left",
    bottomNavOrder: ["today", "tasks", "habits", "settings", "more", "notes", "stats", "graph"],
    bottomNavVisible: ["today", "tasks", "habits", "settings", "more"],
    sideNavOrder: ["today", "tasks", "habits", "notes", "stats", "graph", "settings"],
    sideNavVisible: ["today", "tasks", "habits", "notes", "stats", "graph", "settings"],
    railOrder: ["tasks", "today", "calendar", "next7", "notes", "pomodoro", "settings"],
    railVisible: ["tasks", "today", "calendar", "next7", "notes", "pomodoro", "settings"],
    profileDisplayName: "",
    profileAvatarUrl: "",
    profileGender: "",
    customBackgrounds: [],
    notifyChannel: "notification",
    notifySound: "tick",
    pomodoroSound: "focus",
  });

  const [icons, setIcons, iL] = useStorage("mlpv4_icons", DEFAULT_ICONS);
  const [iconLibrary, setIconLibrary, ilL] = useStorage("mlpv4_icon_library", ICON_POOL);
  const [courseDefs, setCourseDefs, cdL] = useStorage("mlpv5_course_defs", COURSES_BASE);
  const [habitDefs, setHabitDefs, hdL] = useStorage("mlpv5_habit_defs", HABITS_BASE);
  const [folders, setFolders, fdL] = useStorage("mlpv4_folders", [
    { id: ROOT_MY_LIFE_ID, name: ROOT_MY_LIFE_NAME, color: "#3b82f6", parentId: null },
    { id: ROOT_CONTENT_FOLDER_ID, name: ROOT_CONTENT_FOLDER_NAME, color: "#f59e0b", parentId: ROOT_MY_LIFE_ID },
  ]);
  const [tasks, setTasks, tkL] = useStorage("mlpv4_tasks", []);
  const [customFilters, setCustomFilters] = useStorage("mlpv4_custom_filters", []);
  const [customTags, setCustomTags] = useStorage("mlpv4_custom_tags", []);
  const [graphSettings, setGraphSettings, gsL] = useStorage("mlpv4_graph_settings", GRAPH_SETTINGS_DEFAULT);
  const [courseProgress, setCourseProgress, pL] = useStorage("mlpv4_prog", {});
  const [subProg, setSubProg, spL] = useStorage("mlpv4_sub", {});
  const [habits, setHabits, hL] = useStorage("mlpv4_hab", {});
  const [habHist, setHabHist] = useStorage("mlpv4_hist", {});
  const [notes, setNotes] = useStorage("mlpv4_notes", {
    version: 2,
    folders: [
      { id: "notes_root", name: "All Notes", parentId: null, createdAt: TODAY }
    ],
    notes: []
  });
  const noteCount = Array.isArray(notes?.notes) ? notes.notes.length : 0;

  const [notificationLog, setNotificationLog] = useStorage("mlpv4_notification_log", []);
  const [coreFolderPages, setCoreFolderPages, cfpL] = useStorage("mlpv4_core_folder_pages", CORE_FOLDER_PAGES_DEFAULT);
  const [folderPages, setFolderPages, fpL] = useStorage("mlpv4_folder_pages", [
    { id: "courses", name: "Courses", nameAr: "كورسَات", folderId: ROOT_MY_LIFE_ID, pageType: "courses" },
    { id: "habits", name: "Habits", nameAr: "العادات", folderId: ROOT_MY_LIFE_ID, pageType: "habits" }
  ]);
  const [folderPageItems, setFolderPageItems, fpiL] = useStorage("mlpv4_folder_page_items", {});
  const [folderPageNotebooks, setFolderPageNotebooks] = useStorage("mlpv4_folder_page_notebooks", {});
  const [recStart, setRecStart, rL] = useStorage("mlpv4_rec", TODAY);

  // UI State
  const [tab, setTab] = useState("today");
  const [todayFocusDate, setTodayFocusDate] = useState(() => toDateKey());
  const [liveTodayKey, setLiveTodayKey] = useState(() => toDateKey());
  const [activeFolderId, setActiveFolderId] = useState(ROOT_MY_LIFE_ID);
  const [activeFolderPageId, setActiveFolderPageId] = useState("tasks");
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [sidebarSelection, setSidebarSelection] = useState({ type: null as string | null, id: null as string | null });
  const [openSubtaskId, setOpenSubtaskId] = useState<string | null>(null);

  // NEW: Today View State
  const [todayOpen, setTodayOpen] = useState({ timeline: true, habits: true, study: true });
  const [expandedTodayTaskId, setExpandedTodayTaskId] = useState<string | null>(null);
  const [dragTodayTaskId, setDragTodayTaskId] = useState<string | null>(null);

  // NEW: Folder State
  const [folderCollapsed, setFolderCollapsed] = useState<Record<string, boolean>>({});
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editingFolderName, setEditingFolderName] = useState("");
  const [editingFolderColor, setEditingFolderColor] = useState("");
  const [editingFolderIcon, setEditingFolderIcon] = useState("");
  const [addingChildForId, setAddingChildForId] = useState<string | null>(null);
  const [newChildFolderName, setNewChildFolderName] = useState("");
  const [newRootFolderName, setNewRootFolderName] = useState("");

  // NEW: Page State
  const [sidebarAddingPage, setSidebarAddingPage] = useState<string | null>(null);
  const [newFolderPageName, setNewFolderPageName] = useState("");
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [editingPageName, setEditingPageName] = useState("");

  // NEW: Course State
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [editingCourseName, setEditingCourseName] = useState("");
  const [editingSessionRef, setEditingSessionRef] = useState<{courseId: string, sessionIndex: number} | null>(null);
  const [editingSessionName, setEditingSessionName] = useState("");
  const [editingSubtaskRef, setEditingSubtaskRef] = useState<any>(null);
  const [editingSubtaskName, setEditingSubtaskName] = useState("");
  const [newCourseInlineName, setNewCourseInlineName] = useState("");
  const [sidebarCourseExpSession, setSidebarCourseExpSession] = useState<number | null>(null);
  const [sidebarCourseNewSubInput, setSidebarCourseNewSubInput] = useState("");
  const [sidebarCourseNewSessionInput, setSidebarCourseNewSessionInput] = useState("");

  // NEW: Habit State
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [editingHabitName, setEditingHabitName] = useState("");
  const [habitEditorId, setHabitEditorId] = useState<string | null>(null);
  const [habitEditorDraft, setHabitEditorDraft] = useState({
    name: "", targetDays: 7, color: "#10b981", iconKey: "",
    duration: "forever", durationDays: null as number | null, startDate: null as string | null,
    reminderEnabled: false, reminderTime: "08:00", reminderDays: [0, 1, 2, 3, 4, 5, 6],
    reminderSound: "default", note: ""
  });
  const [newHabitInlineName, setNewHabitInlineName] = useState("");

  // NEW: Task Sidebar State
  const [sidebarTaskTitle, setSidebarTaskTitle] = useState("");
  const [sidebarTaskSubInput, setSidebarTaskSubInput] = useState("");
  const [sidebarHabitName, setSidebarHabitName] = useState("");
  const [sidebarCourseName, setSidebarCourseName] = useState("");
  const [folderPageItemInput, setFolderPageItemInput] = useState("");
  const [expSubtaskTaskId, setExpSubtaskTaskId] = useState<string | null>(null);

  // NEW: Notifications & Undo
  const [gentleTaskNotice, setGentleTaskNotice] = useState<string | null>(null);
  const [undoStack, setUndoStack] = useState<any[]>([]);
  const MAX_UNDO = 20;

  const pushUndo = (snapshot: any) => {
    setUndoStack(prev => [snapshot, ...prev.slice(0, MAX_UNDO - 1)]);
  };

  const undo = () => {
    setUndoStack(prev => {
      if (!prev.length) return prev;
      const [last, ...rest] = prev;
      if (last.tasks) setTasks(last.tasks);
      if (last.habits) setHabits(last.habits);
      if (last.courseDefs) setCourseDefs(last.courseDefs);
      if (last.progress) setCourseProgress(last.progress);
      if (last.subProg) setSubProg(last.subProg);
      return rest;
    });
    setGentleTaskNotice(null);
  };

  // Auto-advance day at midnight
  useEffect(() => {
    let timerId: any;
    const syncDay = () => {
      const nextKey = toDateKey();
      setLiveTodayKey(prev => {
        if (prev === nextKey) return prev;
        setTodayFocusDate(nextKey);
        return nextKey;
      });
    };
    const schedule = () => {
      const now = new Date();
      const nextMidnight = new Date(now);
      nextMidnight.setHours(24, 0, 0, 20);
      const wait = Math.max(1000, nextMidnight.getTime() - now.getTime());
      timerId = setTimeout(() => {
        syncDay();
        schedule();
      }, wait);
    };
    schedule();
    return () => clearTimeout(timerId);
  }, []);

  // Gentle notice auto-hide
  useEffect(() => {
    if (!gentleTaskNotice) return;
    const timer = setTimeout(() => setGentleTaskNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [gentleTaskNotice]);

  const loaded = sL && iL && ilL && cdL && hdL && fdL && tkL && gsL && pL && spL && hL && fpL && fpiL && rL && cfpL;

  const bg = THEMES[settings.theme || "midnight"] || THEMES.midnight;
  const accentObj = ACCENTS.find((a: any) => a.id === (settings.accent || "blue")) || ACCENTS[0] || { color: "#3b82f6" };
  const accent = accentObj.color;
  const t = T[settings.lang || "en"] || T.en;
  const isRTL = settings.lang === "ar";

  const HABITS = (habitDefs || [])
    .filter((h: any) => h.id !== "recovery")
    .map((h: any) => ({
      ...h,
      folderId: h.folderId || ROOT_MY_LIFE_ID,
      name: settings.lang === "ar" ? h.nameAr : h.nameEn,
    }));

  const COURSES = (courseDefs || []).map((c: any) => ({
    ...c,
    folderId: c.folderId || ROOT_MY_LIFE_ID,
    name: settings.lang === "ar" ? (c.nameAr || c.nameEn || c.name) : (c.nameEn || c.nameAr || c.name),
  }));

  // Folder helpers
  const folderChildrenMap = useMemo(() => {
    const map = new Map();
    (folders || []).forEach((folder: any) => {
      const pid = folder.parentId ?? null;
      if (!map.has(pid)) map.set(pid, []);
      map.get(pid).push(folder);
    });
    return map;
  }, [folders]);

  const collectFolderScopeIds = (rootId: string) => {
    if (!rootId || rootId === "all") return null;
    const stack = [rootId];
    const seen = new Set<string>();
    while (stack.length) {
      const id = stack.pop();
      if (!id || seen.has(id)) continue;
      seen.add(id);
      (folderChildrenMap.get(id) || []).forEach((child: any) => stack.push(child.id));
    }
    return seen;
  };

  const todayDateKey = liveTodayKey;
  const profileName = (settings.profileDisplayName || "").trim() || (user as any)?.displayName || "M";

  // Get habit icon from icons object
  const getHabitIcon = (key: string): string => {
    if (!key) return icons?.habit_generic || '✅';
    const icon = icons?.[key];
    if (icon) return icon;
    return icons?.habit_generic || '✅';
  };

  // Get course icon
  const getCourseIcon = (key: string): string => {
    if (!key) return icons?.course_generic || '📘';
    const icon = icons?.[key];
    if (icon) return icon;
    return icons?.course_generic || '📘';
  };

  return {
    user, authLoading, authError, configured, signIn, logout, isDemoMode, effectiveUser,
    settings, setSettings, sL, icons, setIcons, iL, iconLibrary, setIconLibrary, ilL,
    courseDefs, setCourseDefs, cdL, habitDefs, setHabitDefs, hdL, folders, setFolders, fdL,
    tasks, setTasks, tkL, customFilters, setCustomFilters, customTags, setCustomTags,
    graphSettings, setGraphSettings, gsL, courseProgress, setCourseProgress, pL, subProg, setSubProg, spL,
    habits, setHabits, hL, habHist, setHabHist, notes, setNotes, noteCount,
    notificationLog, setNotificationLog, coreFolderPages, setCoreFolderPages, cfpL,
    folderPages, setFolderPages, fpL, folderPageItems, setFolderPageItems, fpiL,
    folderPageNotebooks, setFolderPageNotebooks, recStart, setRecStart, rL,
    tab, setTab,
    todayFocusDate, setTodayFocusDate, liveTodayKey, setLiveTodayKey,
    activeFolderId, setActiveFolderId,
    activeFolderPageId, setActiveFolderPageId,
    activeNoteId, setActiveNoteId,
    sidebarSelection, setSidebarSelection, openSubtaskId, setOpenSubtaskId,
    loaded, bg, accentObj, accent, t, isRTL, getHabitIcon, getCourseIcon,
    HABITS, COURSES,
    todayDateKey, profileName,
    ROOT_MY_LIFE_ID, ROOT_MY_LIFE_NAME, ROOT_CONTENT_FOLDER_ID, ROOT_CONTENT_FOLDER_NAME,
    TODAY, THEMES, ACCENTS, FONTS, PAGE_TYPES, toDateKey, reorderByIds,
    flattenSubtasks, normalizeSubtasks,
    // NEW exports
    todayOpen, setTodayOpen,
    expandedTodayTaskId, setExpandedTodayTaskId,
    dragTodayTaskId, setDragTodayTaskId,
    folderCollapsed, setFolderCollapsed,
    editingFolderId, setEditingFolderId,
    editingFolderName, setEditingFolderName,
    editingFolderColor, setEditingFolderColor,
    editingFolderIcon, setEditingFolderIcon,
    addingChildForId, setAddingChildForId,
    newChildFolderName, setNewChildFolderName,
    newRootFolderName, setNewRootFolderName,
    sidebarAddingPage, setSidebarAddingPage,
    newFolderPageName, setNewFolderPageName,
    editingPageId, setEditingPageId,
    editingPageName, setEditingPageName,
    editingCourseId, setEditingCourseId,
    editingCourseName, setEditingCourseName,
    editingSessionRef, setEditingSessionRef,
    editingSessionName, setEditingSessionName,
    editingSubtaskRef, setEditingSubtaskRef,
    editingSubtaskName, setEditingSubtaskName,
    newCourseInlineName, setNewCourseInlineName,
    sidebarCourseExpSession, setSidebarCourseExpSession,
    sidebarCourseNewSubInput, setSidebarCourseNewSubInput,
    sidebarCourseNewSessionInput, setSidebarCourseNewSessionInput,
    editingHabitId, setEditingHabitId,
    editingHabitName, setEditingHabitName,
    habitEditorId, setHabitEditorId,
    habitEditorDraft, setHabitEditorDraft,
    newHabitInlineName, setNewHabitInlineName,
    sidebarTaskTitle, setSidebarTaskTitle,
    sidebarTaskSubInput, setSidebarTaskSubInput,
    sidebarHabitName, setSidebarHabitName,
    sidebarCourseName, setSidebarCourseName,
    folderPageItemInput, setFolderPageItemInput,
    expSubtaskTaskId, setExpSubtaskTaskId,
    gentleTaskNotice, setGentleTaskNotice,
    undoStack, setUndoStack,
    pushUndo, undo,
    folderChildrenMap, collectFolderScopeIds,
  };
}
