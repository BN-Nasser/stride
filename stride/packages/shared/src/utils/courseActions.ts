// C1/C2: pure course actions (no new stored fields) on { courseDefs, progress, subProg }. No store, no I/O. Ids and time are injected.
// Mirrors desktop useCourseActions semantics, with index-keyed state (progress, subProg) kept coherent on every session change.
import type { CourseDefinition, CourseSession, SubtaskNode } from '../types';
import { normalizeSubtasks } from './subtasks';
import { courseWithCompletion, doneSessionIndices, progressAfterSessionDelete, sessionLeavesAllDone, subProgAfterSessionDelete, withSessionDone } from '../firebase/courses';

export interface CourseState { courseDefs: CourseDefinition[]; progress: Record<string, number | number[]>; subProg: Record<string, unknown> }
export interface Env { newId: () => string; todayKey: string; now: number }
export type CourseResult = { ok: true; state: CourseState; info?: any } | { ok: false; error: 'not-found' | 'locked' | 'invalid' };

const tree = (s: CourseSession): SubtaskNode[] => normalizeSubtasks((s.subtasks ?? (s.subs as unknown[] | undefined) ?? []) as unknown[]);
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const cloneIds = (subs: SubtaskNode[], newId: () => string): SubtaskNode[] => (subs || []).map((s) => ({ ...s, id: `sub_${newId()}`, subtasks: cloneIds(s.subtasks || [], newId) }));
const ok = (state: CourseState, info?: any): CourseResult => ({ ok: true, state, info });
const find = (st: CourseState, id: string) => st.courseDefs.find((c) => c.id === id);
const setCourse = (st: CourseState, c: CourseDefinition): CourseState => ({ ...st, courseDefs: st.courseDefs.map((x) => (x.id === c.id ? c : x)) });
export const isCourseLocked = (c: CourseDefinition | undefined): boolean => !!c?.locked;

/** Completion recomputed for a course from progress[course] (same rule as desktop checkCourseCompletion). */
function recompute(st: CourseState, courseId: string, env: Env): CourseState {
  const c = find(st, courseId); if (!c) return st;
  const next = courseWithCompletion(c, doneSessionIndices(st.progress[courseId]), env.todayKey);
  return next === c ? st : setCourse(st, next);
}

