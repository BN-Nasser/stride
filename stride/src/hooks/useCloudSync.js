import { useCallback, useEffect, useMemo, useRef, useState, startTransition } from "react";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db, isFirebaseConfigured } from "../auth/firebase";

/** Only update state if the deep value actually changed — prevents flicker from echo snapshots */
function applyIfChanged(setter, newValue) {
  if (!setter) return;
  setter(prev => {
    // Fast-path: identical reference means no change
    if (prev === newValue) return prev;
    try {
      if (JSON.stringify(prev) === JSON.stringify(newValue)) return prev;
    } catch { /* stringify failure — fall through to update */ }
    return newValue;
  });
}

function useCloudSync({ user, ready, enabled, payload, setters }) {
  const [status, setStatus] = useState("idle");
  const [lastSync, setLastSync] = useState("");
  const [error, setError] = useState("");
  const hydratedRef = useRef(false);
  const saveTimerRef = useRef(null);
  const lastRemoteHashRef = useRef("");
  const lastWrittenHashRef = useRef("");
  // Track ALL recent write hashes so rapid changes don't cause echo-induced re-renders
  const recentWriteHashesRef = useRef(new Set());
  // Timestamp of the last local write — used as a grace window to suppress echoes
  const lastLocalWriteTimeRef = useRef(0);
  const ECHO_SUPPRESS_MS = 5000; // suppress echoes for 5s after a local write

  const docRef = useMemo(() => {
    if (!db || !user?.uid) return null;
    return doc(db, "users", user.uid, "apps", "my-life-pro");
  }, [user?.uid]);

  const applyRemoteData = useCallback(
    (remote) => {
      if (!remote || typeof remote !== "object") return;
      if (remote.settings) applyIfChanged(setters.setSettings, remote.settings);
      if (remote.icons) applyIfChanged(setters.setIcons, remote.icons);
      if (Object.prototype.hasOwnProperty.call(remote, "iconLibrary")) {
        applyIfChanged(setters.setIconLibrary, remote.iconLibrary || []);
      }
      if (remote.courseDefs) applyIfChanged(setters.setCourseDefs, remote.courseDefs);
      if (remote.habitDefs) applyIfChanged(setters.setHabitDefs, remote.habitDefs);
      if (remote.folders) applyIfChanged(setters.setFolders, remote.folders);
      if (remote.tasks) applyIfChanged(setters.setTasks, remote.tasks);
      if (remote.graphSettings) applyIfChanged(setters.setGraphSettings, remote.graphSettings);
      if (remote.progress) applyIfChanged(setters.setProgress, remote.progress);
      if (remote.subProg) applyIfChanged(setters.setSubProg, remote.subProg);
      if (remote.habits) applyIfChanged(setters.setHabits, remote.habits);
      if (remote.habHist) applyIfChanged(setters.setHabHist, remote.habHist);
      if (remote.notes) applyIfChanged(setters.setNotes, remote.notes);
      if (remote.recStart) applyIfChanged(setters.setRecStart, remote.recStart);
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
    recentWriteHashesRef.current.clear();
    lastLocalWriteTimeRef.current = 0;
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

        // Check if this snapshot is an echo of any recent local write
        const isEcho = recentWriteHashesRef.current.has(remoteHash) ||
                       remoteHash === lastWrittenHashRef.current;
        const withinGrace = (Date.now() - lastLocalWriteTimeRef.current) < ECHO_SUPPRESS_MS;

        if (isEcho || withinGrace) {
          // Snapshot echo after local write, or within grace period of a local change
          // — just align hashes, no state update
          lastRemoteHashRef.current = remoteHash;
          // Clean up this hash from the set now that we've seen its echo
          recentWriteHashesRef.current.delete(remoteHash);
        } else if (remoteHash && remoteHash !== lastRemoteHashRef.current) {
          // Genuine remote change — apply inside startTransition to avoid UI flicker
          startTransition(() => {
            applyRemoteData(remotePayload);
          });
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
    // Mark local change time IMMEDIATELY so echo suppression covers the debounce window
    lastLocalWriteTimeRef.current = Date.now();

    saveTimerRef.current = setTimeout(async () => {
      const pendingHash = payloadHash;
      lastWrittenHashRef.current = pendingHash;
      // Track this hash so its snapshot echo is properly suppressed
      recentWriteHashesRef.current.add(pendingHash);
      lastLocalWriteTimeRef.current = Date.now();
      // Cap the set size to prevent memory leak on rapid changes
      if (recentWriteHashesRef.current.size > 10) {
        const iter = recentWriteHashesRef.current.values();
        recentWriteHashesRef.current.delete(iter.next().value);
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
      } catch (err) {
        if (lastWrittenHashRef.current === pendingHash) {
          lastWrittenHashRef.current = "";
        }
        recentWriteHashesRef.current.delete(pendingHash);
        setStatus("error");
        setError(err?.message || "Cloud save failed");
      }
    }, 3000);

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [enabled, ready, docRef, payload, payloadHash]);

  return { status, lastSync, error };
}

export { useCloudSync };
