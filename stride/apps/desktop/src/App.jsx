import { getDeviceSyncOwner, parseQuickAdd, toDateKey } from "@stride/shared";
import CommandPalette from "./components/palette/CommandPalette";
import { useDeepLinks } from "./hooks/useDeepLinks";
import { repeatFieldsFor } from "./utils/quickAddDerive";
import SyncConflictDialog from "./components/SyncConflictDialog";
import React from "react";
import "./App.css";
import { BgPattern } from "./components/BgPattern";
import { AppHeader } from "./components/AppHeader";
import { BottomBar } from "./components/AppShell/BottomBar";
import { TopIcons } from "./components/AppShell/TopIcons";
import { NotificationPanel } from "./components/NotificationPanel";
import { FolderSidebarPanel } from "./components/AppShell/FolderSidebarPanel";
import { MobileDetailsOverlay } from "./components/AppShell/MobileDetailsOverlay";
import { MainContent } from "./components/AppShell/MainContent";
import { BottomNav } from "./components/BottomNav";
import { BottomNavEditor } from "./components/BottomNavEditor";
import { LoadingScreen } from "./components/LoadingScreen";
import { IconPicker } from "./components/IconPicker";
import { useAppContext } from "./hooks/useAppContext";
import { AppFolderTree, AppTaskCtxMenu, AppSelectionPanel, AppCourseCard, AppMovePickerOrchestrator } from "./components/AppUIParts";
import { TitleBar } from "./components/common/TitleBar";
import { LucideIcon } from "./components/icons/Icons";
import { SketchBackdrop } from "./components/SketchBackdrop";
import { useCaptureBridge } from "./hooks/useCaptureBridge";
import { AdminNotice } from "./components/AdminNotice";
import { ShareToReading } from "./components/ShareToReading";

