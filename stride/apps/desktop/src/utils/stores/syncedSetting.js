// Settings that belong to the account, not the device.
//
// Each of these settings used to live under a stride_local_* key (or, for the
// night sketch scope, a plain localStorage key), so it never followed the
// account. They now live under an mlpv4_* key registered in BACKUP_EXTRAS
// (utils/backupKeys.js) and in the sync extras list, the same channel
// quotesPrefs already synced through. The old key is read once, on the first
// run that finds the new key missing, and its value is copied across
// normalized; the old key itself is never written or deleted, so a downgrade
// still finds the value it left behind.
//
// What deliberately stays device-local: shown-today markers
// (stride_local_review_nudge_last_v1), reminder snooze
// (stride_local_reminder_prefs_v1) and collapsed sections
// (stride_local_sectionCollapsed). Those are state, not settings.
import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { useStorage, persistKey } from "../../hooks/useStorage";

// name -> where it lives now, where it lived before, and where the old value
// is read from. "storage" is the app store (Electron userData on desktop,
// localStorage on web); "localStorage" is the browser store the add-bar and
// sketch scope used directly, which is a different place on desktop.
export const SYNCED_SETTINGS = {
  addBarPrefs: { key: "mlpv4_addbar_prefs", legacyKey: "stride_local_addbar_prefs", legacySource: "localStorage" },
  focusPresets: { key: "mlpv4_focus_presets", legacyKey: "stride_local_focus_presets", legacySource: "storage" },
  groupSort: { key: "mlpv4_group_sort", legacyKey: "stride_local_group_sort", legacySource: "storage" },
  listPrefs: { key: "mlpv4_list_prefs", legacyKey: "stride_local_list_prefs", legacySource: "storage" },
  // Already synced before this migration; listed so the registry is complete.
  quotesPrefs: { key: "mlpv4_quotes_prefs", legacyKey: null, legacySource: null },
  smartListModes: { key: "mlpv4_smart_list_modes", legacyKey: "stride_local_smart_list_modes", legacySource: "storage" },
  calendarVisible: { key: "mlpv4_calendar_visible", legacyKey: "stride_local_calendar_visible", legacySource: "storage" },
  sketchScope: { key: "mlpv4_sketch_surfaces", legacyKey: "stride_sketch_surfaces_v1", legacySource: "localStorage" },
};

// Pure migration plan. `existing` is the value under the new key (undefined
// when the key is absent), `legacy` the old local value (null when absent),
// `seed` an even older shape's value where one exists. The new key always
// wins; a legacy value is copied across once; nothing is invented when both
// are absent, so a fresh device does not push defaults over the account.
export function planSyncedSettingMigration({ existing, legacy, seed, legacyMayBeNull = false } = {}) {
  if (existing !== undefined) return { action: "keep", value: existing };
  // legacy undefined means the old key is absent. A stored null is a real
  // value only where the setting allows it (calendar visibility: null = all
  // lists show); elsewhere it is treated as absent so defaults never migrate.
  if (legacy !== undefined && (legacy !== null || legacyMayBeNull)) return { action: "migrate", value: legacy, from: "legacy" };
  if (seed !== null && seed !== undefined) return { action: "migrate", value: seed, from: "seed" };
  return { action: "none", value: undefined };
}

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
export const isSyncedSettingObject = isObj;
export const isSyncedSettingArray = (v) => Array.isArray(v);

// React binding for one synced setting, same tuple shape as useStorage:
// [value, setValue, loaded, readFailed, writesPaused]. The value shown before
// the migration write lands is the legacy value, so the first paint after the
// upgrade already shows the user's own setting. setValue takes a value or an
// updater and always writes the normalized form to the new key only.
export function useSyncedSetting(name, { init, validate, normalize, seed, seedReady = true, legacyMayBeNull = false }) {
  const { key, legacyKey } = SYNCED_SETTINGS[name];
  const [raw, setRaw, loaded, readFailed, writesPaused] = useStorage(key, undefined, validate);
  // undefined = old key absent, distinct from a stored null.
  const [legacy, , legacyLoaded, legacyFailed] = useStorage(legacyKey, undefined);
  const migrating = useRef(false);
  const ready = loaded && legacyLoaded && seedReady && !readFailed && !writesPaused && !legacyFailed;
  const plan = planSyncedSettingMigration({ existing: raw, legacy, seed, legacyMayBeNull });
  useEffect(() => {
    if (!ready || plan.action !== "migrate" || migrating.current) return;
    migrating.current = true;
    // Memory updates at once; a failed disk write leaves the new key absent
    // so the next load retries, and the legacy key is untouched either way.
    Promise.resolve(setRaw(normalize(plan.value))).finally(() => { migrating.current = false; });
  }, [ready, plan.action, plan.value, setRaw, normalize]);

  const value = useMemo(() => {
    if (raw !== undefined) return normalize(raw);
    if (legacyLoaded && !legacyFailed && legacy !== undefined && (legacy !== null || legacyMayBeNull)) return normalize(legacy);
    if (seedReady && seed !== null && seed !== undefined) return normalize(seed);
    return normalize(init);
  }, [raw, legacy, legacyLoaded, legacyFailed, legacyMayBeNull, seed, seedReady, init, normalize]);
  const valueRef = useRef(value);
  valueRef.current = value;
  const setValue = useCallback((up) => {
    return setRaw((prev) => {
      const base = prev !== undefined ? normalize(prev) : valueRef.current;
      return normalize(typeof up === "function" ? up(base) : up);
    });
  }, [setRaw, normalize]);
  return [value, setValue, loaded && legacyLoaded, readFailed, writesPaused];
}

