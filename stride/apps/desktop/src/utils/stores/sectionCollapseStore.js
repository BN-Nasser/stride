// Item 3: device-local collapsed state for folder sections. Holds a map of
// "folderId:sectionId" -> true for collapsed sections; expanded sections are
// absent (default). Device-local by design (Rafiq, Item 3 adjustment 1): the
// stride_local_ prefix keeps it out of sync, extras, selective sync and
// backups (same rule as taskTemplatesStore.js / reminderPrefsStore.js).

export const SECTION_COLLAPSE_KEY = "stride_local_sectionCollapsed";

export const sectionCollapseKey = (folderId, sectionId) => `${folderId}:${sectionId}`;

export function normalizeSectionCollapse(raw) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw)) {
    if (typeof k !== "string" || !k.includes(":")) continue;
    if (v === true) out[k] = true;
  }
  return out;
}

export function readSectionCollapse() {
  try {
    const raw = window.localStorage.getItem(SECTION_COLLAPSE_KEY);
    return normalizeSectionCollapse(raw ? JSON.parse(raw) : null);
  } catch {
    return {};
  }
}

export function writeSectionCollapse(map) {
  const clean = normalizeSectionCollapse(map);
  try { window.localStorage.setItem(SECTION_COLLAPSE_KEY, JSON.stringify(clean)); } catch { /* storage full/blocked */ }
  return clean;
}

export function isSectionCollapsed(map, folderId, sectionId) {
  return normalizeSectionCollapse(map)[sectionCollapseKey(folderId, sectionId)] === true;
}

export function toggleSectionCollapsed(map, folderId, sectionId) {
  const clean = normalizeSectionCollapse(map);
  const key = sectionCollapseKey(folderId, sectionId);
  if (clean[key]) delete clean[key];
  else clean[key] = true;
  return clean;
}

/** Drop collapse entries for sections that no longer exist (e.g. after a
 *  section delete). liveKeys is a Set of "folderId:sectionId". */
export function pruneSectionCollapse(map, liveKeys) {
  const clean = normalizeSectionCollapse(map);
  const out = {};
  for (const k of Object.keys(clean)) if (liveKeys.has(k)) out[k] = true;
  return out;
}
