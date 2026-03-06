import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db, isFirebaseConfigured } from "../auth/firebase";

function useCloudSync({ user, ready, enabled, payload, setters }) {
  const [status, setStatus] = useState("idle");
  const [lastSync, setLastSync] = useState("");
  const [error, setError] = useState("");
  const hydratedRef = useRef(false);
  const saveTimerRef = useRef(null);
  const lastRemoteHashRef = useRef("");
  const lastWrittenHashRef = useRef("");

  const docRef = useMemo(() => {
    if (!db || !user?.uid) return null;
    return doc(db, "users", user.uid, "apps", "my-life-pro");
  }, [user?.uid]);

  const applyRemoteData = useCallback(
    (remote) => {
      if (!remote || typeof remote !== "object") return;
      if (remote.settings) setters.setSettings(remote.settings);
      if (remote.icons) setters.setIcons(remote.icons);
      if (Object.prototype.hasOwnProperty.call(remote, "iconLibrary")) {
        setters.setIconLibrary(remote.iconLibrary || []);
      }
      if (remote.courseDefs) setters.setCourseDefs(remote.courseDefs);
      if (remote.habitDefs) setters.setHabitDefs(remote.habitDefs);
      if (remote.folders) setters.setFolders(remote.folders);
      if (remote.tasks) setters.setTasks(remote.tasks);
      if (remote.graphSettings) setters.setGraphSettings(remote.graphSettings);
      if (remote.progress) setters.setProgress(remote.progress);
      if (remote.subProg) setters.setSubProg(remote.subProg);
      if (remote.habits) setters.setHabits(remote.habits);
      if (remote.habHist) setters.setHabHist(remote.habHist);
      if (remote.notes) setters.setNotes(remote.notes);
      if (remote.recStart) setters.setRecStart(remote.recStart);
    },
    [setters]
  );

  const stringifySafe = useCallback((value) => {
    try {
      return JSON.stringify(value ?? null);
    } catch {
      return "";
    }
  }, []);

  const payloadHash = useMemo(() => stringifySafe(payload), [payload, stringifySafe]);

  useEffect(() => {
    if (enabled) return;
    hydratedRef.current = false;
    lastRemoteHashRef.current = "";
    lastWrittenHashRef.current = "";
    setStatus("idle");
    setError("");
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !ready || !docRef || !isFirebaseConfigured) return;

    setStatus("pulling");
    setError("");

    const unsubscribe = onSnapshot(
      docRef,
      (snap) => {
        const data = snap.exists() ? snap.data() : null;
        const remotePayload = data && typeof data === "object" ? { ...data } : {};
        delete remotePayload.updatedAt;
        const remoteHash = stringifySafe(remotePayload);

        if (remoteHash && remoteHash !== lastWrittenHashRef.current && remoteHash !== lastRemoteHashRef.current) {
          applyRemoteData(remotePayload);
          lastRemoteHashRef.current = remoteHash;
        } else if (remoteHash === lastWrittenHashRef.current) {
          // Snapshot echo after local write, keep hash aligned without re-applying state.
          lastRemoteHashRef.current = remoteHash;
        }

        hydratedRef.current = true;
        setStatus("synced");
        setLastSync(new Date().toISOString());
        setError("");
      },
      (err) => {
        setStatus("error");
        setError(err?.message || "Cloud pull failed");
      }
    );

    return () => {
      unsubscribe();
    };
  }, [enabled, ready, docRef, applyRemoteData, stringifySafe]);

  useEffect(() => {
    if (!enabled || !ready || !docRef || !isFirebaseConfigured || !hydratedRef.current) return;
    if (!payloadHash) return;
    if (payloadHash === lastRemoteHashRef.current || payloadHash === lastWrittenHashRef.current) {
      return;
    }

    setStatus("saving");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);

    saveTimerRef.current = setTimeout(async () => {
      const pendingHash = payloadHash;
      lastWrittenHashRef.current = pendingHash;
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
      } catch (err) {
        if (lastWrittenHashRef.current === pendingHash) {
          lastWrittenHashRef.current = "";
        }
        setStatus("error");
        setError(err?.message || "Cloud save failed");
      }
    }, 900);

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [enabled, ready, docRef, payload, payloadHash]);

  return { status, lastSync, error };
}

export { useCloudSync };
