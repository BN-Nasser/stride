"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { useStrideCloudSync, useStrideStore, selectSyncPayload, getDeviceSyncOwner, type StrideSyncPayload } from "@stride/shared";
import { useShallow } from "zustand/react/shallow";
import { auth, db, ensureFirestorePersistence } from "@/lib/firebase";
import { useSyncUi } from "@/lib/sync-ui";
import { onSyncedListsChanged, overlaySyncedEnvelopes, syncedListSetters } from "@/lib/syncedListsSync";

const LS_KEY = "stride-web-hydrated";
// Raw stored value that could not be parsed. While set, local persistence is blocked so the value is never overwritten.
let unreadableLocalRaw: string | null = null;

function cloudSettersFromStore() {
  return {
    setSettings: (v: StrideSyncPayload["settings"] | ((p: StrideSyncPayload["settings"]) => StrideSyncPayload["settings"])) =>
      useStrideStore.setState((s) => ({
        settings: typeof v === "function" ? (v as (p: StrideSyncPayload["settings"]) => StrideSyncPayload["settings"])(s.settings) : v,
      })),
    setIcons: (v: StrideSyncPayload["icons"] | ((p: StrideSyncPayload["icons"]) => StrideSyncPayload["icons"])) =>
      useStrideStore.setState((s) => ({
        icons: typeof v === "function" ? (v as (p: StrideSyncPayload["icons"]) => StrideSyncPayload["icons"])(s.icons) : v,
      })),
    setIconLibrary: (
      v: StrideSyncPayload["iconLibrary"] | ((p: StrideSyncPayload["iconLibrary"]) => StrideSyncPayload["iconLibrary"])
    ) =>
      useStrideStore.setState((s) => ({
        iconLibrary: typeof v === "function" ? (v as (p: StrideSyncPayload["iconLibrary"]) => StrideSyncPayload["iconLibrary"])(s.iconLibrary) : v,
      })),
    setCourseDefs: (
      v: StrideSyncPayload["courseDefs"] | ((p: StrideSyncPayload["courseDefs"]) => StrideSyncPayload["courseDefs"])
    ) =>
      useStrideStore.setState((s) => ({
        courseDefs: typeof v === "function" ? (v as (p: StrideSyncPayload["courseDefs"]) => StrideSyncPayload["courseDefs"])(s.courseDefs) : v,
      })),
    setHabitDefs: (
      v: StrideSyncPayload["habitDefs"] | ((p: StrideSyncPayload["habitDefs"]) => StrideSyncPayload["habitDefs"])
    ) =>
      useStrideStore.setState((s) => ({
        habitDefs: typeof v === "function" ? (v as (p: StrideSyncPayload["habitDefs"]) => StrideSyncPayload["habitDefs"])(s.habitDefs) : v,
      })),
    setFolders: (v: StrideSyncPayload["folders"] | ((p: StrideSyncPayload["folders"]) => StrideSyncPayload["folders"])) =>
      useStrideStore.setState((s) => ({
        folders: typeof v === "function" ? (v as (p: StrideSyncPayload["folders"]) => StrideSyncPayload["folders"])(s.folders) : v,
      })),
    setFolderPages: (
      v: StrideSyncPayload["folderPages"] | ((p: StrideSyncPayload["folderPages"]) => StrideSyncPayload["folderPages"])
    ) =>
      useStrideStore.setState((s) => ({
        folderPages: typeof v === "function"
          ? (v as (p: StrideSyncPayload["folderPages"]) => StrideSyncPayload["folderPages"])(s.folderPages)
          : v,
      })),
    setTasks: (v: StrideSyncPayload["tasks"] | ((p: StrideSyncPayload["tasks"]) => StrideSyncPayload["tasks"])) =>
      useStrideStore.setState((s) => ({
        tasks: typeof v === "function" ? (v as (p: StrideSyncPayload["tasks"]) => StrideSyncPayload["tasks"])(s.tasks) : v,
      })),
    setGraphSettings: (
      v: StrideSyncPayload["graphSettings"] | ((p: StrideSyncPayload["graphSettings"]) => StrideSyncPayload["graphSettings"])
    ) =>
      useStrideStore.setState((s) => ({
        graphSettings: typeof v === "function"
          ? (v as (p: StrideSyncPayload["graphSettings"]) => StrideSyncPayload["graphSettings"])(s.graphSettings)
          : v,
      })),
    setProgress: (v: StrideSyncPayload["progress"] | ((p: StrideSyncPayload["progress"]) => StrideSyncPayload["progress"])) =>
      useStrideStore.setState((s) => ({
        progress: typeof v === "function" ? (v as (p: StrideSyncPayload["progress"]) => StrideSyncPayload["progress"])(s.progress) : v,
      })),
    setSubProg: (v: StrideSyncPayload["subProg"] | ((p: StrideSyncPayload["subProg"]) => StrideSyncPayload["subProg"])) =>
      useStrideStore.setState((s) => ({
        subProg: typeof v === "function" ? (v as (p: StrideSyncPayload["subProg"]) => StrideSyncPayload["subProg"])(s.subProg) : v,
      })),
    setHabits: (v: StrideSyncPayload["habits"] | ((p: StrideSyncPayload["habits"]) => StrideSyncPayload["habits"])) =>
      useStrideStore.setState((s) => ({
        habits: typeof v === "function" ? (v as (p: StrideSyncPayload["habits"]) => StrideSyncPayload["habits"])(s.habits) : v,
      })),
    setHabHist: (v: StrideSyncPayload["habHist"] | ((p: StrideSyncPayload["habHist"]) => StrideSyncPayload["habHist"])) =>
      useStrideStore.setState((s) => ({
        habHist: typeof v === "function" ? (v as (p: StrideSyncPayload["habHist"]) => StrideSyncPayload["habHist"])(s.habHist) : v,
      })),
    setNotes: (v: StrideSyncPayload["notes"] | ((p: StrideSyncPayload["notes"]) => StrideSyncPayload["notes"])) =>
      useStrideStore.setState((s) => ({
        notes: typeof v === "function" ? (v as (p: StrideSyncPayload["notes"]) => StrideSyncPayload["notes"])(s.notes) : v,
      })),
    setRecStart: (v: StrideSyncPayload["recStart"] | ((p: StrideSyncPayload["recStart"]) => StrideSyncPayload["recStart"])) =>
      useStrideStore.setState((s) => ({
        recStart: typeof v === "function" ? (v as (p: StrideSyncPayload["recStart"]) => StrideSyncPayload["recStart"])(s.recStart) : v,
      })),
  };
}

