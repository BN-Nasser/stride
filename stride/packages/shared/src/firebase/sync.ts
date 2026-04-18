import { useMemo, useState, useEffect, useRef, useCallback, startTransition } from "react";
import { User } from "firebase/auth";
import { setDoc, doc, serverTimestamp, getDoc, Firestore } from "firebase/firestore";
import { StrideSyncPayload } from "../types";
import { stableStringify } from "../utils/hash";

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

function applyRemoteData(remote: Record<string, unknown>, setters: CloudSyncSetters): void {
  if (!remote || typeof remote !== "object") return;
  const r = remote as Partial<StrideSyncPayload>;
  if (r.settings) applyIfChanged(setters.setSettings, r.settings);
  if (r.icons) applyIfChanged(setters.setIcons, r.icons);
  if (Object.prototype.hasOwnProperty.call(remote, "iconLibrary")) {
    applyIfChanged(setters.setIconLibrary, (r.iconLibrary || []) as StrideSyncPayload["iconLibrary"]);
  }
  if (r.courseDefs) applyIfChanged(setters.setCourseDefs, r.courseDefs);
  if (r.habitDefs) applyIfChanged(setters.setHabitDefs, r.habitDefs);
  if (r.folders) applyIfChanged(setters.setFolders, r.folders);
  if (r.folderPages) applyIfChanged(setters.setFolderPages, r.folderPages);
  if (r.tasks) applyIfChanged(setters.setTasks, r.tasks);
  if (r.graphSettings) applyIfChanged(setters.setGraphSettings, r.graphSettings);
  if (r.progress) applyIfChanged(setters.setProgress, r.progress);
  if (r.subProg) applyIfChanged(setters.setSubProg, r.subProg);
  if (r.habits) applyIfChanged(setters.setHabits, r.habits);
  if (r.habHist) applyIfChanged(setters.setHabHist, r.habHist);
  if (r.notes) applyIfChanged(setters.setNotes, r.notes);
  if (r.recStart) applyIfChanged(setters.setRecStart, r.recStart);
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
    (remote: Record<string, unknown>) => {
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
        // --- Step 1: PUSH local changes first ---
        const localPayload = payloadRef.current;
        const localHash = payloadHashRef.current; // Fast JSON check to see if we have payload
        const localStableHash = stringifySafe(localPayload);

        if (localHash && localStableHash) {
          lastWrittenHashRef.current = localStableHash;
          recentWriteHashesRef.current.add(localStableHash);
          if (recentWriteHashesRef.current.size > 10) {
            const iter = recentWriteHashesRef.current.values();
            recentWriteHashesRef.current.delete(iter.next().value as string);
          }
          await setDoc(
            docRef,
            {
              ...localPayload,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        }

        if (!isMounted) return;

        // --- Step 2: PULL remote data (now includes our push + any other device changes) ---
        setStatus("pulling");
        const snap = await getDoc(docRef);
        if (!isMounted) return;

        const data = snap.exists() ? snap.data() : null;
        const remotePayload = data && typeof data === "object" ? { ...data } : {};
        const rec = remotePayload as Record<string, unknown>;
        delete rec.updatedAt;
        const remoteHash = stringifySafe(remotePayload);

        // Only apply remote data if it contains changes from OTHER devices
        // (i.e., it's not just an echo of what we just pushed)
        const isEcho =
          recentWriteHashesRef.current.has(remoteHash) || remoteHash === lastWrittenHashRef.current;

        if (isEcho) {
          lastRemoteHashRef.current = remoteHash;
          recentWriteHashesRef.current.delete(remoteHash);
        } else if (remoteHash && remoteHash !== lastRemoteHashRef.current) {
          // Remote has changes from another device — apply them
          applyRemoteDataCb(rec);
          lastRemoteHashRef.current = remoteHash;
        }

        setStatus("synced");
        setLastSync(new Date().toISOString());
        setError("");
      } catch (err: unknown) {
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
