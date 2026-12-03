/**
 * Add bar and toolbar customization: choose which buttons show and in what order, the input box style,
 * and what Enter and Shift+Enter do. Pure model over string ids, so it works for any bar. Nothing is stored here.
 */
export interface BarItem { id: string; on: boolean }

/** Keep known ids once, in the saved order, then append any known id that is missing (turned on). Unknown ids are dropped. */
export function normalizeBarItems(raw: unknown, known: readonly string[]): BarItem[] {
  const out: BarItem[] = [];
  const seen = new Set<string>();
  if (Array.isArray(raw)) {
    for (const e of raw) {
      const id = typeof e === "string" ? e : e && typeof (e as { id?: unknown }).id === "string" ? (e as { id: string }).id : "";
      if (!id || !known.includes(id) || seen.has(id)) continue;
      seen.add(id);
      out.push({ id, on: typeof e === "object" && e !== null ? (e as { on?: unknown }).on !== false : true });
    }
  }
  for (const id of known) if (!seen.has(id)) out.push({ id, on: true });
  return out;
}

export function toggleBarItem(items: BarItem[], id: string, on: boolean, fixed: readonly string[] = []): BarItem[] {
  if (!on && fixed.includes(id)) return items;
  return items.map((i) => (i.id === id ? { ...i, on } : i));
}

/** Move one item to a new index (clamped). */
export function moveBarItem(items: BarItem[], id: string, toIndex: number): BarItem[] {
  const from = items.findIndex((i) => i.id === id);
  if (from < 0) return items;
  const to = Math.max(0, Math.min(items.length - 1, Math.floor(Number(toIndex) || 0)));
  if (to === from) return items;
  const out = [...items];
  const [it] = out.splice(from, 1);
  out.splice(to, 0, it);
  return out;
}

export const visibleBarIds = (items: BarItem[]): string[] => items.filter((i) => i.on).map((i) => i.id);

export const INPUT_STYLES = ["single", "multi", "card"] as const;
export type InputStyle = (typeof INPUT_STYLES)[number];
export type EnterMode = "enter-adds" | "enter-newline";
export interface AddBarStyle { input: InputStyle; enterMode: EnterMode; rows: number }
export const DEFAULT_ADD_BAR_STYLE: AddBarStyle = { input: "single", enterMode: "enter-adds", rows: 3 };

export function normalizeAddBarStyle(raw: unknown): AddBarStyle {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_ADD_BAR_STYLE;
  const rows = Math.floor(Number(o.rows));
  return {
    input: (INPUT_STYLES as readonly unknown[]).includes(o.input) ? (o.input as InputStyle) : d.input,
    enterMode: o.enterMode === "enter-newline" ? "enter-newline" : d.enterMode,
    rows: Number.isFinite(rows) ? Math.max(2, Math.min(8, rows)) : d.rows,
  };
}

export type EnterAction = "add" | "newline" | "description" | "ignore";
/**
 * What a key press in the add bar does. Enter adds the task (or inserts a new line in enter-newline mode);
 * Shift+Enter moves to the description (or adds the task in enter-newline mode). Enter while an IME is composing is ignored.
 */
export function enterAction(e: { key: string; shiftKey?: boolean; composing?: boolean }, style: AddBarStyle, hasText: boolean): EnterAction {
  if (e.key !== "Enter" || e.composing) return "ignore";
  if (style.enterMode === "enter-newline") return e.shiftKey ? (hasText ? "add" : "ignore") : "newline";
  if (e.shiftKey) return "description";
  return hasText ? "add" : "ignore";
}

/** A template trigger such as "/weekly report": returns the template whose name starts with the text after "/", shortest match first. */
export function matchTemplateTrigger<T extends { id: string; name: string }>(input: string, templates: T[]): T[] {
  const m = /^\/(\S.*)?$/.exec(String(input || "").replace(/^\s+/, ""));
  if (!m) return [];
  const q = (m[1] || "").trim().toLowerCase();
  return (templates || []).filter((t) => String(t.name || "").toLowerCase().startsWith(q)).sort((a, b) => a.name.length - b.name.length || (a.name < b.name ? -1 : 1));
}
