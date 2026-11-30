// Z13g: per-folder extras merge (replaces the all-or-nothing extras gate when wired).
// ASSUMED shape (not verified at head): extras = { coreFolderPages, folderPageItems, folderPageNotebooks, ...other },
// each of the three being a Record keyed by folder id, or an array of objects carrying folderId.
import { SyncRules, normalizeSyncRules } from './selectiveSync';
import { FolderLike, withSubtrees } from './selectiveSyncExt';
import { extrasFrozen } from './selectiveSyncGate';

export const FOLDER_KEYED_EXTRAS = ['coreFolderPages', 'folderPageItems', 'folderPageNotebooks'] as const;
const isRec = (v: any): boolean => v != null && typeof v === 'object' && !Array.isArray(v);

function excludedSet(folders: FolderLike[], rules: SyncRules): Set<string> {
  const r = withSubtrees(folders, rules); return new Set(r.all ? [] : r.excludedFolderIds);
}
/** Merge one folder-keyed section. take = which side wins for INCLUDED folders; the other side wins for EXCLUDED ones. */
function mergeSection(included: any, excludedSrc: any, ex: Set<string>): any {
  if (Array.isArray(included) || Array.isArray(excludedSrc)) {
    const a = (Array.isArray(included) ? included : []).filter((x: any) => !ex.has(x?.folderId));
    const b = (Array.isArray(excludedSrc) ? excludedSrc : []).filter((x: any) => ex.has(x?.folderId));
    return [...a, ...b];
  }
  const out: Record<string, any> = {};
  if (isRec(included)) for (const k of Object.keys(included)) if (!ex.has(k)) out[k] = included[k];
  if (isRec(excludedSrc)) for (const k of Object.keys(excludedSrc)) if (ex.has(k)) out[k] = excludedSrc[k];
  return out;
}
export interface ExtrasOpts { unknownKeys?: 'freeze' | 'sync' }

/** Push payload: local for included folders, REMOTE copies for excluded ones. Other keys: frozen to remote while rules are active (default), or synced. */
export function mergeExtrasForPush(local: any, remote: any, rules: SyncRules, folders: FolderLike[], opts: ExtrasOpts = {}): any {
  if (!extrasFrozen(rules)) return local;
  const ex = excludedSet(folders, rules); const L = isRec(local) ? local : {}; const R = isRec(remote) ? remote : {};
  const out: Record<string, any> = {};
  const keys = new Set([...Object.keys(L), ...Object.keys(R)]);
  for (const k of keys) {
    if ((FOLDER_KEYED_EXTRAS as readonly string[]).includes(k)) { if (k in L || k in R) out[k] = mergeSection(L[k], R[k], ex); }
    else if ((opts.unknownKeys || 'freeze') === 'sync') { if (k in L) out[k] = L[k]; else out[k] = R[k]; }
    else if (k in R) out[k] = R[k]; else out[k] = L[k]; // frozen: remote wins; local-only new key waits until Sync all
  }
  return out;
}
/** Pull result: remote for included folders, LOCAL untouched for excluded ones. */
export function mergeExtrasForPull(local: any, remote: any, rules: SyncRules, folders: FolderLike[], opts: ExtrasOpts = {}): any {
  if (!extrasFrozen(rules)) return remote;
  const ex = excludedSet(folders, rules); const L = isRec(local) ? local : {}; const R = isRec(remote) ? remote : {};
  const out: Record<string, any> = {};
  const keys = new Set([...Object.keys(L), ...Object.keys(R)]);
  for (const k of keys) {
    if ((FOLDER_KEYED_EXTRAS as readonly string[]).includes(k)) { if (k in L || k in R) out[k] = mergeSection(R[k], L[k], ex); }
    else if ((opts.unknownKeys || 'freeze') === 'sync') { if (k in R) out[k] = R[k]; else out[k] = L[k]; }
    else if (k in L) out[k] = L[k]; else out[k] = R[k];
  }
  return out;
}
/** Compare views for baselines/diffs: only included folders (and, if unknownKeys=sync, the other keys). */
export function extrasView(extras: any, rules: SyncRules, folders: FolderLike[], opts: ExtrasOpts = {}): any {
  if (!extrasFrozen(rules)) return extras;
  const ex = excludedSet(folders, rules); const E = isRec(extras) ? extras : {}; const out: Record<string, any> = {};
  for (const k of Object.keys(E).sort()) {
    if ((FOLDER_KEYED_EXTRAS as readonly string[]).includes(k)) out[k] = mergeSection(E[k], null, ex);
    else if (opts.unknownKeys === 'sync') out[k] = E[k];
  }
  return out;
}
/** Safety: ids of excluded folder entries present remotely but missing from a payload (must be empty before a write). */
export function lostExtras(remote: any, payload: any, rules: SyncRules, folders: FolderLike[]): string[] {
  const ex = excludedSet(folders, rules); const lost: string[] = []; const R = isRec(remote) ? remote : {}; const P = isRec(payload) ? payload : {};
  for (const k of FOLDER_KEYED_EXTRAS) {
    const rs = R[k]; const ps = P[k];
    const rids = Array.isArray(rs) ? rs.map((x: any) => x?.folderId) : isRec(rs) ? Object.keys(rs) : [];
    const pids = new Set(Array.isArray(ps) ? ps.map((x: any) => x?.folderId) : isRec(ps) ? Object.keys(ps) : []);
    for (const id of rids) if (ex.has(id) && !pids.has(id)) lost.push(`${k}:${id}`);
  }
  return lost;
}
void normalizeSyncRules;
