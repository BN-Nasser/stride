import { useMemo, useState, useEffect, useRef, useCallback, startTransition } from "react";
import { User } from "firebase/auth";
import { doc, serverTimestamp, getDoc, setDoc, Firestore, writeBatch, collection, getDocs, runTransaction, query } from "firebase/firestore";
import { SYNC_RULES_KEY, parseSyncRules, normalizeSyncRules, SyncRules } from "../utils/selectiveSync";
import { filteredView, mergeForPush, mergeForPull, lostExcluded, wouldWipeRemote, resolveConflict as resolveConflictMerged } from "../utils/selectiveSyncMerge";
import { guardedOr, mergeTasksForPush, mergeTasksForPull, mergeCourseDefsForPush, mergeCourseDefsForPull } from "../utils/selectiveSyncGate";
import { FolderLike, withSubtrees, noteIncludedExt, mergeNotesForPush, mergeNotesForPull, mergeRecordForPush, mergeRecordForPull } from "../utils/selectiveSyncExt";
import { mergeExtrasForPush, mergeExtrasForPull, extrasView, lostExtras } from "../utils/selectiveSyncExtras";
import { StrideSyncPayload } from "../types";
import { stableStringify } from "../utils/hash";
import { SYNCED_KINDS, decideSyncedExtra, validateCaps, SYNCED_SETS_TOTAL_BYTES_MAX } from "../utils/syncedLists";
import type { SyncedKind, SyncedExtraDecision } from "../utils/syncedLists";
import { sanitizeForFirebase, assertNoAttachmentContent, rehydrateFromLocal, type ExtractedAttachment } from "../utils/firebaseLightPayload";
import { isQuotaError, type SyncMode } from "../utils/syncQuota";

const NOTES_META_DOC_ID = "notes_meta";
const NOTES_PART_DOC_PREFIX = "notes_part_";
const MAX_NOTES_PART_BYTES = 700 * 1024;
const MAX_NOTES_TOTAL_BYTES = 100 * 1024 * 1024;
const MAX_BATCH_OPS = 450;
const MAX_BATCH_BYTES_ESTIMATE = 8 * 1024 * 1024;

function utf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

function splitUtf8StringByMaxBytes(value: string, maxBytes: number): string[] {
  if (!value) return [""];
  if (utf8ByteLength(value) <= maxBytes) return [value];

  const chunks: string[] = [];
  let start = 0;

  while (start < value.length) {
    let low = start + 1;
    let high = value.length;
    let best = start + 1;

    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const slice = value.slice(start, mid);
      const bytes = utf8ByteLength(slice);

      if (bytes <= maxBytes) {
        best = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }

    chunks.push(value.slice(start, best));
    start = best;
  }

  return chunks;
}

function normalizeNotesBlob(notes: unknown): StrideSyncPayload["notes"] {
  if (Array.isArray(notes)) return notes as StrideSyncPayload["notes"];
  if (
    notes &&
    typeof notes === "object" &&
    Object.prototype.hasOwnProperty.call(notes, "notes") &&
    Array.isArray((notes as Record<string, unknown>).notes)
  ) {
    return notes as StrideSyncPayload["notes"];
  }
  return [] as StrideSyncPayload["notes"];
}

function isNotesBlobEmpty(notes: StrideSyncPayload["notes"]): boolean {
  if (Array.isArray(notes)) return notes.length === 0;
  if (notes && typeof notes === "object" && Array.isArray((notes as any).notes)) {
    return ((notes as any).notes as unknown[]).length === 0;
  }
  return true;
}

function makeNotesShardDocs(notes: StrideSyncPayload["notes"]): Array<{ id: string; content: Record<string, unknown> }> {
  const notesNormalized = normalizeNotesBlob(notes);
  const notesJson = stableStringify(notesNormalized);
  const totalNotesBytes = utf8ByteLength(notesJson);
  if (totalNotesBytes > MAX_NOTES_TOTAL_BYTES) {
    throw new Error(`Notes payload exceeds the 100MB limit (${totalNotesBytes} bytes).`);
  }
  const parts = splitUtf8StringByMaxBytes(notesJson, MAX_NOTES_PART_BYTES);

  const docs: Array<{ id: string; content: Record<string, unknown> }> = [
    {
      id: NOTES_META_DOC_ID,
      content: {
        format: "json-string-v1",
        parts: parts.length,
      },
    },
  ];

  parts.forEach((chunk, index) => {
    docs.push({
      id: `${NOTES_PART_DOC_PREFIX}${String(index).padStart(4, "0")}`,
      content: {
        index,
        data: chunk,
      },
    });
  });

  return docs;
}

function readChunkedNotesFromShards(shards: Map<string, Record<string, any>>): StrideSyncPayload["notes"] | null {
  const meta = shards.get(NOTES_META_DOC_ID);
  const partsCount = Number(meta?.parts);

  if (!meta || meta.format !== "json-string-v1" || !Number.isInteger(partsCount) || partsCount <= 0) {
    return null;
  }

  const chunks: string[] = [];
  for (let i = 0; i < partsCount; i += 1) {
    const partId = `${NOTES_PART_DOC_PREFIX}${String(i).padStart(4, "0")}`;
    const partDoc = shards.get(partId);
    if (!partDoc || typeof partDoc.data !== "string") {
      return null;
    }
    chunks.push(partDoc.data);
  }

  try {
    const parsed = JSON.parse(chunks.join(""));
    return normalizeNotesBlob(parsed);
  } catch {
    return null;
  }
}

function applyIfChanged<T>(setter: ((up: T | ((p: T) => T)) => void) | undefined, newValue: T) {
  if (!setter) return;
  setter((prev: T) => {
    if (prev === newValue) return prev;
    try {
      if (JSON.stringify(prev) === JSON.stringify(newValue)) return prev;
    } catch {
      /* ignore */
    }
    return newValue;
  });
}

export interface CloudSyncSetters {
  setSettings: (v: StrideSyncPayload["settings"] | ((p: StrideSyncPayload["settings"]) => StrideSyncPayload["settings"])) => void;
  setIcons: (v: StrideSyncPayload["icons"] | ((p: StrideSyncPayload["icons"]) => StrideSyncPayload["icons"])) => void;
  setIconLibrary: (v: StrideSyncPayload["iconLibrary"] | ((p: StrideSyncPayload["iconLibrary"]) => StrideSyncPayload["iconLibrary"])) => void;
  setCourseDefs: (v: StrideSyncPayload["courseDefs"] | ((p: StrideSyncPayload["courseDefs"]) => StrideSyncPayload["courseDefs"])) => void;
  setHabitDefs: (v: StrideSyncPayload["habitDefs"] | ((p: StrideSyncPayload["habitDefs"]) => StrideSyncPayload["habitDefs"])) => void;
  setFolders: (v: StrideSyncPayload["folders"] | ((p: StrideSyncPayload["folders"]) => StrideSyncPayload["folders"])) => void;
  setFolderPages: (v: StrideSyncPayload["folderPages"] | ((p: StrideSyncPayload["folderPages"]) => StrideSyncPayload["folderPages"])) => void;
  setTasks: (v: StrideSyncPayload["tasks"] | ((p: StrideSyncPayload["tasks"]) => StrideSyncPayload["tasks"])) => void;
  setGraphSettings: (
    v: StrideSyncPayload["graphSettings"] | ((p: StrideSyncPayload["graphSettings"]) => StrideSyncPayload["graphSettings"])
  ) => void;
  setProgress: (v: StrideSyncPayload["progress"] | ((p: StrideSyncPayload["progress"]) => StrideSyncPayload["progress"])) => void;
  setSubProg: (v: StrideSyncPayload["subProg"] | ((p: StrideSyncPayload["subProg"]) => StrideSyncPayload["subProg"])) => void;
  setHabits: (v: StrideSyncPayload["habits"] | ((p: StrideSyncPayload["habits"]) => StrideSyncPayload["habits"])) => void;
  setHabHist: (v: StrideSyncPayload["habHist"] | ((p: StrideSyncPayload["habHist"]) => StrideSyncPayload["habHist"])) => void;
  setNotes: (v: StrideSyncPayload["notes"] | ((p: StrideSyncPayload["notes"]) => StrideSyncPayload["notes"])) => void;
  setRecStart: (v: StrideSyncPayload["recStart"] | ((p: StrideSyncPayload["recStart"]) => StrideSyncPayload["recStart"])) => void;
}

export interface SyncKeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  key(index: number): string | null;
  readonly length: number;
}

let activeKv: SyncKeyValueStore | null = null;

