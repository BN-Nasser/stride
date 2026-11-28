import React, { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { useStrideCloudSync, useStrideStore, selectSyncPayload, type StrideSyncPayload } from "@stride/shared";
import { auth, db } from "@/lib/firebase";
import { useSyncUi } from "@/lib/sync-ui";
import { MMKV } from "react-native-mmkv";
import { Alert, Modal, View, Text, Pressable, ScrollView } from "react-native";

const storage = new MMKV({ id: "stride-mobile" });
const LS_KEY = "stride-sync";

// Durable store for sync baseline and local backups (MMKV, survives restarts).
const syncKv = new MMKV({ id: "stride-sync-state" });
const syncStorage = {
  getItem: (k: string) => syncKv.getString(k) ?? null,
  setItem: (k: string, v: string) => syncKv.set(k, v),
  removeItem: (k: string) => syncKv.delete(k),
  key: (i: number) => syncKv.getAllKeys()[i] ?? null,
  get length() {
    return syncKv.getAllKeys().length;
  },
};

function cloudSetters() {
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
        folderPages: typeof v === "function" ? (v as (p: StrideSyncPayload["folderPages"]) => StrideSyncPayload["folderPages"])(s.folderPages) : v,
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

  const rawPayload = useStrideStore((s) => selectSyncPayload(s));
  // Firestore rejects undefined fields; a JSON round trip drops them.
  const payload = useMemo(() => JSON.parse(JSON.stringify(rawPayload)) as typeof rawPayload, [rawPayload]);
  const payloadHash = useMemo(() => JSON.stringify(payload), [payload]);
  const [syncPending, setSyncPending] = useState(false);
  const setters = useMemo(() => cloudSetters(), []);
  const cloud = useStrideCloudSync({
    db,
    user,
    ready,
    enabled: Boolean(user) && Boolean(auth && db) && syncPending,
    payload,
    payloadHash,
    setters,
    storage: syncStorage,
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
      setTimeout(() => setSyncPending(true), 0);
    },
    []
  );
  const dirty = Boolean(user) && (cloud.syncedPayloadHash || "") !== payloadHash;
  useEffect(() => {
    useSyncUi.getState().set({
      signedIn: Boolean(user),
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
      const raw = storage.getString(LS_KEY);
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
        storage.set(LS_KEY, JSON.stringify(selectSyncPayload(s)));
      } catch {
        /* ignore */
      }
    });
    return () => unsub();
  }, [ready]);

  useEffect(() => {
    if (!auth) {
      setUser(null);
      return;
    }
    return onAuthStateChanged(auth, setUser);
  }, []);

  const c = cloud.conflict;
  const btn = { padding: 12, borderRadius: 10, backgroundColor: "#2563eb", marginTop: 8 } as const;
  return (
    <>
      {children}
      <Modal visible={Boolean(c)} transparent animationType="fade" onRequestClose={() => {}}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", padding: 20 }}>
          <View style={{ backgroundColor: "#fff", borderRadius: 14, padding: 16, maxHeight: "85%" }}>
            <ScrollView>
              <Text style={{ fontSize: 18, fontWeight: "700", color: "#111" }}>
                {c?.reason === "other-account" ? "This device has data from another account" : "This device and the cloud have different data"}
              </Text>
              {c?.reason === "other-account" && (
                <Text style={{ color: "#111", marginTop: 8 }}>
                  Data on this device was last synced with {c.deviceOwnerEmail || "a different account"}. You are signed in as {c.signedInEmail || "another account"}. Nothing was uploaded.
                </Text>
              )}
              <Text style={{ color: "#111", marginTop: 8 }}>Nothing has been changed. Cloud sync is paused until you choose.</Text>
              {c?.categories.map((x) => (
                <Text key={x.key} style={{ color: "#111", marginTop: 4 }}>{x.key}: cloud {x.cloud}, this device {x.device}</Text>
              ))}
              <Pressable onPress={() => cloud.resolveConflict("cloud")} style={btn}>
                <Text style={{ color: "#fff", fontWeight: "700" }}>Use cloud data on this device</Text>
              </Pressable>
              {c?.canReplaceCloud ? (
                <Pressable
                  onPress={() =>
                    Alert.alert(
                      "Replace cloud data?",
                      c.reason === "other-account"
                        ? `This copies the local data of ${c.deviceOwnerEmail || "the previous account"} INTO ${c.signedInEmail || "this account"} and replaces its cloud data. Only continue if both accounts are yours.`
                        : "This replaces the cloud copy with this device's data. A copy of the cloud data is kept on this device.",
                      [
                        { text: "Cancel", style: "cancel" },
                        { text: "Replace cloud", style: "destructive", onPress: () => cloud.resolveConflict("device") },
                      ]
                    )
                  }
                  style={{ ...btn, backgroundColor: "#b91c1c" }}
                >
                  <Text style={{ color: "#fff", fontWeight: "700" }}>
                    {c.reason === "other-account" ? "Copy this device's data into this account (replaces its cloud data)" : "Use this device (replaces cloud data)"}
                  </Text>
                </Pressable>
              ) : (
                <Text style={{ color: "#b91c1c", marginTop: 8 }}>
                  Replacing the cloud is not available because a local copy of the cloud data could not be saved.
                </Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}
