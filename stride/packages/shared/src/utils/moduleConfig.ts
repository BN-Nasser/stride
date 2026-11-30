/** Z26: turn modules on or off and order them in the bottom bar or sidebar. Pure. Stored per device. */
export const ALL_MODULES = ["tasks", "calendar", "habits", "focus", "matrix", "countdown", "journal", "notes", "courses", "search", "ai", "settings"] as const;
export type ModuleId = (typeof ALL_MODULES)[number];
/** These can never be turned off, so the user cannot lock themselves out of the app. */
export const LOCKED_MODULES: readonly ModuleId[] = ["tasks", "settings"];
export const DEFAULT_BAR_SIZE = 5;
export interface ModuleEntry { id: ModuleId; on: boolean }
export interface ModuleConfig { entries: ModuleEntry[]; barSize: number }

const isId = (v: unknown): v is ModuleId => typeof v === "string" && (ALL_MODULES as readonly string[]).includes(v);

export function defaultModuleConfig(): ModuleConfig {
  const off: ModuleId[] = ["matrix", "countdown", "journal", "ai"];
  return { entries: ALL_MODULES.map((id) => ({ id, on: !off.includes(id) })), barSize: DEFAULT_BAR_SIZE };
}
/** Accepts anything stored. Unknown ids are dropped, missing ids are appended (off, except locked), duplicates removed. */
export function normalizeModuleConfig(raw: unknown): ModuleConfig {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const seen = new Set<ModuleId>();
  const entries: ModuleEntry[] = [];
  if (Array.isArray(o.entries)) {
    for (const e of o.entries) {
      const id = e && typeof e === "object" ? (e as Record<string, unknown>).id : undefined;
      if (!isId(id) || seen.has(id)) continue;
      seen.add(id);
      entries.push({ id, on: LOCKED_MODULES.includes(id) ? true : (e as Record<string, unknown>).on !== false });
    }
  }
  const d = defaultModuleConfig();
  for (const e of d.entries) if (!seen.has(e.id)) entries.push({ id: e.id, on: LOCKED_MODULES.includes(e.id) ? true : seen.size === 0 ? e.on : false });
  const bs = typeof o.barSize === "number" && Number.isInteger(o.barSize) ? Math.min(6, Math.max(3, o.barSize)) : DEFAULT_BAR_SIZE;
  return { entries, barSize: bs };
}
export function toggleModule(c: ModuleConfig, id: ModuleId, on: boolean): ModuleConfig {
  if (LOCKED_MODULES.includes(id)) return c;
  return { ...c, entries: c.entries.map((e) => (e.id === id ? { ...e, on } : e)) };
}
export function moveModule(c: ModuleConfig, id: ModuleId, toIndex: number): ModuleConfig {
  const i = c.entries.findIndex((e) => e.id === id);
  if (i < 0) return c;
  const arr = c.entries.slice();
  const [m] = arr.splice(i, 1);
  arr.splice(Math.max(0, Math.min(arr.length, toIndex)), 0, m);
  return { ...c, entries: arr };
}
/** Bottom bar: the first barSize-1 enabled modules (settings is never pushed out of "More"), the rest go to "More". */
export function barLayout(c: ModuleConfig): { bar: ModuleId[]; more: ModuleId[] } {
  const on = c.entries.filter((e) => e.on).map((e) => e.id);
  if (on.length <= c.barSize) return { bar: on, more: [] };
  const bar = on.slice(0, c.barSize - 1);
  return { bar, more: on.slice(c.barSize - 1) };
}
export function isModuleOn(c: ModuleConfig, id: ModuleId): boolean { return c.entries.some((e) => e.id === id && e.on); }
export const MODULE_CONFIG_STORAGE_KEY = "stride_modules_v1"; // per device, never synced, not in backups
