import { useSyncExternalStore } from "react";
import { MMKV } from "react-native-mmkv";
import { MOBILE_SETTINGS_KEY, parseMobileSettings, serializeMobileSettings, type MobileSettings } from "@stride/shared";

/**
 * Device-local mobile settings (notifications, date and time, smart lists).
 * Stored in its own MMKV instance under MOBILE_SETTINGS_KEY: not part of the synced payload, not in backups, never sent to the cloud.
 * Every read goes through parseMobileSettings, so a damaged or old value falls back to safe defaults (week start Saturday, weekend Friday).
 */
const kv = new MMKV({ id: "stride-mobile-settings" });

let cachedRaw: string | null | undefined;
let cached: MobileSettings = parseMobileSettings(null);
const listeners = new Set<() => void>();

function read(): MobileSettings {
  let raw: string | null = null;
  try { raw = kv.getString(MOBILE_SETTINGS_KEY) ?? null; } catch { raw = null; }
  if (raw !== cachedRaw) { cachedRaw = raw; cached = parseMobileSettings(raw); }
  return cached;
}

export function getMobileSettings(): MobileSettings { return read(); }

/** Apply a pure update (the setters in @stride/shared) and persist it. Reads back to confirm the write. */
export function updateMobileSettings(fn: (s: MobileSettings) => MobileSettings): MobileSettings {
  const next = parseMobileSettings(serializeMobileSettings(fn(read())));
  const out = serializeMobileSettings(next);
  try {
    kv.set(MOBILE_SETTINGS_KEY, out);
    if (kv.getString(MOBILE_SETTINGS_KEY) !== out) throw new Error("readback mismatch");
  } catch (e) {
    console.warn("[mobile-settings] could not save", e);
    return read();
  }
  cachedRaw = out; cached = next;
  listeners.forEach((l) => l());
  return next;
}

function subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; }

export function useMobileSettings(): [MobileSettings, (fn: (s: MobileSettings) => MobileSettings) => void] {
  const s = useSyncExternalStore(subscribe, read, read);
  return [s, (fn) => { updateMobileSettings(fn); }];
}
