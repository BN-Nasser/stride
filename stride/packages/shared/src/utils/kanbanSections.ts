/** Z41: kanban section colors, per-section edit and sort. Pure. */
export interface KanbanSection { id: string; name: string; color?: string; sort?: SectionSort }
export type SectionSort = "manual" | "due" | "priority" | "title";
export const SECTION_COLORS = ["#6c8cff", "#34c38f", "#f1b44c", "#f46a6a", "#a07cf0", "#4fb5c9", "#e08ac6", "#8b95a7"] as const;
const HEX = /^#[0-9a-fA-F]{6}$/;

export function normalizeSectionColor(c: unknown): string | undefined {
  return typeof c === "string" && HEX.test(c) ? c.toLowerCase() : undefined;
}
export function normalizeSections(raw: unknown): KanbanSection[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: KanbanSection[] = [];
  for (const r of raw) {
    if (!r || typeof r !== "object") continue;
    const o = r as Record<string, unknown>;
    const id = typeof o.id === "string" ? o.id : "";
    const name = typeof o.name === "string" ? o.name.trim() : "";
    if (!id || !name || seen.has(id)) continue;
    seen.add(id);
    const sort = ["manual", "due", "priority", "title"].includes(o.sort as string) ? (o.sort as SectionSort) : "manual";
    out.push({ id, name, color: normalizeSectionColor(o.color), sort });
  }
  return out;
}
export function renameSection(s: KanbanSection[], id: string, name: string): KanbanSection[] {
  const n = name.trim();
  if (!n) return s;
  return s.map((x) => (x.id === id ? { ...x, name: n } : x));
}
export function recolorSection(s: KanbanSection[], id: string, color: string | undefined): KanbanSection[] {
  const c = color === undefined ? undefined : normalizeSectionColor(color);
  if (color !== undefined && !c) return s;
  return s.map((x) => (x.id === id ? { ...x, color: c } : x));
}
export function setSectionSort(s: KanbanSection[], id: string, sort: SectionSort): KanbanSection[] {
  return s.map((x) => (x.id === id ? { ...x, sort } : x));
}
const PRI = ["low", "medium", "high", "urgent"];
/** Sort cards in one section. "manual" keeps the given order. Stable. */
export function sortSectionCards<T extends { title: string; dueDate?: string; priority?: string }>(cards: T[], sort: SectionSort): T[] {
  if (sort === "manual") return cards.slice();
  const key = (t: T): number | string =>
    sort === "due" ? t.dueDate || "9999-99-99" : sort === "priority" ? -PRI.indexOf(String(t.priority || "low")) : t.title.toLowerCase();
  return cards.map((t, i) => ({ t, i })).sort((a, b) => (key(a.t) < key(b.t) ? -1 : key(a.t) > key(b.t) ? 1 : a.i - b.i)).map((x) => x.t);
}
