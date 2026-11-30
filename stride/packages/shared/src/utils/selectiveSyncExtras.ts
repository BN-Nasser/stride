// Z13h: per-folder extras merge for the real extras/v1 shape: { items: { customFilters, customTags, coreFolderPages,
// folderPageItems, folderPageNotebooks, focusRecords, focusDailyLog, quotesLibrary, quotesPrefs, journalEntries, countdowns } }.
// Only folderPageItems and folderPageNotebooks are folder-scoped; every other key syncs normally.
// Unresolvable folder = treated as excluded (both sides left untouched) while rules are active.
import { SyncRules } from './selectiveSync';
import { FolderLike, withSubtrees } from './selectiveSyncExt';
import { extrasFrozen, guardedOr } from './selectiveSyncGate';

export const FOLDER_SCOPED_KEYS = ['folderPageItems', 'folderPageNotebooks'] as const;
export const FOLDER_KEYED_EXTRAS = FOLDER_SCOPED_KEYS; // alias kept for the previous export name
export interface FolderPageLike { id?: string; pageId?: string; folderId?: string | null }

const isRec = (v: any): boolean => v != null && typeof v === 'object' && !Array.isArray(v);
const SEP = '__';

/** Folder id of a record key. Known folder ids win (longest `${id}__` prefix, so ids that contain "__" still resolve);
 *  otherwise the part before the first "__"; keys without "__" use payload.folderPages by page id. null = unresolvable. */
export function folderOfKey(key: string, folderIds: Set<string>, pages: FolderPageLike[]): string | null {
  let best: string | null = null;
  for (const id of folderIds) if (key.startsWith(id + SEP) && (best == null || id.length > best.length)) best = id;
  if (best != null) return best;
  const i = key.indexOf(SEP);
  if (i > 0) return key.slice(0, i);
  if (i === 0) return null;
  for (const p of pages || []) if ((p?.id === key || p?.pageId === key) && p?.folderId) return p.folderId;
  return null;
}
/** true = this key must be left untouched on both sides (excluded or unresolvable) while rules are active. */
function isHeld(key: string, ex: Set<string>, folderIds: Set<string>, pages: FolderPageLike[]): boolean {
  const f = folderOfKey(key, folderIds, pages);
  return f == null || ex.has(f);
}
function ctx(rules: SyncRules, folders: FolderLike[]) {
  const r = withSubtrees(folders || [], rules);
  return { ex: new Set(r.all ? [] : r.excludedFolderIds), ids: new Set((folders || []).map((f) => f.id)) };
}
function mergeSection(take: any, hold: any, c: { ex: Set<string>; ids: Set<string> }, pages: FolderPageLike[]): Record<string, any> {
  const out: Record<string, any> = {};
  if (isRec(take)) for (const k of Object.keys(take)) if (!isHeld(k, c.ex, c.ids, pages)) out[k] = take[k];
  if (isRec(hold)) for (const k of Object.keys(hold)) if (isHeld(k, c.ex, c.ids, pages)) out[k] = hold[k];
  return out;
}
function mergeExtras(primary: any, other: any, rules: SyncRules, folders: FolderLike[], pages: FolderPageLike[]): any {
  // primary = side whose data wins for non-held keys (local on push, remote on pull); other = side kept for held keys.
  const P = isRec(primary) ? primary : {}; const O = isRec(other) ? other : {};
  const pi = isRec(P.items) ? P.items : {}; const oi = isRec(O.items) ? O.items : {};
  const c = ctx(rules, folders); const items: Record<string, any> = { ...pi };
  for (const k of FOLDER_SCOPED_KEYS) {
    if (k in pi || k in oi) items[k] = mergeSection(pi[k], oi[k], c, pages);
  }
  return { ...P, items };
}
/** Push payload: local everywhere, except held folder entries come from the REMOTE copy (omitted if remote lacks them). */
export function mergeExtrasForPush(local: any, remote: any, rules: SyncRules, folders: FolderLike[], folderPages: FolderPageLike[] = []): any {
  if (!extrasFrozen(rules)) return local;
  return guardedOr(() => mergeExtras(local, remote, rules, folders, folderPages), remote ?? {});
}
/** Pull result: remote everywhere, except held folder entries keep the LOCAL copy (never dropped). */
export function mergeExtrasForPull(local: any, remote: any, rules: SyncRules, folders: FolderLike[], folderPages: FolderPageLike[] = []): any {
  if (!extrasFrozen(rules)) return remote;
  return guardedOr(() => mergeExtras(remote, local, rules, folders, folderPages), local ?? {});
}
/** Same view of both sides for baselines/diffs: held folder entries removed from the folder-scoped sections. */
export function extrasView(extras: any, rules: SyncRules, folders: FolderLike[], folderPages: FolderPageLike[] = []): any {
  if (!extrasFrozen(rules)) return extras;
  return guardedOr(() => {
    const E = isRec(extras) ? extras : {}; const it = isRec(E.items) ? E.items : {}; const c = ctx(rules, folders); const items: Record<string, any> = { ...it };
    for (const k of FOLDER_SCOPED_KEYS) if (k in it) items[k] = mergeSection(it[k], null, c, folderPages);
    return { ...E, items };
  }, extras);
}
/** Keys ("section:key") held on the remote that are missing from a payload; must be [] before a write. */
export function lostExtras(remote: any, payload: any, rules: SyncRules, folders: FolderLike[], folderPages: FolderPageLike[] = []): string[] {
  if (!extrasFrozen(rules)) return [];
  return guardedOr(() => {
    const c = ctx(rules, folders); const lost: string[] = [];
    const ri = isRec(remote?.items) ? remote.items : {}; const pi = isRec(payload?.items) ? payload.items : {};
    for (const s of FOLDER_SCOPED_KEYS) if (isRec(ri[s])) for (const k of Object.keys(ri[s])) if (isHeld(k, c.ex, c.ids, folderPages) && !(isRec(pi[s]) && k in pi[s])) lost.push(`${s}:${k}`);
    return lost;
  }, ['error']);
}
