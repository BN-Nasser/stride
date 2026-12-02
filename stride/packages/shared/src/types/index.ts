/** Recursive subtask node used throughout Stride task trees */
export interface SubtaskNode {
  id: string;
  title: string;
  done: boolean;
  subtasks: SubtaskNode[];
  collapsed?: boolean;
  note?: string;
  dueDate?: string;
  priority?: string;
  /** Optional per-subtask reminder code: "at_time" | "15m" | "60m" | "1d". Needs the subtask's own dueDate. */
  reminder?: string;
}

export type TaskPriority = "low" | "medium" | "high" | "urgent" | string;
export type TaskRepeat = "none" | "daily" | "weekdays" | "weekly" | "monthly" | string;
export type TaskReminder = "none" | "at_time" | "before15" | "before60" | "beforeDay" | string;

export interface StrideTask {
  id: string;
  title: string;
  folderId?: string;
  pageId?: string;
  priority: TaskPriority;
  taskType?: string;
  startDate?: string;
  dueDate?: string;
  dueTime?: string;
  repeat?: TaskRepeat;
  /** Rich repeat rule for repeats the legacy `repeat` string cannot express (see utils/repeat.ts). Optional; absent on every existing task. */
  repeatRule?: import("../utils/repeat").RepeatRule;
  /** Kanban: id of the custom board column the task sits in (see utils/board.ts). Optional; absent means the column follows `status`. */
  columnId?: string;
  /** Kanban: card order inside its column. Optional. */
  boardOrder?: number;
  reminder?: TaskReminder;
  /** Desktop writes this: extra reminder codes beyond `reminder` (see utils/reminders.ts). Optional; absent on older tasks. */
  reminderList?: string[];
  /** Desktop: repeat the reminder every 10 minutes while the task is open (quiet hours apply). */
  constantReminder?: boolean;
  /** Desktop: alert channel: notification | voice | silent. */
  reminderChannel?: string;
  /** Desktop: alert sound id (tick | soft | focus | urgent | silent or a custom sound id). */
  reminderSound?: string;
  estimateMin?: number;
  tags: string[];
  subtasks: SubtaskNode[];
  note?: string;
  location?: string;
  pinned?: boolean;
  done: boolean;
  completedOn?: string | null;
  completedAt?: number | null;
  createdAt?: number;
  order?: number;
  iconKey?: string;
  color?: string;
  /** Z01: how many times the due date was changed (postponed). Optional; absent = 0. Never reset by sync. */
  dueChangeCount?: number;
  /** Z25: last edit time (ms). Optional; absent = createdAt. Set by the store on edit, not by sync. */
  modifiedAt?: number;
  /** Item 3: section the task sits in (a section id on its own folder). Optional; absent = unsectioned. */
  sectionId?: string | null;
  /** Item 3: fractional order inside the section. Optional; ties break on createdAt. */
  sectionOrder?: number | null;
}

/** Item 3: a named section inside a folder. Kept to {id,name}: collapsed state is device-local, never synced. */
export interface StrideSection {
  id: string;
  name: string;
}

export interface StrideFolder {
  id: string;
  name: string;
  nameAr?: string;
  nameEn?: string;
  color?: string;
  parentId: string | null;
  iconKey?: string;
  /** Z38: emoji icon and background key. Optional. Per-device view settings are NOT here (local storage only). */
  emoji?: string;
  background?: string;
  /** Item 3: sections inside this folder. Optional; rides the folder object through whole-object sync. */
  sections?: StrideSection[];
}

export interface FolderPage {
  id: string;
  name: string;
  nameAr?: string;
  nameEn?: string;
  folderId?: string;
  pageType?: string;
}

export interface HabitDefinition {
  id: string;
  nameEn?: string;
  nameAr?: string;
  name?: string;
  iconKey?: string;
  color?: string;
  folderId?: string;
  targetDays?: number;
  /** Measured habit: daily amount goal. Absent = plain done/not-done habit. Lives inside the existing habitDefs entry. */
  target?: number;
  /** Measured habit: unit label shown next to the amount (for example "ml", "pages"). */
  unit?: string;
  frequency?: string;
  /** Desktop fires the habit reminder; the web app only displays it (read-only). */
  reminderEnabled?: boolean;
  /** Reminder fire time, HH:MM. Desktop-owned; web displays it read-only. */
  reminderTime?: string;
  archived?: boolean;
  pageId?: string;
}

