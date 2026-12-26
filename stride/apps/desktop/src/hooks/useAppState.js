import { BACKUP_KEYS, BACKUP_EXTRAS, CORE_STORAGE_KEYS, checkShape, PREIMPORT_PREFIX } from "../utils/backupKeys";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useStorage, applyBatch, beginApplyCtx, persistKey, userSeqOf, userSeqNow, registerObligation, writesDurableSince, isStorageFrozenForReset, RESET_FROZEN_EVENT } from "./useStorage";
import { useGoogleAuth } from "../auth/useGoogleAuth";
import { useStrideCloudSync, weekStartFromSetting, weekColumn, habitDoneProjection, habitValueDone } from "@stride/shared";
import { normalizeRailVisible, normalizeRailOrder, ensureNavEntries, repairNavLayout } from "@stride/shared";
import { DEFAULT_QUOTES_LIBRARY } from "../config/quotesLibrary";
import { db } from "../auth/firebase";
import { quotaFallbackToDrive, uploadExtractedToDrive } from "../utils/driveSyncClient";
import { toDateKey, reorderByIds } from "../utils/helpers";
import { flattenSubtasks, normalizeSubtasks } from "../utils/subtasks";
import { useNotifications } from "./useNotifications";
import { startBackupScheduler } from "../views/SettingsView/backupState";
// Stage 7b Batch 2 (Y07): list pin/reorder preferences (synced setting).
import { useListPrefs, applyListPrefs, toggleListPinned, moveListInOrder } from "../utils/stores/listPrefsStore";
import { migrateSyncedSettingsOnFirstRun } from "../utils/stores/syncedSetting";
import { useModuleConfig } from "../utils/stores/modulesStore";
import { navAllowed, tabAllowed } from "@stride/shared";
import { clampPanelWidth } from "../utils/panelWidths";

