import React, { useState, useEffect, useRef, useMemo } from "react";
import { toggleSubDeep, removeSubDeep, addSubDeep, flatSubsDeep, patchSubDeep } from "../utils/subtasks";
import { TrashIcon, LucideIcon } from "./icons/Icons";
import { toDateKey, makeSubId, isDarkHex } from "../utils/helpers";
import { weekStartFromSetting, orderedWeekdays, weekColumn, extractTags, resolveTaskDefaults, applyTaskDefaults, duplicateTask as sharedDuplicateTask, groupTasks, parseAddBar, parseQuickAdd, disableKind, enableKind, normalizeFolderSections, addSectionToFolder, renameSectionInFolder, removeSectionFromFolder, removeSectionFromTasks, groupTasksBySection, moveTaskToSection } from "@stride/shared";
import { readSectionCollapse, writeSectionCollapse, toggleSectionCollapsed, pruneSectionCollapse, sectionCollapseKey } from "../utils/stores/sectionCollapseStore";
import { deriveQuickAdd, repeatFieldsForTask, resolveQuickSave, resolveQuickDisplay } from "../utils/quickAddDerive";
import { useAddBarPrefs } from "../utils/stores/addBarPrefsStore";
import { readReminderPrefs, writeReminderPrefs, snoozeAlertInPrefs } from "../utils/stores/reminderPrefsStore";
import ReminderPopup from "./TaskBoard/ReminderPopup";
import { popupDoneAction, popupFocusAction, popupSnoozeAction } from "./TaskBoard/reminderPopupModel";
import { TODAY } from "../config/appData";
import { SOUND_ASSET_MAP } from "../config/backgrounds";
import TaskListView from "./TaskBoard/TaskListView";
import TaskCalendarView from "./TaskBoard/TaskCalendarView";
import TaskKanbanView from "./TaskBoard/TaskKanbanView";
import TaskTimelineView from "./TaskBoard/TaskTimelineView";
import TaskMatrixView from "./TaskBoard/TaskMatrixView";
import TaskToolbar from "./TaskBoard/TaskToolbar";
import TaskAddBar from "./TaskBoard/TaskAddBar";
import { 
  getTaskStatus, isTaskDone, isTaskOpen, isToday, isUpcoming, isOverdue, 
  nextDateFromRepeat, nextRepeatingTask, isWithinNext7, isDueSoon, parseTimeToMinutes, minutesToTime 
} from "../utils/taskBoardHelpers";
import { useTaskReminders } from "../hooks/useTaskReminders";
import { useTaskFilters, matchesSmartList } from "../hooks/useTaskFilters";
import { useSmartListModes, SMART_LIST_IDS } from "../utils/stores/smartListStore";
import SavedFiltersBar from "./filters/SavedFiltersBar";
import { useTagDefs, addTagDef } from "../utils/stores/tagDefsStore";
import { useTaskDefaultsStore } from "../utils/stores/taskDefaultsStore";
import { useGroupSort } from "../utils/stores/groupSortStore";
import BatchEditBar from "./TaskBoard/BatchEditBar";
import PremiumTabsBar from "./TaskBoard/PremiumTabsBar";
import { PREMIUM_TABS, premiumTabTasks, premiumTabCounts, trashTask, restoreTask, setFlowState } from "../utils/premiumTabs";
const ROOT_MY_LIFE_ID = "my_life";

