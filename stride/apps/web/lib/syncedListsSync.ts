// Bridge between the web localStorage synced-list envelopes and the shared cloud-sync payload.
// The envelopes are the source of truth on web; they ride the shared payload at sync time and
// merged remote envelopes come back through these setters, which write them to the same storage
// (fail closed, caps-checked via syncedListsWeb.writeList) and notify the UI to refresh.
import {
  SYNCED_KINDS,
  type Envelope,
  type SyncedKind,
} from "@stride/shared";
import { readList, writeList, type StorageLike } from "@/lib/syncedListsWeb";

// Change notification: sync-applied envelope writes fire this so subscribers (the settings components
// and the provider's payload version counter) refresh without a reload. Local edits through
// upsertLocal/deleteLocal re-render their own component already, so only the setter path notifies.
export const SYNCED_LISTS_EVENT = "stride:synced-lists-changed";

export function notifySyncedListsChanged(): void {
  if (typeof window === "undefined" || typeof window.dispatchEvent !== "function") return;
  try { window.dispatchEvent(new Event(SYNCED_LISTS_EVENT)); } catch { /* listener errors never block a save */ }
}

export function onSyncedListsChanged(cb: () => void): () => void {
  if (typeof window === "undefined" || typeof window.addEventListener !== "function") return () => {};
  const handler = () => cb();
  window.addEventListener(SYNCED_LISTS_EVENT, handler);
  return () => window.removeEventListener(SYNCED_LISTS_EVENT, handler);
}

export const SYNCED_LIST_SETTERS: Record<SyncedKind, string> = {
  savedFilters: "setSavedFilters",
  tagDefs: "setTagDefs",
  taskDefaults: "setTaskDefaults",
  calendarColorRules: "setCalendarColorRules",
};

// Envelopes to overlay onto the shared payload at sync time. A kind whose stored value is
// unreadable is omitted (fail closed: it does not participate in sync rather than risking
// data loss), and a kind with no stored value is omitted so a cloud copy can apply on first sync.
export function syncedEnvelopesForPayload(
  storage: StorageLike,
  now: number
): Partial<Record<SyncedKind, Envelope<unknown>>> {
  const out: Partial<Record<SyncedKind, Envelope<unknown>>> = {};
  for (const kind of SYNCED_KINDS) {
    const res = readList(storage, kind, now);
    if (res.status !== "ok") continue;
    out[kind] = res.env as Envelope<unknown>;
  }
  return out;
}

// Overlays the stored envelopes onto a payload object in place (and returns it). A kind with no usable
// stored envelope is removed from the payload so it stays absent: a cloud copy can then apply on first sync.
// One construction sequence, shared by the provider's payload memo and its adopted-marker hash, so the two
// always agree byte for byte on identical content.
export function overlaySyncedEnvelopes<T>(base: T, storage: StorageLike, now: number): T {
  if (!base || typeof base !== "object") return base;
  const rec = base as Record<string, unknown>;
  const envs = syncedEnvelopesForPayload(storage, now);
  for (const k of SYNCED_KINDS) {
    if (envs[k] !== undefined) rec[k] = envs[k];
    else delete rec[k];
  }
  return base;
}

// The four synced-list setters the provider passes to useStrideCloudSync. Each setter refuses
// the write when the stored value has gone unreadable, or when the caps-checked write fails,
// and reports through onError instead of throwing. A kind that is unreadable gets NO setter at
// all, so the sync hook never counts it as participating (participation-by-setter).
export function syncedListSetters(
  storage: StorageLike,
  nowFn: () => number,
  onError?: (message: string) => void
): Record<string, (env: Envelope<unknown>) => void> {
  const out: Record<string, (env: Envelope<unknown>) => void> = {};
  for (const kind of SYNCED_KINDS) {
    const name = SYNCED_LIST_SETTERS[kind];
    if (readList(storage, kind, nowFn()).status === "unreadable") continue;
    out[name] = (env: Envelope<unknown>) => {
      const now = nowFn();
      if (readList(storage, kind, now).status === "unreadable") {
        onError?.(`Couldn't save ${kind} from sync: the stored value is unreadable`);
        return;
      }
      if (!writeList(storage, kind, env)) {
        onError?.(`Couldn't save ${kind} from sync: size caps failed or the write did not read back`);
        return;
      }
      notifySyncedListsChanged();
    };
  }
  return out;
}
