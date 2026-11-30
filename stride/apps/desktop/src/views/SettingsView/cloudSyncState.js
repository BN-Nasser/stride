// Stage 2 UI wiring (S01): storage helpers for the cloud switch + auto-sync chip.
// Auto sync stays OFF until the real-host sync gate closes, so there is no
// enable toggle anywhere: the stored AUTO_SYNC_KEY config keeps enabled=false.
import {
  CLOUD_SYNC_KEY,
  AUTO_SYNC_KEY,
  DEFAULT_CLOUD_SYNC,
  DEFAULT_AUTO_SYNC,
  parseCloudSync,
  serializeCloudSync,
  parseAutoSync,
  serializeAutoSync,
  initialAutoSyncState,
  autoSyncStatus,
} from "@stride/shared";

function ls() {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

export function readCloudChoice() {
  const s = ls();
  try {
    return parseCloudSync(s ? s.getItem(CLOUD_SYNC_KEY) : null);
  } catch {
    return DEFAULT_CLOUD_SYNC;
  }
}

export function saveCloudChoice(choice) {
  const s = ls();
  if (!s) return;
  try {
    s.setItem(CLOUD_SYNC_KEY, serializeCloudSync(choice));
  } catch { /* keep in memory */ }
}

// Legacy mapping: the old "Auto Sync" checkbox maps to the new AUTO_SYNC_KEY
// config with enabled=false (DEFAULT_AUTO_SYNC). Migration-by-consumption: the
// first read writes the disabled config; the legacy settings key is never read.
export function readAutoSyncConfig() {
  const s = ls();
  const disabled = { ...DEFAULT_AUTO_SYNC, enabled: false };
  try {
    const raw = s ? s.getItem(AUTO_SYNC_KEY) : null;
    if (raw == null) {
      if (s) s.setItem(AUTO_SYNC_KEY, serializeAutoSync(disabled));
      return disabled;
    }
    return parseAutoSync(raw);
  } catch {
    return disabled;
  }
}

// Status chip text for the current stored prefs, from the scheduler state machine.
export function autoSyncChip(lang) {
  const state = initialAutoSyncState(readCloudChoice(), readAutoSyncConfig());
  return autoSyncStatus(state, lang === "ar" ? "ar" : "en");
}
