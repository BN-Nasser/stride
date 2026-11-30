// Pure appliers for Quick Capture plan ops (main window only). Ops come from shared planSave; no new stored fields.
// createNote / createCourse skip when their id exists. appendToNote / addCourseSubtask cannot see their own repeat: the applied ledger guards them.
import { addCourseSubtask, appendHtml, INBOX_FOLDER_ID, FIRST_SECTION_NAME } from "@stride/shared";

const mkNote = (op, folderId) => ({ id: op.id, title: op.title, html: op.html, folderId, created: new Date(op.createdAt || Date.now()).toISOString().slice(0, 10), updatedAt: op.updatedAt || Date.now(), attachments: [], icon: "file-text", images: [] });
const NOTE_OPS = ["createNote", "appendToNote"]; const COURSE_OPS = ["createCourse", "addCourseSubtask"];
export const opsTouchNotes = (ops) => ops.some((o) => NOTE_OPS.includes(o.op));
export const opsTouchCourses = (ops) => ops.some((o) => COURSE_OPS.includes(o.op));

/** raw = value of mlpv4_notes (array, or {notes, folders}); the shape is kept. */
export function applyNoteOps(raw, ops) {
  const isObj = raw && typeof raw === "object" && !Array.isArray(raw) && Array.isArray(raw.notes);
  const store = isObj ? raw : { notes: Array.isArray(raw) ? raw : [], folders: [] };
  const folderIds = new Set((store.folders || []).map((f) => f.id));
  let notes = store.notes; let changed = false;
  for (const op of ops) {
    if (op.op === "createNote") {
      if (notes.some((n) => n.id === op.id)) continue;
      const fid = op.folderId === INBOX_FOLDER_ID || folderIds.has(op.folderId) || !isObj ? op.folderId : INBOX_FOLDER_ID;
      notes = [mkNote(op, fid), ...notes]; changed = true;
    } else if (op.op === "appendToNote") {
      const hit = notes.find((n) => n.id === op.noteId); if (!hit) continue;
      notes = notes.map((n) => (n === hit ? { ...n, html: appendHtml(n.html, op.html), updatedAt: op.updatedAt || Date.now() } : n)); changed = true;
    }
  }
  if (!changed) return raw;
  return isObj ? { ...store, notes } : notes;
}

export function applyCourseOps(courses, ops) {
  let list = Array.isArray(courses) ? courses : []; let changed = false;
  for (const op of ops) {
    if (op.op === "createCourse") {
      if (list.some((c) => c.id === op.id)) continue;
      list = [...list, { id: op.id, name: op.name, sessions: (op.sessions || []).map((s) => ({ name: s.name, subs: [...(s.subs || [])] })) }]; changed = true;
    } else if (op.op === "addCourseSubtask") {
      const c = list.find((x) => x.id === op.courseId); if (!c) continue;
      if (op.createSession && !(c.sessions || []).length) list = list.map((x) => (x === c ? { ...x, sessions: [{ name: FIRST_SECTION_NAME, subs: [] }] } : x));
      const cc = list.find((x) => x.id === op.courseId); const si = cc.sessions && cc.sessions[op.sessionIndex] ? op.sessionIndex : 0;
      if (!cc.sessions || !cc.sessions[si]) continue;
      list = addCourseSubtask(list, op.courseId, si, op.title, null); changed = true;
    }
  }
  return changed ? list : courses;
}
