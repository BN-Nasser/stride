/** Z38: list customization: emoji icon, color, background (mobile), per-device view settings. Pure. */
export interface ListStyle { emoji?: string; color?: string; background?: string }
export interface ListViewSettings { groupBy: "none" | "date" | "priority" | "tag"; sortBy: "manual" | "due" | "priority" | "title" | "created"; showCompleted: boolean; showDetails: boolean }
export const DEFAULT_LIST_VIEW: ListViewSettings = { groupBy: "none", sortBy: "manual", showCompleted: true, showDetails: true };
const HEX = /^#[0-9a-fA-F]{6}$/;
export const BACKGROUND_KEYS = ["none", "dusk", "forest", "sand", "slate", "rose"] as const;

/** Keep the first grapheme-ish emoji only (max 8 UTF-16 units, no letters/digits). */
export function normalizeEmoji(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const t = v.trim();
  if (!t || t.length > 8 || /[A-Za-z0-9\u0600-\u06FF]/.test(t)) return undefined;
  return t;
}
export function normalizeListStyle(raw: unknown): ListStyle {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const out: ListStyle = {};
  const e = normalizeEmoji(o.emoji); if (e) out.emoji = e;
  if (typeof o.color === "string" && HEX.test(o.color)) out.color = o.color.toLowerCase();
  if (typeof o.background === "string" && (BACKGROUND_KEYS as readonly string[]).includes(o.background) && o.background !== "none") out.background = o.background;
  return out;
}
export function normalizeListView(raw: unknown): ListViewSettings {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const pick = <T extends string>(v: unknown, ok: readonly T[], d: T): T => ((ok as readonly string[]).includes(v as string) ? (v as T) : d);
  return {
    groupBy: pick(o.groupBy, ["none", "date", "priority", "tag"] as const, "none"),
    sortBy: pick(o.sortBy, ["manual", "due", "priority", "title", "created"] as const, "manual"),
    showCompleted: typeof o.showCompleted === "boolean" ? o.showCompleted : true,
    showDetails: typeof o.showDetails === "boolean" ? o.showDetails : true,
  };
}
/** View settings are per device: key them by device-local storage, never sync them. */
export const LIST_VIEW_STORAGE_PREFIX = "stride_list_view_";
export function listViewKey(listId: string): string { return LIST_VIEW_STORAGE_PREFIX + listId; }
