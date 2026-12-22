/**
 * Modules the user can switch on or off, and how they map to the app's navigation entries.
 * Built on moduleConfig.ts (stored per device). Tasks and Settings can never be turned off.
 */
import { LOCKED_MODULES, defaultModuleConfig, isModuleOn, normalizeModuleConfig, toggleModule, type ModuleConfig, type ModuleId } from "./moduleConfig";

/** The modules that really gate something in the desktop app today, in the order Settings lists them. */
export const WIRED_MODULES: readonly ModuleId[] = ["tasks", "calendar", "habits", "focus", "matrix", "notes", "settings"];

/** Navigation entry id (side bar, bottom bar or icon rail) to the module that owns it. Entries not listed here are always shown. */
export const NAV_MODULE: Readonly<Record<string, ModuleId>> = {
  calendar: "calendar",
  habits: "habits",
  pomodoro: "focus",
  matrix: "matrix",
  notes: "notes",
};

/** What a brand-new device starts with: everything on, including the matrix. */
export function appDefaultModules(): ModuleConfig {
  const d = defaultModuleConfig();
  return { ...d, entries: d.entries.map((e) => ({ ...e, on: true })) };
}

/** Stored value (anything, or nothing) to a usable config. Nothing stored means the app default. */
export function modulesFromStored(raw: unknown): ModuleConfig {
  if (raw === undefined || raw === null) return appDefaultModules();
  const base = normalizeModuleConfig(raw);
  // A module added after this device saved its config has to arrive the way a fresh install gets it.
  // normalizeModuleConfig appends unknown-at-the-time ids as off, which leaves every existing install
  // without a way into a new screen (that is how Courses and Graph went missing).
  const given = new Set<string>();
  const o = raw as { entries?: unknown };
  if (Array.isArray(o.entries)) {
    for (const e of o.entries) {
      const id = e && typeof e === "object" ? (e as { id?: unknown }).id : undefined;
      if (typeof id === "string") given.add(id);
    }
  }
  const defaults = appDefaultModules();
  const defaultOn = new Map(defaults.entries.map((e) => [e.id, e.on] as const));
  return {
    ...base,
    entries: base.entries.map((e) =>
      given.has(e.id) ? e : { id: e.id, on: LOCKED_MODULES.includes(e.id) ? true : (defaultOn.get(e.id) ?? e.on) },
    ),
  };
}

export function navAllowed(c: ModuleConfig, navId: string): boolean {
  const m = NAV_MODULE[navId];
  return m ? isModuleOn(c, m) : true;
}

/** True for modules that cannot be switched off (the toggle leaves the config unchanged). */
export function isFixedModule(id: ModuleId): boolean {
  const d = defaultModuleConfig();
  return toggleModule(d, id, false) === d;
}

/** The screen (tab) that belongs to a module; used to leave a screen whose module was just turned off. */
export const TAB_MODULE: Readonly<Record<string, ModuleId>> = { calendar: "calendar", habits: "habits", pomodoro: "focus", matrix: "matrix", notes: "notes" };
export function tabAllowed(c: ModuleConfig, tab: string): boolean {
  const m = TAB_MODULE[tab];
  return m ? isModuleOn(c, m) : true;
}

export const MODULE_LABELS: Readonly<Record<ModuleId, { en: string; ar: string }>> = {
  tasks: { en: "Tasks", ar: "المهام" },
  calendar: { en: "Calendar", ar: "التقويم" },
  habits: { en: "Habits", ar: "العادات" },
  focus: { en: "Focus", ar: "التركيز" },
  matrix: { en: "Eisenhower matrix", ar: "مصفوفة أيزنهاور" },
  countdown: { en: "Countdown", ar: "العد التنازلي" },
  journal: { en: "Journal", ar: "اليوميات" },
  notes: { en: "Notes", ar: "الملاحظات" },
  courses: { en: "Courses", ar: "الكورسات" },
  search: { en: "Search", ar: "البحث" },
  ai: { en: "AI", ar: "الذكاء الاصطناعي" },
  settings: { en: "Settings", ar: "الإعدادات" },
};
