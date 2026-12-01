// Selective sync rules. Pure logic, no I/O. Data-loss safety: excluding never deletes anything.
export const SYNC_RULES_KEY = 'stride_sync_rules_v1';
export const DEFAULT_MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_FILE_BYTE_OPTIONS = [1, 5, 10, 25, 50, 100].map((m) => m * 1024 * 1024);

export interface SyncRules {
  all: boolean; // "Sync all" toggle; when true the lists below are ignored
  excludedFolderIds: string[];
  excludedCourseIds: string[];
  maxFileBytes: number | null; // null = no limit
  excludedExtraKeys: string[]; // A1-A4: per-set opt-out for the four synced extras keys (savedFilters, tagDefs, taskDefaults, calendarColorRules)
}
export const DEFAULT_SYNC_RULES: SyncRules = { all: true, excludedFolderIds: [], excludedCourseIds: [], maxFileBytes: null, excludedExtraKeys: [] };
/** The only extras keys selective sync can exclude (the A1-A4 synced sets). Same names as SYNCED_KINDS in syncedLists.ts. */
export const EXCLUDABLE_EXTRA_KEYS: readonly string[] = ['savedFilters', 'tagDefs', 'taskDefaults', 'calendarColorRules'];

export interface SyncItem {
  kind: 'note' | 'task' | 'course' | 'file';
  id: string;
  folderId?: string | null;
  courseId?: string | null;
  sizeBytes?: number;
  /** file/attachment: parent's folder resolved by the caller */
  syncedBefore?: boolean;
}
export type SyncReason = 'all' | 'folder' | 'course' | 'size';
export interface SyncDecision { sync: boolean; reason: SyncReason | 'included' }

const uniq = (a: unknown): string[] => Array.from(new Set(Array.isArray(a) ? a.filter((x) => typeof x === 'string' && x) : [])) as string[];

export function normalizeSyncRules(v: any): SyncRules {
  if (!v || typeof v !== 'object') return { ...DEFAULT_SYNC_RULES };
  const m = typeof v.maxFileBytes === 'number' && isFinite(v.maxFileBytes) && v.maxFileBytes > 0 ? Math.floor(v.maxFileBytes) : null;
  const extraKeys = uniq(v.excludedExtraKeys).filter((k) => (EXCLUDABLE_EXTRA_KEYS as readonly string[]).includes(k));
  return { all: v.all !== false, excludedFolderIds: uniq(v.excludedFolderIds), excludedCourseIds: uniq(v.excludedCourseIds), maxFileBytes: m, excludedExtraKeys: extraKeys };
}
export function parseSyncRules(raw: string | null | undefined): SyncRules {
  try { return normalizeSyncRules(raw ? JSON.parse(raw) : null); } catch { return { ...DEFAULT_SYNC_RULES }; }
}
export const serializeSyncRules = (r: SyncRules): string => JSON.stringify(normalizeSyncRules(r));

export function decideSync(item: SyncItem, rulesIn: SyncRules): SyncDecision {
  const r = normalizeSyncRules(rulesIn);
  if (r.all) return { sync: true, reason: 'all' };
  if (item.folderId && r.excludedFolderIds.includes(item.folderId)) return { sync: false, reason: 'folder' };
  if (item.courseId && r.excludedCourseIds.includes(item.courseId)) return { sync: false, reason: 'course' };
  if (item.kind === 'course' && r.excludedCourseIds.includes(item.id)) return { sync: false, reason: 'course' };
  if (item.kind === 'file' && r.maxFileBytes != null && (item.sizeBytes ?? 0) > r.maxFileBytes) return { sync: false, reason: 'size' };
  return { sync: true, reason: 'included' };
}

export function filterForSync<T extends SyncItem>(items: T[], rules: SyncRules): { upload: T[]; skipped: { item: T; reason: SyncReason }[] } {
  const upload: T[] = []; const skipped: { item: T; reason: SyncReason }[] = [];
  for (const it of items) { const d = decideSync(it, rules); if (d.sync) upload.push(it); else skipped.push({ item: it, reason: d.reason as SyncReason }); }
  return { upload, skipped };
}

/**
 * What to do with items that were synced before and are now excluded.
 * Never delete locally. Never delete remotely without explicit confirmation.
 * action 'stop': just stop sending updates; remote copy stays as it is.
 * remoteCleanup: optional, only offered to the user as a separate confirmed step.
 */
