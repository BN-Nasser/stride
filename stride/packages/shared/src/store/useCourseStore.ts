import { useStrideStore } from "./useStrideStore";
import type { CourseDefinition } from "../types";
import * as courseOps from "../firebase/courses";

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
    setProgress: (up: Record<string, number> | ((p: Record<string, number>) => Record<string, number>)) =>
      useStrideStore.setState((st) => ({
        progress: typeof up === "function" ? (up as (p: Record<string, number>) => Record<string, number>)(st.progress) : up,
      })),
    setSubProg: (up: Record<string, unknown> | ((p: Record<string, unknown>) => Record<string, unknown>)) =>
      useStrideStore.setState((st) => ({
        subProg: typeof up === "function" ? (up as (p: Record<string, unknown>) => Record<string, unknown>)(st.subProg) : up,
      })),
    toggleSessionSub: (courseId: string, sessionIndex: number, subId: string) =>
      useStrideStore.setState((st) => ({
        courseDefs: courseOps.toggleCourseSessionSub(st.courseDefs, courseId, sessionIndex, subId),
      })),
    addSessionSub: (courseId: string, sessionIndex: number, title: string, parentSubId: string | null) =>
      useStrideStore.setState((st) => ({
        courseDefs: courseOps.addCourseSubtask(st.courseDefs, courseId, sessionIndex, title, parentSubId),
      })),
    removeSessionSub: (courseId: string, sessionIndex: number, subId: string) =>
      useStrideStore.setState((st) => ({
        courseDefs: courseOps.removeCourseSubtask(st.courseDefs, courseId, sessionIndex, subId),
      })),
    createCourse: (name: string, folderId?: string) =>
      useStrideStore.setState((st) => {
        const created = courseOps.createCourseDefinition({ name, folderId });
        return {
          courseDefs: [...st.courseDefs, created],
          progress: { ...st.progress, [created.id]: 0 },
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