export default function App() {
  const ctx = useAppContext();
  useCaptureBridge({ loaded: ctx.loaded, notes: ctx.notes, setNotes: ctx.setNotes, courseDefs: ctx.courseDefs, setCourseDefs: ctx.setCourseDefs });
  const {
    authLoading, loaded, cs, accent, isRTL, fontStyle, settings, tab, bgParallaxOffset,
    notificationCenterOpen, setNotificationCenterOpen, overdueOpenCount, isMobile, notificationLog, setTab, setSidebarSelection,
    folderSidebarOpen, setFolderSidebarOpen, sideNavPosition, t, newRootFolderName, setNewRootFolderName, activeFolderId, ROOT_MY_LIFE_ID,
    addFolder, selectedFolder, setActiveFolderPageId, selectedFolderChildren, editingFolderId, editingFolderName, setEditingFolderName,
    commitFolderRename, cancelFolderRename, setActiveFolderId, beginFolderRename, deleteFolder, appIconBtnBase, tasksToday, ovPct, cloudSync,
    syncIcon, isDemoMode, logout, sidebarSelection, isNavEditMode, setIsNavEditMode, PRIMARY_TABS, icons, handleStartNavPress, handleEndNavPress,
    APP_ORDERED_BOTTOM, bottomNavVisible, ACCENTS, setIconTarget, editingFolderColor, setEditingFolderColor, editingFolderIcon, setEditingFolderIcon,
    iconTarget, iconLibrary, setIcons, updateTask, setSettings, toggleBottomNavItem, moveBottomNavItem, habitDefs, setCourseDefs, tasks,
    sidebarTaskTitle, setSidebarTaskTitle, addSidebarTask, activeFolderPageId, currentFolderPage,
    newCourseInlineName, setNewCourseInlineName, addInlineCourse
  } = ctx;

  // P01 command palette (Ctrl/Cmd+K) + I05 deep-link intake
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [paletteSeed, setPaletteSeed] = React.useState("");
  const openPaletteWith = React.useCallback((q) => { setPaletteSeed(q || ""); setPaletteOpen(true); }, []);
  useDeepLinks({ setTab, openPaletteWith });
  // P01 global quick-add hotkey: main sends "quickadd:open" from any app focus
  React.useEffect(() => {
    const b = typeof window !== "undefined" ? window.strideQuickAdd : null;
    if (!b?.onOpen) return undefined;
    return b.onOpen(() => setPaletteOpen(true));
  }, []);
  React.useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const paletteActions = React.useMemo(() => {
    const goTo = t.paletteGoTo || "Go to";
    const nav = [
      { id: "nav:today", label: t.today, keywords: ["اليوم", "home"], group: goTo },
      { id: "nav:tasks", label: t.tasks, keywords: ["المهام", "todo"], group: goTo },
      { id: "nav:habits", label: t.habits, keywords: ["العادات"], group: goTo },
      { id: "nav:notes", label: t.notes, keywords: ["الملاحظات", "ملاحظات"], group: goTo },
      { id: "nav:pomodoro", label: t.pomodoroTitle || "Focus", keywords: ["التركيز", "focus", "pomodoro"], group: goTo },
      { id: "nav:courses", label: t.courses, keywords: ["الكورسات", "courses"], group: goTo },
      { id: "nav:calendar", label: "Calendar", keywords: ["التقويم", "calendar"], group: goTo },
      { id: "nav:matrix", label: "Eisenhower matrix", keywords: ["المصفوفة", "matrix"], group: goTo },
      { id: "nav:stats", label: t.stats, keywords: ["الاحصائيات"], group: goTo },
      { id: "nav:graph", label: t.graph, keywords: ["الرسم", "graph"], group: goTo },
      { id: "nav:more", label: "More", keywords: ["المزيد", "more"], group: goTo },
      { id: "nav:settings", label: t.settings, keywords: ["الاعدادات", "preferences"], group: goTo },
    ];
    const cmds = [];
    if (typeof window !== "undefined" && window.strideCapture) {
      cmds.push({ id: "cmd:capture", label: t.paletteOpenCapture || "Open quick capture", keywords: ["capture", "hotkey", "التقاط"], group: t.paletteCommands || "Commands" });
    }
    return [...nav, ...cmds];
  }, [t]);
  const createTaskFromPalette = (text) => {
    const cl = (text || "").trim();
    if (!cl) return;
    let r = null;
    try { r = parseQuickAdd(cl, { now: new Date() }); } catch { r = null; }
    const todayKey = toDateKey(new Date());
    const due = r?.dueDate || todayKey;
    const task = {
      id: `task_${Date.now()}`, title: r?.title?.trim() || cl, folderId: ROOT_MY_LIFE_ID,
      priority: r?.priority || "medium", taskType: "personal",
      startDate: due, dueDate: due, dueTime: r?.dueTime || "",
      ...(r?.repeatRule ? repeatFieldsFor(r.repeatRule) : { repeat: "none" }),
      reminder: "none", reminderList: [], estimateMin: 25,
      tags: (r?.tags || []).slice(0, 8), subtasks: [], note: "", location: "",
      pinned: false, status: "open", done: false, createdAt: Date.now(),
    };
    ctx.setTasks((p) => [task, ...(p || [])]);
  };
  const runPaletteAction = (id, query) => {
    if (id === "__create") { createTaskFromPalette(query); return; }
    if (id === "nav:calendar") { ctx.applyTaskPreset?.("calendar"); return; }
    if (id.startsWith("nav:")) { setTab(id.slice(4)); return; }
    if (id === "cmd:capture") { try { window.strideCapture?.open?.(); } catch { /* bridge gone */ } }
  };

  // Click-Outside Reset for Right Panel
  React.useEffect(() => {
    if (isMobile) return;
    const selectionSignature = (sel) => {
      if (!sel?.type) return "";
      return [
        sel.type,
        sel.id ?? "",
        sel.courseId ?? "",
        sel.itemId ?? "",
        sel.sessionIndex ?? "",
        sel.subId ?? "",
        sel.leafIndex ?? "",
      ].join("|");
    };

    const handleClickOutside = (e) => {
      // Only trigger if a specific item is selected (not in default dashboard mode)
      if (!sidebarSelection?.type) return;

      const rightPanel = document.getElementById("right-panel-root");
      // If click target is NOT in right panel AND NOT in a context menu/modal
      if (rightPanel && !rightPanel.contains(e.target)) {
        const prevSignature = selectionSignature(sidebarSelection);
        setTimeout(() => {
           // If selection changed due to this click (e.g., user clicked another task), keep it.
           setSidebarSelection((current) => {
             const currentSignature = selectionSignature(current);
             if (currentSignature !== prevSignature) return current;
             return { type: null, id: null };
           });
        }, 50);
      }
    };

    window.addEventListener("mousedown", handleClickOutside);
    return () => window.removeEventListener("mousedown", handleClickOutside);
  }, [sidebarSelection, isMobile, setSidebarSelection]);

  // Ctrl+Z Undo Listener
  React.useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        ctx.undo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [ctx.undoStack?.length, ctx.undo]);

  // Step 4: Manual sync on Ctrl+S / Cmd+S
  React.useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (ctx.isDirty) {
          ctx.manualSync();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [ctx.isDirty, ctx.manualSync]);

  // Document direction/language follow the saved language (Arabic = RTL).
  React.useEffect(() => {
    const lang = settings.lang === "ar" ? "ar" : "en";
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [settings.lang]);

  // Notice auto-hide
  React.useEffect(() => {
    if (!ctx.gentleTaskNotice) return;
    const timer = setTimeout(() => ctx.setGentleTaskNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [ctx.gentleTaskNotice, ctx.setGentleTaskNotice]);

    // Liquid Theme Engine: Sync settings.theme to CSS Variables
    React.useEffect(() => {
        const th = ctx.THEMES[settings.theme] || ctx.THEMES.deep_navy;
        const root = document.documentElement;
        // Map theme properties to CSS variables
        const mapping = {
            "--bg-primary": th.bg,
            "--bg-secondary": th.surface,
            "--bg-card": th.card,
            "--glass-bg": th.isLight ? th.card : "",
            "--glass-border": th.isLight ? th.border : "",
            "--orbit-track": th.isLight ? th.border : "",
            "--strip-hover": th.isLight ? th.hover : "",
            "--bg-hover": th.hover,
            "--border": th.border,
            "--text-primary": th.text,
            "--text-secondary": th.muted,
            "--text-muted": th.muted,
            "--accent-blue": th.accent,
            "--accent-purple": th.accent,
            "--accent-orange": th.accent,
            "--accent-green": "#34C97A",
            "--accent-red": "#EF4444",
            "--accent-teal": "#2DD4BF",
            "--bottom-nav-height": isMobile ? "80px" : "64px"
        };
    Object.entries(mapping).forEach(([key, val]) => {
      root.style.setProperty(key, val);
    });
    
    // Also inject specific accent if it's a known theme accent
    if (th.accent) root.style.setProperty("--accent-blue", th.accent);
    
    // Persistence handled by useStorage in settings
  }, [settings.theme, ctx.THEMES]);

  if (authLoading || !loaded) return <LoadingScreen bg={cs.bg} accent={accent} />;

  const sidebarIcons = !isMobile ? <TopIcons cs={cs} accent={accent} settings={settings} setTab={setTab} setSidebarSelection={setSidebarSelection} setSettingsPreferredTab={ctx.setSettingsPreferredTab} userPhoto={ctx.userPhoto} profileName={ctx.profileName} unreadNotices={ctx.unreadNotices} notificationCenterOpen={notificationCenterOpen} setNotificationCenterOpen={setNotificationCenterOpen} cloudSync={cloudSync} isDirty={ctx.isDirty} manualSync={ctx.manualSync} signedIn={!!ctx.user} /> : null;
  const mainContentProps = {
    sidebarIcons,
    isMobile, sideNavPosition, tab, leftSidebarW: ctx.leftSidebarW, rightSidebarW: ctx.rightSidebarW, setLeftSidebarW: ctx.setLeftSidebarW, setRightSidebarW: ctx.setRightSidebarW,
    isResizing: ctx.isResizing, mobileDrawerOpen: ctx.mobileDrawerOpen,
    setMobileDrawerOpen: ctx.setMobileDrawerOpen, sidebarSelection,
    cs, accent, settings, allOpenTasks: ctx.allOpenTasks, todayOpenCount: ctx.todayOpenCount,
    next7OpenCount: ctx.next7OpenCount, inboxOpenCount: ctx.inboxOpenCount, summaryCount: ctx.summaryCount,
    activeFolderId, setActiveFolderId: ctx.setActiveFolderId, taskBoardPreset: ctx.taskBoardPreset,
    applyTaskPreset: ctx.applyTaskPreset, ROOT_MY_LIFE_ID,
    sidebarAddingFolder: ctx.sidebarAddingFolder, setSidebarAddingFolder: ctx.setSidebarAddingFolder,
    sidebarNewFolderName: ctx.sidebarNewFolderName, setSidebarNewFolderName: ctx.setSidebarNewFolderName,
    addFolder, folderChildrenMap: ctx.folderChildrenMap,
    sidebarFolderCollapsed: ctx.sidebarFolderCollapsed, setSidebarFolderCollapsed: ctx.setSidebarFolderCollapsed,
    editingFolderId, editingFolderName, setEditingFolderName,
    commitFolderRename, cancelFolderRename,
    setTab, openByFolder: ctx.openByFolder, beginFolderRename,
    beginRenameFolderPage: ctx.beginRenameFolderPage, deleteFolder,
    customFilters: ctx.customFilters, setCustomFilters: ctx.setCustomFilters,
    addingFilter: ctx.addingFilter, setAddingFilter: ctx.setAddingFilter,
    newFilterName: ctx.newFilterName, setNewFilterName: ctx.setNewFilterName,
    newFilterPreset: ctx.newFilterPreset, setNewFilterPreset: ctx.setNewFilterPreset,
    editingFilterId: ctx.editingFilterId, setEditingFilterId: ctx.setEditingFilterId,
    editingFilterName: ctx.editingFilterName, setEditingFilterName: ctx.setEditingFilterName,
    setTaskBoardPreset: ctx.setTaskBoardPreset, customTags: ctx.customTags,
    setCustomTags: ctx.setCustomTags, addingTag: ctx.addingTag,
    setAddingTag: ctx.setAddingTag, newTagName: ctx.newTagName,
    setNewTagName: ctx.setNewTagName, editingTagId: ctx.editingTagId,
    setEditingTagId: ctx.setEditingTagId, editingTagName: ctx.editingTagName,
    setEditingTagName: ctx.setEditingTagName, topTaskTags: ctx.topTaskTags,
    tasks: ctx.tasks, statusOf: ctx.statusOf,
    pushUndo: ctx.pushUndo, setGentleTaskNotice: ctx.setGentleTaskNotice,
    renderCourseCard: course => <AppCourseCard ctx={ctx} course={course} />,
    renderFolderTree: (p, d) => <AppFolderTree ctx={ctx} parentId={p} depth={d} />,
    renderQuickOrSelectionPanel: () => <AppSelectionPanel ctx={ctx} />,
    onResizeLeftStart: ctx.onResizeLeftStart, gentleTaskNotice: ctx.gentleTaskNotice,
    t, isRTL,
    visibleTodayHabits: ctx.visibleTodayHabits, focusDayHabits: ctx.focusDayHabits,
    todayH: ctx.todayH, todayPendingTasks: ctx.todayPendingTasks,
    todayCompletedTasks: ctx.todayCompletedTasks, setTasks: ctx.setTasks,
    folders: ctx.folders, setFolders: ctx.setFolders, collectFolderScopeIds: ctx.collectFolderScopeIds,
    todayOpen: ctx.todayOpen, setTodayOpen: ctx.setTodayOpen, selectedFolder,
    focusMonthLabel: ctx.focusMonthLabel, todayFocusDate: ctx.todayFocusDate,
    setTodayFocusDate: ctx.setTodayFocusDate, todayDateKey: ctx.todayDateKey,
    dayCenterTick: ctx.dayCenterTick, setDayCenterTick: ctx.setDayCenterTick,
    dayStripRef: ctx.dayStripRef, onDayStripMouseDown: ctx.onDayStripMouseDown,
    onDayStripMouseMove: ctx.onDayStripMouseMove, onDayStripMouseUp: ctx.onDayStripMouseUp,
    onDayStripTouchStart: ctx.onDayStripTouchStart, onDayStripTouchMove: ctx.onDayStripTouchMove,
    onDayStripTouchEnd: ctx.onDayStripTouchEnd, dayDragRef: ctx.dayDragRef,
    suppressDayClickRef: ctx.suppressDayClickRef, dayStrip: ctx.dayStrip,
    setSidebarSelection, dragTodayTaskId: ctx.dragTodayTaskId,
    setDragTodayTaskId: ctx.setDragTodayTaskId, startTodayTaskPress: ctx.startTodayTaskPress,
    endTodayTaskPress: ctx.endTodayTaskPress, reorderTodayTasks: ctx.reorderTodayTasks,
    toggleTaskDone: ctx.toggleTaskDone, expandedTodayTaskId: ctx.expandedTodayTaskId,
    setExpandedTodayTaskId: ctx.setExpandedTodayTaskId, openTaskCtxMenu: ctx.openTaskCtxMenu,
    icons, habDone: ctx.habDone, toggleHab: ctx.toggleHab, getHabitIcon: ctx.getHabitIcon,
    todaySubtaskTasks: ctx.todaySubtaskTasks, completeNextSubtaskForTask: ctx.completeNextSubtaskForTask,
    visibleCoursesForFolder: ctx.visibleCoursesForFolder, appIconBtnBase,
    tasksWithSubtasks: ctx.tasksWithSubtasks, expSubtaskTaskId: ctx.expSubtaskTaskId,
    setExpSubtaskTaskId: ctx.setExpSubtaskTaskId, newCourseInlineName,
    setNewCourseInlineName, addInlineCourse, pushNotificationEntry: ctx.pushNotificationEntry,
    newHabitInlineName: ctx.newHabitInlineName, setNewHabitInlineName: ctx.setNewHabitInlineName,
    addInlineHabit: ctx.addInlineHabit, streakFn: ctx.streakFn,
    getHabitWeekDone: ctx.getHabitWeekDone, habHist: ctx.habHist,
    setHabitMenuId: ctx.setHabitMenuId, habitMenuId: ctx.habitMenuId,
    openHabitEditor: ctx.openHabitEditor, deleteHabit: ctx.deleteHabit,
    onHabitsTouchStart: ctx.onHabitsTouchStart, onHabitsTouchEnd: ctx.onHabitsTouchEnd,
    PAGE_TYPES: ctx.PAGE_TYPES, courseDefs: ctx.courseDefs, setCourseDefs: ctx.setCourseDefs,
    habitDefs: ctx.habitDefs, setHabitDefs: ctx.setHabitDefs,
    folderViewPages: ctx.folderViewPages, currentFolderPage: ctx.currentFolderPage,
    activeFolderPageId, setActiveFolderPageId: ctx.setActiveFolderPageId,
    editingPageId: ctx.editingPageId, setEditingPageId: ctx.setEditingPageId,
    editingPageName: ctx.editingPageName, setEditingPageName: ctx.setEditingPageName,
    commitRenameFolderPage: ctx.commitRenameFolderPage, cancelRenameFolderPage: ctx.cancelRenameFolderPage,
    addFolderCustomPage: ctx.addFolderCustomPage, deleteFolderCustomPage: ctx.deleteFolderCustomPage,
    sidebarAddingPage: ctx.sidebarAddingPage, setSidebarAddingPage: ctx.setSidebarAddingPage,
    newFolderPageName: ctx.newFolderPageName, setNewFolderPageName: ctx.setNewFolderPageName,
    folderPageNotebooks: ctx.folderPageNotebooks, setFolderPageNotebooks: ctx.setFolderPageNotebooks,
    folderPageItemInput: ctx.folderPageItemInput, setFolderPageItemInput: ctx.setFolderPageItemInput,
    addFolderPageItem: ctx.addFolderPageItem, folderPageList: ctx.folderPageList,
    openSubtaskId: ctx.openSubtaskId, setOpenSubtaskId: ctx.setOpenSubtaskId,
    deleteFolderPageItem: ctx.deleteFolderPageItem, setIconTarget, sidebarTaskTitle,
    setSidebarTaskTitle, addSidebarTask, TODAY: ctx.TODAY, progress: ctx.progress,
    subProg: ctx.subProg, iconMode: ctx.iconMode, graphSettings: ctx.graphSettings,
    setGraphSettings: ctx.setGraphSettings, GRAPH_SETTINGS_DEFAULT: ctx.GRAPH_SETTINGS_DEFAULT,
    graphPrefs: ctx.graphPrefs, visibleHabitsForFolder: ctx.visibleHabitsForFolder,
    archivedHabitsForFolder: ctx.archivedHabitsForFolder, setHabitArchived: ctx.setHabitArchived,
    listPrefs: ctx.listPrefs, toggleListPin: ctx.toggleListPin, moveListOrder: ctx.moveListOrder,
    selectedFolderTasks: ctx.selectedFolderTasks, coreFolderPages: ctx.coreFolderPages,
    notes: ctx.notes, setNotes: ctx.setNotes, habits: ctx.habits, COURSES: ctx.COURSES,
    HABITS: ctx.HABITS, getCourseIcon: ctx.getCourseIcon, last7: ctx.last7,
    donS: ctx.donS, totS: ctx.totS, recDays: ctx.recDays, noteCount: ctx.noteCount,
    cloudSync, isDemoMode, handleExportBackup: ctx.handleExportBackup,
    handleImportBackup: ctx.handleImportBackup, parseBackupFile: ctx.parseBackupFile, applyBackup: ctx.applyBackup, buildBackupText: ctx.buildBackupText, setSettings, iconLibrary: ctx.iconLibrary,
    setIconLibrary: ctx.setIconLibrary, renameFolder: ctx.renameFolder, user: ctx.user,
    configured: ctx.configured, authError: ctx.authError, signIn: ctx.signIn, emailAuth: ctx.emailAuth, resetPassword: ctx.resetPassword, logout,
    NAV_CATALOG: ctx.NAV_CATALOG, bottomNavOrder: ctx.bottomNavOrder,
    bottomNavVisible: ctx.bottomNavVisible, sideNavOrder: ctx.sideNavOrder,
    sideNavVisible: ctx.sideNavVisible, RAIL_CATALOG: ctx.RAIL_CATALOG,
    railOrder: ctx.railOrder, railVisible: ctx.railVisible,
    notificationLog, setNotificationLog: ctx.setNotificationLog,
    markNotificationsRead: ctx.markNotificationsRead, settingsPreferredTab: ctx.settingsPreferredTab,
    notificationCenterOpen, setNotificationCenterOpen,
    iconTarget: ctx.iconTarget, onResizeRightStart: ctx.onResizeRightStart,
    desktopSideTabs: ctx.desktopSideTabs, activeHabitEditor: ctx.activeHabitEditor,
    closeHabitEditor: ctx.closeHabitEditor, habitEditorDraft: ctx.habitEditorDraft,
    setHabitEditorDraft: ctx.setHabitEditorDraft, saveHabitEditor: ctx.saveHabitEditor,
    activeHabitWeekDone: ctx.activeHabitWeekDone, renderTaskCtxMenu: ctx.renderTaskCtxMenu,
    renderCourseCtxMenu: ctx.renderCourseCtxMenu, renderSessionCtxMenu: ctx.renderSessionCtxMenu,
    setIcons: ctx.setIcons, setFolderPageItems: ctx.setFolderPageItems,
    setFolderPages: ctx.setFolderPages, ACCENTS, editingFolderColor,
    setEditingFolderColor, editingFolderIcon, setEditingFolderIcon,
    setFolderCollapsed: ctx.setFolderCollapsed, startAddChildFolder: ctx.startAddChildFolder,
    addingChildForId: ctx.addingChildForId, newChildFolderName: ctx.newChildFolderName,
    setNewChildFolderName: ctx.setNewChildFolderName, commitAddChildFolder: ctx.commitAddChildFolder,
    cancelAddChildFolder: ctx.cancelAddChildFolder, toggleSubtask: ctx.toggleSubtask,
    addSubtaskToTask: ctx.addSubtaskToTask, removeSubtaskFromTask: ctx.removeSubtaskFromTask,
    patchSubtaskInTask: ctx.patchSubtaskInTask, updateTask: ctx.updateTask,
    dailyFocusCount: ctx.dailyFocusCount, overdueOpenCount,
    taskCtxMenu: ctx.taskCtxMenu, setTaskCtxMenu: ctx.setTaskCtxMenu,
    taskCtxCal: ctx.taskCtxCal, setTaskCtxCal: ctx.setTaskCtxCal,
    taskCtxCalMonth: ctx.taskCtxCalMonth, setTaskCtxCalMonth: ctx.setTaskCtxCalMonth,
    taskCtxCalMode: ctx.taskCtxCalMode, setTaskCtxCalMode: ctx.setTaskCtxCalMode,
    taskCtxConfirm: ctx.taskCtxConfirm, setTaskCtxConfirm: ctx.setTaskCtxConfirm,
    taskCtxSubMenu: ctx.taskCtxSubMenu, setTaskCtxSubMenu: ctx.setTaskCtxSubMenu,
    allTagEntries: ctx.allTagEntries, pomodoroCore: ctx.pomodoroCore,
    records: ctx.records, todayPomo: ctx.todayPomo, todayFocusSecs: ctx.todayFocusSecs,
    totalPomo: ctx.totalPomo, totalFocusSecs: ctx.totalFocusSecs,
    subtaskCtxMenu: ctx.subtaskCtxMenu, setSubtaskCtxMenu: ctx.setSubtaskCtxMenu,
    subtaskCtxCal: ctx.subtaskCtxCal, setSubtaskCtxCal: ctx.setSubtaskCtxCal,
    subtaskCtxCalMonth: ctx.subtaskCtxCalMonth, setSubtaskCtxCalMonth: ctx.setSubtaskCtxCalMonth,
    subtaskCtxConfirm: ctx.subtaskCtxConfirm, setSubtaskCtxConfirm: ctx.setSubtaskCtxConfirm,
    dragSubTaskKey: ctx.dragSubTaskKey, setDragSubTaskKey: ctx.setDragSubTaskKey,
    reorderSubtasksInTask: ctx.reorderSubtasksInTask
  };

  return (
    <div className="stride-app-root" dir={isRTL ? "rtl" : "ltr"} style={{ height: "100vh", display: "flex", flexDirection: "column", background: cs.bg, color: cs.text, fontFamily: fontStyle, position: "relative", overflow: "hidden" }}>
      {(ctx.storageHealth?.blocked || ctx.storageHealth?.backupDegraded || ctx.storageHealth?.writeFailed) && (
        <div role="alert" data-testid="storage-health-banner" style={{ padding: "8px 14px", background: ctx.storageHealth.blocked ? "#7f1d1d" : "#78350f", color: "#fff", fontSize: 13, fontWeight: 600 }}>
          {ctx.storageHealth.readIssue
            ? (() => {
                const ri = ctx.storageHealth.readIssue;
                const partsEn = [ri.notes && "notes", ri.history && "habit history", ri.other && "other data"].filter(Boolean);
                const partsAr = [ri.notes && "الملاحظات", ri.history && "سجل العادات", ri.other && "بيانات أخرى"].filter(Boolean);
                return isRTL
                  ? `تعذّرت قراءة جزء من بياناتك المحفوظة (${partsAr.join("، ")}). تم إيقاف المزامنة السحابية ولا يتم حفظ التغييرات على هذا الجزء حاليًا.`
                  : `Stride could not read part of your saved data (${partsEn.join(", ")}). Cloud sync is paused, and changes to that data are not being saved.`;
              })()
            : ctx.storageHealth.blocked
            ? (isRTL ? "تعذّرت قراءة بيانات ستورايد المحفوظة. تم إيقاف الحفظ والمزامنة حتى تختار الاسترداد." : "Stride cannot read its saved data. Saving and sync are stopped until you choose recovery.")
            : ctx.storageHealth.writeFailed && !ctx.storageHealth.backupDegraded
            ? (isRTL ? "تحذير: تعذّر حفظ بعض التغييرات على القرص. قد تفقد آخر تعديلاتك عند إغلاق التطبيق." : "Warning: some changes could not be saved to disk. Your latest edits may be lost when the app closes.")
            : (isRTL ? "تحذير: تعذّر تحديث النسخة الاحتياطية المحلية. بياناتك تُحفظ لكن الحماية ناقصة." : "Warning: the local backup copy could not be updated. Your data is still saved, but protection is reduced.")}
        </div>
      )}
      <ShareToReading cs={cs} accent={accent} settings={settings} setTab={setTab} />
      <AdminNotice user={ctx.user} syncMode={cloudSync.syncMode} isRTL={isRTL} cs={cs} accent={accent} />
      {ctx.user && !cloudSync.conflict && (() => { const o = getDeviceSyncOwner(); return o && o !== ctx.user.uid; })() && (
        <div data-testid="owner-gate" style={{ position: "absolute", inset: 0, zIndex: 9998, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12, background: cs.bg || "#0b1020", color: cs.text }}>
          <div>{cloudSync.status === "error" ? (isRTL ? "تعذّر فحص بيانات هذا الجهاز أو تبديلها" : "This device's data could not be checked or switched") : (isRTL ? "جارٍ فحص بيانات هذا الجهاز" : "Checking this device's data")}</div>
          {cloudSync.status === "error" && cloudSync.error && <div data-testid="owner-gate-error" style={{ maxWidth: 420, textAlign: "center", fontSize: 13, opacity: 0.85 }}>{cloudSync.error}</div>}
          {cloudSync.status === "error" && <button data-testid="owner-gate-retry" onClick={() => cloudSync.retry && cloudSync.retry()} style={{ padding: "10px 16px", borderRadius: 10, cursor: "pointer", background: "transparent", color: cs.text, border: "1px solid " + (cs.border || "rgba(128,128,128,0.45)") }}>{isRTL ? "إعادة المحاولة" : "Try again"}</button>}
          <button data-testid="owner-gate-signout" onClick={() => logout && logout()} style={{ padding: "10px 16px", borderRadius: 10, cursor: "pointer", background: "transparent", color: cs.text, border: "1px solid " + (cs.border || "rgba(128,128,128,0.45)") }}>{isRTL ? "تسجيل الخروج" : "Sign out"}</button>
        </div>
      )}
      {cloudSync.conflict && <SyncConflictDialog cs={cs} accent={accent} isRTL={isRTL} cloudSync={cloudSync} />}
      <TitleBar cs={cs} accent={accent} t={t} isRTL={isRTL} cloudSync={cloudSync} syncIcon={syncIcon} logout={logout} isDemoMode={isDemoMode} isDirty={ctx.isDirty} manualSync={ctx.manualSync} appIconBtnBase={appIconBtnBase} signedIn={!!ctx.user}
/>
      
      <div style={{ flex: 1, position: "relative", overflow: "hidden", display: "flex", flexDirection: "column" }}>
        <BgPattern style={settings.bgStyle || "circuit"} bg={cs} customBackgrounds={settings.customBackgrounds || []} parallaxOffset={tab === "today" ? bgParallaxOffset : 0} />
        <SketchBackdrop bg={cs} tab={tab} folderPageType={currentFolderPage && currentFolderPage.pageType} />

      {!(tab === "settings" && !isMobile) && (
      <BottomBar
        isMobile={isMobile} sideNavPosition={sideNavPosition} cs={cs} setSettingsPreferredTab={ctx.setSettingsPreferredTab}
        setTab={setTab} setSidebarSelection={setSidebarSelection} settings={settings} tab={tab}
        settingsPreferredTab={ctx.settingsPreferredTab} userPhoto={ctx.userPhoto} profileName={ctx.profileName}
        accent={accent} desktopRailTabs={ctx.desktopRailTabs} taskBoardPreset={ctx.taskBoardPreset}
        applyTaskPreset={ctx.applyTaskPreset} beginRailHold={ctx.beginRailHold} endRailHold={ctx.endRailHold}
        railDragId={ctx.railDragId} reorderRailIcons={ctx.reorderRailIcons} icons={icons}
        unreadNotices={ctx.unreadNotices} railGhostPos={ctx.railGhostPos}
        notificationCenterOpen={notificationCenterOpen}
        setNotificationCenterOpen={setNotificationCenterOpen}
        signedIn={!!ctx.user}
        cloudSync={cloudSync}
        isDirty={ctx.isDirty}
        manualSync={ctx.manualSync} setPanelWidth={ctx.setPanelWidth}
      />
      )}

      <NotificationPanel
        notificationCenterOpen={notificationCenterOpen} sideNavPosition={sideNavPosition} cs={cs} settings={settings}
        setNotificationCenterOpen={setNotificationCenterOpen} overdueOpenCount={overdueOpenCount} isMobile={isMobile}
        notificationLog={notificationLog} setTab={setTab} setSidebarSelection={setSidebarSelection} accent={accent}
        markNotificationsRead={ctx.markNotificationsRead}
        markNotificationRead={ctx.markNotificationRead}
      />

      <FolderSidebarPanel
        folderSidebarOpen={folderSidebarOpen} setFolderSidebarOpen={setFolderSidebarOpen} isRTL={isRTL} sideNavPosition={sideNavPosition}
        cs={cs} t={t} isMobile={isMobile} newRootFolderName={newRootFolderName} setNewRootFolderName={setNewRootFolderName}
        activeFolderId={activeFolderId} ROOT_MY_LIFE_ID={ROOT_MY_LIFE_ID} addFolder={addFolder}
        renderFolderTree={(p, d) => <AppFolderTree ctx={ctx} parentId={p} depth={d} />}
        selectedFolder={selectedFolder} setTab={setTab} setActiveFolderPageId={setActiveFolderPageId}
        selectedFolderChildren={selectedFolderChildren} editingFolderId={editingFolderId} editingFolderName={editingFolderName}
        setEditingFolderName={setEditingFolderName} commitFolderRename={commitFolderRename} cancelFolderRename={cancelFolderRename}
        setActiveFolderId={setActiveFolderId} beginFolderRename={beginFolderRename} deleteFolder={deleteFolder}
        appIconBtnBase={appIconBtnBase} accent={accent}
        ACCENTS={ACCENTS} setIconTarget={setIconTarget} editingFolderColor={editingFolderColor}
        setEditingFolderColor={setEditingFolderColor} editingFolderIcon={editingFolderIcon}
        setEditingFolderIcon={setEditingFolderIcon} settings={settings} setPanelWidth={ctx.setPanelWidth}
      />

      <AppHeader
        isMobile={isMobile} sideNavPosition={sideNavPosition} cs={cs} setMobileDrawerOpen={ctx.setMobileDrawerOpen} settings={settings}
        tasksToday={tasksToday} ovPct={ovPct} t={t} cloudSync={cloudSync} syncIcon={syncIcon} isDemoMode={isDemoMode} isDirty={ctx.isDirty}
        logout={logout} appIconBtnBase={appIconBtnBase} accent={accent} setSettings={setSettings} tab={tab}
      />

      <MainContent {...mainContentProps} />

      <MobileDetailsOverlay
        isMobile={isMobile} sidebarSelection={sidebarSelection} setSidebarSelection={setSidebarSelection}
        cs={cs} settings={settings} renderQuickOrSelectionPanel={() => <AppSelectionPanel ctx={ctx} />}
      />

      <AppTaskCtxMenu ctx={ctx} />
      <AppMovePickerOrchestrator ctx={ctx} />

      <BottomNav
        isMobile={isMobile} sideNavPosition={sideNavPosition} cs={cs} accent={accent} PRIMARY_TABS={PRIMARY_TABS} tab={tab}
        setTab={setTab} setSidebarSelection={setSidebarSelection} icons={icons} settings={settings} handleStartNavPress={handleStartNavPress} handleEndNavPress={handleEndNavPress}
      />

      <BottomNavEditor
        isNavEditMode={isNavEditMode} setIsNavEditMode={setIsNavEditMode} settings={settings} setSettings={setSettings} cs={cs} accent={accent}
        APP_ORDERED_BOTTOM={ctx.APP_ORDERED_BOTTOM} bottomNavVisible={bottomNavVisible} icons={icons}
        toggleBottomNavItem={toggleBottomNavItem} moveBottomNavItem={moveBottomNavItem}
      />



      {ctx.gentleTaskNotice && (
        <div style={{
          position: "fixed", bottom: 80, left: "50%", transform: "translateX(-50%)",
          background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 12,
          padding: "10px 16px", display: "flex", alignItems: "center", gap: 12,
          zIndex: 99999, boxShadow: "0 8px 24px #0006",
          animation: "slideUp 0.3s ease"
        }}>
          <span style={{ fontSize: 13, color: cs.text }}>
            {ctx.gentleTaskNotice.text || ctx.gentleTaskNotice}
          </span>
          {ctx.undoStack?.length > 0 && (
               <button
                onClick={() => { ctx.undo(); ctx.setGentleTaskNotice(""); }}
                style={{
                  padding: "5px 12px", borderRadius: 8,
                  border: `1px solid ${accent}`,
                  background: accent + "22", color: accent,
                  cursor: "pointer", fontSize: 12,
                  fontWeight: 700, flexShrink: 0,
                  display: "flex", alignItems: "center", gap: 6
                }}
              >
                <LucideIcon name="rotate-ccw" size={12} color={accent} />
                <span>{isRTL ? "تراجع" : "Undo"}</span>
              </button>
          )}
           <button
            onClick={() => ctx.setGentleTaskNotice("")}
            style={{
              width: 24, height: 24, borderRadius: 6,
              border: `1px solid ${cs.border}`,
              background: "transparent", color: cs.muted,
              cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center"
            }}
          >
            <LucideIcon name="x" size={12} color={cs.muted} />
          </button>
        </div>
      )}

      <style>{`
        @keyframes slideUp {
          from { transform: translateX(-50%) translateY(20px); opacity: 0; }
          to { transform: translateX(-50%) translateY(0); opacity: 1; }
        }
      `}</style>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onRun={runPaletteAction}
        actions={paletteActions}
        createLabel={t.paletteCreateTask || "Create task"}
        hint={t.paletteNoResults || "No matching actions"}
        placeholder={t.paletteHint || "Type a command or a new task…"}
        parseSummaryPrefix={{ date: t.taskDueDate || "Due", time: t.dueTime || "Time", priority: t.taskPriority || "Priority" }}
        priorityLabels={{ urgent: t.priorityUrgent, high: t.priorityHigh, medium: t.priorityMedium, low: t.priorityLow }}
        createGroupLabel={t.paletteGroupCreate}
        bg={cs}
        accent={accent}
        isRTL={isRTL}
        seedQuery={paletteSeed}
      />
      {iconTarget && (
        <IconPicker
          current={iconTarget.type === "task" ? (tasks.find(t => t.id === iconTarget.id)?.iconKey || "clipboard-list") : (iconTarget.type === "folder_editing" ? editingFolderIcon : "")}
          onSelect={(ic) => {
            if (iconTarget.type === "task") updateTask(iconTarget.id, { iconKey: ic });
            else if (iconTarget.type === "folder_editing") setEditingFolderIcon(ic);
            else if (iconTarget.type === "course") setCourseDefs(p => p.map(c => c.id === iconTarget.id ? { ...c, iconKey: ic } : c));
            else if (iconTarget.type === "global") setIcons(p => ({ ...p, [iconTarget.id]: ic }));
            setIconTarget(null);
          }}
          onClose={() => setIconTarget(null)}
          t={t}
          iconLibrary={iconLibrary}
        />
      )}
      </div>
    </div>
  );
}

