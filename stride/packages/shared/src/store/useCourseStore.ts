import { useStrideStore } from "./useStrideStore";
import type { CourseDefinition, CourseProgressMap } from "../types";
import * as courseOps from "../firebase/courses";
import { toDateKey } from "../utils/dates";

export function useCourseStore() {
  const courseDefs = useStrideStore((s) => s.courseDefs);
  const progress = useStrideStore((s) => s.progress);
  const subProg = useStrideStore((s) => s.subProg);

  return {
    courseDefs,
    progress,
    subProg,
    setCourseDefs: (up: CourseDefinition[] | ((p: CourseDefinition[]) => CourseDefinition[])) =>
      useStrideStore.setState((st) => ({
        courseDefs: typeof up === "function" ? (up as (p: CourseDefinition[]) => CourseDefinition[])(st.courseDefs) : up,
      })),
    setProgress: (up: CourseProgressMap | ((p: CourseProgressMap) => CourseProgressMap)) =>
      useStrideStore.setState((st) => ({
        progress: typeof up === "function" ? (up as (p: CourseProgressMap) => CourseProgressMap)(st.progress) : up,
      })),
    setSubProg: (up: Record<string, unknown> | ((p: Record<string, unknown>) => Record<string, unknown>)) =>
      useStrideStore.setState((st) => ({
        subProg: typeof up === "function" ? (up as (p: Record<string, unknown>) => Record<string, unknown>)(st.subProg) : up,
      })),
    /**
     * Toggles one subtask and keeps the session/course state consistent in the same update:
     * all leaves done -> session marked done in progress[courseId] (number[]); a leaf unchecked in a
     * done session -> session un-marked; course done/completedOn/completedAt follow (desktop semantics).
     * Legacy numeric progress is normalised to number[] only when a change is needed.
     */
    toggleSessionSub: (courseId: string, sessionIndex: number, subId: string) =>
      useStrideStore.setState((st) => {
        const courseDefs = courseOps.toggleCourseSessionSub(st.courseDefs, courseId, sessionIndex, subId);
        const course = courseDefs.find((c) => c.id === courseId);
        const allDone = courseOps.sessionLeavesAllDone(course, sessionIndex);
        const marked = courseOps.isSessionMarkedDone(st.progress[courseId], sessionIndex);
        if (!course || allDone === marked || !course.sessions?.[sessionIndex]) return { courseDefs };
        const nextIdx = courseOps.withSessionDone(st.progress[courseId], sessionIndex, allDone);
        const updated = courseOps.courseWithCompletion(course, nextIdx, toDateKey());
        return {
          courseDefs: updated === course ? courseDefs : courseDefs.map((c) => (c.id === courseId ? updated : c)),
          progress: { ...st.progress, [courseId]: nextIdx },
        };
      }),
    addSessionSub: (courseId: string, sessionIndex: number, title: string, parentSubId: string | null) =>
      useStrideStore.setState((st) => ({
        courseDefs: courseOps.addCourseSubtask(st.courseDefs, courseId, sessionIndex, title, parentSubId),
      })),
    removeSessionSub: (courseId: string, sessionIndex: number, subId: string) =>
      useStrideStore.setState((st) => ({
        courseDefs: courseOps.removeCourseSubtask(st.courseDefs, courseId, sessionIndex, subId),
      })),
    /** Returns the new course id. */
    createCourse: (name: string, folderId?: string): string => {
      const created = courseOps.createCourseDefinition({ name, folderId });
      useStrideStore.setState((st) => ({
        courseDefs: [...st.courseDefs, created],
        progress: { ...st.progress, [created.id]: [] },
      }));
      return created.id;
    },
    renameCourse: (courseId: string, name: string) =>
      useStrideStore.setState((st) => ({ courseDefs: courseOps.renameCourseDefinition(st.courseDefs, courseId, name) })),
    renameSession: (courseId: string, sessionIndex: number, name: string) =>
      useStrideStore.setState((st) => ({ courseDefs: courseOps.renameCourseSessionDefinition(st.courseDefs, courseId, sessionIndex, name) })),
    /**
     * Deletes a session and keeps index-keyed state coherent: progress[courseId] drops that index and
     * shifts later ones down, subProg["<courseId>_<i>"] keys shift the same way, and the course
     * done/completedOn/completedAt flags are recomputed. Other courses and unknown keys are untouched.
     */
    deleteSession: (courseId: string, sessionIndex: number) =>
      useStrideStore.setState((st) => {
        const course = st.courseDefs.find((c) => c.id === courseId);
        if (!course || !course.sessions?.[sessionIndex]) return {};
        const sessions = course.sessions.filter((_, i) => i !== sessionIndex);
        const nextIdx = courseOps.progressAfterSessionDelete(st.progress[courseId], sessionIndex);
        const updated = courseOps.courseWithCompletion({ ...course, sessions }, nextIdx, toDateKey());
        return {
          courseDefs: st.courseDefs.map((c) => (c.id === courseId ? updated : c)),
          progress: { ...st.progress, [courseId]: nextIdx },
          subProg: courseOps.subProgAfterSessionDelete(st.subProg, courseId, sessionIndex),
        };
      }),
    deleteCourse: (courseId: string) =>
      useStrideStore.setState((st) => {
        const nextProg = { ...st.progress };
        delete nextProg[courseId];
        const nextSub: Record<string, unknown> = { ...st.subProg };
        Object.keys(nextSub).forEach((k) => {
          if (k.startsWith(`${courseId}_`)) delete nextSub[k];
        });
        return {
          courseDefs: courseOps.deleteCourseDefinition(st.courseDefs, courseId),
          progress: nextProg,
          subProg: nextSub,
        };
      }),
    addSession: (courseId: string, sessionName: string) =>
      useStrideStore.setState((st) => ({
        courseDefs: courseOps.addCourseSession(st.courseDefs, courseId, sessionName),
      })),
  };
}

