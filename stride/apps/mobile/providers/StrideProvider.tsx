import React, { useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { Pressable, Text, View } from "react-native";
import { doc, getDoc } from "firebase/firestore";
import { useStrideCloudSync, useStrideStore, selectSyncPayload, getDeviceSyncOwner, type StrideSyncPayload } from "@stride/shared";
import { auth, db } from "@/lib/firebase";
import { useSyncUi } from "@/lib/sync-ui";
import { SyncConflictModal } from "@/components/SyncConflictModal";
import { colors, lazySheet, useTheme } from "@/constants/theme";
import { MMKV } from "react-native-mmkv";
import { useExtras, applyCloudExtras, migrateLegacyPomodoro, getExtras, resetExtras } from "@/lib/extrasMirror";

const storage = new MMKV({ id: "stride-mobile" });
const LS_KEY = "stride-sync";
// Lives in the SEPARATE sync-state MMKV instance. MMKV clears a whole instance when its CRC check fails (a crash during a full
// write-back), so "data instance came back empty" must be told apart from "fresh install". This marker (and any sync baseline)
// says this device held data before.
const HAD_DATA_KEY = "stride_local_had_data_v1";
// Raw value (or "") that could not be loaded. While non-null, local persistence is blocked and cloud sync stays off.
let unreadableLocalRaw: string | null = null;
function deviceHadDataBefore(): boolean {
  try { return syncKv.getString(HAD_DATA_KEY) === "1" || syncKv.getAllKeys().some((k) => k.startsWith("stride_sync_baseline_") || k.startsWith("stride_sync_extras_baseline_")); }
  catch { return true; }
}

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

// Firestore rejects undefined fields; a JSON round trip drops them. The cloud shard format omits an
// empty notes blob on a fresh device, but once notes existed (and after an in-session delete of all
// notes) the cloud reconstructs "notes":[] from its meta shard. So whether an empty notes array should
// be dropped from the payload depends on which shape the cloud has: dropping when the cloud has no notes
// blob, keeping it when the cloud does. Otherwise every fresh load hashes differently from the cloud and
// rewrites all shards for no reason. The hint comes from the durable sync baseline written by the last
// completed cycle, resolved once per sign-in so the payload shape is stable within a session; a device
// that adopts a cloud "notes":[] in-session converges on the next restart. Non-empty notes are always
// synced as-is. Used by both the payload memo and adoptedNow so the two hashes stay comparable.
// The cloud shard format omits an empty notes blob until notes exist, but once they do the cloud keeps
// one (an in-session delete of all notes writes an empty blob). So whether an empty notes array belongs
// in the payload depends on whether the cloud currently has a notes blob: without it, a payload carrying
// "notes":[] never matches the cloud and rewrites all shards on every load; with it, dropping "notes":[]
// breaks the match and an intentional delete-all never propagates. The flag is resolved once per sign-in
// from the cloud's notes meta doc (falling back to the last persisted value when offline) and refreshed
// after every completed sync, so the payload shape is stable within a cycle. Non-empty notes are always
// synced as-is. Used by both the payload memo and adoptedNow so the two hashes stay comparable.
function normalizePayload(v: StrideSyncPayload, keepEmptyNotes: boolean): StrideSyncPayload {
  const out = JSON.parse(JSON.stringify(v)) as Record<string, unknown>;
  if (Array.isArray(out.notes) && (out.notes as unknown[]).length === 0 && !keepEmptyNotes) delete out.notes;
  return out as unknown as StrideSyncPayload;
}

const CLOUD_NOTES_KEY_PREFIX = "stride_cloud_notes_";
function persistedCloudNotes(uid: string): boolean {
  try {
    return syncKv.getString(CLOUD_NOTES_KEY_PREFIX + uid) === "1";
  } catch {
    return false;
  }
}
function persistCloudNotes(uid: string, has: boolean): void {
  try {
    syncKv.set(CLOUD_NOTES_KEY_PREFIX + uid, has ? "1" : "0");
  } catch {
    /* best effort */
  }
}

// Same format as payloadHash below, computed from the stores at this instant.
function adoptedNow(keepEmptyNotes: boolean): string {
  return JSON.stringify(normalizePayload(selectSyncPayload(useStrideStore.getState()), keepEmptyNotes)) + "|x:" + JSON.stringify(getExtras());
}

export function StrideProvider({ children }: { children: React.ReactNode }) { useTheme();
  const lang = useStrideStore((s) => s.settings.lang);
  const [ready, setReady] = useState(false);
  // True when the local copy could not be loaded (unparseable, read threw, or missing although this device held data before). The store
  // then holds defaults, so nothing may be compared or uploaded until the data is readable or the user resolves it.
  const [localLoadBlocked, setLocalLoadBlocked] = useState(false);
  const [user, setUser] = useState<import("firebase/auth").User | null>(null);

  // Resolve whether the cloud currently has a notes blob, once per sign-in, before the first sync cycle
  // runs (sync stays disabled until this resolves for the signed-in uid). Firestore rejects undefined
  // fields; a JSON round trip drops them.
  const [cloudNotes, setCloudNotes] = useState<{ uid: string; has: boolean } | null>(null);
  const cloudNotesRef = useRef(false);
  useEffect(() => {
    let cancelled = false;
    if (!user?.uid || !db) {
      cloudNotesRef.current = false;
      setCloudNotes(null);
      return;
    }
    const uid = user.uid;
    let settled = false;
    const apply = (has: boolean, persist: boolean) => {
      if (cancelled) return;
      settled = true;
      cloudNotesRef.current = has;
      setCloudNotes({ uid, has });
      if (persist) persistCloudNotes(uid, has);
    };
    const timer = setTimeout(() => {
      if (!settled) apply(persistedCloudNotes(uid), false);
    }, 3000);
    getDoc(doc(db, "users", uid, "apps", "my-life-pro", "data", "notes_meta"))
      .then((snap) => {
        if (!settled) apply(snap.exists(), true);
      })
      .catch(() => {
        if (!settled) apply(persistedCloudNotes(uid), false);
      })
      .finally(() => clearTimeout(timer));
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [user?.uid]);

  const keepEmptyNotes = Boolean(user?.uid && cloudNotes && cloudNotes.uid === user.uid && cloudNotes.has);
  const rawPayload = useStrideStore((s) => selectSyncPayload(s));
  const payload = useMemo(() => normalizePayload(rawPayload, keepEmptyNotes), [rawPayload, keepEmptyNotes]);
  // Optional extras layer (Pomodoro history for now). Part of the hash so an extras-only change reads as unsaved.
  const extras = useExtras();
  const payloadHash = useMemo(() => JSON.stringify(payload) + "|x:" + JSON.stringify(extras), [payload, extras]);
  useEffect(() => {
    migrateLegacyPomodoro();
  }, []);
  const [syncPending, setSyncPending] = useState(false);
  // Setters are only called when sync applies cloud data. A device that just adopted the cloud copy holds that exact
  // content, so its payload (which can differ from the pre-apply hash only in shape) must not read as "Unsaved changes".
  // The marker is the hash of the store right after the setters ran (same tick), never the payload of a later render,
  // so an edit made after the apply cannot be mistaken for cloud content.
  const adoptedRef = useRef<string | null>(null);
  const [adoptedHash, setAdoptedHash] = useState("");
  const setters = useMemo(() => {
    const base = cloudSetters() as Record<string, (...a: any[]) => any>;
    return Object.fromEntries(Object.entries(base).map(([k, f]) => [k, (...a: any[]) => { const r = f(...a); adoptedRef.current = adoptedNow(cloudNotesRef.current); return r; }])) as ReturnType<typeof cloudSetters>;
  }, []);
  const applyExtrasAndMark = useMemo(
    () => (items: Record<string, unknown>) => {
      applyCloudExtras(items);
      adoptedRef.current = adoptedNow(cloudNotesRef.current);
    },
    []
  );
  const cloud = useStrideCloudSync({
    db,
    user,
    ready: ready && !localLoadBlocked,
    enabled: Boolean(user) && Boolean(auth && db) && syncPending && !localLoadBlocked && Boolean(user && cloudNotes && cloudNotes.uid === user.uid),
    payload,
    payloadHash,
    setters,
    storage: syncStorage,
    extras,
    applyExtras: applyExtrasAndMark,
    // Choosing the cloud copy makes this device equal it: the device's own values first go back to empty (same reset as Settings), then the cloud data is applied.
    resetLocalToEmpty: (scope) => {
      if (scope.extras) resetExtras();
      if (scope.core) useStrideStore.getState().resetToDefaults();
    },
  });

  useEffect(() => {
    setSyncPending(Boolean(user));
  }, [user?.uid]);
  useEffect(() => {
    if (cloud.status === "synced" && syncPending) setSyncPending(false);
  }, [cloud.status, syncPending]);
  useEffect(() => {
    if (!cloud.lastSync || !user?.uid || !db) return;
    const uid = user.uid;
    getDoc(doc(db, "users", uid, "apps", "my-life-pro", "data", "notes_meta"))
      .then((snap) => {
        const has = snap.exists();
        persistCloudNotes(uid, has);
        cloudNotesRef.current = has;
        setCloudNotes((prev) => (prev && prev.uid === uid && prev.has === has ? prev : { uid, has }));
      })
      .catch(() => {
        /* keep the last known value */
      });
  }, [cloud.lastSync, user?.uid]);
  const requestSync = useMemo(
    () => () => {
      setSyncPending(false);
      setTimeout(() => setSyncPending(true), 0);
    },
    []
  );

  // sync.ts only writes the notes shard docs when its in-session baseline ref is already set, and that
  // ref is populated by the first completed cycle of a session. So when the first cycle of a session
  // pushes (edits were pending at load), a notes change made before that push - including deleting all
  // notes - is not written until another cycle runs. Force exactly one follow-up cycle after any session
  // whose first cycle pushed; it is a cheap no-op when nothing further changed.
  const sawSavingRef = useRef(false);
  const forcedSecondRef = useRef(false);
  useEffect(() => {
    sawSavingRef.current = false;
    forcedSecondRef.current = false;
  }, [user?.uid]);
  useEffect(() => {
    if (cloud.status === "saving") sawSavingRef.current = true;
    if (cloud.status === "synced" && sawSavingRef.current && !forcedSecondRef.current) {
      forcedSecondRef.current = true;
      requestSync();
    }
  }, [cloud.status, requestSync]);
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
    setAdoptedHash("");
  }, [user?.uid]);
  const dirty = Boolean(user) && (cloud.syncedPayloadHash || "") !== payloadHash && adoptedHash !== payloadHash;

  // Auto-sync of THIS device's changes only, mirroring the desktop setting (useAppState.js): the timer
  // fires requestSync solely while there are unsaved local edits. It never pulls a clean session, so it
  // adds no background reads; a cycle it triggers still merges any remote changes before pushing, as any
  // sync cycle does. Skips ticks while a cycle is in flight so cycles never overlap.
  const autoSyncEnabled = useStrideStore((s) => s.settings.autoSyncEnabled !== false);
  const autoSyncIntervalMs = useStrideStore((s) => {
    const v = Number(s.settings.autoSyncIntervalMs);
    return [30000, 60000, 300000, 600000].includes(v) ? v : 60000;
  });
  const dirtyRef = useRef(false);
  useEffect(() => { dirtyRef.current = dirty; }, [dirty]);
  const syncBusyRef = useRef(false);
  useEffect(() => { syncBusyRef.current = syncPending || cloud.status === "saving" || cloud.status === "pulling"; }, [syncPending, cloud.status]);
  useEffect(() => {
    if (!user || !autoSyncEnabled) return;
    const iv = setInterval(() => {
      if (!dirtyRef.current || syncBusyRef.current) return;
      requestSync();
    }, autoSyncIntervalMs);
    return () => clearInterval(iv);
  }, [user?.uid, autoSyncEnabled, autoSyncIntervalMs, requestSync]);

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
    const block = (raw: string, msg: string) => {
      unreadableLocalRaw = raw;
      setLocalLoadBlocked(true);
      useSyncUi.getState().set({ localSaveError: msg });
    };
    try {
      const raw = storage.getString(LS_KEY);
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as Partial<StrideSyncPayload>;
          if (!parsed || typeof parsed !== "object") throw new Error("not an object");
          useStrideStore.getState().hydrate(parsed);
        } catch {
          try { syncKv.set(`${LS_KEY}-unreadable-${Date.now()}`, raw); } catch { /* evidence copy is best effort */ }
          block(raw, "This device's saved copy could not be read. It was not overwritten. Cloud sync is paused so nothing in your account is overwritten from this session.");
        }
      } else if (deviceHadDataBefore()) {
        block("", "This device's saved data is missing although it held data before. Cloud sync is paused so an empty copy is not uploaded.");
      }
    } catch {
      block("", "This device's storage could not be read. Cloud sync is paused so nothing in your account is overwritten from this session.");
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
      if (unreadableLocalRaw !== null) return; // fail closed: never overwrite a value we could not load
      try {
        const out = JSON.stringify(selectSyncPayload(s));
        storage.set(LS_KEY, out);
        if (storage.getString(LS_KEY) !== out) throw new Error("readback mismatch");
        // The "this device held data" marker is what tells a wiped data instance apart from a fresh install, so its write is read back too.
        let markerOk = true;
        try { syncKv.set(HAD_DATA_KEY, "1"); markerOk = syncKv.getString(HAD_DATA_KEY) === "1"; } catch { markerOk = false; }
        if (!markerOk) {
          useSyncUi.getState().set({ localSaveError: "Your changes are saved, but this device could not record its local-data safety marker. Storage may be unreliable." });
          return;
        }
        if (useSyncUi.getState().localSaveError) useSyncUi.getState().set({ localSaveError: "" });
      } catch {
        useSyncUi.getState().set({ localSaveError: "This device could not save your changes locally. Changes are only in memory until sync succeeds." });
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
  // Account isolation: data last synced with a DIFFERENT account is not rendered for the signed-in account before an explicit choice.
  const foreignOwner = user ? getDeviceSyncOwner() : "";
  const gated = Boolean(user) && ((foreignOwner !== "" && foreignOwner !== user!.uid) || c?.reason === "other-account");
  return (
    <>
      {gated ? (
        <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center", padding: 24 }}>
          {!c ? (
            <>
              <Text style={{ color: colors.text, fontSize: 16, marginBottom: 12 }}>{cloud.status === "error" ? (lang === "ar" ? "تعذّر فحص بيانات هذا الجهاز أو تبديلها" : "This device's data could not be checked or switched") : (lang === "ar" ? "جارٍ فحص بيانات هذا الجهاز" : "Checking this device's data")}</Text>
              {cloud.status === "error" && cloud.error ? <Text style={{ color: colors.text, fontSize: 13, opacity: 0.85, marginBottom: 12 }}>{cloud.error}</Text> : null}
              {cloud.status === "error" ? (
                <Pressable onPress={() => cloud.retry()} style={{ padding: 12, borderRadius: 10, borderWidth: 1, borderColor: "rgba(148,163,184,0.5)", alignItems: "center", marginBottom: 8 }}>
                  <Text style={{ color: colors.text }}>{lang === "ar" ? "إعادة المحاولة" : "Try again"}</Text>
                </Pressable>
              ) : null}
              <Pressable onPress={() => { if (auth) void signOut(auth); }} style={{ padding: 12, borderRadius: 10, borderWidth: 1, borderColor: "rgba(148,163,184,0.5)", alignItems: "center" }}>
                <Text style={{ color: colors.text }}>{lang === "ar" ? "تسجيل الخروج" : "Sign out"}</Text>
              </Pressable>
            </>
          ) : null}
        </View>
      ) : children}
      <SyncConflictModal gated={gated} c={c as any} ar={lang === "ar"} accent={colors.primary} resolve={(w) => cloud.resolveConflict(w)} getExports={() => cloud.getConflictExports() as any} />
    </>
  );
}
