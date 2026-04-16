import { useCallback, useEffect, useMemo, useRef, useState, startTransition } from "react";
import { doc, getDoc, serverTimestamp, setDoc, type Firestore } from "firebase/firestore";
import type { User } from "firebase/auth";
import type { StrideSyncPayload } from "../types";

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
  setters: CloudSyncSetters;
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
  const hydratedRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastRemoteHashRef = useRef("");
  const lastWrittenHashRef = useRef("");
  const recentWriteHashesRef = useRef(new Set<string>());
  const lastLocalWriteTimeRef = useRef(0);
  const ECHO_SUPPRESS_MS = 5000;

  const docRef = useMemo(() => {
    if (!db || !user?.uid) return null;
    return doc(db, "users", user.uid, "apps", "my-life-pro");
  }, [db, user?.uid]);

  const stringifySafe = useCallback((value: unknown) => {
    try {
      return JSON.stringify(value ?? null);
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

  useEffect(() => {
    if (enabled) return;
    hydratedRef.current = false;
    lastRemoteHashRef.current = "";
    lastWrittenHashRef.current = "";
    recentWriteHashesRef.current.clear();
    lastLocalWriteTimeRef.current = 0;
    setStatus("idle");
    setError("");
  }, [enabled]);

  // Pull once per sync cycle (manual Ctrl+S or auto-sync tick) instead of a continuous listener.
  useEffect(() => {
    if (!enabled || !ready || !docRef || !db) return;

    setStatus("pulling");
    setError("");

    let isMounted = true;
    (async () => {
      try {
        const snap = await getDoc(docRef);
        if (!isMounted) return;

        const data = snap.exists() ? snap.data() : null;
        const remotePayload = data && typeof data === "object" ? { ...data } : {};
        const rec = remotePayload as Record<string, unknown>;
        delete rec.updatedAt;
        const remoteHash = stringifySafe(remotePayload);

        const isEcho =
          recentWriteHashesRef.current.has(remoteHash) || remoteHash === lastWrittenHashRef.current;
        const withinGrace = Date.now() - lastLocalWriteTimeRef.current < ECHO_SUPPRESS_MS;

        if (isEcho || withinGrace) {
          lastRemoteHashRef.current = remoteHash;
          recentWriteHashesRef.current.delete(remoteHash);
        } else if (remoteHash && remoteHash !== lastRemoteHashRef.current) {
          applyRemoteDataCb(rec);
          lastRemoteHashRef.current = remoteHash;
        }

        hydratedRef.current = true;
        setStatus("synced");
        setLastSync(new Date().toISOString());
        setError("");
      } catch (err: unknown) {
        if (!isMounted) return;
        setStatus("error");
        setError(err instanceof Error ? err.message : "Cloud pull failed");
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [enabled, ready, docRef, db, stringifySafe, applyRemoteDataCb]);

  useEffect(() => {
    if (!enabled || !ready || !docRef || !db || !hydratedRef.current) return;
    if (!payloadHash) return;
    if (payloadHash === lastRemoteHashRef.current || payloadHash === lastWrittenHashRef.current) {
      return;
    }

    setStatus("saving");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    lastLocalWriteTimeRef.current = Date.now();

    saveTimerRef.current = setTimeout(async () => {
      const pendingHash = payloadHash;
      lastWrittenHashRef.current = pendingHash;
      recentWriteHashesRef.current.add(pendingHash);
      lastLocalWriteTimeRef.current = Date.now();
      if (recentWriteHashesRef.current.size > 10) {
        const iter = recentWriteHashesRef.current.values();
        recentWriteHashesRef.current.delete(iter.next().value as string);
      }
      try {
        await setDoc(
          docRef,
          {
            ...payload,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        setStatus("synced");
        setError("");
        setLastSync(new Date().toISOString());
      } catch (err: unknown) {
        if (lastWrittenHashRef.current === pendingHash) {
          lastWrittenHashRef.current = "";
        }
        recentWriteHashesRef.current.delete(pendingHash);
        setStatus("error");
        setError(err instanceof Error ? err.message : "Cloud save failed");
      }
    }, 3000);

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [enabled, ready, docRef, db, payload, payloadHash]);

  return { status, lastSync, error };
}
