/** Pure navigation resolution for the web shell, kept free of React so it can be tested on its own. */

/** Settings ids that have a web page. Other ids from desktop/mobile (next7, pomodoro, more ...) are skipped. */
export const SUPPORTED_NAV_IDS = ["today", "tasks", "calendar", "habits", "notes", "stats", "graph", "courses", "settings"] as const;

export const DEFAULT_SIDE_IDS: string[] = ["today", "tasks", "calendar", "habits", "notes", "stats", "graph", "courses", "settings"];
export const DEFAULT_BOTTOM_IDS: string[] = ["today", "tasks", "habits", "settings"];

export const MORE_ID = "more";
/** Bottom bar slots, including the More button when it is shown. */
export const BOTTOM_SLOTS = 5;

type NavSettings = {
  sideNavOrder?: string[];
  sideNavVisible?: string[];
  bottomNavOrder?: string[];
  bottomNavVisible?: string[];
};

const supported = new Set<string>(SUPPORTED_NAV_IDS);

function strings(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

/**
 * Explicit configuration wins. `order` gives the sequence, `visible` filters it (an empty or missing
 * visible list means no filter). Visible ids missing from `order` are appended. Unknown ids are ignored.
 * Returns the supported ids plus whether the list asked for "more".
 */
function applyConfig(order: unknown, visible: unknown): { ids: string[]; wantsMore: boolean; configured: boolean } {
  const ord = strings(order);
  const vis = strings(visible);
  const visSet = vis.length > 0 ? new Set(vis) : null;
  const merged = [...ord];
  vis.forEach((id) => {
    if (!merged.includes(id)) merged.push(id);
  });
  const filtered = merged.filter((id) => !visSet || visSet.has(id));
  const wantsMore = filtered.includes(MORE_ID);
  const seen = new Set<string>();
  const ids = filtered.filter((id) => {
    if (!supported.has(id) || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
  return { ids, wantsMore, configured: ord.length > 0 || vis.length > 0 };
}

export function resolveNav(settings: NavSettings | undefined): { side: string[]; extra: string[]; bottom: string[]; showMore: boolean } {
  const s = settings ?? {};

  // Side menu / drawer. Settings always stays reachable.
  const sideCfg = applyConfig(s.sideNavOrder, s.sideNavVisible);
  let side = sideCfg.ids;
  if (side.length === 0) side = [...DEFAULT_SIDE_IDS];
  else if (!side.includes("settings")) side = [...side, "settings"];
  // Pages the configuration does not list (for example courses, which is not in the shared default ids) are
  // never inserted into the configured list. They are offered separately as "available pages" in the drawer.
  // A page the user explicitly hid (named in the order list but not visible) stays hidden.
  const mentioned = new Set([...strings(s.sideNavOrder), ...strings(s.sideNavVisible)]);
  const extra = SUPPORTED_NAV_IDS.filter((id) => !side.includes(id) && !mentioned.has(id));

  // Bottom bar.
  const bottomCfg = applyConfig(s.bottomNavOrder, s.bottomNavVisible);
  let bottom = bottomCfg.ids;
  let showMore = bottomCfg.wantsMore;
  if (bottom.length === 0) {
    // Empty or unsupported-only config: use the default bar, with More so every page stays reachable.
    bottom = [...DEFAULT_BOTTOM_IDS];
    showMore = true;
  }
  // Too many items for the slots: keep the first ones and send the rest through More.
  const pageSlots = showMore ? BOTTOM_SLOTS - 1 : BOTTOM_SLOTS;
  if (bottom.length > pageSlots) {
    bottom = bottom.slice(0, BOTTOM_SLOTS - 1);
    showMore = true;
  }
  return { side, extra, bottom, showMore };
}

export function isActiveRoute(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/app") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}