function kvStore(): SyncKeyValueStore | null {
  if (activeKv) return activeKv;
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

const BASELINE_KEY_PREFIX = "stride_sync_baseline_";
const OWNER_KEY = "stride_sync_owner";

function readBaseline(uid: string): { local: string; remote: string } | null {
  try {
    const kv = kvStore();
    if (!kv) return null;
    const raw = kv.getItem(BASELINE_KEY_PREFIX + uid);
    if (!raw) return null;
    const v = JSON.parse(raw);
    return v && typeof v.local === "string" && typeof v.remote === "string" ? v : null;
  } catch {
    return null;
  }
}

const EXTRAS_BASELINE_PREFIX = "stride_sync_extras_baseline_";
// Durable "extras apply unresolved" marker. Set BEFORE downloaded extras are written and cleared only after every key was acked and the
// extras baseline advanced. While it exists, this device's extras are a mix of old and cloud values and are NEVER uploaded (not by a
// normal push, not by "use this device"); the next cycle re-applies the cloud extras instead of prompting.
const EXTRAS_PENDING_PREFIX = "stride_sync_extras_pending_";
// Marker value: "1" = apply started/failed, no snapshot yet; "s:<content>" = this device's extras as of the failed apply boundary. A later fingerprint mismatch means the user edited extras since: that is a real local edit, so the cycle
// asks instead of silently re-applying the cloud copy over it.
function readExtrasPendingVal(uid: string): string | null {
  try { const v = kvStore()?.getItem(EXTRAS_PENDING_PREFIX + uid); return v ? v : null; } catch { return "?"; } // unreadable: fail closed, no snapshot
}
function setExtrasPending(uid: string, val: string = "1"): boolean {
  try { const kv = kvStore(); if (!kv) return false; kv.setItem(EXTRAS_PENDING_PREFIX + uid, val); return kv.getItem(EXTRAS_PENDING_PREFIX + uid) === val; } catch { return false; }
}
// The pending-apply marker lives in the device key-value store (not Firestore), so it can be much larger than the old
// 200 KB: 4 MB stays inside the ~5 MB localStorage budget while covering a full 900 KB extras map (pre-apply + cloud
// values plus per-key state). The real size gate is EXTRAS_APPLY_MAX on the map itself, checked before any write.
const EXTRAS_SNAPSHOT_MAX = 4000000;
// A1-A4: an extras map (all keys together) up to 900 KB must apply cleanly; 900 KB stays below the 1 MiB Firestore
// document limit with room for the document envelope. Above this bound the apply fails closed with a visible error
// and no retry loop.
export const EXTRAS_APPLY_MAX = 900 * 1024;
export function checkExtrasApplySize(items: Record<string, unknown>): { ok: boolean; bytes: number } {
  const bytes = stableStringify(items).length;
  return { ok: bytes <= EXTRAS_APPLY_MAX, bytes };
}
// A1-A4: the payload-setter apply path for the four synced sets shares the 900 KB apply bound and fails closed the
// same way: everything bound for the setters is measured BEFORE any apply runs; over the bound nothing is applied,
// a visible error ends the cycle, and only the user's Sync retries.
export function checkSyncedSetterApplySize(items: Record<string, unknown>): { ok: boolean; bytes: number } {
  return checkExtrasApplySize(items);
}
const ABSENT = "~absent~";
// Marker "k:" + JSON {allowed, st, prov}. allowed: per key, the values this device may legitimately hold mid-apply (pre-apply + every
// cloud value tried): the value-only fallback for a host that reports no provenance. st: with a provenance host, the exact per-key
// state: "p" = not applied (must still hold v, the pre-apply value), "a" = applied (must still hold v, the cloud value we wrote),
// "e" = a non-apply writer touched it while its apply was in flight (always a conflict). prov = a provenance result was seen.
type ExMarker = { allowed: Record<string, string[]>; st: Record<string, { s: "p" | "a" | "e"; v: string }>; prov: boolean };
function parseExMarker(v: string | null): ExMarker | null {
  if (!v || !v.startsWith("k:")) return null;
  try { const o = JSON.parse(v.slice(2)); return o && typeof o === "object" && o.allowed && o.st ? o : null; } catch { return null; }
}
function clearExtrasPending(uid: string): void {
  try { kvStore()?.removeItem(EXTRAS_PENDING_PREFIX + uid); } catch { /* best effort */ }
}
// Optional "extras" layer (user content that is not part of the core payload) is stored in its OWN document
// users/{uid}/apps/my-life-pro/extras/v1 so older clients, which only read the data/ shards, never see it.
const EXTRAS_KEYS = ["customFilters", "customTags", "coreFolderPages", "folderPageItems", "folderPageNotebooks", "focusRecords", "focusDailyLog", "quotesLibrary", "quotesPrefs", "journalEntries", "countdowns", "savedFilters", "tagDefs", "taskDefaults", "calendarColorRules", "addBarPrefs", "focusPresets", "groupSort", "listPrefs", "smartListModes", "calendarVisible", "sketchScope", "reading"];
// A1-A4: the last four keys are the synced sets (SYNCED_KINDS). decideExtras and the extras baselines cover only the
// OTHER keys (the "core" extras): the synced sets converge by per-entry merge (decideSyncedExtra) and never produce
// "conflict". Core-only views keep the old baseline format byte-identical (these keys are new, old baselines never
// contained them).
const SYNCED_KEY_SET: ReadonlySet<string> = new Set(SYNCED_KINDS as readonly string[]);

/** A1-A4 payload exposure: the setter name that makes a host sync one of the four approved envelopes straight from
    StrideSyncPayload (useStrideCloudSync payload), instead of the opaque extras map. A host participates in a set by
    providing its setter; the envelope itself may still be absent on first sync (a cloud copy then applies). */
export const SYNCED_PAYLOAD_SETTERS: Record<SyncedKind, string> = {
  savedFilters: "setSavedFilters",
  tagDefs: "setTagDefs",
  taskDefaults: "setTaskDefaults",
  calendarColorRules: "setCalendarColorRules",
};
/** Synced-set kinds the host syncs from its payload: the kind's payload setter exists. */
export function payloadSyncedKinds(setters: any): SyncedKind[] {
  return SYNCED_KINDS.filter((k) => setters && typeof setters[SYNCED_PAYLOAD_SETTERS[k]] === "function");
}
/** Local view of the four synced sets. A kind with a payload setter reads from the payload (authoritative for that kind);
    any other kind reads from the opaque extras map. Same-account isolation: a payload-carried envelope whose owner is a
    different account is dropped here, so it is never merged, applied or uploaded; uid null/undefined skips that check. */
export function collectSyncedLocals(setters: any, payload: any, extras: Record<string, unknown> | undefined, uid?: string | null): Partial<Record<SyncedKind, unknown>> {
  const out: Partial<Record<SyncedKind, unknown>> = {};
  const pk = payloadSyncedKinds(setters);
  for (const k of SYNCED_KINDS) {
    const v = pk.includes(k) ? (payload ? (payload as any)[k] : undefined) : extras ? extras[k] : undefined;
    if (v === undefined) continue;
    const owner = uid != null && v && typeof v === "object" ? (v as any).owner : null;
    if (uid != null && typeof owner === "string" && owner !== "" && owner !== uid) continue;
    out[k] = v;
  }
  return out;
}
/** Where an applied merged envelope goes: the payload setter when the host participates via payload, else the extras apply path. */
export function routeSyncedApply(setters: any, items: Record<string, unknown>): { viaSetters: Array<{ key: SyncedKind; setter: string; env: unknown }>; viaExtras: Record<string, unknown> } {
  const viaSetters: Array<{ key: SyncedKind; setter: string; env: unknown }> = [];
  const viaExtras: Record<string, unknown> = {};
  for (const k of Object.keys(items)) {
    const sn = (SYNCED_PAYLOAD_SETTERS as Record<string, string>)[k];
    if (sn && setters && typeof setters[sn] === "function") viaSetters.push({ key: k as SyncedKind, setter: sn, env: items[k] });
    else viaExtras[k] = items[k];
  }
  return { viaSetters, viaExtras };
}
function coreOnly(m: Record<string, unknown> | null | undefined): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  if (m) for (const k of Object.keys(m)) if (!SYNCED_KEY_SET.has(k)) o[k] = m[k];
  return o;
}
// A synced-set key inside a CORE extras push payload is always the untouched remote value (omitted when the cloud
// lacks it): the synced merge owns those keys and pushes them separately.
function carrySynced(m: Record<string, unknown>, remote: Record<string, unknown> | null): Record<string, unknown> {
  const out: Record<string, unknown> = { ...m };
  for (const k of SYNCED_KINDS) {
    if (remote && remote[k] !== undefined) out[k] = remote[k];
    else delete out[k];
  }
  return out;
}

function readExtrasBaseline(uid: string): { local: string; remote: string } | null {
  try {
    const raw = kvStore()?.getItem(EXTRAS_BASELINE_PREFIX + uid);
    if (!raw) return null;
    const v = JSON.parse(raw);
    return v && typeof v.local === "string" && typeof v.remote === "string" ? v : null;
  } catch {
    return null;
  }
}

function writeExtrasBaseline(uid: string, local: string, remote: string): void {
  try {
    kvStore()?.setItem(EXTRAS_BASELINE_PREFIX + uid, JSON.stringify({ local, remote }));
  } catch {
    /* best effort */
  }
}

// Forget the extras baseline for an account whose cloud has NO extras document. A baseline describes a document that exists; keeping the
// old one after a "use the cloud copy" choice would make a later, unrelated cloud extras write look like a conflict with local edits.
// Two shapes, by host:
//  - keepNeutral (desktop: the reset stores default values, so the device is not empty): the baseline is rewritten as the real post-reset
//    local text with remote "". The next cycle reads the device as unchanged since the reset, does not upload the defaults, and a later
//    cloud extras write is applied silently. If that write cannot be read back, the removal path below runs and the next cycle uploads the
//    reset defaults once (no value is lost or overwritten; case 7g in the QA harness pins this fallback).
//  - default (mobile and web: the reset removes the extras keys, localAfterReset is "{}"): the baseline key is removed. If removal fails, a
//    neutral baseline (local = localAfterReset, remote "") is written, which matches the device after the reset and gives the same outcome.
// If nothing can be written the old baseline stays: the worst case is one extra "different-data" prompt for extras, never a lost or
// overwritten value, and the failure is logged. Returns whether the baseline is now consistent.
function resetExtrasBaselineForAbsentCloud(uid: string, localAfterReset: string, keepNeutral: boolean = false): boolean {
  try {
    const kv = kvStore();
    if (kv) {
      // keepNeutral: the host reset stores default values, so the device is not empty. Record exactly what it holds (remote "") so the next
      // cycle sees "unchanged since the reset" and does not upload the defaults.
      // KNOWN LIMITATION: if this write fails, the old path below runs and the next cycle uploads the reset defaults once (the previous behavior,
      // no value is lost or overwritten). Case 7g in the QA harness pins this fallback.
      if (keepNeutral) {
        try {
          kv.setItem(EXTRAS_BASELINE_PREFIX + uid, JSON.stringify({ local: localAfterReset, remote: "" }));
          const v0 = readExtrasBaseline(uid);
          if (v0 && v0.remote === "" && v0.local === localAfterReset) return true;
        } catch { /* fall through to the removal path */ }
      }
      kv.removeItem(EXTRAS_BASELINE_PREFIX + uid);
      if (kv.getItem(EXTRAS_BASELINE_PREFIX + uid) === null) return true;
      kv.setItem(EXTRAS_BASELINE_PREFIX + uid, JSON.stringify({ local: localAfterReset, remote: "" }));
      const v = readExtrasBaseline(uid);
      if (v && v.remote === "" && v.local === localAfterReset) return true;
    }
  } catch {
    /* fall through */
  }
  try { console.warn("stride sync: could not reset the extras baseline after choosing the cloud copy; the next extras change may ask once."); } catch { /* no console */ }
  return false;
}

export function decideExtras(localStr: string, localHasAny: boolean, remoteObj: Record<string, unknown> | null, remoteStr: string, base: { local: string; remote: string } | null): "none" | "push" | "apply" | "conflict" {
  if (!remoteObj) {
    // The cloud has no extras document. A neutral baseline (remote "") whose local text equals what this device holds now was written right
    // after a cloud choice: the device holds only the host's reset values, which are not user data, so nothing is pushed until the user edits extras.
    if (base && base.remote === "" && base.local === localStr) return "none";
    return localHasAny ? "push" : "none";
  }
  if (remoteStr === localStr) return "none";
  if (base) {
    if (remoteStr === base.remote) return "push";
    if (localStr === base.local) return "apply";
    return "conflict";
  }
  return localHasAny ? "conflict" : "apply";
}

const OWNER_EMAIL_KEY = "stride_sync_owner_email";

function readOwnerEmail(): string {
  try {
    return kvStore()?.getItem(OWNER_EMAIL_KEY) || "";
  } catch {
    return "";
  }
}

/**
 * Write the device owner marker and read it back. The marker is what keeps another account's data hidden, so a
 * failed write must be visible to the caller instead of being swallowed. Exported with an explicit store so the
 * owner-marker tests can drive it with a store that refuses writes.
 */
export function ensureOwnerMarker(kv: SyncKeyValueStore | null, uid: string, email = ""): boolean {
  if (!kv) return false;
  try {
    kv.setItem(OWNER_KEY, uid);
    if (email) kv.setItem(OWNER_EMAIL_KEY, email);
    return kv.getItem(OWNER_KEY) === uid;
  } catch {
    return false;
  }
}

export function writeBaseline(uid: string, local: string, remote: string, email: string = "", kv: SyncKeyValueStore | null = kvStore()): void {
  try {
    if (!kv) return;
    // The owner marker is written FIRST, on its own: it is a few bytes, while the baseline carries both payload
    // hashes and can be refused by a nearly full store. Writing the baseline first left a device that had already
    // taken the cloud copy with no owner marker at all, which the adopt-cloud path then reported as "Could not
    // record that this device now belongs to this account" (reproduced on the deployed web app, 2026-12-20).
    ensureOwnerMarker(kv, uid, email);
    kv.setItem(BASELINE_KEY_PREFIX + uid, JSON.stringify({ local, remote }));
  } catch {
    /* best effort */
  }
}

let baselineEpoch = 0;

/**
 * Forget every stored sync baseline (core, extras, owner) after a deliberate local reset, so the next
 * cycle sees "device never synced, local pristine" and applies the cloud copy instead of reading the
 * emptied local state as an intentional deletion to push. Local backups are kept. Mounted sync hooks
 * also drop their in-memory baseline on the next cycle. Never touches the cloud.
 */
export function clearSyncBaselines(): void {
  baselineEpoch++;
  try {
    const kv = kvStore();
    if (!kv) return;
    const drop: string[] = [];
    for (let i = 0; i < kv.length; i++) {
      const k = kv.key(i);
      if (k && (k.startsWith(BASELINE_KEY_PREFIX) || k.startsWith(EXTRAS_BASELINE_PREFIX) || k.startsWith(EXTRAS_PENDING_PREFIX) || k === OWNER_KEY || k === OWNER_EMAIL_KEY)) drop.push(k);
    }
    drop.forEach((k) => kv.removeItem(k));
  } catch {
    /* best effort */
  }
}

