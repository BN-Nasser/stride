/** Icon rail "visible" list. Unlike the order list, a missing id means hidden, so the Settings checkboxes can really hide an icon.
 *  "settings" is always kept, so old saved data can never leave the user without a way into Settings. Pure. */
export function normalizeRailVisible(input: unknown, allIds: string[], fallback: string[]): string[] {
  const base = Array.isArray(input)
    ? [...new Set(input.filter((id): id is string => typeof id === "string" && allIds.includes(id)))]
    : fallback.filter((id) => allIds.includes(id));
  if (allIds.includes("settings") && !base.includes("settings")) base.push("settings");
  return base;
}