/* ---------- course fields (existing fields only: name, color, iconKey; no new stored fields) ---------- */
export interface CoursePatch { name?: string; color?: string; iconKey?: string }
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export function patchCourse(st: CourseState, courseId: string, patch: CoursePatch): CourseResult {
  const c = find(st, courseId); if (!c) return { ok: false, error: 'not-found' };
  if (c.locked) return { ok: false, error: 'locked' };
  const n: any = { ...c };
  if (patch.name !== undefined) { const nm = patch.name.trim(); if (!nm) return { ok: false, error: 'invalid' }; n.name = nm; n.nameEn = nm; n.nameAr = nm; }
  if (patch.color !== undefined) { if (!/^#[0-9a-fA-F]{6}$/.test(patch.color)) return { ok: false, error: 'invalid' }; n.color = patch.color; }
  if (patch.iconKey !== undefined) n.iconKey = patch.iconKey;
  return ok(setCourse(st, n));
}
/** Lock only toggles the flag; every edit action above and below refuses a locked course (except unlock itself). */
export function setCourseLocked(st: CourseState, courseId: string, locked: boolean): CourseResult {
  const c = find(st, courseId); if (!c) return { ok: false, error: 'not-found' };
  return ok(setCourse(st, { ...c, locked }));
}
export function patchSubtask(st: CourseState, courseId: string, si: number, subId: string, patch: { title?: string; priority?: string; dueDate?: string; note?: string }): CourseResult {
  const c = find(st, courseId); const s = c?.sessions?.[si]; if (!c || !s) return { ok: false, error: 'not-found' }; if (c.locked) return { ok: false, error: 'locked' };
  const allowed: any = {}; for (const k of ['title', 'priority', 'dueDate', 'note'] as const) if (patch[k] !== undefined) allowed[k] = patch[k];
  if (allowed.title !== undefined && !String(allowed.title).trim()) return { ok: false, error: 'invalid' };
  if (allowed.dueDate && !DATE_RE.test(allowed.dueDate)) return { ok: false, error: 'invalid' };
  const walk = (subs: SubtaskNode[]): SubtaskNode[] => subs.map((x) => (x.id === subId ? { ...x, ...allowed } : { ...x, subtasks: walk(x.subtasks || []) }));
  const sessions = c.sessions.map((x, i) => (i === si ? { ...x, subtasks: walk(tree(x)) } : x));
  return ok(setCourse(st, { ...c, sessions }));
}

/* ---------- reorder ---------- */
export function reorderCourses(st: CourseState, fromId: string, toId: string): CourseResult {
  const arr = [...st.courseDefs]; const fi = arr.findIndex((c) => c.id === fromId), ti = arr.findIndex((c) => c.id === toId);
  if (fi < 0 || ti < 0) return { ok: false, error: 'not-found' }; if (fi === ti) return ok(st);
  const [m] = arr.splice(fi, 1); arr.splice(ti, 0, m); return ok({ ...st, courseDefs: arr });
}
const shiftIdx = (idx: number, from: number, to: number): number => (idx === from ? to : from < to && idx > from && idx <= to ? idx - 1 : from > to && idx >= to && idx < from ? idx + 1 : idx);
export function reorderSessions(st: CourseState, courseId: string, from: number, to: number): CourseResult {
  const c = find(st, courseId); if (!c) return { ok: false, error: 'not-found' }; if (c.locked) return { ok: false, error: 'locked' };
  const s = [...(c.sessions || [])]; if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 || from >= s.length || to >= s.length) return { ok: false, error: 'invalid' };
  if (from === to) return ok(st);
  const [m] = s.splice(from, 1); s.splice(to, 0, m);
  const pf = `${courseId}_`; const sp: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(st.subProg)) { const t = k.startsWith(pf) ? k.slice(pf.length) : null; if (t == null || !/^\d+$/.test(t)) { sp[k] = v; continue; } sp[pf + shiftIdx(parseInt(t, 10), from, to)] = v; }
  const prog = doneSessionIndices(st.progress[courseId]).map((i) => shiftIdx(i, from, to)).sort((a, b) => a - b);
  return ok({ courseDefs: st.courseDefs.map((x) => (x.id === courseId ? { ...c, sessions: s } : x)), progress: { ...st.progress, [courseId]: prog }, subProg: sp });
}
export function reorderSubtasks(st: CourseState, courseId: string, si: number, fromId: string, toId: string): CourseResult {
  const c = find(st, courseId); const s = c?.sessions?.[si]; if (!c || !s) return { ok: false, error: 'not-found' }; if (c.locked) return { ok: false, error: 'locked' };
  const subs = tree(s); const fi = subs.findIndex((x) => x.id === fromId), ti = subs.findIndex((x) => x.id === toId);
  if (fi < 0 || ti < 0) return { ok: false, error: 'not-found' }; if (fi === ti) return ok(st);
  const [m] = subs.splice(fi, 1); subs.splice(ti, 0, m);
  return ok(setCourse(st, { ...c, sessions: c.sessions.map((x, i) => (i === si ? { ...x, subtasks: subs } : x)) }));
}