// Cloud choice on a device that belongs to ANOTHER account: before any local data is replaced, durably record that the device no longer
// belongs to its previous owner ("pending:<uid>" matches nobody, so both accounts are gated until the choice completes). Without this,
// a failed owner write AFTER the apply leaves the new account's data under the old owner's marker, and the old account signing back in
// would upload that data into its own cloud. Returns false (nothing changed) when the marker cannot be read back.
function markOwnerPending(uid: string): boolean {
  try {
    const kv = kvStore(); if (!kv) return false;
    kv.setItem(OWNER_KEY, "pending:" + uid);
    // The stored owner email names the previous owner; once the marker no longer does, it must not be shown for this device.
    try { kv.removeItem(OWNER_EMAIL_KEY); } catch { /* best effort */ }
    return kv.getItem(OWNER_KEY) === "pending:" + uid;
  } catch {
    return false;
  }
}

function readOwner(): string {
  try {
    return kvStore()?.getItem(OWNER_KEY) || "";
  } catch {
    return "";
  }
}

/** The uid this device's data was last synced with ("" when unknown). Lets a host hold back the previous account's content. */
export function getDeviceSyncOwner(): string {
  return readOwner();
}

const SUMMARY_KEYS = ["tasks", "courseDefs", "habitDefs", "folders", "folderPages", "notes", "iconLibrary", "progress", "subProg", "habits", "habHist", "settings", "icons", "graphSettings", "recStart"] as const;

export interface ConflictCategory {
  key: string;
  cloud: number;
  device: number;
}

function sizeOf(v: unknown): number {
  if (Array.isArray(v)) return v.length;
  if (v && typeof v === "object") return Object.keys(v as object).length;
  return v ? 1 : 0;
}

function diffCategories(cloud: Record<string, any>, device: Record<string, any>): ConflictCategory[] {
  const out: ConflictCategory[] = [];
  for (const key of SUMMARY_KEYS) {
    const c = key === "notes" ? normalizeNotesBlob(cloud[key]) : cloud[key];
    const d = key === "notes" ? normalizeNotesBlob(device[key]) : device[key];
    let same = false;
    try {
      same = stableStringify(c ?? null) === stableStringify(d ?? null);
    } catch {
      same = false;
    }
    if (!same) out.push({ key, cloud: sizeOf(c), device: sizeOf(d) });
  }
  return out;
}

function saveLocalBackup(uid: string, payload: unknown, kind: string = "presync"): boolean {
  try {
    const kv = kvStore();
    if (!kv) return false;
    const prefix = `stride_${kind}_backup_${uid}_`;
    kv.setItem(prefix + new Date().toISOString(), JSON.stringify(payload));
    const keys: string[] = [];
    for (let i = 0; i < kv.length; i++) {
      const k = kv.key(i);
      if (k && k.startsWith(prefix)) keys.push(k);
    }
    keys.sort();
    // The copy kept before a cloud choice may be the only copy of unsynced edits: retries and account switching must not push it out.
    const keep = kind === "devicebeforecloud" ? 25 : 3;
    while (keys.length > keep) kv.removeItem(keys.shift() as string);
    return true;
  } catch {
    return false;
  }
}

/** Saves a backup and reads it back: true only when the newest stored copy is byte-identical to what was meant to be saved. */
function saveLocalBackupVerified(uid: string, payload: unknown, kind: string): boolean {
  try {
    if (!saveLocalBackup(uid, payload, kind)) return false;
    const kv = kvStore();
    if (!kv) return false;
    const prefix = `stride_${kind}_backup_${uid}_`;
    let newest = "";
    for (let i = 0; i < kv.length; i++) {
      const k = kv.key(i);
      if (k && k.startsWith(prefix) && k > newest) newest = k;
    }
    return newest !== "" && kv.getItem(newest) === JSON.stringify(payload);
  } catch {
    return false;
  }
}

const CORE_DOMAIN_KEYS = ["settings", "icons", "iconLibrary", "courseDefs", "habitDefs", "folders", "folderPages", "tasks", "graphSettings", "progress", "subProg", "habits", "habHist", "notes", "recStart"] as const;

// ---- Selective sync (per device, key stride_sync_rules_v1, never synced). Default all=true => every helper below is the identity. ----
function activeSyncRules(): SyncRules | null {
  let r: SyncRules;
  try { r = parseSyncRules(kvStore()?.getItem(SYNC_RULES_KEY)); } catch { return null; }
  return r.all ? null : r;
}
function selFolders(p: any): FolderLike[] {
  const n = p && p.notes;
  const nf = n && typeof n === "object" && !Array.isArray(n) && Array.isArray(n.folders) ? n.folders : [];
  return [...(Array.isArray(p?.folders) ? p.folders : []), ...nf];
}
function uniqById(a: any[]): any[] { const seen = new Set<string>(); const out: any[] = []; for (const x of a) { const id = x && x.id; if (typeof id !== "string" || seen.has(id)) continue; seen.add(id); out.push(x); } return out; }
function selNotes(p: any): { arr: any[]; wrap: (a: any[]) => any } {
  const n = p && p.notes;
  if (Array.isArray(n)) return { arr: n, wrap: (a) => a };
  if (n && typeof n === "object" && Array.isArray(n.notes)) return { arr: n.notes, wrap: (a) => ({ ...n, notes: a }) };
  return { arr: [], wrap: (a) => a };
}
const SEL_ARRAYS: Array<[string, "task" | "course"]> = [["tasks", "task"], ["folderPages", "task"], ["courseDefs", "course"]];
/** The comparable view of a payload (hash, diff, baselines): excluded items removed. Identity when syncing everything. */
function viewPayload(p: any): any {
  const rules = activeSyncRules();
  if (!rules || !p) return p;
  const rx = withSubtrees(selFolders(p), rules);
  const out: any = { ...p };
  for (const [k, kind] of SEL_ARRAYS) if (Array.isArray(p[k])) out[k] = filteredView(kind, p[k], rx);
  if (p.notes !== undefined) { const n = selNotes(p); out.notes = n.wrap(n.arr.filter((x: any) => noteIncludedExt(x, rules, selFolders(p))).sort((a: any, b: any) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))); }
  for (const k of ["progress", "subProg"]) if (p[k] && typeof p[k] === "object") out[k] = mergeRecordForPush(p[k], {}, rules);
  return out;
}
/** Payload to write to the cloud: local included items plus the REMOTE copy of every excluded item. Throws (fail closed) if any excluded remote item would be lost. */
function mergePayloadForPush(local: any, remote: any): any {
  const rules = activeSyncRules();
  if (!rules) return local;
  const folders = [...selFolders(local), ...selFolders(remote || {})];
  const rx = withSubtrees(folders, rules);
  const out: any = { ...local };
  const r = remote || {};
  for (const [k, kind] of SEL_ARRAYS) {
    if (!Array.isArray(local[k]) && !Array.isArray(r[k])) continue;
    // Never throws: on any failure or if an excluded remote item would be lost, this category is written back as the untouched remote copy.
    out[k] = guardedOr(() => {
      const merged: any[] = k === "tasks" ? mergeTasksForPush(local[k] || [], r[k] || [], rules, folders) : k === "courseDefs" ? mergeCourseDefsForPush(local[k] || [], r[k] || [], rules) : mergeForPush(kind, local[k] || [], r[k] || [], rx);
      if (lostExcluded(kind, r[k] || [], merged, rx).length) throw new Error("selective guard");
      return merged;
    }, r[k] || []);
  }
  const ln = selNotes(local), rn = selNotes(r);
  const mn = guardedOr(() => {
    const m = mergeNotesForPush(ln.arr, rn.arr, rules, folders) as any[];
    const have = new Set(m.map((x) => x.id));
    if (rn.arr.some((x: any) => !noteIncludedExt(x, rules, folders) && !have.has(x.id)) || wouldWipeRemote(rn.arr, m)) throw new Error("selective guard");
    return m;
  }, rn.arr as any[]);
  out.notes = ln.wrap(mn);
  for (const k of ["progress", "subProg"]) out[k] = mergeRecordForPush(local[k] || {}, r[k] || {}, rules);
  return out;
}
/** Payload to apply locally: remote included items plus ALL local excluded items. */
function mergePayloadForPull(local: any, remote: any): any {
  const rules = activeSyncRules();
  if (!rules) return remote;
  const folders = [...selFolders(local), ...selFolders(remote)];
  const rx = withSubtrees(folders, rules);
  const out: any = { ...remote };
  const l = local || {};
  for (const [k, kind] of SEL_ARRAYS) {
    if (!Array.isArray(l[k]) && !Array.isArray(remote[k])) continue;
    out[k] = guardedOr(() => (k === "tasks" ? mergeTasksForPull(l[k] || [], remote[k] || [], rules, folders) : k === "courseDefs" ? mergeCourseDefsForPull(l[k] || [], remote[k] || [], rules) : mergeForPull(kind, l[k] || [], remote[k] || [], rx)) as any[], l[k] || []);
  }
  const ln = selNotes(l), rn = selNotes(remote);
  out.notes = rn.wrap(guardedOr(() => mergeNotesForPull(ln.arr, rn.arr, rules, folders) as any[], ln.arr));
  for (const k of ["progress", "subProg"]) out[k] = mergeRecordForPull(l[k] || {}, remote[k] || {}, rules);
  return out;
}
void resolveConflictMerged;

function applyRemoteData(remote: Record<string, any>, setters: CloudSyncSetters): void {
  if (!remote || typeof remote !== "object") return;
  const r = remote;
  if (Object.prototype.hasOwnProperty.call(remote, "settings")) {
    applyIfChanged(setters.setSettings, r.settings || {});
  }
  if (Object.prototype.hasOwnProperty.call(remote, "icons")) {
    applyIfChanged(setters.setIcons, r.icons || {});
  }
  if (Object.prototype.hasOwnProperty.call(remote, "iconLibrary")) {
    applyIfChanged(setters.setIconLibrary, (r.iconLibrary || []) as StrideSyncPayload["iconLibrary"]);
  }
  if (Object.prototype.hasOwnProperty.call(remote, "courseDefs")) {
    applyIfChanged(setters.setCourseDefs, r.courseDefs || []);
  }
  if (Object.prototype.hasOwnProperty.call(remote, "habitDefs")) {
    applyIfChanged(setters.setHabitDefs, r.habitDefs || []);
  }
  if (Object.prototype.hasOwnProperty.call(remote, "folders")) {
    applyIfChanged(setters.setFolders, r.folders || []);
  }
  if (Object.prototype.hasOwnProperty.call(remote, "folderPages")) {
    applyIfChanged(setters.setFolderPages, r.folderPages || []);
  }
  if (Object.prototype.hasOwnProperty.call(remote, "tasks")) {
    applyIfChanged(setters.setTasks, r.tasks || []);
  }
  if (Object.prototype.hasOwnProperty.call(remote, "graphSettings")) {
    applyIfChanged(setters.setGraphSettings, r.graphSettings || {});
  }
  if (Object.prototype.hasOwnProperty.call(remote, "progress")) {
    applyIfChanged(setters.setProgress, r.progress || {});
  }
  if (Object.prototype.hasOwnProperty.call(remote, "subProg")) {
    applyIfChanged(setters.setSubProg, r.subProg || {});
  }
  if (Object.prototype.hasOwnProperty.call(remote, "habits")) {
    applyIfChanged(setters.setHabits, r.habits || {});
  }
  if (Object.prototype.hasOwnProperty.call(remote, "habHist")) {
    applyIfChanged(setters.setHabHist, r.habHist || {});
  }
  if (Object.prototype.hasOwnProperty.call(remote, "notes")) {
    applyIfChanged(setters.setNotes, normalizeNotesBlob(r.notes));
  }
  if (Object.prototype.hasOwnProperty.call(remote, "recStart")) {
    applyIfChanged(setters.setRecStart, r.recStart || "");
  }
}

