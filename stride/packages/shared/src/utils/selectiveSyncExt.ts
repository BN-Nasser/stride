// Z13c: folder subtrees, note size parsing, keyed-record substitution. Pure logic.
import { SyncRules, normalizeSyncRules } from './selectiveSync';
import { Keyed, NoteLike, mergeForPush, mergeForPull } from './selectiveSyncMerge';

export const ROOT_NOTES_FOLDER_ID = 'notes_root';
export interface FolderLike { id: string; parentId?: string | null }

/** Excluded set = explicit exclusions plus all descendants via parentId. Cycle-safe. Re-including a parent
 *  removes only the parent's id; a child that is itself excluded stays excluded. */
export function expandExcludedFolders(folders: FolderLike[], explicit: string[]): string[] {
  const kids = new Map<string, string[]>();
  for (const f of folders) { const p = f.parentId || ''; if (p) { if (!kids.has(p)) kids.set(p, []); kids.get(p)!.push(f.id); } }
  const seen = new Set<string>(); const stack = [...explicit];
  while (stack.length) { const id = stack.pop()!; if (seen.has(id)) continue; seen.add(id); for (const k of kids.get(id) || []) stack.push(k); }
  return [...seen];
}
/** Rules with subtree expansion applied; feed this to every helper in selectiveSync/selectiveSyncMerge. */
export function withSubtrees(folders: FolderLike[], rules: SyncRules): SyncRules {
  const r = normalizeSyncRules(rules);
  return { ...r, excludedFolderIds: expandExcludedFolders(folders, r.excludedFolderIds) };
}

/** Accepts an array, {notes: array|record}, or {byId: record} (NotesStateV2 shape ASSUMED until samples arrive). */
export function flattenNotes(state: any): any[] {
  if (Array.isArray(state)) return state;
  const pick = state && (state.notes ?? state.byId ?? state.notesById);
  if (Array.isArray(pick)) return pick;
  if (pick && typeof pick === 'object') return Object.keys(pick).map((k) => ({ id: pick[k]?.id ?? k, ...pick[k] }));
  return [];
}

const num = (v: any): number => (typeof v === 'number' && isFinite(v) && v > 0 ? v : typeof v === 'string' && /^\d+$/.test(v) ? parseInt(v, 10) : 0);
const srcLen = (s: any): number => (typeof s === 'string' ? s.length : 0);

function htmlSizes(html: string): number[] {
  const out: number[] = [];
  const tag = /<(?:div|span|a|p|img|audio|video|embed)\b[^>]*>/gi; let m: RegExpExecArray | null;
  while ((m = tag.exec(html))) {
    const t = m[0];
    const ds = /\bdata-size\s*=\s*["']?(\d+)/i.exec(t);
    const src = /\b(?:data-src|src)\s*=\s*["']([^"']+)["']/i.exec(t);
    const att = /note-attachment|data-attachment/i.test(t);
    const isImg = /^<img/i.test(t);
    if (ds && parseInt(ds[1], 10) > 0) out.push(parseInt(ds[1], 10));
    else if ((att || isImg) && src) out.push(src[1].length);
  }
  return out;
}
function deltaSizes(delta: any): number[] {
  const ops = Array.isArray(delta) ? delta : Array.isArray(delta?.ops) ? delta.ops : [];
  const out: number[] = [];
  for (const op of ops) {
    const ins = op && op.insert;
    if (!ins || typeof ins !== 'object') continue;
    for (const k of Object.keys(ins)) {
      const v = ins[k];
      if (typeof v === 'string') { if (k === 'image') out.push(v.length); continue; }
      if (v && typeof v === 'object') { const s = num(v.size); out.push(s || srcLen(v.src)); }
    }
  }
  return out;
}
/** Total attachment bytes of one note. Falls back to whole-note JSON length when parsing throws. */
export function noteAttachmentBytes(note: any): number {
  try {
    let total = 0;
    const c = note?.html ?? note?.content ?? note?.body;
    if (typeof c === 'string') {
      const t = c.trim();
      if (t.startsWith('{') || t.startsWith('[')) { try { total += deltaSizes(JSON.parse(t)).reduce((a, b) => a + b, 0); } catch { total += htmlSizes(c).reduce((a, b) => a + b, 0); } }
      else total += htmlSizes(c).reduce((a, b) => a + b, 0);
    } else if (c && typeof c === 'object') total += deltaSizes(c).reduce((a, b) => a + b, 0);
    if (note?.delta) total += deltaSizes(note.delta).reduce((a, b) => a + b, 0);
    for (const a of Array.isArray(note?.attachments) ? note.attachments : []) total += num(a?.size) || srcLen(a?.data) || srcLen(a?.src) || srcLen(a?.url);
    for (const im of Array.isArray(note?.images) ? note.images : []) total += num(im?.size) || srcLen(im?.src) || srcLen(im?.data);
    return total;
  } catch {
    try { const { body, ...rest } = note || {}; return JSON.stringify(rest).length; /* body duplicates html, count once */ } catch { return Number.MAX_SAFE_INTEGER; }
  }
}
/** Note-level inclusion with subtree-expanded rules and summed attachment size. */
export function noteIncludedExt(note: any, rules: SyncRules, folders: FolderLike[]): boolean {
  const r = withSubtrees(folders, rules);
  if (r.all) return true;
  const fid = note?.folderId || ROOT_NOTES_FOLDER_ID; // mobile notes often omit folderId = root
  if (r.excludedFolderIds.includes(fid)) return false;
  if (r.maxFileBytes != null && noteAttachmentBytes(note) > r.maxFileBytes) return false;
  return true;
}
/** Array merge using the extended note rule. Wraps the generic merge by precomputing a per-id exclusion. */
export function mergeNotesForPush(local: Keyed[], remote: Keyed[], rules: SyncRules, folders: FolderLike[]): Keyed[] {
  const inc = (n: any) => noteIncludedExt(n, rules, folders);
  return [...local.filter(inc), ...remote.filter((r) => !inc(r))];
}
export function mergeNotesForPull(local: Keyed[], remote: Keyed[], rules: SyncRules, folders: FolderLike[]): Keyed[] {
  const inc = (n: any) => noteIncludedExt(n, rules, folders);
  return [...remote.filter(inc), ...local.filter((l) => !inc(l))];
}

/** Keyed-object substitution (course progress / subProg Records keyed by course id). Excluded = course in rules. */
export function mergeRecordForPush<V>(local: Record<string, V>, remote: Record<string, V>, rules: SyncRules, keyOf: (k: string) => string = (k) => k): Record<string, V> {
  const ex = new Set(normalizeSyncRules(rules).all ? [] : normalizeSyncRules(rules).excludedCourseIds);
  const out: Record<string, V> = {};
  for (const k of Object.keys(local || {})) if (!ex.has(keyOf(k))) out[k] = local[k];
  for (const k of Object.keys(remote || {})) if (ex.has(keyOf(k))) out[k] = remote[k];
  return out;
}
export function mergeRecordForPull<V>(local: Record<string, V>, remote: Record<string, V>, rules: SyncRules, keyOf: (k: string) => string = (k) => k): Record<string, V> {
  const ex = new Set(normalizeSyncRules(rules).all ? [] : normalizeSyncRules(rules).excludedCourseIds);
  const out: Record<string, V> = {};
  for (const k of Object.keys(remote || {})) if (!ex.has(keyOf(k))) out[k] = remote[k];
  for (const k of Object.keys(local || {})) if (ex.has(keyOf(k))) out[k] = local[k];
  return out;
}
export { mergeForPush, mergeForPull };