/* ---------- move / duplicate / copy ---------- */
export function moveCourseToFolder(st: CourseState, courseId: string, folderId: string, pageId: string | null = null): CourseResult {
  const c = find(st, courseId); if (!c) return { ok: false, error: 'not-found' }; if (c.locked) return { ok: false, error: 'locked' };
  return ok(setCourse(st, { ...c, folderId, pageId }));
}
/** Duplicate: new id, unlocked, not done, all leaves reset to not done, progress empty. Name unchanged (desktop behaviour). */
export function duplicateCourse(st: CourseState, courseId: string, folderId: string | undefined, pageId: string | null, env: Env): CourseResult {
  const src = find(st, courseId); if (!src) return { ok: false, error: 'not-found' };
  const id = `course_${env.newId()}`; const resetTree = (subs: SubtaskNode[]): SubtaskNode[] => cloneIds(subs, env.newId).map(function f(n: SubtaskNode): SubtaskNode { return { ...n, done: false, subtasks: (n.subtasks || []).map(f) }; });
  const copy: CourseDefinition = { ...clone(src), id, folderId: folderId ?? src.folderId, pageId, locked: false, done: false, completedOn: null, completedAt: null, sessions: (src.sessions || []).map((s) => ({ ...clone(s), subs: undefined, subtasks: resetTree(tree(s)) })) } as any;
  return ok({ ...st, courseDefs: [...st.courseDefs, copy], progress: { ...st.progress, [id]: [] } }, { newCourseId: id });
}
function takeSession(st: CourseState, courseId: string, si: number, env: Env): { st: CourseState; session: CourseSession } | null {
  const c = find(st, courseId); const s = c?.sessions?.[si]; if (!c || !s) return null;
  let n = setCourse(st, { ...c, sessions: c.sessions.filter((_, i) => i !== si) });
  n = { ...n, progress: { ...n.progress, [courseId]: progressAfterSessionDelete(n.progress[courseId], si) }, subProg: subProgAfterSessionDelete(n.subProg, courseId, si) };
  return { st: recompute(n, courseId, env), session: s };
}
function giveSession(st: CourseState, courseId: string, session: CourseSession, env: Env): CourseState {
  const c = find(st, courseId)!; const idx = (c.sessions || []).length; let n = setCourse(st, { ...c, sessions: [...(c.sessions || []), session] });
  const marked = sessionLeavesAllDone({ ...c, sessions: [...(c.sessions || []), session] } as CourseDefinition, idx);
  n = { ...n, progress: { ...n.progress, [courseId]: withSessionDone(n.progress[courseId], idx, marked) } };
  return recompute(n, courseId, env);
}
export function moveSessionToCourse(st: CourseState, srcId: string, si: number, dstId: string, env: Env): CourseResult {
  const a = find(st, srcId), b = find(st, dstId); if (!a || !b || !a.sessions?.[si]) return { ok: false, error: 'not-found' }; if (a.locked || b.locked) return { ok: false, error: 'locked' };
  if (srcId === dstId) return { ok: false, error: 'invalid' };
  const t = takeSession(st, srcId, si, env)!; return ok(giveSession(t.st, dstId, t.session, env));
}
export function copySessionToCourse(st: CourseState, srcId: string, si: number, dstId: string, env: Env): CourseResult {
  const a = find(st, srcId), b = find(st, dstId); const s = a?.sessions?.[si]; if (!a || !b || !s) return { ok: false, error: 'not-found' }; if (b.locked) return { ok: false, error: 'locked' };
  return ok(giveSession(st, dstId, { ...clone(s), subs: undefined, subtasks: cloneIds(tree(s), env.newId) } as any, env));
}
export function moveSessionToNewCourse(st: CourseState, srcId: string, si: number, folderId: string | undefined, pageId: string | null, name: string, env: Env): CourseResult {
  const a = find(st, srcId); if (!a || !a.sessions?.[si]) return { ok: false, error: 'not-found' }; if (a.locked) return { ok: false, error: 'locked' };
  const nm = name.trim(); if (!nm) return { ok: false, error: 'invalid' };
  const t = takeSession(st, srcId, si, env)!; const id = `course_${env.newId()}`;
  const c: CourseDefinition = { id, name: nm, folderId, pageId, color: a.color, iconKey: a.iconKey, locked: false, sessions: [] } as any;
  return ok(giveSession({ ...t.st, courseDefs: [...t.st.courseDefs, c], progress: { ...t.st.progress, [id]: [] } }, id, t.session, env), { newCourseId: id });
}
/** Move/copy one task (top-level subtask of a session) to another session, or to a new section named newSectionName. */
export function moveTask(st: CourseState, srcId: string, si: number, taskId: string, dstId: string, di: number, newSection: string | null, copy: boolean, env: Env): CourseResult {
  const a = find(st, srcId), b = find(st, dstId); const s = a?.sessions?.[si]; if (!a || !b || !s) return { ok: false, error: 'not-found' };
  if (a.locked && !copy) return { ok: false, error: 'locked' }; if (b.locked) return { ok: false, error: 'locked' };
  const task = tree(s).find((x) => x.id === taskId); if (!task) return { ok: false, error: 'not-found' };
  if (!newSection && !b.sessions?.[di]) return { ok: false, error: 'not-found' };
  let n = st;
  if (!copy) n = setCourse(n, { ...a, sessions: a.sessions.map((x, i) => (i === si ? { ...x, subtasks: tree(x).filter((t) => t.id !== taskId) } : x)) });
  const moved: SubtaskNode = copy ? { ...task, id: `sub_${env.newId()}`, done: false, subtasks: cloneIds(task.subtasks || [], env.newId) } : task;
  const bb = find(n, dstId)!; let sessions = [...(bb.sessions || [])];
  if (newSection) sessions = [...sessions, { name: newSection.trim() || 'Section', subtasks: [moved] } as any]; else sessions = sessions.map((x, i) => (i === di ? { ...x, subtasks: [...tree(x), moved] } : x));
  n = setCourse(n, { ...bb, sessions });
  const touch = (state: CourseState, cid: string) => { const c = find(state, cid)!; let p = state.progress[cid]; (c.sessions || []).forEach((_, i) => { p = withSessionDone(p, i, sessionLeavesAllDone(c, i)); }); return recompute({ ...state, progress: { ...state.progress, [cid]: doneSessionIndices(p) } }, cid, env); };
  n = touch(n, dstId); if (!copy && srcId !== dstId) n = touch(n, srcId);
  return ok(n);
}
export function moveTaskToNewCourse(st: CourseState, srcId: string, si: number, taskId: string, folderId: string | undefined, pageId: string | null, name: string, env: Env): CourseResult {
  const a = find(st, srcId); const s = a?.sessions?.[si]; if (!a || !s) return { ok: false, error: 'not-found' }; if (a.locked) return { ok: false, error: 'locked' };
  const nm = name.trim(); if (!nm) return { ok: false, error: 'invalid' }; const task = tree(s).find((x) => x.id === taskId); if (!task) return { ok: false, error: 'not-found' };
  const id = `course_${env.newId()}`; const c: CourseDefinition = { id, name: nm, folderId, pageId, color: a.color, iconKey: a.iconKey, locked: false, sessions: [{ name: 'Session 1', subtasks: [] } as any] } as any;
  const withNew: CourseState = { ...st, courseDefs: [...st.courseDefs, c], progress: { ...st.progress, [id]: [] } };
  return moveTask(withNew, srcId, si, taskId, id, 0, null, false, env);
}