export interface UseStrideCloudSyncParams {
  db: Firestore | null;
  user: User | null;
  ready: boolean;
  enabled: boolean;
  payload: StrideSyncPayload;
  payloadHash?: string;
  setters: any;
  /** True only when this device had no persisted user data at boot and nothing was edited since. */
  deviceUntouched?: boolean;
  /** Durable store for the sync baseline and local backups. Defaults to localStorage. */
  storage?: SyncKeyValueStore;
  /** Optional extras layer: only keys that are actually stored on this device. Omit to disable. */
  extras?: Record<string, unknown>;
  /** Applies cloud extras (only the keys present in the cloud) to the device. */
  // May return a promise; false (or a rejection) means the extras were not durably stored on this device.
  applyExtras?: (items: Record<string, unknown>) => void | boolean | Promise<void | boolean>;
  // Optional durability ack for applied cloud data: resolves false when a local write failed after sinceMs.
  // Without it (web, mobile) behavior is unchanged.
  confirmApplied?: (sinceMs: number) => boolean | Promise<boolean>;
  // Optional atomic local apply (desktop). beginAtomic() is called at the start of every cycle, BEFORE the local data is read, and
  // returns an opaque context. applyAtomic() then stores core and extras as ONE all-or-nothing unit and refuses (ok:false, nothing
  // changed, nothing published) when the user changed synced data on this device after the context was taken, when the store refuses,
  // or when isCurrent() is false (reset/account switch). Without both, the per-key apply path below is used unchanged.
  /**
   * Host reset of the synced core data to its own canonical empty state. Used when the user chooses the cloud copy and the cloud
   * lacks domains this device holds, so no value of another account (or of an older state) survives next to the cloud copy and is
   * later uploaded as if the user had chosen it. Without it, such a choice is refused when the data belongs to another account.
   */
  resetLocalToEmpty?: (scope: { core: boolean; extras: boolean }) => void;
  beginAtomic?: () => unknown;
  applyAtomic?: (ctx: unknown, applyCore: (() => void) | null, extras: Record<string, unknown> | null, isCurrent: () => boolean, resetScope?: { core: boolean; extras: string[] }) => Promise<{ ok: boolean; reason?: string; /** Values the host stored for the extras names it reset (hosts whose reset stores defaults). Sync records them as the post-reset baseline. */ resetValues?: Record<string, unknown> }>;
  /** Quota fallback: Firebase free quota exhausted -> host syncs the light payload to the user's Drive. True = synced on Drive. */
  onQuotaExceeded?: (lightPayload: StrideSyncPayload, extras: Record<string, unknown>, extracted: ExtractedAttachment[]) => Promise<boolean>;
  /**
   * Attachment bytes lifted out of the Firebase payload (voice, images, PDFs).
   * The host stores them on the user's Drive; only pointers go to Firebase.
   * Best-effort: a failure here never blocks or fails the light sync, and
   * local data is untouched either way.
   */
  onAttachmentsExtracted?: (extracted: ExtractedAttachment[]) => Promise<unknown>;
}

