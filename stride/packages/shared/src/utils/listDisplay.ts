/** Z24 and Z40 helpers: smart list display modes and template search and reorder. Pure. */
export type SmartListMode = "show" | "hide" | "showIfNotEmpty";

export function isSmartListVisible(mode: SmartListMode, itemCount: number): boolean {
  return mode === "show" ? true : mode === "hide" ? false : itemCount > 0;
}

export function normalizeMode(v: unknown): SmartListMode {
  return v === "hide" || v === "showIfNotEmpty" ? v : "show";
}

function key(s: string): string {
  return String(s ?? "").normalize("NFKD").replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[\u0622\u0623\u0625]/g, "\u0627").toLowerCase().trim();
}

export function searchTemplates<T extends { id: string; name: string }>(items: T[], q: string): T[] {
  const k = key(q);
  if (!k) return items;
  return items.filter((t) => key(t.name).includes(k));
}

/** Move one item to a new index. Out of range indexes clamp. Returns a new array; unknown id returns the input order. */
export function moveItem<T extends { id: string }>(items: T[], id: string, toIndex: number): T[] {
  const from = items.findIndex((x) => x.id === id);
  if (from < 0) return items;
  const out = items.slice();
  const [it] = out.splice(from, 1);
  out.splice(Math.max(0, Math.min(out.length, toIndex)), 0, it);
  return out;
}