/** Copy one session into a brand-new course, leaving the source course untouched. */
export function copySessionToNewCourse(st: CourseState, srcId: string, si: number, folderId: string | undefined, pageId: string | null, name: string, env: Env): CourseResult {
  const a = find(st, srcId); const s = a?.sessions?.[si]; if (!a || !s) return { ok: false, error: 'not-found' };
  const nm = name.trim(); if (!nm) return { ok: false, error: 'invalid' };
  const id = `course_${env.newId()}`;
  const c: CourseDefinition = { id, name: nm, folderId, pageId, color: a.color, iconKey: a.iconKey, locked: false, sessions: [] } as any;
  const session = { ...clone(s), subs: undefined, subtasks: cloneIds(tree(s), env.newId) } as any;
  return ok(giveSession({ ...st, courseDefs: [...st.courseDefs, c], progress: { ...st.progress, [id]: [] } }, id, session, env), { newCourseId: id });
}
/** Copy one task into a brand-new course, leaving the source course untouched. */
export function copyTaskToNewCourse(st: CourseState, srcId: string, si: number, taskId: string, folderId: string | undefined, pageId: string | null, name: string, env: Env): CourseResult {
  const a = find(st, srcId); const s = a?.sessions?.[si]; if (!a || !s) return { ok: false, error: 'not-found' };
  const nm = name.trim(); if (!nm) return { ok: false, error: 'invalid' };
  const task = tree(s).find((x) => x.id === taskId); if (!task) return { ok: false, error: 'not-found' };
  const id = `course_${env.newId()}`;
  const c: CourseDefinition = { id, name: nm, folderId, pageId, color: a.color, iconKey: a.iconKey, locked: false, sessions: [{ name: 'Session 1', subtasks: [] } as any] } as any;
  const withNew: CourseState = { ...st, courseDefs: [...st.courseDefs, c], progress: { ...st.progress, [id]: [] } };
  return moveTask(withNew, srcId, si, taskId, id, 0, null, true, env);
}

