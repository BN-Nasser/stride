/** V2: mobile add-bar logic around the shared quickAdd parser. Pure. The parser is INJECTED (pass the real `parseQuickAdd` from ./quickAdd), so this file has no import of quickAdd.ts and works with its current head signature:
 *  parseQuickAdd(input, { now, disable?, dateOrder?, workWeek? }) => { title, dueDate?, dueTime?, repeatRule?, priority?, tags, matches[] }.
 *  Smart parsing is GATED: with `enabled: false` (the default) the text is added as a plain title, exactly like the desktop add-bar before smart add. */
export type QuickKind = "date" | "time" | "repeat" | "priority" | "tag";
export interface QuickMatchLike { kind: QuickKind; start: number; end: number; text: string }
export interface QuickResultLike { title: string; dueDate?: string; dueTime?: string; repeatRule?: unknown; priority?: string; tags: string[]; matches: QuickMatchLike[] }
export type QuickParser = (input: string, opts: { now: string; disable?: QuickKind[]; dateOrder?: "dmy" | "mdy" | "none"; workWeek?: number[] }) => QuickResultLike;

/** Work week for the Arabic "every work day" phrase: Saturday to Thursday (relayed product rule). 0 = Sunday ... 6 = Saturday. The parser's own default is Sunday to Thursday. */
export const WORK_WEEK_SAT_THU: number[] = [6, 0, 1, 2, 3, 4];

export interface AddBarOptions { enabled?: boolean; disabled?: QuickKind[]; dateOrder?: "dmy" | "mdy" | "none"; workWeek?: number[] }
export interface AddBarParse {
  /** Title to create. Never empty when the input has text: if the parser leaves nothing, the trimmed input is the title. */
  title: string; dueDate?: string; dueTime?: string; repeatRule?: unknown; priority?: string; tags: string[];
  /** Recognised phrases (spans in the ORIGINAL input) for chips or highlighting. Empty when gated off. */
  matches: QuickMatchLike[]; smart: boolean; empty: boolean;
}
export function parseAddBar(input: string, parse: QuickParser, today: string, o: AddBarOptions = {}): AddBarParse {
  const text = typeof input === "string" ? input.trim() : "";
  if (!text) return { title: "", tags: [], matches: [], smart: false, empty: true };
  if (!o.enabled) return { title: text, tags: [], matches: [], smart: false, empty: false };
  let r: QuickResultLike;
  try { r = parse(input, { now: today, disable: o.disabled, dateOrder: o.dateOrder, workWeek: o.workWeek || WORK_WEEK_SAT_THU }); } catch { return { title: text, tags: [], matches: [], smart: false, empty: false }; }
  const title = (r.title || "").trim() || text; // "tomorrow" alone stays as the title instead of creating an empty task
  const kept = !(r.title || "").trim();
  return kept ? { title, tags: [], matches: [], smart: false, empty: false } : { title, dueDate: r.dueDate, dueTime: r.dueTime, repeatRule: r.repeatRule, priority: r.priority, tags: [...(r.tags || [])], matches: r.matches || [], smart: true, empty: false };
}
/** Tapping the x on a chip cancels that kind; the phrase then stays in the title on the next parse. */
export const disableKind = (d: readonly QuickKind[], k: QuickKind): QuickKind[] => (d.includes(k) ? [...d] : [...d, k]);
export const enableKind = (d: readonly QuickKind[], k: QuickKind): QuickKind[] => d.filter((x) => x !== k);
/** Split the input into plain and highlighted segments for the add-bar (non-overlapping, in order). */
export function highlightSegments(input: string, matches: readonly QuickMatchLike[]): { text: string; kind?: QuickKind }[] {
  const out: { text: string; kind?: QuickKind }[] = []; let at = 0;
  for (const m of [...matches].sort((a, b) => a.start - b.start)) { if (m.start < at || m.end > input.length || m.end <= m.start) continue; if (m.start > at) out.push({ text: input.slice(at, m.start) }); out.push({ text: input.slice(m.start, m.end), kind: m.kind }); at = m.end; }
  if (at < input.length) out.push({ text: input.slice(at) }); return out;
}

export interface NewTaskEnv { newId: () => string; today: string; nowMs: number }
export interface AddBarDefaults { folderId?: string; priority?: string; dueDate?: string; taskType?: string }
const PRIOS = ["low", "medium", "high", "urgent"];
/** Task object for the add-bar, same defaults as desktop quickAddTask (start = due = chosen date or today, estimate 25, reminder none, not pinned). Parsed fields override the defaults.
 *  `repeat` stays "none": mapping the parser's repeatRule to the stored `repeat` value is the wiring's job (repeatRule is returned on the parse for that). No new stored field is added. */
export function buildTaskFromAdd(p: AddBarParse, env: NewTaskEnv, d: AddBarDefaults = {}): Record<string, unknown> | null {
  if (p.empty || !p.title) return null;
  const due = p.dueDate || d.dueDate || env.today;
  const pr = p.priority && PRIOS.includes(p.priority) ? p.priority : d.priority && PRIOS.includes(d.priority) ? d.priority : "medium";
  const tags = Array.from(new Set(p.tags.map((t) => t.replace(/^#/, "").trim()).filter(Boolean)));
  const t: Record<string, unknown> = { id: env.newId(), title: p.title, priority: pr, startDate: due, dueDate: due, dueTime: p.dueTime || "", repeat: "none", reminder: "none", estimateMin: 25, tags, subtasks: [], note: "", location: "", pinned: false, done: false, createdAt: env.nowMs };
  if (d.folderId) t.folderId = d.folderId; if (d.taskType) t.taskType = d.taskType;
  return t;
}

/** Item 2: one shared gate for smart quick-add. Only an explicit true turns it on. */
export const isSmartQuickAddEnabled = (settings: unknown): boolean =>
  !!settings && typeof settings === "object" && (settings as Record<string, unknown>).smartQuickAdd === true;
