// Pure helpers for notes_part_* cleanup (no Firebase imports, no I/O).
//
// Model: notes_meta.parts is the single truth. notes_part_<n> docs with n >= parts are garbage. Garbage is deleted only
// in the same atomic commit that lowers meta.parts (explicit replace) or in a separate, meta-conditioned transaction
// after the push committed (routine shrink). Readers only read ids below meta.parts (see readChunkedNotesFromShards in
// sync.ts), so deleting garbage is invisible to them, but deleting a part that a competing writer just made live is not.
//
// "Token" means a string that changes whenever the doc is written (the sync layer already uses stringifySafe(doc.data()),
// which includes the serverTimestamp updatedAt field). Comparing the meta TOKEN, not only the parts count, catches a
// same-count meta rewrite and a torn competing writer.

export const NOTES_META_DOC_ID = "notes_meta";
export const NOTES_PART_DOC_PREFIX = "notes_part_";
export const DEFAULT_MAX_DELETES_PER_TX = 400;
export const MAX_REPLACE_TX_WRITES = 450;

const PART_ID_RE = /^notes_part_(\d+)$/;

/** A doc of the data/ collection as seen by a listing or a transaction read. id is relative to data/. */
export type DocStamp = { id: string; token: string };
/** The meta doc as seen at one moment. */
export type MetaStamp = { parts: number; token: string };
export type SurplusDoc = { id: string; index: number; token: string };

/** Strict part id parser. Returns the index, or null for any id that is not exactly notes_part_<digits>. */
export function parsePartIndex(id: string): number | null {
  const m = PART_ID_RE.exec(id);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isSafeInteger(n) ? n : null;
}

/** Same validity rule as the reader: format json-string-v1 and a positive integer parts. Otherwise null. */
export function metaStampFromDoc(data: Record<string, any> | null | undefined, token: string): MetaStamp | null {
  if (!data || data.format !== "json-string-v1") return null;
  const parts = Number(data.parts);
  if (!Number.isInteger(parts) || parts <= 0) return null;
  return { parts, token };
}

/** Parts count AND token must both match. A same-count rewrite changes the token and fails this. */
export function metaMatches(expected: MetaStamp | null, current: MetaStamp | null): boolean {
  return !!expected && !!current && expected.parts === current.parts && expected.token === current.token;
}

/** True when a reset (clearSyncBaselines) landed after the cycle started. Call it on every transaction attempt. */
export function isCancelled(cycleEpoch: number, currentEpoch: number): boolean {
  return cycleEpoch !== currentEpoch;
}

function partDocs(listing: DocStamp[]): Array<{ id: string; index: number; token: string }> {
  const out: Array<{ id: string; index: number; token: string }> = [];
  for (const d of listing) {
    const index = parsePartIndex(d.id);
    if (index !== null) out.push({ id: d.id, index, token: d.token });
  }
  return out.sort((a, b) => a.index - b.index);
}

// ---------------------------------------------------------------------------------------------------------------
// A. Routine shrink (and legacy orphans) : plan from the listing the cycle already read after its push
// ---------------------------------------------------------------------------------------------------------------

export type CleanupPlan =
  | { kind: "none" }
  | { kind: "blocked"; reason: "meta-missing-or-invalid" | "torn-parts"; surplusCount: number }
  | { kind: "cleanup"; meta: MetaStamp; surplus: SurplusDoc[]; batches: SurplusDoc[][] };

/**
 * listing: every doc of data/ from the cycle's post-push read (fetchRemote), meta: the meta stamp from that same read.
 * Returns what to delete. Never plans a delete when the meta is missing or invalid, or when a part below meta.parts is
 * missing (torn state): in those cases the surplus is reported as blocked so retention stays open.
 */
