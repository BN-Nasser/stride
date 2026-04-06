import type { CourseDefinition, CourseSession, SubtaskNode } from "../types";
import { addSubDeep, calculateProgressDeep, normalizeSubtasks, removeSubDeep, toggleSubDeep } from "../utils/subtasks";

function sessionTree(sess: CourseSession): SubtaskNode[] {
  const raw = sess.subtasks ?? (sess.subs as unknown[] | undefined) ?? [];
  return normalizeSubtasks(Array.isArray(raw) ? raw : []);
}

export function toggleCourseSessionSub(
  courses: CourseDefinition[],
  courseId: string,
  sessionIndex: number,
  subId: string
): CourseDefinition[] {
  return courses.map((c) => {
    if (c.id !== courseId) return c;
    const sessions = [...(c.sessions || [])];
    const sess = sessions[sessionIndex];
    if (!sess) return c;
    const nextTree = toggleSubDeep(sessionTree(sess), subId);
    sessions[sessionIndex] = { ...sess, subtasks: nextTree };
    return { ...c, sessions };
  });
}

export function addCourseSubtask(
  courses: CourseDefinition[],
  courseId: string,
  sessionIndex: number,
  title: string,
  parentSubId: string | null
): CourseDefinition[] {
  const clean = title.trim();
  if (!clean) return courses;
  const newSub: SubtaskNode = {
    id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: clean,
    done: false,
    subtasks: [],
  };
  return courses.map((c) => {
    if (c.id !== courseId) return c;
    const sessions = [...(c.sessions || [])];
    const sess = sessions[sessionIndex];
    if (!sess) return c;
    const tree = sessionTree(sess);
    sessions[sessionIndex] = { ...sess, subtasks: addSubDeep(tree, parentSubId, newSub) };
    return { ...c, sessions };
  });
}

export function removeCourseSubtask(
  courses: CourseDefinition[],
  courseId: string,
  sessionIndex: number,
  subId: string
): CourseDefinition[] {
  return courses.map((c) => {
    if (c.id !== courseId) return c;
    const sessions = [...(c.sessions || [])];
    const sess = sessions[sessionIndex];
    if (!sess) return c;
    const tree = sessionTree(sess);
    sessions[sessionIndex] = { ...sess, subtasks: removeSubDeep(tree, subId) };
    return { ...c, sessions };
  });
}

export function createCourseDefinition(partial: {
  id?: string;
  name: string;
  folderId?: string;
  color?: string;
  iconKey?: string;
}): CourseDefinition {
  const id = partial.id ?? `course_${Date.now()}`;
  return {
    id,
    name: partial.name,
    folderId: partial.folderId,
    color: partial.color ?? "#8b5cf6",
    iconKey: partial.iconKey ?? "book",
    locked: false,
    sessions: [{ name: "Session 1", subtasks: [] }],
  };
}

export function addCourseSession(courses: CourseDefinition[], courseId: string, name: string): CourseDefinition[] {
  const clean = name.trim();
  if (!clean) return courses;
  return courses.map((c) =>
    c.id === courseId ? { ...c, sessions: [...(c.sessions || []), { name: clean, subtasks: [] }] } : c
  );
}

export function deleteCourseDefinition(courses: CourseDefinition[], courseId: string): CourseDefinition[] {
  return courses.filter((c) => c.id !== courseId);
}

/** Returns true if all leaves in this session are completed */
export function isCourseSessionFullyDone(courses: CourseDefinition[], courseId: string, sessionIndex: number): boolean {
  const c = courses.find((x) => x.id === courseId);
  if (!c?.sessions[sessionIndex]) return false;
  const { done, total } = calculateProgressDeep(sessionTree(c.sessions[sessionIndex]));
  return total > 0 && done === total;
}