export interface ExclusionPlan { stop: string[]; keepLocal: string[]; remoteCleanupCandidates: string[]; localDeletes: string[]; remoteDeletes: string[] }
export function planExclusion(items: SyncItem[], rules: SyncRules): ExclusionPlan {
  const stop: string[] = []; const cand: string[] = [];
  for (const it of items) if (!decideSync(it, rules).sync) { stop.push(it.id); if (it.syncedBefore) cand.push(it.id); }
  return { stop, keepLocal: items.map((i) => i.id), remoteCleanupCandidates: cand, localDeletes: [], remoteDeletes: [] };
}
/** Remote deletion needs an explicit user confirmation for exactly these ids; anything else is dropped. */
export function confirmedRemoteDeletes(plan: ExclusionPlan, confirmedIds: string[] | null): string[] {
  if (!confirmedIds || !confirmedIds.length) return [];
  const ok = new Set(plan.remoteCleanupCandidates);
  return uniq(confirmedIds).filter((id) => ok.has(id));
}

/** Re-including: everything not yet synced uploads normally; nothing else is touched. */
export function needsCatchUp(items: SyncItem[], rules: SyncRules): string[] {
  return items.filter((i) => !i.syncedBefore && decideSync(i, rules).sync).map((i) => i.id);
}

/** Incoming remote changes for excluded items are not applied over local data. */
export const shouldApplyRemote = (item: SyncItem, rules: SyncRules): boolean => decideSync(item, rules).sync;

export function toggleFolder(r: SyncRules, id: string): SyncRules {
  const s = new Set(r.excludedFolderIds); s.has(id) ? s.delete(id) : s.add(id);
  return normalizeSyncRules({ ...r, all: false, excludedFolderIds: [...s] });
}
export function toggleCourse(r: SyncRules, id: string): SyncRules {
  const s = new Set(r.excludedCourseIds); s.has(id) ? s.delete(id) : s.add(id);
  return normalizeSyncRules({ ...r, all: false, excludedCourseIds: [...s] });
}
/** Exclude or re-include one of the four synced extras keys. Excluding turns "Sync all" off (like the folder/course toggles); an unknown name is ignored. Re-including merges on the next cycle, never overwrites. */
export function setExtraKeyExcluded(r: SyncRules, name: string, excluded: boolean): SyncRules {
  if (!(EXCLUDABLE_EXTRA_KEYS as readonly string[]).includes(name)) return normalizeSyncRules(r);
  const s = new Set(normalizeSyncRules(r).excludedExtraKeys);
  if (excluded) s.add(name); else s.delete(name);
  return normalizeSyncRules({ ...r, all: false, excludedExtraKeys: [...s] });
}
export const setSyncAll = (r: SyncRules, all: boolean): SyncRules => normalizeSyncRules({ ...r, all });
export const setMaxFileBytes = (r: SyncRules, b: number | null): SyncRules => normalizeSyncRules({ ...r, all: false, maxFileBytes: b });
/** One-line summary for the settings row. */
export function summarizeSyncRules(r: SyncRules): string {
  const n = normalizeSyncRules(r);
  // An excluded extras set must never read as "Everything": the all toggle does not clear excludedExtraKeys
  // (normalize keeps both), so check exclusions first. (Ruling: summary must account for excludedExtraKeys.)
  if (n.all && !n.excludedExtraKeys.length) return 'Everything';
  const p: string[] = [];
  if (n.excludedFolderIds.length) p.push(`${n.excludedFolderIds.length} folder${n.excludedFolderIds.length > 1 ? 's' : ''} off`);
  if (n.excludedCourseIds.length) p.push(`${n.excludedCourseIds.length} course${n.excludedCourseIds.length > 1 ? 's' : ''} off`);
  if (n.maxFileBytes != null) p.push(`files under ${Math.round(n.maxFileBytes / 1048576)} MB`);
  if (n.excludedExtraKeys.length) p.push(`${n.excludedExtraKeys.join(', ')} off`);
  return p.length ? p.join(', ') : 'Everything';
}

/**
 * Sync diff guard. A diff entry is {op, item}. Excluded items are removed from the diff entirely,
 * so an exclusion can never look like a deletion (push or pull). Real user deletes of included items pass through.
 */
export interface DiffEntry<T extends SyncItem = SyncItem> { op: 'create' | 'update' | 'delete'; item: T }
export function guardDiff<T extends SyncItem>(diff: DiffEntry<T>[], rules: SyncRules): DiffEntry<T>[] {
  return diff.filter((d) => decideSync(d.item, rules).sync);
}
/** Re-including: if the remote already has the id, merge by updatedAt (never duplicate, never blindly overwrite). */
export function reincludeAction(local: { id: string; updatedAt: number } | null, remote: { id: string; updatedAt: number } | null): 'create-remote' | 'create-local' | 'push' | 'pull' | 'noop' {
  if (local && !remote) return 'create-remote';
  if (!local && remote) return 'create-local';
  if (!local || !remote) return 'noop';
  return local.updatedAt > remote.updatedAt ? 'push' : local.updatedAt < remote.updatedAt ? 'pull' : 'noop';
}