/* ---------- export / convert to standalone tasks ---------- */
export interface StandaloneTaskSeed { id: string; title: string; folderId?: string; priority: string; dueDate?: string; note: string; tags: string[]; subtasks: SubtaskNode[]; createdAt: number }
const seed = (sub: SubtaskNode, c: CourseDefinition, sessionName: string | null, env: Env): StandaloneTaskSeed => ({
  id: `task_${env.newId()}`, title: sub.title || 'Untitled', folderId: c.folderId, priority: sub.priority || 'medium', dueDate: sub.dueDate || undefined,
  note: sub.note || '', tags: sessionName == null ? [] : [`from:${c.name}`, sessionName], subtasks: cloneIds(sub.subtasks || [], env.newId), createdAt: env.now,
});
/** Export every top-level task of every session as a standalone task seed (the caller fills the rest of StrideTask defaults). Course unchanged. */
export function exportCourseAsTasks(st: CourseState, courseId: string, env: Env): { ok: true; tasks: StandaloneTaskSeed[] } | { ok: false; error: 'not-found' } {
  const c = find(st, courseId); if (!c) return { ok: false, error: 'not-found' };
  return { ok: true, tasks: (c.sessions || []).flatMap((s) => tree(s).map((x) => seed(x, c, s.name, env))) };
}
/** Convert one task to a standalone task and remove it from the course (course completion recomputed). Locked course refuses. */
export function convertTaskToStandalone(st: CourseState, courseId: string, si: number, taskId: string, env: Env): { ok: true; state: CourseState; task: StandaloneTaskSeed } | { ok: false; error: 'not-found' | 'locked' } {
  const c = find(st, courseId); const s = c?.sessions?.[si]; if (!c || !s) return { ok: false, error: 'not-found' }; if (c.locked) return { ok: false, error: 'locked' };
  const sub = tree(s).find((x) => x.id === taskId); if (!sub) return { ok: false, error: 'not-found' };
  let n = setCourse(st, { ...c, sessions: c.sessions.map((x, i) => (i === si ? { ...x, subtasks: tree(x).filter((t) => t.id !== taskId) } : x)) });
  const cc = find(n, courseId)!; n = recompute({ ...n, progress: { ...n.progress, [courseId]: withSessionDone(n.progress[courseId], si, sessionLeavesAllDone(cc, si)) } }, courseId, env);
  return { ok: true, state: n, task: seed(sub, c, null, env) };
}

/* ---------- reset progress ---------- */
/** Reset: all leaves not done, progress empty, subProg keys of this course dropped, done/completedOn/completedAt cleared. Structure kept. */
export function resetCourseProgress(st: CourseState, courseId: string): CourseResult {
  const c = find(st, courseId); if (!c) return { ok: false, error: 'not-found' }; if (c.locked) return { ok: false, error: 'locked' };
  const undone = (subs: SubtaskNode[]): SubtaskNode[] => subs.map((x) => ({ ...x, done: false, subtasks: undone(x.subtasks || []) }));
  const sub: Record<string, unknown> = {}; for (const [k, v] of Object.entries(st.subProg)) if (!k.startsWith(`${courseId}_`)) sub[k] = v;
  return ok({ courseDefs: st.courseDefs.map((x) => (x.id === courseId ? { ...c, done: false, completedOn: null, completedAt: null, sessions: c.sessions.map((s) => ({ ...s, subtasks: undone(tree(s)) })) } : x)), progress: { ...st.progress, [courseId]: [] }, subProg: sub });
}