export function planRoutineCleanup(
  listing: DocStamp[],
  meta: MetaStamp | null,
  opts: { maxDeletesPerTx?: number } = {}
): CleanupPlan {
  const parts = partDocs(listing);
  const limit = Math.max(1, opts.maxDeletesPerTx ?? DEFAULT_MAX_DELETES_PER_TX);
  if (!meta) {
    return parts.length ? { kind: "blocked", reason: "meta-missing-or-invalid", surplusCount: parts.length } : { kind: "none" };
  }
  const surplus: SurplusDoc[] = parts.filter((p) => p.index >= meta.parts);
  if (!surplus.length) return { kind: "none" };
  const have = new Set(parts.map((p) => p.index));
  for (let i = 0; i < meta.parts; i += 1) {
    if (!have.has(i)) return { kind: "blocked", reason: "torn-parts", surplusCount: surplus.length };
  }
  const batches: SurplusDoc[][] = [];
  for (let i = 0; i < surplus.length; i += limit) batches.push(surplus.slice(i, i + limit));
  return { kind: "cleanup", meta, surplus, batches };
}

export type CleanupTxObservation = {
  /** meta read inside the transaction (tx.get on notes_meta), null if missing or invalid */
  meta: MetaStamp | null;
  /** token of each planned id read inside the transaction (tx.get), null when the doc no longer exists */
  surplusTokens: Record<string, string | null>;
  cycleEpoch: number;
  currentEpoch: number;
};

export type CleanupTxDecision =
  | { action: "delete"; ids: string[] }
  | { action: "skip"; reason: "reset" | "meta-changed" | "surplus-changed" | "surplus-live" };

/**
 * Pure decision for one batch. Call it inside the transaction callback on EVERY attempt (the SDK re-runs the callback on
 * contention), after the reads and before any tx.delete. skip means: write nothing, the retention stays open.
 */
export function evaluateRoutineCleanupTx(plan: Extract<CleanupPlan, { kind: "cleanup" }>, batch: SurplusDoc[], obs: CleanupTxObservation): CleanupTxDecision {
  if (isCancelled(obs.cycleEpoch, obs.currentEpoch)) return { action: "skip", reason: "reset" };
  if (!metaMatches(plan.meta, obs.meta)) return { action: "skip", reason: "meta-changed" };
  const ids: string[] = [];
  for (const d of batch) {
    if (d.index < (obs.meta as MetaStamp).parts) return { action: "skip", reason: "surplus-live" };
    const seen = obs.surplusTokens[d.id];
    if (seen === null || seen === undefined) continue; // already gone: nothing to delete
    if (seen !== d.token) return { action: "skip", reason: "surplus-changed" };
    ids.push(d.id);
  }
  return { action: "delete", ids };
}

// ---------------------------------------------------------------------------------------------------------------
// B. Explicit "Use this device" replace : surplus is part of the atomic replace transaction
// ---------------------------------------------------------------------------------------------------------------

export type SnapDoc = { id: string; exists: boolean; token: string }; // id as in CloudDocSnap: "data/<id>" or "" or "extras/v1"

/**
 * Extra snapshot entries for orphan parts the existing snapshot builder (parts below meta.parts only) does not capture.
 * Append them to the conflict snapshot docs so the pre-transaction listing compare and the in-transaction token reads
 * both cover them. alreadyCaptured: ids (as "data/<id>") already present in the snapshot.
 */
export function snapshotOrphanDocs(listing: DocStamp[], meta: MetaStamp | null, alreadyCaptured: Iterable<string> = []): SnapDoc[] {
  const have = new Set(alreadyCaptured);
  const live = meta ? meta.parts : 0;
  const out: SnapDoc[] = [];
  for (const p of partDocs(listing)) {
    const full = "data/" + p.id;
    if (p.index >= live && !have.has(full)) out.push({ id: full, exists: true, token: p.token });
  }
  return out;
}

/** The existing guard compare, made explicit: listing ids must equal the captured existing data/ ids. */
export function listingMatchesSnapshot(listingIds: string[], captured: SnapDoc[]): { moved: boolean; extra: string[]; missing: string[] } {
  const cap = new Set(captured.filter((d) => d.id.startsWith("data/") && d.exists).map((d) => d.id));
  const list = new Set(listingIds.map((i) => "data/" + i));
  const extra = [...list].filter((i) => !cap.has(i)).sort();
  const missing = [...cap].filter((i) => !list.has(i)).sort();
  return { moved: extra.length > 0 || missing.length > 0, extra, missing };
}

