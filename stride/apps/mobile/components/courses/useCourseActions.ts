import { Alert } from "react-native";
import {
  useStrideStore, createTask, toDateKey,
  setCourseLocked, duplicateCourse, moveCourseToFolder, reorderCourses, reorderSessions, resetCourseProgress, patchSubtask,
  moveSessionToCourse, copySessionToCourse, moveSessionToNewCourse, moveTask, moveTaskToNewCourse,
  exportCourseAsTasks, convertTaskToStandalone,
  type CourseState, type CourseResult,
} from "@stride/shared";

type Env = { newId: () => string; todayKey: string; now: number };
const mkEnv = (): Env => ({ newId: () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, todayKey: toDateKey(), now: Date.now() });
const snap = (): CourseState => {
  const s = useStrideStore.getState();
  return { courseDefs: s.courseDefs, progress: s.progress as CourseState["progress"], subProg: s.subProg as CourseState["subProg"] };
};
const commit = (st: CourseState) => useStrideStore.setState({ courseDefs: st.courseDefs, progress: st.progress as any, subProg: st.subProg as any });
const addTasks = (seeds: any[]) => useStrideStore.setState((s) => ({ tasks: [...s.tasks, ...seeds.map((t) => createTask(t))] }));

export interface SubtaskEdit { title?: string; priority?: string; dueDate?: string; note?: string }

/**
 * Course actions for the mobile courses screen. Every call reads the current store, runs the pure shared action
 * (packages/shared courseActions.ts), and writes the result back in one store update. A refused action (locked,
 * missing or invalid input) shows a short alert and changes nothing. Returns true when the change was applied.
 */
export function useCourseActions(ar: boolean) {
  const L = (en: string, a: string) => (ar ? a : en);
  const say = (e: "not-found" | "locked" | "invalid") =>
    Alert.alert(
      e === "locked" ? L("Course is locked", "المقرر مقفل") : e === "invalid" ? L("Check the value", "تحقق من القيمة") : L("Not found", "غير موجود"),
      e === "locked" ? L("Unlock the course to change it.", "افتح القفل لتعديله.") : e === "invalid" ? L("That value is not allowed.", "هذه القيمة غير مسموحة.") : L("The item no longer exists.", "العنصر لم يعد موجودًا.")
    );
  const run = (fn: (st: CourseState, env: Env) => CourseResult): boolean => {
    const r = fn(snap(), mkEnv());
    if (!r.ok) { say(r.error); return false; }
    commit(r.state);
    return true;
  };
  const course = (id: string) => snap().courseDefs.find((c) => c.id === id);
  return {
    lock: (id: string, locked: boolean) => run((st) => setCourseLocked(st, id, locked)),
    duplicate: (id: string) => { const c = course(id); return run((st, env) => duplicateCourse(st, id, c?.folderId, c?.pageId ?? null, env)); },
    moveToFolder: (id: string, folderId: string) => run((st) => moveCourseToFolder(st, id, folderId, null)),
    reset: (id: string) => run((st) => resetCourseProgress(st, id)),
    /**
     * Delete a course. Refuses a locked course (same rule as every other action). Behaviour matches the existing store
     * deleteCourse: the definition is removed, progress[courseId] and every subProg key starting "<courseId>_" are
     * dropped from the local store (they cannot be restored; push never deletes cloud keys, see sync limits).
     */
    remove: (id: string): boolean => {
      const c = course(id);
      if (!c) { say("not-found"); return false; }
      if (c.locked) { say("locked"); return false; }
      useStrideStore.setState((st) => {
        const progress = { ...st.progress } as Record<string, unknown>; delete progress[id];
        const subProg: Record<string, unknown> = { ...st.subProg };
        Object.keys(subProg).forEach((k) => { if (k.startsWith(`${id}_`)) delete subProg[k]; });
        return { courseDefs: st.courseDefs.filter((x) => x.id !== id), progress: progress as any, subProg: subProg as any };
      });
      return true;
    },
    /** Course order: move one step up (-1) or down (+1). */
    moveCourse: (id: string, dir: -1 | 1) => {
      const arr = snap().courseDefs; const i = arr.findIndex((c) => c.id === id); const n = arr[i + dir];
      return i >= 0 && n ? run((st) => reorderCourses(st, id, n.id)) : false;
    },
    moveSession: (id: string, si: number, dir: -1 | 1) => run((st) => reorderSessions(st, id, si, si + dir)),
    sessionToCourse: (src: string, si: number, dst: string, copy: boolean) => run((st, env) => (copy ? copySessionToCourse(st, src, si, dst, env) : moveSessionToCourse(st, src, si, dst, env))),
    sessionToNewCourse: (src: string, si: number, name: string) => { const c = course(src); return run((st, env) => moveSessionToNewCourse(st, src, si, c?.folderId, c?.pageId ?? null, name, env)); },
    taskToCourse: (src: string, si: number, taskId: string, dst: string, di: number, newSection: string | null, copy: boolean) =>
      run((st, env) => moveTask(st, src, si, taskId, dst, di, newSection, copy, env)),
    taskToNewCourse: (src: string, si: number, taskId: string, name: string) => { const c = course(src); return run((st, env) => moveTaskToNewCourse(st, src, si, taskId, c?.folderId, c?.pageId ?? null, name, env)); },
    editTask: (id: string, si: number, subId: string, patch: SubtaskEdit) => run((st) => patchSubtask(st, id, si, subId, patch)),
    /** Standalone copies of every top-level task of the course (the course is unchanged). Returns how many tasks were created. */
    exportAsTasks: (id: string): number => {
      const r = exportCourseAsTasks(snap(), id, mkEnv());
      if (!r.ok) { say(r.error); return 0; }
      addTasks(r.tasks);
      return r.tasks.length;
    },
    /** Turn one top-level task into a standalone task and remove it from the course. */
    taskToStandalone: (id: string, si: number, taskId: string): boolean => {
      const r = convertTaskToStandalone(snap(), id, si, taskId, mkEnv());
      if (!r.ok) { say(r.error); return false; }
      commit(r.state);
      addTasks([r.task]);
      return true;
    },
  };
}
export type CourseActions = ReturnType<typeof useCourseActions>;