export function TaskBoard({ 
  isMobile = typeof window !== "undefined" && window.innerWidth < 900, 
  tasks, setTasks, folders, setFolders, t, bg, accent, isRTL, activeFolderId, 
  onActiveFolderChange, onSelectTask, externalPreset, onNotificationEvent, 
  defaultNotifyChannel = "notification", defaultNotifySound = "tick", 
  courses = [], renderCourseCard, settings = {},
  taskCtxMenu, setTaskCtxMenu,
  pushUndo, setGentleTaskNotice, trashItems = [], onRestoreTrashItem, onDeleteTrashItem, onEmptyAllTrash
}) {
  const iconBtnBase = { width: 34, height: 34, display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: 8, border: "none", background: "transparent", color: bg.muted, cursor: "pointer", fontSize: 16, flexShrink: 0, transition: "all 0.15s" };
  const fieldStyle = { background: bg.surface, border: `1px solid ${bg.border}33`, borderRadius: 8, padding: "9px 12px", color: bg.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14, outline: "none" };
  const pillStyle = (active) => ({ padding: "6px 14px", borderRadius: 99, border: "none", background: active ? accent + "22" : "transparent", color: active ? accent : bg.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: active ? 600 : 400, transition: "all 0.15s" });

  const LIVE_TODAY = toDateKey(); // live local day; the useState(TODAY) initial values below stay as load-time defaults
  const [title, setTitle] = useState("");
  const [folderId, setFolderId] = useState(ROOT_MY_LIFE_ID);
  const [priority, setPriority] = useState("medium");
  const [taskType, setTaskType] = useState("personal");
  const [startDate, setStartDate] = useState(TODAY);
  const [dueDate, setDueDate] = useState(TODAY);
  const [dueTime, setDueTime] = useState("");
  const [repeat, setRepeat] = useState("none");
  // Stage 7b Batch 2 (T08/T09): rich repeat rule for the advanced add form
  // (RepeatEditor). When set it wins over the legacy repeat select.
  const [repeatRule, setRepeatRule] = useState(null);
  // Stage 7b Batch 2 (T02): kinds the user cancelled in the smart quick-add
  // chips; the phrase then stays literal in the title (shared disableKind).
  const [quickDisabledKinds, setQuickDisabledKinds] = useState([]);
  const [reminder, setReminder] = useState("none");
  const [reminder2, setReminder2] = useState("none");
  const [constantReminder, setConstantReminder] = useState(false);
  const [reminderChannel, setReminderChannel] = useState(defaultNotifyChannel || "notification");
  const [reminderSound, setReminderSound] = useState(defaultNotifySound || "tick");
  const [estimateMin, setEstimateMin] = useState(25);
  const [tagsInput, setTagsInput] = useState("");
  const [subtaskInput, setSubtaskInput] = useState("");
  const [note, setNote] = useState("");
  const [location, setLocation] = useState("");
  // Y09: add-bar customization prefs (synced setting, migrated from the old local key).
  const [addBarPrefs, updateAddBarPrefs] = useAddBarPrefs();
  const applyAddBarTemplate = (f) => {
    if (!f) return;
    if (f.taskType !== undefined) setTaskType(f.taskType);
    if (f.priority !== undefined) setPriority(f.priority);
    if (f.dueTime !== undefined) setDueTime(f.dueTime);
    if (f.repeat !== undefined) setRepeat(f.repeat);
    if (f.repeatRule !== undefined) setRepeatRule(f.repeatRule);
    if (f.reminder !== undefined) setReminder(f.reminder);
    if (f.reminder2 !== undefined) setReminder2(f.reminder2);
    if (f.reminderChannel !== undefined) setReminderChannel(f.reminderChannel);
    if (f.reminderSound !== undefined) setReminderSound(f.reminderSound);
    if (f.constantReminder !== undefined) setConstantReminder(f.constantReminder);
    if (f.estimateMin !== undefined) setEstimateMin(f.estimateMin);
    if (f.tags !== undefined) setTagsInput(f.tags);
    if (f.note !== undefined) setNote(f.note);
  };
  // Shift+Enter in an add input: carry the title into the main composer, open
  // Details and focus the Notes field (the "description" of the task).
  const onShiftEnterNote = (fromQuick) => {
    if (fromQuick) {
      const qt = (quickTitle || "").trim();
      if (qt) setTitle(qt);
      setQuickAddOpen(false);
    }
    setAdvancedOpen(true);
    setTimeout(() => { const el = document.getElementById("addbar-note-input"); if (el) { el.focus(); el.scrollIntoView({ block: "nearest" }); } }, 60);
  };
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [uiMode, setUiMode] = useState("simple");
  const [statusFilter, setStatusFilter] = useState("open");
  const [smartFilter, setSmartFilter] = useState("all");
  const [premiumTab, setPremiumTab] = useState("inbox");
  const [premiumDay, setPremiumDay] = useState(() => toDateKey());
  const [tagValue, setTagValue] = useState("");
  const [dueFilter, setDueFilter] = useState("all");
  const [folderFilter, setFolderFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [taskTypeFilter, setTaskTypeFilter] = useState("all");
  const [sortByState, setSortByState] = useState("created_desc");
  // Stage 7 Batch C (Z25): persisted group/sort preference (device-local).
  // The toolbar keeps its existing app sort keys; the store holds the shared
  // SortKey for the equivalent ordering. 'modified' is intentionally not
  // offered: tasks carry no modifiedAt field (adding one is a synced-field
  // decision that stays with the upstream GO).
  const [groupSort, setGroupSort] = useGroupSort();
  const APP_TO_SHARED_SORT = { created_desc: "created", due_asc: "dueDate", priority_desc: "priority", title_asc: "title", manual: "order" };
  const SHARED_TO_APP_SORT = { created: "created_desc", dueDate: "due_asc", priority: "priority_desc", title: "title_asc", order: "manual" };
  const sortBy = SHARED_TO_APP_SORT[groupSort.sortBy] || sortByState;
  const setSortBy = (v) => { setSortByState(v); const sk = APP_TO_SHARED_SORT[v]; if (sk) setGroupSort({ groupBy: groupSort.groupBy, sortBy: sk }); };
  const groupBy = groupSort.groupBy;
  const setGroupBy = (v) => setGroupSort({ groupBy: v, sortBy: groupSort.sortBy });
  const [viewMode, setViewMode] = useState("list");
  const [editingId, setEditingId] = useState(null);
  const [renamingTaskId, setRenamingTaskId] = useState(null);
  const [renamingTaskTitle, setRenamingTaskTitle] = useState("");
  const [listExpandedIds, setListExpandedIds] = useState(new Set());
  const [listDragTaskId, setListDragTaskId] = useState(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [fabOpen, setFabOpen] = useState(false);
  const [fabListName, setFabListName] = useState("");
  // Stage 7 Batch A: selected saved filter (FilterGroup) applied on top of the
  // smart filters; tag defs store backs "#a/b" quick-create in the quick-add.
  const [savedFilterGroup, setSavedFilterGroup] = useState(null);
  const [activeSavedFilterId, setActiveSavedFilterId] = useState(null);
  const [, setTagDefs] = useTagDefs();
  // Stage 7 Batch B: task defaults applied in quick-add (Batch A follow-up).
  // The refs track whether the user explicitly picked a value; untouched
  // fields fall back to the resolved defaults (explicit values always win).
  const [tdStore] = useTaskDefaultsStore();
  const quickPrioTouchedRef = useRef(false);
  const quickDateTouchedRef = useRef(false);
  const [quickTitle, setQuickTitle] = useState("");
  const [quickFolderId, setQuickFolderId] = useState(ROOT_MY_LIFE_ID);
  const [quickPriority, setQuickPriority] = useState("medium");
  const [quickTaskType, setQuickTaskType] = useState("personal");
  const [quickDate, setQuickDate] = useState(TODAY);
  const [quickDateMenuOpen, setQuickDateMenuOpen] = useState(false);
  const [quickMetaMenuOpen, setQuickMetaMenuOpen] = useState(false);
  const [calendarMode, setCalendarMode] = useState("month");
  const [calendarSpanDays, setCalendarSpanDays] = useState(3);
  const [calendarSlotMinutes, setCalendarSlotMinutes] = useState(30);
  const [overlapDensityMode, setOverlapDensityMode] = useState("auto");
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(`${TODAY}T00:00:00`));
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(TODAY);
  const [calendarDragTaskId, setCalendarDragTaskId] = useState(null);
  const [calendarResizeTaskId, setCalendarResizeTaskId] = useState(null);
  const [nowMarkerTs, setNowMarkerTs] = useState(Date.now());
  const remindedRef = useRef(new Set());
  // Item 1 (T10/T11/Y12): device-local reminder prefs (persisted snooze map + nag quiet hours) and the actionable popup.
  const [reminderPrefs, setReminderPrefs] = useState(() => readReminderPrefs());
  const [reminderAlert, setReminderAlert] = useState(null);
  const listLongPressRef = useRef(null);

  const myLifeFolderId = useMemo(() => ((folders || []).some(f => f.id === ROOT_MY_LIFE_ID) ? ROOT_MY_LIFE_ID : (folders || [])[0]?.id || ROOT_MY_LIFE_ID), [folders]);
  useEffect(() => { if (!(folders || []).some(f => f.id === folderId)) setFolderId(myLifeFolderId); }, [folders, folderId, myLifeFolderId]);
  useEffect(() => { if (!(folders || []).some(f => f.id === quickFolderId)) setQuickFolderId(myLifeFolderId); }, [folders, quickFolderId, myLifeFolderId]);
  useEffect(() => setReminderChannel(defaultNotifyChannel || "notification"), [defaultNotifyChannel]);
  useEffect(() => setReminderSound(defaultNotifySound || "tick"), [defaultNotifySound]);
  useEffect(() => { if (!quickAddOpen) { setQuickDateMenuOpen(false); setQuickMetaMenuOpen(false); } }, [quickAddOpen]);
  useEffect(() => {
    if (!activeFolderId || activeFolderId === "all") { setFolderFilter("all"); return; }
    setFolderFilter(activeFolderId);
    if ((folders || []).some(f => f.id === activeFolderId)) { setFolderId(activeFolderId); setQuickFolderId(activeFolderId); }
  }, [activeFolderId, folders]);
  
  useEffect(() => {
    if (!externalPreset) return;
    const { key, value } = externalPreset;
    if (key === "folder") { setSmartFilter("all"); setTagValue(""); return; }
    if (key === "tag") { setSmartFilter("tag"); setTagValue(value); return; }
    if (PREMIUM_TABS.includes(key)) { setPremiumTab(key); setSmartFilter("all"); setTagValue(""); return; }
    if (key === "next7") { setPremiumTab("week"); setSmartFilter("all"); setTagValue(""); return; }
    if (key === "all") { setPremiumTab("inbox"); setSmartFilter("all"); setTagValue(""); return; }
    setSmartFilter(key || "all");
    setTagValue("");
  }, [externalPreset]);

  const folderScopeSet = useMemo(() => {
    if (folderFilter === "all") return null;
    const childrenByParent = new Map();
    (folders || []).forEach(f => { const pid = f.parentId ?? null; if (!childrenByParent.has(pid)) childrenByParent.set(pid, []); childrenByParent.get(pid).push(f.id); });
    const stack = [folderFilter], seen = new Set();
    while (stack.length) { const id = stack.pop(); if (!id || seen.has(id)) continue; seen.add(id); (childrenByParent.get(id) || []).forEach(cid => stack.push(cid)); }
    return seen;
  }, [folders, folderFilter]);

  const playReminderTone = (p) => { if (p === "silent") return; const custom = settings?.customSounds?.find(s => s.id === p)?.src; const src = custom || SOUND_ASSET_MAP[p] || SOUND_ASSET_MAP.tick; if (!src) return; const a = new Audio(src); a.volume = p === "urgent" ? 1 : 0.75; a.play().catch(() => {}); };
  useTaskReminders({ tasks, defaultNotifySound, remindedRef, playReminderTone, onNotificationEvent, snoozeMap: reminderPrefs.snooze, quietHours: settings?.quietHours ?? reminderPrefs.quiet, onReminderAction: setReminderAlert });
  const boardFilters = useTaskFilters({ tasks, search, smartFilter, tagValue, statusFilter, folderScopeSet, priorityFilter, taskTypeFilter, dueFilter, sortBy, t, savedFilterGroup });
  const { grouped, kanbanColumns, timelineItems, smartBase } = boardFilters;
  const premiumOpts = { dayIso: premiumDay, todayIso: LIVE_TODAY, rootFolderId: ROOT_MY_LIFE_ID };
  const premiumCounts = useMemo(() => { const c = premiumTabCounts(tasks, premiumOpts); c.trash += (trashItems || []).length; return c; }, [tasks, premiumDay, LIVE_TODAY, trashItems]);
  const premiumRows = useMemo(() => {
    const ids = new Set(premiumTabTasks(tasks, premiumTab, premiumOpts).map(x => x.id));
    const rows = (tasks || []).filter(x => ids.has(x.id));
    if (search) { const q = search.toLowerCase(); return rows.filter(x => [x.title, x.note, (x.tags || []).join(" ")].join(" ").toLowerCase().includes(q)); }
    return rows;
  }, [tasks, premiumTab, premiumDay, LIVE_TODAY, search]);
  const filtered = viewMode === "list" ? premiumRows : boardFilters.filtered;
  // Stage 7b Batch 1 (O04): smart-list visibility modes (device-local) and
  // per-chip counts over smartBase, so badges never hide a chip's own matches.
  const [smartModes, setSmartModes] = useSmartListModes();
  const smartCounts = useMemo(() => {
    const dayKey = toDateKey();
    const tomorrowKey = toDateKey(new Date(Date.now() + 86400000));
    const out = { all: (smartBase || []).length };
    for (const id of SMART_LIST_IDS) out[id] = (smartBase || []).filter((tk) => matchesSmartList(tk, id, tagValue, dayKey, tomorrowKey)).length;
    return out;
  }, [smartBase, tagValue]);

  // Stage 7 Batch C (Z25): grouped list view. groupTasks reads listId/tags/etc.
  // and returns the same task objects; listId reads the folder id. 'assignee'
  // stays valid in the store (shared type) but is not offered in the menu -
  // single-user app, every task would land in one group.
  const groups = useMemo(() => {
    if (!groupBy || groupBy === "none") return null;
    return groupTasks(filtered.map(tk => ({ ...tk, listId: tk.folderId ?? null })), groupBy);
  }, [filtered, groupBy]);

  // Item 3: folder sections. When a single folder is in view and it has
  // sections, its tasks render under section headers (unsectioned first).
  // Collapsed state is device-local (stride_local_ key), keyed folder+section.
  // A user-picked grouping (groupBy) wins over section grouping.
  const [sectionCollapse, setSectionCollapse] = useState(() => readSectionCollapse());
  const [editingSectionId, setEditingSectionId] = useState(null);
  const [editingSectionName, setEditingSectionName] = useState("");
  const [confirmingSectionDeleteId, setConfirmingSectionDeleteId] = useState(null);
  const activeSectionFolder = useMemo(() => (folderFilter === "all" ? null : (folders || []).find(f => f.id === folderFilter) || null), [folders, folderFilter]);
  const activeSections = useMemo(() => normalizeFolderSections(activeSectionFolder?.sections), [activeSectionFolder]);
  useEffect(() => {
    // Drop collapse entries for sections that no longer exist (deleted here or on another device).
    if (!setFolders) return;
    const live = new Set();
    (folders || []).forEach(f => normalizeFolderSections(f.sections).forEach(s => live.add(sectionCollapseKey(f.id, s.id))));
    setSectionCollapse(prev => {
      const pruned = pruneSectionCollapse(prev, live);
      return Object.keys(pruned).length === Object.keys(prev).length ? prev : writeSectionCollapse(pruned);
    });
  }, [folders, setFolders]);
  const sectionGroups = useMemo(() => {
    if (!setFolders || groups || !activeSectionFolder || activeSections.length === 0) return null;
    const grouped = groupTasksBySection(filtered, activeSectionFolder.id, activeSections, isRTL ? "بدون قسم" : "No section");
    return grouped.map(g => ({
      key: g.sectionId ? `sec:${g.sectionId}` : "sec:(none)",
      tasks: g.sectionId && sectionCollapse[sectionCollapseKey(activeSectionFolder.id, g.sectionId)] ? [] : g.tasks,
    }));
  }, [setFolders, groups, activeSectionFolder, activeSections, filtered, isRTL, sectionCollapse]);
  const sectionCounts = useMemo(() => {
    const counts = new Map();
    if (!activeSectionFolder || activeSections.length === 0) return counts;
    groupTasksBySection(filtered, activeSectionFolder.id, activeSections, "").forEach(g => counts.set(g.sectionId ? `sec:${g.sectionId}` : "sec:(none)", g.tasks.length));
    return counts;
  }, [activeSectionFolder, activeSections, filtered]);
  const sectionHeaderInfo = useMemo(() => {
    const info = new Map();
    if (!activeSectionFolder) return info;
    info.set("sec:(none)", { sectionId: null, name: isRTL ? "بدون قسم" : "No section" });
    activeSections.forEach(s => info.set(`sec:${s.id}`, { sectionId: s.id, name: s.name }));
    return info;
  }, [activeSectionFolder, activeSections, isRTL]);
  const patchFolderSections = (fn) => {
    if (!setFolders || !activeSectionFolder) return;
    setFolders(p => (p || []).map(f => (f.id === activeSectionFolder.id ? fn(f) : f)));
  };
  const addSection = () => {
    if (!setFolders || !activeSectionFolder) return;
    const id = `sec_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    patchFolderSections(f => addSectionToFolder(f, isRTL ? "قسم جديد" : "New section", id));
    setEditingSectionId(id);
    setEditingSectionName(isRTL ? "قسم جديد" : "New section");
  };
  const commitSectionRename = () => {
    if (!editingSectionId) return;
    const name = (editingSectionName || "").trim();
    if (name) patchFolderSections(f => renameSectionInFolder(f, editingSectionId, name));
    setEditingSectionId(null);
    setEditingSectionName("");
  };
  const deleteSection = (sectionId) => {
    if (!setFolders || !activeSectionFolder) return;
    pushBoardUndo && pushBoardUndo(isRTL ? "حذف قسم" : "Deleted a section");
    patchFolderSections(f => removeSectionFromFolder(f, sectionId));
    setTasks(p => removeSectionFromTasks(p || [], sectionId));
    setConfirmingSectionDeleteId(null);
    if (editingSectionId === sectionId) { setEditingSectionId(null); setEditingSectionName(""); }
  };
  const toggleSection = (sectionId) => {
    if (!activeSectionFolder || !sectionId) return;
    setSectionCollapse(prev => writeSectionCollapse(toggleSectionCollapsed(prev, activeSectionFolder.id, sectionId)));
  };
  // Item 3: section header row for the list view (chevron, name, count, rename, delete).
  // Delete of a section that has tasks needs an inline confirm (Rafiq, Item 3 adjustment 4).
  const renderSectionHeader = (key) => {
    const info = sectionHeaderInfo.get(key);
    if (!info) return null;
    const fid = activeSectionFolder?.id;
    const total = sectionCounts.get(key) || 0;
    const collapsed = info.sectionId ? !!sectionCollapse[sectionCollapseKey(fid, info.sectionId)] : false;
    const isEditing = editingSectionId && editingSectionId === info.sectionId;
    const headerBtn = { ...iconBtnBase, width: 26, height: 26, fontSize: 13 };
    // AA contrast: #ef4444 passes 4.5:1 only on dark surfaces; #b91c1c on light.
    const sectionDanger = isDarkHex(bg.bg) ? "#ef4444" : "#b91c1c";
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 4px 2px", fontSize: 13, fontWeight: 700, color: bg.text }}>
        {info.sectionId && (
          <button onClick={() => toggleSection(info.sectionId)} style={headerBtn} aria-label={isRTL ? (collapsed ? "إظهار القسم" : "إخفاء القسم") : (collapsed ? "Expand section" : "Collapse section")} title={isRTL ? (collapsed ? "إظهار" : "إخفاء") : (collapsed ? "Expand" : "Collapse")}>
            <LucideIcon name={collapsed ? "chevron-right" : "chevron-down"} size={14} color={bg.muted} />
          </button>
        )}
        {isEditing ? (
          <input
            autoFocus
            value={editingSectionName}
            onChange={e => setEditingSectionName(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") commitSectionRename(); if (e.key === "Escape") { setEditingSectionId(null); setEditingSectionName(""); } }}
            onBlur={commitSectionRename}
            style={{ ...fieldStyle, padding: "4px 8px", fontSize: 13, fontWeight: 700, flex: "0 1 240px" }}
            aria-label={isRTL ? "اسم القسم" : "Section name"}
          />
        ) : (
          <span style={{ color: info.sectionId ? bg.text : bg.muted }}>{info.name}</span>
        )}
        <span style={{ fontSize: 11, fontWeight: 600, color: bg.muted }}>({total})</span>
        {info.sectionId && !isEditing && (
          <>
            <button onClick={() => { setEditingSectionId(info.sectionId); setEditingSectionName(info.name); }} style={headerBtn} title={isRTL ? "إعادة تسمية القسم" : "Rename section"} aria-label={isRTL ? "إعادة تسمية القسم" : "Rename section"}>
              <LucideIcon name="pencil" size={13} color={bg.muted} />
            </button>
            {confirmingSectionDeleteId === info.sectionId ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 500, color: sectionDanger }}>
                <span>{total > 0 ? (isRTL ? "حذف القسم ونقل مهامه إلى بدون قسم؟" : "Delete section and move its tasks to No section?") : (isRTL ? "حذف القسم؟" : "Delete section?")}</span>
                <button onClick={() => deleteSection(info.sectionId)} style={{ ...headerBtn, width: "auto", padding: "2px 10px", fontSize: 12, color: "#fff", background: sectionDanger, borderRadius: 6 }}>{isRTL ? "حذف" : "Delete"}</button>
                <button onClick={() => setConfirmingSectionDeleteId(null)} style={{ ...headerBtn, width: "auto", padding: "2px 10px", fontSize: 12, color: bg.muted }}>{isRTL ? "إلغاء" : "Cancel"}</button>
              </span>
            ) : (
              <button onClick={() => setConfirmingSectionDeleteId(info.sectionId)} style={headerBtn} title={isRTL ? "حذف القسم" : "Delete section"} aria-label={isRTL ? "حذف القسم" : "Delete section"}>
                <LucideIcon name="trash-2" size={13} color={bg.muted} />
              </button>
            )}
          </>
        )}
      </div>
    );
  };

  const addTask = () => {
    const clean = (title || "").trim(); if (!clean) return;
    const task = { id: `task_${Date.now()}`, title: clean, folderId: folderId || myLifeFolderId, priority, taskType, startDate: startDate || LIVE_TODAY, dueDate: dueDate || LIVE_TODAY, dueTime: dueTime || "", ...repeatFieldsForTask(repeat, repeatRule, dueDate || LIVE_TODAY), reminder, reminderList: [reminder, reminder2].filter(r => r && r !== "none"), constantReminder, reminderChannel, reminderSound, estimateMin: Number(estimateMin) || 0, tags: (tagsInput || "").split(",").map(x => x.trim()).filter(Boolean).slice(0, 8), subtasks: (subtaskInput || "").split(",").map(x => x.trim()).filter(Boolean).slice(0, 20).map(txt => ({ id: makeSubId(), title: txt, done: false, subtasks: [], note: "", dueDate: "", priority: "none" })), note: (note || "").trim(), location: (location || "").trim(), pinned: false, status: "open", done: false, createdAt: Date.now() };
    setTasks(p => [task, ...(p || [])]); setTitle(""); setNote(""); setLocation(""); setTagsInput(""); setSubtaskInput(""); setDueTime(""); setRepeat("none"); setRepeatRule(null); setReminder("none"); setReminder2("none"); setConstantReminder(false); setReminderChannel(defaultNotifyChannel || "notification"); setReminderSound(defaultNotifySound || "tick"); setEstimateMin(25);
  };
  // Item 1: popup actions. Done reuses toggleTask (repeat-safe). Start Focus drives the App-level pomodoro core.
  const startFocusOnTask = (id) => {
    const task = (tasks || []).find(x => x.id === id);
    if (!task || !pomodoroCore) return;
    pomodoroCore.setSelectedItem?.({ type: "task", id, label: task.title });
    pomodoroCore.setViewMode?.("pomo");
    pomodoroCore.setSessionMode?.("work");
    pomodoroCore.setRemainingSecs?.((pomodoroCore.workMinutes || 40) * 60 + (pomodoroCore.workSeconds || 0));
    pomodoroCore.setIsRunning?.(true);
  };
  const snoozeReminderAlert = (opt) => {
    if (!reminderAlert) return;
    const action = popupSnoozeAction(reminderAlert, opt, Date.now());
    setReminderPrefs(writeReminderPrefs(snoozeAlertInPrefs(reminderPrefs, action.key, action.untilMs, Date.now())));
    remindedRef.current?.delete?.(action.rearmKey);
    setReminderAlert(null);
  };
  const setTaskStatus = (id, status) => setTasks(p => (p || []).map(x => (x.id !== id ? x : { ...x, status, done: status === "done", completedOn: status === "done" ? LIVE_TODAY : null, completedAt: status === "done" ? Date.now() : null })));
  const toggleTask = (id) => setTasks(p => {
    let generated = null;
    const next = (p || []).map(x => {
      if (x.id !== id) return x;
      const willDone = !isTaskDone(x);
      if (willDone) generated = nextRepeatingTask(x, LIVE_TODAY, `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      return { ...x, status: willDone ? "done" : "open", done: willDone, completedOn: willDone ? LIVE_TODAY : null, completedAt: willDone ? Date.now() : null };
    });
    return generated ? [generated, ...next] : next;
  });
  // Stage 7 Batch B (T21): board mutations feed the app-wide snapshot undo
  // (in-memory, limit 20) and surface the undo toast. One entry per op/batch.
  const pushBoardUndo = (label) => {
    if (typeof pushUndo === "function") pushUndo({ tasks: [...(tasks || [])] });
    if (label && typeof setGentleTaskNotice === "function") setGentleTaskNotice(label);
  };
  const deleteTask = (id) => { pushBoardUndo(isRTL ? "اتنقلت لسلة المهملات" : "Moved to Trash"); setTasks(p => (p || []).map(x => x.id === id ? trashTask(x) : x)); };
  const restoreTrashedTask = (id) => setTasks(p => (p || []).map(x => x.id === id ? restoreTask(x) : x));
  const deleteForever = (id) => setTasks(p => (p || []).filter(x => x.id !== id));
  const emptyTrash = () => { pushBoardUndo(isRTL ? "اتفرغت سلة المهملات" : "Trash emptied"); setTasks(p => (p || []).filter(x => x.status !== "trash")); onEmptyAllTrash && onEmptyAllTrash(); };
  const setTaskFlow = (id, flow) => setTasks(p => (p || []).map(x => x.id === id ? setFlowState(x, flow) : x));
  // Stage 7 Batch B (T19): shared duplicate - subtasks get fresh ids, the
  // copy starts open. Additive op: no undo push (matches sidebar duplicate).
  const duplicateTask = (t) => setTasks(p => [sharedDuplicateTask(t, () => `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`), ...(p || [])]);
  const pinTask = (id) => setTasks(p => (p || []).map(x => x.id === id ? { ...x, pinned: !x.pinned } : x));
  const toggleSubtask = (tid, sid) => setTasks(p => (p || []).map(x => x.id !== tid ? x : { ...x, subtasks: toggleSubDeep(x.subtasks, sid) }));
  const addSubtaskToTask = (tid, txt, pid) => { const cl = (txt || "").trim(); if (!cl) return; setTasks(p => (p || []).map(x => x.id !== tid ? x : { ...x, subtasks: addSubDeep(x.subtasks, pid || null, { id: makeSubId(), title: cl, done: false, subtasks: [], note: "", dueDate: "", priority: "none" }) })); };
  const deleteSubtaskFromTask = (tid, sid) => setTasks(p => (p || []).map(x => x.id !== tid ? x : { ...x, subtasks: removeSubDeep(x.subtasks, sid) }));
  const renameSubtaskInTask = (tid, sid, nt) => { if (!nt || !nt.trim()) return; setTasks(p => (p || []).map(x => x.id !== tid ? x : { ...x, subtasks: patchSubDeep(x.subtasks, sid, { title: nt.trim() }) })); };
  const [editingSubId, setEditingSubId] = useState(null), [editingSubTitle, setEditingSubTitle] = useState("");
  const updateTask = (id, patch) => setTasks(p => (p || []).map(x => x.id === id ? { ...x, ...patch } : x));
  const renameTask = (id, ot) => { setRenamingTaskId(id); setRenamingTaskTitle(ot || ""); };
  const confirmRenameTask = () => { const v = renamingTaskTitle?.trim(); if (v && renamingTaskId) setTasks(p => (p || []).map(x => x.id === renamingTaskId ? { ...x, title: v } : x)); setRenamingTaskId(null); setRenamingTaskTitle(""); };
  const cancelRenameTask = () => { setRenamingTaskId(null); setRenamingTaskTitle(""); };
  const moveTaskDays = (id, delta) => setTasks(p => (p || []).map(task => { if (task.id !== id) return task; const d = new Date(`${(task.dueDate || LIVE_TODAY)}T00:00:00`); if (Number.isNaN(d.getTime())) return task; d.setDate(d.getDate() + delta); const s = new Date(`${task.startDate || task.dueDate || LIVE_TODAY}T00:00:00`); if (!Number.isNaN(s.getTime())) s.setDate(s.getDate() + delta); return { ...task, startDate: toDateKey(s), dueDate: toDateKey(d) }; }));
  const resizeTaskDays = (id, delta) => setTasks(p => (p || []).map(task => { if (task.id !== id) return task; const s = task.startDate || task.dueDate || LIVE_TODAY, e = new Date(`${task.dueDate || s}T00:00:00`), sTs = new Date(`${s}T00:00:00`).getTime(); if (Number.isNaN(sTs) || Number.isNaN(e.getTime())) return task; e.setDate(e.getDate() + delta); if (e.getTime() < sTs) e.setTime(sTs); return { ...task, dueDate: toDateKey(e) }; }));
  const moveTaskToDate = (id, dk) => setTasks(p => (p || []).map(task => { if (task.id !== id) return task; const od = task.dueDate || LIVE_TODAY, os = task.startDate || od, odd = new Date(`${od}T00:00:00`), osd = new Date(`${os}T00:00:00`), ndd = new Date(`${dk}T00:00:00`); if (Number.isNaN(odd.getTime()) || Number.isNaN(ndd.getTime())) return task; const diff = Math.round((ndd.getTime() - odd.getTime()) / 86400000), nsd = new Date(osd); nsd.setDate(nsd.getDate() + diff); return { ...task, dueDate: dk, startDate: toDateKey(nsd) }; }));
  const moveTaskToDateTime = (id, dk, mm) => setTasks(p => (p || []).map(t => { if (t.id !== id) return t; const od = t.dueDate || LIVE_TODAY, os = t.startDate || od, odd = new Date(`${od}T00:00:00`), osd = new Date(`${os}T00:00:00`), ndd = new Date(`${dk}T00:00:00`); if (Number.isNaN(odd.getTime()) || Number.isNaN(ndd.getTime())) return t; const diff = Math.round((ndd.getTime() - odd.getTime()) / 86400000), nsd = new Date(osd); nsd.setDate(nsd.getDate() + diff); const sm = Math.max(0, Math.min(1439, Math.round(Number(mm) || 0))), hh = String(Math.floor(sm / 60)).padStart(2, "0"), mi = String(sm % 60).padStart(2, "0"); return { ...t, dueDate: dk, startDate: toDateKey(nsd), dueTime: `${hh}:${mi}` }; }));
  const resizeTaskEstimate = (id, nm) => setTasks(p => (p || []).map(t => t.id === id ? { ...t, estimateMin: nm } : t));

  // Stage 7b Batch 2 (T02): smart quick add. Behind settings.smartQuickAdd
  // (device-local setting). Parses dates/times/repeats/priorities/#tags out
  // of the title with the shared en+ar parser; chip cancels re-parse with the
  // kind disabled so the phrase stays literal.
  const smartQuickAddOn = Boolean(settings?.smartQuickAdd);
  const quickParse = useMemo(
    () => (smartQuickAddOn ? parseAddBar(quickTitle, parseQuickAdd, LIVE_TODAY, { enabled: true, disabled: quickDisabledKinds }) : null),
    [smartQuickAddOn, quickTitle, quickDisabledKinds, LIVE_TODAY]
  );
  const quickDerived = useMemo(() => deriveQuickAdd(quickTitle, quickParse), [quickTitle, quickParse]);
  const cancelQuickKind = (kind) => setQuickDisabledKinds(d => disableKind(d, kind));
  const restoreQuickKind = (kind) => setQuickDisabledKinds(d => enableKind(d, kind));

  const quickAddTask = () => {
    const cl = (quickTitle || "").trim(); if (!cl) return;
    // Stage 7 Batch A (O05): "#a/b" in the quick-add title quick-creates tag
    // defs (ancestors included) and strips them from the title; falls back to
    // the raw title when it was only tags. When the smart parse ran (T02),
    // its title/tags already cover this.
    const smart = smartQuickAddOn && quickDerived.smart;
    const { text: qText0, tags: qTags0 } = smart ? { text: null, tags: [] } : extractTags(cl);
    const qText = smart ? quickDerived.title : qText0;
    const qTags = smart ? quickDerived.tags : qTags0;
    if (qTags.length) setTagDefs(p => qTags.reduce((acc, n) => addTagDef(acc, n, null), p || []));
    // Stage 7 Batch B (T03): apply resolved task defaults for fields the user
    // did not explicitly set; explicit values always win.
    const defs = resolveTaskDefaults(tdStore.app, tdStore.perList, quickFolderId || myLifeFolderId);
    const applied = applyTaskDefaults({
      listId: quickFolderId || null,
      priority: quickPrioTouchedRef.current ? quickPriority : null,
      dueDate: quickDateTouchedRef.current ? (quickDate || null) : null,
    }, defs, LIVE_TODAY);
    const parsedDue = smart ? quickDerived.dueDate : null;
    const parsedPriority = smart ? quickDerived.priority : null;
    // Rafiq 7b-2 review: one rule for what is SAVED and what the picker SHOWS,
    // a manual picker choice wins over the parsed phrase; untouched, the
    // parsed phrase wins over task defaults, then today/medium.
    const savedDue = resolveQuickSave({ parsed: parsedDue, manual: quickDate, touched: quickDateTouchedRef.current, defaults: applied.dueDate, fallback: LIVE_TODAY });
    const savedPrio = resolveQuickSave({ parsed: parsedPriority, manual: quickPriority, touched: quickPrioTouchedRef.current, defaults: applied.priority, fallback: "medium" });
    const task = { id: `task_${Date.now()}`, title: qText || cl, folderId: applied.listId || myLifeFolderId, priority: savedPrio, taskType: quickTaskType, startDate: savedDue, dueDate: savedDue, dueTime: (smart && quickDerived.dueTime) || "", ...(smart && quickDerived.repeatRule ? repeatFieldsForTask("none", quickDerived.repeatRule, savedDue) : { repeat: "none" }), reminder: applied.reminders ? String(applied.reminders[0]) : "none", reminderList: applied.reminders || [], constantReminder: false, reminderChannel: defaultNotifyChannel || "notification", reminderSound: defaultNotifySound || "tick", estimateMin: 25, tags: qTags.slice(0, 8), subtasks: [], note: "", location: "", pinned: false, done: false, createdAt: Date.now() };
    setTasks(p => [task, ...(p || [])]); setQuickTitle(""); setQuickPriority("medium"); quickPrioTouchedRef.current = false; setQuickTaskType("personal"); setQuickDate(LIVE_TODAY); quickDateTouchedRef.current = false; setQuickDateMenuOpen(false); setQuickMetaMenuOpen(false); setQuickDisabledKinds([]); setQuickAddOpen(false);
  };
  const quickTomorrow = toDateKey(new Date(Date.now() + 86400000));
  const smartQuickDate = smartQuickAddOn && quickDerived.smart ? quickDerived.dueDate : null;
  const smartQuickPrio = smartQuickAddOn && quickDerived.smart ? quickDerived.priority : null;
  // Displayed picker values follow the same rule as the saved values, so a
  // parsed "tomorrow" shows as Tomorrow in the selector instead of Today.
  const effQuickDate = resolveQuickDisplay(smartQuickDate, quickDate, quickDateTouchedRef.current);
  const effQuickPriority = resolveQuickDisplay(smartQuickPrio, quickPriority, quickPrioTouchedRef.current);
  const quickDateLabel = effQuickDate === LIVE_TODAY ? (isRTL ? "اليوم" : "Today") : effQuickDate === quickTomorrow ? (isRTL ? "غدًا" : "Tomorrow") : effQuickDate;
  const emptyArtStyle = { width: 74, height: 74, borderRadius: 22, display: "flex", alignItems: "center", justifyContent: "center", background: `radial-gradient(circle at 30% 30%, ${accent}33, ${bg.surface})`, border: `1px solid ${bg.border}`, boxShadow: `0 10px 30px ${accent}22`, margin: "0 auto 10px", fontSize: 30 };
  const priorityColor = { low: "#64748b", medium: "#f59e0b", high: "#ef4444" };
  const weekStart = weekStartFromSetting(settings?.weekStart);
  const weekLabels = orderedWeekdays(weekStart).map(i => (isRTL ? ["ح", "ن", "ث", "ر", "خ", "ج", "س"] : ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"])[i]);
  const calendarAnchorDate = selectedCalendarDate || LIVE_TODAY;
  const showTimeGrid = ["day", "week", "multi-day"].includes(calendarMode);
  const slotMinutes = [15, 30, 60].includes(calendarSlotMinutes) ? calendarSlotMinutes : 30;
  const minuteSlots = Array.from({ length: 24 * (60 / slotMinutes) + 1 }, (_, i) => Math.min(1440, i * slotMinutes));
  const gridHeight = Math.max(560, (24 * (60 / slotMinutes)) * 16);
  const snapMinutes = (m) => { const s = Math.max(0, Math.min(1439, Math.round(m || 0))), sn = Math.round(s / slotMinutes) * slotMinutes; return Math.max(0, Math.min(1440 - slotMinutes, sn)); };
  const startResizeTimedTask = (e, tid, ce) => { e.preventDefault(); e.stopPropagation(); const sy = (e.touches?.[0]?.clientY ?? e.clientY); if (sy == null) return; const sd = Math.max(slotMinutes, Math.min(Number(ce) || 45, 480)), ph = gridHeight / 1440; setCalendarResizeTaskId(tid); const onMove = (mv) => { if (mv.cancelable) mv.preventDefault(); const y = (mv.touches?.[0]?.clientY ?? mv.clientY); if (y == null) return; const dm = Math.round((y - sy) / Math.max(ph, 0.1) / slotMinutes) * slotMinutes; resizeTaskEstimate(tid, Math.max(slotMinutes, Math.min(480, sd + dm))); }; const onEnd = () => { setCalendarResizeTaskId(null); window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onEnd); window.removeEventListener("touchmove", onMove); window.removeEventListener("touchend", onEnd); }; window.addEventListener("mousemove", onMove); window.addEventListener("mouseup", onEnd); window.addEventListener("touchmove", onMove, { passive: false }); window.addEventListener("touchend", onEnd); };
  const prevMonth = () => { if (calendarMode === "month") { setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1)); return; } const s = Math.max(1, calendarSpanDays || 1), d = new Date(`${selectedCalendarDate || LIVE_TODAY}T00:00:00`); d.setDate(d.getDate() - s); setSelectedCalendarDate(toDateKey(d)); };
  const nextMonth = () => { if (calendarMode === "month") { setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1)); return; } const s = Math.max(1, calendarSpanDays || 1), d = new Date(`${selectedCalendarDate || LIVE_TODAY}T00:00:00`); d.setDate(d.getDate() + s); setSelectedCalendarDate(toDateKey(d)); };
  const goToday = () => { const n = new Date(`${LIVE_TODAY}T00:00:00`); setCalendarMonth(new Date(n.getFullYear(), n.getMonth(), 1)); setSelectedCalendarDate(LIVE_TODAY); };
  useEffect(() => { if (calendarMode !== "month") return; const a = new Date(`${selectedCalendarDate || LIVE_TODAY}T00:00:00`); if (!Number.isNaN(a.getTime())) setCalendarMonth(new Date(a.getFullYear(), a.getMonth(), 1)); }, [calendarMode, selectedCalendarDate]);
  const doneCount = (tasks || []).filter(x => isTaskDone(x)).length, openCount = (tasks || []).filter(x => isTaskOpen(x)).length;
  const requestNotificationPermission = async () => { /* Electron handles permissions natively */ };
  const completeFiltered = () => { const ids = new Set(filtered.map(x => x.id)); pushBoardUndo(isRTL ? `تم إكمال ${ids.size} مهمة` : `Completed ${ids.size} task(s)`); setTasks(p => (p || []).map(x => ids.has(x.id) ? { ...x, status: "done", done: true, completedOn: LIVE_TODAY, completedAt: Date.now() } : x)); };
  const clearCompleted = () => { pushBoardUndo(isRTL ? "المكتمل اتنقل لسلة المهملات" : "Completed moved to Trash"); setTasks(p => (p || []).map(x => isTaskDone(x) ? trashTask(x) : x)); };
  const timelineMin = timelineItems.length ? Math.min(...timelineItems.map(x => x._startTs)) : Date.now(), timelineMax = timelineItems.length ? Math.max(...timelineItems.map(x => x._endTs)) : Date.now() + 86400000, timelineRange = Math.max(1, timelineMax - timelineMin);
  const reorderListTasks = (fid, tid) => { if (!fid || !tid || fid === tid) return; if (sortBy !== "manual") setSortBy("manual"); const ids = filtered.map(x => x.id), fi = ids.indexOf(fid), ti = ids.indexOf(tid); if (fi < 0 || ti < 0) return; const nx = [...ids], [m] = nx.splice(fi, 1); nx.splice(ti, 0, m); const om = new Map(nx.map((id, i) => [id, i + 1])); setTasks(p => (p || []).map(t => om.has(t.id) ? { ...t, order: om.get(t.id) } : t)); };
  const startListPress = (tid) => { clearTimeout(listLongPressRef.current); listLongPressRef.current = setTimeout(() => setListDragTaskId(tid), 260); }, endListPress = () => clearTimeout(listLongPressRef.current);

  const filteredCourses = (courses || []).filter(c => c.folderId === null || c.folderId === "global");

  return (
    <div className="stride-tasks" style={{ padding: isMobile ? "0 0 80px" : "0 0 100px", ...(isMobile ? {} : { paddingInlineStart: 0, paddingInlineEnd: 10 }) }}>
      <TaskAddBar
        bg={bg} bgBorder22={`${bg.border}22`} accent={accent} t={t} isRTL={isRTL} isMobile={isMobile}
        title={title} setTitle={setTitle} addTask={addTask} folderId={folderId} setFolderId={setFolderId} folders={folders}
        priority={priority} setPriority={setPriority} taskType={taskType} setTaskType={setTaskType}
        startDate={startDate} setStartDate={setStartDate} dueDate={dueDate} setDueDate={setDueDate} dueTime={dueTime} setDueTime={setDueTime}
        repeat={repeat} setRepeat={setRepeat} repeatRule={repeatRule} setRepeatRule={setRepeatRule} reminder={reminder} setReminder={setReminder} reminder2={reminder2} setReminder2={setReminder2}
        reminderChannel={reminderChannel} setReminderChannel={setReminderChannel} reminderSound={reminderSound} setReminderSound={setReminderSound}
        constantReminder={constantReminder} setConstantReminder={setConstantReminder} estimateMin={estimateMin} setEstimateMin={setEstimateMin}
        tagsInput={tagsInput} setTagsInput={setTagsInput} subtaskInput={subtaskInput} setSubtaskInput={setSubtaskInput}
        note={note} setNote={setNote} location={location} setLocation={setLocation}
        advancedOpen={advancedOpen} setAdvancedOpen={setAdvancedOpen}
        addBarPrefs={addBarPrefs} updateAddBarPrefs={updateAddBarPrefs} applyAddBarTemplate={applyAddBarTemplate} onShiftEnterNote={onShiftEnterNote}
        fieldStyle={fieldStyle} iconBtnBase={iconBtnBase}
        quickAddOpen={quickAddOpen} setQuickAddOpen={setQuickAddOpen} quickTitle={quickTitle} setQuickTitle={setQuickTitle} quickAddTask={quickAddTask}
        quickFolderId={quickFolderId} setQuickFolderId={setQuickFolderId} quickPriority={effQuickPriority} setQuickPriority={(v) => { quickPrioTouchedRef.current = true; setQuickPriority(v); }}
        quickTaskType={quickTaskType} setQuickTaskType={setQuickTaskType} quickDate={effQuickDate} setQuickDate={(v) => { quickDateTouchedRef.current = true; setQuickDate(v); }}
        quickDateLabel={quickDateLabel} quickDateMenuOpen={quickDateMenuOpen} setQuickDateMenuOpen={setQuickDateMenuOpen}
        quickMetaMenuOpen={quickMetaMenuOpen} setQuickMetaMenuOpen={setQuickMetaMenuOpen} LIVE_TODAY={LIVE_TODAY} quickTomorrow={quickTomorrow} uiMode={uiMode}
        smartQuickAdd={smartQuickAddOn} quickSegments={quickDerived.segments} quickDisabledKinds={quickDisabledKinds} cancelQuickKind={cancelQuickKind} restoreQuickKind={restoreQuickKind}
      />
      <div style={isMobile ? undefined : { paddingInlineStart: 8 }}>
      <SavedFiltersBar bg={bg} accent={accent} lang={settings.lang} search={search} activeId={activeSavedFilterId}
        onApply={(g, id) => { setSavedFilterGroup(g); setActiveSavedFilterId(id); }} />
      </div>
      <BatchEditBar bg={bg} accent={accent} lang={settings.lang} folders={folders} filtered={filtered} tasks={tasks} setTasks={setTasks} onApply={(n) => pushBoardUndo(isRTL ? `تم تعديل ${n} مهمة دفعة واحدة` : `Batch edited ${n} task(s)`)} />
      <PremiumTabsBar bg={bg} accent={accent} isRTL={isRTL} tab={premiumTab} setTab={setPremiumTab} counts={premiumCounts} dayIso={premiumDay} setDayIso={setPremiumDay} todayIso={LIVE_TODAY} trashCount={premiumCounts.trash} onEmptyTrash={emptyTrash} />
      <TaskToolbar
        search={search} setSearch={setSearch} t={t} bg={bg} isRTL={isRTL} viewMode={viewMode} setViewMode={setViewMode}
        uiMode={uiMode} setUiMode={setUiMode} requestNotificationPermission={requestNotificationPermission} accent={accent} iconBtnBase={iconBtnBase}
        smartFilter={smartFilter} setSmartFilter={setSmartFilter} pillStyle={pillStyle}
        smartModes={smartModes} setSmartModes={setSmartModes} smartCounts={smartCounts}
        statusFilter={statusFilter} setStatusFilter={setStatusFilter} dueFilter={dueFilter} setDueFilter={setDueFilter}
        folderFilter={folderFilter} setFolderFilter={setFolderFilter} onActiveFolderChange={onActiveFolderChange} folders={folders}
        sortBy={sortBy} setSortBy={setSortBy} groupBy={groupBy} setGroupBy={setGroupBy} openCount={openCount} doneCount={doneCount} completeFiltered={completeFiltered} clearCompleted={clearCompleted} fieldStyle={fieldStyle}
      />
      {viewMode === "list" && (
        <TaskListView
          filtered={filtered} groups={sectionGroups || groups} groupBy={sectionGroups ? "section" : groupBy} folders={folders} bg={bg} accent={accent} isRTL={isRTL} t={t} isMobile={isMobile}
          renderGroupHeader={sectionGroups ? renderSectionHeader : undefined}
          priorityColor={priorityColor} emptyArtStyle={emptyArtStyle} iconBtnBase={iconBtnBase}
          listExpandedIds={listExpandedIds} setListExpandedIds={setListExpandedIds}
          listDragTaskId={listDragTaskId} setListDragTaskId={setListDragTaskId}
          startListPress={startListPress} endListPress={endListPress} reorderListTasks={reorderListTasks}
          toggleTask={toggleTask} onSelectTask={onSelectTask} pinTask={pinTask} deleteTask={deleteTask} premiumTab={premiumTab} restoreTrashedTask={restoreTrashedTask} deleteForever={deleteForever} setTaskFlow={setTaskFlow}
          editingId={editingId} setEditingId={setEditingId} updateTask={updateTask} setTaskStatus={setTaskStatus} duplicateTask={duplicateTask} renameTask={renameTask}
          renamingTaskId={renamingTaskId} renamingTaskTitle={renamingTaskTitle} setRenamingTaskTitle={setRenamingTaskTitle} confirmRenameTask={confirmRenameTask} cancelRenameTask={cancelRenameTask}
          editingSubId={editingSubId} setEditingSubId={setEditingSubId} editingSubTitle={editingSubTitle} setEditingSubTitle={setEditingSubTitle}
          toggleSubtask={toggleSubtask} deleteSubtaskFromTask={deleteSubtaskFromTask} addSubtaskToTask={addSubtaskToTask} renameSubtaskInTask={renameSubtaskInTask}
          getTaskStatus={getTaskStatus} isTaskDone={isTaskDone}
          filteredCourses={filteredCourses} renderCourseCard={renderCourseCard}
          setTaskCtxMenu={setTaskCtxMenu}
                  settings={settings}
        />
      )}
      {viewMode === "list" && premiumTab === "trash" && (trashItems || []).length > 0 && (
        <div data-testid="trash-items" style={{ display: "flex", flexDirection: "column", gap: 6, padding: "10px 4px 0" }}>
          {trashItems.map(item => (
            <div key={`${item.kind}_${item.id}`} style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 12px", background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 9 }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: accent, textTransform: "uppercase" }}>{item.kindLabel}</span>
              <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13, color: bg.text }}>{item.label}</span>
              <button type="button" onClick={() => onRestoreTrashItem && onRestoreTrashItem(item)} style={{ padding: "5px 12px", borderRadius: 7, border: `1px solid ${bg.border}`, background: "transparent", color: accent, cursor: "pointer", fontSize: 12, fontWeight: 700, fontFamily: "inherit" }}>{isRTL ? "استعادة" : "Restore"}</button>
              <button type="button" onClick={() => { if (window.confirm(isRTL ? "حذف نهائي؟ مش هيرجع." : "Delete forever? This cannot be undone.")) onDeleteTrashItem && onDeleteTrashItem(item); }} style={{ padding: "5px 12px", borderRadius: 7, border: "1px solid #ef444455", background: "transparent", color: "#ef4444", cursor: "pointer", fontSize: 12, fontWeight: 700, fontFamily: "inherit" }}>{isRTL ? "حذف نهائي" : "Delete forever"}</button>
            </div>
          ))}
        </div>
      )}
      {viewMode === "list" && setFolders && activeSectionFolder && (
        <div style={{ padding: "8px 4px 0" }}>
          <button
            onClick={addSection}
            style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "8px 14px", borderRadius: 8, border: `1px dashed ${bg.border}`, background: "transparent", color: bg.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600 }}
            aria-label={isRTL ? "إضافة قسم" : "Add section"}
          >
            <LucideIcon name="plus" size={14} color={bg.muted} />
            <span>{isRTL ? "إضافة قسم" : "Add section"}</span>
          </button>
        </div>
      )}
      {viewMode === "calendar" && (
        <TaskCalendarView
          bg={bg} accent={accent} isRTL={isRTL} t={t} isMobile={isMobile} iconBtnBase={iconBtnBase} priorityColor={priorityColor}
          tasks={tasks} folders={folders} filtered={filtered} calendarMode={calendarMode} setCalendarMode={setCalendarMode}
          calendarSpanDays={calendarSpanDays} setCalendarSpanDays={setCalendarSpanDays} showTimeGrid={showTimeGrid} slotMinutes={slotMinutes}
          calendarVisibleOpen={true} calendarVisibleDone={true} weekLabels={weekLabels} weekStart={weekStart} calendarMonth={calendarMonth} setCalendarMonth={setCalendarMonth}
          selectedCalendarDate={selectedCalendarDate} setSelectedCalendarDate={setSelectedCalendarDate}
          calendarDragTaskId={calendarDragTaskId} setCalendarDragTaskId={setCalendarDragTaskId} calendarResizeTaskId={calendarResizeTaskId}
          prevMonth={prevMonth} nextMonth={nextMonth} goToday={goToday} toggleTask={toggleTask} onSelectTask={onSelectTask}
          isTaskOpen={isTaskOpen} isTaskDone={isTaskDone} getTaskStatus={getTaskStatus} statusFilter={statusFilter}
          minuteSlots={minuteSlots} gridHeight={gridHeight} minutesToTime={minutesToTime} snapMinutes={snapMinutes}
          moveTaskToDate={moveTaskToDate} moveTaskToDateTime={moveTaskToDateTime} moveTaskDays={moveTaskDays} resizeTaskDays={resizeTaskDays}
          startResizeTimedTask={startResizeTimedTask} nowMarkerTs={nowMarkerTs}
                  settings={settings}
        />
      )}
      {viewMode === "kanban" && <TaskKanbanView kanbanColumns={kanbanColumns} bg={bg} t={t} onSelectTask={onSelectTask} settings={settings} />}
      {viewMode === "matrix" && <TaskMatrixView tasks={filtered} bg={bg} accent={accent} isRTL={isRTL} onSelectTask={onSelectTask} />}
      {viewMode === "timeline" && <TaskTimelineView timelineItems={timelineItems} timelineMin={timelineMin} timelineRange={timelineRange} bg={bg} accent={accent} priorityColor={priorityColor} onSelectTask={onSelectTask} t={t} />}
      {fabOpen && (
        <div data-testid="tasks-fab-menu" style={{ position: "fixed", insetInlineEnd: 22, bottom: 142, zIndex: 60, width: 240, padding: 10, borderRadius: 14, background: bg.card, border: `1px solid ${bg.border}`, boxShadow: "0 18px 44px rgba(0,0,0,0.38)", display: "flex", flexDirection: "column", gap: 8 }}>
          <button type="button" onClick={() => { setFabOpen(false); setQuickAddOpen(true); window.scrollTo({ top: 0, behavior: "smooth" }); }} style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 12px", borderRadius: 10, border: "none", background: accent, color: "#fff", cursor: "pointer", fontWeight: 800, fontSize: 14, fontFamily: "inherit" }}>
            <LucideIcon name="plus" size={17} color="#fff" />{isRTL ? "مهمة جديدة" : "New task"}
          </button>
          <div style={{ display: "flex", gap: 6 }}>
            <input value={fabListName} onChange={e => setFabListName(e.target.value)} placeholder={isRTL ? "اسم المسار" : "Track name"} aria-label={isRTL ? "اسم المسار" : "Track name"}
              onKeyDown={e => { if (e.key === "Enter") e.currentTarget.nextSibling?.click(); }}
              style={{ flex: 1, minWidth: 0, padding: "10px 11px", borderRadius: 10, border: `1px solid ${bg.border}`, background: bg.surface, color: bg.text, fontSize: 13, outline: "none", fontFamily: "inherit" }} />
            <button type="button" aria-label={isRTL ? "إنشاء مسار" : "Create track"} onClick={() => { const name = fabListName.trim(); if (!name || !setFolders) return; const fid = `list_${Date.now()}`; setFolders(prev => [...(prev || []), { id: fid, name, color: accent, parentId: null }]); setFolderId(fid); setFabListName(""); setFabOpen(false); if (onActiveFolderChange) onActiveFolderChange(fid); }}
              style={{ padding: "10px 12px", borderRadius: 10, border: `1px solid ${bg.border}`, background: "transparent", color: accent, cursor: "pointer", fontWeight: 800, fontSize: 13, fontFamily: "inherit", whiteSpace: "nowrap" }}>
              {isRTL ? "مسار" : "Track"}
            </button>
          </div>
        </div>
      )}
      <button type="button" data-testid="tasks-fab" aria-label={isRTL ? "إنشاء مهمة أو مسار" : "Create a task or track"} aria-expanded={fabOpen} onClick={() => setFabOpen(v => !v)}
        style={{ position: "fixed", insetInlineEnd: 22, bottom: 76, zIndex: 61, width: 56, height: 56, borderRadius: "50%", border: "none", background: accent, color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 14px 34px rgba(0,0,0,0.38)" }}>
        <LucideIcon name={fabOpen ? "x" : "plus"} size={26} color="#fff" />
      </button>
      {reminderAlert && (
        <ReminderPopup
          alert={reminderAlert} bg={bg} accent={accent} isRTL={isRTL} settings={settings}
          onDone={() => { const a = popupDoneAction(reminderAlert); if (reminderAlert.subtaskId) toggleSubtask(reminderAlert.parentTaskId, reminderAlert.subtaskId); else toggleTask(a.taskId); setReminderAlert(null); }}
          onStartFocus={() => { const a = popupFocusAction(reminderAlert); startFocusOnTask(reminderAlert.subtaskId ? reminderAlert.parentTaskId : a.taskId); setReminderAlert(null); }}
          onSnooze={snoozeReminderAlert}
          onDismiss={() => setReminderAlert(null)}
        />
      )}
    </div>
  );
}
