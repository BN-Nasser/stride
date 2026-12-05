// Item 2: task templates. Device-local content templates for the add bar.
// A template draft is a STRICT WHITELIST of plain task fields: nothing
// synced-only (ids, folderId, pageId, done, createdAt, completedOn/At,
// order keys) and nothing secret can ride in a template, by construction.
export const TEMPLATE_DRAFT_FIELDS = [
  "title",
  "priority",
  "taskType",
  "tags",
  "estimateMin",
  "subtasks",
  "note",
  "location",
  "repeat",
  "reminderList",
] as const;

export type TemplateDraftField = (typeof TEMPLATE_DRAFT_FIELDS)[number];

export interface TaskTemplateDraft {
  title?: string;
  priority?: string;
  taskType?: string;
  tags?: string[];
  estimateMin?: number;
  subtasks?: { title: string }[];
  note?: string;
  location?: string;
  repeat?: string;
  reminderList?: string[];
}

export interface TaskTemplate {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  draft: TaskTemplateDraft;
}

export const MAX_TEMPLATES = 50;
const MAX_NAME = 60;
const MAX_TEXT = 500;

const cleanText = (v: unknown, max: number): string | undefined => {
  if (typeof v !== "string") return undefined;
  const s = v.trim().slice(0, max);
  return s ? s : undefined;
};

const cleanTags = (v: unknown): string[] | undefined => {
  if (!Array.isArray(v)) return undefined;
  const out = v.filter((t): t is string => typeof t === "string").map((t) => t.trim().slice(0, 40)).filter(Boolean).slice(0, 10);
  return out.length ? out : undefined;
};

const cleanSubtasks = (v: unknown): { title: string }[] | undefined => {
  if (!Array.isArray(v)) return undefined;
  const out = v
    .map((s) => (typeof s === "string" ? s : (s && typeof s === "object" ? (s as any).title : "")))
    .map((t) => (typeof t === "string" ? t.trim().slice(0, 120) : ""))
    .filter(Boolean)
    .slice(0, 20)
    .map((title) => ({ title }));
  return out.length ? out : undefined;
};

/** Keeps only whitelisted draft fields, cleaned. Anything else is dropped, so
 *  synced-only fields (id, folderId, done, createdAt, ...) and secrets never
 *  enter a template even if a caller passes a whole task object. */
export function normalizeTemplateDraft(raw: unknown): TaskTemplateDraft {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const out: TaskTemplateDraft = {};
  const title = cleanText(src.title, 200);
  if (title) out.title = title;
  const priority = cleanText(src.priority, 20);
  if (priority) out.priority = priority;
  const taskType = cleanText(src.taskType, 20);
  if (taskType) out.taskType = taskType;
  const tags = cleanTags(src.tags);
  if (tags) out.tags = tags;
  if (typeof src.estimateMin === "number" && Number.isFinite(src.estimateMin) && src.estimateMin > 0) out.estimateMin = Math.min(Math.round(src.estimateMin), 1440);
  const subtasks = cleanSubtasks(src.subtasks);
  if (subtasks) out.subtasks = subtasks;
  const note = cleanText(src.note, MAX_TEXT);
  if (note) out.note = note;
  const location = cleanText(src.location, 120);
  if (location) out.location = location;
  const repeat = cleanText(src.repeat, 20);
  if (repeat) out.repeat = repeat;
  if (Array.isArray(src.reminderList)) {
    const rl = src.reminderList.filter((r): r is string => typeof r === "string").slice(0, 4);
    if (rl.length) out.reminderList = rl;
  }
  return out;
}

export function normalizeTemplate(raw: unknown, now: number): TaskTemplate | null {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null;
  if (!src) return null;
  const id = typeof src.id === "string" && /^tpl_[a-z0-9_]+$/.test(src.id) ? src.id.slice(0, 40) : null;
  const name = cleanText(src.name, MAX_NAME);
  if (!id || !name) return null;
  const createdAt = typeof src.createdAt === "number" && Number.isFinite(src.createdAt) ? src.createdAt : now;
  const updatedAt = typeof src.updatedAt === "number" && Number.isFinite(src.updatedAt) ? src.updatedAt : createdAt;
  return { id, name, createdAt, updatedAt, draft: normalizeTemplateDraft(src.draft) };
}

export function normalizeTemplateMap(raw: unknown, now: number): Record<string, TaskTemplate> {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const out: Record<string, TaskTemplate> = {};
  for (const k of Object.keys(src)) {
    const t = normalizeTemplate(src[k], now);
    if (t && t.id === k) out[k] = t;
  }
  return out;
}

export function listTemplates(map: Record<string, TaskTemplate>): TaskTemplate[] {
  return Object.values(map).sort((a, b) => a.name.localeCompare(b.name));
}

export function templateNameTaken(map: Record<string, TaskTemplate>, name: string, exceptId?: string): boolean {
  const n = name.trim().toLowerCase();
  return Object.values(map).some((t) => t.id !== exceptId && t.name.trim().toLowerCase() === n);
}

/** Insert or overwrite-by-name. Overwrite keeps the existing entry's id and createdAt. */
export function upsertTemplate(map: Record<string, TaskTemplate>, name: string, draft: unknown, now: number, makeId: () => string): Record<string, TaskTemplate> {
  const clean = normalizeTemplateMap(map, now);
  const n = name.trim().slice(0, MAX_NAME);
  if (!n) return clean;
  const existing = Object.values(clean).find((t) => t.name.trim().toLowerCase() === n.toLowerCase());
  const id = existing ? existing.id : makeId();
  const entry: TaskTemplate = { id, name: n, createdAt: existing ? existing.createdAt : now, updatedAt: now, draft: normalizeTemplateDraft(draft) };
  const next = { ...clean, [id]: entry };
  const ids = Object.keys(next);
  if (ids.length > MAX_TEMPLATES) {
    const oldest = Object.values(next).sort((a, b) => a.updatedAt - b.updatedAt)[0];
    delete next[oldest.id];
  }
  return next;
}

export function removeTemplate(map: Record<string, TaskTemplate>, id: string, now: number): Record<string, TaskTemplate> {
  const clean = normalizeTemplateMap(map, now);
  delete clean[id];
  return clean;
}

export function renameTemplate(map: Record<string, TaskTemplate>, id: string, name: string, now: number): Record<string, TaskTemplate> {
  const clean = normalizeTemplateMap(map, now);
  const n = name.trim().slice(0, MAX_NAME);
  if (!clean[id] || !n) return clean;
  clean[id] = { ...clean[id], name: n, updatedAt: now };
  return clean;
}
