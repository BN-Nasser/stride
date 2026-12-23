// Stage 2 UI wiring: storage helpers for the backup schedule card.
// Stage 7 storage: snapshot bytes and metadata live in the device store
// (desktop: Electron main via window.deviceBackup IPC; web keeps the
// localStorage key until the IndexedDB adapter lands).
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

// The desktop bridge (electron/preload.cjs). Absent on web.
function deviceBackupApi() {
  try {
    const api = typeof window !== "undefined" ? window.deviceBackup : null;
    return api && typeof api.listSnapshots === "function" ? api : null;
  } catch {
    return null;
  }
}

// This account's own marker strings (uid + owner email), used for write
// refusals and the restore gate.
export function accountMarkers(uid) {
  const s = ls();
  let email = "";
  try {
    email = (s && s.getItem(OWNER_EMAIL_KEY)) || "";
  } catch { /* ignore */ }
  return [uid || "", email];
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

export function saveLastRunAt(ownerId, at) {
  const s = ls();
  if (!s) return;
  try {
    s.setItem(BACKUP_LASTRUN_KEY_PREFIX + ownerId, String(at));
  } catch { /* keep in memory */ }
}

// Snapshot metadata list. Local fallback (web / pre-Stage-7); on desktop the
// device store is the source of truth and refreshSnapshotsMeta fills the cache.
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

const metaCache = new Map();

// Reads meta via window.deviceBackup.listSnapshots(ownerId) on desktop;
// falls back to the localStorage key elsewhere. Sync readers below then
// prefer the refreshed list.
export async function refreshSnapshotsMeta(ownerId) {
  const api = deviceBackupApi();
  if (api) {
    try {
      const r = await api.listSnapshots(ownerId);
      if (r && r.ok && Array.isArray(r.snapshots)) {
        metaCache.set(ownerId, r.snapshots);
        return r.snapshots;
      }
    } catch { /* fall through to the local list */ }
  }
  const local = readSnapshotsMeta(ownerId);
  metaCache.set(ownerId, local);
  return local;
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
  // The main-process list is already scoped to this owner's folder on disk, so it
  // is the source of the rows. The sync owner marker must not blank the list: a
  // restore replaces the local store (marker included), and the copies that are
  // still on disk have to stay visible afterwards. The marker still gates the
  // restore itself (planSnapshotRestore below).
  return visibleSnapshots(metaCache.get(ownerId) || readSnapshotsMeta(ownerId), ownerId, null);
}

export function planSnapshotRestore(ownerId, snapshotId) {
  // Prefer the refreshed (IPC) meta like listVisibleSnapshots does; on desktop
  // the localStorage fallback is stale/empty and would wrongly report not-found.
  return planRestore(metaCache.get(ownerId) || readSnapshotsMeta(ownerId), snapshotId, ownerId, readOwnerMarker(ownerId));
}

// Restore gate (Rafiq's rule): refuse to restore a file that CONTAINS a
// different account's marker. Account-free files (the current format) pass;
// a legacy file carrying only this account's own marker also passes.
export function extractAccountMarkers(payloadText) {
  const out = [];
  const re = /"(?:uid|email|ownerId|ownerEmail)"\s*:\s*"([^"]+)"/g;
  let m;
  while ((m = re.exec(payloadText))) out.push(m[1]);
  return out;
}

export function restoreGateAllows(payloadText, uid) {
  const own = new Set(accountMarkers(uid).filter(Boolean));
  return extractAccountMarkers(payloadText).every((m) => own.has(m));
}

// Restore execution prep (Stage 7): read the snapshot bytes over IPC and run
// the restore gate before anything is applied. Restore itself still applies
// through the existing import path (safety-copy -> restore -> verify).
export async function readSnapshotForRestore(ownerId, snapshotId) {
  const plan = planSnapshotRestore(ownerId, snapshotId);
  if (!plan.ok) return plan;
  const api = deviceBackupApi();
  if (!api || typeof api.readSnapshot !== "function") return { ok: false, reason: "no-store" };
  try {
    const r = await api.readSnapshot(ownerId, snapshotId);
    if (!r || !r.ok) return { ok: false, reason: (r && r.reason) || "read-failed" };
    if (!restoreGateAllows(r.text || "", ownerId)) return { ok: false, reason: "foreign-account-marker" };
    return { ok: true, text: r.text, meta: r.meta || null };
  } catch {
    return { ok: false, reason: "read-failed" };
  }
}

