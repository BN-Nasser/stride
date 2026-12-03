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
