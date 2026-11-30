/** Mobile editor toolbar layout (pure). Decides which tool ids fit the visible row and which move to the
 *  overflow menu, given the measured width. Item identity and order come from Z14 editorToolbar.ts
 *  (TOOLBAR_ROWS / toolbarRows); this module only does the fit math, so it works with any ToolId list. */
import { type ToolId } from './editorToolbar';

export const TOOLBAR_ITEM_WIDTH = 44;   // ASSUMED default tap-target width in px
export const TOOLBAR_GAP = 8;           // ASSUMED default gap in px
export const OVERFLOW_BUTTON_WIDTH = 44; // ASSUMED width of the "..." overflow button

export interface ToolbarLayoutOptions {
  availableWidth: number;              // px available for the row (already minus outer padding)
  itemWidth?: number;                  // uniform item width, default TOOLBAR_ITEM_WIDTH
  itemWidths?: Partial<Record<ToolId, number>>; // per-item overrides
  gap?: number;                        // default TOOLBAR_GAP
  overflowWidth?: number;              // default OVERFLOW_BUTTON_WIDTH
  /** Force at least this many leading items to stay visible even when they do not fit. Default 0. */
  minVisible?: number;
}
export interface ToolbarLayout { visible: ToolId[]; overflow: ToolId[]; usedWidth: number }

const num = (v: unknown, d: number) => (typeof v === 'number' && isFinite(v) ? v : d);

/** Greedy first-fit that keeps the item order stable. The overflow button width is reserved only when
 *  something actually overflows. NaN/negative widths are sanitized; a non-positive available width puts
 *  everything (beyond minVisible) into overflow. */
export function layoutToolbar(items: readonly ToolId[], opts: ToolbarLayoutOptions): ToolbarLayout {
  const gap = Math.max(0, num(opts.gap, TOOLBAR_GAP));
  const itemW = Math.max(1, num(opts.itemWidth, TOOLBAR_ITEM_WIDTH));
  const overW = Math.max(0, num(opts.overflowWidth, OVERFLOW_BUTTON_WIDTH));
  const avail = Math.max(0, num(opts.availableWidth, 0));
  const minVisible = Math.max(0, Math.min(items.length, Math.floor(num(opts.minVisible, 0))));
  const widthOf = (id: ToolId) => Math.max(1, num(opts.itemWidths?.[id], itemW));
  const span = (n: number) => (n <= 0 ? 0 : items.slice(0, n).reduce((a, id) => a + widthOf(id), 0) + gap * (n - 1));
  if (span(items.length) <= avail) return { visible: [...items], overflow: [], usedWidth: span(items.length) };
  // Overflow needed: reserve the overflow button plus the gap in front of it.
  const budget = Math.max(0, avail - overW - gap);
  let n = 0;
  while (n < items.length && span(n + 1) <= budget) n++;
  n = Math.max(n, minVisible);
  return { visible: items.slice(0, n), overflow: items.slice(n), usedWidth: span(n) + (n < items.length ? gap + overW : 0) };
}

/** Apply layoutToolbar to each row of a toolbarRows() result. */
export function layoutToolbarRows(rows: readonly (readonly ToolId[])[], opts: ToolbarLayoutOptions): ToolbarLayout[] {
  return rows.map((r) => layoutToolbar(r, opts));
}
