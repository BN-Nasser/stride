import { create } from "zustand";
import type {
  CourseDefinition,
  GraphSettings,
  HabitDefinition,
  HabitDayMap,
  FolderPage,
  StrideFolder,
  StrideSettings,
  StrideSyncPayload,
  StrideTask,
  NotesBlob,
} from "../types";

const defaultSettings: StrideSettings = {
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
};

const defaultGraph: GraphSettings = {
  showLocked: true,
  linkDistance: 120,
  nodeCharge: -280,
  showHabits: true,
  showCourses: true,
  showTaskStages: true,
  showCompletionPanel: true,
};

export interface StrideState extends StrideSyncPayload {
  resetToDefaults: () => void;
  hydrate: (payload: Partial<StrideSyncPayload>) => void;
  exportPayload: () => StrideSyncPayload;
}

function emptyPayload(): StrideSyncPayload {
  return {
    settings: { ...defaultSettings },
    icons: {},
    iconLibrary: [],
    courseDefs: [] as CourseDefinition[],
    habitDefs: [] as HabitDefinition[],
    folders: [] as StrideFolder[],
    folderPages: [] as FolderPage[],
    tasks: [] as StrideTask[],
    graphSettings: { ...defaultGraph },
    progress: {},
    subProg: {},
    habits: {} as HabitDayMap,
    habHist: {},
    notes: [] as NotesBlob,
    recStart: new Date().toISOString().slice(0, 10),
  };
}

export function selectSyncPayload(s: StrideState): StrideSyncPayload {
  return {
    settings: s.settings,
    icons: s.icons,
    iconLibrary: s.iconLibrary,
    courseDefs: s.courseDefs,
    habitDefs: s.habitDefs,
    folders: s.folders,
    folderPages: s.folderPages,
    tasks: s.tasks,
    graphSettings: s.graphSettings,
    progress: s.progress,
    subProg: s.subProg,
    habits: s.habits,
    habHist: s.habHist,
    notes: s.notes,
    recStart: s.recStart,
    savedFilters: s.savedFilters,
    tagDefs: s.tagDefs,
    taskDefaults: s.taskDefaults,
    calendarColorRules: s.calendarColorRules,
  };
}

export const useStrideStore = create<StrideState>((set, get) => ({
  ...emptyPayload(),
  // The four optional envelope fields are not in emptyPayload; zustand merges set(), so clear them explicitly or a
  // previous sync state would survive a reset and later upload next to the cloud copy.
  resetToDefaults: () => set({ ...emptyPayload(), savedFilters: undefined, tagDefs: undefined, taskDefaults: undefined, calendarColorRules: undefined }),
  hydrate: (payload) =>
    set((s) => ({
      ...s,
      ...payload,
      settings: payload.settings ?? s.settings,
      icons: payload.icons ?? s.icons,
      iconLibrary: payload.iconLibrary ?? s.iconLibrary,
      courseDefs: payload.courseDefs ?? s.courseDefs,
      habitDefs: payload.habitDefs ?? s.habitDefs,
      folders: payload.folders ?? s.folders,
      folderPages: payload.folderPages ?? s.folderPages,
      tasks: payload.tasks ?? s.tasks,
      graphSettings: payload.graphSettings ?? s.graphSettings,
      progress: payload.progress ?? s.progress,
      subProg: payload.subProg ?? s.subProg,
      habits: payload.habits ?? s.habits,
      habHist: payload.habHist ?? s.habHist,
      notes: payload.notes ?? s.notes,
      recStart: payload.recStart ?? s.recStart,
      savedFilters: payload.savedFilters ?? s.savedFilters,
      tagDefs: payload.tagDefs ?? s.tagDefs,
      taskDefaults: payload.taskDefaults ?? s.taskDefaults,
      calendarColorRules: payload.calendarColorRules ?? s.calendarColorRules,
    })),
  exportPayload: () => {
    const s = get();
    return {
      settings: s.settings,
      icons: s.icons,
      iconLibrary: s.iconLibrary,
      courseDefs: s.courseDefs,
      habitDefs: s.habitDefs,
      folders: s.folders,
      folderPages: s.folderPages,
      tasks: s.tasks,
      graphSettings: s.graphSettings,
      progress: s.progress,
      subProg: s.subProg,
      habits: s.habits,
      habHist: s.habHist,
      notes: s.notes,
      recStart: s.recStart,
      savedFilters: s.savedFilters,
      tagDefs: s.tagDefs,
      taskDefaults: s.taskDefaults,
      calendarColorRules: s.calendarColorRules,
    };
  },
}));
