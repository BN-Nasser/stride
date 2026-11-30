import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FolderDrawer } from "@/components/tasks/FolderDrawer";
import CircularProgress from "@/components/CircularProgress";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Switch,
  Alert,
  Dimensions,
} from "react-native";
import { useRouter } from "expo-router";
import { useT, useAccent, useLang } from "@/lib/prefs";
import { useExtras, getExtras, patchExtras } from "@/lib/extrasMirror";
import { SpanCalendar } from "@/components/tasks/SpanCalendar";
import { TaskKanban } from "@/components/tasks/TaskKanban";
import { TaskTimeline } from "@/components/tasks/TaskTimeline";
import { SelectionBar } from "@/components/tasks/SelectionBar";
import { useMobileSettings } from "@/lib/useMobileSettings";
import { DragHandle } from "@/components/tasks/DragHandle";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import {
  useTaskStore,
  useStrideStore,
  useHabitStore,
  toDateKey,
  habitDoneAt,
  calculateProgressDeep,
  parseQuickAdd,
  parseAddBar,
  buildTaskFromAdd,
  highlightSegments,
  weekStartFromSetting,
  kanbanMovePatch,
  MOBILE_EMPTY_SELECTION,
  enterSelection,
  toggleSelected,
  invertSelection,
  allSelected,
  mobileSelectAll,
  mobilePruneSelection,
  bulkComplete,
  bulkTrash,
  bulkDelete,
  bulkSetPriority,
  bulkMove,
  bulkToggleTag,
  type SelState,
  type BulkResult,
  type StrideTask,
  type TaskPriority,
  type SubtaskNode,
  type CourseDefinition,
  type FolderPage,
} from "@stride/shared";
import { colors, fontFamily, radius, space, shadows, lazySheet, useTheme, screenBg } from "@/constants/theme";
import LucideIcon from "@/components/common/LucideIcon";
import IconPickerSheet from "@/components/common/IconPickerSheet";
import { NOTE_COLORS } from "@/constants/iconPool";
import { GlassCard } from "@/components/ui/GlassCard";

type FilterKey = "all" | "open" | "today" | "next7" | "inbox" | "done" | "summary" | string; // string is for folderId or tag:*
type PillKey = "open" | "today" | "next7";

const PRIORITIES: TaskPriority[] = ["low", "medium", "high", "urgent"];

const REPEATS = ["none", "daily", "weekdays", "weekly", "monthly"] as const;

// Same rule as desktop utils/taskBoardHelpers.nextDateFromRepeat.
function nextDateFromRepeat(dateStr: string | undefined, rule: string | undefined): string | undefined {
  if (!dateStr || !rule || rule === "none") return dateStr;
  const d = new Date(dateStr + "T00:00:00");
  if (Number.isNaN(d.getTime())) return dateStr;
  if (rule === "daily") d.setDate(d.getDate() + 1);
  if (rule === "weekdays") {
    d.setDate(d.getDate() + 1);
    while (d.getDay() === 5) d.setDate(d.getDate() + 1); // weekend is Friday only; work week Sat-Thu
  }
  if (rule === "weekly") d.setDate(d.getDate() + 7);
  if (rule === "monthly") d.setMonth(d.getMonth() + 1);
  return toDateKey(d);
}

function priorityColor(p: TaskPriority): string {
  switch (p) {
    case "urgent":
      return colors.danger;
    case "high":
      return "#f59e0b";
    case "low":
      return colors.mutedDark;
    default:
      return colors.primary;
  }
}

function folderColorHex(hex: string | undefined) {
  return hex || colors.primary;
}

function taskProgressPct(t: StrideTask): { pct: number; done: number; total: number } {
  const p = calculateProgressDeep(t.subtasks || []);
  if (!p.total) return { pct: t.done ? 100 : 0, done: p.done, total: p.total };
  return { pct: p.pct, done: p.done, total: p.total };
}

function courseTreeForProgress(c: CourseDefinition): SubtaskNode[] {
  const out: SubtaskNode[] = [];
  for (const s of c.sessions || []) {
    if (Array.isArray(s.subtasks) && s.subtasks.length) out.push(...s.subtasks);
  }
  return out;
}

function courseProgress(c: CourseDefinition) {
  const tree = courseTreeForProgress(c);
  return calculateProgressDeep(tree);
}

function SubtaskTree({
  taskId,
  nodes,
  depth,
  onAddChild,
  onRemove,
  onMutate,
  disabled,
}: {
  taskId: string;
  nodes: SubtaskNode[];
  depth: number;
  onAddChild: (parentId: string | null) => void;
  onRemove: (subId: string) => void;
  onMutate: () => void;
  disabled?: boolean;
}) { useTheme();
  const tr = useT();
  const { toggleSubtask } = useTaskStore();
  return (
    <>
      {nodes.map((n) => (
        <View key={n.id} style={{ marginLeft: depth * 12, opacity: disabled ? 0.4 : 1 }}>
          <View style={styles.subRow}>
            <Pressable
              disabled={disabled}
              onPress={() => {
                if (disabled) return;
                void Haptics.selectionAsync();
                toggleSubtask(taskId, n.id);
                onMutate();
              }}
            >
              <LucideIcon name={n.done ? "check-square" : "square"} size={20} color={n.done ? colors.accent : colors.muted} />
            </Pressable>
            <Text style={[styles.subTitle, n.done && styles.subDone]}>{n.title}</Text>
            <Pressable onPress={() => { if (disabled) return; onAddChild(n.id); }} disabled={disabled} hitSlop={6}>
              <LucideIcon name="plus-circle" size={20} color={colors.secondary} />
            </Pressable>
            <Pressable
              disabled={disabled}
              onPress={() => {
                if (disabled) return;
                Alert.alert(tr("tkRemoveSub"), tr("tkRemoveSubQ"), [
                  { text: tr("hbCancel"), style: "cancel" },
                  {
                    text: tr("tkRemove"),
                    style: "destructive",
                    onPress: () => {
                      onRemove(n.id);
                      onMutate();
                    },
                  },
                ]);
              }}
              hitSlop={6}
            >
              <LucideIcon name="trash-2" size={18} color={colors.danger} />
            </Pressable>
          </View>
          {n.subtasks?.length ? (
            <SubtaskTree
              taskId={taskId}
              nodes={n.subtasks}
              depth={depth + 1}
              onAddChild={onAddChild}
              onRemove={onRemove}
              onMutate={onMutate}
              disabled={disabled}
            />
          ) : null}
        </View>
      ))}
    </>
  );
}

function PageNotebook({ pageId, colors, tr, lang }: { pageId: string; colors: any; tr: (k: any) => string; lang: string }) {
  const extras = useExtras();
  const books = (extras.folderPageNotebooks && typeof extras.folderPageNotebooks === "object" ? extras.folderPageNotebooks : {}) as Record<string, string>;
  const value = typeof books[pageId] === "string" ? books[pageId] : "";
  return (
    <TextInput
      value={value}
      onChangeText={(v) => patchExtras({ folderPageNotebooks: { ...((getExtras().folderPageNotebooks as Record<string, string>) || {}), [pageId]: v } })}
      placeholder={tr("pgNotebookPh")}
      placeholderTextColor={colors.muted}
      multiline
      textAlignVertical="top"
      style={{
        minHeight: 300,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border + "22",
        borderRadius: 16,
        padding: 20,
        color: colors.text,
        fontSize: 16,
        lineHeight: 26,
        textAlign: lang === "ar" ? "right" : "left",
      }}
    />
  );
}

