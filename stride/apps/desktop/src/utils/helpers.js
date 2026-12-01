export { toDateKey, reorderByIds, makeSubId, formatDisplayDate } from "@stride/shared";
export { handleMarkdownChecklistClick } from "@stride/shared";

// Relative-luminance check for 6-digit hex tokens (#rrggbb); used to pick
// color-scheme for native controls (date/time pickers, scrollbars).
export function isDarkHex(hex) {
  if (typeof hex !== "string" || !/^#[0-9a-fA-F]{6}$/.test(hex)) return true;
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b) < 0.35;
}
