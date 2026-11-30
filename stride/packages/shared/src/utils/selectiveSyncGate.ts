// Z13f: extras gate, tasks by folder (subtree inheritance), courseDefs, and a no-crash guard wrapper.
import { SyncRules, normalizeSyncRules } from './selectiveSync';
import { FolderLike, withSubtrees, ROOT_NOTES_FOLDER_ID } from './selectiveSyncExt';

/** Safe wrapper: a failure inside selective-sync logic never throws to the caller.
 *  ok=false means "skip syncing this category this round; local and remote stay untouched". */
export type Guarded<T> = { ok: true; value: T } | { ok: false; error: string };
export function guarded<T>(fn: () => T): Guarded<T> {
  try { return { ok: true, value: fn() }; } catch (e: any) { return { ok: false, error: String(e?.message || e || 'selective sync error') }; }
}
/** Convenience: result or the given safe fallback (typically the untouched remote for push, untouched local for pull). */
export function guardedOr<T>(fn: () => T, fallback: T): T { const g = guarded(fn); return g.ok ? g.value : fallback; }

const rulesActive = (r: SyncRules): boolean => !normalizeSyncRules(r).all;

/** extras/v1 (whole-object replace): while any exclusion rule is active, extras are frozen: nothing pushed, nothing applied.
 *  Push payload = remote as it is; pull result = local as it is. Normal sync resumes when "Sync all" is back on. */
export function extrasFrozen(rules: SyncRules): boolean { return rulesActive(rules); }
export function extrasForPush<T>(local: T, remote: T | null | undefined, rules: SyncRules): T {
  if (!extrasFrozen(rules)) return local;
  return remote == null ? local : remote; // nothing on remote yet: first upload is unaffected data-wise but see note below
}
export function extrasForPull<T>(local: T, remote: T, rules: SyncRules): T { return extrasFrozen(rules) ? local : remote; }
/** True when a push of extras should be skipped altogether (frozen and the remote exists). Prefer this over a no-op write. */
export function skipExtrasPush(remote: unknown, rules: SyncRules): boolean { return extrasFrozen(rules) && remote != null; }

export interface TaskLike { id: string; folderId?: string | null; listId?: string | null }
/** Tasks inherit exclusion from their folder or any ancestor. Missing folder = not excluded unless root is excluded. */
export function taskIncluded(t: TaskLike, rules: SyncRules, folders: FolderLike[]): boolean {
  const r = withSubtrees(folders, rules);
  if (r.all) return true;
  const fid = t.folderId || t.listId || ROOT_NOTES_FOLDER_ID;
  return !r.excludedFolderIds.includes(fid);
}
export function mergeTasksForPush<T extends TaskLike>(local: T[], remote: T[], rules: SyncRules, folders: FolderLike[]): T[] {
  const inc = (t: T) => taskIncluded(t, rules, folders);
  return [...local.filter(inc), ...remote.filter((r) => !inc(r))];
}
export function mergeTasksForPull<T extends TaskLike>(local: T[], remote: T[], rules: SyncRules, folders: FolderLike[]): T[] {
  const inc = (t: T) => taskIncluded(t, rules, folders);
  return [...remote.filter(inc), ...local.filter((l) => !inc(l))];
}

export interface CourseDefLike { id: string }
export function courseIncluded(c: CourseDefLike, rules: SyncRules): boolean {
  const r = normalizeSyncRules(rules); return r.all || !r.excludedCourseIds.includes(c.id);
}
export function mergeCourseDefsForPush<T extends CourseDefLike>(local: T[], remote: T[], rules: SyncRules): T[] {
  return [...local.filter((c) => courseIncluded(c, rules)), ...remote.filter((c) => !courseIncluded(c, rules))];
}
export function mergeCourseDefsForPull<T extends CourseDefLike>(local: T[], remote: T[], rules: SyncRules): T[] {
  return [...remote.filter((c) => courseIncluded(c, rules)), ...local.filter((c) => !courseIncluded(c, rules))];
}
