import { useSyncExternalStore } from "react";
import { MMKV } from "react-native-mmkv";
import { migrateLegacy } from "@/lib/pomoRecords";

// Device copy of the optional cloud "extras" layer (its own Firestore doc, never read by old clients).
// Only keys that actually exist on this device are present (absent is not the same as empty). Keys this app does not
// edit (for example desktop's filters or quotes) are held as received and sent back unchanged, so a mobile push can
// never erase them. Persisted immediately, never debounced.
export const EXTRAS_KEYS = ["customFilters", "customTags", "coreFolderPages", "folderPageItems", "folderPageNotebooks", "focusRecords", "focusDailyLog", "quotesLibrary", "quotesPrefs", "journalEntries", "countdowns"] as const;

const kv = new MMKV({ id: "stride-extras" });
const isObjLocal = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v);
const legacyKv = new MMKV({ id: "stride-pomodoro" });

let mirror: Record<string, unknown> = (() => {
  try {
    const v = JSON.parse(kv.getString("mirror") || "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
})();
const listeners = new Set<() => void>();

function commit(next: Record<string, unknown>) {
  mirror = next;
  kv.set("mirror", JSON.stringify(next));
  listeners.forEach((l) => l());
}

/** Local reset: drop the device copy of the extras layer (cloud is untouched). */
export function resetExtras() {
  commit({});
}

export function getExtras(): Record<string, unknown> {
  return mirror;
}

export function patchExtras(patch: Record<string, unknown>) {
  const next = { ...mirror };
  for (const [k, v] of Object.entries(patch)) if ((EXTRAS_KEYS as readonly string[]).includes(k) && v !== undefined) next[k] = v;
  commit(next);
}

/** Cloud extras applied to the device: only keys present in the cloud replace local keys; others are kept. */
export function applyCloudExtras(items: Record<string, unknown>) {
  const next = { ...mirror };
  for (const k of EXTRAS_KEYS) if (items && items[k] !== undefined && items[k] !== null) next[k] = items[k];
  // Persist FIRST: if the store write throws, the in-memory mirror stays on the old device values, so the UI and a later push never
  // see cloud values that never reached storage (the sync reports the throw as a failed apply).
  kv.set("mirror", JSON.stringify(next));
  mirror = next;
  listeners.forEach((l) => l());
}

export function useExtras(): Record<string, unknown> {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => mirror,
    () => mirror
  );
}

/** Moves the old mobile-only Pomodoro list into focusRecords (desktop shape). Safe to call any number of times. */
export function migrateLegacyPomodoro() {
  try {
    const raw = legacyKv.getString("records");
    if (!raw) return;
    const { list, changed, daily } = migrateLegacy(JSON.parse(raw), mirror.focusRecords);
    if (changed) {
      // Migrated sessions count toward the daily log too, preserving days the cloud already has.
      const log = isObjLocal(mirror.focusDailyLog) ? { ...mirror.focusDailyLog } : {};
      for (const [k, v] of Object.entries(daily)) {
        const prev = Number((log as Record<string, unknown>)[k]);
        (log as Record<string, unknown>)[k] = (Number.isFinite(prev) ? prev : 0) + v;
      }
      patchExtras({ focusRecords: list, focusDailyLog: log });
    }
    // The old key is kept untouched as a safety copy.
  } catch {
    /* an unreadable legacy list is left alone */
  }
}
