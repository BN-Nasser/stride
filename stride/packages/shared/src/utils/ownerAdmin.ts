/**
 * Owner role for Stride. The owner is MOHAMED's account, proven server-side by
 * a Firebase custom claim (`owner: true`) checked in Firestore rules - never
 * by an email string in the UI, which anyone could forge.
 *
 * Privacy is hard: the owner sees aggregate numbers only (user count, quota
 * use, sync modes). Private tasks/files are NOT readable by the owner unless
 * that user grants time-boxed support access, and every owner action is
 * written to an append-only audit log.
 */
export interface OwnerClaims { owner?: unknown; [k: string]: unknown }

export const isOwnerClaim = (claims: OwnerClaims | null | undefined): boolean => Boolean(claims && claims.owner === true);

export interface SupportGrant { grantedToOwner?: boolean; expiresAt?: number; reason?: string }

export function canOwnerReadUserData(claims: OwnerClaims | null | undefined, grant: SupportGrant | null | undefined, now = Date.now()): boolean {
  if (!isOwnerClaim(claims)) return false;
  if (!grant || grant.grantedToOwner !== true) return false;
  return typeof grant.expiresAt === "number" && grant.expiresAt > now;
}

/** A normal user can never self-promote: claims only come from the Admin SDK. */
export function claimFromClientData(data: Record<string, unknown> | null | undefined): OwnerClaims {
  void data;
  return {};
}

export interface PresenceDoc { uid: string; day: string; syncMode: "firebase" | "drive" | "local"; reads?: number; writes?: number }

export interface OwnerStats {
  users: number;
  activeToday: number;
  onFirebase: number;
  onDrive: number;
  localOnly: number;
  readsToday: number;
  writesToday: number;
  quotaReadsLimit: number;
  quotaWritesLimit: number;
  quotaState: "ok" | "near" | "exhausted";
}

/** Spark free daily Firestore quotas. */
export const SPARK_READS_PER_DAY = 50000;
export const SPARK_WRITES_PER_DAY = 20000;

export function aggregateOwnerStats(presence: PresenceDoc[], today: string): OwnerStats {
  const seen = new Map<string, PresenceDoc>();
  for (const p of presence || []) if (p && p.uid) seen.set(p.uid, p);
  const all = [...seen.values()];
  const todays = all.filter((p) => p.day === today);
  const readsToday = todays.reduce((n, p) => n + (Number(p.reads) || 0), 0);
  const writesToday = todays.reduce((n, p) => n + (Number(p.writes) || 0), 0);
  const ratio = Math.max(readsToday / SPARK_READS_PER_DAY, writesToday / SPARK_WRITES_PER_DAY);
  return {
    users: all.length,
    activeToday: todays.length,
    onFirebase: todays.filter((p) => p.syncMode === "firebase").length,
    onDrive: todays.filter((p) => p.syncMode === "drive").length,
    localOnly: todays.filter((p) => p.syncMode === "local").length,
    readsToday,
    writesToday,
    quotaReadsLimit: SPARK_READS_PER_DAY,
    quotaWritesLimit: SPARK_WRITES_PER_DAY,
    quotaState: ratio >= 1 ? "exhausted" : ratio >= 0.8 ? "near" : "ok",
  };
}

export interface AdminConfig {
  announcement: string;
  featureFlags: Record<string, boolean>;
}

export function sanitizeAdminConfig(raw: unknown): AdminConfig {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const flags: Record<string, boolean> = {};
  if (o.featureFlags && typeof o.featureFlags === "object") {
    for (const [k, v] of Object.entries(o.featureFlags as Record<string, unknown>)) {
      if (/^[a-z0-9_-]{1,40}$/i.test(k)) flags[k] = v === true;
    }
  }
  return { announcement: String(o.announcement || "").slice(0, 500), featureFlags: flags };
}

export type OwnerAction = "announcement" | "feature-flag" | "block-user" | "unblock-user" | "support-access-read" | "view-stats";

export function auditEntry(action: OwnerAction, actorUid: string, targetUid = "", detail = "", now = Date.now()) {
  return {
    action,
    actorUid: String(actorUid || ""),
    targetUid: String(targetUid || ""),
    detail: String(detail || "").slice(0, 300),
    at: new Date(now).toISOString(),
  };
}

export const isBlocked = (blockDoc: { blocked?: unknown } | null | undefined): boolean => Boolean(blockDoc && blockDoc.blocked === true);
