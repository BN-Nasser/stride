// Stage 7b Batch 2 (Y07): device-local list (folder) view preferences:
// pinned lists and custom ordering inside each parent. Device-local ONLY:
// this key is excluded from sync, extras, selective sync and backups (not in
// backupKeys.js). The StrideFolder type documents that per-device view
// settings live in local storage, never on the synced folder object.
import { useStorage } from "../../hooks/useStorage";
import { moveItem } from "@stride/shared";

export const LIST_PREFS_KEY = "stride_local_list_prefs";

const idArr = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string" && x) : []);

export function normalizeListPrefs(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return { pinned: [], order: [] };
  return { pinned: idArr(v.pinned), order: idArr(v.order) };
}

export const isValidListPrefs = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  if (v.pinned !== undefined && !Array.isArray(v.pinned)) return false;
  if (v.order !== undefined && !Array.isArray(v.order)) return false;
  return true;
};

export function toggleListPinned(prefs, id) {
  const p = normalizeListPrefs(prefs);
  const pinned = p.pinned.includes(id) ? p.pinned.filter((x) => x !== id) : [...p.pinned, id];
  return { ...p, pinned };
}

// Records the current sibling order (ids) with `id` moved by `delta` (-1 up,
// +1 down) using the shared moveItem helper. The full sibling id list is kept
// so the same order applies when folders are renamed or reloaded.
export function moveListInOrder(prefs, siblingIds, id, delta) {
  const p = normalizeListPrefs(prefs);
  const ids = siblingIds.slice();
  const idx = ids.indexOf(id);
  const to = idx + (delta < 0 ? -1 : 1);
  if (idx < 0 || to < 0 || to >= ids.length) return p;
  const moved = moveItem(ids.map((x) => ({ id: x })), id, to).map((x) => x.id);
  // Merge: keep previously known ids that are not in this sibling list out of
  // the stored order, then append any other stored ids at the end.
  const inSiblings = new Set(moved);
  const rest = p.order.filter((x) => !inSiblings.has(x));
  return { ...p, order: [...moved, ...rest] };
}

// Sorts one sibling folder list: pinned first, then by the stored order,
// unknown ids keep their incoming relative order after the ordered ones.
export function applyListPrefs(folders, prefs) {
  const p = normalizeListPrefs(prefs);
  if (!Array.isArray(folders)) return [];
  if (!p.pinned.length && !p.order.length) return folders.slice();
  const orderIdx = new Map(p.order.map((id, i) => [id, i]));
  const pinnedSet = new Set(p.pinned);
  return folders
    .map((f, i) => ({ f, i }))
    .sort((a, b) => {
      const pa = pinnedSet.has(a.f.id) ? 0 : 1;
      const pb = pinnedSet.has(b.f.id) ? 0 : 1;
      if (pa !== pb) return pa - pb;
      const oa = orderIdx.has(a.f.id) ? orderIdx.get(a.f.id) : Number.MAX_SAFE_INTEGER;
      const ob = orderIdx.has(b.f.id) ? orderIdx.get(b.f.id) : Number.MAX_SAFE_INTEGER;
      if (oa !== ob) return oa - ob;
      return a.i - b.i;
    })
    .map((x) => x.f);
}

// React binding: [listPrefs, setListPrefs, loaded, readFailed, writesPaused].
export function useListPrefs() {
  return useStorage(LIST_PREFS_KEY, { pinned: [], order: [] }, isValidListPrefs);
}
