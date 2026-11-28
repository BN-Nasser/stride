import { useMemo, useState, useEffect, useRef, useCallback, startTransition } from "react";
import { User } from "firebase/auth";
import { doc, serverTimestamp, getDoc, Firestore, writeBatch, collection, getDocs } from "firebase/firestore";
import { StrideSyncPayload } from "../types";
import { stableStringify } from "../utils/hash";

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

const OWNER_EMAIL_KEY = "stride_sync_owner_email";

function readOwnerEmail(): string {
  try {
    return kvStore()?.getItem(OWNER_EMAIL_KEY) || "";
  } catch {
    return "";
  }
}

function writeBaseline(uid: string, local: string, remote: string, email: string = ""): void {
  try {
    const kv = kvStore();
    if (!kv) return;
    kv.setItem(BASELINE_KEY_PREFIX + uid, JSON.stringify({ local, remote }));
    kv.setItem(OWNER_KEY, uid);
    kv.setItem(OWNER_EMAIL_KEY, email);
  } catch {
    /* best effort */
  }
}

function readOwner(): string {
  try {
    return kvStore()?.getItem(OWNER_KEY) || "";
  } catch {
    return "";
  }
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
    while (keys.length > 3) kv.removeItem(keys.shift() as string);
    return true;
  } catch {
    return false;
  }
}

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
}: UseStrideCloudSyncParams): { status: string; lastSync: string; error: string; syncedPayloadHash: string; conflict: { reason: string; categories: ConflictCategory[]; canReplaceCloud: boolean; deviceOwnerEmail: string; signedInEmail: string } | null; resolveConflict: (c: "cloud" | "device") => void; getConflictExports: () => { device: unknown; cloud: unknown } } {
  const [status, setStatus] = useState("idle");
  const [lastSync, setLastSync] = useState("");
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState<{ reason: string; categories: ConflictCategory[]; canReplaceCloud: boolean; deviceOwnerEmail: string; signedInEmail: string } | null>(null);
  const [tick, setTick] = useState(0);
  const [syncedPayloadHash, setSyncedPayloadHash] = useState("");
  const conflictRef = useRef<{ rec: Record<string, any>; hash: string } | null>(null);
  if (storage) activeKv = storage;
  const deviceUntouchedRef = useRef(deviceUntouched);
  deviceUntouchedRef.current = deviceUntouched;
  const localExportRef = useRef<unknown>(null);
  const decisionRef = useRef<"cloud" | "device" | null>(null);
  const baselineRef = useRef<{ uid: string; local: string; remote: string } | null>(null);
  const lastRemoteHashRef = useRef("");
  const lastWrittenHashRef = useRef("");
  const recentWriteHashesRef = useRef(new Set<string>());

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
    if (conflictRef.current && !decisionRef.current) {
      setStatus("conflict");
      return;
    }

    let isMounted = true;
    const uid = user.uid;
    setStatus("pulling");
    setError("");

    const fetchRemote = async () => {
      const dataCol = collection(docRef, "data");
      const shardsSnap = await getDocs(dataCol);
      if (shardsSnap.metadata && shardsSnap.metadata.fromCache) {
        throw new Error("Cloud data not loaded from server (offline). Nothing was changed.");
      }
      let remotePayload: any = {};
      if (shardsSnap.empty) {
        const legacySnap = await getDoc(docRef);
        if (legacySnap.exists()) remotePayload = legacySnap.data() || {};
      } else {
        const shardMap = new Map<string, Record<string, any>>();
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
      return { rec, hash: stringifySafe(rec), empty: Object.keys(rec).length === 0 };
    };

    const pushLocal = async (localPayload: StrideSyncPayload) => {
      if (!isMounted) throw new Error("Sync cancelled");
      const dataCol = collection(docRef, "data");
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
      if (!isNotesBlobEmpty(normalizedLocalNotes) || baselineRef.current?.uid === uid) {
        makeNotesShardDocs(normalizedLocalNotes).forEach((entry) => writes.push(entry));
      }
      let batch = writeBatch(db);
      let opCount = 0;
      let bytes = 0;
      for (const entry of writes) {
        const est = utf8ByteLength(stableStringify(entry.content)) + utf8ByteLength(entry.id) + 512;
        if (opCount > 0 && (opCount >= MAX_BATCH_OPS || bytes + est > MAX_BATCH_BYTES_ESTIMATE)) {
          if (!isMounted) throw new Error("Sync cancelled");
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
        await batch.commit();
        batch = writeBatch(db);
        opCount = 0;
      }
      if (!isMounted) throw new Error("Sync cancelled");
      batch.set(docRef, { migratedToShards: true, updatedAt: serverTimestamp() }, { merge: true });
      await batch.commit();
    };

    (async () => {
      try {
        const localPayload = payloadRef.current;
        const cycleHash = payloadHashRef.current;
        const localStable = stringifySafe(localPayload);
        if (baselineRef.current && baselineRef.current.uid !== uid) baselineRef.current = null;
        const durable = baselineRef.current?.uid === uid ? baselineRef.current : (() => { const b = readBaseline(uid); return b ? { uid, ...b } : null; })();
        const base = durable;
        const owner = readOwner();

        const remote = await fetchRemote();
        if (!isMounted) return;

        // Resolve a pending user decision first
        const decision = decisionRef.current;
        if (conflictRef.current && decision) {
          const c = conflictRef.current;
          conflictRef.current = null;
          decisionRef.current = null;
          setConflict(null);
          if (decision === "cloud") {
            applyRemoteDataCb(c.rec);
            { const bl = { uid, local: c.hash, remote: c.hash }; baselineRef.current = bl; writeBaseline(uid, bl.local, bl.remote, user?.email || ""); }
            { setSyncedPayloadHash(cycleHash); setStatus("synced"); }
            setLastSync(new Date().toISOString());
            return;
          }
          // decision === "device": user chose to overwrite the cloud with this device (cloud copy was saved locally first).
          await pushLocal(localPayload);
          const after = await fetchRemote();
          if (!isMounted) return;
          { const bl = { uid, local: localStable, remote: after.hash }; baselineRef.current = bl; writeBaseline(uid, bl.local, bl.remote, user?.email || ""); }
          { setSyncedPayloadHash(cycleHash); setStatus("synced"); }
          setLastSync(new Date().toISOString());
          return;
        }

        let action: "push" | "apply" | "noop" | "conflict" = "push";
        if (remote.empty) {
          action = "push";
        } else if (remote.hash === localStable) {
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
        if (remote.empty && !base && owner && owner !== uid && !deviceUntouchedRef.current) {
          action = "conflict";
          reason = "other-account";
        }

        if (action === "apply" || action === "conflict") {
          saveLocalBackup(uid, localPayload);
        }

        if (action === "conflict") {
          conflictRef.current = { rec: remote.rec, hash: remote.hash };
          localExportRef.current = localPayload;
          const cloudCopyOk = saveLocalBackup(uid, remote.rec, "cloudcopy");
          setConflict({ reason, categories: diffCategories(remote.rec, localPayload as any), canReplaceCloud: cloudCopyOk, deviceOwnerEmail: reason === "other-account" ? readOwnerEmail() : "", signedInEmail: user?.email || "" });
          setStatus("conflict");
          return;
        }
        if (action === "apply") {
          applyRemoteDataCb(remote.rec);
          { const bl = { uid, local: remote.hash, remote: remote.hash }; baselineRef.current = bl; writeBaseline(uid, bl.local, bl.remote, user?.email || ""); }
        } else if (action === "noop") {
          { const bl = { uid, local: localStable, remote: remote.hash }; baselineRef.current = bl; writeBaseline(uid, bl.local, bl.remote, user?.email || ""); }
        } else {
          setStatus("saving");
          await pushLocal(localPayload);
          const after = await fetchRemote();
          if (!isMounted) return;
          { const bl = { uid, local: localStable, remote: after.hash }; baselineRef.current = bl; writeBaseline(uid, bl.local, bl.remote, user?.email || ""); }
        }
        if (!isMounted) return;
        { setSyncedPayloadHash(cycleHash); setStatus("synced"); }
        setLastSync(new Date().toISOString());
        setError("");
      } catch (err: any) {
        if (!isMounted) return;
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

  const getConflictExports = useCallback(() => ({ device: localExportRef.current, cloud: conflictRef.current ? conflictRef.current.rec : null }), []);

  return { status, lastSync, error, syncedPayloadHash, conflict, resolveConflict, getConflictExports };
}

