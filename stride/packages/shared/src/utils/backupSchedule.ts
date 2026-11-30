/** S03: local backup schedule. Per account on one device; independent of sync (the writer never reads sync state).
 *  Device-local config key, owner-keyed: NOT synced, NOT in extras, NOT in selective sync, NOT in backup files.
 *  The backup FILE stays account-free (no uid or email inside the file). Pure logic; the host owns file IO. */

export const BACKUP_CONFIG_KEY_PREFIX = 'stride_backup_cfg_v1:';
export const backupConfigKey = (ownerId: string): string => BACKUP_CONFIG_KEY_PREFIX + ownerId;

export type BackupFrequency = 'off' | 'daily' | 'weekly';
export type BackupFormat = 'json' | 'sqlite';
export interface BackupConfig { frequency: BackupFrequency; keepLast: number; folder: string | null; timeOfDay: string; format: BackupFormat }
export const DEFAULT_BACKUP_CONFIG: BackupConfig = { frequency: 'off', keepLast: 2, folder: null, timeOfDay: '03:00', format: 'json' };

export function normalizeBackupConfig(v: unknown): BackupConfig {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const tod = typeof o.timeOfDay === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(o.timeOfDay) ? o.timeOfDay : DEFAULT_BACKUP_CONFIG.timeOfDay;
  return {
    frequency: o.frequency === 'daily' || o.frequency === 'weekly' ? o.frequency : 'off',
    keepLast: typeof o.keepLast === 'number' && Number.isFinite(o.keepLast) ? Math.min(30, Math.max(1, Math.round(o.keepLast))) : DEFAULT_BACKUP_CONFIG.keepLast,
    folder: typeof o.folder === 'string' && o.folder ? o.folder : null,
    timeOfDay: tod,
    format: o.format === 'sqlite' ? 'sqlite' : 'json',
  };
}
export function parseBackupConfig(raw: string | null | undefined): BackupConfig {
  try { return normalizeBackupConfig(raw ? JSON.parse(raw) : null); } catch { return { ...DEFAULT_BACKUP_CONFIG }; }
}
export const serializeBackupConfig = (c: BackupConfig): string => JSON.stringify(normalizeBackupConfig(c));

const DAY_MS = 86400000;
/** Next scheduled run after `after`, given the last run time (or null). Returns null when the schedule is off. */
export function nextRunAt(cfg: BackupConfig, lastRunAt: number | null, after: number): number | null {
  const c = normalizeBackupConfig(cfg);
  if (c.frequency === 'off') return null;
  const period = c.frequency === 'daily' ? DAY_MS : 7 * DAY_MS;
  const [hh, mm] = c.timeOfDay.split(':').map(Number);
  const dayStart = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const slot = (t: number) => dayStart(t) + (hh * 60 + mm) * 60000;
  if (lastRunAt == null) { const s = slot(after); return s > after ? s : s + period; }
  const due = lastRunAt + period;
  return Math.max(due, after > slot(after) ? slot(after) + period : slot(after));
}
export const isBackupOverdue = (cfg: BackupConfig, lastRunAt: number | null, now: number): boolean => {
  if (lastRunAt == null) return false; // a fresh schedule runs at its next slot, never "overdue"
  const c = normalizeBackupConfig(cfg);
  if (c.frequency === 'off') return false;
  const period = c.frequency === 'daily' ? DAY_MS : 7 * DAY_MS;
  return now >= lastRunAt + period;
};

export interface BackupSnapshotMeta { id: string; createdAt: number; ownerId: string; bytes: number; format: BackupFormat }
/** Retention: keep the newest keepLast snapshots of THIS account. Never deletes the account's last remaining copy. */
export function pruneSnapshots(snaps: BackupSnapshotMeta[], keepLast: number, ownerId: string): { keep: BackupSnapshotMeta[]; remove: BackupSnapshotMeta[] } {
  const k = Math.max(1, Math.round(keepLast));
  const own = snaps.filter((s) => s.ownerId === ownerId).sort((a, b) => b.createdAt - a.createdAt);
  const keep = own.slice(0, k);
  const remove = own.length > 1 ? own.slice(k) : []; // never remove the only copy
  return { keep, remove };
}

/** Restore visibility (C6 extended to backups): an account sees and restores only its own list.
 *  A pending-other owner marker blocks restore entirely. The writer never runs this check; visibility and restore only. */
export function visibleSnapshots(snaps: BackupSnapshotMeta[], ownerId: string, ownerMarker: { ownerId: string; pendingOther: boolean } | null): BackupSnapshotMeta[] {
  if (ownerMarker && ownerMarker.pendingOther) return [];
  return snaps.filter((s) => s.ownerId === ownerId).sort((a, b) => b.createdAt - a.createdAt);
}
export type RestorePlan = { ok: true; steps: ['safety-copy', 'restore', 'verify']; snapshotId: string } | { ok: false; reason: string };
export function planRestore(snaps: BackupSnapshotMeta[], snapshotId: string, ownerId: string, ownerMarker: { ownerId: string; pendingOther: boolean } | null): RestorePlan {
  if (ownerMarker && ownerMarker.pendingOther) return { ok: false, reason: 'another-account-pending' };
  const s = visibleSnapshots(snaps, ownerId, ownerMarker).find((x) => x.id === snapshotId);
  if (!s) return { ok: false, reason: 'not-found' };
  return { ok: true, steps: ['safety-copy', 'restore', 'verify'], snapshotId: s.id };
}

/** The file format is account-free: a plain-text check over the serialized payload before write and before restore. */
export function fileContainsAccountMarker(payloadText: string, markers: string[]): boolean {
  return markers.some((m) => m && payloadText.includes(m));
}

/** Status text for the backup status chip (Arabic + English). */
export function backupStatus(cfg: BackupConfig, lastRunAt: number | null, now: number, lang: 'ar' | 'en'): string {
  const c = normalizeBackupConfig(cfg);
  if (c.frequency === 'off') return lang === 'ar' ? 'النسخ الاحتياطي متوقف' : 'Backup is off';
  if (isBackupOverdue(c, lastRunAt, now)) return lang === 'ar' ? 'النسخ الاحتياطي متأخر' : 'Backup overdue';
  return lang === 'ar' ? 'النسخ الاحتياطي مُحدَّث' : 'Backup up to date';
}
