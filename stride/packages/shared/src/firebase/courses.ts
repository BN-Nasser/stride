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

// ---------------------------------------------------------------------------------------------
// Progress contract (grounded in desktop useCourseActions.js):
//  - progress[courseId] is the SET of finished session indices, stored as number[] (what desktop
//    markSessionDone writes). Legacy data stores a number N meaning sessions 0..N-1 are done; readers
//    must accept both and writers normalise to number[] without losing anything.
//  - subProg["<courseId>_<sessionIndex>"] is a legacy per-session leaf cursor. Leaf done-state itself
//    lives on the tree nodes (SubtaskNode.done), which is authoritative for leaves.
//  - Course done/completedOn/completedAt are owned by the course definition and set when every session
//    is done (desktop checkCourseCompletion).
// ---------------------------------------------------------------------------------------------

/** Indices of finished sessions from either stored shape. Unknown shapes yield []. */
export function doneSessionIndices(p: unknown): number[] {
  if (Array.isArray(p)) return Array.from(new Set(p.filter((n): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0))).sort((a, b) => a - b);
  if (typeof p === "number" && Number.isFinite(p) && p > 0) return Array.from({ length: Math.floor(p) }, (_, i) => i);
  return [];
}

export function isSessionMarkedDone(p: unknown, sessionIndex: number): boolean {
  return doneSessionIndices(p).includes(sessionIndex);
}

/** Next progress value (always number[]) with one session marked done or not done. */
export function withSessionDone(p: unknown, sessionIndex: number, done: boolean): number[] {
  const cur = doneSessionIndices(p).filter((i) => i !== sessionIndex);
  return done ? [...cur, sessionIndex].sort((a, b) => a - b) : cur;
}

/** Lowest unfinished session index, or sessionCount when all are done (the legacy "cursor"). */
export function courseCursor(p: unknown, sessionCount: number): number {
  const done = new Set(doneSessionIndices(p));
  for (let i = 0; i < sessionCount; i++) if (!done.has(i)) return i;
  return sessionCount;
}

/** progress after deleting session `removed`: that index disappears and later indices shift down. */
export function progressAfterSessionDelete(p: unknown, removed: number): number[] {
  return doneSessionIndices(p).filter((i) => i !== removed).map((i) => (i > removed ? i - 1 : i));
}

/** subProg after deleting session `removed` of `courseId`: drops its key and shifts later keys down. Other keys untouched. */
export function subProgAfterSessionDelete(subProg: Record<string, unknown>, courseId: string, removed: number): Record<string, unknown> {
  const prefix = `${courseId}_`;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(subProg || {})) {
    if (!k.startsWith(prefix)) { out[k] = v; continue; }
    const tail = k.slice(prefix.length);
    if (!/^\d+$/.test(tail)) { out[k] = v; continue; }
    const idx = parseInt(tail, 10);
    if (idx === removed) continue;
    out[prefix + (idx > removed ? idx - 1 : idx)] = v;
  }
  return out;
}

/** Whether every leaf of the session is done (and there is at least one). */
export function sessionLeavesAllDone(course: CourseDefinition | undefined, sessionIndex: number): boolean {
  const sess = course?.sessions?.[sessionIndex];
  if (!sess) return false;
  const { done, total } = calculateProgressDeep(sessionTree(sess));
  return total > 0 && done === total;
}

/** Course after applying a new set of finished sessions: sets/clears done, completedOn, completedAt. Same reference when nothing changes. */
export function courseWithCompletion(course: CourseDefinition, doneIdx: number[], todayKey: string): CourseDefinition {
  const n = (course.sessions || []).filter(Boolean).length;
  // A course with no sessions keeps whatever completion metadata it has (ordinary edits must not erase history).
  if (n === 0) return course;
  const complete = Array.from({ length: n }, (_, i) => i).every((i) => doneIdx.includes(i));
  if (complete && !course.done) return { ...course, done: true, completedOn: todayKey, completedAt: Date.now() };
  if (!complete && course.done) return { ...course, done: false, completedOn: null, completedAt: null };
  return course;
}

export function renameCourseSessionDefinition(courses: CourseDefinition[], courseId: string, sessionIndex: number, name: string): CourseDefinition[] {
  const clean = (name || "").trim();
  if (!clean) return courses;
  return courses.map((c) => (c.id !== courseId ? c : { ...c, sessions: (c.sessions || []).map((s, i) => (i === sessionIndex ? { ...s, name: clean } : s)) }));
}

export function renameCourseDefinition(courses: CourseDefinition[], courseId: string, name: string): CourseDefinition[] {
  const clean = (name || "").trim();
  if (!clean) return courses;
  return courses.map((c) => (c.id === courseId ? { ...c, name: clean, nameEn: clean, nameAr: clean } as CourseDefinition : c));
}

/** Average completion percent (0-100) across courses that have sessions; works for array or legacy numeric progress. */
export function coursesProgressPercent(courses: CourseDefinition[], progress: Record<string, unknown>): number {
  const pcts = (courses || [])
    .map((c) => {
      const n = (c.sessions || []).filter(Boolean).length;
      if (!n) return null;
      const done = doneSessionIndices(progress?.[c.id]).filter((i) => i < n).length;
      return (done / n) * 100;
    })
    .filter((x): x is number => x !== null);
  return pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : 0;
}