export function StrideProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  // True when the stored local copy could not be loaded. The store then holds defaults, not this device's data, so NOTHING may be
  // uploaded or compared: cloud sync stays off until the data is readable (or the user resolves it through a recovery path).
  const [localLoadBlocked, setLocalLoadBlocked] = useState(false);
  const [user, setUser] = useState<import("firebase/auth").User | null>(null);

  const configured = Boolean(auth && db);

  const rawPayload = useStrideStore(useShallow((s) => selectSyncPayload(s)));
  // The four synced lists live in their localStorage envelopes (source of truth on web), not in the store. They join
  // the payload here at sync time; a kind with no stored envelope stays absent so a cloud copy can apply on first
  // sync, and an unreadable kind stays out entirely (fail closed). syncedListsVer rebuilds the payload when a write
  // (local edit or sync-applied envelope) lands in storage.
  const [syncedListsVer, setSyncedListsVer] = useState(0);
  useEffect(() => onSyncedListsChanged(() => setSyncedListsVer((v) => v + 1)), []);
  // Firestore rejects undefined fields; a JSON round trip drops them (same shape local storage reloads).
  const payload = useMemo(() => {
    const base = JSON.parse(JSON.stringify(rawPayload)) as typeof rawPayload;
    if (typeof window !== "undefined") overlaySyncedEnvelopes(base, window.localStorage, Date.now());
    return base;
  }, [rawPayload, syncedListsVer]);
  // Setters run only when sync applies cloud data. A browser that just adopted the cloud copy holds that exact content, so it must not
  // read as "Unsaved". The marker is the content of the store right after the setters ran (same tick), compared to the payload by
  // full equality: an edit made after the apply changes the content and stays "Unsaved". It counts only after a cycle ends synced.
  const adoptedRef = useRef<string | null>(null);
  const [adoptedHash, setAdoptedHash] = useState("");
  // Hash of the full local payload (store core + synced-list envelopes) as built right now. Used as the adoption
  // marker: it goes through the exact construction the payload memo uses, so equal content compares equal.
  const fullLocalPayloadHash = () => {
    const base = JSON.parse(JSON.stringify(selectSyncPayload(useStrideStore.getState())));
    if (typeof window !== "undefined") overlaySyncedEnvelopes(base, window.localStorage, Date.now());
    return JSON.stringify(base);
  };
  const setters = useMemo(() => {
    const base = cloudSettersFromStore() as Record<string, (...a: any[]) => any>;
    const wrapped = Object.fromEntries(
      Object.entries(base).map(([k, f]) => [
        k,
        (...a: any[]) => {
          const r = f(...a);
          adoptedRef.current = fullLocalPayloadHash();
          return r;
        },
      ])
    );
    // The four synced-list setters: sync-applied envelopes are written to this device's syncedListsWeb storage
    // (fail closed, caps-checked) and the UI is notified through SYNCED_LISTS_EVENT. Their presence is what makes
    // the hook participate in those kinds. They restage the same adoption marker: the synced apply runs after the
    // core setters, so the last wrapper to run captures the complete post-apply state.
    const lists =
      typeof window === "undefined"
        ? {}
        : syncedListSetters(window.localStorage, () => Date.now(), (message) => useSyncUi.getState().set({ localSaveError: message }));
    const wrappedLists = Object.fromEntries(
      Object.entries(lists).map(([k, f]) => [
        k,
        (...a: any[]) => {
          const r = (f as (...x: any[]) => any)(...a);
          adoptedRef.current = fullLocalPayloadHash();
          return r;
        },
      ])
    );
    return { ...wrapped, ...wrappedLists } as ReturnType<typeof cloudSettersFromStore>;
    // syncedListsVer rebuilds the setters when list readability may have changed; the hook reads the setters it
    // captured when its cycle started, and these closures all read storage at call time, so nothing goes stale.
  }, [syncedListsVer]);

  // The shared sync hook runs one cycle each time it is (re)enabled. Like desktop, a cycle runs once on
  // sign-in (conflict check) and then only when the user asks (Sync now). Edits stay "Unsaved" until a
  // cycle that started after them succeeds.
  const [syncPending, setSyncPending] = useState(false);
  const payloadHash = useMemo(() => JSON.stringify(payload), [payload]);
  const cloud = useStrideCloudSync({
    db,
    user,
    ready: ready && !localLoadBlocked,
    enabled: Boolean(user) && configured && syncPending && !localLoadBlocked,
    payload,
    payloadHash,
    setters,
    // Choosing the cloud copy makes this device equal it: first back to this browser's empty state (with the default folder), then the cloud data.
    resetLocalToEmpty: (scope) => {
      if (!scope.core) return;
      useStrideStore.getState().resetToDefaults();
      useStrideStore.setState({ folders: [{ id: "my_life", name: "My Life", color: "#3b82f6", parentId: null }] });
    },
  });

  useEffect(() => {
    setSyncPending(Boolean(user));
  }, [user?.uid]);

  useEffect(() => {
    if (cloud.status === "synced" && syncPending) setSyncPending(false);
  }, [cloud.status, syncPending]);

  const requestSync = useMemo(
    () => () => {
      setSyncPending(false);
      window.setTimeout(() => setSyncPending(true), 0);
    },
    []
  );

  useEffect(() => {
    // A failed cycle never adopts: drop the marker so a later success cannot claim content whose apply was not confirmed.
    if (cloud.status === "error") {
      adoptedRef.current = null;
      setAdoptedHash("");
    }
    if (cloud.status === "synced" && adoptedRef.current !== null) {
      setAdoptedHash(adoptedRef.current);
      adoptedRef.current = null;
    }
  }, [cloud.status, cloud.lastSync, payloadHash]);
  useEffect(() => {
    adoptedRef.current = null;
    setAdoptedHash("");
  }, [user?.uid]);
  const dirty = Boolean(user) && (cloud.syncedPayloadHash || "") !== payloadHash && adoptedHash !== payloadHash;
  useEffect(() => {
    useSyncUi.getState().set({
      signedIn: Boolean(user),
      uid: user?.uid ?? null,
      status: cloud.status,
      pending: syncPending,
      dirty,
      error: cloud.error || "",
      conflict: Boolean(cloud.conflict),
      requestSync,
    });
  }, [user, cloud.status, syncPending, dirty, cloud.error, cloud.conflict, requestSync]);

  useEffect(() => {
    try {
      const raw = typeof window !== "undefined" ? localStorage.getItem(LS_KEY) : null;
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as Partial<StrideSyncPayload>;
          if (!parsed || typeof parsed !== "object") throw new Error("not an object");
          useStrideStore.getState().hydrate(parsed);
        } catch {
          // Fail closed: the stored value exists but cannot be read. Never overwrite it. Keep it in this tab, try a best-effort
          // evidence copy, and tell the UI that local saving is off.
          unreadableLocalRaw = raw;
          setLocalLoadBlocked(true);
          try { localStorage.setItem(`${LS_KEY}-unreadable-${Date.now()}`, raw); } catch { /* evidence copy is best effort */ }
          useSyncUi.getState().set({ localSaveError: "This browser's saved copy could not be read. It was not overwritten. Cloud sync is paused so nothing in your account is overwritten. Changes made now are not saved on this device." });
        }
      }
    } catch {
      // Storage itself threw on read: we cannot tell "nothing stored" from "stored but unreadable", so fail closed.
      unreadableLocalRaw = unreadableLocalRaw ?? "";
      setLocalLoadBlocked(true);
      useSyncUi.getState().set({ localSaveError: "This browser's storage could not be read. Cloud sync is paused so nothing on this device or in your account is overwritten." });
    }
    const st = useStrideStore.getState();
    if (!st.folders?.length) {
      useStrideStore.setState({
        folders: [{ id: "my_life", name: "My Life", color: "#3b82f6", parentId: null }],
      });
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const unsub = useStrideStore.subscribe((s) => {
      if (unreadableLocalRaw !== null) return; // fail closed: never overwrite a stored value we could not read
      try {
        const out = JSON.stringify(selectSyncPayload(s));
        localStorage.setItem(LS_KEY, out);
        if (localStorage.getItem(LS_KEY) !== out) throw new Error("readback mismatch");
        if (useSyncUi.getState().localSaveError) useSyncUi.getState().set({ localSaveError: "" });
      } catch {
        useSyncUi.getState().set({ localSaveError: "This browser could not save your changes on this device (storage full or blocked). Changes are only in this tab until sync succeeds." });
      }
    });
    return () => unsub();
  }, [ready]);

  useEffect(() => {
    void ensureFirestorePersistence();
  }, []);

  useEffect(() => {
    if (!auth) {
      setUser(null);
      return;
    }
    return onAuthStateChanged(auth, setUser);
  }, [auth]);

  const c = cloud.conflict;
  const [confirmReplace, setConfirmReplace] = useState(false);
  // Account isolation: data on this device that was last synced with a DIFFERENT account must not be shown to the signed-in account
  // (pages, counts, scores) before an explicit choice. Decided from the device owner marker in the same render the user changes, so
  // there is no flash, plus the sync conflict reason. Nothing is cleared or copied by this: the data stays on the device.
  const foreignOwner = user ? getDeviceSyncOwner() : "";
  const gated = Boolean(user) && ((foreignOwner !== "" && foreignOwner !== user!.uid) || c?.reason === "other-account");
  const otherAccount = c?.reason === "other-account";
  const gateBox = { width: 480, maxWidth: "92vw", maxHeight: "88vh", overflow: "auto", padding: 20, borderRadius: 14, background: "#fff", color: "#111", font: "14px system-ui, sans-serif" } as const;
  if (gated && !c) {
    const stuck = cloud.status === "error" || localLoadBlocked;
    return (
      <div role="dialog" aria-modal="true" data-testid="account-gate" style={{ position: "fixed", inset: 0, zIndex: 10000, display: "flex", alignItems: "center", justifyContent: "center", background: "#08080f" }}>
        <div style={gateBox}>
          <h2 style={{ margin: "0 0 8px", fontSize: 18 }}>{stuck ? "This device's data could not be checked or switched" : "Checking this device's data"}</h2>
          <p style={{ margin: "0 0 8px" }}>
            This device holds data that was not synced with this account. It stays hidden until you choose what to do with it.
          </p>
          {stuck && cloud.error && <p data-testid="account-gate-error" style={{ margin: "0 0 8px" }}>{cloud.error}</p>}
          <div style={{ display: "flex", gap: 8 }}>
            {stuck && cloud.status === "error" && <button onClick={() => cloud.retry()} style={{ padding: "8px 14px" }}>Try again</button>}
            <button onClick={() => { if (auth) void signOut(auth); }} style={{ padding: "8px 14px" }}>Sign out</button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <>
      {gated ? null : children}
      {c && (
        <div role="dialog" aria-modal="true" data-testid="sync-conflict" style={{ position: "fixed", inset: 0, zIndex: 10000, display: "flex", alignItems: "center", justifyContent: "center", background: gated ? "#08080f" : "rgba(0,0,0,0.6)" }}>
          <div style={{ width: 480, maxWidth: "92vw", maxHeight: "88vh", overflow: "auto", padding: 20, borderRadius: 14, background: "#fff", color: "#111", font: "14px system-ui, sans-serif" }}>
            <h2 style={{ margin: "0 0 8px", fontSize: 18 }}>{c.reason === "other-account" ? "This device has data from another account" : "This device and the cloud have different data"}</h2>
            {c.reason === "other-account" && (
              <p style={{ margin: "0 0 8px" }}>
                This device holds data that was not synced with the account you are signed in to. It is hidden until you choose. Nothing was uploaded.
              </p>
            )}
            <p style={{ margin: "0 0 8px" }}>Nothing has been changed. Cloud sync is paused until you choose.</p>
            {!otherAccount && (
              <ul style={{ margin: "0 0 12px", paddingLeft: 18 }}>
                {c.categories.map((x) => (
                  <li key={x.key}>{x.key}: cloud {x.cloud}, this device {x.device}</li>
                ))}
              </ul>
            )}
            {!confirmReplace ? (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button onClick={() => cloud.resolveConflict("cloud")} style={{ padding: "8px 14px" }}>Use cloud data on this device</button>
                <button disabled={!c.canReplaceCloud} onClick={() => setConfirmReplace(true)} style={{ padding: "8px 14px" }}>
                  {c.reason === "other-account" ? "Copy this device's data into this account" : "Use this device (replace cloud)"}
                </button>
              </div>
            ) : (
              <div style={{ border: "1px solid #dc2626", padding: 10, borderRadius: 8 }}>
                <p style={{ margin: "0 0 8px" }}>
                  {c.reason === "other-account"
                    ? "This copies the data on this device into the account you are signed in to and replaces that account's cloud data. Only continue if both accounts are yours."
                    : "This replaces the cloud copy with this device's data. A copy of the cloud data is kept on this device."}
                </p>
                <button onClick={() => { setConfirmReplace(false); cloud.resolveConflict("device"); }} style={{ padding: "8px 14px", marginRight: 8 }}>Replace cloud</button>
                <button onClick={() => setConfirmReplace(false)} style={{ padding: "8px 14px" }}>Cancel</button>
              </div>
            )}
            {gated && !confirmReplace && (
              <div style={{ marginTop: 10 }}>
                <button onClick={() => { if (auth) void signOut(auth); }} style={{ padding: "8px 14px" }}>Sign out</button>
              </div>
            )}
            {!c.canReplaceCloud && <p style={{ color: "#dc2626", margin: "8px 0 0" }}>Replacing the cloud is disabled: a local copy of the cloud data could not be saved.</p>}
          </div>
        </div>
      )}
    </>
  );
}
