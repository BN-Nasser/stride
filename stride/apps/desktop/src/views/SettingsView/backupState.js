// Stage 2 UI wiring: storage helpers for the backup schedule card.
// Snapshot bytes and the writer land with Stage 7 storage; until then the
// snapshot metadata list is read-only here (no writer exists, so it stays empty).
import {
  backupConfigKey,
  DEFAULT_BACKUP_CONFIG,
  parseBackupConfig,
  serializeBackupConfig,
  nextRunAt,
  isBackupOverdue,
  backupStatus,
  visibleSnapshots,
  planRestore,
  fileContainsAccountMarker,
} from "@stride/shared";

export const BACKUP_LASTRUN_KEY_PREFIX = "stride_backup_lastrun_v1:";
export const BACKUP_SNAPS_KEY_PREFIX = "stride_backup_snaps_v1:";
const OWNER_KEY = "stride_sync_owner"; // same key packages/shared/src/firebase/sync.ts writes
const OWNER_EMAIL_KEY = "stride_sync_owner_email";

function ls() {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

export function readBackupConfig(ownerId) {
  const s = ls();
  try {
    return parseBackupConfig(s ? s.getItem(backupConfigKey(ownerId)) : null);
  } catch {
    return DEFAULT_BACKUP_CONFIG; // keepLast 2, timeOfDay 03:00, format json
  }
}

export function saveBackupConfig(ownerId, cfg) {
  const s = ls();
  if (!s) return;
  try {
    s.setItem(backupConfigKey(ownerId), serializeBackupConfig(cfg));
  } catch { /* keep in memory */ }
}

export function readLastRunAt(ownerId) {
  const s = ls();
  try {
    const raw = s ? s.getItem(BACKUP_LASTRUN_KEY_PREFIX + ownerId) : null;
    const n = raw == null ? NaN : Number(raw);
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

// Snapshot metadata list. Read-only until the Stage 7 storage writer lands.
export function readSnapshotsMeta(ownerId) {
  const s = ls();
  try {
    const raw = s ? s.getItem(BACKUP_SNAPS_KEY_PREFIX + ownerId) : null;
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

// Mirrors the pending-other rule in firebase/sync.ts: a "pending:<other uid>"
// owner marker blocks visibility and restore entirely.
export function readOwnerMarker(uid) {
  const s = ls();
  let o = "";
  try {
    o = (s && s.getItem(OWNER_KEY)) || "";
  } catch { /* ignore */ }
  const pendingOther = o.startsWith("pending:") && o !== "pending:" + (uid || "");
  return { ownerId: uid || "", pendingOther };
}

export function overdueOnStartup(cfg, ownerId, now) {
  return isBackupOverdue(cfg, readLastRunAt(ownerId), now);
}

export function backupChip(cfg, ownerId, now, lang) {
  return backupStatus(cfg, readLastRunAt(ownerId), now, lang === "ar" ? "ar" : "en");
}

export function nextBackupRunAt(cfg, ownerId, now) {
  return nextRunAt(cfg, readLastRunAt(ownerId), now);
}

export function listVisibleSnapshots(ownerId) {
  return visibleSnapshots(readSnapshotsMeta(ownerId), ownerId, readOwnerMarker(ownerId));
}

export function planSnapshotRestore(ownerId, snapshotId) {
  return planRestore(readSnapshotsMeta(ownerId), snapshotId, ownerId, readOwnerMarker(ownerId));
}

// The backup file format is account-free; before any restore the payload text
// must contain this account's marker (uid or owner email).
export function payloadHasAccountMarker(payloadText, uid) {
  const s = ls();
  let email = "";
  try {
    email = (s && s.getItem(OWNER_EMAIL_KEY)) || "";
  } catch { /* ignore */ }
  return fileContainsAccountMarker(payloadText, [uid || "", email]);
}
