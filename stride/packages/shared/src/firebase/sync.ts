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
}

export function useStrideCloudSync({
  db,
  user,
  ready,
  enabled,
  payload,
  payloadHash: externalPayloadHash,
  setters,
}: UseStrideCloudSyncParams): { status: string; lastSync: string; error: string } {
  const [status, setStatus] = useState("idle");
  const [lastSync, setLastSync] = useState("");
  const [error, setError] = useState("");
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

  // Reset state when sync is disabled
  useEffect(() => {
    if (enabled) return;
    lastRemoteHashRef.current = "";
    lastWrittenHashRef.current = "";
    recentWriteHashesRef.current.clear();
    setStatus("idle");
    setError("");
  }, [enabled]);

  // Combined push-then-pull: push local changes first, then pull remote.
  // This prevents the old race condition where pull would overwrite local
  // changes before push could save them.
  useEffect(() => {
    if (!enabled || !ready || !docRef || !db) return;

    let isMounted = true;
    setStatus("saving");
    setError("");

    (async () => {
      try {
        if (!db || !docRef) return;
        
        // --- Step 1: PUSH local changes (Sharded) ---
        const localPayload = payloadRef.current;
        const localHash = payloadHashRef.current;
        const localStableHash = stringifySafe(localPayload);

        if (localHash && localStableHash) {
          lastWrittenHashRef.current = localStableHash;
          recentWriteHashesRef.current.add(localStableHash);
          if (recentWriteHashesRef.current.size > 10) {
            const iter = recentWriteHashesRef.current.values();
            recentWriteHashesRef.current.delete(iter.next().value as string);
          }

          const dataCol = collection(docRef, "data");

          const writes: Array<{ id: string; content: Record<string, unknown> }> = [];
          
          // Partition payload into shards
          const shards = {
            core: {
              settings: localPayload.settings || {},
              icons: localPayload.icons || {},
              iconLibrary: localPayload.iconLibrary || [],
              folders: localPayload.folders || [],
              folderPages: localPayload.folderPages || [],
              recStart: localPayload.recStart || ""
            },
            tasks: {
              tasks: localPayload.tasks || [],
            },
            activities: {
              courseDefs: localPayload.courseDefs || [],
              habitDefs: localPayload.habitDefs || [],
              progress: localPayload.progress || {},
              subProg: localPayload.subProg || {},
              habits: localPayload.habits || {},
              habHist: localPayload.habHist || {},
              graphSettings: localPayload.graphSettings || {}
            }
          };

          Object.entries(shards).forEach(([id, content]) => {
            writes.push({ id, content });
          });

          const normalizedLocalNotes = normalizeNotesBlob(localPayload.notes);
          const skipNotesWriteForRecovery = !lastRemoteHashRef.current && isNotesBlobEmpty(normalizedLocalNotes);
          if (!skipNotesWriteForRecovery) {
            makeNotesShardDocs(normalizedLocalNotes).forEach((entry) => {
              writes.push(entry);
            });
          }

          // Firestore allows at most 500 writes in a batch and ~10MB request size.
          // Commit in chunks by both operation count and estimated request bytes.
          let batch = writeBatch(db);
          let opCount = 0;
          let batchBytesEstimate = 0;

          for (const entry of writes) {
            const entryBytesEstimate = utf8ByteLength(stableStringify(entry.content)) + utf8ByteLength(entry.id) + 512;

            if (opCount > 0 && (opCount >= MAX_BATCH_OPS || batchBytesEstimate + entryBytesEstimate > MAX_BATCH_BYTES_ESTIMATE)) {
              await batch.commit();
              batch = writeBatch(db);
              opCount = 0;
              batchBytesEstimate = 0;
            }

            batch.set(doc(dataCol, entry.id), { ...entry.content, updatedAt: serverTimestamp() }, { merge: true });
            opCount += 1;
            batchBytesEstimate += entryBytesEstimate;

            if (opCount >= MAX_BATCH_OPS) {
              await batch.commit();
              batch = writeBatch(db);
              opCount = 0;
              batchBytesEstimate = 0;
            }
          }

          const rootDocBytesEstimate = 1024;
          if (opCount > 0 && (opCount >= MAX_BATCH_OPS || batchBytesEstimate + rootDocBytesEstimate > MAX_BATCH_BYTES_ESTIMATE)) {
            await batch.commit();
            batch = writeBatch(db);
            opCount = 0;
            batchBytesEstimate = 0;
          }

          // Mark migration as complete on the base document
          batch.set(docRef, { migratedToShards: true, updatedAt: serverTimestamp() }, { merge: true });
          opCount += 1;
          batchBytesEstimate += rootDocBytesEstimate;

          if (opCount > 0) {
            await batch.commit();
          }
        }

        if (!isMounted) return;

        // --- Step 2: PULL remote data (Sharded) ---
        setStatus("pulling");
        const dataCol = collection(docRef, "data");
        const shardsSnap = await getDocs(dataCol);
        
        let remotePayload: any = {};
        
        if (shardsSnap.empty) {
          // Migration Case: If no shards exist, try pulling from the legacy monolithic doc
          const legacySnap = await getDoc(docRef);
          if (legacySnap.exists()) {
            remotePayload = legacySnap.data() || {};
          }
        } else {
          // Normal Case: Assemble from shards
          const shardMap = new Map<string, Record<string, any>>();
          shardsSnap.forEach(s => {
            shardMap.set(s.id, s.data() as Record<string, any>);
          });

          shardMap.forEach((d, id) => {
            if (id === NOTES_META_DOC_ID || id.startsWith(NOTES_PART_DOC_PREFIX)) return;
            remotePayload = { ...remotePayload, ...d };
          });

          const chunkedNotes = readChunkedNotesFromShards(shardMap);
          if (chunkedNotes !== null) {
            remotePayload.notes = chunkedNotes;
          }
        }

        if (!isMounted) return;

        const rec = remotePayload as Record<string, any>;
        delete rec.updatedAt;
        delete rec.migratedToShards;
        const remoteHash = stringifySafe(remotePayload);

        const isEcho = recentWriteHashesRef.current.has(remoteHash) || remoteHash === lastWrittenHashRef.current;

        if (isEcho) {
          lastRemoteHashRef.current = remoteHash;
          recentWriteHashesRef.current.delete(remoteHash);
        } else if (remoteHash && remoteHash !== lastRemoteHashRef.current) {
          applyRemoteDataCb(rec);
          lastRemoteHashRef.current = remoteHash;
        }

        setStatus("synced");
        setLastSync(new Date().toISOString());
        setError("");
      } catch (err: any) {
        if (!isMounted) return;
        if (lastWrittenHashRef.current) {
          recentWriteHashesRef.current.delete(lastWrittenHashRef.current);
          lastWrittenHashRef.current = "";
        }
        setStatus("error");
        setError(err instanceof Error ? err.message : "Sync failed");
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [enabled, ready, docRef, db, stringifySafe, applyRemoteDataCb]);

  return { status, lastSync, error };
}