const RAIL_COURSES_ONCE_KEY = "rail_courses_v1";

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
}) {
  const { user, loading: authLoading, error: authError, configured, signIn, signInGithub, emailAuth, resetPassword, logout } = useGoogleAuth();
  const isDemoMode = !configured;
  const effectiveUser = user || (isDemoMode ? { uid: "local-device", displayName: "Local Mode" } : null);

  // Stage 7 storage: renderer-side scheduled backup runner. Desktop only;
  // window.deviceBackup is absent on web, where this is a no-op until the
  // web store adapter lands.
  useEffect(() => {
    const oid = effectiveUser?.uid || "local-device";
    return startBackupScheduler(oid);
  }, [effectiveUser?.uid]);
  // Settings that used to live only on this device move to their synced keys
  // on the first run that finds them missing, keeping the old local value.
  // The old keys are left in place; shown-today markers, snooze and collapsed
  // sections stay device-local on purpose.
  useEffect(() => {
    migrateSyncedSettingsOnFirstRun({
      get: (key) => readStoreKeyStrict(key),
      set: async (key, value) => {
        const ok = await persistKey(key, JSON.stringify(value));
        if (!ok) throw new Error("synced setting migration write failed: " + key);
        try { window.dispatchEvent(new CustomEvent("mlpv4-storage-sync", { detail: { key, value } })); } catch { /* ignore */ }
      },
      getLocal: (key) => {
        try { const raw = window.localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch { return null; }
      },
    }).catch(() => { /* per-setting failures already retry next start */ });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [settings, setSettings, sL, sF, sP] = useStorage("mlpv4_settings", {
    lang: "en",
    theme: "deep_navy",
    accent: "blue",
    bgStyle: "classic",
    font: "system",
    iconMode: "specific",
    sideNavPosition: "left",
    bottomNavOrder: ["today", "tasks", "habits", "settings", "more", "notes", "stats", "graph"],
    bottomNavVisible: ["today", "tasks", "habits", "settings", "more"],
    sideNavOrder: ["today", "tasks", "habits", "courses", "notes", "stats", "graph", "settings"],
    sideNavVisible: ["today", "tasks", "habits", "courses", "notes", "stats", "graph", "settings"],
    railOrder: ["tasks", "today", "calendar", "next7", "courses", "notes", "pomodoro", "matrix", "settings"],
    railVisible: ["tasks", "today", "calendar", "next7", "courses", "notes", "pomodoro", "matrix", "settings"],
    profileDisplayName: "",
    profileAvatarUrl: "",
    profileGender: "",
    customBackgrounds: [],
    notifyChannel: "notification",
    notifySound: "tick",
    pomodoroSound: "focus",
    enableOsNotifications: true,
    overdueTaskAlerts: true,
    morningReminderEnabled: true,
    morningReminderTime: "09:00",
    habitReminderEnabled: true,
    habitReminderTime: "20:00",
    dailySummaryEnabled: true,
    dailySummaryTime: "22:00",
    syncNotificationsEnabled: true,
    autoSyncEnabled: true,
    autoSyncIntervalMs: 60000,
    rightPanelOpen: false,
    panelWidths: {},
  }, (v) => !!v && typeof v === "object" && !Array.isArray(v));
  // The Courses icon joined the rail after some devices had already saved a rail layout. Put it in once, right
  // before Settings, so an existing install reaches Courses from the rail exactly like a fresh one (the user can
  // still switch it off in Settings > Navigation afterwards).
  useEffect(() => {
    if (!sL) return;
    if (localStorage.getItem(RAIL_COURSES_ONCE_KEY)) return;
    setSettings(prev => {
      const repaired = repairNavLayout({ order: prev.railOrder, visible: prev.railVisible });
      const res = ensureNavEntries(repaired.layout, ["courses"], "settings");
      if (!res.changed && !repaired.changed) return prev;
      return { ...prev, railOrder: res.layout.order, railVisible: res.layout.visible };
    });
  }, [sL, setSettings]);
  // Mark the migration done only once the entry is really in the saved rail. The old code wrote the flag before
  // saving anything, so a launch where settings had not loaded yet used up the one attempt and Courses never
  // appeared. Now a launch that changes nothing simply tries again next time.
  useEffect(() => {
    if (!sL) return;
    if (localStorage.getItem(RAIL_COURSES_ONCE_KEY)) return;
    if (!Array.isArray(settings.railVisible) || !settings.railVisible.includes("courses")) return;
    localStorage.setItem(RAIL_COURSES_ONCE_KEY, "true");
  }, [sL, settings.railVisible]);
  const [icons, setIcons, iL, iF, iP] = useStorage("mlpv5_icons", DEFAULT_ICONS, (v) => !!v && typeof v === "object" && !Array.isArray(v));
  const [iconLibrary, setIconLibrary, ilL, ilF, ilP] = useStorage("mlpv6_icon_library", [], (v) => Array.isArray(v));
  const [courseDefs, setCourseDefs, cdL, cdF, cdP] = useStorage("mlpv5_course_defs", COURSES_BASE, (v) => Array.isArray(v));
  const [habitDefs, setHabitDefs, hdL, hdF, hdP] = useStorage("mlpv5_habit_defs", HABITS_BASE, (v) => Array.isArray(v));
  const [folders, setFolders, fdL, fdF, fdP] = useStorage("mlpv4_folders", [
    { id: ROOT_MY_LIFE_ID, name: ROOT_MY_LIFE_NAME, color: "#3b82f6", parentId: null },
  ], (v) => Array.isArray(v));
  const [tasks, setTasks, tkL, tkF, tkP] = useStorage("mlpv4_tasks", [], (v) => Array.isArray(v));
  const [customFilters, setCustomFilters] = useStorage("mlpv4_custom_filters", []);
  const [customTags, setCustomTags] = useStorage("mlpv4_custom_tags", []);
  const [graphSettings, setGraphSettings, gsL, gsF, gsP] = useStorage("mlpv4_graph_settings", GRAPH_SETTINGS_DEFAULT, (v) => !!v && typeof v === "object" && !Array.isArray(v));
  const [progress, setProgress, pL, pF, pP] = useStorage("mlpv4_prog", {}, (v) => !!v && typeof v === "object" && !Array.isArray(v));
  const [subProg, setSubProg, spL, spF, spP] = useStorage("mlpv4_sub", {}, (v) => !!v && typeof v === "object" && !Array.isArray(v));
  const [habits, setHabits, hL, hF, hP] = useStorage("mlpv4_hab", {}, (v) => !!v && typeof v === "object" && !Array.isArray(v));
  const [habHist, setHabHist, hhL, hhF, hhP] = useStorage("mlpv4_hist", {}, (v) => !!v && typeof v === "object" && !Array.isArray(v));
  const [notes, setNotes, nsL, nsF, nsP] = useStorage("mlpv4_notes", [], (v) => Array.isArray(v) || (!!v && typeof v === "object" && Array.isArray(v.notes)));
  const noteCount = Array.isArray(notes) ? notes.length : Array.isArray(notes?.notes) ? notes.notes.length : 0;

  useEffect(() => {
    // Guard: if notes is already in a valid final format, do nothing
    if (nsF) return; // unreadable/unknown shape: never migrate or reset it
    if (Array.isArray(notes)) return;
    if (notes && typeof notes === "object" && Array.isArray(notes.notes) && Array.isArray(notes.folders)) return;
    // Needs migration or initialization
    if (notes == null) {
      setNotes([]);
      return;
    }
    if (notes && typeof notes === "object" && Array.isArray(notes.notes)) {
      setNotes({
        ...notes,
        version: 2,
        folders: [{ id: "notes_root", name: "All Notes", parentId: null, createdAt: TODAY }],
      });
      return;
    }
    setNotes([]);
  }, [notes, setNotes, TODAY, nsF]);

  const [notificationLog, setNotificationLog] = useStorage("mlpv4_notification_log", []);
  const notifications = notificationLog;
  const setNotifications = setNotificationLog;
  const normalizeNotificationEntry = (entry) => {
    if (!entry || typeof entry !== "object") return null;
    const type = ["overdue", "reminder", "habit", "sync", "summary"].includes(entry.type) ? entry.type : "reminder";
    const fallbackIcon = type === "overdue" ? "alert-circle" : type === "habit" ? "flame" : type === "sync" ? "refresh-cw" : type === "summary" ? "bar-chart-3" : "bell";
    const fallbackColor = type === "overdue" ? "#f97316" : type === "habit" ? "#22c55e" : type === "sync" ? "#38bdf8" : type === "summary" ? "#f59e0b" : "#8b5cf6";
    return {
      id: entry.id || `notif_${Date.now()}_${Math.random().toString(16).slice(2)}`,
      title: String(entry.title || "Notification"),
      body: String(entry.body || ""),
      type,
      timestamp: Number(entry.timestamp || entry.createdAt || Date.now()),
      read: Boolean(entry.read),
      readAt: entry.readAt || null,
      icon: entry.icon || fallbackIcon,
      accentColor: entry.accentColor || fallbackColor,
      source: entry.source || "system",
    };
  };
  const pushNotificationEntry = (entry) => {
    const nextEntry = normalizeNotificationEntry(entry);
    if (!nextEntry) return;
    setNotificationLog(prev => [nextEntry, ...(prev || []).slice(0, 49)].slice(0, 50));
  };
  const markNotificationsRead = () => {
    setNotificationLog(prev => (prev || []).map(item => item.readAt || item.read ? item : { ...item, read: true, readAt: Date.now() }));
  };
  const markNotificationRead = (id) => {
    if (!id) return;
    setNotificationLog(prev => (prev || []).map(item => String(item.id) === String(id) ? { ...item, read: true, readAt: item.readAt || Date.now() } : item));
  };
  const [coreFolderPages, setCoreFolderPages, cfpL, cfpF, cfpP] = useStorage("mlpv4_core_folder_pages", CORE_FOLDER_PAGES_DEFAULT, (v) => !!v && typeof v === "object" && !Array.isArray(v));
  const [folderPages, setFolderPages, fpL, fpF, fpP] = useStorage("mlpv4_folder_pages", [
    { id: "courses", name: "Courses", nameAr: "كورسَات", folderId: ROOT_MY_LIFE_ID, pageType: "courses" },
    { id: "habits", name: "Habits", nameAr: "العادات", folderId: ROOT_MY_LIFE_ID, pageType: "habits" }
  ], (v) => Array.isArray(v));

  useEffect(() => {
    // Wait for all essential storage to be hydrated
    if (!fdL || !cdL || !hdL || !fpL) return;
    if (!folders || !Array.isArray(folders) || folders.length === 0) return;

    const targetId = ROOT_MY_LIFE_ID;

    // v22: Remove Habits page and change Courses page to 'tasks' type
    const importFlagV22 = "folder_pages_refactored_v22";
    if (!localStorage.getItem(importFlagV22)) {
      setFolderPages(prev => {
        const others = (prev || []).filter(p => p.folderId !== targetId && p.id !== "habits_v21");
        const coursesPage = (prev || []).find(p => p.id === "courses_v21");
        const newCoursesPage = coursesPage ? { ...coursesPage, pageType: "tasks" } : { id: "courses_v21", name: "Courses", nameAr: "كورسات", folderId: targetId, pageType: "tasks" };
        return [newCoursesPage, ...others];
      });
      localStorage.setItem(importFlagV22, "true");
    }

    // v24: Independent progress migration (number -> array)
    const importFlagV24 = "independent_progress_v24";
    if (!localStorage.getItem(importFlagV24)) {
      const hasNumber = !!progress && typeof progress === "object" && Object.values(progress).some(v => typeof v === "number");
      if (hasNumber) {
        setProgress(prev => {
          const next = { ...prev };
          Object.keys(next).forEach(cid => {
            if (typeof next[cid] === "number") {
              const val = next[cid];
              next[cid] = Array.from({ length: val }, (_, i) => i);
            }
          });
          return next;
        });
        localStorage.setItem(importFlagV24, "true");
      }
    }
  }, [folders, fdL, cdL, hdL, fpL, progress, setFolderPages, setCourseDefs, setHabitDefs, ROOT_MY_LIFE_ID, ROOT_MY_LIFE_NAME, setProgress]);
  const [folderPageItems, setFolderPageItems, fpiL, fpiF, fpiP] = useStorage("mlpv4_folder_page_items", {}, (v) => !!v && typeof v === "object" && !Array.isArray(v));
  const [folderPageNotebooks, setFolderPageNotebooks] = useStorage("mlpv4_folder_page_notebooks", {});
  const [recStart, setRecStart, rL, rF, rP] = useStorage("mlpv4_rec", TODAY, (v) => typeof v === "string");
  const [isMobile, setIsMobile] = useState(typeof window !== "undefined" ? window.innerWidth < 900 : false);

  const courseDefsSanitizedRef = useRef(false);
  useEffect(() => {
    if (!cdL || courseDefsSanitizedRef.current) return;
    courseDefsSanitizedRef.current = true;
    const current = Array.isArray(courseDefs) ? courseDefs : [];
    let needsUpdate = false;
    const sanitized = current
      .filter(Boolean)
      .map((course) => {
        const sessions = (Array.isArray(course.sessions) ? course.sessions : [])
          .filter(Boolean)
          .map((session) => {
            const raw = (session?.subtasks || session?.subs || []).filter(Boolean);
            // Only normalize if there are string items or items missing IDs
            const needsNorm = raw.some(item => typeof item === 'string' || (item && !item.id));
            if (!needsNorm && session.subtasks && !session.subs) return session;
            needsUpdate = true;
            return {
              ...session,
              subtasks: normalizeSubtasks(raw),
            };
          });
        if (sessions === course.sessions && !needsUpdate) return course;
        return { ...course, sessions };
      });
    if (needsUpdate) {
      setCourseDefs(sanitized);
    }
  }, [cdL]);
  // Panel widths live in settings.panelWidths so they sync with the account.
  // The old device-local width keys are read once and copied across when the
  // account has no width yet; the old keys themselves are left in place.
  const [legacyLeftW, , legacyLeftLoaded] = useStorage("mlpv4_left_sidebar_w", undefined);
  const [legacyRightW, , legacyRightLoaded] = useStorage("mlpv4_right_sidebar_w", undefined);
  const panelWidthsMigratedRef = useRef(false);
  useEffect(() => {
    if (!sL || !legacyLeftLoaded || !legacyRightLoaded || panelWidthsMigratedRef.current) return;
    panelWidthsMigratedRef.current = true;
    const legacyQuick = (() => { try { const v = parseInt(localStorage.getItem("stride_right_sidebar_w"), 10); return Number.isFinite(v) ? v : undefined; } catch { return undefined; } })();
    setSettings(prev => {
      const cur = prev?.panelWidths || {};
      const next = { ...cur };
      if (cur.folders === undefined && Number.isFinite(Number(legacyLeftW))) next.folders = clampPanelWidth("folders", legacyLeftW);
      const quickLegacy = Number.isFinite(Number(legacyRightW)) ? legacyRightW : legacyQuick;
      if (cur.quick === undefined && Number.isFinite(Number(quickLegacy))) next.quick = clampPanelWidth("quick", quickLegacy);
      if (next.folders === cur.folders && next.quick === cur.quick) return prev;
      return { ...prev, panelWidths: next };
    });
  }, [sL, legacyLeftLoaded, legacyRightLoaded, legacyLeftW, legacyRightW, setSettings]);
  const setPanelWidth = useCallback((name, next) => {
    setSettings(prev => {
      const value = clampPanelWidth(name, typeof next === "function" ? next(clampPanelWidth(name, prev?.panelWidths?.[name])) : next);
      if (prev?.panelWidths?.[name] === value) return prev;
      return { ...prev, panelWidths: { ...(prev?.panelWidths || {}), [name]: value } };
    });
  }, [setSettings]);
  const leftSidebarW = clampPanelWidth("folders", settings?.panelWidths?.folders);
  const setLeftSidebarW = useCallback((next) => setPanelWidth("folders", next), [setPanelWidth]);
  const rightSidebarW = clampPanelWidth("quick", settings?.panelWidths?.quick);
  const setRightSidebarW = useCallback((next) => setPanelWidth("quick", next), [setPanelWidth]);
  const resizeLRef = useRef(null);
  const resizeRRef = useRef(null);
  const [isResizing, setIsResizing] = useState(false);

  // Step 4: Manual sync control — only sync on Ctrl+S
  const [isDirty, setIsDirty] = useState(false);
  const [isSyncPending, setIsSyncPending] = useState(false);
  const autoSyncIntervalRef = useRef(null);
  const isDirtyRef = useRef(false);
  const isSyncPendingRef = useRef(false);
  const manualSyncRef = useRef(() => {});
  const lastSyncedPayloadHashRef = useRef("");

  const [tab, setTab] = useState("today");
  const [moduleConfig] = useModuleConfig();
  // A screen whose module was just switched off is left for Tasks (nothing is deleted).
  useEffect(() => { if (!tabAllowed(moduleConfig, tab)) setTab("tasks"); }, [moduleConfig, tab]);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [todayFocusDate, setTodayFocusDate] = useState(() => toDateKey());
  const [liveTodayKey, setLiveTodayKey] = useState(() => toDateKey());
  const [isNavEditMode, setIsNavEditMode] = useState(false);
  const navLongPressTimerRef = useRef(null);
  const [dayCenterTick, setDayCenterTick] = useState(0);
  const [todayOpen, setTodayOpen] = useState({ timeline: true, habits: true, study: true, courses: true, completed: false });
  const [expandedTodayTaskId, setExpandedTodayTaskId] = useState(null);
  const [dragTodayTaskId, setDragTodayTaskId] = useState(null);
  const [dragCourseId, setDragCourseId] = useState(null);
  const [dragSessionKey, setDragSessionKey] = useState(null);
  const [dragSubTaskKey, setDragSubTaskKey] = useState(null);
  const [folderSidebarOpen, setFolderSidebarOpen] = useState(false);
  const [activeFolderId, setActiveFolderId] = useState(ROOT_MY_LIFE_ID);
  const [folderCollapsed, setFolderCollapsed] = useState({});
  const [editingFolderId, setEditingFolderId] = useState(null);
  const [editingFolderName, setEditingFolderName] = useState("");
  const [editingFolderColor, setEditingFolderColor] = useState("");
  const [editingFolderIcon, setEditingFolderIcon] = useState("");
  const [addingChildForId, setAddingChildForId] = useState(null);
  const [newChildFolderName, setNewChildFolderName] = useState("");
  const [newRootFolderName, setNewRootFolderName] = useState("");
  const [sidebarAddingFolder, setSidebarAddingFolder] = useState(null); // null | parentId for inline add
  const [sidebarNewFolderName, setSidebarNewFolderName] = useState("");
  const [sidebarFolderCollapsed, setSidebarFolderCollapsed] = useState({});
  const [addingFilter, setAddingFilter] = useState(false);
  const [newFilterName, setNewFilterName] = useState("");
  const [newFilterPreset, setNewFilterPreset] = useState("daily_focus");
  const [editingFilterId, setEditingFilterId] = useState(null);
  const [editingFilterName, setEditingFilterName] = useState("");
  const [addingTag, setAddingTag] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [editingTagId, setEditingTagId] = useState(null);
  const [editingTagName, setEditingTagName] = useState("");
  const [sidebarTaskTitle, setSidebarTaskTitle] = useState("");
  const [sidebarTaskSubInput, setSidebarTaskSubInput] = useState("");
  const [sidebarHabitName, setSidebarHabitName] = useState("");
  const [sidebarCourseName, setSidebarCourseName] = useState("");
  const [folderSwipePage, setFolderSwipePage] = useState("habits");
  const [activeFolderPageId, setActiveFolderPageId] = useState("tasks");
  const [sidebarAddingPage, setSidebarAddingPage] = useState(null);
  const [newFolderPageName, setNewFolderPageName] = useState("");
  const [editingPageId, setEditingPageId] = useState(null);
  const [editingPageName, setEditingPageName] = useState("");
  const [editingCourseId, setEditingCourseId] = useState(null);
  const [editingCourseName, setEditingCourseName] = useState("");
  const [editingHabitId, setEditingHabitId] = useState(null);
  const [editingHabitName, setEditingHabitName] = useState("");
  const [habitEditorId, setHabitEditorId] = useState(null);
  const [habitEditorDraft, setHabitEditorDraft] = useState({ name: "", targetDays: 7, color: "#10b981", iconKey: "" });
  const [editingSessionRef, setEditingSessionRef] = useState(null);
  const [editingSessionName, setEditingSessionName] = useState("");
  const [editingSubtaskRef, setEditingSubtaskRef] = useState(null);
  const [editingSubtaskName, setEditingSubtaskName] = useState("");
  const [newCourseInlineName, setNewCourseInlineName] = useState("");
  const [newHabitInlineName, setNewHabitInlineName] = useState("");
  const [habitMenuId, setHabitMenuId] = useState(null);
  const [taskCtxMenu, setTaskCtxMenu] = useState(null);
  const [taskCtxSubMenu, setTaskCtxSubMenu] = useState(null);
  const [taskCtxCal, setTaskCtxCal] = useState(false);
  const [taskCtxCalMonth, setTaskCtxCalMonth] = useState(() => new Date());
  const [taskCtxConfirm, setTaskCtxConfirm] = useState(null);
  const [taskCtxCalMode, setTaskCtxCalMode] = useState(null);
  const [courseCtxMenu, setCourseCtxMenu] = useState(null);
  const [courseCtxMode, setCourseCtxMode] = useState(null);
  const [courseCtxInput, setCourseCtxInput] = useState("");
  const [courseCtxCal, setCourseCtxCal] = useState(false);
  const [courseCtxCalMonth, setCourseCtxCalMonth] = useState(() => new Date());
  const [courseCtxCalMode, setCourseCtxCalMode] = useState(null);
  const [sessionCtxMenu, setSessionCtxMenu] = useState(null);
  const [sessionCtxMode, setSessionCtxMode] = useState(null);
  const [subtaskCtxMenu, setSubtaskCtxMenu] = useState(null);
  const [subtaskCtxCal, setSubtaskCtxCal] = useState(false);
  const [subtaskCtxCalMonth, setSubtaskCtxCalMonth] = useState(() => new Date());
  const [subtaskCtxConfirm, setSubtaskCtxConfirm] = useState(null);
  const [sidebarSelection, setSidebarSelection] = useState({ type: null, id: null });
  const [openSubtaskId, setOpenSubtaskId] = useState(null);
  const [sidebarCourseExpSession, setSidebarCourseExpSession] = useState(null);
  const [sidebarCourseNewSubInput, setSidebarCourseNewSubInput] = useState("");
  const [sidebarCourseNewSessionInput, setSidebarCourseNewSessionInput] = useState("");
  const [pomodoroActive, setPomodoroActive] = useState(false);
  const [pomodoroEnd, setPomodoroEnd] = useState(null);
  const [pomodoroSec, setPomodoroSec] = useState(0);
  const [pomodoroTaskId, setPomodoroTaskId] = useState(null);
  const [taskBoardPreset, setTaskBoardPreset] = useState(null);
  const [notificationCenterOpen, setNotificationCenterOpen] = useState(false);
  const [folderPageItemInput, setFolderPageItemInput] = useState("");
  const [expSubtaskTaskId, setExpSubtaskTaskId] = useState(null);
  const [expC, setExpC] = useState(null);
  const [expS, setExpS] = useState(null);
  const dndSessRef = useRef(null);
  const dndSubRef = useRef(null);
  const dndCourseRef = useRef(null);
  const [dndOver, setDndOver] = useState(null);

  const [editingCourseSubKey, setEditingCourseSubKey] = useState(null);
  const [editingCourseSubTitle, setEditingCourseSubTitle] = useState("");
  const [viewingCourseSubKey, setViewingCourseSubKey] = useState(null);
  const [viewingCourseSubNote, setViewingCourseSubNote] = useState("");
  const [editingPanelTitle, setEditingPanelTitle] = useState(false);
  const [panelTitleDraft, setPanelTitleDraft] = useState("");
  const [newSubSubInput, setNewSubSubInput] = useState("");
  const [settingsPreferredTab, setSettingsPreferredTab] = useState("appearance");
  const [iconTarget, setIconTarget] = useState(null);
  const [gentleTaskNotice, setGentleTaskNotice] = useState(null);
  const [undoStack, setUndoStack] = useState([]);
  const MAX_UNDO = 20;

  const pushUndo = (snapshot) => {
    setUndoStack(prev => [snapshot, ...prev.slice(0, MAX_UNDO - 1)]);
  };

  const undo = () => {
    setUndoStack(prev => {
      if (!prev.length) return prev;
      const [last, ...rest] = prev;
      if (last.tasks) setTasks(last.tasks);
      if (last.habits) setHabits(last.habits);
      if (last.courseDefs) setCourseDefs(last.courseDefs);
      if (last.progress) setProgress(last.progress);
      if (last.subProg) setSubProg(last.subProg);
      return rest;
    });
    setGentleTaskNotice("");
  };

  const [railDragId, setRailDragId] = useState(null);
  const [bgParallaxOffset, setBgParallaxOffset] = useState(0);
  const [railGhostPos, setRailGhostPos] = useState({ x: 0, y: 0 });
  const habitSwipeStartRef = useRef(null);
  const railPressTimerRef = useRef(null);
  const suppressRailClickRef = useRef(false);
  const longPressTimerRef = useRef(null);
  const dayStripRef = useRef(null);
  const dayDragRef = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const suppressDayClickRef = useRef(false);
  const didCenterDayRef = useRef(false);
  const cleanedLegacyDefaultsRef = useRef(false);

  const focusDateObj = useMemo(() => new Date(`${todayFocusDate}T00:00:00`), [todayFocusDate]);
  const focusMonthLabel = useMemo(() => {
    if (Number.isNaN(focusDateObj.getTime())) return "";
    return focusDateObj.toLocaleDateString(settings.lang === "ar" ? "ar-EG" : "en-US", { month: "long", year: "numeric" });
  }, [focusDateObj, settings.lang]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onResize = () => setIsMobile(window.innerWidth < 900);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let rafId = null;
    let lastOffset = 0;
    
    const onScroll = () => {
      if (rafId) return; // RAF already scheduled, batch the scroll event
      
      rafId = requestAnimationFrame(() => {
        if (tab !== "today") {
          if (lastOffset !== 0) {
            setBgParallaxOffset(0);
            lastOffset = 0;
          }
        } else {
          const nextOffset = Math.min(48, window.scrollY * 0.14);
          // Only update state if value changed by more than 2px to reduce re-renders
          if (Math.abs(nextOffset - lastOffset) > 2) {
            setBgParallaxOffset(nextOffset);
            lastOffset = nextOffset;
          }
        }
        rafId = null;
      });
    };
    
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll(); // Initial call
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [tab]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onPointerUp = () => {
      clearTimeout(railPressTimerRef.current);
      railPressTimerRef.current = null;
      setRailDragId(null);
      setDragCourseId(null);
      setDragSessionKey(null);
      setDragSubTaskKey(null);
    };
    const onPointerMove = (e) => { if (railDragId) setRailGhostPos({ x: e.clientX, y: e.clientY }); };
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointermove", onPointerMove);
    return () => {
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [railDragId]);

  useEffect(() => {
    let timerId;
    const syncDay = () => {
      const nextKey = toDateKey();
      setLiveTodayKey(prev => {
        if (prev === nextKey) return prev;
        didCenterDayRef.current = false;
        // Follow the live day only when the selection was following it; keep a day the user picked on purpose.
        setTodayFocusDate((f) => (f === prev ? nextKey : f));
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
    const onVisibility = () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      syncDay();
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearTimeout(timerId);
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const loaded = sL && iL && ilL && cdL && hdL && fdL && tkL && gsL && pL && spL && hL && fpL && fpiL && rL && cfpL;

  const bg = THEMES[settings.theme || "midnight"] || THEMES.midnight;
  const accentObj = ACCENTS.find(a => a.id === (settings.accent || "blue")) || ACCENTS[0];
  const accent = accentObj.color;
  const fontStyle = FONTS.find(f => f.id === settings.font)?.style || "system-ui,sans-serif";
  const t = T[settings.lang || "en"] || T.en;
  const isRTL = settings.lang === "ar";

  const [listPrefs, setListPrefs] = useListPrefs();
  const folderChildrenMap = useMemo(() => {
    const map = new Map();
    (folders || []).filter(f => !f.trashedAt).forEach((folder) => {
      const pid = folder.parentId ?? null;
      if (!map.has(pid)) map.set(pid, []);
      map.get(pid).push(folder);
    });
    // Stage 7b Batch 2 (Y07): pinned first, then the device-local custom
    // order; untouched folders keep their incoming relative order.
    for (const [pid, list] of map) map.set(pid, applyListPrefs(list, listPrefs));
    return map;
  }, [folders, listPrefs]);
  const toggleListPin = useCallback((id) => setListPrefs((p) => toggleListPinned(p, id)), [setListPrefs]);
  const moveListOrder = useCallback((siblingIds, id, delta) => setListPrefs((p) => moveListInOrder(p, siblingIds, id, delta)), [setListPrefs]);

  const collectFolderScopeIds = (rootId) => {
    if (!rootId || rootId === "all") return null;
    const stack = [rootId];
    const seen = new Set();
    while (stack.length) {
      const id = stack.pop();
      if (!id || seen.has(id)) continue;
      seen.add(id);
      (folderChildrenMap.get(id) || []).forEach((child) => stack.push(child.id));
    }
    return seen;
  };

  const activeFolderScope = useMemo(() => collectFolderScopeIds(activeFolderId), [activeFolderId, folderChildrenMap]);

  const HABITS = useMemo(() => (habitDefs || [])
    .filter(h => h.id !== "recovery" && !h.trashedAt)
    .map(h => ({
      ...h,
      folderId: h.folderId || ROOT_MY_LIFE_ID,
      name: settings.lang === "ar" ? (h.nameAr || h.nameEn || h.name) : (h.nameEn || h.nameAr || h.name),
    })), [habitDefs, settings.lang, ROOT_MY_LIFE_ID]);
  const COURSES = useMemo(() => (courseDefs || []).filter(c => !c.trashedAt).map(c => ({
    ...c,
    folderId: (c.folderId === null || c.folderId === "global") ? c.folderId : (c.folderId || ROOT_MY_LIFE_ID),
    name: settings.lang === "ar" ? (c.nameAr || c.nameEn || c.name) : (c.nameEn || c.nameAr || c.name),
  })), [courseDefs, ROOT_MY_LIFE_ID]);
  const visibleCoursesForFolder = useMemo(() => COURSES.filter(c => {
    if (taskBoardPreset?.key === "tag" && taskBoardPreset?.value) {
      if (!(c.tags || []).includes(taskBoardPreset.value)) return false;
    }
    if (c.folderId === null || c.folderId === "global") return false;
    if (!activeFolderScope) return true;
    if (activeFolderId === "today" && !c.locked) return true;
    // Allow root folder to see all folder_content items too
    if (activeFolderId === ROOT_MY_LIFE_ID) {
      return c.folderId === ROOT_MY_LIFE_ID || c.folderId === ROOT_CONTENT_FOLDER_ID;
    }
    return activeFolderScope.has(c.folderId || ROOT_MY_LIFE_ID);
  }), [COURSES, taskBoardPreset, activeFolderScope, activeFolderId, ROOT_MY_LIFE_ID, ROOT_CONTENT_FOLDER_ID]);

  // Stage 7b Batch 2 (H06): archived habits leave the active list; they are
  // listed in the Archived section of the habits view and can be unarchived.
  const visibleHabitsForFolder = useMemo(() => HABITS.filter(h => {
    if (h.archived) return false;
    if (!activeFolderScope) return true;
    if (activeFolderId === "today") return true;
    if (activeFolderId === ROOT_MY_LIFE_ID) {
      return h.folderId === ROOT_MY_LIFE_ID || h.folderId === ROOT_CONTENT_FOLDER_ID;
    }
    return activeFolderScope.has(h.folderId || ROOT_MY_LIFE_ID);
  }), [HABITS, activeFolderScope, activeFolderId, ROOT_MY_LIFE_ID, ROOT_CONTENT_FOLDER_ID]);
  const archivedHabitsForFolder = useMemo(() => HABITS.filter(h => {
    if (!h.archived) return false;
    if (!activeFolderScope) return true;
    if (activeFolderId === "today") return true;
    if (activeFolderId === ROOT_MY_LIFE_ID) {
      return h.folderId === ROOT_MY_LIFE_ID || h.folderId === ROOT_CONTENT_FOLDER_ID;
    }
    return activeFolderScope.has(h.folderId || ROOT_MY_LIFE_ID);
  }), [HABITS, activeFolderScope, activeFolderId, ROOT_MY_LIFE_ID, ROOT_CONTENT_FOLDER_ID]);
  const setHabitArchived = useCallback((id, archived) => {
    setHabitDefs(prev => (prev || []).map(h => h.id === id ? { ...h, archived: !!archived } : h));
  }, [setHabitDefs]);
  const iconMode = settings.iconMode || "specific";
  const resolveIcon = (key, genericFallback) => {
    if (iconMode === "generic") return icons[genericFallback] || (genericFallback === "course_generic" ? "book" : "check-circle-2");
    if (icons[key]) return icons[key];
    if (typeof key === "string" && key.trim() !== "") {
      // If the string is literally an ID format, fall back. Otherwise it's the actual icon name.
      if (key.startsWith("course_") || key.startsWith("habit_")) {
        return icons[genericFallback] || (genericFallback === "course_generic" ? "book" : "check-circle-2");
      }
      return key;
    }
    return icons[genericFallback] || (genericFallback === "course_generic" ? "book" : "check-circle-2");
  };
  const getCourseIcon = (key) => resolveIcon(key, "course_generic");
  const getHabitIcon = (key) => resolveIcon(key, "habit_generic");

  const NAV_CATALOG = [
    { id: "today", label: t.today, ik: "tab_today" },
    { id: "tasks", label: t.tasks, ik: "tab_tasks" },
    { id: "habits", label: t.habits, ik: "tab_habits" },
    { id: "courses", label: t.courses, ik: "tab_courses" },
    { id: "notes", label: t.notes, ik: "tab_notes" },
    { id: "stats", label: t.stats, ik: "tab_stats" },
    { id: "graph", label: t.graph, ik: "tab_graph" },
    { id: "settings", label: t.settings, ik: "tab_settings" },
    { id: "more", label: settings.lang === "ar" ? "المزيد" : "More", ik: "tab_graph" },
  ].filter(x => navAllowed(moduleConfig, x.id));
  const NAV_CATALOG_IDS = NAV_CATALOG.map(x => x.id);
  const normalizeOrder = (order, fallback) => {
    const raw = Array.isArray(order) ? order : [];
    const cleaned = raw.filter(id => NAV_CATALOG_IDS.includes(id));
    const unique = [...new Set(cleaned)];
    const finalOrder = unique.length ? unique : [...fallback];
    NAV_CATALOG_IDS.forEach(id => { if (!finalOrder.includes(id)) finalOrder.push(id); });
    return finalOrder;
  };

  const bottomFallback = ["today", "tasks", "habits", "settings", "more", "courses", "notes", "stats", "graph"];
  const sideFallback = ["today", "tasks", "habits", "courses", "notes", "stats", "graph", "settings", "more"];
  const bottomNavOrder = normalizeOrder(settings.bottomNavOrder, bottomFallback);
  const sideNavOrder = normalizeOrder(settings.sideNavOrder, sideFallback);
  const normalizeVisible = (visible, order, fallback) => {
    const raw = Array.isArray(visible) ? visible : [];
    const filtered = [...new Set(raw.filter(id => NAV_CATALOG_IDS.includes(id)))];
    if (filtered.length) return filtered;
    return fallback.filter(id => order.includes(id));
  };
  const bottomNavVisible = normalizeVisible(settings.bottomNavVisible, bottomNavOrder, ["today", "tasks", "habits", "settings", "more"]);
  const sideNavVisible = normalizeVisible(settings.sideNavVisible, sideNavOrder, ["today", "tasks", "habits", "courses", "notes", "stats", "graph", "settings"]);
  const sideNavPosition = settings.sideNavPosition === "right" ? "right" : "left";

  const RAIL_CATALOG = [
    { id: "tasks", label: t.tasks, icon: "tasks", action: "tasks" },
    { id: "today", label: t.today, icon: "today", action: "today" },
    { id: "calendar", label: settings.lang === "ar" ? "التقويم" : "Calendar", icon: "calendar", action: "calendar" },
    { id: "next7", label: settings.lang === "ar" ? "7 أيام" : "Next 7", icon: "smartlist", action: "next7" },
    { id: "courses", label: t.courses, icon: "courses", action: "courses" },
    { id: "notes", label: t.notes, icon: "notes", action: "notes" },
    { id: "pomodoro", label: t.pomodoroTitle, icon: "datetime", action: "pomodoro" },
    { id: "matrix", label: settings.lang === "ar" ? "مصفوفة أيزنهاور" : "Eisenhower matrix", icon: "matrix", action: "matrix" },
    { id: "settings", label: t.settings, icon: "settings", action: "settings" },
  ].filter(x => navAllowed(moduleConfig, x.id));
  const RAIL_IDS = RAIL_CATALOG.map(x => x.id);
  const railOrder = normalizeRailOrder(settings.railOrder, RAIL_IDS, ["tasks", "today", "calendar", "next7", "courses", "notes", "pomodoro", "matrix", "settings"]);
  const railVisible = normalizeRailVisible(settings.railVisible, RAIL_IDS, ["tasks", "today", "calendar", "next7", "courses", "notes", "pomodoro", "matrix", "settings"]);
  const desktopRailTabs = railOrder.filter(id => railVisible.includes(id)).map(id => RAIL_CATALOG.find(x => x.id === id)).filter(Boolean);

  const APP_ORDERED_BOTTOM = (bottomNavOrder || []).map(id => NAV_CATALOG.find(x => x.id === id)).filter(Boolean);

  const PRIMARY_TABS = bottomNavOrder
    .filter(id => bottomNavVisible.includes(id))
    .map(id => NAV_CATALOG.find(item => item.id === id))
    .filter(Boolean);
  const bottomNavNeedsScroll = PRIMARY_TABS.length > 5;
  const desktopSideTabs = sideNavOrder
    .filter(id => sideNavVisible.includes(id))
    .map(id => NAV_CATALOG.find(item => item.id === id))
    .filter(Boolean);
  const MORE_TABS = ["notes", "stats"];

  // Readers of todayH test truthiness; a measured amount below its target must not read as done. The projection
  // returns the very same object when the day holds no number (legacy data untouched).
  const todayH = useMemo(() => habitDoneProjection(habits[liveTodayKey] || {}, habitDefs), [habits, liveTodayKey, habitDefs]);
  const focusDayHabits = useMemo(() => habitDoneProjection(habits[todayFocusDate] || {}, habitDefs), [habits, todayFocusDate, habitDefs]);
  const activeHabitEditor = HABITS.find(h => h.id === habitEditorId) || null;
  const visibleTodayHabits = visibleHabitsForFolder;
  const selectedTaskForSidebar = sidebarSelection.type === "task" ? (tasks || []).find(x => x.id === sidebarSelection.id) : null;
  const selectedHabitForSidebar = sidebarSelection.type === "habit" ? HABITS.find(x => x.id === sidebarSelection.id) : null;
  const selectedGenericItemForSidebar = useMemo(() => {
    if (sidebarSelection.type !== "course" && sidebarSelection.type !== "page_item") return null;
    const isCourse = sidebarSelection.type === "course";
    const itemId = isCourse ? sidebarSelection.courseId : sidebarSelection.itemId;

    let item = null;
    if (isCourse) {
      item = (COURSES || []).find(c => c.id === itemId);
    } else {
      Object.values(folderPageItems || {}).forEach(list => {
        const found = (list || []).find(x => x.id === itemId);
        if (found) item = found;
      });
    }

    if (!item) return null;

    const cid = item.id;
    const hasExplicitSessionSelection = Number.isInteger(sidebarSelection.sessionIndex);
    const rawIdx = hasExplicitSessionSelection
      ? sidebarSelection.sessionIndex
      : (isCourse ? null : 0);
    const sessions = item.sessions || [];
    const sessionIndex = Number.isInteger(rawIdx)
      ? Math.max(0, Math.min(rawIdx, Math.max(sessions.length - 1, 0)))
      : null;
    const session = Number.isInteger(sessionIndex) ? (sessions[sessionIndex] || null) : null;
    const leavesFlat = session ? flattenSubtasks(session?.subtasks || session?.subs || []) : [];

    let doneCount = 0;
    if (isCourse && Number.isInteger(sessionIndex)) {
      doneCount = subProg[`${cid}_${sessionIndex}`] || 0;
    } else {
      doneCount = leavesFlat.filter(l => l.done).length;
    }

    let leafIndex = Number.isInteger(sidebarSelection.leafIndex) ? sidebarSelection.leafIndex : null;
    if (leafIndex === null && sidebarSelection.subId && leavesFlat.length > 0) {
      leafIndex = leavesFlat.findIndex(l => l.id === sidebarSelection.subId);
      if (leafIndex === -1) leafIndex = null;
    }
    const activeLeaf = leafIndex != null ? leavesFlat[leafIndex] : null;

    return { item, course: item, type: sidebarSelection.type, isCourse, sessionIndex, session, leaves: leavesFlat, doneCount, activeLeaf, leafIndex };
  }, [sidebarSelection, COURSES, folderPageItems, progress, subProg]);

  const selectedCourseForSidebar = selectedGenericItemForSidebar;
  const habDone = visibleTodayHabits.filter(h => focusDayHabits[h.id]).length;
  const statusOf = (task) => task?.status || (task?.done ? "done" : "open");
  const tasksToday = (tasks || []).filter(x => x.dueDate === liveTodayKey && statusOf(x) === "open").length;
  const todayDateKey = liveTodayKey;
  const quickPanelDate = tab === "today" ? todayFocusDate : todayDateKey;
  const quickPanelDateLabel = (tab === "today" && todayFocusDate !== todayDateKey)
    ? (settings.lang === "ar" ? "اليوم المختار" : "Selected day")
    : (settings.lang === "ar" ? "اليوم" : "Today");
  const profileName = (settings.profileDisplayName || "").trim() || user?.displayName || "M";
  const userPhoto = (settings.profileAvatarUrl || "").trim() || ((user && user.photoURL) || "");
  const next7DateKey = toDateKey(new Date(Date.now() + 7 * 86400000));
  const allOpenTasks = (tasks || []).filter(x => statusOf(x) === "open");
  const todayOpenCount = allOpenTasks.filter(x => x.dueDate === todayDateKey).length;
  const next7OpenCount = allOpenTasks.filter(x => x.dueDate && x.dueDate >= todayDateKey && x.dueDate <= next7DateKey).length;
  const inboxOpenCount = allOpenTasks.filter(x => (x.folderId || ROOT_MY_LIFE_ID) === ROOT_MY_LIFE_ID).length;
  const summaryCount = (tasks || []).length;
  const dailyFocusCount = allOpenTasks.filter(task => task.dueDate === todayDateKey || task.repeat === "daily" || task.repeat === "weekdays").length;
  const overdueOpenCount = allOpenTasks.filter(task => task.dueDate && task.dueDate < todayDateKey).length;
  const unreadNotices = (notificationLog || []).filter(n => !n.readAt).length;

  useEffect(() => {
    if (sidebarSelection.type === "task" && sidebarSelection.id && !selectedTaskForSidebar) {
      setSidebarSelection({ type: null, id: null });
    }
  }, [sidebarSelection, selectedTaskForSidebar]);

  useEffect(() => {
    if (sidebarSelection.type === "habit" && sidebarSelection.id && !selectedHabitForSidebar) {
      setSidebarSelection({ type: null, id: null });
    }
  }, [sidebarSelection, selectedHabitForSidebar]);

  useEffect(() => {
    if (sidebarSelection.type === "course" && sidebarSelection.courseId && !selectedCourseForSidebar) {
      setSidebarSelection({ type: null, id: null });
    }
  }, [sidebarSelection, selectedCourseForSidebar]);

  useEffect(() => {
    if (!pomodoroActive || !pomodoroEnd) return;
    const iv = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((pomodoroEnd - Date.now()) / 1000));
      setPomodoroSec(remaining);
      if (remaining <= 0) {
        clearInterval(iv);
        setPomodoroActive(false);
        setPomodoroEnd(null);
        setPomodoroSec(0);
        const didComplete = window.confirm(settings.lang === "ar" ? "هل أكملت هذه المهمة؟" : "Did you complete this task?");
        if (didComplete && pomodoroTaskId) {
          setTasks(prev => (prev || []).map(t => t.id === pomodoroTaskId ? { ...t, done: true, completedAt: Date.now(), completedOn: todayDateKey } : t));
        }
        setPomodoroTaskId(null);
      }
    }, 1000);
    return () => clearInterval(iv);
  }, [pomodoroActive, pomodoroEnd, pomodoroTaskId, settings.lang, todayDateKey, setTasks]);

  useEffect(() => {
    if (sidebarSelection.type !== "task") { /* Sidebar input clearing moved to component logic */ }
  }, [sidebarSelection]);

  const todayStart = useMemo(() => {
    const d = new Date(`${todayDateKey}T00:00:00`);
    d.setHours(0, 0, 0, 0);
    return d;
  }, [todayDateKey]);
  const yesterdayDateKey = useMemo(() => toDateKey(new Date(todayStart.getTime() - 86400000)), [todayStart]);
  const tomorrowDateKey = useMemo(() => toDateKey(new Date(todayStart.getTime() + 86400000)), [todayStart]);

  const dayStrip = useMemo(() => Array.from({ length: 91 }, (_, i) => {
    const d = new Date(todayStart);
    d.setDate(d.getDate() + (i - 45));
    const iso = toDateKey(d);
    const isTodayDay = iso === todayDateKey;
    const isYesterday = iso === yesterdayDateKey;
    const isTomorrow = iso === tomorrowDateKey;
    let label = d.toLocaleDateString(settings.lang === "ar" ? "ar-EG" : "en-US", { weekday: "short" });
    if (settings.lang === "ar") {
      if (isYesterday) label = "أمس";
      if (isTodayDay) label = "اليوم";
      if (isTomorrow) label = "غدًا";
    } else {
      if (isYesterday) label = "Yesterday";
      if (isTodayDay) label = "Today";
      if (isTomorrow) label = "Tomorrow";
    }
    return { iso, day: d.getDate(), label, isTodayDay };
  }), [todayStart, settings.lang, todayDateKey, yesterdayDateKey, tomorrowDateKey]);

  useEffect(() => {
    if (tab !== "today" || !todayOpen.timeline) return;
    const centerTarget = () => {
      // The Today view is lazy-loaded, so the strip may mount after this effect first runs.
      const scroller = dayStripRef.current;
      if (!scroller) return;
      const target = scroller.querySelector(`[data-day-iso="${todayFocusDate}"]`);
      if (!target) return;
      // Use viewport rects and a relative delta: this is correct in both LTR and RTL,
      // where scrollLeft is negative and offsetLeft is relative to a wrapper, not the scroller.
      const sRect = scroller.getBoundingClientRect();
      const tRect = target.getBoundingClientRect();
      const delta = (tRect.left + tRect.width / 2) - (sRect.left + sRect.width / 2);
      scroller.scrollTo({
        left: scroller.scrollLeft + delta,
        behavior: didCenterDayRef.current ? "smooth" : "auto",
      });
      didCenterDayRef.current = true;
    };
    const rafId = requestAnimationFrame(centerTarget);
    // Layout (lazy views, fonts) can settle after the first frames, which clamps the scroll to 0.
    const retryIds = [60, 250, 600, 1200, 2500].map((ms) => setTimeout(() => {
      const el = dayStripRef.current;
      const tg = el && el.querySelector(`[data-day-iso="${todayFocusDate}"]`);
      if (!el || !tg) return;
      const er = el.getBoundingClientRect();
      const tr = tg.getBoundingClientRect();
      const off = Math.abs((tr.left + tr.width / 2) - (er.left + er.width / 2));
      if (!didCenterDayRef.current || off > 4) centerTarget();
    }, ms));
    return () => {
      cancelAnimationFrame(rafId);
      retryIds.forEach(clearTimeout);
    };
  }, [tab, todayFocusDate, todayDateKey, dayStrip.length, todayOpen.timeline, dayCenterTick]);

  useEffect(() => {
    if (tab !== "today") return;
    didCenterDayRef.current = false;
    setTodayFocusDate(todayDateKey);
    setDayCenterTick(v => v + 1);
    // Runs on entering the Today tab only (not on day rollover, which syncDay handles without dropping a chosen day).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const todayFocusTasks = useMemo(() => (tasks || [])
    .filter((task) => task.dueDate === todayFocusDate)
    .filter((task) => !activeFolderScope || activeFolderScope.has(task.folderId || ROOT_MY_LIFE_ID))
    .sort((a, b) => {
      if ((a.done ? 1 : 0) !== (b.done ? 1 : 0)) return (a.done ? 1 : 0) - (b.done ? 1 : 0);
      const ao = a.order ?? a.createdAt ?? 0;
      const bo = b.order ?? b.createdAt ?? 0;
      return ao - bo;
    }), [tasks, todayFocusDate, activeFolderScope]);

  const todayPendingTasks = useMemo(() => todayFocusTasks.filter(task => !task.done), [todayFocusTasks]);
  const todaySubtaskTasks = useMemo(() => todayFocusTasks.filter(task => !task.done && (task.subtasks || []).length > 0), [todayFocusTasks]);
  const todayCompletedTasks = useMemo(() => (tasks || [])
    .filter(task => task.done)
    .filter(task => !activeFolderScope || activeFolderScope.has(task.folderId || ROOT_MY_LIFE_ID))
    .filter(task => {
      const completedDay = task.completedOn || (task.done ? task.dueDate : null);
      return completedDay === todayFocusDate;
    })
    .sort((a, b) => (b.completedAt || b.createdAt || 0) - (a.completedAt || a.createdAt || 0)), [tasks, todayFocusDate, activeFolderScope]);

  const allTagEntries = useMemo(() => {
    const safeOpenTasks = allOpenTasks || [];
    const safeCourses = COURSES || [];
    return [
      ...safeOpenTasks.flatMap(task => (task.tags || []).map(tag => String(tag || "").trim()).filter(Boolean)),
      ...safeCourses.flatMap(course => (course.tags || []).map(tag => String(tag || "").trim()).filter(Boolean))
    ];
  }, [allOpenTasks, COURSES]);

  const tasksWithSubtasks = useMemo(() => (tasks || [])
    .filter(task => (task.subtasks || []).length > 0)
    .filter(task => !activeFolderScope || activeFolderScope.has(task.folderId || ROOT_MY_LIFE_ID))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)), [tasks, activeFolderScope]);

  function getHabitWeekDone(hid) {
    const base = new Date(`${liveTodayKey}T00:00:00`);
    const day = base.getDay();
    const weekStart = new Date(base); // first day of the week (Saturday by default)
    weekStart.setDate(base.getDate() - weekColumn(day, weekStartFromSetting(settings.weekStart)));
    const target = (habitDefs || []).find(h => h.id === hid)?.target;
    let done = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      const k = toDateKey(d);
      if (habitValueDone((habHist[k] || {})[hid], target)) done += 1;
    }
    return done;
  }

  const activeHabitWeekDone = useMemo(() => {
    const activeHabitEditor = HABITS.find(h => h.id === habitEditorId) || null;
    return activeHabitEditor ? getHabitWeekDone(activeHabitEditor.id) : 0;
  }, [HABITS, habitEditorId, habHist, liveTodayKey]);

  useEffect(() => {
    if (!loaded) return;
    const moved = [];
    setTasks(prev => {
      const src = (prev || []);
      let changed = false;
      const next = src.map(task => {
        if (task.done) return task;
        if (!task.dueDate || task.dueDate >= todayDateKey) return task;
        changed = true;
        moved.push(task.title);
        return { ...task, dueDate: todayDateKey };
      });
      return changed ? next : src;
    });
    if (moved.length) {
      const count = moved.length;
      setGentleTaskNotice(settings.lang === "ar" ? `تم تحديث ${count} مهمة بتاريخ اليوم حتى لا تضيع منك.` : `Updated ${count} task(s) to today so they stay visible.`);
    }
  }, [todayDateKey, loaded, setTasks, settings.lang]);

  const folderNormDoneRef = useRef(false);
  useEffect(() => {
    if (folderNormDoneRef.current) return;
    const current = folders || [];
    const byId = new Map(current.map(f => [f.id, f]));

    // --- Pass 1: Build filtered folder list (legacy cleanup) ---
    const filtered = [];
    const seenIds = new Set();
    const pushIfMissing = (folder) => {
      if (!seenIds.has(folder.id)) {
        seenIds.add(folder.id);
        filtered.push(folder);
      }
    };
    const myLife = byId.get(ROOT_MY_LIFE_ID) || { id: ROOT_MY_LIFE_ID, name: ROOT_MY_LIFE_NAME, color: "#3b82f6", parentId: null };
    pushIfMissing({ ...myLife, name: ROOT_MY_LIFE_NAME, parentId: null });
    current.forEach(f => {
      if ([ROOT_MY_LIFE_ID, "work", "personal", "folder_courses", "folder_habits"].includes(f.id)) return;
      if (f.name === "Content" || f.id === ROOT_CONTENT_FOLDER_ID) return;
      const parentId = (f.parentId ?? null) === null ? ROOT_MY_LIFE_ID : (f.parentId ?? null);
      pushIfMissing({ ...f, parentId });
    });

    // --- Pass 2: Normalize parentId on the filtered result ---
    const next = filtered.map(f => {
      const normalized = { ...f };
      if (typeof normalized.parentId === "undefined") {
        normalized.parentId = normalized.id === ROOT_MY_LIFE_ID ? null : ROOT_MY_LIFE_ID;
      }
      if (normalized.id !== ROOT_MY_LIFE_ID && (normalized.parentId ?? null) === null) {
        normalized.parentId = ROOT_MY_LIFE_ID;
      }
      return normalized;
    });

    // --- Lightweight structural comparison (id + parentId only) ---
    if (current.length !== next.length) {
      folderNormDoneRef.current = true;
      setFolders(next);
      setTasks(prev => (prev || []).map(task => {
        if (["work", "personal", "folder_courses", "folder_habits", ROOT_CONTENT_FOLDER_ID].includes(task.folderId)) return { ...task, folderId: ROOT_MY_LIFE_ID };
        return task;
      }));
      return;
    }
    let changed = false;
    for (let i = 0; i < current.length; i++) {
      if (current[i].id !== next[i].id || current[i].parentId !== next[i].parentId || current[i].name !== next[i].name) {
        changed = true;
        break;
      }
    }
    folderNormDoneRef.current = true;
    if (changed) {
      setFolders(next);
      setTasks(prev => (prev || []).map(task => {
        if (["work", "personal", "folder_courses", "folder_habits", ROOT_CONTENT_FOLDER_ID].includes(task.folderId)) return { ...task, folderId: ROOT_MY_LIFE_ID };
        return task;
      }));
    }
  }, [folders, setFolders, setTasks, ROOT_MY_LIFE_ID, ROOT_MY_LIFE_NAME, ROOT_CONTENT_FOLDER_ID]);

  const folderAssignDoneRef = useRef(false);
  useEffect(() => {
    // Wait for the stored folders/tasks: running on the defaults would
    // reassign every track task to the root folder.
    if (!loaded || folderAssignDoneRef.current) return;
    folderAssignDoneRef.current = true;
    const validFolderIds = new Set((folders || []).map(f => f.id));
    const fallback = validFolderIds.has(ROOT_MY_LIFE_ID) ? ROOT_MY_LIFE_ID : (folders || [])[0]?.id;
    if (!fallback) return;
    setTasks(prev => {
      let changed = false;
      const next = (prev || []).map(task => {
        if (task.folderId && validFolderIds.has(task.folderId)) return task;
        changed = true;
        return { ...task, folderId: fallback };
      });
      return changed ? next : prev;
    });
    setHabitDefs(prev => {
      let changed = false;
      const next = (prev || []).map(habit => {
        const hid = ROOT_CONTENT_FOLDER_ID;
        if (habit.folderId === hid) return habit;
        changed = true;
        return { ...habit, folderId: validFolderIds.has(hid) ? hid : fallback };
      });
      return changed ? next : prev;
    });
    setCourseDefs(prev => {
      let changed = false;
      const next = (prev || []).map(course => {
        const cid = ROOT_CONTENT_FOLDER_ID;
        if (course.folderId === cid) return course;
        changed = true;
        return { ...course, folderId: validFolderIds.has(cid) ? cid : fallback };
      });
      return changed ? next : prev;
    });
  }, [loaded, folders, setTasks, setHabitDefs, setCourseDefs, ROOT_MY_LIFE_ID, ROOT_CONTENT_FOLDER_ID]);

  // NOTE: These effects are handled in useAppSync.js — removed from here to avoid duplicate state updates

  useEffect(() => {
    if (!loaded || cleanedLegacyDefaultsRef.current) return;
    cleanedLegacyDefaultsRef.current = true;

    // Rename "Courses" -> "كورسَات" for ROOT_MY_LIFE_ID if it hasn't happened yet
    setFolderPages(prev => (prev || []).map(p => 
      (p.id === "courses" && p.folderId === ROOT_MY_LIFE_ID && p.nameAr === "الكورسات") 
      ? { ...p, nameAr: "كورسَات" } 
      : p
    ));

    setCourseDefs(prev => {
      const src = Array.isArray(prev) ? prev : [];
      if (src.length === 0) return [];
      return src;
    });

    const legacyHabitIds = new Set([
      "prayer", "quran", "english",
      "workout", "sleep", "recovery"
    ]);
    setHabitDefs(prev => {
      const src = Array.isArray(prev) ? prev : [];
      return src.filter(h => !legacyHabitIds.has(h.id));
    });
  }, [loaded, setCourseDefs, setHabitDefs]);

  const allActiveCourses = useMemo(() => COURSES.filter(c => !c.locked), [COURSES]);
  const todayCourses = useMemo(() => allActiveCourses.filter(c => !activeFolderScope || activeFolderScope.has(c.folderId || ROOT_MY_LIFE_ID)), [allActiveCourses, activeFolderScope, ROOT_MY_LIFE_ID]);
  const totS = useMemo(() => allActiveCourses.reduce((a, c) => a + (c.sessions || []).length, 0), [allActiveCourses]);
  const donS = useMemo(() => allActiveCourses.reduce((a, c) => a + (progress[c.id] || 0), 0), [allActiveCourses, progress]);
  const ovPct = useMemo(() => totS ? Math.round(donS / totS * 100) : 0, [totS, donS]);
  const recDays = Math.max(0, Math.floor((new Date(liveTodayKey) - new Date(recStart || liveTodayKey)) / (864e5)));
  const last7 = useMemo(() => Array.from({ length: 7 }, (_, i) => toDateKey(new Date(Date.now() - (6 - i) * 864e5))), [liveTodayKey]);

  const quickUpcomingTasks = useMemo(() => allOpenTasks
    .filter(t => t.dueDate && t.dueDate > todayDateKey)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5), [allOpenTasks, todayDateKey]);
  const quickRecentTasks = useMemo(() => (tasks || [])
    .filter(t => t.done)
    .sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0))
    .slice(0, 5), [tasks]);

  const syncPayload = useMemo(() => {
    return {
      settings,
      icons,
      iconLibrary,
      courseDefs,
      habitDefs,
      folders,
      tasks,
      graphSettings,
      progress,
      subProg,
      habits,
      habHist,
      notes,
      recStart,
      folderPages,
    };
  }, [settings, icons, iconLibrary, courseDefs, habitDefs, folders, tasks, graphSettings, progress, subProg, habits, habHist, notes, recStart, folderPages]);

  // Extras layer: user content outside the core sync payload. Mirrors the stored keys (only keys that exist on this device).
  const [extrasMirror, setExtrasMirror] = useState({});
  const [extrasLoaded, setExtrasLoaded] = useState(false);
  const [extrasReadFailed, setExtrasReadFailed] = useState(false);
  const [resetFrozenState, setResetFrozenState] = useState(isStorageFrozenForReset());
  useEffect(() => { const f = () => setResetFrozenState(true); window.addEventListener(RESET_FROZEN_EVENT, f); return () => window.removeEventListener(RESET_FROZEN_EVENT, f); }, []);
  // Storage health (desktop): blocked when both the data file and its backup are unreadable.
  // While unknown or blocked, cloud sync stays off so empty defaults can never be synced.
  const otherFailed = sF || iF || ilF || cdF || hdF || fdF || tkF || gsF || pF || spF || hF || cfpF || fpF || fpiF || rF;
  const anyReadFailed = !!(hhF || nsF || otherFailed);
  const anyWritesPaused = !!(hhP || nsP || sP || iP || ilP || cdP || hdP || fdP || tkP || gsP || pP || spP || hP || cfpP || fpP || fpiP || rP);
  // Keys whose latest write failed. A later acknowledged write of the SAME key
  // clears it, so the banner disappears once the data really reached disk;
  // a success on another key does not hide a still-unsaved key.
  const [writeFailedKeys, setWriteFailedKeys] = useState(() => new Set());
  const writeFailed = writeFailedKeys.size > 0;
  useEffect(() => {
    const onFail = (e) => { const k = e?.detail?.key; if (!k) return; setWriteFailedKeys(prev => prev.has(k) ? prev : new Set(prev).add(k)); };
    const onOk = (e) => { const k = e?.detail?.key; if (!k) return; setWriteFailedKeys(prev => { if (!prev.has(k)) return prev; const next = new Set(prev); next.delete(k); return next; }); };
    window.addEventListener("mlpv4-storage-write-failed", onFail);
    window.addEventListener("mlpv4-storage-write-succeeded", onOk);
    return () => { window.removeEventListener("mlpv4-storage-write-failed", onFail); window.removeEventListener("mlpv4-storage-write-succeeded", onOk); };
  }, []);
  const [storageHealth, setStorageHealth] = useState(() => (typeof window !== "undefined" && window.storage && typeof window.storage.status === "function") ? { checked: false, blocked: false, backupDegraded: false } : { checked: true, blocked: false, backupDegraded: false });
  useEffect(() => {
    if (typeof window === "undefined" || !window.storage || typeof window.storage.status !== "function") return undefined;
    let alive = true;
    const poll = async () => {
      try {
        const s = await window.storage.status();
        if (alive && s) setStorageHealth((prev) => (prev.checked && prev.blocked === !!s.blocked && prev.backupDegraded === !!s.backupDegraded) ? prev : { checked: true, blocked: !!s.blocked, backupDegraded: !!s.backupDegraded });
      } catch {
        if (alive) setStorageHealth((prev) => ({ ...prev, checked: true, blocked: true }));
      }
    };
    poll();
    const id = setInterval(poll, 3000);
    return () => { alive = false; clearInterval(id); };
  }, []);
  useEffect(() => {
    let alive = true;
    (async () => {
      const init = {};
      let failed = false;
      // Strict: missing is fine (fresh), but a read error, a parse failure or the wrong shape means the mirror is unknown and
      // must not be treated as empty (that would let sync push or overwrite as if the user had no extras).
      for (const [name, [key]] of Object.entries(BACKUP_EXTRAS)) {
        try { const v = await readStoreKeyStrict(key); if (v !== undefined) { if (checkShape(name, v)) failed = true; else init[name] = v; } }
        catch { failed = true; }
      }
      if (alive) { if (failed) setExtrasReadFailed(true); setExtrasMirror((prev) => ({ ...init, ...prev })); setExtrasLoaded(true); }
    })();
    const byKey = Object.fromEntries(Object.entries(BACKUP_EXTRAS).map(([name, [key]]) => [key, name]));
    const onEvt = (e) => { const d = e && e.detail; if (d && byKey[d.key]) setExtrasMirror((prev) => ({ ...prev, [byKey[d.key]]: d.value })); };
    window.addEventListener("mlpv4-storage-sync", onEvt);
    return () => { alive = false; window.removeEventListener("mlpv4-storage-sync", onEvt); };
  }, []);
  // Resolves true only when every extras key was durably written. Sync awaits this before advancing the extras baseline.
  // Returns a provenance result {provenance, applied, failed, edited} (names). "edited" = a non-apply writer (the user/app) touched that
  // key while its apply was in flight, so the stored value is not provably the cloud one: sync must ask, never baseline it.
  const applyExtras = useCallback(async (items) => {
    const writes = [], applied = [], failed = [], edited = [];
    Object.entries(items || {}).forEach(([name, value]) => {
      const def = BACKUP_EXTRAS[name];
      if (!def) return; // an extras name this app version does not know (newer client): skipped by design, nothing to store here
      // Known name with a null or malformed cloud value: never stored, and NOT a successful adoption.
      if (value === undefined || value === null || checkShape(name, value)) { failed.push(name); return; }
      if (isStorageFrozenForReset()) { failed.push(name); return; }
      const seq0 = userSeqOf(def[0]);
      // The mirror/UI event fires only AFTER the store acks: before that the value is not durable.
      writes.push(writeStoreKey(def[0], value, true).then(() => { try { window.dispatchEvent(new CustomEvent("mlpv4-storage-sync", { detail: { key: def[0], value } })); } catch { /* ignore */ } if (userSeqOf(def[0]) !== seq0) edited.push(name); else applied.push(name); }).catch(() => { failed.push(name); }));
    });
    await Promise.all(writes);
    return { provenance: true, ok: failed.length === 0 && edited.length === 0, applied, failed, edited };
  }, []);
  const confirmApplied = useCallback((sinceMs) => writesDurableSince(sinceMs), []);
  // Atomic apply (Electron store with setMany). The context is taken at the start of every sync cycle, before local data is read; any user
  // change to synced data afterwards makes applyAtomic refuse with nothing stored or published. In a plain browser (no setMany) beginAtomic
  // returns undefined and sync keeps using the per-key path.
  const syncedStorageKeys = useMemo(() => [...Object.values(CORE_STORAGE_KEYS), ...Object.values(BACKUP_EXTRAS).map((d) => d[0])], []);
  const beginAtomic = useCallback(() => (typeof window !== "undefined" && window.storage && typeof window.storage.setMany === "function" ? beginApplyCtx(syncedStorageKeys) : undefined), [syncedStorageKeys]);
  const applyAtomic = useCallback(async (ctx, applyCore, items, isCurrent, resetScope) => { const resetValues = {}; const r = await applyBatch(ctx, (stageDirect) => {
    // Cloud choice: values the chosen cloud copy does not hold are reset in the SAME all-or-nothing write, never left next to it.
    if (resetScope && resetScope.core) {
      const emptyCore = { settings: {}, icons: DEFAULT_ICONS, iconLibrary: [], courseDefs: COURSES_BASE, habitDefs: HABITS_BASE, folders: [{ id: ROOT_MY_LIFE_ID, name: ROOT_MY_LIFE_NAME, color: "#3b82f6", parentId: null }], folderPages: [{ id: "courses", name: "Courses", nameAr: "كورسَات", folderId: ROOT_MY_LIFE_ID, pageType: "courses" }, { id: "habits", name: "Habits", nameAr: "العادات", folderId: ROOT_MY_LIFE_ID, pageType: "habits" }], tasks: [], graphSettings: GRAPH_SETTINGS_DEFAULT, progress: {}, subProg: {}, habits: {}, habHist: {}, notes: [], recStart: TODAY };
      for (const [name, v] of Object.entries(emptyCore)) { const key = CORE_STORAGE_KEYS[name]; if (key) stageDirect(key, v); }
    }
    if (resetScope && Array.isArray(resetScope.extras)) {
      const emptyExtras = { customFilters: [], customTags: [], coreFolderPages: CORE_FOLDER_PAGES_DEFAULT, folderPageItems: {}, folderPageNotebooks: {}, focusRecords: [], focusDailyLog: {}, journalEntries: [], countdowns: [], savedFilters: { v: 1, owner: null, entries: {}, tombs: {} }, tagDefs: { v: 1, owner: null, entries: {}, tombs: {} }, taskDefaults: { v: 1, owner: null, entries: {}, tombs: {} }, calendarColorRules: { v: 1, owner: null, entries: {}, tombs: {} }, quotesLibrary: DEFAULT_QUOTES_LIBRARY,
        // Same values as the default the Today view stores for this key.
        quotesPrefs: { enabled: true, mode: "mixed", categories: { motivational: true, islamic: true, quran: true }, animationsEnabled: true, maxShowsPerQuote: 5, cooldownDays: 7, autoFetch: true, autoFetchEveryDays: 3, rotateEveryMinutes: 180, fontFamily: "ui", fontSize: 14, animationStyle: "aurora", animationSpeed: 1, animationOpacity: 1 },
        // Synced settings: each store's own default (its normalize fills any gap).
        addBarPrefs: { order: ["type", "due", "start", "time", "repeat", "repeatRule", "reminder", "reminder2", "channel", "sound", "constant", "estimate", "tags", "subtasks", "location", "note"], inputStyle: "filled", templates: [], hidden: [], shape: "single", enterMode: "enter-adds", rows: 3 },
        focusPresets: [], groupSort: { groupBy: "none", sortBy: "created" }, listPrefs: { pinned: [], order: [] },
        smartListModes: {}, calendarVisible: { visible: null }, reading: { sections: [], links: [] },
        sketchScope: { today: true, tasks: true, habits: true, notes: true, calendar: true, courses: true, stats: true, graph: true, pomodoro: true, settings: true } };
      for (const name of resetScope.extras) { const def = BACKUP_EXTRAS[name]; if (def && Object.prototype.hasOwnProperty.call(emptyExtras, name)) { stageDirect(def[0], emptyExtras[name]); resetValues[name] = emptyExtras[name]; } }
    }
    if (applyCore) applyCore();
    for (const [name, value] of Object.entries(items || {})) {
      const def = BACKUP_EXTRAS[name];
      if (!def) continue; // extras name from a newer client: skipped by design
      if (value === undefined || value === null || checkShape(name, value) || isStorageFrozenForReset()) throw new Error("extras value not storable: " + name);
      stageDirect(def[0], value);
    }
  }, isCurrent);
    // Revision evidence, not time: the apply wrote no user-write sequence numbers (applies bypass markUser). If the user-write counter is still
    // at this value when the applied content renders, that content is the applied remote data. Any user write moves the counter and
    // permanently disowns the claim, so an edit made during or after the apply stays "Unsaved".
    if (r && r.ok && Array.isArray(r.applied) && r.applied.length > 0 && Array.isArray(r.touched) && r.touched.length === 0) applyClaimRef.current = { seq: userSeqNow(), confirmed: false };
    // Tell sync which default values this reset stored, so it records them as the baseline and does not upload them as if the user typed them.
    return r && r.ok && Object.keys(resetValues).length > 0 ? { ...r, resetValues } : r;
  }, []);

  const applyClaimRef = useRef(null);
  const syncPayloadVersionRef = useRef(0);
  const syncPayloadHash = useMemo(() => {
    // The canonical JSON text itself is the identity: dirty is decided by full equality, so two different payloads can never look the same.
    // Key order changes read as "changed" (the safe side). On a serialize failure fall back to a fresh counter (always "changed").
    try {
      return "j" + JSON.stringify([syncPayload, extrasMirror]);
    } catch {
      syncPayloadVersionRef.current += 1;
      return "v" + syncPayloadVersionRef.current;
    }
  }, [syncPayload, extrasMirror]);

  // Applied remote data is stored through these setters, in one synchronous run. The user-write counter after each call is the last write that
  // belongs to the apply; any later user write moves the counter and disowns the claim (revision evidence, not time).
  const cloudSettersRaw = useMemo(
    () => ({
      setSettings,
      setIcons,
      setIconLibrary,
      setCourseDefs,
      setHabitDefs,
      setFolders,
      setTasks,
      setGraphSettings,
      setProgress,
      setSubProg,
      setHabits,
      setHabHist,
      setNotes,
      setRecStart,
      setFolderPages,
    }),
    [setSettings, setIcons, setIconLibrary, setCourseDefs, setHabitDefs, setFolders, setTasks, setGraphSettings, setProgress, setSubProg, setHabits, setHabHist, setNotes, setRecStart, setFolderPages]
  );
  const cloudSetters = useMemo(() => {
    const out = {};
    for (const [name, fn] of Object.entries(cloudSettersRaw)) out[name] = (...args) => { const r = fn(...args); applyClaimRef.current = { seq: userSeqNow(), confirmed: false }; return r; };
    return out;
  }, [cloudSettersRaw]);

  // Step 4: cloudSync only when user explicitly presses Ctrl+S (isSyncPending=true)
  const cloudSync = useStrideCloudSync({
    db,
    user,
    // notes/habHist must be hydrated and readable: an unread key is init [], which would push as an intentional deletion.
    ready: loaded && hhL && nsL && !resetFrozenState && !anyReadFailed && !extrasReadFailed && extrasLoaded && storageHealth.checked && !storageHealth.blocked,
    extras: extrasMirror,
    applyExtras,
    confirmApplied,
    beginAtomic,
    applyAtomic,
    enabled: Boolean(user) && configured && isSyncPending,
    payload: syncPayload,
    payloadHash: syncPayloadHash,
    setters: cloudSetters,
    // The app persists defaults at boot, so "untouched" cannot be proven: never auto-apply, always ask on first sign-in.
    deviceUntouched: false,
    onQuotaExceeded: quotaFallbackToDrive,
    // Voice/images/PDFs lifted out of the Firebase payload go to the user's
    // own Drive (only if already connected; never pops OAuth during sync).
    onAttachmentsExtracted: (extracted) => uploadExtractedToDrive(extracted),
  });

  // Local backup file: export / import (also accepts exports saved from the sync conflict dialog).
  // Core categories are the cloud-sync payload. "extras" are user-authored data that cloud sync does not carry yet; they live in local storage keys.
  const readStoreKey = async (key) => {
    try {
      if (window.storage && typeof window.storage.get === "function") { const r = await window.storage.get(key); return r && r.value != null ? JSON.parse(r.value) : undefined; }
      const raw = window.localStorage.getItem(key); return raw ? JSON.parse(raw) : undefined;
    } catch { return undefined; }
  };
  // Export path: a read or parse failure must abort the backup instead of silently leaving that key out.
  const readStoreKeyStrict = async (key) => {
    if (window.storage && typeof window.storage.get === "function") {
      const r = await window.storage.get(key);
      if (r && r.error) throw new Error("storage read failed: " + key);
      return r && r.value != null ? JSON.parse(r.value) : undefined;
    }
    const raw = window.localStorage.getItem(key); return raw ? JSON.parse(raw) : undefined;
  };
  const writeStoreKey = async (key, value, apply) => {
    if (isStorageFrozenForReset()) { registerObligation(key, () => Promise.resolve(false)); throw new Error("storage frozen: " + key); }
    const ok = await persistKey(key, JSON.stringify(value), apply ? { apply: true } : undefined);
    if (!ok) throw new Error("storage write failed: " + key);
  };
  const downloadJson = (name, obj) => {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  const buildBackupObject = async () => {
    const extras = {};
    for (const [name, [key]] of Object.entries(BACKUP_EXTRAS)) { const v = await readStoreKeyStrict(key); if (v !== undefined) extras[name] = v; }
    return { format: "stride-backup", version: 2, exportedAt: new Date().toISOString(), data: syncPayload, extras };
  };
  const buildBackupText = async () => JSON.stringify(await buildBackupObject());
  const handleExportBackup = async () => {
    // A backup built while some saved data could not be read would silently omit it and look complete.
    if (anyReadFailed) { try { window.alert(settings?.lang === "ar" ? "تعذّرت قراءة بعض بياناتك المحفوظة، لذلك لم يتم إنشاء نسخة احتياطية كاملة." : "Some of your saved data could not be read, so a complete backup cannot be made right now."); } catch {} return; }
    try { downloadJson(`stride-backup-${new Date().toISOString().slice(0, 10)}.json`, await buildBackupObject()); } catch { try { window.alert(settings?.lang === "ar" ? "تعذّر إنشاء النسخة الاحتياطية لأن بعض البيانات لم تُقرأ." : "The backup was not created because some saved data could not be read."); } catch {} }
  };
  const typeOk = (kind, v) => (kind === "array" ? Array.isArray(v) : kind === "object" ? (v && typeof v === "object" && !Array.isArray(v)) : v !== undefined && v !== null);
  const coreTypeOk = (k, v) => (["tasks","courseDefs","habitDefs","folders","folderPages","iconLibrary"].includes(k) ? Array.isArray(v) : k === "recStart" ? typeof v === "string" : k === "notes" ? (Array.isArray(v) || (v && typeof v === "object")) : v && typeof v === "object");
  const countOf = (v) => (Array.isArray(v) ? v.length : v && typeof v === "object" ? Object.keys(v).length : 1);
  // Step 1: read and validate a file without changing anything. Returns the exact categories that would be replaced.
  const parseBackupFile = async (file) => {
    try {
      if (!file || typeof file.text !== "function") return { ok: false, error: "No file" };
      const parsed = JSON.parse(await file.text());
      const data = parsed && parsed.format === "stride-backup" && parsed.data ? parsed.data : parsed;
      const extras = parsed && parsed.extras && typeof parsed.extras === "object" && !Array.isArray(parsed.extras) ? parsed.extras : {};
      if (!data || typeof data !== "object" || Array.isArray(data)) return { ok: false, error: "Not a Stride backup file" };
      const core = BACKUP_KEYS.filter((k) => Object.prototype.hasOwnProperty.call(data, k));
      const ext = Object.keys(BACKUP_EXTRAS).filter((k) => Object.prototype.hasOwnProperty.call(extras, k));
      if (!core.length && !ext.length) return { ok: false, error: "Not a Stride backup file" };
      const badCore = core.find((k) => !coreTypeOk(k, data[k]) || checkShape(k, data[k]));
      if (badCore) return { ok: false, error: `Invalid field: ${badCore}` };
      const badExt = ext.find((k) => !typeOk(BACKUP_EXTRAS[k][1], extras[k]) || checkShape(k, extras[k]));
      if (badExt) return { ok: false, error: `Invalid field: ${badExt}` };
      const categories = [...core.map((k) => ({ key: k, count: countOf(data[k]) })), ...ext.map((k) => ({ key: k, count: countOf(extras[k]) }))];
      return { ok: true, data, extras, core, ext, categories };
    } catch { return { ok: false, error: "Could not read backup file" }; }
  };
  // Step 2: save a copy of what is on the device (downloaded as a file AND kept as the last 3 local copies), then replace only the listed categories.
  const applyBackup = async (parsed) => {
    if (anyReadFailed) return { ok: false, error: "Some saved data could not be read on this device. Nothing was changed." };
    try {
      const before = await buildBackupObject();
      // Safety gate: replacement only proceeds when a non-empty backup of this device was built, kept locally AND handed to a file download.
      const backupErr = { ok: false, error: "Could not create a backup of this device first. Nothing was changed." };
      const beforeText = JSON.stringify(before);
      if (!before || !before.data || beforeText.length < 50) return backupErr;
      try {
        const prefix = PREIMPORT_PREFIX;
        localStorage.setItem(prefix + new Date().toISOString(), beforeText);
        Object.keys(localStorage).filter((k) => k.startsWith(prefix)).sort().slice(0, -3).forEach((k) => localStorage.removeItem(k));
      } catch { return backupErr; }
      try { downloadJson(`stride-before-import-${new Date().toISOString().replace(/[:.]/g, "-")}.json`, before); } catch { return backupErr; }
      const map = { settings: "setSettings", icons: "setIcons", iconLibrary: "setIconLibrary", courseDefs: "setCourseDefs", habitDefs: "setHabitDefs", folders: "setFolders", folderPages: "setFolderPages", tasks: "setTasks", graphSettings: "setGraphSettings", progress: "setProgress", subProg: "setSubProg", habits: "setHabits", habHist: "setHabHist", notes: "setNotes", recStart: "setRecStart" };
      parsed.core.forEach((k) => cloudSettersRaw[map[k]]?.(parsed.data[k]));
      for (const k of parsed.ext) await writeStoreKey(BACKUP_EXTRAS[k][0], parsed.extras[k]);
      // Extras live in hooks that only read storage at start: reload so they pick the restored values up.
      if (parsed.ext.length) setTimeout(() => { try { window.location.reload(); } catch { /* ignore */ } }, 1200);
      return { ok: true, restored: [...parsed.core, ...parsed.ext] };
    } catch { return { ok: false, error: "Import failed" }; }
  };

  // Restore-safe first sync: one cycle per signed-in uid per session (the cycle reads the cloud first)
  const initialSyncUidRef = useRef("");
  useEffect(() => {
    const uid = user?.uid || "";
    if (!uid) { initialSyncUidRef.current = ""; return; }
    if (!loaded || !configured || initialSyncUidRef.current === uid) return;
    initialSyncUidRef.current = uid;
    setIsSyncPending(true);
  }, [user?.uid, loaded, configured]);

  // Step 4: Reset isSyncPending when sync completes
  useEffect(() => {
    if (cloudSync.status === "synced" && isSyncPending) {
      // Mark clean only up to the snapshot this cycle actually pushed/read (edits made mid-cycle stay dirty)
      // Only a cycle that ended synced (durable apply acknowledged) confirms an apply claim, and only if no user write happened since the apply.
      { const c = applyClaimRef.current; if (c && userSeqNow() === c.seq) c.confirmed = true; }
      lastSyncedPayloadHashRef.current = cloudSync.syncedPayloadHash || syncPayloadHash;
      setIsDirty((cloudSync.syncedPayloadHash || syncPayloadHash) !== syncPayloadHash);
      setIsSyncPending(false);
    }
  }, [cloudSync.status, cloudSync.syncedPayloadHash, isSyncPending, syncPayloadHash]);

  // Claim lifecycle: it never outlives an error, a new cycle (pending going true), an account change or a Reset.
  useEffect(() => { if (cloudSync.status === "error") applyClaimRef.current = null; }, [cloudSync.status]);
  useEffect(() => { if (isSyncPending) { const c = applyClaimRef.current; if (c && c.confirmed) applyClaimRef.current = null; } }, [isSyncPending]);
  useEffect(() => { applyClaimRef.current = null; }, [user?.uid]);
  useEffect(() => { const f = () => { applyClaimRef.current = null; }; window.addEventListener(RESET_FROZEN_EVENT, f); return () => window.removeEventListener(RESET_FROZEN_EVENT, f); }, []);

  // Step 4: Initialize sync baseline when local state is fully loaded
  useEffect(() => {
    if (!loaded) return;
    if (!lastSyncedPayloadHashRef.current) {
      lastSyncedPayloadHashRef.current = syncPayloadHash;
      setIsDirty(false);
    }
  }, [loaded, syncPayloadHash]);

  // Step 4: Mark as dirty only when payload diverges from last synced baseline
  useEffect(() => {
    if (!loaded) return;
    const claim = applyClaimRef.current;
    if (claim && claim.confirmed && userSeqNow() === claim.seq && lastSyncedPayloadHashRef.current && syncPayloadHash !== lastSyncedPayloadHashRef.current) lastSyncedPayloadHashRef.current = syncPayloadHash;
    const nextDirty = Boolean(syncPayloadHash) && syncPayloadHash !== lastSyncedPayloadHashRef.current;
    if (nextDirty !== isDirty) {
      setIsDirty(nextDirty);
    }
  }, [loaded, syncPayloadHash, isDirty, isSyncPending, cloudSync.status]);

  // Step 4: Show "Unsaved" when dirty or actively syncing
  const syncIcon = isDemoMode ? "save" : isSyncPending && cloudSync.status === "saving" ? "refresh-cw" : isSyncPending && cloudSync.status === "pulling" ? "cloud" : cloudSync.status === "error" ? "alert-triangle" : isDirty && !isSyncPending ? "save" : cloudSync.status === "synced" || !isSyncPending ? "check" : "cloud";
  const manualSync = () => {
    // Step 4: Manual trigger for Ctrl+S — enables sync for one cycle
    // After an error the cycle does not re-run by itself (isSyncPending stays true). A deliberate user action retries once.
    if (cloudSync.status === "error" && isSyncPending) { cloudSync.retry?.(); return; }
    if (!isDirty) return; // Nothing to sync
    setIsSyncPending(true);
  };

  useNotifications({
    settings,
    tasks,
    habitDefs,
    habitCalendar: habits,
    habHist,
    todayDateKey,
    loaded,
    cloudSync,
    pushNotificationEntry,
    notifyNative: (payload) => window?.strideDesktop?.notify?.(payload),
  });

  useEffect(() => {
    isDirtyRef.current = isDirty;
  }, [isDirty]);

  useEffect(() => {
    isSyncPendingRef.current = isSyncPending;
  }, [isSyncPending]);

  useEffect(() => {
    manualSyncRef.current = manualSync;
  }, [manualSync]);

  // Stage 2: legacy interval auto sync stays OFF until the real-host sync gate
  // closes. The legacy checkbox maps to the AUTO_SYNC_KEY config (enabled=false);
  // the effect below is kept but hard-gated off.
  const autoSyncEnabled = false;
  const autoSyncIntervalMs = [30000, 60000, 300000, 600000].includes(Number(settings.autoSyncIntervalMs))
    ? Number(settings.autoSyncIntervalMs)
    : 60000;
  const canCloudSync = Boolean(user) && configured;

  useEffect(() => {
    if (autoSyncIntervalRef.current) {
      clearInterval(autoSyncIntervalRef.current);
      autoSyncIntervalRef.current = null;
    }

    if (!autoSyncEnabled || !canCloudSync) return;

    autoSyncIntervalRef.current = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      if (!isDirtyRef.current) return;
      if (isSyncPendingRef.current) return;
      manualSyncRef.current?.();
    }, autoSyncIntervalMs);

    return () => {
      if (autoSyncIntervalRef.current) {
        clearInterval(autoSyncIntervalRef.current);
        autoSyncIntervalRef.current = null;
      }
    };
  }, [autoSyncEnabled, autoSyncIntervalMs, canCloudSync]);

  useEffect(() => {
    if (!taskCtxMenu) return;
    const close = () => { setTaskCtxMenu(null); setTaskCtxSubMenu(null); setTaskCtxCal(false); setTaskCtxConfirm(null); setTaskCtxCalMode(null); };
    const timer = setTimeout(() => document.addEventListener("click", close), 0);
    return () => { clearTimeout(timer); document.removeEventListener("click", close); };
  }, [taskCtxMenu]);
  useEffect(() => {
    if (!courseCtxMenu) return;
    const close = () => { setCourseCtxMenu(null); setCourseCtxMode(null); setCourseCtxInput(""); setCourseCtxCal(false); setCourseCtxCalMode(null); };
    const timer = setTimeout(() => document.addEventListener("click", close), 0);
    return () => { clearTimeout(timer); document.removeEventListener("click", close); };
  }, [courseCtxMenu]);
  useEffect(() => {
    if (!sessionCtxMenu) return;
    const close = () => { setSessionCtxMenu(null); setSessionCtxMode(null); };
    const timer = setTimeout(() => document.addEventListener("click", close), 0);
    return () => { clearTimeout(timer); document.removeEventListener("click", close); };
  }, [sessionCtxMenu]);

  const cs = useMemo(() => ({ ...bg }), [bg]);
  const appIconBtnBase = useMemo(() => ({ width: 38, height: 38, display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: 8, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 18, flexShrink: 0, transition: "all 0.15s" }), [cs.muted]);
  const graphPrefs = useMemo(() => ({ ...GRAPH_SETTINGS_DEFAULT, ...graphSettings }), [graphSettings]);

  const folderChildren = useCallback((pid) => folderChildrenMap.get(pid ?? null) || [], [folderChildrenMap]);
  const selectedFolder = useMemo(() => (folders || []).find(f => f.id === activeFolderId) || (folders || []).find(f => f.id === ROOT_MY_LIFE_ID) || null, [folders, activeFolderId, ROOT_MY_LIFE_ID]);
  const selectedFolderChildren = useMemo(() => selectedFolder ? folderChildren(selectedFolder.id) : [], [selectedFolder, folderChildren]);
  const selectedFolderTaskIds = useMemo(() => selectedFolder ? collectFolderScopeIds(selectedFolder.id) : null, [selectedFolder, collectFolderScopeIds]);
  const selectedFolderTasks = useMemo(() => (tasks || [])
    .filter(task => !selectedFolderTaskIds || selectedFolderTaskIds.has(task.folderId))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)), [tasks, selectedFolderTaskIds]);
  const selectedFolderHabits = useMemo(() => HABITS.filter(h => !selectedFolderTaskIds || selectedFolderTaskIds.has(h.folderId || ROOT_MY_LIFE_ID)), [HABITS, selectedFolderTaskIds, ROOT_MY_LIFE_ID]);
  const selectedFolderCourses = useMemo(() => COURSES.filter(c => !selectedFolderTaskIds || selectedFolderTaskIds.has(c.folderId || ROOT_MY_LIFE_ID)), [COURSES, selectedFolderTaskIds, ROOT_MY_LIFE_ID]);
  const folderCustomPages = useMemo(() => (folderPages || []).filter(p => (p.folderId || ROOT_MY_LIFE_ID) === (activeFolderId || ROOT_MY_LIFE_ID)), [folderPages, activeFolderId, ROOT_MY_LIFE_ID]);
  const folderViewPages = folderCustomPages;
  const currentFolderPage = useMemo(() => folderViewPages.find(p => p.id === activeFolderPageId) || folderViewPages[0], [folderViewPages, activeFolderPageId]);
  const folderPageKey = useMemo(() => `${activeFolderId || ROOT_MY_LIFE_ID}__${activeFolderPageId}`, [activeFolderId, ROOT_MY_LIFE_ID, activeFolderPageId]);
  const folderPageList = useMemo(() => folderPageItems[folderPageKey] || [], [folderPageItems, folderPageKey]);

  return {
    // A key that exists but cannot be read is reported through the existing storage-health banner (and keeps cloud sync gated).
    storageHealth: { ...storageHealth, writeFailed, blocked: storageHealth.blocked || anyReadFailed, readIssue: anyReadFailed ? { notes: !!nsF, history: !!hhF, other: !!(otherFailed), writesPaused: !!anyWritesPaused } : null },
    user, authLoading, authError, configured, signIn, signInGithub, emailAuth, resetPassword, logout, isDemoMode, effectiveUser,
    settings, setSettings, sL, icons, setIcons, iL, iconLibrary, setIconLibrary, ilL,
    courseDefs, setCourseDefs, cdL, habitDefs, setHabitDefs, hdL, folders, setFolders, fdL,
    tasks, setTasks, tkL, customFilters, setCustomFilters, customTags, setCustomTags,
    graphSettings, setGraphSettings, gsL, progress, setProgress, pL, subProg, setSubProg, spL,
    habits, setHabits, hL, habHist, setHabHist, notes, setNotes, noteCount,
    notificationLog, notifications, setNotificationLog, setNotifications, coreFolderPages, setCoreFolderPages, cfpL,
    folderPages, setFolderPages, fpL, folderPageItems, setFolderPageItems, fpiL,
    folderPageNotebooks, setFolderPageNotebooks, recStart, setRecStart, rL,
    isMobile, setIsMobile, leftSidebarW, setLeftSidebarW, rightSidebarW, setRightSidebarW, setPanelWidth,
    resizeLRef, resizeRRef, isResizing, setIsResizing,
    isDirty, isSyncPending, manualSync,
    tab, setTab, mobileDrawerOpen, setMobileDrawerOpen,
    todayFocusDate, setTodayFocusDate, liveTodayKey, setLiveTodayKey,
    isNavEditMode, setIsNavEditMode, navLongPressTimerRef,
    dayCenterTick, setDayCenterTick, todayOpen, setTodayOpen,
    expandedTodayTaskId, setExpandedTodayTaskId, dragTodayTaskId, setDragTodayTaskId,
    folderSidebarOpen, setFolderSidebarOpen, activeFolderId, setActiveFolderId,
    folderCollapsed, setFolderCollapsed,    editingFolderId, setEditingFolderId, editingFolderName, setEditingFolderName,
    editingFolderColor, setEditingFolderColor, editingFolderIcon, setEditingFolderIcon,
    addingChildForId, setAddingChildForId,
    newChildFolderName, setNewChildFolderName, newRootFolderName, setNewRootFolderName,
    sidebarAddingFolder, setSidebarAddingFolder, sidebarNewFolderName, setSidebarNewFolderName,
    sidebarFolderCollapsed, setSidebarFolderCollapsed, addingFilter, setAddingFilter,
    newFilterName, setNewFilterName, newFilterPreset, setNewFilterPreset,
    editingFilterId, setEditingFilterId, editingFilterName, setEditingFilterName,
    addingTag, setAddingTag, newTagName, setNewTagName, editingTagId, setEditingTagId,
    editingTagName, setEditingTagName, sidebarTaskTitle, setSidebarTaskTitle,
    sidebarTaskSubInput, setSidebarTaskSubInput, sidebarHabitName, setSidebarHabitName,
    sidebarCourseName, setSidebarCourseName, folderSwipePage, setFolderSwipePage,
    activeFolderPageId, setActiveFolderPageId, sidebarAddingPage, setSidebarAddingPage,
    newFolderPageName, setNewFolderPageName, editingPageId, setEditingPageId,
    editingPageName, setEditingPageName, editingCourseId, setEditingCourseId,
    editingCourseName, setEditingCourseName, editingHabitId, setEditingHabitId,
    editingHabitName, setEditingHabitName, habitEditorId, setHabitEditorId,
    habitEditorDraft, setHabitEditorDraft, editingSessionRef, setEditingSessionRef,
    editingSessionName, setEditingSessionName, editingSubtaskRef, setEditingSubtaskRef,
    editingSubtaskName, setEditingSubtaskName, newCourseInlineName, setNewCourseInlineName,
    newHabitInlineName, setNewHabitInlineName, habitMenuId, setHabitMenuId,
    taskCtxMenu, setTaskCtxMenu, taskCtxSubMenu, setTaskCtxSubMenu, taskCtxCal, setTaskCtxCal,
    taskCtxCalMonth, setTaskCtxCalMonth, taskCtxConfirm, setTaskCtxConfirm, taskCtxCalMode, setTaskCtxCalMode,
    courseCtxMenu, setCourseCtxMenu, courseCtxMode, setCourseCtxMode,
    courseCtxInput, setCourseCtxInput, courseCtxCal, setCourseCtxCal,
    courseCtxCalMonth, setCourseCtxCalMonth, courseCtxCalMode, setCourseCtxCalMode,
    sessionCtxMenu, setSessionCtxMenu, sessionCtxMode, setSessionCtxMode,
    subtaskCtxMenu, setSubtaskCtxMenu, 
    subtaskCtxCal, setSubtaskCtxCal, subtaskCtxCalMonth, setSubtaskCtxCalMonth, subtaskCtxConfirm, setSubtaskCtxConfirm,
    sidebarSelection, setSidebarSelection, openSubtaskId, setOpenSubtaskId,
    sidebarCourseExpSession, setSidebarCourseExpSession,
    sidebarCourseNewSubInput, setSidebarCourseNewSubInput,
    sidebarCourseNewSessionInput, setSidebarCourseNewSessionInput,
    pomodoroActive, setPomodoroActive, pomodoroEnd, setPomodoroEnd,
    pomodoroSec, setPomodoroSec, pomodoroTaskId, setPomodoroTaskId,
    taskBoardPreset, setTaskBoardPreset, notificationCenterOpen, setNotificationCenterOpen,
    folderPageItemInput, setFolderPageItemInput, expSubtaskTaskId, setExpSubtaskTaskId,
    expC, setExpC, expS, setExpS, dndSessRef, dndSubRef, dndCourseRef, dndOver, setDndOver,
    settingsPreferredTab, setSettingsPreferredTab, iconTarget, setIconTarget,
    gentleTaskNotice, setGentleTaskNotice, railDragId, setRailDragId, dragCourseId, setDragCourseId,
    dragSessionKey, setDragSessionKey, dragSubTaskKey, setDragSubTaskKey,
    undoStack, pushUndo, undo,
    bgParallaxOffset, setBgParallaxOffset, railGhostPos, setRailGhostPos,
    habitSwipeStartRef, railPressTimerRef, suppressRailClickRef, longPressTimerRef,
    dayStripRef, dayDragRef, suppressDayClickRef, didCenterDayRef, cleanedLegacyDefaultsRef,
    focusDateObj, focusMonthLabel, loaded, bg, accentObj, accent, fontStyle, t, isRTL,
    folderChildrenMap, collectFolderScopeIds, activeFolderScope, HABITS, COURSES,
    visibleCoursesForFolder, iconMode, getCourseIcon, getHabitIcon, NAV_CATALOG,
    NAV_CATALOG_IDS, bottomNavOrder, sideNavOrder, bottomNavVisible, sideNavVisible,
    sideNavPosition, RAIL_CATALOG, railOrder, railVisible, desktopRailTabs,
    APP_ORDERED_BOTTOM, PRIMARY_TABS, bottomNavNeedsScroll, desktopSideTabs, MORE_TABS,
    todayH, focusDayHabits, visibleHabitsForFolder, archivedHabitsForFolder, setHabitArchived, activeHabitEditor, visibleTodayHabits,
    listPrefs, setListPrefs, toggleListPin, moveListOrder,
    selectedTaskForSidebar, selectedHabitForSidebar, selectedGenericItemForSidebar,
    selectedCourseForSidebar, habDone, statusOf, tasksToday, todayDateKey,
    quickPanelDate, quickPanelDateLabel, profileName, userPhoto, next7DateKey,
    allOpenTasks, todayOpenCount, next7OpenCount, inboxOpenCount, summaryCount,
    dailyFocusCount, overdueOpenCount, unreadNotices, todayStart, yesterdayDateKey,
    tomorrowDateKey, dayStrip, todayFocusTasks, todayPendingTasks, todaySubtaskTasks,
    todayCompletedTasks, tasksWithSubtasks, allActiveCourses, todayCourses, totS, donS, ovPct,
    recDays, last7, quickUpcomingTasks, quickRecentTasks, syncPayload, cloudSetters, cloudSync, syncIcon, cs, appIconBtnBase, graphPrefs, handleExportBackup, parseBackupFile, applyBackup, buildBackupText,
    folderChildren, selectedFolder, selectedFolderChildren, selectedFolderTaskIds,
    selectedFolderTasks, selectedFolderHabits, selectedFolderCourses, folderCustomPages,
    folderViewPages, currentFolderPage, folderPageKey, folderPageList,
    editingCourseSubKey, setEditingCourseSubKey, editingCourseSubTitle, setEditingCourseSubTitle,
    viewingCourseSubKey, setViewingCourseSubKey, viewingCourseSubNote, setViewingCourseSubNote,
    editingPanelTitle, setEditingPanelTitle, panelTitleDraft, setPanelTitleDraft,
    newSubSubInput, setNewSubSubInput,
    activeHabitWeekDone, getHabitWeekDone,
    pushNotificationEntry, markNotificationsRead, markNotificationRead,
    ROOT_MY_LIFE_ID, ROOT_MY_LIFE_NAME, ROOT_CONTENT_FOLDER_ID, ROOT_CONTENT_FOLDER_NAME,
    GRAPH_SETTINGS_DEFAULT, CORE_FOLDER_PAGES_DEFAULT, PAGE_TYPES, TODAY: liveTodayKey,
    THEMES, ACCENTS, FONTS, toDateKey, reorderByIds,
    flattenSubtasks, normalizeSubtasks,
  };
}
