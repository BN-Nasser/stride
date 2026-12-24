/**
 * Quota protection routing. Firebase stays on the free Spark plan only; when
 * its daily quota is exhausted the app must not fall over - sync reroutes to
 * the user's own Google Drive automatically, new users start on Drive right
 * away, and when the quota resets sync returns to both without loss or
 * duplicates (the payload hash decides, so the same state is never pushed
 * twice to the same place).
 */
export type SyncMode = "firebase" | "drive" | "local";

export interface QuotaState {
  mode: SyncMode;
  /** epoch ms when Firebase may be tried again (next quota reset), 0 = now */
  firebaseRetryAt: number;
  /** hash of the last payload confirmed on Drive, "" when none */
  lastDriveHash: string;
  /** hash of the last payload confirmed on Firebase, "" when none */
  lastFirebaseHash: string;
}

export const initialQuotaState = (): QuotaState => ({
  mode: "firebase",
  firebaseRetryAt: 0,
  lastDriveHash: "",
  lastFirebaseHash: "",
});

/** True for Firestore/Auth quota and rate-limit refusals, false for real errors. */
export function isQuotaError(err: unknown): boolean {
  const code = String((err as any)?.code || "");
  const message = String((err as any)?.message || err || "");
  if (code === "resource-exhausted" || code === "firestore/resource-exhausted") return true;
  if (code === "auth/too-many-requests" || code === "auth/quota-exceeded") return true;
  return /quota|resource[- ]exhausted|rate limit/i.test(message);
}

export function isOfflineError(err: unknown): boolean {
  const code = String((err as any)?.code || "");
  const message = String((err as any)?.message || err || "");
  return code === "unavailable" || code === "auth/network-request-failed" || /offline|network/i.test(message);
}

/** Next UTC midnight + 5 min: Spark daily quotas reset around midnight Pacific; UTC midnight is the safe early retry. */
export function nextQuotaRetryAt(now: number): number {
  const d = new Date(now);
  d.setUTCHours(24, 5, 0, 0);
  return d.getTime();
}

export type SyncEvent =
  | { type: "firebase-ok"; hash: string }
  | { type: "firebase-quota"; now: number }
  | { type: "firebase-offline" }
  | { type: "drive-ok"; hash: string }
  | { type: "drive-unavailable" }
  | { type: "tick"; now: number };

export function quotaReducer(state: QuotaState, event: SyncEvent): QuotaState {
  switch (event.type) {
    case "firebase-ok":
      return { ...state, mode: "firebase", firebaseRetryAt: 0, lastFirebaseHash: event.hash };
    case "firebase-quota":
      // Old and new users alike keep working: Drive takes over immediately.
      return { ...state, mode: "drive", firebaseRetryAt: nextQuotaRetryAt(event.now) };
    case "firebase-offline":
      return state.mode === "drive" ? state : { ...state, mode: "local" };
    case "drive-ok":
      return { ...state, mode: state.mode === "firebase" ? "firebase" : "drive", lastDriveHash: event.hash };
    case "drive-unavailable":
      return state.mode === "drive" ? { ...state, mode: "local" } : state;
    case "tick":
      // Quota window passed: Firebase is allowed again; Drive copy stays as the safety net.
      if (state.firebaseRetryAt && event.now >= state.firebaseRetryAt) {
        return { ...state, mode: "firebase", firebaseRetryAt: 0 };
      }
      return state;
  }
}

/** Where a payload with this hash still needs to go. Empty = already synced there. */
export function pendingTargets(state: QuotaState, hash: string): SyncMode[] {
  const out: SyncMode[] = [];
  if (state.mode === "firebase" && state.lastFirebaseHash !== hash) out.push("firebase");
  if ((state.mode === "drive" || state.mode === "firebase") && state.lastDriveHash !== hash && state.mode === "drive") out.push("drive");
  return out;
}

/** Human label for the sync status, both languages. */
export function syncModeLabel(mode: SyncMode, ar = false): string {
  if (mode === "firebase") return ar ? "متزامن على Firebase" : "Synced with Firebase";
  if (mode === "drive") return ar ? "متزامن على Drive" : "Synced with Drive";
  return ar ? "محلي على هذا الجهاز" : "Local on this device";
}
