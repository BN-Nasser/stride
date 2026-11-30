// Array-level merge helpers for selective sync. Arrays are replaced whole by the sync writer, so the
// payload must be built by substituting the REMOTE copy of every excluded item (merge by id).
import { decideSync, SyncRules, SyncItem } from './selectiveSync';

export interface Keyed { id: string; folderId?: string | null; courseId?: string | null }
export interface NoteLike extends Keyed { attachments?: { size?: number }[]; embeds?: { size?: number }[] }
type K = SyncItem['kind'];

const itemOf = (kind: K, x: Keyed, sizeBytes?: number): SyncItem => ({ kind, id: x.id, folderId: x.folderId ?? null, courseId: x.courseId ?? null, sizeBytes });

/** Note-level unit: the whole note is excluded if its folder or course is excluded, or ANY attachment/embed is over the limit. */
export function noteIncluded(n: NoteLike, rules: SyncRules): boolean {
  const base = decideSync(itemOf('note', n), rules);
  if (!base.sync) return false;
  const sizes = [...(n.attachments || []), ...(n.embeds || [])].map((a) => a.size || 0);
  const biggest = sizes.length ? Math.max(...sizes) : 0;
  return decideSync(itemOf('file', n, biggest), rules).sync;
}
export function includedFn<T extends Keyed>(kind: K, rules: SyncRules): (x: T) => boolean {
  return kind === 'note' ? (x) => noteIncluded(x as any, rules) : (x) => decideSync(itemOf(kind, x), rules).sync;
}
/** The view used for hashing, diffing and baselines. Use the SAME view on local and remote. */
export function filteredView<T extends Keyed>(kind: K, items: T[], rules: SyncRules): T[] {
  const inc = includedFn<T>(kind, rules);
  return items.filter(inc).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
/** Payload to push: local included items + remote copies of excluded items. Excluded local-only items are not uploaded. */
export function mergeForPush<T extends Keyed>(kind: K, local: T[], remote: T[], rules: SyncRules): T[] {
  const inc = includedFn<T>(kind, rules);
  return [...local.filter(inc), ...remote.filter((r) => !inc(r))];
}
/** Result of a pull: remote included items + ALL local excluded items. Local items missing from remote are never dropped if excluded. */
export function mergeForPull<T extends Keyed>(kind: K, local: T[], remote: T[], rules: SyncRules): T[] {
  const inc = includedFn<T>(kind, rules);
  return [...remote.filter(inc), ...local.filter((l) => !inc(l))];
}
/** Safety check run before any replace write: returns ids of remote excluded items missing from the payload (must be empty). */
export function lostExcluded<T extends Keyed>(kind: K, remote: T[], payload: T[], rules: SyncRules): string[] {
  const inc = includedFn<T>(kind, rules); const have = new Set(payload.map((p) => p.id));
  return remote.filter((r) => !inc(r) && !have.has(r.id)).map((r) => r.id);
}
/** Guard for the "all notes excluded -> empty blob" case: true when a push would shrink remote to nothing while remote has items. */
export function wouldWipeRemote<T extends Keyed>(remote: T[], payload: T[]): boolean { return remote.length > 0 && payload.length === 0; }
/** Rule changes must not look like conflicts: compare hashes of each side filtered with the NEW rules. */
export function sameUnderRules<T extends Keyed>(kind: K, a: T[], b: T[], rules: SyncRules, stringify: (x: T[]) => string = JSON.stringify): boolean {
  return stringify(filteredView(kind, a, rules)) === stringify(filteredView(kind, b, rules));
}
/** Conflict resolution ("use this device" / "use cloud"): always goes through the merge, never a raw replace. */
export function resolveConflict<T extends Keyed>(kind: K, choice: 'device' | 'cloud', local: T[], remote: T[], rules: SyncRules): T[] {
  return choice === 'device' ? mergeForPush(kind, local, remote, rules) : mergeForPull(kind, local, remote, rules);
}
