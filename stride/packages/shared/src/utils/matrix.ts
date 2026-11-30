/**
 * Z10: Eisenhower matrix views. Each view has two rules (important, urgent). Classification is read-only.
 * Dragging a task to a quadrant returns a PATCH; the caller applies it. The overdue carry-over is not touched.
 *   quadrant 1 = important and urgent, 2 = important, 3 = urgent, 4 = neither.
 */
import { diffDayKeys } from "./dayKeys";

export type MatrixRule =
  | { kind: "priority"; atLeast: "low" | "medium" | "high" | "urgent" }
  | { kind: "dueWithinDays"; days: number } // overdue counts as within
  | { kind: "tag"; tag: string }
  | { kind: "list"; folderId: string }
  | { kind: "any"; rules: MatrixRule[] }
  | { kind: "all"; rules: MatrixRule[] };

export interface MatrixView {
  id: string;
  name: string;
  important: MatrixRule;
  urgent: MatrixRule;
}
export interface MatrixTask {
  id: string;
  done: boolean;
  priority?: string;
  dueDate?: string;
  tags?: string[];
  folderId?: string;
}

const ORDER = ["low", "medium", "high", "urgent"];

export const DEFAULT_MATRIX_VIEW: MatrixView = {
  id: "default",
  name: "Default",
  important: { kind: "priority", atLeast: "high" },
  urgent: { kind: "dueWithinDays", days: 2 },
};

export function matchesMatrixRule(rule: MatrixRule, t: MatrixTask, today: string): boolean {
  switch (rule.kind) {
    case "priority":
      return ORDER.indexOf(String(t.priority || "low")) >= ORDER.indexOf(rule.atLeast);
    case "dueWithinDays":
      return Boolean(t.dueDate) && diffDayKeys(today, t.dueDate!) <= rule.days;
    case "tag":
      return (t.tags || []).some((x) => x.replace(/^#/, "") === rule.tag.replace(/^#/, ""));
    case "list":
      return t.folderId === rule.folderId;
    case "any":
      return rule.rules.some((r) => matchesMatrixRule(r, t, today));
    case "all":
      return rule.rules.length > 0 && rule.rules.every((r) => matchesMatrixRule(r, t, today));
  }
}

export function quadrantOf(view: MatrixView, t: MatrixTask, today: string): 1 | 2 | 3 | 4 {
  const imp = matchesMatrixRule(view.important, t, today);
  const urg = matchesMatrixRule(view.urgent, t, today);
  return imp && urg ? 1 : imp ? 2 : urg ? 3 : 4;
}

export function buildMatrix(view: MatrixView, tasks: MatrixTask[], today: string) {
  const q: Record<1 | 2 | 3 | 4, string[]> = { 1: [], 2: [], 3: [], 4: [] };
  for (const t of tasks) if (!t.done) q[quadrantOf(view, t, today)].push(t.id);
  return q;
}

/** What to change so a task lands in `target`. Returns null for a rule this code cannot satisfy by editing one task field. */
export function patchToReach(view: MatrixView, t: MatrixTask, target: 1 | 2 | 3 | 4, today: string): Partial<MatrixTask> | null {
  const wantImp = target === 1 || target === 2;
  const wantUrg = target === 1 || target === 3;
  const patch: Partial<MatrixTask> = {};
  const fix = (rule: MatrixRule, want: boolean): boolean => {
    const now = matchesMatrixRule(rule, t, today);
    if (now === want) return true;
    if (rule.kind === "priority") {
      patch.priority = want ? rule.atLeast : ORDER[Math.max(0, ORDER.indexOf(rule.atLeast) - 1)];
      return true;
    }
    if (rule.kind === "dueWithinDays") {
      if (want) {
        const [y, m, d] = today.split("-").map(Number);
        const dt = new Date(Date.UTC(y, m - 1, d + rule.days));
        patch.dueDate = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
      } else {
        const [y, m, d] = today.split("-").map(Number);
        const dt = new Date(Date.UTC(y, m - 1, d + rule.days + 1));
        patch.dueDate = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
      }
      return true;
    }
    if (rule.kind === "tag") {
      const tags = (t.tags || []).filter((x) => x.replace(/^#/, "") !== rule.tag.replace(/^#/, ""));
      patch.tags = want ? [...tags, rule.tag.replace(/^#/, "")] : tags;
      return true;
    }
    return false; // list, any, all: not safe to edit automatically
  };
  const a = fix(view.important, wantImp);
  const b = fix(view.urgent, wantUrg);
  return a && b ? patch : null;
}