// External-store variant for the two settings whose readers are synchronous
// (add-bar prefs, night sketch scope). The cache starts from the legacy
// localStorage value so the first paint is already the user's setting, then
// hydrates from the synced key: an existing synced value wins, a missing one
// is filled from the legacy value (the migration). Writes go to the synced
// key only and announce themselves on the storage-sync event, which is what
// the extras mirror listens to. A value applied from the account arrives on
// the same event and replaces the cache.
export function createSyncedSettingStore(name, { normalize }) {
  const { key, legacyKey } = SYNCED_SETTINGS[name];
  const listeners = new Set();
  let cached = null;
  let hydrated = false;
  let hydrating = null;
  let wrote = false; // a user write during hydration wins over whatever hydration finds

  const readLegacy = () => {
    try {
      const raw = typeof window !== "undefined" ? window.localStorage.getItem(legacyKey) : null;
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  };
  const notify = () => listeners.forEach((l) => l());
  const announce = (value) => {
    try { window.dispatchEvent(new CustomEvent("mlpv4-storage-sync", { detail: { key, value } })); } catch { /* no window */ }
  };
  const persist = (value) => {
    // persistKey owns serialization, write ordering and the user-write mark
    // sync uses to tell a local edit from an applied cloud value.
    Promise.resolve(persistKey(key, JSON.stringify(value))).catch(() => {});
    announce(value);
  };

  function snapshot() {
    if (cached === null) {
      const legacy = readLegacy();
      cached = normalize(legacy);
      hydrate(legacy);
    }
    return cached;
  }
  function hydrate(legacy) {
    if (hydrated || hydrating) return hydrating;
    hydrating = (async () => {
      let existing;
      try {
        if (typeof window !== "undefined" && window.storage && typeof window.storage.get === "function") {
          const r = await window.storage.get(key);
          existing = r && r.value != null ? JSON.parse(r.value) : undefined;
        } else {
          const raw = typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
          existing = raw ? JSON.parse(raw) : undefined;
        }
      } catch { existing = undefined; }
      hydrated = true;
      if (wrote) return;
      const plan = planSyncedSettingMigration({ existing, legacy });
      if (plan.action === "keep") {
        const next = normalize(plan.value);
        if (JSON.stringify(next) !== JSON.stringify(cached)) { cached = next; notify(); }
      } else if (plan.action === "migrate") {
        // The cache already shows this value; writing it to the synced key is
        // the migration. The legacy key stays as it was.
        persist(normalize(plan.value));
      }
    })();
    return hydrating;
  }
  function write(next) {
    const value = normalize(next);
    cached = value;
    wrote = true;
    hydrated = true; // a user write settles the question; hydration must not undo it
    persist(value);
    notify();
    return value;
  }
  function subscribe(cb) {
    listeners.add(cb);
    const onSync = (e) => {
      const d = e && e.detail;
      if (!d || d.key !== key) return;
      const next = normalize(d.value);
      if (JSON.stringify(next) === JSON.stringify(cached)) return;
      cached = next;
      hydrated = true;
      notify();
    };
    if (typeof window !== "undefined") window.addEventListener("mlpv4-storage-sync", onSync);
    snapshot(); // start hydration even if nobody reads before subscribing
    return () => {
      listeners.delete(cb);
      if (typeof window !== "undefined") window.removeEventListener("mlpv4-storage-sync", onSync);
    };
  }
  function useValue() {
    return useSyncExternalStore(subscribe, snapshot, snapshot);
  }
  return { read: snapshot, write, subscribe, useValue, key, legacyKey };
}

// First-run migration for every synced setting, run once at app start so a
// setting migrates even if its screen is never opened. io is injected:
// get(key) -> stored value or undefined, set(key, value), getLocal(key) ->
// parsed localStorage value or null. Only a missing new key is filled, only
// with a shape-valid legacy value (a bad shape in an extras key would block
// sync), and the legacy key is never touched. Returns per-name status:
// "migrated" | "already" | "none" | "skipped".
const LEGACY_SHAPE_OK = {
  addBarPrefs: isObj,
  focusPresets: (v) => Array.isArray(v),
  groupSort: isObj,
  listPrefs: isObj,
  smartListModes: isObj,
  calendarVisible: (v) => v === null || (Array.isArray(v) && v.every((x) => typeof x === "string")),
  sketchScope: isObj,
};
export async function migrateSyncedSettingsOnFirstRun(io) {
  const out = {};
  for (const [name, def] of Object.entries(SYNCED_SETTINGS)) {
    if (!def.legacyKey) { out[name] = "already"; continue; }
    try {
      const existing = await io.get(def.key);
      if (existing !== undefined) { out[name] = "already"; continue; }
      let legacy = def.legacySource === "localStorage" ? io.getLocal(def.legacyKey) : await io.get(def.legacyKey);
      let seed;
      if (legacy === undefined && name === "calendarVisible") {
        // Even older shape: visibility rode inside the calendar colour rules.
        const rules = await io.get("stride_local_calendar_color_rules");
        if (isObj(rules) && rules.visible !== undefined && LEGACY_SHAPE_OK.calendarVisible(rules.visible)) seed = rules.visible;
      }
      const plan = planSyncedSettingMigration({ existing, legacy, seed, legacyMayBeNull: name === "calendarVisible" });
      if (plan.action !== "migrate") { out[name] = "none"; continue; }
      if (!LEGACY_SHAPE_OK[name](plan.value)) { out[name] = "skipped"; continue; }
      const value = name === "calendarVisible" ? { visible: plan.value } : plan.value;
      await io.set(def.key, value);
      out[name] = "migrated";
    } catch {
      out[name] = "skipped"; // unreadable legacy or a failed write: retry next start
    }
  }
  return out;
}
