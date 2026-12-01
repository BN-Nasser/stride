// Per-device Night Sketch surface scope (stride_sketch_surfaces_v1). Lives in
// localStorage only: NOT in settings, NOT synced, NOT in extras/selective
// sync/backups. Storage shape is {surfaceId: boolean}; the "Whole app" master
// is DERIVED (all true) and never stored as its own field.
import { useSyncExternalStore } from "react";

export const SKETCH_SURFACES_KEY = "stride_sketch_surfaces_v1";

// The 10 toggleable top-level surfaces (Rafiq-confirmed). folder follows its
// pageType surface, next7 follows tasks, "more" is excluded (no toggle).
export const SKETCH_SURFACES = [
  { id: "today", en: "Today", ar: "اليوم" },
  { id: "tasks", en: "Tasks", ar: "المهام" },
  { id: "habits", en: "Habits", ar: "العادات" },
  { id: "notes", en: "Notes", ar: "الملاحظات" },
  { id: "calendar", en: "Calendar", ar: "التقويم" },
  { id: "courses", en: "Courses", ar: "الكورسات" },
  { id: "stats", en: "Stats", ar: "الإحصائيات" },
  { id: "graph", en: "Graph", ar: "الجراف" },
  { id: "pomodoro", en: "Pomodoro Timer", ar: "مؤقت بومودورو" },
  { id: "settings", en: "Settings", ar: "الإعدادات" },
];
const SURFACE_IDS = SKETCH_SURFACES.map((s) => s.id);

// Folder pageTypes that map onto a toggle surface (LeftSidebar routes pages
// with these pageTypes straight to the surface tab; the "folder" tab itself
// only hosts the remaining pageTypes). notebook pages follow notes.
const FOLDER_PAGETYPE_SURFACE = { courses: "courses", habits: "habits", notes: "notes", notebook: "notes", tasks: "tasks" };

// Normalizer: unknown ids ignored, missing ids filled true, bad JSON never
// throws (falls back to everywhere ON). Accepts the stored string or an object.
export function normalizeSketchScope(raw) {
  let obj = null;
  if (raw && typeof raw === "object" && !Array.isArray(raw)) obj = raw;
  else if (typeof raw === "string") {
    try { const p = JSON.parse(raw); if (p && typeof p === "object" && !Array.isArray(p)) obj = p; } catch { obj = null; }
  }
  const out = {};
  for (const id of SURFACE_IDS) out[id] = !(obj && obj[id] === false);
  return out;
}

// Master "Whole app" (كل التطبيق) is derived: ON only when every surface is on.
export function sketchMasterOn(scope) {
  const s = normalizeSketchScope(scope);
  return SURFACE_IDS.every((id) => s[id]);
}

// Number of surfaces turned off under a master that still shows ON.
export function sketchExceptionCount(scope) {
  const s = normalizeSketchScope(scope);
  return SURFACE_IDS.filter((id) => !s[id]).length;
}

export function isSketchChoice(id) {
  return typeof id === "string" && id.startsWith("sketch:");
}

// Which toggle a top-level tab follows; null = excluded surface (no toggle,
// keeps today's behaviour). next7 follows tasks; folder follows its pageType.
export function surfaceForTab(tab, folderPageType) {
  if (tab === "folder") return FOLDER_PAGETYPE_SURFACE[folderPageType] || null;
  if (tab === "next7") return "tasks";
  return SURFACE_IDS.includes(tab) ? tab : null;
}

// Mount decision: the sketch layer shows in a view only when its surface is on.
export function sketchVisibleOn(scope, tab, folderPageType) {
  const surface = surfaceForTab(tab, folderPageType);
  if (!surface) return true;
  return normalizeSketchScope(scope)[surface];
}

const listeners = new Set();
let cachedRaw = null;
let cached = normalizeSketchScope(null);
function readRaw() { try { return window.localStorage.getItem(SKETCH_SURFACES_KEY); } catch { return null; } }
function snapshot() {
  const raw = readRaw();
  if (raw !== cachedRaw) { cachedRaw = raw; cached = normalizeSketchScope(raw); }
  return cached;
}
export function readSketchScope() { return snapshot(); }
export function writeSketchScope(scope) {
  const n = normalizeSketchScope(scope);
  try { window.localStorage.setItem(SKETCH_SURFACES_KEY, JSON.stringify(n)); } catch { /* storage unavailable: session only */ cachedRaw = null; cached = n; }
  listeners.forEach((l) => l());
}
// Master toggle: ON writes every surface true (clears exceptions); OFF writes
// every surface false (sketch shows only on surfaces turned back on one by one).
export function setSketchMaster(on) {
  const next = {};
  for (const id of SURFACE_IDS) next[id] = !!on;
  writeSketchScope(next);
}
export function setSketchSurface(id, on) {
  if (!SURFACE_IDS.includes(id)) return;
  writeSketchScope({ ...snapshot(), [id]: !!on });
}
function subscribe(cb) {
  listeners.add(cb);
  const onStorage = (e) => { if (!e || e.key === null || e.key === SKETCH_SURFACES_KEY) cb(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
}
export function useSketchScope() {
  return useSyncExternalStore(subscribe, snapshot, () => cached);
}