// Safety snapshot before a restore (Stage 7 restore execution). kind "safety"
// is protected from pruning by the store. The store refuses any payload that
// contains an account marker, so markers are handed in for that check.
export async function writeSafetySnapshot(ownerId, text, keepLast = 2) {
  const api = deviceBackupApi();
  if (!api || typeof api.writeSnapshot !== "function") return { ok: false, reason: "no-store" };
  if (typeof text !== "string" || text.length < 50) return { ok: false, reason: "bad-payload" };
  try {
    const r = await api.writeSnapshot(ownerId, { text, kind: "safety", keepLast, markers: accountMarkers(ownerId) });
    if (!r || !r.ok) return { ok: false, reason: (r && r.reason) || "write-failed" };
    return { ok: true, id: r.id || null };
  } catch {
    return { ok: false, reason: "write-failed" };
  }
}

// Restore execution (Stage 7): gate -> SAFETY COPY -> parse via the existing
// import path -> apply -> verify. Refuses to touch data when the safety copy
// cannot be written. parseText/apply are the existing import path injected by
// the caller (parseBackupFile accepts any { text() }, applyBackup applies).
export async function executeSnapshotRestore(ownerId, snapshotId, { buildText, parseText, apply, keepLast = 2 } = {}) {
  const prep = await readSnapshotForRestore(ownerId, snapshotId);
  if (!prep.ok) return prep;
  // The safety copy's text normally comes from the app state (buildText prop).
  // When that prop does not reach a restore card, fall back to the main process,
  // which builds the same payload from the store allowlist (backup:buildText).
  // Both restore paths (Backup tab and the Account card) get this fallback here,
  // so a missing prop can no longer report no-import-path on its own.
  let build = buildText;
  if (typeof build !== "function") {
    const api = deviceBackupApi();
    if (api && typeof api.buildText === "function") {
      build = async () => {
        const built = await api.buildText();
        return built && built.ok ? built.text : null;
      };
    }
  }
  if (typeof build !== "function" || typeof parseText !== "function" || typeof apply !== "function") return { ok: false, reason: "no-import-path" };
  let before;
  try { before = await build(); } catch { before = null; }
  const safety = await writeSafetySnapshot(ownerId, before, keepLast);
  if (!safety.ok) return { ok: false, reason: "safety-failed", detail: safety.reason || "" };
  let parsed;
  try { parsed = await parseText(prep.text); } catch { parsed = null; }
  if (!parsed || !parsed.ok) return { ok: false, reason: "bad-payload", detail: (parsed && parsed.error) || "" };
  let applied;
  try { applied = await apply(parsed); } catch { applied = null; }
  if (!applied || !applied.ok) return { ok: false, reason: "apply-failed", detail: (applied && applied.error) || "" };
  // Verify: the safety copy must be visible in the store after the apply.
  await refreshSnapshotsMeta(ownerId);
  const verified = listVisibleSnapshots(ownerId).some((m) => m.kind === "safety");
  return { ok: true, restored: applied.restored || [], safetyId: safety.id, verified };
}

// Scheduled runner (renderer side; electron main only exposes the IPC). When
// the schedule is overdue, asks the desktop writer for a snapshot
// (kind "scheduled", keepLast from config), then records lastRunAt and
// refreshes the meta list. No-op off-desktop until the web store lands.
export function startBackupScheduler(ownerId, { intervalMs = 60000, now = () => Date.now() } = {}) {
  const api = deviceBackupApi();
  if (!api || typeof api.writeSnapshot !== "function") return () => {};
  const tick = async () => {
    try {
      const cfg = readBackupConfig(ownerId);
      if (!isBackupOverdue(cfg, readLastRunAt(ownerId), now())) return;
      const r = await api.writeSnapshot(ownerId, { kind: "scheduled", keepLast: cfg.keepLast, markers: accountMarkers(ownerId) });
      if (r && r.ok) saveLastRunAt(ownerId, now());
      await refreshSnapshotsMeta(ownerId);
    } catch { /* try again on the next tick */ }
  };
  const t = setInterval(tick, intervalMs);
  tick();
  return () => clearInterval(t);
}
