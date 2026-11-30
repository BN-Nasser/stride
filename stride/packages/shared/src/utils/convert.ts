/**
 * Z19: convert a task to a note and a note to a task. Pure logic, no I/O.
 * Check lines in a note use "- [ ] text" and "- [x] text". Indent two spaces per level.
 * The caller supplies ids and the clock so tests are deterministic. Converting never deletes the source:
 * the caller decides whether to keep or remove it after the user confirms.
 */
import type { StrideNote, StrideTask, SubtaskNode } from "../types";

export interface ConvertCtx {
  newId: () => string;
  now: () => number;
}

function subtasksToLines(nodes: SubtaskNode[] = [], depth = 0, out: string[] = []): string[] {
  for (const n of nodes || []) {
    out.push(`${"  ".repeat(depth)}- [${n.done ? "x" : " "}] ${n.title}`);
    subtasksToLines(n.subtasks || [], depth + 1, out);
  }
  return out;
}

export function taskToNote(task: StrideTask, ctx: ConvertCtx): StrideNote {
  const parts: string[] = [];
  if (task.note && task.note.trim()) parts.push(task.note.trim());
  const lines = subtasksToLines(task.subtasks);
  if (lines.length) parts.push(lines.join("\n"));
  const meta: string[] = [];
  if (task.dueDate) meta.push(`Due: ${task.dueDate}${task.dueTime ? " " + task.dueTime : ""}`);
  if (task.tags && task.tags.length) meta.push(task.tags.map((t) => `#${String(t).replace(/^#/, "")}`).join(" "));
  if (meta.length) parts.push(meta.join("\n"));
  const t = ctx.now();
  return { id: ctx.newId(), title: task.title || "Untitled", body: parts.join("\n\n"), createdAt: t, updatedAt: t };
}

const CHECK_RE = /^(\s*)- \[( |x|X)\] (.*)$/;

/** Parses check lines into a subtask tree. Returns the tree and the remaining plain text. */
export function parseCheckLines(body: string, newId: () => string): { subtasks: SubtaskNode[]; rest: string } {
  const root: SubtaskNode[] = [];
  const stack: { depth: number; node: SubtaskNode }[] = [];
  const rest: string[] = [];
  for (const raw of String(body ?? "").split("\n")) {
    const m = CHECK_RE.exec(raw.replace(/\t/g, "  "));
    if (!m) {
      rest.push(raw);
      continue;
    }
    const depth = Math.floor(m[1].length / 2);
    const node: SubtaskNode = { id: newId(), title: m[3].trim(), done: m[2] !== " ", subtasks: [] };
    if (!node.title) continue;
    while (stack.length && stack[stack.length - 1].depth >= depth) stack.pop();
    if (stack.length) stack[stack.length - 1].node.subtasks.push(node);
    else root.push(node);
    stack.push({ depth, node });
  }
  return { subtasks: root, rest: rest.join("\n").replace(/\n{3,}/g, "\n\n").trim() };
}

export function noteToTask(note: StrideNote, ctx: ConvertCtx): StrideTask {
  const { subtasks, rest } = parseCheckLines(note.body ?? "", ctx.newId);
  return {
    id: ctx.newId(),
    title: (note.title || "").trim() || rest.split("\n")[0]?.slice(0, 80) || "Untitled",
    priority: "medium",
    tags: [],
    subtasks,
    note: rest,
    done: false,
    createdAt: ctx.now(),
  };
}
