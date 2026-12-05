/** Boundary colour for a control or card edge: the given border colour, moved toward the theme text colour in small steps
 *  until it reaches `min` contrast (default 3:1, the non-text minimum) against the surface it sits on. Pure.
 *  Colours that are not 6-digit hex are returned unchanged. */
const toRgb = (h: string): number[] | null => {
  const m = /^#([0-9a-f]{6})/i.exec(String(h || ""));
  return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null;
};
const toHex = (c: number[]): string => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const lum = (c: number[]): number => {
  const [r, g, b] = c.map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export function contrastRatio(a: number[], b: number[]): number {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
export function edgeColor(border: string, text: string, surface: string, min = 3): string {
  const f = toRgb(border), t = toRgb(text), s = toRgb(surface);
  if (!f || !t || !s) return border;
  let c = f;
  for (let i = 0; i < 50 && contrastRatio(c, s) < min; i++) c = c.map((v, k) => v * 0.97 + t[k] * 0.03);
  return toHex(c);
}
