// Stage 7 Batch A (O05): tag definitions, device-local storage adapter.
// Device-local ONLY: this key is excluded from sync, extras, selective sync and
// backups (not in backupKeys.js; no synced tagDefs field exists yet). When the
// synced field is approved upstream, this module is the ONE file that changes.
import { useSyncedList } from "./useSyncedList.js";
import { normalizeTagDef, normalizeTagName, isValidTagName, sortTags } from "@stride/shared";

// LEGACY key: frozen backup, read once by the migration, never written. The live key is LIST_KINDS.tagDefs.key.
export const TAG_DEFS_KEY = "stride_local_tag_defs";

export const isValidTagDefs = (v) => Array.isArray(v) && v.every((e) => normalizeTagDef(e) !== null);

// Adds a definition for `name` (normalized "#a/b" style). No-op when invalid or
// already present; ancestors are NOT auto-created here (quick-create does that).
export function addTagDef(list, name, color = null, now = Date.now()) {
  const def = normalizeTagDef({ id: `td_${now}`, name, color, pinned: false });
  if (!def || list.some((t) => t.name === def.name)) return list;
  return sortTags([...list, def]);
}

export function renameTagDef(list, id, name) {
  const n = normalizeTagName(typeof name === "string" ? name : "");
  if (!isValidTagName(n) || list.some((t) => t.name === n && t.id !== id)) return list;
  return sortTags(list.map((t) => (t.id === id ? { ...t, name: n } : t)));
}

export function setTagDefColor(list, id, color) {
  return list.map((t) => (t.id === id ? { ...t, color: color || null } : t));
}

export function toggleTagDefPinned(list, id) {
  return sortTags(list.map((t) => (t.id === id ? { ...t, pinned: !t.pinned } : t)));
}

// Definition ONLY. Callers that also strip the tag from tasks must confirm
// first and state the affected task count (Rafiq rule 1); that confirm lives
// in the UI, never in this store.
export function deleteTagDef(list, id) {
  return list.filter((t) => t.id !== id);
}

// React binding: [tagDefs, setTagDefs, loaded, readFailed, writesPaused].
export function useTagDefs() {
  return useSyncedList("tagDefs");
}
