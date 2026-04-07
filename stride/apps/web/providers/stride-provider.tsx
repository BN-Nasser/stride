"use client";

import { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { useStrideCloudSync, useStrideStore, selectSyncPayload, type StrideSyncPayload } from "@stride/shared";
import { useShallow } from "zustand/react/shallow";
import { auth, db, ensureFirestorePersistence } from "@/lib/firebase";

const LS_KEY = "stride-web-hydrated";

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
  const [user, setUser] = useState<import("firebase/auth").User | null>(null);

  const configured = Boolean(auth && db);

  const payload = useStrideStore(useShallow((s) => selectSyncPayload(s)));
  const setters = useMemo(() => cloudSettersFromStore(), []);

  useStrideCloudSync({
    db,
    user,
    ready,
    enabled: Boolean(user) && configured,
    payload,
    setters,
  });

  useEffect(() => {
    try {
      const raw = typeof window !== "undefined" ? localStorage.getItem(LS_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StrideSyncPayload>;
        useStrideStore.getState().hydrate(parsed);
      }
    } catch {
      /* ignore */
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
      try {
        localStorage.setItem(LS_KEY, JSON.stringify(selectSyncPayload(s)));
      } catch {
        /* ignore */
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

  return <>{children}</>;
}