export interface CourseSession {
  name: string;
  subs?: Array<string | Subtaskish>;
  /** Rich tree (desktop); preferred over `subs` when both exist */
  subtasks?: SubtaskNode[];
  collapsed?: boolean;
}

export interface Subtaskish {
  title?: string;
  children?: unknown[];
  subs?: unknown[];
}

export type CourseProgressMap = Record<string, number | number[]>;

export interface CourseDefinition {
  id: string;
  name: string;
  title?: string;
  iconKey?: string;
  color?: string;
  locked?: boolean;
  folderId?: string;
  pageId?: string | null;
  done?: boolean;
  completedOn?: string | null;
  completedAt?: number | null;
  sessions: CourseSession[];
}

/** A day entry is a boolean (legacy and plain habits) or a number (the amount logged for a measured habit). */
export type HabitDayMap = Record<string, Record<string, boolean | number>>;

export interface GraphSettings {
  showLocked?: boolean;
  linkDistance?: number;
  nodeCharge?: number;
  showHabits?: boolean;
  showCourses?: boolean;
  showTaskStages?: boolean;
  showCompletionPanel?: boolean;
  showProgress?: boolean;
  nodeSize?: number;
  chargeStrength?: number;
  collisionRadius?: number;
  centerForce?: number;
}

export interface StrideSettings {
  lang: string;
  theme: string;
  accent: string;
  bgStyle: string;
  font: string;
  iconMode?: string;
  sideNavPosition?: string;
  bottomNavOrder?: string[];
  bottomNavVisible?: string[];
  sideNavOrder?: string[];
  sideNavVisible?: string[];
  railOrder?: string[];
  railVisible?: string[];
  profileDisplayName?: string;
  profileAvatarUrl?: string;
  profileGender?: string;
  customBackgrounds?: unknown[];
  notifyChannel?: string;
  notifySound?: string;
  pomodoroSound?: string;
  // Auto-sync of this device's own changes (push when dirty); never a background pull of remote changes.
  autoSyncEnabled?: boolean;
  // Item 2: web smart quick-add gate (desktop has its own local copy of this flag).
  smartQuickAdd?: boolean;
  autoSyncIntervalMs?: number;
}

export interface NotesStateV2 {
  version: 2;
  notes: StrideNote[];
  folders: NotesFolder[];
}

export interface NotesFolder {
  id: string;
  name: string;
  parentId: string | null;
  createdAt?: string;
  color?: string;
  icon?: string;
}

export interface StrideNote {
  id: string;
  title?: string;
  body?: string;
  html?: string;
  folderId?: string;
  pinned?: boolean;
  updatedAt?: number;
  createdAt?: number;
  icon?: string;
  cover?: string;
  color?: string;
}

export type NotesBlob = StrideNote[] | NotesStateV2;

export interface StrideSyncPayload {
  settings: StrideSettings;
  icons: Record<string, string>;
  iconLibrary: unknown[];
  courseDefs: CourseDefinition[];
  habitDefs: HabitDefinition[];
  folders: StrideFolder[];
  folderPages: FolderPage[];
  tasks: StrideTask[];
  graphSettings: GraphSettings;
  /** Per course: finished session indices (number[], what desktop writes) or a legacy count (number). Use doneSessionIndices() to read. */
  progress: CourseProgressMap;
  subProg: Record<string, unknown>;
  habits: HabitDayMap;
  habHist: Record<string, unknown>;
  notes: NotesBlob;
  recStart: string;
  /** The four approved synced sets (saved filters, tag defs, task defaults, calendar color rules), each a per-entry-merged
      envelope keyed to the owner's account uid. Same-account sync only: an envelope whose owner is another account is never
      merged, applied or uploaded. Optional: a host that omits a field does not sync that set. */
  savedFilters?: import("../utils/syncedLists").Envelope<import("../utils/syncedLists").SavedFilterPayload>;
  tagDefs?: import("../utils/syncedLists").Envelope<import("../utils/tags").TagDef>;
  taskDefaults?: import("../utils/syncedLists").Envelope<import("../utils/taskDefaults").TaskDefaults>;
  calendarColorRules?: import("../utils/syncedLists").Envelope<import("../utils/syncedLists").ColorRulePayload>;
}

export type CloudSyncStatus = "idle" | "pulling" | "saving" | "synced" | "error";

export interface ThemeColors {
  name: string;
  nameAr?: string;
  bg: string;
  card: string;
  border: string;
  text: string;
  muted: string;
  surface: string;
  headerBg?: string;
  navBg?: string;
  preview?: string[];
}

