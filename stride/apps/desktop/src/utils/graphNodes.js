// Real graph nodes/links only: tasks, courses, their sessions, habits and
// (when "Task stages" is on) task subtasks. Links exist only for real
// containment (course -> session, task -> subtask) or a shared tag between
// a task and a course. The More hub count and the graph header both read
// this builder, so the number in More always equals the nodes drawn.
export const GRAPH_PREFS_DEFAULT = {
  showLocked: true,
  showHabits: true,
  showCourses: true,
  showTaskStages: true,
  showCompletionPanel: true,
};

const nameOf = (x) => String(x?.name || x?.nameEn || x?.nameAr || x?.title || "").trim();

export function buildGraphNodes({ tasks = [], courses = [], habits = [], prefs = {}, progress = {}, todayHabits = {} } = {}) {
  const p = { ...GRAPH_PREFS_DEFAULT, ...(prefs || {}) };
  const nodes = [];
  const links = [];
  const byId = new Map();
  const add = (node) => { if (!byId.has(node.id)) { byId.set(node.id, node); nodes.push(node); } return byId.get(node.id); };
  const link = (a, b, kind) => { if (byId.has(a) && byId.has(b) && a !== b) links.push({ source: a, target: b, kind }); };

  const shownCourses = p.showCourses ? (courses || []).filter(c => c && (p.showLocked || !c.locked)) : [];
  for (const c of shownCourses) {
    const sessions = (c.sessions || []).filter(Boolean);
    const prog = progress?.[c.id];
    const sessDone = (idx) => Array.isArray(prog) ? prog.includes(idx) : (prog || 0) > idx;
    add({ id: `course:${c.id}`, type: "course", label: nameOf(c) || "Course", done: sessions.length > 0 && sessions.every((_, i) => sessDone(i)), color: c.color || null, tags: c.tags || [] });
    sessions.forEach((s, i) => {
      add({ id: `session:${c.id}:${i}`, type: "session", label: nameOf(s) || `Session ${i + 1}`, done: sessDone(i) });
      link(`course:${c.id}`, `session:${c.id}:${i}`, "contains");
    });
  }

  for (const task of (tasks || []).filter(Boolean)) {
    add({ id: `task:${task.id}`, type: "task", label: nameOf(task) || "Task", done: !!task.done, tags: task.tags || [] });
    if (p.showTaskStages) {
      (task.subtasks || []).filter(Boolean).forEach((sub, i) => {
        const sid = `subtask:${task.id}:${sub.id || i}`;
        add({ id: sid, type: "subtask", label: nameOf(sub) || "Subtask", done: !!sub.done });
        link(`task:${task.id}`, sid, "contains");
      });
    }
  }

  if (p.showHabits) {
    for (const h of (habits || []).filter(Boolean)) {
      add({ id: `habit:${h.id}`, type: "habit", label: nameOf(h) || "Habit", done: Boolean(todayHabits?.[h.id]), color: h.color || null });
    }
  }

  // Shared-tag links between tasks and courses (a real relation in the data).
  const courseNodes = nodes.filter(n => n.type === "course" && (n.tags || []).length);
  for (const n of nodes.filter(n => n.type === "task" && (n.tags || []).length)) {
    for (const c of courseNodes) {
      if ((n.tags || []).some(tag => (c.tags || []).includes(tag))) link(n.id, c.id, "tag");
    }
  }

  const counts = { task: 0, course: 0, session: 0, habit: 0, subtask: 0, done: 0, total: nodes.length, links: links.length };
  for (const n of nodes) { counts[n.type] += 1; if (n.done) counts.done += 1; }
  return { nodes, links, counts, prefs: p };
}