export function useStrideCloudSync({
  db,
  user,
  ready,
  enabled,
  payload,
  payloadHash: externalPayloadHash,
  setters,
  deviceUntouched = false,
  storage,
  extras,
  applyExtras,
  confirmApplied,
  resetLocalToEmpty,
  beginAtomic,
  applyAtomic,
  onQuotaExceeded,
  onAttachmentsExtracted,
}: UseStrideCloudSyncParams): { status: string; syncMode: SyncMode; lastSync: string; error: string; syncedPayloadHash: string; conflict: { reason: string; categories: ConflictCategory[]; canReplaceCloud: boolean; deviceOwnerEmail: string; signedInEmail: string; devicePendingOther?: boolean } | null; resolveConflict: (c: "cloud" | "device") => void; getConflictExports: () => { device: unknown; cloud: unknown }; retry: () => void } {
  const [status, setStatus] = useState("idle");
  const [syncMode, setSyncMode] = useState<SyncMode>("local");
  const onQuotaRef = useRef(onQuotaExceeded);
  onQuotaRef.current = onQuotaExceeded;
  const onAttachmentsRef = useRef(onAttachmentsExtracted);
  onAttachmentsRef.current = onAttachmentsExtracted;
  const [lastSync, setLastSync] = useState("");
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState<{ reason: string; categories: ConflictCategory[]; canReplaceCloud: boolean; deviceOwnerEmail: string; signedInEmail: string; devicePendingOther?: boolean; nonce: number } | null>(null);
  const [tick, setTick] = useState(0);
  const [syncedPayloadHash, setSyncedPayloadHash] = useState("");
  // A captured cloud document for replace validation: id is "" (root), "data/<shard>", or "extras/v1";
  // token is the stable string of the doc content (minus updatedAt), "" when the doc does not exist.
  type CloudDocSnap = { id: string; exists: boolean; token: string };
  const conflictRef = useRef<{ rec: Record<string, any>; hash: string; extras: Record<string, unknown> | null; docs: CloudDocSnap[] } | null>(null);
  const extrasRef = useRef<Record<string, unknown> | undefined>(extras);
  extrasRef.current = extras;
  const applyExtrasRef = useRef(applyExtras);
  applyExtrasRef.current = applyExtras;
  const confirmAppliedRef = useRef(confirmApplied);
  confirmAppliedRef.current = confirmApplied;
  const beginAtomicRef = useRef(beginAtomic);
  beginAtomicRef.current = beginAtomic;
  const applyAtomicRef = useRef(applyAtomic);
  applyAtomicRef.current = applyAtomic;
  const resetLocalRef = useRef(resetLocalToEmpty);
  resetLocalRef.current = resetLocalToEmpty;
  const conflictReasonRef = useRef("");
  if (storage) activeKv = storage;
  const deviceUntouchedRef = useRef(deviceUntouched);
  deviceUntouchedRef.current = deviceUntouched;
  const localExportRef = useRef<unknown>(null);
  const decisionRef = useRef<"cloud" | "device" | null>(null);
  const baselineRef = useRef<{ uid: string; local: string; remote: string } | null>(null);
  const baselineEpochRef = useRef(baselineEpoch);
  const lastRemoteHashRef = useRef("");
  const lastWrittenHashRef = useRef("");
  const recentWriteHashesRef = useRef(new Set<string>());
  const lastRemoteRecRef = useRef<Record<string, any> | null>(null);

  // Refs to capture current payload for the sync effect without adding them as dependencies
  const payloadRef = useRef(payload);
  const payloadHashRef = useRef("");

  const docRef = useMemo(() => {
    if (!db || !user?.uid) return null;
    return doc(db, "users", user.uid, "apps", "my-life-pro");
  }, [db, user?.uid]);

  const stringifySafe = useCallback((value: unknown) => {
    try {
      if (value && typeof value === 'object') {
        const copy = { ...value } as any;
        delete copy.updatedAt;
        return stableStringify(copy);
      }
      return stableStringify(value ?? null);
    } catch {
      return "";
    }
  }, []);

  const applyRemoteDataCb = useCallback(
    (remote: Record<string, any>) => {
      startTransition(() => {
        applyRemoteData(remote, setters);
      });
    },
    [setters]
  );

  const payloadHash = useMemo(
    () => (typeof externalPayloadHash === "string" ? externalPayloadHash : stringifySafe(payload)),
    [externalPayloadHash, payload, stringifySafe]
  );

  // Keep refs in sync with latest values
  useEffect(() => {
    payloadRef.current = payload;
    payloadHashRef.current = payloadHash;
  }, [payload, payloadHash]);

  // Account switch / sign-out: drop any pending conflict and other user's baseline
  useEffect(() => {
    if (baselineRef.current && baselineRef.current.uid !== (user?.uid || "")) baselineRef.current = null;
    conflictRef.current = null;
    decisionRef.current = null;
    setConflict(null);
  }, [user?.uid]);

  // Reset state when sync is disabled
  useEffect(() => {
    if (enabled) return;
    lastRemoteHashRef.current = "";
    lastWrittenHashRef.current = "";
    recentWriteHashesRef.current.clear();
    setStatus("idle");
    setError("");
  }, [enabled]);

  // Safe sync cycle: ALWAYS read the cloud first, then decide. No merge heuristics.
  //  - cloud empty (and loaded from server): first upload, push local.
  //  - cloud unchanged since this session saw it: push local (covers intentional deletions).
  //  - cloud changed and local unchanged since baseline: apply cloud.
  //  - device never synced this session (no baseline): equal -> ok; local pristine -> apply cloud
  //    (after a local backup); otherwise CONFLICT.
  //  - cloud changed AND local changed: CONFLICT. Writes blocked until the user picks a side.
  // Baseline is kept per uid so switching accounts never mixes data.
  useEffect(() => {
    if (!enabled || !ready || !docRef || !db || !user?.uid) return;
    // A reset since the conflict was detected makes its snapshot, backup and local payload stale: drop it and re-detect.
    if (baselineEpochRef.current !== baselineEpoch) {
      baselineEpochRef.current = baselineEpoch;
      baselineRef.current = null;
      if (conflictRef.current || decisionRef.current) {
        conflictRef.current = null;
        decisionRef.current = null;
        setConflict(null);
      }
    }
    if (conflictRef.current && !decisionRef.current) {
      setStatus("conflict");
      return;
    }

    let isMounted = true;
    const uid = user.uid;
    setStatus("pulling");
    setError("");

    const fetchRemote = async (withDocs: boolean = false) => {
      const dataCol = collection(docRef, "data");
      const shardsSnap = await getDocs(dataCol);
      if (shardsSnap.metadata && shardsSnap.metadata.fromCache) {
        throw new Error("Cloud data not loaded from server (offline). Nothing was changed.");
      }
      let remotePayload: any = {};
      const shardMap = new Map<string, Record<string, any>>();
      if (shardsSnap.empty) {
        const legacySnap = await getDoc(docRef);
        if (legacySnap.exists()) remotePayload = legacySnap.data() || {};
      } else {
        shardsSnap.forEach((sd) => {
          shardMap.set(sd.id, sd.data() as Record<string, any>);
        });
        shardMap.forEach((d, id) => {
          if (id === NOTES_META_DOC_ID || id.startsWith(NOTES_PART_DOC_PREFIX)) return;
          remotePayload = { ...remotePayload, ...d };
        });
        const chunkedNotes = readChunkedNotesFromShards(shardMap);
        if (chunkedNotes !== null) remotePayload.notes = chunkedNotes;
      }
      const rec = remotePayload as Record<string, any>;
      delete rec.updatedAt;
      delete rec.migratedToShards;
      let docs: CloudDocSnap[] | undefined;
      if (withDocs) {
        // Per-doc content tokens for the conditional replace: every doc the replace would touch or
        // overwrite, including docs that are currently absent (their creation must also abort).
        docs = [];
        const rootSnap = await getDoc(docRef);
        docs.push({ id: "", exists: rootSnap.exists(), token: rootSnap.exists() ? stringifySafe(rootSnap.data()) : "" });
        if (!shardsSnap.empty) {
          for (const id of ["core", "tasks", "activities"]) {
            const d = shardMap.get(id);
            docs.push({ id: "data/" + id, exists: Boolean(d), token: d ? stringifySafe(d) : "" });
          }
          const meta = shardMap.get(NOTES_META_DOC_ID);
          docs.push({ id: "data/" + NOTES_META_DOC_ID, exists: Boolean(meta), token: meta ? stringifySafe(meta) : "" });
          const partCount = meta ? Number((meta as Record<string, unknown>).parts) || 0 : 0;
          for (let i = 0; i < partCount; i++) {
            const pid = NOTES_PART_DOC_PREFIX + String(i).padStart(4, "0");
            const d = shardMap.get(pid);
            docs.push({ id: "data/" + pid, exists: Boolean(d), token: d ? stringifySafe(d) : "" });
          }
        } else {
          // Legacy whole-doc mode: the root token above is the entire cloud state.
        }
      }
      return { rec, hash: stringifySafe(rec), viewHash: stringifySafe(viewPayload(rec)), empty: Object.keys(rec).length === 0, docs };
    };

    // The complete shard/notes write set for a local payload. Shared by the batched push and the
    // transactional conflict replace so both write identical content.
    // True when this device has a durable synced baseline for this uid (set per cycle). Lets an emptied notes blob
    // (delete-all-notes) propagate on the first cycle of a session; a reset clears the baseline so it cannot.
    let durableBaseOk = false;
    // forceNotes: an explicit, backup-verified "use this device" replace must write the notes docs even when the device
    // has no notes and no baseline, otherwise the confirmed replace leaves cloud notes behind and a later routine
    // cycle (which then has a baseline) deletes them silently.
    const buildLocalWrites = (localPayload: StrideSyncPayload, forceNotes = false): Array<{ id: string; content: Record<string, unknown> }> => {
      const writes: Array<{ id: string; content: Record<string, unknown> }> = [];
      const shards = {
        core: {
          settings: localPayload.settings || {},
          icons: localPayload.icons || {},
          iconLibrary: localPayload.iconLibrary || [],
          folders: localPayload.folders || [],
          folderPages: localPayload.folderPages || [],
          recStart: localPayload.recStart || "",
        },
        tasks: { tasks: localPayload.tasks || [] },
        activities: {
          courseDefs: localPayload.courseDefs || [],
          habitDefs: localPayload.habitDefs || [],
          progress: localPayload.progress || {},
          subProg: localPayload.subProg || {},
          habits: localPayload.habits || {},
          habHist: localPayload.habHist || {},
          graphSettings: localPayload.graphSettings || {},
        },
      };
      Object.entries(shards).forEach(([id, content]) => writes.push({ id, content }));
      const normalizedLocalNotes = normalizeNotesBlob(localPayload.notes);
      if (!isNotesBlobEmpty(normalizedLocalNotes) || baselineRef.current?.uid === uid || durableBaseOk || forceNotes) {
        makeNotesShardDocs(normalizedLocalNotes).forEach((entry) => writes.push(entry));
      }
      return writes;
    };

    const pushLocal = async (localPayload: StrideSyncPayload, pushEpoch: number = baselineEpoch) => {
      // A reset (clearSyncBaselines) landing mid-cycle must stop this stale pre-reset snapshot from being written.
      const cancelled = () => !isMounted || pushEpoch !== baselineEpoch;
      if (cancelled()) throw new Error("Sync cancelled");
      const dataCol = collection(docRef, "data");
      const remoteForMerge = activeSyncRules() ? (await fetchRemote()).rec : null;
      const allWrites = buildLocalWrites(remoteForMerge ? mergePayloadForPush(localPayload, remoteForMerge) : localPayload);
      // Delta writes: only shards whose content actually changed go to Firebase.
      // The cycle already read the remote copy, so unchanged shards cost no write quota.
      const remoteRec = remoteForMerge || lastRemoteRecRef.current;
      // Notes shards compare against the shard docs the remote notes would
      // produce: a task-only edit must not rewrite every notes shard and
      // burn free-tier write quota.
      const remoteNotesDocs = remoteRec && remoteRec.notes !== undefined
        ? new Map(makeNotesShardDocs(remoteRec.notes).map((d) => [d.id, stableStringify(d.content)]))
        : null;
      const writes = remoteRec ? allWrites.filter((w) => {
        if (w.id === "core") return stableStringify(w.content) !== stableStringify({ settings: remoteRec.settings || {}, icons: remoteRec.icons || {}, iconLibrary: remoteRec.iconLibrary || [], folders: remoteRec.folders || [], folderPages: remoteRec.folderPages || [], recStart: remoteRec.recStart || "" });
        if (w.id === "tasks") return stableStringify(w.content) !== stableStringify({ tasks: remoteRec.tasks || [] });
        if (w.id === "activities") return stableStringify(w.content) !== stableStringify({ courseDefs: remoteRec.courseDefs || [], habitDefs: remoteRec.habitDefs || [], progress: remoteRec.progress || {}, subProg: remoteRec.subProg || {}, habits: remoteRec.habits || {}, habHist: remoteRec.habHist || {}, graphSettings: remoteRec.graphSettings || {} });
        if (remoteNotesDocs && (w.id === NOTES_META_DOC_ID || w.id.startsWith(NOTES_PART_DOC_PREFIX))) {
          return remoteNotesDocs.get(w.id) !== stableStringify(w.content);
        }
        return true;
      }) : allWrites;
      // Nothing actually changed in the cloud copy: no writes at all, not
      // even the root marker, so an unchanged push costs zero quota.
      if (remoteRec && writes.length === 0) return;
      let batch = writeBatch(db);
      let opCount = 0;
      let bytes = 0;
      for (const entry of writes) {
        const est = utf8ByteLength(stableStringify(entry.content)) + utf8ByteLength(entry.id) + 512;
        if (opCount > 0 && (opCount >= MAX_BATCH_OPS || bytes + est > MAX_BATCH_BYTES_ESTIMATE)) {
          if (cancelled()) throw new Error("Sync cancelled");
          await batch.commit();
          batch = writeBatch(db);
          opCount = 0;
          bytes = 0;
        }
        batch.set(doc(dataCol, entry.id), { ...entry.content, updatedAt: serverTimestamp() }, { merge: true });
        opCount += 1;
        bytes += est;
      }
      if (opCount > 0 && bytes + 1024 > MAX_BATCH_BYTES_ESTIMATE) {
        if (cancelled()) throw new Error("Sync cancelled");
        await batch.commit();
        batch = writeBatch(db);
        opCount = 0;
      }
      if (cancelled()) throw new Error("Sync cancelled");
      batch.set(docRef, { migratedToShards: true, updatedAt: serverTimestamp() }, { merge: true });
      await batch.commit();
    };

    const extrasRef0 = doc(docRef, "extras", "v1");
    const fetchExtras = async () => {
      const snap = await getDoc(extrasRef0);
      if (snap.metadata && snap.metadata.fromCache) {
        throw new Error("Cloud data not loaded from server (offline). Nothing was changed.");
      }
      const data = snap.exists() ? (snap.data() as Record<string, any>) : null;
      const items = data && data.items && typeof data.items === "object" ? (data.items as Record<string, unknown>) : null;
      return { items, str: items ? stableStringify(items) : "", exists: snap.exists(), token: data ? stringifySafe(data) : "" };
    };
    const pushExtras = async (items: Record<string, unknown>) => {
      if (!isMounted) throw new Error("Sync cancelled");
      const lightItems = sanitizeForFirebase(items).payload;
      assertNoAttachmentContent(lightItems);
      await setDoc(extrasRef0, { items: lightItems, updatedAt: serverTimestamp() });
    };

    (async () => {
      const startEpoch = baselineEpoch;
      try {
        // Taken BEFORE the local data is read: any later change the user makes to synced data makes the atomic apply refuse.
        const atomicCtx: unknown = typeof beginAtomicRef.current === "function" && typeof applyAtomicRef.current === "function" ? beginAtomicRef.current() : undefined;
        const localOriginal = payloadRef.current;
        // Hard rule: no attachment content ever goes to Firebase. The cycle works on the light
        // payload (simple text data + Drive pointers); embedded files stay on the device / Drive.
        const light = sanitizeForFirebase(localOriginal);
        assertNoAttachmentContent(light.payload);
        const localPayload = light.payload;
        // Attachment bytes go to the user's Drive (host callback), never to
        // Firebase. Best-effort and deduped host-side; failure changes
        // nothing locally and does not fail the light sync.
        if (light.extracted.length && onAttachmentsRef.current) {
          try { await onAttachmentsRef.current(light.extracted); } catch { /* Drive unavailable: pointers still sync, bytes stay local */ }
        }
        const cycleHash = payloadHashRef.current;
        const localStable = stringifySafe(localPayload);
        const localViewStable = stringifySafe(viewPayload(localPayload));
        // A local reset (clearSyncBaselines) while this cycle is in flight must not be undone by the cycle
        // finishing later and re-persisting an old baseline, which the next cycle would read as "cloud
        // unchanged, local changed" and push the emptied device over the cloud.
        const cycleEpoch = baselineEpoch;
        const cycleStartMs = Date.now();
        // A reset ended this cycle's authority: recover the hook (status idle + fresh cycle) instead of letting
        // providers wait forever on a "synced" that never comes.
        const cancelIdle = () => { if (!isMounted) return; setStatus("idle"); setTick((n) => n + 1); };
        // Returns false when a reset invalidated this cycle; callers must stop (no "synced", no stale hash).
        const commitBase = (bl: { uid: string; local: string; remote: string }): boolean => {
          if (cycleEpoch !== baselineEpoch) return false;
          baselineRef.current = bl;
          writeBaseline(uid, bl.local, bl.remote, user?.email || "");
          return true;
        };
        if (baselineEpochRef.current !== baselineEpoch) { baselineEpochRef.current = baselineEpoch; baselineRef.current = null; }
        if (baselineRef.current && baselineRef.current.uid !== uid) baselineRef.current = null;
        const durable = baselineRef.current?.uid === uid ? baselineRef.current : (() => { const b = readBaseline(uid); return b ? { uid, ...b } : null; })();
        // Data on this device that was last synced with ANOTHER account is not this account's history: the baseline this account
        // wrote earlier says nothing about it, so it must never be read as "this account's own unsynced edits" and pushed (that
        // would overwrite this account's cloud with the other account's data). No baseline here means a conflict, decided by the user.
        const owner = readOwner();
        const foreignDevice = owner !== "" && owner !== uid && !deviceUntouchedRef.current;
        const base = foreignDevice ? null : durable;
        durableBaseOk = Boolean(base);

        const remote = await fetchRemote();
        if (!isMounted) return;
        lastRemoteRecRef.current = remote.rec;
        // A pulled light payload gets its locally-held embedded content back before any apply.
        remote.rec = rehydrateFromLocal(remote.rec, localOriginal);

        const extrasArmed = typeof applyExtrasRef.current === "function" && extrasRef.current !== undefined;
        // A1-A4: payload-carried envelopes (the host provides the kind's setter) run the same extras pipeline.
        const extrasOn = extrasArmed || payloadSyncedKinds(setters).length > 0;
        const localE: Record<string, unknown> = {};
        if (extrasArmed && extrasRef.current) for (const k of EXTRAS_KEYS) if (extrasRef.current[k] !== undefined) localE[k] = extrasRef.current[k];
        Object.assign(localE, collectSyncedLocals(setters, localPayload, extrasArmed ? extrasRef.current : undefined, uid));
        const extrasExtracted: ExtractedAttachment[] = [];
        for (const k of Object.keys(localE)) {
          const clean = sanitizeForFirebase(localE[k]);
          localE[k] = clean.payload;
          extrasExtracted.push(...clean.extracted);
        }
        if (extrasExtracted.length && onAttachmentsRef.current) {
          try { await onAttachmentsRef.current(extrasExtracted); } catch { /* best-effort, see above */ }
        }
        const localEStr = stableStringify(localE);
        const localEHas = Object.keys(localE).length > 0;
        // A1-A4: core extras = everything except the four synced sets.
        const localCore = coreOnly(localE);
        const localCoreStr = stableStringify(localCore);
        const localCoreHas = Object.keys(localCore).length > 0;
        // Selective sync for extras/v1: only folderPageItems and folderPageNotebooks are folder-scoped. Entries of excluded (or unresolvable) folders are
        // never pushed over and never overwritten locally; every other extras key syncs as before. Identity when syncing everything.
        const xr = extrasOn ? activeSyncRules() : null;
        const xFolders: FolderLike[] = xr ? uniqById([...selFolders(localPayload), ...selFolders((remote as any).rec)]) : [];
        const xPages: any[] = xr ? uniqById([...(Array.isArray((localPayload as any)?.folderPages) ? (localPayload as any).folderPages : []), ...(Array.isArray((remote as any).rec?.folderPages) ? (remote as any).rec.folderPages : [])]) : [];
        const xPull = (ri: Record<string, unknown> | null): Record<string, unknown> | null => {
          if (!ri || !xr) return ri;
          const m = (mergeExtrasForPull({ items: localE }, { items: ri }, xr, xFolders, xPages) as any)?.items;
          const out: Record<string, unknown> = {};
          if (m && typeof m === "object") for (const k of Object.keys(m)) if (k in ri) out[k] = m[k];
          return out;
        };
        const xPush = (ri: Record<string, unknown> | null): Record<string, unknown> | null => {
          if (!xr) {
            // Never drop a remote key: carry over every cloud extras key this device does not hold (missing locally, or a key this build does not list),
            // so a device that never received a key cannot erase it by pushing. Guarded: any problem falls back to the device's own keys only.
            const out: Record<string, unknown> = { ...localE };
            try { if (ri && typeof ri === "object") for (const k of Object.keys(ri)) if (!(k in out) && ri[k] !== undefined && ri[k] !== null) out[k] = ri[k]; } catch { /* keep the device keys */ }
            return out;
          }
          const r = { items: ri || {} };
          const m = (mergeExtrasForPush({ items: localE }, r, xr, xFolders, xPages) as any)?.items;
          if (!m || typeof m !== "object") return null;
          if (lostExtras(r, { items: m }, xr, xFolders, xPages).length > 0) return null; // never write a payload that would drop a held remote entry
          return m;
        };
        const remoteX = extrasOn ? await fetchExtras() : { items: null as Record<string, unknown> | null, str: "", exists: false, token: "" };
        const remoteCoreItems = remoteX.items ? coreOnly(remoteX.items) : null;
        const remoteCoreStr = remoteCoreItems ? stableStringify(remoteCoreItems) : "";
        if (!isMounted) return;
        const eBase = foreignDevice ? null : readExtrasBaseline(uid);
        const finishExtrasBaseline = (l: string, r: string) => { if (cycleEpoch === baselineEpoch) { writeExtrasBaseline(uid, l, r); clearExtrasPending(uid); } };
        const extrasPendingVal = extrasOn ? readExtrasPendingVal(uid) : null;
        const extrasPending = extrasPendingVal !== null;
        let extrasSkippedOnReplace = false;
        let extrasAtomicDone = false;
        const useAtomic = () => atomicCtx !== undefined && typeof applyAtomicRef.current === "function";
        // One all-or-nothing local apply. A refusal changes nothing and ends this cycle in an error; it never retries by itself, so the
        // next attempt (the user's Sync) starts from a fresh read of the device and of the cloud.
        let atomicResetValues: Record<string, unknown> | null = null;
        const atomicApplyAck = async (rec: Record<string, any> | null, items: Record<string, unknown> | null, resetScope?: { core: boolean; extras: string[] }) => {
          const f = applyAtomicRef.current; if (!f) throw new Error("Could not save the downloaded data on this device. Nothing was changed or marked as synced.");
          if (items && !extrasPending && localEHas && !saveLocalBackup(uid, { extras: localE }, "extrasbefore")) throw new Error("Could not back up this device's custom lists and tags before downloading the cloud copy. Nothing was changed.");
          let r: { ok: boolean; reason?: string; resetValues?: Record<string, unknown> } = { ok: false, reason: "error" };
          try { r = await f(atomicCtx, rec ? () => applyRemoteDataCb(rec) : null, items, () => cycleEpoch === baselineEpoch, resetScope); } catch { r = { ok: false, reason: "error" }; }
          if (r && r.ok === true && r.resetValues && typeof r.resetValues === "object") atomicResetValues = r.resetValues;
          if (!r || r.ok !== true) throw new Error(r && r.reason === "edited" ? "Your data changed on this device while the cloud copy was being downloaded. Nothing was replaced or marked as synced. Press Sync to try again." : "Could not save the downloaded data on this device. Nothing was changed or marked as synced.");
        };
        // Applied cloud data must be durably stored locally before any baseline advances or the cycle reports synced.
        // A failure throws here, before the baseline write, so a retry or restart still sees the old baseline and cannot push stale/default data.
        let curMarker: ExMarker | null = null;
        const applyExtrasAck = async (items: Record<string, unknown>) => {
          const f = applyExtrasRef.current; if (!f) return;
          if (cycleEpoch === baselineEpoch) {
            // First apply attempt only: keep the device's own extras aside before cloud values overwrite them (later retries must not
            // rotate this copy out). The marker must be durably set BEFORE any extras key is written, or a crash mid-apply would look clean.
            if (!extrasPending) {
              if (localEHas && !saveLocalBackup(uid, { extras: localE }, "extrasbefore")) throw new Error("Could not back up this device's custom lists and tags before downloading the cloud copy. Custom lists and tags were not changed.");
            }
            // Ownership boundary (no timing): before ANY extras key is written, durably record, per key, the only values this device may
            // legitimately hold while the apply is unfinished: the pre-apply value and every cloud value we try to write. Any other value
            // later is a genuine user edit. Written before every attempt; a failed write aborts before anything is changed (fail closed).
            // A1-A4: refuse an oversized extras map BEFORE the marker or any key is written (fail closed, visible error,
            // no retry loop: the cycle ends in error and only the user's Sync retries).
            if (!checkExtrasApplySize(items).ok) throw new Error("The downloaded custom lists and tags are too large to save on this device. Nothing was changed.");
            const mk: ExMarker = parseExMarker(extrasPendingVal) || { allowed: {}, st: {}, prov: false };
            const add = (k: string, v: unknown) => { const a = mk.allowed[k] || (mk.allowed[k] = []); const sv = v === undefined ? ABSENT : stableStringify(v); if (!a.includes(sv)) a.push(sv); };
            if (!extrasPending) for (const k of EXTRAS_KEYS) add(k, localE[k]);
            for (const k of EXTRAS_KEYS) if (items[k] !== undefined) add(k, items[k]);
            for (const k of Object.keys(items)) if (!mk.st[k]) mk.st[k] = { s: "p", v: localE[k] === undefined ? ABSENT : stableStringify(localE[k]) };
            const mv = "k:" + JSON.stringify(mk);
            if (mv.length > EXTRAS_SNAPSHOT_MAX || !setExtrasPending(uid, mv)) throw new Error("Could not record the extras download on this device. Custom lists and tags were not changed.");
            curMarker = mk;
          }
          let ok: unknown = true; let res: any = undefined; try { res = await f(items); ok = res; } catch { ok = false; }
          if (res && typeof res === "object" && res.provenance === true && curMarker && cycleEpoch === baselineEpoch) {
            // Provenance host: record per key what really happened, even on failure, so a retry can tell unapplied/applied/edited keys apart.
            curMarker.prov = true;
            for (const k of (res.applied || []) as string[]) if (items[k] !== undefined) curMarker.st[k] = { s: "a", v: stableStringify(items[k]) };
            for (const k of (res.edited || []) as string[]) curMarker.st[k] = { s: "e", v: "" };
            const wrote = setExtrasPending(uid, "k:" + JSON.stringify(curMarker));
            if ((res.edited || []).length) throw new Error("Custom lists or tags were changed on this device while the cloud copy was being downloaded. Nothing was marked as synced.");
            if (!wrote) throw new Error("Could not record the extras download on this device. Nothing was marked as synced.");
            ok = res.ok;
          }
          if (ok === false) throw new Error("Could not save the downloaded extras on this device. Nothing was marked as synced.");
        };
        const confirmCoreAck = async () => {
          const f = confirmAppliedRef.current; if (!f) return;
          let ok: unknown = true; try { ok = await f(cycleStartMs); } catch { ok = false; }
          if (ok === false) throw new Error("Could not save the downloaded data on this device. Nothing was marked as synced.");
        };
        // EVERY baseline write (apply, noop, push, extras none/push) goes through these: a device whose memory holds data that never
        // reached disk (failed apply, same-session retry that finds "no change") must not baseline it. The ack retries each unresolved
        // key's persistence from the latest memory value and only passes on a positive store ack.
        const commitBaseAck = async (bl: { uid: string; local: string; remote: string }): Promise<boolean> => { await confirmCoreAck(); return commitBase(bl); };
        const finishExtrasAck = async (l: string, r: string) => { await confirmCoreAck(); finishExtrasBaseline(l, r); };

        // Resolve a pending user decision first
        const decision = decisionRef.current;
        if (conflictRef.current && decision) {
          const c = conflictRef.current;
          conflictRef.current = null;
          decisionRef.current = null;
          setConflict(null);
          if (decision === "cloud") {
            if (cycleEpoch !== baselineEpoch) { cancelIdle(); return; }
            // Keep this device's CURRENT data (including edits made after any failed apply) before the cloud copy replaces it.
            if (!saveLocalBackupVerified(uid, extrasOn ? { ...(payloadRef.current as any), extras: localE } : payloadRef.current, "devicebeforecloud")) throw new Error("Could not save a copy of this device's data before replacing it with the cloud copy. Nothing was changed.");
            { const prevOwner = readOwner(); if (prevOwner !== "" && prevOwner !== uid && !markOwnerPending(uid)) throw new Error("Could not record that this device now belongs to this account. Nothing was changed."); }
            // Domains the cloud copy does not hold must not keep this device's values: after the choice the device must equal the cloud
            // copy (empty where the cloud has nothing), or old values would be uploaded next as if they were chosen.
            const absentCore = CORE_DOMAIN_KEYS.filter((k) => !Object.prototype.hasOwnProperty.call(c.rec, k));
            // Same for the extras layer: a key the cloud copy lacks must not stay on the device next to it (it would be uploaded later).
            const absentExtras = extrasOn && !xr ? EXTRAS_KEYS.filter((k) => localE[k] !== undefined && (!c.extras || c.extras[k] === undefined || c.extras[k] === null)) : [];
            const resetFn = resetLocalRef.current;
            // Atomic hosts stage the reset inside the same all-or-nothing write as the cloud data (see atomicApplyAck's scope argument).
            const atomicScope = { core: absentCore.length > 0, extras: absentExtras as string[] };
            if ((absentCore.length > 0 || absentExtras.length > 0) && !useAtomic()) {
              if (resetFn) resetFn({ core: absentCore.length > 0, extras: absentExtras.length > 0 });
              else if (conflictReasonRef.current === "other-account") throw new Error("This device cannot switch to this account's cloud copy safely yet. Nothing was changed, and a copy of this device's data is saved on this device.");
            }
          if (useAtomic()) {
            const exA = extrasOn && c.extras && applyExtrasRef.current ? xPull(c.extras) : null;
            await atomicApplyAck(c.rec, exA, atomicScope.core || atomicScope.extras.length > 0 ? atomicScope : undefined); await confirmCoreAck(); if (cycleEpoch !== baselineEpoch) { cancelIdle(); return; }
            if (exA) finishExtrasBaseline(xr ? stableStringify({ ...localCore, ...coreOnly(exA) }) : stableStringify(coreOnly(exA)), stableStringify(coreOnly(c.extras)));
            else if (extrasOn && !c.extras && cycleEpoch === baselineEpoch) {
              // Host reset stored defaults: the baseline is the device's extras as they are after the reset (the scoped keys now hold the reset values).
              if (atomicResetValues) { const after: Record<string, unknown> = { ...localE }; for (const k of atomicScope.extras) if (Object.prototype.hasOwnProperty.call(atomicResetValues, k)) after[k] = atomicResetValues[k]; resetExtrasBaselineForAbsentCloud(uid, stableStringify(coreOnly(after)), true); }
              else resetExtrasBaselineForAbsentCloud(uid, "{}");
              clearExtrasPending(uid);
            }
          } else {
          applyRemoteDataCb(mergePayloadForPull(localPayload, c.rec));
            if (extrasOn && c.extras && applyExtrasRef.current) { await applyExtrasAck(xPull(c.extras) as Record<string, unknown>); await confirmCoreAck(); if (cycleEpoch !== baselineEpoch) { cancelIdle(); return; } finishExtrasBaseline(xr ? stableStringify({ ...localCore, ...coreOnly(xPull(c.extras) || {}) }) : stableStringify(coreOnly(c.extras)), stableStringify(coreOnly(c.extras))); } else { await confirmCoreAck(); if (extrasOn && !c.extras && cycleEpoch === baselineEpoch) { resetExtrasBaselineForAbsentCloud(uid, "{}"); clearExtrasPending(uid); } }
          }
            { const bl = { uid, local: c.hash, remote: c.hash }; if (!(await commitBaseAck(bl))) { cancelIdle(); return; } }
            // The owner marker is what keeps another account's data hidden: only report success when it durably names this account.
            if (readOwner() !== uid) {
              if (cycleEpoch !== baselineEpoch) { cancelIdle(); return; }
              // The baseline write above may have been refused by a full store after the cloud copy had already
              // replaced this device's data. The marker alone is a few bytes, so retry it before declaring the
              // device unusable: failing here leaves this account's data on a device with no owner marker.
              if (!ensureOwnerMarker(kvStore(), uid, user?.email || "")) {
                setError("Could not record that this device now belongs to this account. Nothing was uploaded.");
                setStatus("error");
                return;
              }
            }
            { if (cycleEpoch !== baselineEpoch) { cancelIdle(); return; } setSyncedPayloadHash(cycleHash); setStatus("synced"); setSyncMode("firebase"); }
            setLastSync(new Date().toISOString());
            return;
          }
          // A device whose marker is "pending:<other uid>" holds data that belongs to that other account's switch: never copy it into this one.
          { const o = readOwner(); if (o.startsWith("pending:") && o !== "pending:" + uid) throw new Error("This device holds data from another account's unfinished switch, so it cannot be copied into this account. Nothing was uploaded."); }
          // decision === "device": conditional replace. The cloud must still equal the exact snapshot
          // the user was shown and that was backed up locally; any cloud write since then - core,
          // notes or extras - aborts the transaction before any write, and the conflict is re-detected
          // against fresh state so nothing newer is ever overwritten without a matching local backup.
          const expectedBackup = extrasOn ? stringifySafe({ ...(c.rec as any), extras: c.extras || {} }) : stringifySafe(c.rec);
          let backupVerified = false;
          try {
            const kv = kvStore();
            if (kv) {
              const prefix = "stride_cloudcopy_backup_" + uid + "_";
              for (let i = 0; i < kv.length && !backupVerified; i++) {
                const k = kv.key(i);
                if (!k || !k.startsWith(prefix)) continue;
                const raw = kv.getItem(k);
                if (raw && stringifySafe(JSON.parse(raw)) === expectedBackup) backupVerified = true;
              }
            }
          } catch {
            backupVerified = false;
          }
          const xDevItems = extrasOn && localEHas && !extrasPending ? xPush(c.extras) : null;
          const writes = buildLocalWrites(mergePayloadForPush(localPayload, c.rec), true);
          // A transaction cannot be chunked; refuse rather than replace non-atomically.
          const MAX_REPLACE_TX_WRITES = 450;
          const totalWrites = writes.length + 1 + (extrasOn && localEHas ? 1 : 0);
          let replaceError = "";
          if (!backupVerified) {
            replaceError = "moved";
          } else if (totalWrites > MAX_REPLACE_TX_WRITES) {
            // A transaction cannot be chunked; never replace non-atomically.
            replaceError = "too-large";
          } else {
            try {
              // Enumeration guard: the full mutable doc set in this codebase is the fixed shard ids,
              // notes meta/parts, the root doc and extras/v1 (verified against every writer here and
              // the frozen desktop build of this same file). Re-list data/ first: any id created or
              // deleted since the snapshot means the cloud moved. A notes part created after this
              // listing still aborts, because its writer must bump notes_meta.parts in the same commit
              // and the meta token is validated transactionally below.
              const dataColTx = collection(docRef, "data");
              const listing = await getDocs(query(dataColTx));
              const capturedIds = new Set(c.docs.filter((d) => d.id.startsWith("data/") && d.exists).map((d) => d.id));
              let listingMoved = listing.size !== capturedIds.size;
              listing.forEach((sd) => {
                if (!capturedIds.has("data/" + sd.id)) listingMoved = true;
              });
              if (listingMoved) throw new Error("stride-cloud-moved");
              // A reset (clearSyncBaselines) landed during this cycle: the pre-reset snapshot must not replace the cloud.
              if (cycleEpoch !== baselineEpoch) throw new Error("stride-reset-abort");
              await runTransaction(db, async (tx) => {
                if (cycleEpoch !== baselineEpoch) throw new Error("stride-reset-abort");
                for (const d of c.docs) {
                  const ref = d.id === "" ? docRef : doc(docRef, d.id);
                  const snapD = await tx.get(ref);
                  const tok = snapD.exists() ? stringifySafe(snapD.data()) : "";
                  if (tok !== d.token) throw new Error("stride-cloud-moved");
                }
                // Re-check after the awaited reads (and on every SDK contention retry) so a reset cannot commit the stale snapshot.
                if (cycleEpoch !== baselineEpoch) throw new Error("stride-reset-abort");
                for (const w of writes) tx.set(doc(dataColTx, w.id), { ...w.content, updatedAt: serverTimestamp() }, { merge: true });
                tx.set(docRef, { migratedToShards: true, updatedAt: serverTimestamp() }, { merge: true });
                if (xDevItems) tx.set(extrasRef0, { items: xDevItems, updatedAt: serverTimestamp() });
              });
            } catch (e: any) {
              replaceError = e && e.message === "stride-reset-abort" ? "reset" : e && e.message === "stride-cloud-moved" ? "moved" : "failed";
            }
          }
          if (replaceError === "reset") { cancelIdle(); return; }
          if (replaceError) {
            // Fail closed: no cloud write happened (or, for backup/too-large, none was attempted).
            // Re-detect against fresh state so the user decides on current data with a fresh backup.
            if (!isMounted) return;
            try {
              const remoteD = await fetchRemote(true);
              if (!isMounted) return;
              const remoteXD = extrasOn ? await fetchExtras() : remoteX;
              if (!isMounted) return;
              const snapDocs: CloudDocSnap[] = remoteD.docs ? [...remoteD.docs] : [];
              if (extrasOn) snapDocs.push({ id: "extras/v1", exists: remoteXD.exists, token: remoteXD.token });
              if (cycleEpoch !== baselineEpoch) { cancelIdle(); return; }
              conflictRef.current = { rec: remoteD.rec, hash: remoteD.hash, extras: remoteXD.items, docs: snapDocs };
              const freshBackupOk = saveLocalBackup(uid, extrasOn ? { ...remoteD.rec, extras: remoteXD.items || {} } : remoteD.rec, "cloudcopy");
              conflictReasonRef.current = "different-data";
              setConflict({ reason: replaceError === "moved" ? "different-data" : "different-data", categories: diffCategories(remoteD.rec, localPayload as any), canReplaceCloud: replaceError === "too-large" ? false : freshBackupOk, deviceOwnerEmail: "", signedInEmail: user?.email || "", nonce: Date.now() });
              setStatus("conflict");
              if (replaceError === "failed") setError("Replace did not complete; the cloud was not changed.");
            } catch (err2: any) {
              if (!isMounted) return;
              if (cycleEpoch !== baselineEpoch) { cancelIdle(); return; }
              setStatus("error");
              setError(err2 instanceof Error ? err2.message : "Sync failed");
            }
            return;
          }
          if (extrasOn && localEHas && !extrasPending) { if (xDevItems) await finishExtrasAck(localCoreStr, stableStringify(coreOnly(xDevItems))); }
          else if (extrasPending && c.extras && applyExtrasRef.current) { extrasSkippedOnReplace = true; await applyExtrasAck(xPull(c.extras) as Record<string, unknown>); await confirmCoreAck(); if (cycleEpoch !== baselineEpoch) { cancelIdle(); return; } finishExtrasBaseline(xr ? stableStringify({ ...localCore, ...coreOnly(xPull(c.extras) || {}) }) : stableStringify(coreOnly(c.extras)), stableStringify(coreOnly(c.extras))); }
          const after = await fetchRemote();
          if (!isMounted) return;
          { const bl = { uid, local: localStable, remote: after.hash }; if (!(await commitBaseAck(bl))) { cancelIdle(); return; } }
          if (extrasSkippedOnReplace) {
            // Core data now matches this device, but custom lists/tags were NOT uploaded (they were only partly downloaded earlier): never report whole-device adoption.
            if (cycleEpoch !== baselineEpoch) { cancelIdle(); return; }
            setError("Your data was uploaded, but custom lists and tags were not: they were only partly downloaded earlier, so the cloud copy of those was kept. A copy of this device's version is saved on this device.");
            setStatus("error");
            return;
          }
          { if (cycleEpoch !== baselineEpoch) { cancelIdle(); return; } setSyncedPayloadHash(cycleHash); setStatus("synced"); }
          setLastSync(new Date().toISOString());
          return;
        }

        let action: "push" | "apply" | "noop" | "conflict" = "push";
        if (remote.empty) {
          action = "push";
        } else if (remote.hash === localStable || (activeSyncRules() !== null && (remote as any).viewHash === localViewStable)) {
          action = "noop";
        } else if (base) {
          if (remote.hash === base.remote) action = "push";
          else if (localStable === base.local) action = "apply";
          else action = "conflict";
        } else {
          action = deviceUntouchedRef.current ? "apply" : "conflict";
        }
        // Local data previously belonged to another account: never upload it into this one silently.
        let reason = "different-data";
        if (foreignDevice && remote.hash !== localStable) {
          action = "conflict";
          reason = "other-account";
        }

        let extrasAct: "none" | "push" | "apply" | "conflict" = extrasOn ? decideExtras(localCoreStr, localCoreHas, remoteCoreItems, remoteCoreStr, eBase) : "none";
        // Rules active: sides that differ only in held (excluded/unresolvable) entries are equal. Baselines stay full-payload hashes (an excluded-only remote edit applies without touching held entries, or conflicts when this device also changed).
        if (xr && remoteX.items && extrasAct !== "none") { try { if (stableStringify(extrasView({ items: localCore }, xr, xFolders, xPages)) === stableStringify(extrasView({ items: remoteCoreItems }, xr, xFolders, xPages))) extrasAct = "none"; } catch { /* keep decision */ } }
        // Unresolved extras apply: local extras are partly old, so they are not a trustworthy side. Never push or prompt on them.
        if (extrasPending) {
          if (!remoteX.items || remoteX.str === localEStr) extrasAct = "none";
          else {
            const mk = parseExMarker(extrasPendingVal);
            const cur = (k: string) => (localE[k] === undefined ? ABSENT : stableStringify(localE[k]));
            let clean = false;
            if (mk && mk.prov) clean = Object.keys(mk.st).every((k) => mk.st[k].s !== "e" && cur(k) === mk.st[k].v) && EXTRAS_KEYS.every((k) => mk.st[k] || mk.allowed[k]?.includes(cur(k)) !== false);
            // No provenance (a host that returns void/boolean, or a crash before any result): value history cannot prove ownership, so
            // never re-apply silently. The user is asked instead (fail closed).
            extrasAct = clean ? "apply" : "conflict";
          }
        }
        // A1-A4 synced sets (saved filters, tag defs, task defaults, calendar color rules): per-entry merge per key.
        // These keys never produce "conflict". Skipped while an extras apply is pending (the pending flow re-applies
        // first) and on a foreign device (the existing different-account flow decides, always with a backup first).
        let syncedExec: Array<SyncedExtraDecision & { key: SyncedKind }> = [];
        let syncedOwnerMismatch = false;
        if (extrasOn && !extrasPending && !foreignDevice && user?.uid) {
          const excludedExtraKeys = xr ? new Set(normalizeSyncRules(xr).excludedExtraKeys) : new Set<string>();
          const nowMs = Date.now();
          for (const kind of SYNCED_KINDS) {
            const hasL = localE[kind] !== undefined;
            const hasR = remoteX.items != null && remoteX.items[kind] !== undefined;
            if (!hasL && !hasR) continue;
            const d = decideSyncedExtra(kind, hasL ? localE[kind] : undefined, hasR && remoteX.items ? remoteX.items[kind] : undefined, uid, nowMs, { excluded: excludedExtraKeys.has(kind) });
            if (d.action === "owner-mismatch") { syncedOwnerMismatch = true; continue; }
            if (d.action !== "none" && d.action !== "carry") syncedExec.push({ ...d, key: kind });
          }
          // Combined size of the four sets: refuse pushes, largest first, until under the cap. Applies still happen;
          // over-cap data is kept on both sides, never truncated.
          let syncedTotal = 0;
          for (const kind of SYNCED_KINDS) {
            const d = syncedExec.find((x) => x.key === kind);
            if (d && d.env) syncedTotal += validateCaps(kind, d.env).bytes;
            else if (remoteX.items && remoteX.items[kind] !== undefined) syncedTotal += stableStringify(remoteX.items[kind]).length;
            else if (localE[kind] !== undefined) syncedTotal += stableStringify(localE[kind]).length;
          }
          if (syncedTotal > SYNCED_SETS_TOTAL_BYTES_MAX) {
            const pushable = syncedExec.filter((d) => (d.action === "push" || d.action === "both") && d.env).sort((a, b) => validateCaps(b.key, b.env!).bytes - validateCaps(a.key, a.env!).bytes);
            for (const d of pushable) {
              if (syncedTotal <= SYNCED_SETS_TOTAL_BYTES_MAX) break;
              d.overCap = true;
              (d.errors = d.errors || []).push("the four synced sets together are over the combined 150 KB cap");
              syncedTotal -= validateCaps(d.key, d.env!).bytes;
            }
          }
        }
        // Owner mismatch on a synced set: touch neither side and fall through to the existing different-account flow.
        if (syncedOwnerMismatch && action !== "conflict") { action = "conflict"; reason = "other-account"; }
        if (extrasAct === "conflict" && action !== "conflict") { action = "conflict"; reason = "different-data"; }

        if (action === "apply" || action === "conflict") {
          saveLocalBackup(uid, extrasOn ? { ...(localPayload as any), extras: localE } : localPayload);
        }

        if (action === "conflict") {
          // Re-read with a per-doc snapshot so the state the user is shown, the cloudcopy backup and
          // the later replace-validation tokens all come from one consistent read, not a mix.
          const remoteD = await fetchRemote(true);
          if (!isMounted) return;
          const remoteXD = extrasOn ? await fetchExtras() : remoteX;
          if (!isMounted) return;
          const snapDocs: CloudDocSnap[] = remoteD.docs ? [...remoteD.docs] : [];
          if (extrasOn) snapDocs.push({ id: "extras/v1", exists: remoteXD.exists, token: remoteXD.token });
          // A reset during the awaited reads makes this pre-reset snapshot stale: do not publish a conflict from it.
          if (cycleEpoch !== baselineEpoch) { cancelIdle(); return; }
          conflictRef.current = { rec: remoteD.rec, hash: remoteD.hash, extras: remoteXD.items, docs: snapDocs };
          // No device export while the marker is pending for another uid: that data belongs to the other account and must not be handed to this one.
          localExportRef.current = (() => { const o = readOwner(); return o.startsWith("pending:") && o !== "pending:" + uid ? null : (extrasOn ? { ...(localPayload as any), extras: localE } : localPayload); })();
          const cloudCopyOk = saveLocalBackup(uid, extrasOn ? { ...remoteD.rec, extras: remoteXD.items || {} } : remoteD.rec, "cloudcopy");
          const extraCats: ConflictCategory[] = [];
          const xvR: any = xr ? extrasView({ items: remoteXD.items || {} }, xr, xFolders, xPages) : null;
          const xvL: any = xr ? extrasView({ items: localE }, xr, xFolders, xPages) : null;
          if (extrasOn) for (const k of EXTRAS_KEYS) {
            const cv = xr ? (remoteXD.items ? xvR?.items?.[k] : undefined) : (remoteXD.items ? remoteXD.items[k] : undefined); const dv = xr ? xvL?.items?.[k] : localE[k];
            let same = false; try { same = stableStringify(cv ?? null) === stableStringify(dv ?? null); } catch { same = false; }
            if (!same) extraCats.push({ key: k, cloud: sizeOf(cv), device: sizeOf(dv) });
          }
          conflictReasonRef.current = reason;
          // Marker "pending:<other uid>": the device data belongs to that account's unfinished switch. Copying it into this account is not offered,
          // and the stored owner email (the previous owner's) is not shown.
          const ownerNow = readOwner();
          const devicePendingOther = ownerNow.startsWith("pending:") && ownerNow !== "pending:" + uid;
          setConflict({ reason, categories: [...diffCategories(remoteD.rec, localPayload as any), ...extraCats], canReplaceCloud: cloudCopyOk && !devicePendingOther, devicePendingOther, deviceOwnerEmail: reason === "other-account" && !ownerNow.startsWith("pending:") ? readOwnerEmail() : "", signedInEmail: user?.email || "", nonce: Date.now() });
          setStatus("conflict");
          return;
        }
        if (action === "apply") {
          if (cycleEpoch !== baselineEpoch) { cancelIdle(); return; }
          if (useAtomic()) {
            const bundleX = extrasOn && extrasAct === "apply" && remoteX.items && applyExtrasRef.current ? coreOnly(xPull(remoteX.items) as Record<string, unknown>) : null;
            await atomicApplyAck(mergePayloadForPull(localPayload, remote.rec), bundleX);
            if (bundleX) extrasAtomicDone = true;
          } else applyRemoteDataCb(mergePayloadForPull(localPayload, remote.rec));
          await confirmCoreAck();
          if (cycleEpoch !== baselineEpoch) { cancelIdle(); return; }
          { const bl = { uid, local: remote.hash, remote: remote.hash }; if (!(await commitBaseAck(bl))) { cancelIdle(); return; } }
        } else if (action === "noop") {
          { const bl = { uid, local: localStable, remote: remote.hash }; if (!(await commitBaseAck(bl))) { cancelIdle(); return; } }
        } else {
          setStatus("saving");
          if (cycleEpoch !== baselineEpoch) { cancelIdle(); return; }
          await pushLocal(localPayload, cycleEpoch);
          const after = await fetchRemote();
          if (!isMounted) return;
          { const bl = { uid, local: localStable, remote: after.hash }; if (!(await commitBaseAck(bl))) { cancelIdle(); return; } }
        }
        if (!isMounted) return;
        if (extrasOn) {
          if (cycleEpoch !== baselineEpoch) { cancelIdle(); return; }
          if (extrasAct === "push") { if (xr) { const rx = await fetchExtras(); const m0 = xPush(rx.items); if (m0) { const m = carrySynced(m0, rx.items); await pushExtras(m); await finishExtrasAck(localCoreStr, stableStringify(coreOnly(m))); } } else { const rx = await fetchExtras(); const m0 = xPush(rx.items); if (m0) { const m = carrySynced(m0, rx.items); const ms = stableStringify(m); if (ms !== rx.str) await pushExtras(m); await finishExtrasAck(localCoreStr, stableStringify(coreOnly(m))); } } }
          else if (extrasAct === "apply" && remoteX.items && applyExtrasRef.current) { const pulledCore = coreOnly((xPull(remoteX.items) || {}) as Record<string, unknown>); if (extrasAtomicDone) { /* applied together with core above */ } else if (useAtomic()) await atomicApplyAck(null, pulledCore); else await applyExtrasAck(pulledCore); await confirmCoreAck(); if (cycleEpoch !== baselineEpoch) { cancelIdle(); return; } finishExtrasBaseline(xr ? stableStringify({ ...localCore, ...pulledCore }) : stableStringify(coreOnly(remoteX.items)), stableStringify(coreOnly(remoteX.items))); }
          else if (extrasAct === "none" && remoteX.items) await finishExtrasAck(xr ? localCoreStr : remoteCoreStr, remoteCoreStr);
          if (!isMounted) return;
        }
        // A1-A4 synced sets: run the per-key merge decisions (never a conflict for these keys). Applies go through the
        // durable apply path (backup + pending marker). Pushes re-read the doc and only overwrite the merged keys:
        // excluded keys, unknown-version keys and every other extras key carry over untouched. Over-cap sets are kept
        // on both sides but not pushed; that surfaces as a visible error with no retry loop.
        if (extrasOn && syncedExec.length > 0) {
          if (cycleEpoch !== baselineEpoch) { cancelIdle(); return; }
          const syncedApplyAll: Record<string, unknown> = {};
          for (const d of syncedExec) if ((d.action === "apply" || d.action === "both") && d.env) syncedApplyAll[d.key] = d.env;
          // Payload-participating sets apply through their payload setters (same durability class as the core payload apply);
          // every other set keeps the durable extras apply path (backup + pending marker).
          const routed = routeSyncedApply(setters, syncedApplyAll);
          // The setter path fails closed on size like the extras path: measure everything bound for payload setters
          // BEFORE any apply runs (extras or setter), so an oversized incoming set changes nothing on this device.
          if (routed.viaSetters.length > 0) {
            const setterApply: Record<string, unknown> = {};
            for (const r of routed.viaSetters) setterApply[r.key] = r.env;
            if (!checkSyncedSetterApplySize(setterApply).ok) throw new Error("The downloaded saved filters, tags and defaults are too large to save on this device. Nothing was changed.");
          }
          if (Object.keys(routed.viaExtras).length > 0 && applyExtrasRef.current) { await applyExtrasAck(routed.viaExtras); await confirmCoreAck(); if (cycleEpoch !== baselineEpoch) { cancelIdle(); return; } }
          if (routed.viaSetters.length > 0 && cycleEpoch === baselineEpoch) { for (const r of routed.viaSetters) setters[r.setter](r.env); }
          const syncedPush = syncedExec.filter((d) => (d.action === "push" || d.action === "both") && !d.overCap && d.env);
          if (syncedPush.length > 0) {
            const rx2 = await fetchExtras();
            if (!isMounted) return;
            const payload2: Record<string, unknown> = { ...(rx2.items || {}) };
            for (const d of syncedPush) payload2[d.key] = d.env;
            if (stableStringify(payload2) !== rx2.str) await pushExtras(payload2);
          }
          const overCapKeys = syncedExec.filter((d) => d.overCap).map((d) => d.key);
          if (overCapKeys.length > 0) {
            setStatus("error");
            setError("These synced sets are over the size limit and were not uploaded: " + overCapKeys.join(", ") + ". Nothing was deleted; everything else synced.");
            return;
          }
        }
        { if (cycleEpoch !== baselineEpoch) { cancelIdle(); return; } setSyncedPayloadHash(cycleHash); setStatus("synced"); }
        setLastSync(new Date().toISOString());
        setError("");
      } catch (err: any) {
        if (!isMounted) return;
        // A reset ended this cycle's authority: whatever threw (including a generic SDK error) must not become a sync error.
        if ((err instanceof Error && err.message === "Sync cancelled") || startEpoch !== baselineEpoch) { setStatus("idle"); setTick((n) => n + 1); return; }
        // Free-quota exhausted: the app must not fall over. Reroute the light payload to the
        // user's own Drive (new users start there too); local data is untouched either way.
        if (isQuotaError(err) && onQuotaRef.current) {
          try {
            const lightNow = sanitizeForFirebase(payloadRef.current);
            assertNoAttachmentContent(lightNow.payload);
            const lightExtras = sanitizeForFirebase(extrasRef.current || {});
            const okDrive = await onQuotaRef.current(lightNow.payload, lightExtras.payload, [...lightNow.extracted, ...lightExtras.extracted]);
            if (!isMounted) return;
            if (okDrive) { setSyncMode("drive"); setStatus("synced"); setLastSync(new Date().toISOString()); setError(""); return; }
          } catch { /* Drive unavailable too: fall through to the visible error, data stays local */ }
        }
        if (isQuotaError(err)) setSyncMode("local");
        setStatus("error");
        setError(err instanceof Error ? err.message : "Sync failed");
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [enabled, ready, docRef, db, user?.uid, tick, stringifySafe, applyRemoteDataCb]);

  const resolveConflict = useCallback((choice: "cloud" | "device") => {
    if (!conflictRef.current) return;
    if (choice === "device" && conflict && !conflict.canReplaceCloud) return;
    decisionRef.current = choice;
    setTick((n) => n + 1);
  }, [conflict]);

  // User-initiated retry after an error: re-runs one cycle. Never called automatically, so a persistent failure cannot loop.
  const retry = useCallback(() => { setTick((n) => n + 1); }, []);

  // The marker is re-read at export time: another tab may have turned it into "pending:<other uid>" after the conflict was built.
  const getConflictExports = useCallback(() => {
    const o = readOwner();
    const pendingOther = o.startsWith("pending:") && o !== "pending:" + (user?.uid || "");
    return { device: pendingOther ? null : localExportRef.current, cloud: conflictRef.current ? conflictRef.current.rec : null };
  }, [user?.uid]);

  return { status, syncMode, lastSync, error, syncedPayloadHash, conflict, resolveConflict, getConflictExports, retry };
}

