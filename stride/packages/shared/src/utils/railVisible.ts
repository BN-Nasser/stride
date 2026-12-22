/** Icon rail "visible" list. Unlike the order list, a missing id means hidden, so the Settings checkboxes can really hide an icon.
 *  "settings" is always kept, so old saved data can never leave the user without a way into Settings. Pure. */
export function normalizeRailVisible(input: unknown, allIds: string[], fallback: string[]): string[] {
  const base = Array.isArray(input)
    ? [...new Set(input.filter((id): id is string => typeof id === "string" && allIds.includes(id)))]
    : fallback.filter((id) => allIds.includes(id));
  if (allIds.includes("settings") && !base.includes("settings")) base.push("settings");
  return base;
}

/** Icon rail order list. Missing ids are appended at the end, except the matrix icon: when a saved order that already
 *  contains "settings" lacks "matrix", the matrix icon goes right before "settings" so Settings stays last. Pure. */
export function normalizeRailOrder(input: unknown, allIds: string[], fallback: string[]): string[] {
  const raw = Array.isArray(input) ? input : [];
  const filtered = [...new Set(raw.filter((id): id is string => typeof id === "string" && allIds.includes(id)))];
  const next = filtered.length ? filtered : [...fallback];
  if (filtered.length && allIds.includes("matrix") && !next.includes("matrix") && next.includes("settings")) {
    next.splice(next.indexOf("settings"), 0, "matrix");
  }
  allIds.forEach((id) => { if (!next.includes(id)) next.push(id); });
  return next;
}

/** Navigation order and visibility are saved per device, so a screen added later has no way in until the user finds it
 *  in Settings. That is how Courses once went missing. These put a missing entry in once, in a predictable place, and
 *  report whether anything changed so the caller only saves when it did. Pure. */
export interface NavLayout {
  order: string[];
  visible: string[];
}

export function ensureNavEntry(layout: NavLayout, id: string, before?: string): { layout: NavLayout; changed: boolean } {
  const order = Array.isArray(layout.order) ? layout.order.filter((x) => typeof x === "string") : [];
  const visible = Array.isArray(layout.visible) ? layout.visible.filter((x) => typeof x === "string") : [];
  const inOrder = order.includes(id);
  const inVisible = visible.includes(id);
  if (inOrder && inVisible) return { layout: { order, visible }, changed: false };

  let nextOrder = order;
  if (!inOrder) {
    const at = before ? order.indexOf(before) : -1;
    nextOrder = at === -1 ? [...order, id] : [...order.slice(0, at), id, ...order.slice(at)];
  }
  const nextVisible = inVisible ? visible : [...visible, id];
  return { layout: { order: nextOrder, visible: nextVisible }, changed: true };
}

export function ensureNavEntries(
  layout: NavLayout,
  ids: readonly string[],
  before?: string,
): { layout: NavLayout; changed: boolean; added: string[] } {
  let current = layout;
  let changed = false;
  const added: string[] = [];
  for (const id of ids) {
    const res = ensureNavEntry(current, id, before);
    if (res.changed) {
      changed = true;
      added.push(id);
    }
    current = res.layout;
  }
  return { layout: current, changed, added };
}

/** Entries that are in the order list but were never shown, and entries shown but missing from the order. */
export function repairNavLayout(layout: NavLayout): { layout: NavLayout; changed: boolean } {
  const order = Array.isArray(layout.order) ? [...layout.order] : [];
  const visible = Array.isArray(layout.visible) ? [...layout.visible] : [];
  const missingFromOrder = visible.filter((id) => !order.includes(id));
  const nextOrder = [...order, ...missingFromOrder];
  const changed = nextOrder.length !== order.length;
  return { layout: { order: nextOrder, visible }, changed };
}