export type ReplaceCleanupPlan =
  | { kind: "ok"; deleteIds: string[] }
  | { kind: "too-large"; needed: number; max: number };

/**
 * capturedDocs: the conflict snapshot docs INCLUDING orphans (snapshotOrphanDocs). newPartCount: number of notes_part
 * docs in the replace writes. otherWrites: all other tx writes (the written shard/meta/part docs, root doc, extras).
 * deleteIds are relative ids (no "data/") to pass to tx.delete after all tx.get reads. Their tokens are validated by the
 * transaction's existing loop over capturedDocs, so this needs no extra reads.
 */
export function planReplaceCleanup(capturedDocs: SnapDoc[], newPartCount: number, otherWrites: number, maxWrites: number = MAX_REPLACE_TX_WRITES): ReplaceCleanupPlan {
  const deleteIds: string[] = [];
  for (const d of capturedDocs) {
    if (!d.exists || !d.id.startsWith("data/")) continue;
    const rel = d.id.slice(5);
    const idx = parsePartIndex(rel);
    if (idx !== null && idx >= newPartCount) deleteIds.push(rel);
  }
  deleteIds.sort();
  const needed = otherWrites + deleteIds.length;
  if (needed > maxWrites) return { kind: "too-large", needed, max: maxWrites };
  return { kind: "ok", deleteIds };
}

// ---------------------------------------------------------------------------------------------------------------
// C. Result reporting: only an observed commit of every planned delete is "done"
// ---------------------------------------------------------------------------------------------------------------

export type BatchOutcome =
  | { kind: "committed"; ids: string[] }
  | { kind: "skipped"; reason: string }
  | { kind: "failed"; message: string };

export type CleanupResult = {
  /** none: nothing to clean. done: every planned surplus doc is confirmed deleted. open: retention remains. */
  status: "none" | "done" | "open";
  deleted: number;
  remaining: number;
  /** true while deleted note text may still be stored in surplus part docs */
  retentionOpen: boolean;
  reasons: string[];
};

export function summarizeRoutineCleanup(plan: CleanupPlan, outcomes: BatchOutcome[]): CleanupResult {
  if (plan.kind === "none") return { status: "none", deleted: 0, remaining: 0, retentionOpen: false, reasons: [] };
  if (plan.kind === "blocked") return { status: "open", deleted: 0, remaining: plan.surplusCount, retentionOpen: true, reasons: [plan.reason] };
  const deleted = new Set<string>();
  const reasons: string[] = [];
  for (const o of outcomes) {
    if (o.kind === "committed") o.ids.forEach((i) => deleted.add(i));
    else reasons.push(o.kind === "skipped" ? o.reason : "failed: " + o.message);
  }
  const remaining = plan.surplus.filter((s) => !deleted.has(s.id)).length;
  const done = remaining === 0 && reasons.length === 0 && outcomes.length >= plan.batches.length;
  return { status: done ? "done" : "open", deleted: deleted.size, remaining, retentionOpen: !done, reasons };
}

export function summarizeReplaceCleanup(plan: ReplaceCleanupPlan, outcome: BatchOutcome): CleanupResult {
  if (plan.kind === "too-large") return { status: "open", deleted: 0, remaining: plan.needed, retentionOpen: true, reasons: ["too-large"] };
  if (!plan.deleteIds.length) return { status: "none", deleted: 0, remaining: 0, retentionOpen: false, reasons: [] };
  if (outcome.kind === "committed") return { status: "done", deleted: plan.deleteIds.length, remaining: 0, retentionOpen: false, reasons: [] };
  const reason = outcome.kind === "skipped" ? outcome.reason : "failed: " + outcome.message;
  return { status: "open", deleted: 0, remaining: plan.deleteIds.length, retentionOpen: true, reasons: [reason] };
}