export default function TasksScreen() { useTheme();
  const tr = useT();
  const accentC = useAccent();
  const router = useRouter();
  const folders = useStrideStore((s) => s.folders);
  const courseDefs = useStrideStore((s) => s.courseDefs);
  const folderPages = useStrideStore((s) => (s as any).folderPages as FolderPage[] | undefined) ?? [];
  const { habitDefs, habits, markHabitDone } = useHabitStore();
  const { tasks, setTasks, createTask, updateTask, deleteTask, addSubtask, removeSubtask } = useTaskStore();

  const [title, setTitle] = useState("");
  const [q, setQ] = useState("");
  const langCode = useLang();
  const [drag, setDrag] = useState<{ id: string; dy: number } | null>(null);
  const rowH = useRef<Record<string, number>>({});
  // Edge auto-scroll during drag-reorder: while the pointer is held near the top/bottom edge of the
  // list viewport, a timer scrolls the list and folds the scrolled distance into the dragged row's
  // offset, so a drop after scrolling lands on the row under the pointer. The timer always stops on
  // release/terminate (via onEnd) or when the pointer leaves the edge zone; offsets reconcile against
  // the real scroll position every tick, so no timer or drift can outlive the gesture.
  const listScrollRef = useRef<ScrollView | null>(null);
  const scrollYRef = useRef(0);
  const listViewHRef = useRef(0);
  const contentHRef = useRef(0);
  const autoRef = useRef<{ scrolled: number; timer: ReturnType<typeof setInterval> | null; dir: number }>({ scrolled: 0, timer: null, dir: 0 });
  const stopAutoScroll = () => {
    if (autoRef.current.timer) { clearInterval(autoRef.current.timer); autoRef.current.timer = null; }
    autoRef.current.dir = 0;
  };
  // A drag that ends by unmount (navigating away mid-gesture) never reaches onEnd; never leave the timer running.
  useEffect(() => () => stopAutoScroll(), []);
  const ensureAutoScroll = (dir: number) => {
    if (autoRef.current.timer && autoRef.current.dir === dir) return;
    stopAutoScroll();
    autoRef.current.dir = dir;
    autoRef.current.timer = setInterval(() => {
      const maxY = Math.max(0, contentHRef.current - listViewHRef.current);
      const next = Math.max(0, Math.min(maxY, scrollYRef.current + dir * 14));
      const actual = next - scrollYRef.current;
      if (!actual) { stopAutoScroll(); return; }
      autoRef.current.scrolled += actual;
      scrollYRef.current = next; // programmatic scrolls do not reliably fire onScroll on web
      (listScrollRef.current as any)?.scrollTo?.({ y: next, animated: false });
      setDrag((d) => (d ? { ...d, dy: d.dy + actual } : d));
    }, 50);
  };
  const [view, setView] = useState<"list" | "calendar" | "kanban" | "timeline">("list");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [pill, setPill] = useState<PillKey>("open");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeFolderPageId, setActiveFolderPageId] = useState<string>("builtin:tasks");
  const [newPageOpen, setNewPageOpen] = useState(false);
  const [newPageName, setNewPageName] = useState("");
  const [newPageType, setNewPageType] = useState<"tasks" | "courses" | "habits" | "notes">("tasks");
  const [newCourseInlineName, setNewCourseInlineName] = useState("");
  const [newHabitInlineName, setNewHabitInlineName] = useState("");
  const [fabOpen, setFabOpen] = useState(false);
  const [inlineSubfolderOpen, setInlineSubfolderOpen] = useState(false);
  const [inlineSubfolderName, setInlineSubfolderName] = useState("");
  const [iconPickerOpen, setIconPickerOpen] = useState(false);

  // Modal editor (keep existing full editor for parity)
  const [modalTask, setModalTask] = useState<StrideTask | null>(null);
  const modalOrigRef = useRef<StrideTask | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftNote, setDraftNote] = useState("");
  const [draftTags, setDraftTags] = useState("");
  const [draftStart, setDraftStart] = useState("");
  const [draftDue, setDraftDue] = useState("");
  const [draftPriority, setDraftPriority] = useState<TaskPriority>("medium");
  const [draftFolderId, setDraftFolderId] = useState<string | undefined>(undefined);
  const [draftPinned, setDraftPinned] = useState(false);
  const [draftRepeat, setDraftRepeat] = useState<string>("none");
  const [subParent, setSubParent] = useState<string | null>(null);
  const [subDraft, setSubDraft] = useState("");

  // Live view of the record open in the editor. A sync apply (or conflict adopt) can update or remove
  // it while the modal is open.
  const liveModalTask = useStrideStore((s) => (modalTask ? s.tasks.find((x) => x.id === modalTask.id) : undefined));
  const modalDeletedElsewhere = Boolean(modalTask) && !liveModalTask;

  // Refresh draft fields the user has not touched since opening, so the editor shows the latest values
  // after a sync apply; fields the user edited are left alone and surfaced by the notice at save time.
  useEffect(() => {
    const orig = modalOrigRef.current;
    if (!modalTask || !liveModalTask || !orig) return;
    const adv: StrideTask = { ...orig };
    if (modalTask.title === orig.title && liveModalTask.title !== orig.title) {
      setModalTask((m) => (m ? { ...m, title: liveModalTask.title } : m));
      adv.title = liveModalTask.title;
    }
    if (draftNote === (orig.note ?? "")) { setDraftNote(liveModalTask.note ?? ""); adv.note = liveModalTask.note; }
    if (draftTags === (orig.tags || []).join(", ")) { setDraftTags((liveModalTask.tags || []).join(", ")); adv.tags = liveModalTask.tags; }
    if (draftStart === (orig.startDate ?? "")) { setDraftStart(liveModalTask.startDate ?? ""); adv.startDate = liveModalTask.startDate; }
    if (draftDue === (orig.dueDate ?? "")) { setDraftDue(liveModalTask.dueDate ?? ""); adv.dueDate = liveModalTask.dueDate; }
    if (draftPriority === ((orig.priority as TaskPriority) || "medium")) { setDraftPriority((liveModalTask.priority as TaskPriority) || "medium"); adv.priority = liveModalTask.priority; }
    if (draftFolderId === orig.folderId) { setDraftFolderId(liveModalTask.folderId); adv.folderId = liveModalTask.folderId; }
    if (draftPinned === Boolean(orig.pinned)) { setDraftPinned(Boolean(liveModalTask.pinned)); adv.pinned = liveModalTask.pinned; }
    if (draftRepeat === ((orig.repeat as string) || "none")) { setDraftRepeat((liveModalTask.repeat as string) || "none"); adv.repeat = liveModalTask.repeat; }
    if ((modalTask as any).color === (orig as any).color) { setModalTask((m) => (m ? { ...m, color: (liveModalTask as any).color } as any : m)); (adv as any).color = (liveModalTask as any).color; }
    if ((modalTask as any).iconKey === (orig as any).iconKey) { setModalTask((m) => (m ? { ...m, iconKey: (liveModalTask as any).iconKey } as any : m)); (adv as any).iconKey = (liveModalTask as any).iconKey; }
    modalOrigRef.current = adv;
  }, [liveModalTask]);

  // Fields the user edited since open that also changed remotely since open: saving keeps the user's
  // edits, and the notice shows the latest values so that choice is informed.
  const modalRemoteChanged = useMemo(() => {
    const orig = modalOrigRef.current;
    if (!modalTask || !liveModalTask || !orig) return [] as string[];
    const out: string[] = [];
    if (modalTask.title !== orig.title && liveModalTask.title !== orig.title) out.push(`title (latest: "${liveModalTask.title}")`);
    if (draftNote !== (orig.note ?? "") && (liveModalTask.note ?? "") !== (orig.note ?? "")) out.push("note");
    if (draftTags !== (orig.tags || []).join(", ") && (liveModalTask.tags || []).join(", ") !== (orig.tags || []).join(", ")) out.push("tags");
    if (draftStart !== (orig.startDate ?? "") && (liveModalTask.startDate ?? "") !== (orig.startDate ?? "")) out.push(`start date (latest: ${liveModalTask.startDate})`);
    if (draftDue !== (orig.dueDate ?? "") && (liveModalTask.dueDate ?? "") !== (orig.dueDate ?? "")) out.push(`due date (latest: ${liveModalTask.dueDate})`);
    if (draftPriority !== ((orig.priority as TaskPriority) || "medium") && ((liveModalTask.priority as TaskPriority) || "medium") !== ((orig.priority as TaskPriority) || "medium")) out.push(`priority (latest: ${liveModalTask.priority || "medium"})`);
    if (draftFolderId !== orig.folderId && liveModalTask.folderId !== orig.folderId) out.push("folder");
    if (draftPinned !== Boolean(orig.pinned) && Boolean(liveModalTask.pinned) !== Boolean(orig.pinned)) out.push("pinned");
    if (draftRepeat !== ((orig.repeat as string) || "none") && ((liveModalTask.repeat as string) || "none") !== ((orig.repeat as string) || "none")) out.push(`repeat (latest: ${liveModalTask.repeat || "none"})`);
    return out;
  }, [modalTask, liveModalTask, draftNote, draftTags, draftStart, draftDue, draftPriority, draftFolderId, draftPinned, draftRepeat]);

  // Courses UI
  const [expandedCourses, setExpandedCourses] = useState<Set<string>>(new Set());
  const [activeCourseId, setActiveCourseId] = useState<string | null>(courseDefs[0]?.id ?? null);

  const today = toDateKey();
  const next7 = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  }, []);

  const openModal = (t: StrideTask) => {
    void Haptics.selectionAsync();
    setModalTask(t);
    modalOrigRef.current = t;
    setDraftTitle(t.title);
    setDraftNote(t.note ?? "");
    setDraftTags((t.tags || []).join(", "));
    setDraftStart(t.startDate ?? "");
    setDraftDue(t.dueDate ?? "");
    setDraftPriority((t.priority as TaskPriority) || "medium");
    setDraftFolderId(t.folderId);
    setDraftPinned(Boolean(t.pinned));
    setDraftRepeat((t.repeat as string) || "none");
    setSubParent(null);
    setSubDraft("");
  };

  const saveModal = () => {
    if (!modalTask) return;
    // Removed or replaced elsewhere while editing: never resurrect or overwrite silently.
    const cur = useStrideStore.getState().tasks.find((x) => x.id === modalTask.id);
    if (!cur) return;
    const orig = modalOrigRef.current;
    const tags = draftTags
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
    // Stale-save guard: a sync apply (e.g. adopting cloud data in the conflict modal) can update this
    // record while the editor is open. Write only fields the user actually changed since opening, so
    // remote edits to untouched fields are not silently reverted by the stale snapshot.
    const patch: Record<string, unknown> = {};
    const start = draftStart.trim() || undefined;
    const due = draftDue.trim() || undefined;
    if (!orig || modalTask.title !== orig.title) patch.title = modalTask.title;
    if (!orig || draftNote !== (orig.note ?? "")) patch.note = draftNote;
    if (!orig || tags.join(",") !== (orig.tags || []).join(",")) patch.tags = tags;
    if (!orig || start !== (orig.startDate ?? undefined)) patch.startDate = start;
    if (!orig || due !== (orig.dueDate ?? undefined)) patch.dueDate = due;
    if (!orig || draftPriority !== ((orig.priority as TaskPriority) || "medium")) patch.priority = draftPriority;
    if (!orig || draftFolderId !== orig.folderId) patch.folderId = draftFolderId;
    if (!orig || draftPinned !== Boolean(orig.pinned)) patch.pinned = draftPinned;
    if (!orig || draftRepeat !== ((orig.repeat as string) || "none")) patch.repeat = draftRepeat;
    if (!orig || (modalTask as any).color !== (orig as any).color) patch.color = (modalTask as any).color;
    if (!orig || (modalTask as any).iconKey !== (orig as any).iconKey) patch.iconKey = (modalTask as any).iconKey;
    if (Object.keys(patch).length > 0) updateTask(modalTask.id, patch as Partial<StrideTask>);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setModalTask(null);
  };

  const activeFolder = useMemo(() => {
    if (filter === "all" || filter === "open" || filter === "today" || filter === "next7" || filter === "inbox" || filter === "done" || filter === "summary") {
      return null;
    }
    if (String(filter).startsWith("tag:")) return null;
    return folders.find((f) => f.id === filter) || null;
  }, [filter, folders]);

  const folderViewPages = useMemo(() => {
    if (!activeFolder) return [];
    const builtins: FolderPage[] = [
      { id: "builtin:tasks", name: tr("tdTasks"), folderId: activeFolder.id, pageType: "tasks" },
      { id: "builtin:habits", name: tr("tdHabits"), folderId: activeFolder.id, pageType: "habits" },
      { id: "builtin:notes", name: tr("ntNotes"), folderId: activeFolder.id, pageType: "notes" },
    ];
    const custom = (folderPages || []).filter((p) => p.folderId === activeFolder.id);
    return [...builtins, ...custom];
  }, [activeFolder, folderPages]);

  const currentFolderPage = useMemo(
    () => folderViewPages.find((p) => p.id === activeFolderPageId) || folderViewPages[0] || null,
    [folderViewPages, activeFolderPageId]
  );
  const isCustomPage = Boolean(currentFolderPage && !String(currentFolderPage.id).startsWith("builtin:"));
  const childFolders = useMemo(() => {
    if (!activeFolder) return [];
    return folders.filter((f) => f.parentId === activeFolder.id);
  }, [folders, activeFolder]);

  const baseFiltered = useMemo(() => {
    // Trashed tasks (bulk Trash, or trashed on desktop) never show on mobile; restore them from desktop.
    let list = tasks.filter((t) => (t as any).status !== "trash");
    const needle = q.trim().toLowerCase();
    if (needle) list = list.filter((t) => t.title.toLowerCase().includes(needle) || (t.note || "").toLowerCase().includes(needle));

    if (String(filter).startsWith("tag:")) {
      const tag = String(filter).slice("tag:".length);
      list = list.filter((t) => (t.tags || []).includes(tag));
      return list;
    }

    if (filter === "open") list = list.filter((t) => !t.done && (t as any).status !== "wontdo");
    else if (filter === "done") list = list.filter((t) => t.done);
    else if (filter === "completed") list = list.filter((t) => t.done);
    else if (filter === "wontdo") list = list.filter((t) => (t as any).status === "wontdo");
    else if (filter === "today") list = list.filter((t) => !t.done && (t.dueDate === today || t.startDate === today));
    else if (filter === "next7") list = list.filter((t) => !t.done && (t.dueDate || "") >= today && (t.dueDate || "") <= next7);
    else if (filter === "inbox") list = list.filter((t) => (!t.folderId || t.folderId === "my_life") && !t.done);
    else if (filter === "custom:high_priority") list = list.filter((t) => !t.done && (t.priority === "high" || t.priority === "urgent"));
    else if (filter === "custom:no_date") list = list.filter((t) => !t.done && !t.dueDate);
    else if (filter === "custom:daily_focus") list = list.filter((t) => !t.done && (t.repeat === "daily" || t.repeat === "weekdays" || t.dueDate === today));
    else if (filter === "custom:repeating") list = list.filter((t) => !t.done && !!t.repeat && t.repeat !== "none");
    else if (filter === "custom:completed") list = list.filter((t) => t.done);
    else if (filter === "custom:today") list = list.filter((t) => !t.done && (t.dueDate === today || t.startDate === today));
    else if (filter === "custom:next7") list = list.filter((t) => !t.done && (t.dueDate || "") >= today && (t.dueDate || "") <= next7);
    else if (filter !== "all" && filter !== "summary") list = list.filter((t) => t.folderId === filter);

    return list;
  }, [tasks, q, filter, today, next7]);

  // For folder views, pills control sub-list filtering
  const folderScopedTasks = useMemo(() => {
    if (!activeFolder) return baseFiltered;
    let list = tasks.filter((t) => t.folderId === activeFolder.id && (t as any).status !== "trash");
    if (currentFolderPage?.pageType === "tasks") {
      const isBuiltinTasks = currentFolderPage.id === "builtin:tasks";
      list = list.filter((t) => (isBuiltinTasks ? !t.pageId : t.pageId === currentFolderPage.id));
    }
    const needle = q.trim().toLowerCase();
    if (needle) list = list.filter((t) => t.title.toLowerCase().includes(needle) || (t.note || "").toLowerCase().includes(needle));

    if (pill === "open") list = list.filter((t) => !t.done);
    else if (pill === "today") list = list.filter((t) => !t.done && (t.dueDate === today || t.startDate === today));
    else if (pill === "next7") list = list.filter((t) => !t.done && (t.dueDate || "") >= today && (t.dueDate || "") <= next7);

    return list;
  }, [activeFolder, tasks, q, pill, today, next7, currentFolderPage]);

  const add = () => {
    // Smart add-bar (same parser as desktop quick add): date, time, repeat, priority and #tags are read from the text.
    const parsed = parseAddBar(title, parseQuickAdd as any, today, { enabled: true });
    const base: any = buildTaskFromAdd(
      parsed,
      { newId: () => `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, today, nowMs: Date.now() },
      { folderId: activeFolder?.id ?? folders[0]?.id ?? "my_life", priority: "medium", dueDate: today }
    );
    if (!base) return;
    // Parsed repeat rule -> the stored `repeat` value. Only plain "every day/week/month" and weekdays map; other rules are not stored.
    const rr: any = parsed.repeatRule;
    if (rr && (rr.interval || 1) === 1) {
      if (rr.freq === "daily") base.repeat = "daily";
      else if (rr.freq === "monthly") base.repeat = "monthly";
      else if (rr.freq === "weekly") {
        const wd: number[] = Array.isArray(rr.byWeekday) ? [...rr.byWeekday].sort() : [];
        base.repeat = wd.length === 5 && wd.join(",") === "1,2,3,4,5" ? "weekdays" : wd.length <= 1 ? "weekly" : "none";
      }
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    createTask({
      ...base,
      // Desktop: a task created while a custom page (tasks or courses) is active belongs to that page.
      pageId: activeFolder && isCustomPage ? currentFolderPage?.id : undefined,
    });
    setTitle("");
  };

  // Calendar scoping matches desktop FolderView isolation: a custom page (any type, including
  // courses) shows only its own tasks; the builtin Tasks page shows the folder's page-less tasks.
  // The search box filters the calendar the same way it filters the list.
  const calTasks = (() => {
    let list = tasks.filter((t) => (t as any).status !== "trash");
    if (activeFolder) {
      list = list.filter((t) => t.folderId === activeFolder.id);
      if (currentFolderPage) {
        if (isCustomPage) list = list.filter((t) => t.pageId === currentFolderPage.id);
        else if (currentFolderPage.id === "builtin:tasks") list = list.filter((t) => !t.pageId);
      }
    }
    const calNeedle = q.trim().toLowerCase();
    if (calNeedle) list = list.filter((t) => t.title.toLowerCase().includes(calNeedle) || (t.note || "").toLowerCase().includes(calNeedle));
    return list;
  })();

  const addOnDay = (v: string, day: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    createTask({
      title: v,
      folderId: activeFolder?.id ?? folders[0]?.id ?? "my_life",
      // Desktop: a task created while a custom page (tasks or courses) is active belongs to that page.
      pageId: activeFolder && isCustomPage ? currentFolderPage?.id : undefined,
      priority: "medium",
      startDate: day,
      dueDate: day,
      tags: [],
      subtasks: [],
      done: false,
    });
  };

  // Mobile settings (device-local): week start and weekend drive the calendar.
  const [mset] = useMobileSettings();
  const weekStartDow = weekStartFromSetting(mset.datetime.weekStart);
  const weekendDays = mset.datetime.weekend;
  const addParse = useMemo(() => parseAddBar(title, parseQuickAdd as any, today, { enabled: true }), [title, today]);

  // Multi-select with bulk actions and undo (Z19 helpers).
  const [sel, setSel] = useState<SelState>(MOBILE_EMPTY_SELECTION);
  const [undoInfo, setUndoInfo] = useState<{ text: string; prev: any[]; ids: string[]; added?: string[] } | null>(null);
  const visibleIds = useMemo(
    () => ((activeFolder ? folderScopedTasks : baseFiltered) as StrideTask[]).map((x) => x.id),
    [activeFolder, folderScopedTasks, baseFiltered]
  );
  useEffect(() => {
    setSel((s) => (s.active ? mobilePruneSelection(s, tasks.map((x) => x.id)) : s));
  }, [tasks]);
  useEffect(() => {
    if (view !== "list") setSel(MOBILE_EMPTY_SELECTION);
  }, [view]);
  useEffect(() => {
    if (!undoInfo) return;
    const h = setTimeout(() => setUndoInfo(null), 8000);
    return () => clearTimeout(h);
  }, [undoInfo]);
  const runBulk = (label: string, fn: (list: any[], ids: string[]) => BulkResult<any>, copies: (cur: any[], ids: string[]) => any[] = () => []) => {
    const cur = useStrideStore.getState().tasks as any[];
    const ids = sel.ids.filter((id) => cur.some((x) => x.id === id));
    if (!ids.length) return;
    const r = fn(cur, ids);
    if (!r.changed.length) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const added = copies(cur, r.changed);
    setTasks((added.length ? [...added, ...r.tasks] : r.tasks) as any);
    setUndoInfo({ text: `${label}: ${r.changed.length}`, prev: r.previous, ids: r.changed, added: added.map((x: any) => x.id) });
  };
  // `previous` is the WHOLE list before the action: restore only the changed ids, and re-add removed ones.
  const undoBulk = () => {
    if (!undoInfo) return;
    const prevById = new Map<string, any>(undoInfo.prev.map((x: any) => [x.id, x]));
    const changed = new Set(undoInfo.ids);
    setTasks((cur: any[]) => {
      const drop = new Set(undoInfo.added || []);
      const out = (cur || []).filter((x) => !drop.has(x.id)).map((x) => (changed.has(x.id) && prevById.has(x.id) ? prevById.get(x.id) : x));
      const have = new Set(out.map((x) => x.id));
      for (const id of undoInfo.ids) if (!have.has(id) && prevById.has(id)) out.push(prevById.get(id));
      return out;
    });
    setUndoInfo(null);
  };
  const barFolders = folders.map((f) => ({ id: f.id, name: f.name }));

  const toggleDone = useCallback(
    (t: StrideTask) => {
      // Removed or replaced elsewhere while editing: never mutate or resurrect.
      if (!useStrideStore.getState().tasks.some((x) => x.id === t.id)) return;
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const willDone = !t.done;
      // Desktop semantics: completing a repeating task also adds a new open copy with the next due date.
      if (willDone && t.repeat && t.repeat !== "none") {
        const copy = {
          ...t,
          id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          dueDate: nextDateFromRepeat(t.dueDate, t.repeat),
          done: false,
          createdAt: Date.now(),
        } as StrideTask;
        (copy as any).status = "open";
        setTasks((prev) => [
          copy,
          ...prev.map((x) => (x.id === t.id ? { ...x, done: true, completedOn: today, completedAt: Date.now() } as StrideTask : x)),
        ]);
        return;
      }
      updateTask(t.id, { done: willDone, completedOn: willDone ? today : null });
    },
    [updateTask, setTasks, today]
  );

  const currentFilterLabel = useMemo(() => {
    if (activeFolder) return activeFolder.name;
    if (filter === "open") return tr("tkAllOpen");
    if (filter === "all") return tr("tkAllTasks");
    const ar0 = langCode === "ar";
    if (filter === "inbox") return ar0 ? "الوارد" : "Inbox";
    if (filter === "today") return ar0 ? "اليوم" : "Today";
    if (filter === "next7") return ar0 ? "٧ أيام قادمة" : "Next 7 Days";
    if (filter === "done") return ar0 ? "المكتملة" : "Completed";
    if (filter === "completed") return ar0 ? "المكتملة" : "Completed";
    if (filter === "wontdo") return ar0 ? "لن تُنفَّذ" : "Won't Do";
    if (filter === "summary") return ar0 ? "ملخص" : "Summary";
    if (String(filter).startsWith("custom:")) return tr(("ft_" + String(filter).slice("custom:".length)) as any) || String(filter).slice("custom:".length).replace("_", " ");
    if (String(filter).startsWith("tag:")) return `Tag: ${String(filter).slice("tag:".length)}`;
    return "Tasks";
  }, [filter, activeFolder, tr, langCode]);

  const subProgress = modalTask ? calculateProgressDeep(modalTask.subtasks || []) : { done: 0, total: 0, pct: 0 };

  const refreshModalTask = () => {
    if (!modalTask) return;
    const t = useStrideStore.getState().tasks.find((x) => x.id === modalTask.id);
    if (t) setModalTask(t);
  };

  // Task tree rendering
  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set());
  const toggleTaskExpand = (id: string) => {
    setExpandedTasks((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  // Same model as desktop: tasks carry a numeric `order`; ordered tasks come first, in that order.
  const byOrder = (list: StrideTask[]) => {
    const idx = new Map(list.map((t, i) => [t.id, i]));
    return [...list].sort((a: any, b: any) => {
      const ao = typeof a.order === "number", bo = typeof b.order === "number";
      if (ao && bo && a.order !== b.order) return a.order - b.order;
      if (ao !== bo) return ao ? -1 : 1;
      return (idx.get(a.id) ?? 0) - (idx.get(b.id) ?? 0);
    });
  };
  const targetIndex = (ids: string[], from: number, dy: number) => {
    // Swap rule: the dragged row's leading edge (its top) must cross the neighbor row's midpoint.
    // Going down, the next row's midpoint sits h(from) + h(next)/2 below the dragged row's original
    // top, so the dragged row's own height must seed the accumulator; going up, the previous row's
    // midpoint is h(prev)/2 above the dragged top, no offset. Omitting h(from) made downward drops
    // land one row too far.
    let i = from, acc = 0;
    const h = (k: number) => rowH.current[ids[k]] || 64;
    if (dy > 0) { acc = h(from); while (i < ids.length - 1 && dy > acc + h(i + 1) / 2) { acc += h(i + 1); i++; } }
    else while (i > 0 && -dy > acc + h(i - 1) / 2) { acc += h(i - 1); i--; }
    return i;
  };
  const commitReorder = (ids: string[], fromId: string, dy: number) => {
    const from = ids.indexOf(fromId);
    if (from < 0) return;
    const to = targetIndex(ids, from, dy);
    if (to === from) return;
    const nx = [...ids];
    const [m] = nx.splice(from, 1);
    nx.splice(to, 0, m);
    // Reorder inside the whole task list: visible tasks take the slots they already occupied, in their new
    // relative order, so hidden (filtered/searched/other-page) tasks keep their place and no order values collide.
    const full = byOrder(tasks);
    const vis = new Set(ids);
    const slots: number[] = [];
    full.forEach((t, i) => { if (vis.has(t.id)) slots.push(i); });
    const placed = [...full];
    slots.forEach((slot, k) => { placed[slot] = full.find((t) => t.id === nx[k]) as StrideTask; });
    const om = new Map(placed.map((t, i) => [t.id, i + 1]));
    setTasks((prev) => (prev || []).map((t) => (om.has(t.id) ? { ...t, order: om.get(t.id) } : t)));
  };

  const renderTaskTree = (items: any[], depth: number): React.ReactNode => {
    const rootIds = depth === 0 ? items.map((x: any) => x.id as string) : [];
    return items.map((t: any) => {
      const hasChildren = (t.subtasks || []).length > 0;
      const open = expandedTasks.has(t.id);
      const prog = taskProgressPct(t);
      const taskColor = t.color || colors.primary;

      return (
        <View
          key={t.id}
          onLayout={depth === 0 ? (e) => { rowH.current[t.id] = e.nativeEvent.layout.height; } : undefined}
          style={[styles.taskNodeContainer, drag && drag.id === t.id && { transform: [{ translateY: drag.dy }], zIndex: 10, opacity: 0.95, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.primary }]}
        >
          <Pressable
            onPress={() => (depth === 0 && sel.active ? setSel((s) => toggleSelected(s, t.id)) : openModal(t))}
            onLongPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              if (depth === 0 && sel.active) { setSel((s) => toggleSelected(s, t.id)); return; }
              Alert.alert(t.title, tr("qaQuick"), [
                ...(depth === 0 ? [{ text: langCode === "ar" ? "تحديد متعدد" : "Select multiple", onPress: () => setSel(enterSelection(t.id)) }] : []),
                { text: t.done ? tr("qaMarkOpen") : tr("qaMarkDone"), onPress: () => toggleDone(t) },
                {
                  text: tr("ntDelete"),
                  style: "destructive",
                  onPress: () => {
                    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                    deleteTask(t.id);
                  },
                },
                { text: tr("hbCancel"), style: "cancel" },
              ]);
            }}
            style={[
              styles.treeRow, 
              langCode === "ar"
                ? { flexDirection: "row-reverse" as const, paddingRight: space.lg + depth * 16, paddingLeft: space.lg }
                : { paddingLeft: space.lg + depth * 16 },
              t.pinned && styles.pinnedRow,
              depth === 0 && sel.active && sel.ids.includes(t.id) && { borderWidth: 1, borderColor: accentC, backgroundColor: colors.card },
            ]}
          >
            {hasChildren ? (
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  toggleTaskExpand(t.id);
                }}
                hitSlop={8}
                style={styles.treeArrowBtn}
              >
                <LucideIcon 
                  name={open ? "chevron-down" : "chevron-right"} 
                  size={14} 
                  color={colors.muted} 
                />
              </Pressable>
            ) : (
              <View style={styles.treeArrowSpacer} />
            )}

            <View style={[styles.taskIconWrapper, { backgroundColor: taskColor + "15" }]}>
               <LucideIcon 
                 name={t.iconKey || (hasChildren ? "folder" : "circle")} 
                 size={18} 
                 color={t.done ? colors.muted : taskColor} 
               />
            </View>

            <View style={{ flex: 1, ...(langCode === "ar" ? { marginRight: 12 } : { marginLeft: 12 }) }}>
              <View style={[styles.titleRow, langCode === "ar" && { flexDirection: "row-reverse" }]}>
                {t.pinned && <LucideIcon name="pin" size={10} color={colors.primary} style={{ marginRight: 4 }} />}
                <Text style={[styles.treeTitle, t.done && styles.rowDone, langCode === "ar" && { textAlign: "right" }]} numberOfLines={1}>
                  {t.title}
                </Text>
              </View>
              <View style={[styles.metaRow, langCode === "ar" && { flexDirection: "row-reverse" }]}>
                {prog.total > 0 && (
                   <View style={styles.miniProgContainer}>
                      <View style={[styles.miniProgBar, { width: `${prog.pct}%`, backgroundColor: taskColor }]} />
                   </View>
                )}
                <Text style={[styles.treeMeta, langCode === "ar" && { textAlign: "right" }]} numberOfLines={1}>
                  {prog.total > 0 ? `${prog.done}/${prog.total}` : t.done ? (langCode === "ar" ? "مكتملة" : "Completed") : (langCode === "ar" ? "مهمة" : "Task")}
                  {t.dueDate && ` • ${t.dueDate === today ? (langCode === "ar" ? "اليوم" : "Today") : t.dueDate}`}
                  {t.repeat && t.repeat !== "none" ? ` • ↻ ${tr(("rep_" + t.repeat) as any)}` : ""}
                </Text>
              </View>
            </View>

            <Pressable 
              onPress={(e) => {
                e.stopPropagation();
                toggleDone(t);
              }}
              style={[styles.taskCheck, t.done && { backgroundColor: colors.accent, borderColor: colors.accent }]}
            >
              {t.done && <LucideIcon name="check" size={12} color="#fff" strokeWidth={4} />}
            </Pressable>
            {depth === 0 && items.length > 1 && !sel.active ? (
              <DragHandle
                label={langCode === "ar" ? "اسحب لإعادة الترتيب" : "Drag to reorder"}
                onStart={() => { stopAutoScroll(); autoRef.current.scrolled = 0; setDrag({ id: t.id, dy: 0 }); }}
                onMove={(dy, moveY) => {
                  const k = rootIds.indexOf(t.id);
                  let up = 0, down = 0;
                  for (let j = 0; j < k; j++) up += rowH.current[rootIds[j]] || 64;
                  for (let j = k + 1; j < rootIds.length; j++) down += rowH.current[rootIds[j]] || 64;
                  const eff = dy + autoRef.current.scrolled;
                  const clamped = Math.max(-up, Math.min(down, eff));
                  autoRef.current.scrolled = clamped - dy;
                  setDrag({ id: t.id, dy: clamped });
                  const winH = Dimensions.get("window").height;
                  if (moveY > winH - 110) ensureAutoScroll(1);
                  else if (moveY < 150) ensureAutoScroll(-1);
                  else stopAutoScroll();
                }}
                onEnd={(dy) => {
                  stopAutoScroll();
                  const eff = dy + autoRef.current.scrolled;
                  autoRef.current.scrolled = 0;
                  setDrag(null);
                  commitReorder(rootIds, t.id, eff);
                }}
              />
            ) : null}
          </Pressable>

          {hasChildren && open ? (
            <View style={styles.childrenContainer}>
              {renderTaskTree(t.subtasks as any, depth + 1)}
            </View>
          ) : null}
        </View>
      );
    });
  };

  // Courses section
  const folderCourses = useMemo(() => {
    if (!activeFolder) return [];
    const list = (courseDefs || []).filter((c) => c.folderId === activeFolder.id);
    if (!currentFolderPage) return list;
    if (isCustomPage) return list.filter((c) => c.pageId === currentFolderPage.id);
    if (currentFolderPage?.pageType !== "courses") return list;
    return list.filter((c) => c.pageId === currentFolderPage.id);
  }, [courseDefs, activeFolder, currentFolderPage, isCustomPage]);

  const folderHabits = useMemo(() => {
    if (!activeFolder) return [];
    const list = (habitDefs || []).filter((h) => h.folderId === activeFolder.id && !h.archived);
    if (currentFolderPage?.pageType !== "habits") return list;
    if (currentFolderPage.id === "builtin:habits") return list.filter((h) => !h.pageId);
    return list.filter((h) => h.pageId === currentFolderPage.id);
  }, [habitDefs, activeFolder, currentFolderPage]);

  const coursesSummary = useMemo(() => {
    const list = folderCourses;
    let done = 0;
    let total = 0;
    for (const c of list) {
      const p = courseProgress(c);
      done += p.done;
      total += p.total;
    }
    const pct = total === 0 ? 0 : Math.round((done / total) * 100);
    return { done, total, pct };
  }, [folderCourses]);

  const toggleCourse = (id: string) => {
    setExpandedCourses((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  const addInlineCourse = () => {
    if (!activeFolder || currentFolderPage?.pageType !== "courses") return;
    const v = newCourseInlineName.trim();
    if (!v) return;
    const pageId = currentFolderPage.id === "builtin:courses" ? undefined : currentFolderPage.id;
    useStrideStore.setState((st) => {
      const id = `course_${Date.now()}`;
      return {
        courseDefs: [
          ...st.courseDefs,
          {
            id,
            name: v,
            folderId: activeFolder.id,
            pageId,
            color: "#8b5cf6",
            iconKey: "graduation-cap",
            locked: false,
            sessions: [{ name: tr("crSession1"), subtasks: [] }],
          },
        ],
        progress: { ...st.progress, [id]: 0 },
      };
    });
    setNewCourseInlineName("");
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const addInlineHabit = () => {
    if (!activeFolder || currentFolderPage?.pageType !== "habits") return;
    const v = newHabitInlineName.trim();
    if (!v) return;
    const pageId = currentFolderPage.id === "builtin:habits" ? undefined : currentFolderPage.id;
    useStrideStore.setState((st) => ({
      habitDefs: [
        ...st.habitDefs,
        {
          id: `habit_${Date.now()}`,
          nameEn: v,
          name: v,
          color: colors.accent,
          iconKey: "flame",
          folderId: activeFolder.id,
          pageId,
          archived: false,
        } as any,
      ],
    }) as any);
    setNewHabitInlineName("");
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  useEffect(() => {
    if (!activeFolder) return;
    setActiveFolderPageId("builtin:tasks");
    setInlineSubfolderOpen(false);
    setInlineSubfolderName("");
  }, [activeFolder?.id]);

  const addInlineSubfolder = () => {
    if (!activeFolder) return;
    const name = inlineSubfolderName.trim();
    if (!name) return;
    useStrideStore.setState((st) => ({
      folders: [
        ...st.folders,
        {
          id: `fld_${Date.now()}`,
          name,
          parentId: activeFolder.id,
          color: activeFolder.color || colors.primary,
        },
      ],
    }) as any);
    setInlineSubfolderName("");
    setInlineSubfolderOpen(false);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Calendar mode renders this header inside the calendar's own scroll (via the header prop) so
  // short viewports keep usable calendar height; list mode keeps it pinned.
  const headerBlock = (
    <>
      <LinearGradient colors={[colors.surface, colors.bg]} style={styles.hero}>
        <View style={styles.heroHeader}>
          <Text style={styles.heroTitle}>{currentFilterLabel}</Text>
          <Pressable onPress={() => setDrawerOpen(true)} style={styles.menuBtn} hitSlop={10}>
            <LucideIcon name="menu" size={28} color={colors.text} />
          </Pressable>
        </View>
        <Text style={styles.heroSub}>{tr("tkHeroSub")}</Text>
      </LinearGradient>

      {activeFolder ? (
        <View style={styles.activeFolderHeader}>
          <View style={[styles.folderDot, { backgroundColor: folderColorHex(activeFolder.color) }]} />
          <Text style={styles.activeFolderName} numberOfLines={1}>
            {activeFolder.name}
          </Text>
          <Pressable
            onPress={() => {
              setInlineSubfolderOpen((v) => !v);
              setInlineSubfolderName("");
            }}
            hitSlop={10}
          >
            <LucideIcon name="plus" size={18} color={colors.muted} />
          </Pressable>
        </View>
      ) : null}

      {activeFolder ? (
        <View style={styles.folderBoard}>
          {inlineSubfolderOpen ? (
            <View style={styles.compose}>
              <TextInput
                value={inlineSubfolderName}
                onChangeText={setInlineSubfolderName}
                placeholder={tr("tkNewSubfolder")}
                placeholderTextColor={colors.muted}
                style={styles.input}
                onSubmitEditing={addInlineSubfolder}
              />
              <Pressable onPress={addInlineSubfolder} style={styles.addBtn}>
                <LinearGradient colors={[colors.primary, colors.secondary]} style={styles.addGrad}>
                  <LucideIcon name="check" size={20} color="#fff" />
                </LinearGradient>
              </Pressable>
            </View>
          ) : null}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.lg }}>
            {childFolders.map((f) => (
              <Pressable
                key={f.id}
                onPress={() => {
                  setFilter(f.id);
                  setPill("open");
                }}
                style={styles.folderCard}
              >
                <View style={[styles.folderDot, { backgroundColor: f.color || colors.primary }]} />
                <Text style={styles.folderCardName} numberOfLines={1}>
                  {f.name}
                </Text>
                <Text style={styles.folderCardSub}>{tr("pgFolderLbl")}</Text>
              </Pressable>
            ))}

            {folderViewPages.map((p) => {
              const on = currentFolderPage?.id === p.id;
              return (
                <Pressable key={p.id} onPress={() => setActiveFolderPageId(p.id)} style={[styles.folderCard, on && styles.folderCardOn]}>
                  <LucideIcon
                    name={p.pageType === "habits" ? "flame" : (p.pageType === "notes" || p.pageType === "notebook") ? "file-text" : "list"}
                    size={16}
                    color={on ? colors.text : colors.muted}
                  />
                  <Text style={styles.folderCardName} numberOfLines={1}>
                    {p.name}
                  </Text>
                  <Text style={styles.folderCardSub}>{tr("pgPageLbl")}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {activeFolder ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pills} contentContainerStyle={{ paddingHorizontal: space.lg }}>
          {([
            { id: "open", label: langCode === "ar" ? "المفتوحة" : "Open" },
            { id: "today", label: langCode === "ar" ? "اليوم" : "Today" },
            { id: "next7", label: langCode === "ar" ? "٧ أيام قادمة" : "Next 7 Days" },
          ] as const).map((p) => {
            const on = pill === p.id;
            return (
              <Pressable key={p.id} onPress={() => setPill(p.id)} style={[styles.pill, on && styles.pillOn]}>
                <Text style={[styles.pillTxt, on && styles.pillTxtOn]}>{p.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {activeFolder ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pills} contentContainerStyle={{ paddingHorizontal: space.lg }}>
          {folderViewPages.map((p) => {
            const on = currentFolderPage?.id === p.id;
            return (
              <Pressable
                key={p.id}
                onPress={() => setActiveFolderPageId(p.id)}
                onLongPress={() => {
                  if (String(p.id).startsWith("builtin:")) return;
                  Alert.alert(p.name, tr("pgOptions"), [
                    {
                      text: tr("pgRename"),
                      onPress: () =>
                        Alert.prompt?.(tr("pgRenameTitle"), "", [
                          { text: tr("hbCancel"), style: "cancel" },
                          {
                            text: tr("hbSave"),
                            onPress: (v?: string) => {
                              const nm = String(v || "").trim();
                              if (!nm) return;
                              useStrideStore.setState((st) => ({
                                folderPages: ((st as any).folderPages || []).map((x: FolderPage) => (x.id === p.id ? { ...x, name: nm } : x)),
                              }) as any);
                            },
                          },
                        ]),
                    },
                    {
                      text: tr("ntDelete"),
                      style: "destructive",
                      onPress: () =>
                        useStrideStore.setState((st) => ({
                          folderPages: ((st as any).folderPages || []).filter((x: FolderPage) => x.id !== p.id),
                          tasks: st.tasks.map((t) => (t.pageId === p.id ? { ...t, pageId: undefined } : t)),
                          courseDefs: st.courseDefs.map((c) => (c.pageId === p.id ? { ...c, pageId: undefined } : c)),
                          habitDefs: st.habitDefs.map((h) => ((h as any).pageId === p.id ? ({ ...h, pageId: undefined } as any) : h)),
                        }) as any),
                    },
                    { text: tr("hbCancel"), style: "cancel" },
                  ]);
                }}
                style={[styles.pill, on && styles.pillOn]}
              >
                <Text style={[styles.pillTxt, on && styles.pillTxtOn]}>{p.name}</Text>
              </Pressable>
            );
          })}
          <Pressable onPress={() => setNewPageOpen(true)} style={styles.pill}>
            <LucideIcon name="plus" size={14} color={colors.muted} />
          </Pressable>
        </ScrollView>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pills} contentContainerStyle={{ paddingHorizontal: space.lg }}>
          {([
            { id: "list", label: langCode === "ar" ? "قائمة" : "List" },
            { id: "calendar", label: langCode === "ar" ? "تقويم" : "Calendar" },
            { id: "kanban", label: langCode === "ar" ? "لوحة" : "Kanban" },
            { id: "timeline", label: langCode === "ar" ? "جدول زمني" : "Timeline" },
          ] as const).map((v) => (
            <Pressable key={v.id} accessibilityRole="button" accessibilityLabel={v.label} onPress={() => setView(v.id)} style={[styles.pill, view === v.id && styles.pillOn]}>
              <Text style={[styles.pillTxt, view === v.id && styles.pillTxtOn]}>{v.label}</Text>
            </Pressable>
          ))}
      </ScrollView>
    </>
  );

  return (
    <View style={styles.screen}>
      {view === "list" ? headerBlock : null}

      {view === "list" && (!activeFolder || (currentFolderPage?.pageType === "tasks" && !isCustomPage)) ? (
        <>
        <View style={styles.compose}>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder={tr("tkAddTask")}
            placeholderTextColor={colors.muted}
            style={styles.input}
            onSubmitEditing={add}
          />
          <Pressable onPress={add} style={styles.addBtn}>
            <LinearGradient colors={[colors.primary, colors.secondary]} style={styles.addGrad}>
              <LucideIcon name="plus" size={22} color="#fff" />
            </LinearGradient>
          </Pressable>
        </View>
        {addParse.smart && addParse.matches.length ? (
          <Text style={[{ paddingHorizontal: space.lg, paddingBottom: 4, color: colors.muted, fontSize: 12 }, langCode === "ar" && { textAlign: "right" }]} numberOfLines={2}>
            {highlightSegments(title, addParse.matches).map((seg, k) => (
              <Text key={k} style={seg.kind ? { color: accentC, fontFamily: fontFamily.bold } : undefined}>{seg.text}</Text>
            ))}
          </Text>
        ) : null}
        </>
      ) : null}

      {view === "list" ? (
      <TextInput
          value={q}
          onChangeText={setQ}
          placeholder={tr("tkSearch")}
        placeholderTextColor={colors.muted}
        style={styles.search}
      />
      ) : null}

      {view === "calendar" ? (
        <SpanCalendar
          tasks={calTasks}
          ar={langCode === "ar"}
          accent={accentC}
          today={today}
          weekStart={weekStartDow}
          weekend={weekendDays}
          onOpen={openModal}
          onToggle={toggleDone}
          onAddOnDay={addOnDay}
          header={headerBlock}
        />
      ) : view === "kanban" ? (
        <TaskKanban
          tasks={calTasks}
          ar={langCode === "ar"}
          accent={accentC}
          onOpen={openModal}
          onMove={(t, col) => {
            const p = kanbanMovePatch(col, { today, nowMs: Date.now() });
            if (p) updateTask(t.id, p as any);
          }}
          header={headerBlock}
        />
      ) : view === "timeline" ? (
        <TaskTimeline
          tasks={calTasks}
          ar={langCode === "ar"}
          accent={accentC}
          today={today}
          nowMs={Date.now()}
          onOpen={openModal}
          header={headerBlock}
        />
      ) : (
      <ScrollView
        ref={listScrollRef as any}
        contentContainerStyle={styles.listPad}
        showsVerticalScrollIndicator={false}
        onScroll={(e) => { scrollYRef.current = e.nativeEvent.contentOffset.y; }}
        scrollEventThrottle={32}
        onLayout={(e) => { listViewHRef.current = e.nativeEvent.layout.height; }}
        onContentSizeChange={(_w, h) => { contentHRef.current = h; }}
      >
        {activeFolder && currentFolderPage?.pageType === "courses" ? (
          <>
            <View style={styles.compose}>
              <TextInput
                value={newCourseInlineName}
                onChangeText={setNewCourseInlineName}
                placeholder={tr("tkAddCourse")}
                placeholderTextColor={colors.muted}
                style={styles.input}
                onSubmitEditing={addInlineCourse}
              />
              <Pressable onPress={addInlineCourse} style={styles.addBtn}>
                <LinearGradient colors={[colors.primary, colors.secondary]} style={styles.addGrad}>
                  <LucideIcon name="plus" size={22} color="#fff" />
                </LinearGradient>
              </Pressable>
            </View>

            <View style={styles.courseSummary}>
              <View style={{ flex: 1 }}>
                <Text style={styles.courseSummaryTitle}>{tr("crProgress")}</Text>
                <Text style={styles.courseSummaryMeta}>
                  {coursesSummary.pct}% • {coursesSummary.done}/{coursesSummary.total} {tr("crTasksWord")}
                </Text>
              </View>
              <CircularProgress size={44} progress={coursesSummary.pct} color={colors.primary} strokeWidth={4} />
            </View>

            {folderCourses.length ? (
              folderCourses.map((c) => {
                const p = courseProgress(c);
                const open = expandedCourses.has(c.id);
                const isCurrent = activeCourseId === c.id;
                return (
                  <View key={c.id} style={styles.courseCard}>
                    <Pressable
                      onPress={() => {
                        void Haptics.selectionAsync();
                        setActiveCourseId(c.id);
                        toggleCourse(c.id);
                      }}
                      style={styles.courseRow}
                    >
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          toggleCourse(c.id);
                        }}
                        hitSlop={8}
                        style={styles.treeArrowBtn}
                      >
                        <LucideIcon 
                          name={open ? "chevron-down" : "chevron-right"} 
                          size={14} 
                          color={colors.muted} 
                        />
                      </Pressable>
                      <CircularProgress size={30} progress={p.pct} color={colors.accent} strokeWidth={3} />
                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <Text style={styles.courseName} numberOfLines={1}>
                          {c.name}
                        </Text>
                        <Text style={styles.courseMeta}>
                          {p.pct}% • {p.done}/{p.total}
                        </Text>
                      </View>
                      {isCurrent ? (
                        <View style={styles.currentBadge}>
                            <LucideIcon 
                              name={open ? "chevron-down" : "chevron-right"} 
                              size={14} 
                              color={colors.muted} 
                            />
                        </View>
                      ) : null}
                    </Pressable>

                    {open ? (
                      <View style={{ marginTop: 8 }}>
                        {(c.sessions || []).map((s, idx) => (
                          <View key={`${c.id}_${idx}`} style={styles.courseSessionRow}>
                            <LucideIcon name="bookmark" size={16} color={colors.muted} style={{ marginRight: 8 }} />
                            <Text style={styles.courseSessionTxt} numberOfLines={1}>
                              {s.name}
                            </Text>
                          </View>
                        ))}
                      </View>
                    ) : null}
                  </View>
                );
              })
            ) : (
              <View style={styles.empty}>
                <LucideIcon name="graduation-cap" size={40} color={colors.muted} />
                <Text style={styles.emptyTitle}>{tr("crNoneFolder")}</Text>
              </View>
            )}
          </>
        ) : activeFolder && currentFolderPage?.pageType === "habits" ? (
          <>
            <View style={styles.compose}>
              <TextInput
                value={newHabitInlineName}
                onChangeText={setNewHabitInlineName}
                placeholder={tr("tkAddHabitPh")}
                placeholderTextColor={colors.muted}
                style={styles.input}
                onSubmitEditing={addInlineHabit}
              />
              <Pressable onPress={addInlineHabit} style={styles.addBtn}>
                <LinearGradient colors={[colors.primary, colors.secondary]} style={styles.addGrad}>
                  <LucideIcon name="plus" size={22} color="#fff" />
                </LinearGradient>
              </Pressable>
            </View>

            {folderHabits.length ? (
              folderHabits.map((h) => {
                const done = habitDoneAt(habits, h.id, today);
                return (
                  <View key={h.id} style={styles.courseCard}>
                    <Pressable
                      onPress={() => markHabitDone(h.id, today, !done)}
                      style={[styles.courseRow, { justifyContent: "space-between" }]}
                    >
                      <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
                        <LucideIcon name={h.iconKey || "flame"} size={18} color={colors.accent} />
                        <Text style={[styles.courseName, { marginLeft: 10 }]} numberOfLines={1}>
                          {h.nameEn || h.name || tr("hbSingular")}
                        </Text>
                      </View>
                      <LucideIcon name={done ? "check-circle" : "circle"} size={18} color={done ? colors.accent : colors.muted} />
                    </Pressable>
                  </View>
                );
              })
            ) : (
              <View style={styles.empty}>
                <LucideIcon name="flame" size={40} color={colors.muted} />
                <Text style={styles.emptyTitle}>{tr("pgNoHabits")}</Text>
              </View>
            )}
          </>
        ) : activeFolder && (currentFolderPage?.pageType === "notes" || currentFolderPage?.pageType === "notebook") ? (
          <View style={{ flex: 1, gap: 12 }}>
            <PageNotebook pageId={currentFolderPage.id} colors={colors} tr={tr} lang={langCode} />
            <Pressable onPress={() => router.push("/notes")} style={styles.secondaryBtn}>
              <Text style={styles.secondaryTxt}>{tr("pgOpenNotes")}</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {(() => {
              const listToShow = byOrder(activeFolder ? folderScopedTasks : baseFiltered);
              const pageCourses = isCustomPage ? folderCourses : [];
              if (!listToShow.length) {
                if (pageCourses.length) {
                  return pageCourses.map((c) => {
                    const p = courseProgress(c);
                    const open = expandedCourses.has(c.id);
                    return (
                      <View key={c.id} style={styles.courseCard}>
                        <Pressable
                          onPress={() => {
                            void Haptics.selectionAsync();
                            setActiveCourseId(c.id);
                            toggleCourse(c.id);
                          }}
                          style={styles.courseRow}
                        >
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation();
                              toggleCourse(c.id);
                            }}
                            hitSlop={8}
                            style={styles.treeArrowBtn}
                          >
                            <LucideIcon 
                          name={open ? "chevron-down" : "chevron-right"} 
                          size={14} 
                          color={colors.muted} 
                        />
                          </Pressable>
                          <CircularProgress size={30} progress={p.pct} color={colors.accent} strokeWidth={3} />
                          <View style={{ flex: 1, marginLeft: 10 }}>
                            <Text style={styles.courseName} numberOfLines={1}>
                              {c.name}
                            </Text>
                            <Text style={styles.courseMeta}>
                              {p.pct}% • {p.done}/{p.total}
                            </Text>
                          </View>
                        </Pressable>
                      </View>
                    );
                  });
                }
                return (
                  <View style={styles.empty}>
                    <LucideIcon name="clipboard-list" size={40} color={colors.muted} />
                    <Text style={styles.emptyTitle}>{tr("tkNothing")}</Text>
                  </View>
                );
              }
              return (
                <>
                  {pageCourses.map((c) => {
                    const p = courseProgress(c);
                    const open = expandedCourses.has(c.id);
                    return (
                      <View key={c.id} style={styles.courseCard}>
                        <Pressable
                          onPress={() => {
                            void Haptics.selectionAsync();
                            setActiveCourseId(c.id);
                            toggleCourse(c.id);
                          }}
                          style={styles.courseRow}
                        >
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation();
                              toggleCourse(c.id);
                            }}
                            hitSlop={8}
                            style={styles.treeArrowBtn}
                          >
                            <LucideIcon 
                          name={open ? "chevron-down" : "chevron-right"} 
                          size={14} 
                          color={colors.muted} 
                        />
                          </Pressable>
                          <CircularProgress size={30} progress={p.pct} color={colors.accent} strokeWidth={3} />
                          <View style={{ flex: 1, marginLeft: 10 }}>
                            <Text style={styles.courseName} numberOfLines={1}>
                              {c.name}
                            </Text>
                            <Text style={styles.courseMeta}>
                              {p.pct}% • {p.done}/{p.total}
                            </Text>
                          </View>
                        </Pressable>
                      </View>
                    );
                  })}
                  {renderTaskTree(listToShow, 0)}
                </>
              );
            })()}
          </>
        )}

        <View style={{ height: 28 }} />
      </ScrollView>
      )}

      {sel.active && view === "list" ? (
        <SelectionBar
          ar={langCode === "ar"}
          accent={accentC}
          count={sel.ids.length}
          allSelected={allSelected(sel, visibleIds)}
          folders={barFolders}
          onSelectAll={() => setSel((s) => (allSelected(s, visibleIds) ? { ...s, ids: [], active: false, anchor: null } : mobileSelectAll(visibleIds)))}
          onInvert={() => setSel((s) => invertSelection(s, visibleIds))}
          onExit={() => setSel(MOBILE_EMPTY_SELECTION)}
          onComplete={() =>
            runBulk(
              langCode === "ar" ? "إكمال" : "Completed",
              (l, ids) => bulkComplete(l, ids, { today, nowMs: Date.now() }),
              // Same rule as toggleDone: completing a repeating open task also adds a new open copy with the next due date. Reopening adds nothing.
              (cur, changedIds) => {
                const out: any[] = [];
                for (const id of changedIds) {
                  const o = cur.find((x) => x.id === id);
                  if (o && !o.done && o.repeat && o.repeat !== "none") {
                    out.push({ ...o, id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, dueDate: nextDateFromRepeat(o.dueDate, o.repeat), done: false, status: "open", completedOn: null, completedAt: null, createdAt: Date.now() });
                  }
                }
                return out;
              }
            )
          }
          onTrash={() => runBulk(langCode === "ar" ? "إلى السلة" : "Trashed", (l, ids) => bulkTrash(l, ids))}
          onDelete={() =>
            Alert.alert(langCode === "ar" ? "حذف المحدد؟" : "Delete selected?", langCode === "ar" ? "يمكنك التراجع بعد الحذف." : "You can undo right after.", [
              { text: tr("hbCancel"), style: "cancel" },
              { text: tr("ntDelete"), style: "destructive", onPress: () => runBulk(langCode === "ar" ? "حذف" : "Deleted", (l, ids) => bulkDelete(l, ids)) },
            ])
          }
          onPriority={(pr) => runBulk(langCode === "ar" ? "الأولوية" : "Priority", (l, ids) => bulkSetPriority(l, ids, pr))}
          onTag={(tag) => runBulk(langCode === "ar" ? "وسم" : "Tag", (l, ids) => bulkToggleTag(l, ids, tag))}
          onMove={(folderId) => runBulk(langCode === "ar" ? "نقل" : "Moved", (l, ids) => bulkMove(l, ids, { folderId, pageId: null }))}
          undoText={undoInfo?.text ?? null}
          onUndo={undoBulk}
        />
      ) : undoInfo ? (
        <Pressable onPress={undoBulk} accessibilityRole="button" style={{ flexDirection: langCode === "ar" ? "row-reverse" : "row", justifyContent: "space-between", padding: space.md, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border }}>
          <Text style={{ color: colors.muted, fontFamily: fontFamily.regular }}>{undoInfo.text}</Text>
          <Text style={{ color: accentC, fontFamily: fontFamily.bold }}>{langCode === "ar" ? "تراجع" : "Undo"}</Text>
        </Pressable>
      ) : null}

      {/* Task detail modal (kept) */}
      <Modal visible={modalTask !== null} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setModalTask(null)} />
          <View style={styles.modalBox}>
            <View style={styles.sheetHandle} />
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <TextInput
                style={styles.modalTitle}
                value={modalTask?.title}
                onChangeText={(t) => setModalTask({ ...modalTask!, title: t })}
                placeholder={tr("tkTitle")}
                placeholderTextColor={colors.muted}
              />

              <View style={styles.editorActionRow}>
                <Pressable 
                  onPress={() => setIconPickerOpen(true)} 
                  style={styles.editorIconBtn}
                >
                  <LucideIcon 
                    name={((modalTask as any)?.iconKey as string) || "check-square"} 
                    size={20} 
                    color={(modalTask as any)?.color || colors.primary} 
                  />
                </Pressable>
                
                <View style={styles.editorSwatches}>
                  {NOTE_COLORS.filter(c => c !== 'transparent').slice(0, 6).map(c => (
                    <Pressable
                      key={c}
                      onPress={() => {
                        setModalTask({ ...modalTask!, color: c } as any);
                        void Haptics.selectionAsync();
                      }}
                      style={[
                        styles.editorSwatch, 
                        { backgroundColor: c },
                        (modalTask as any)?.color === c && styles.editorSwatchOn
                      ]}
                    />
                  ))}
                </View>
              </View>

              <Text style={styles.progressLbl}>
                {tr("tkSubtasks")} {subProgress.done}/{subProgress.total} ({subProgress.pct}%)
              </Text>
              <TextInput
                style={[styles.sheetInp, styles.sheetMulti]}
                value={draftNote}
                onChangeText={setDraftNote}
                placeholder={tr("tkDesc")}
                multiline
              />
              <Text style={styles.lbl}>{tr("tkTags")}</Text>
              <TextInput style={styles.sheetInp} value={draftTags} onChangeText={setDraftTags} placeholder={tr("tkTagsPh")} />
              <Text style={styles.lbl}>{tr("tkDates")}</Text>
              <TextInput style={styles.sheetInp} value={draftStart} onChangeText={setDraftStart} placeholder={tr("tkStartPh")} />
              <TextInput style={styles.sheetInp} value={draftDue} onChangeText={setDraftDue} placeholder={tr("tkDuePh")} />
              <Text style={styles.lbl}>{tr("tkFolder")}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.folderStrip}>
                <Pressable
                  onPress={() => setDraftFolderId(undefined)}
                  style={[styles.folderChip, !draftFolderId && styles.folderChipOn]}
                >
                  <Text style={styles.folderChipTxt}>{tr("tkNone")}</Text>
                </Pressable>
                {folders.map((f) => (
                  <Pressable
                    key={f.id}
                    onPress={() => setDraftFolderId(f.id)}
                    style={[styles.folderChip, draftFolderId === f.id && styles.folderChipOn]}
                  >
                    <Text style={styles.folderChipTxt} numberOfLines={1}>
                      {f.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
              <Text style={styles.lbl}>{tr("tkPriority")}</Text>
              <View style={styles.prioRow}>
                {PRIORITIES.map((p) => (
                  <Pressable
                    key={p}
                    onPress={() => setDraftPriority(p)}
                    style={[styles.prioChip, draftPriority === p && { borderColor: priorityColor(p) }]}
                  >
                    <Text style={[styles.prioChipTxt, draftPriority === p && { color: priorityColor(p) }]}>{({ low: tr("prioLow"), medium: tr("prioMed"), high: tr("prioHigh"), urgent: tr("prioUrgent") } as Record<string, string>)[String(p)] ?? p}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={styles.lbl}>{tr("tkRepeat")}</Text>
              <View style={styles.prioRow}>
                {REPEATS.map((r) => (
                  <Pressable
                    key={r}
                    onPress={() => setDraftRepeat(r)}
                    style={[styles.prioChip, draftRepeat === r && { borderColor: accentC }]}
                  >
                    <Text style={[styles.prioChipTxt, draftRepeat === r && { color: accentC }]}>{tr(("rep_" + r) as any)}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.pinRow}>
                <Text style={styles.lbl}>{tr("tkPinned")}</Text>
                <Switch value={draftPinned} onValueChange={setDraftPinned} trackColor={{ false: colors.border, true: accentC }} thumbColor={colors.text} {...({ activeThumbColor: "#ffffff" } as any)} />
              </View>

              <Text style={styles.lbl}>{tr("tkSubtasks")} {subParent ? tr("tkUnderChild") : tr("tkRootLevel")}</Text>
              {modalTask ? (
                <SubtaskTree
                  taskId={modalTask.id}
                  nodes={modalTask.subtasks || []}
                  depth={0}
                  disabled={modalDeletedElsewhere}
                  onAddChild={(pid) => {
                    setSubParent(pid);
                    void Haptics.selectionAsync();
                  }}
                  onRemove={(sid) => {
                    if (modalTask) removeSubtask(modalTask.id, sid);
                  }}
                  onMutate={refreshModalTask}
                />
              ) : null}
              <View style={styles.addSubRow}>
                <TextInput
                  style={styles.addSubInp}
                  placeholder={subParent ? tr("tkNewUnderSub") : tr("tkNewRootSub")}
                  placeholderTextColor={colors.muted}
                  value={subDraft}
                  onChangeText={setSubDraft}
                  editable={!modalDeletedElsewhere}
                />
                <Pressable
                  disabled={modalDeletedElsewhere}
                  onPress={() => {
                    if (modalDeletedElsewhere) return;
                    const v = subDraft.trim();
                    if (!v || !modalTask) return;
                    addSubtask(modalTask.id, v, subParent);
                    setSubDraft("");
                    setSubParent(null);
                    refreshModalTask();
                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  style={[styles.addSubBtn, modalDeletedElsewhere && { opacity: 0.4 }]}
                >
                  <Text style={styles.addSubBtnTxt}>{tr("tkAddBtn")}</Text>
                </Pressable>
              </View>
              <Pressable
                onPress={() => {
                  setSubParent(null);
                  void Haptics.selectionAsync();
                }}
                style={styles.clearParent}
              >
                <Text style={styles.clearParentTxt}>{tr("tkClearParent")}</Text>
              </Pressable>

              {modalDeletedElsewhere ? (
                <Text style={styles.remoteWarn}>
                  {tr("tkDeletedElsewhere")}
                </Text>
              ) : modalRemoteChanged.length > 0 ? (
                <Text style={styles.remoteWarn}>
                  {tr("tkChangedElsewhere")} {modalRemoteChanged.join("; ")}. {tr("tkSaveKeepsEdits")}
                </Text>
              ) : null}

              <Pressable onPress={saveModal} disabled={modalDeletedElsewhere} style={[styles.saveBtn, modalDeletedElsewhere && { opacity: 0.4 }]}>
                <LinearGradient colors={[colors.primary, "#4f46e5"]} style={styles.saveGrad}>
                  <Text style={styles.saveTxt}>{tr("tkSave")}</Text>
                </LinearGradient>
              </Pressable>

              <Pressable
                disabled={modalDeletedElsewhere}
                onPress={() => {
                  if (modalDeletedElsewhere) return;
                  if (modalTask) toggleDone(modalTask);
                  const fresh = modalTask ? useStrideStore.getState().tasks.find((t) => t.id === modalTask.id) : null;
                  if (fresh) setModalTask(fresh);
                }}
                style={[styles.secondaryBtn, modalDeletedElsewhere && { opacity: 0.4 }]}
              >
                <Text style={styles.secondaryTxt}>{tr("tkToggle")}</Text>
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <IconPickerSheet
        visible={iconPickerOpen}
        current={((modalTask as any)?.iconKey as string) || "check-square"}
        onClose={() => setIconPickerOpen(false)}
        onSelect={(icon) => {
          if (modalTask) setModalTask({ ...modalTask, iconKey: icon } as any);
          setIconPickerOpen(false);
        }}
      />

      <Modal visible={newPageOpen} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setNewPageOpen(false)} />
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>{tr("pgNew")}</Text>
            <TextInput
              style={styles.sheetInp}
              value={newPageName}
              onChangeText={setNewPageName}
              placeholder={tr("tkPageName")}
              placeholderTextColor={colors.muted}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.folderStrip}>
              {(["tasks", "habits", "notes"] as const).map((tp) => (
                <Pressable key={tp} onPress={() => setNewPageType(tp)} style={[styles.folderChip, newPageType === tp && styles.folderChipOn]}>
                  <Text style={styles.folderChipTxt}>{tp === "tasks" ? tr("tdTasks") : tp === "habits" ? tr("tdHabits") : tr("ntNotes")}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Pressable
              onPress={() => {
                if (!activeFolder) return;
                const name = newPageName.trim();
                if (!name) return;
                const page: FolderPage = {
                  id: `page_${Date.now()}`,
                  name,
                  folderId: activeFolder.id,
                  pageType: newPageType,
                };
                useStrideStore.setState((st) => ({
                  folderPages: [...(((st as any).folderPages || []) as FolderPage[]), page],
                }) as any);
                setActiveFolderPageId(page.id);
                setNewPageName("");
                setNewPageType("tasks");
                setNewPageOpen(false);
              }}
              style={styles.saveBtn}
            >
              <LinearGradient colors={[colors.primary, "#4f46e5"]} style={styles.saveGrad}>
                <Text style={styles.saveTxt}>{tr("pgCreate")}</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* In calendar mode the calendar's own selected-day add replaces the FAB, which would otherwise cover interactive day cells. */}
      {activeFolder && currentFolderPage && view !== "calendar" && currentFolderPage.pageType !== "notes" && currentFolderPage.pageType !== "notebook" ? (
        <>
          <Pressable onPress={() => setFabOpen(true)} style={styles.fab}>
            <LinearGradient colors={[colors.primary, colors.secondary]} style={styles.fabGrad}>
              <LucideIcon name="plus" size={24} color="#fff" />
            </LinearGradient>
          </Pressable>

          <Modal visible={fabOpen} transparent animationType="fade">
            <View style={styles.modalOverlay}>
              <Pressable style={styles.modalBackdrop} onPress={() => setFabOpen(false)} />
              <View style={styles.fabSheet}>
                <Text style={styles.fabTitle}>{tr("pgCreateIn")}</Text>
                <Pressable
                  onPress={() => {
                    setFabOpen(false);
                    Alert.prompt?.(tr("ntNewTask"), tr("tkTaskTitle"), [
                      { text: tr("hbCancel"), style: "cancel" },
                      {
                        text: tr("ntCreate"),
                        onPress: (v?: string) => {
                          const name = String(v || "").trim();
                          if (!name || !activeFolder || !currentFolderPage) return;
                          createTask({
                            title: name,
                            folderId: activeFolder.id,
                            pageId: String(currentFolderPage.id).startsWith("builtin:") ? undefined : currentFolderPage.id,
                            priority: "medium",
                            startDate: today,
                            dueDate: today,
                            tags: [],
                            subtasks: [],
                            done: false,
                          });
                        },
                      },
                    ]);
                  }}
                  style={styles.fabAction}
                >
                  <LucideIcon name="check-square" size={18} color={colors.text} />
                  <Text style={styles.fabActionTxt}>{tr("tkCreateTask")}</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setFabOpen(false);
                    Alert.prompt?.(tr("crNew"), tr("crCourseNamePh"), [
                      { text: tr("hbCancel"), style: "cancel" },
                      {
                        text: tr("ntCreate"),
                        onPress: (v?: string) => {
                          const name = String(v || "").trim();
                          if (!name || !activeFolder || !currentFolderPage) return;
                          const id = `course_${Date.now()}`;
                          useStrideStore.setState((st) => ({
                            courseDefs: [
                              ...st.courseDefs,
                              {
                                id,
                                name,
                                folderId: activeFolder.id,
                                pageId: String(currentFolderPage.id).startsWith("builtin:") ? undefined : currentFolderPage.id,
                                color: "#8b5cf6",
                                iconKey: "book",
                                locked: false,
                                sessions: [{ name: tr("crSession1"), subtasks: [] }],
                              },
                            ],
                            progress: { ...st.progress, [id]: 0 },
                          }));
                        },
                      },
                    ]);
                  }}
                  style={styles.fabAction}
                >
                  <LucideIcon name="graduation-cap" size={18} color={colors.text} />
                  <Text style={styles.fabActionTxt}>{tr("tkCreateCourse")}</Text>
                </Pressable>
              </View>
            </View>
          </Modal>
        </>
      ) : null}

      <FolderDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeFilter={filter}
        onSelectFilter={(next) => {
          setFilter(next as any);
          // when switching to a folder, default to open tasks pill
          if (!String(next).startsWith("tag:") && next !== "today" && next !== "next7" && next !== "inbox" && next !== "summary" && next !== "done" && next !== "all" && next !== "open") {
            setPill("open");
            setActiveFolderPageId("builtin:tasks");
          }
        }}
        folders={folders}
      />
    </View>
  );
}

const styles = lazySheet(() => ({
  screen: { flex: 1, backgroundColor: screenBg() },
  hero: { paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.md },
  heroHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  heroTitle: { fontFamily: fontFamily.extrabold, fontSize: 28, color: colors.text },
  menuBtn: { padding: 4 },
  heroSub: { fontFamily: fontFamily.regular, fontSize: 13, color: colors.muted, marginTop: 4 },

  activeFolderHeader: {
    marginHorizontal: space.lg,
    marginTop: 10,
    marginBottom: 6,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  folderDot: { width: 10, height: 10, borderRadius: 999 },
  activeFolderName: { flex: 1, fontFamily: fontFamily.bold, fontSize: 16, color: colors.text },
  folderBoard: { marginBottom: 6 },
  folderCard: {
    width: 112,
    minHeight: 88,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    marginRight: 10,
    justifyContent: "space-between",
  },
  folderCardOn: { borderColor: colors.primary, backgroundColor: colors.primaryMuted },
  folderCardName: { fontFamily: fontFamily.bold, color: colors.text, fontSize: 13, marginTop: 8 },
  folderCardSub: { fontFamily: fontFamily.regular, color: colors.muted, fontSize: 11, marginTop: 2 },

  pills: { maxHeight: 44, minHeight: 40, flexGrow: 0, flexShrink: 0, marginBottom: 6 },
  pill: {
    minHeight: 34,
    justifyContent: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.white10,
    marginRight: 8,
  },
  pillOn: { borderColor: colors.primary, backgroundColor: colors.primaryMuted },
  pillTxt: { fontFamily: fontFamily.semibold, fontSize: 12, color: colors.muted },
  pillTxtOn: { color: colors.text },

  compose: { flexDirection: "row", gap: 10, paddingHorizontal: space.lg, marginBottom: 10 },
  input: {
    flex: 1,
    fontFamily: fontFamily.regular,
    borderWidth: 1,
    borderColor: colors.white10,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  addBtn: { borderRadius: radius.md, overflow: "hidden" },
  addGrad: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  search: {
    marginHorizontal: space.lg,
    borderWidth: 1,
    borderColor: colors.white10,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: colors.text,
    backgroundColor: colors.surface,
    fontFamily: fontFamily.regular,
    marginBottom: 10,
  },

  listPad: { paddingBottom: 140 },

  treeRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingRight: space.lg,
    paddingVertical: 10,
    borderRadius: radius.md,
  },
  pinnedRow: {
    backgroundColor: "rgba(99, 102, 241, 0.05)",
  },
  treeArrowBtn: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  treeArrowSpacer: { width: 24 },
  taskIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  titleRow: { flexDirection: "row", alignItems: "center" },
  treeTitle: {
    fontFamily: fontFamily.semibold,
    fontSize: 15,
    color: colors.text,
  },
  rowDone: {
    color: colors.mutedDark,
    textDecorationLine: "line-through",
  },
  // Padding, not margin: the drag-reorder math measures this container with onLayout, and margins
  // are invisible to onLayout, which made drops land one row off after long drags.
  taskNodeContainer: { paddingBottom: 2 },
  metaRow: { flexDirection: "row", alignItems: "center", marginTop: 2 },
  treeMeta: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
    color: colors.muted,
  },
  miniProgContainer: {
    width: 32,
    height: 3,
    backgroundColor: colors.white10,
    borderRadius: 2,
    marginRight: 8,
    overflow: "hidden",
  },
  miniProgBar: { height: "100%", borderRadius: 2 },
  taskCheck: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.white10,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
  },
  childrenContainer: {
    borderLeftWidth: 1,
    borderLeftColor: colors.white05,
    marginLeft: space.lg + 12,
  },

  subPreviewRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6 },
  subPreviewTxt: { flex: 1, fontFamily: fontFamily.regular, color: colors.text, fontSize: 13 },
  subDone: { textDecorationLine: "line-through", color: colors.mutedDark },

  courseSummary: {
    marginHorizontal: space.lg,
    marginTop: 8,
    marginBottom: 10,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  courseSummaryTitle: { fontFamily: fontFamily.bold, color: colors.text, fontSize: 13, letterSpacing: 0.6 },
  courseSummaryMeta: { fontFamily: fontFamily.regular, color: colors.muted, fontSize: 12, marginTop: 4 },

  courseCard: {
    marginHorizontal: space.lg,
    marginBottom: 10,
    padding: 12,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  courseRow: { flexDirection: "row", alignItems: "center" },
  courseName: { fontFamily: fontFamily.semibold, color: colors.text, fontSize: 15 },
  courseMeta: { fontFamily: fontFamily.regular, color: colors.muted, fontSize: 12, marginTop: 2 },
  currentBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "#1d4ed8",
  },
  currentBadgeTxt: { color: "#fff", fontFamily: fontFamily.bold, fontSize: 11, letterSpacing: 0.4 },
  courseSessionRow: { flexDirection: "row", alignItems: "center", paddingVertical: 6 },
  courseSessionTxt: { flex: 1, color: colors.muted, fontFamily: fontFamily.regular, fontSize: 12 },

  empty: { alignItems: "center", paddingVertical: 40 },
  emptyEmoji: { fontSize: 40 },
  emptyTitle: { fontFamily: fontFamily.bold, color: colors.muted, marginTop: 8 },

  // Modal styles (kept)
  modalOverlay: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.6)" },
  modalBox: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: space.lg,
    maxHeight: "90%",
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  modalTitle: { fontFamily: fontFamily.bold, fontSize: 22, color: colors.text, marginBottom: 12 },
  
  editorActionRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 },
  editorIconBtn: { 
    width: 44, 
    height: 44, 
    borderRadius: 12, 
    backgroundColor: colors.card, 
    alignItems: "center", 
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border
  },
  editorSwatches: { flexDirection: "row", gap: 8 },
  editorSwatch: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: "transparent" },
  editorSwatchOn: { borderColor: "#fff" },

  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: "92%",
    paddingBottom: 28,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sheetHandle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.white10,
    marginTop: 10,
    marginBottom: 8,
  },
  sheetTitle: { fontFamily: fontFamily.bold, fontSize: 20, color: colors.text, paddingHorizontal: space.lg },
  progressLbl: { fontFamily: fontFamily.regular, fontSize: 12, color: colors.muted, paddingHorizontal: space.lg, marginBottom: 8 },
  sheetInp: {
    marginHorizontal: space.lg,
    borderWidth: 1,
    borderColor: colors.white10,
    borderRadius: radius.md,
    padding: 12,
    color: colors.text,
    fontFamily: fontFamily.regular,
    marginBottom: 10,
  },
  sheetMulti: { minHeight: 72, textAlignVertical: "top" },
  lbl: { fontFamily: fontFamily.semibold, fontSize: 12, color: colors.muted, marginHorizontal: space.lg, marginBottom: 6 },
  folderStrip: { marginBottom: 12, paddingLeft: space.lg, maxHeight: 40 },
  folderChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: 140,
  },
  folderChipOn: { borderColor: colors.primary, backgroundColor: colors.primaryMuted },
  folderChipTxt: { fontFamily: fontFamily.medium, color: colors.text, fontSize: 12 },
  prioRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginHorizontal: space.lg, marginBottom: 12 },
  prioChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.white10,
  },
  prioChipTxt: { fontFamily: fontFamily.medium, fontSize: 12, color: colors.muted, textTransform: "capitalize" },
  pinRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: space.lg,
    marginBottom: 12,
  },
  subRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6, marginHorizontal: space.lg },
  subTitle: { flex: 1, fontFamily: fontFamily.regular, color: colors.text, fontSize: 14 },
  addSubRow: { flexDirection: "row", gap: 8, marginHorizontal: space.lg, marginTop: 8, marginBottom: 8 },
  addSubInp: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.white10,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 10,
    color: colors.text,
    fontFamily: fontFamily.regular,
  },
  addSubBtn: { justifyContent: "center", paddingHorizontal: 16, backgroundColor: colors.primaryMuted, borderRadius: radius.md },
  addSubBtnTxt: { fontFamily: fontFamily.bold, color: colors.text },
  clearParent: { marginHorizontal: space.lg, marginBottom: 12 },
  clearParentTxt: { fontFamily: fontFamily.regular, fontSize: 12, color: colors.secondary },
  saveBtn: { marginHorizontal: space.lg, borderRadius: radius.md, overflow: "hidden", marginTop: 8 },
  remoteWarn: { marginHorizontal: space.lg, marginTop: 10, color: "#fbbf24", fontSize: 13, lineHeight: 19 },
  saveGrad: { paddingVertical: 14, alignItems: "center" },
  saveTxt: { fontFamily: fontFamily.bold, color: "#fff", fontSize: 16 },
  secondaryBtn: { paddingVertical: 14, alignItems: "center" },
  secondaryTxt: { fontFamily: fontFamily.semibold, color: colors.primary, fontSize: 15 },
  fab: {
    position: "absolute",
    right: 18,
    bottom: 96,
    borderRadius: 999,
    overflow: "hidden",
    zIndex: 120,
  },
  fabGrad: {
    width: 56,
    height: 56,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },
  fabSheet: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginHorizontal: 22,
    marginBottom: 120,
  },
  fabTitle: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 14, marginBottom: 10 },
  fabAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  fabActionTxt: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 13 },
}));

