import { useAppState } from "./useAppState";
import { useCourseActions } from "./useCourseActions";
import { useHabitActions } from "./useHabitActions";
import { useFolderActions } from "./useFolderActions";
import { useTaskActions } from "./useTaskActions";
import { useAppActions } from "./useAppActions";
import { useAppSync } from "./useAppSync";

import {
  T,
  THEMES,
  ACCENTS,
  FONTS,
  DEFAULT_ICONS,
  ICON_POOL,
  COURSES_BASE,
  HABITS_BASE,
  TODAY,
} from "../config/appData";

const ROOT_MY_LIFE_ID = "my_life";
const ROOT_MY_LIFE_NAME = "My Life";
const ROOT_CONTENT_FOLDER_ID = "folder_content";
const ROOT_CONTENT_FOLDER_NAME = "Content";
const GRAPH_SETTINGS_DEFAULT = {
  showLocked: true,
  linkDistance: 120,
  nodeCharge: -280,
  showHabits: true,
  showCourses: true,
  showTaskStages: true,
  showCompletionPanel: true,
};
const CORE_FOLDER_PAGES_DEFAULT = {};

const PAGE_TYPES = [
  { id: 'tasks', icon: '📋', nameEn: 'Tasks', nameAr: 'مهام', descEn: 'Regular list.', descAr: 'قائمة مهام.', color: '#94a3b8' },
  { id: 'notebook', icon: '📓', nameEn: 'Notebook', nameAr: 'ملاحظات', descEn: 'Rich notes.', descAr: 'ملاحظات نصية.', color: '#38bdf8' },
  { id: 'habits', icon: '🔁', nameEn: 'Habits', nameAr: 'عادات', descEn: 'Daily habits.', descAr: 'عادات يومية.', color: '#22c55e' },
  { id: 'courses', icon: '🎓', nameEn: 'Courses', nameAr: 'كورسات', descEn: 'Study tracking.', descAr: 'متابعة المواد.', color: '#ec4899' },
  { id: 'goal', icon: '🎯', nameEn: 'Goal', nameAr: 'My Goal', descAr: 'هدفي.', descEn: 'Track progress.', color: '#f97316' },
  { id: 'review', icon: '📖', nameEn: 'Review', nameAr: 'مراجعة', descEn: 'Flashcards.', descAr: 'بطاقات تعليمية.', color: '#8b5cf6' },
];

export function useAppContext() {
  const S = useAppState({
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
  });

  const CA = useCourseActions(S);
  const HA = useHabitActions(S);
  const FA = useFolderActions(S, CA, HA);
  const TA = useTaskActions(S);
  const AA = useAppActions(S);
  
  // App-level effects
  useAppSync(S);

  return {
    ...S,
    ...CA,
    ...HA,
    ...FA,
    ...TA,
    ...AA,
    PAGE_TYPES,
    GRAPH_SETTINGS_DEFAULT,
    ROOT_MY_LIFE_ID,
    ROOT_MY_LIFE_NAME,
    ROOT_CONTENT_FOLDER_ID,
    ROOT_CONTENT_FOLDER_NAME,
    TODAY,
  };
}
