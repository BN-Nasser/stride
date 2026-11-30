import { useSyncExternalStore } from "react";
import { MMKV } from "react-native-mmkv";
import { DEFAULT_SERIES_CHOICE, NONE_ID, parseSeriesChoice, serializeSeriesChoice, type BackgroundChoice } from "@stride/shared";
import { setBackgroundActive } from "@/constants/theme";

/**
 * Device-local app background (series art + dim). Own MMKV instance and own key: never part of the synced payload,
 * never in backups, never sent to the cloud, and independent of the desktop key stride_background_v1.
 * Every read goes through parseSeriesChoice, so a damaged or old value falls back to "none".
 */
export const MOBILE_BACKGROUND_KEY = "stride_mobile_background_v1";
const kv = new MMKV({ id: "stride-mobile-background" });

let cachedRaw: string | null | undefined;
let cached: BackgroundChoice = { ...DEFAULT_SERIES_CHOICE };
const listeners = new Set<() => void>();

function read(): BackgroundChoice {
  let raw: string | null = null;
  try { raw = kv.getString(MOBILE_BACKGROUND_KEY) ?? null; } catch { raw = null; }
  if (raw !== cachedRaw) { cachedRaw = raw; cached = parseSeriesChoice(raw); }
  return cached;
}

export function getMobileBackground(): BackgroundChoice { return read(); }

// Tell the theme layer at startup whether screens must be transparent (no change at all when no background is chosen).
setBackgroundActive(read().id !== NONE_ID);

/** Merge a partial change, normalise, persist and read back. Returns the stored choice. */
export function updateMobileBackground(patch: Partial<BackgroundChoice>): BackgroundChoice {
  const next = parseSeriesChoice(serializeSeriesChoice({ ...read(), ...patch }));
  const out = serializeSeriesChoice(next);
  try {
    kv.set(MOBILE_BACKGROUND_KEY, out);
    if (kv.getString(MOBILE_BACKGROUND_KEY) !== out) throw new Error("readback mismatch");
  } catch (e) {
    console.warn("[mobile-background] could not save", e);
    return read();
  }
  cachedRaw = out; cached = next;
  setBackgroundActive(next.id !== NONE_ID);
  listeners.forEach((l) => l());
  return next;
}

function subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; }

export function useMobileBackground(): [BackgroundChoice, (patch: Partial<BackgroundChoice>) => void] {
  const c = useSyncExternalStore(subscribe, read, read);
  return [c, (p) => { updateMobileBackground(p); }];
}
