/**
 * P01: command palette action filtering. Pure: no I/O, no clock.
 * The palette shows app actions (navigation, create, toggles); this module only ranks them
 * against a query. Arabic queries match with alef/hamza and teh-marbuta folding so
 * "مهام" finds "المهام" style labels; tatweel is stripped.
 */

export interface PaletteAction {
  id: string;
  /** Display label in the active language. */
  label: string;
  /** Extra match terms (other language, synonyms). */
  keywords?: string[];
  /** Small right-side hint, e.g. a shortcut. */
  hint?: string;
  /** Group heading, e.g. "Go to" / "Create". */
  group: string;
}

/** Length-agnostic fold for matching only: lowercase, strip tatweel, unify alef/hamza and teh-marbuta. */
export function foldQuery(s: string): string {
  return String(s ?? "")
    .toLowerCase()
    .replace(/ـ/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/[ىي]/g, "ي")
    .replace(/\s+/g, " ")
    .trim();
}

function rank(action: PaletteAction, q: string): number {
  const label = foldQuery(action.label);
  if (!q) return 1;
  if (label === q) return 100;
  if (label.startsWith(q)) return 80;
  if (label.includes(q)) return 60;
  const words = label.split(" ");
  if (words.some((w) => w.startsWith(q))) return 50;
  for (const k of action.keywords ?? []) {
    const kk = foldQuery(k);
    if (kk === q) return 45;
    if (kk.startsWith(q)) return 35;
    if (kk.includes(q)) return 25;
  }
  return 0;
}

export interface ScoredAction {
  action: PaletteAction;
  score: number;
}

/**
 * Rank actions against a query, best first. Empty query returns the actions in
 * their original order (stable), capped at limit. Non-matching actions drop out.
 */
export function filterPaletteActions(actions: PaletteAction[], query: string, limit = 9): ScoredAction[] {
  const q = foldQuery(query);
  const scored: ScoredAction[] = [];
  for (const a of actions) {
    const s = q ? rank(a, q) : 1;
    if (s > 0) scored.push({ action: a, score: s });
  }
  // ties keep the caller's original order (stable)
  if (q) scored.sort((x, y) => y.score - x.score || actions.indexOf(x.action) - actions.indexOf(y.action));
  return scored.slice(0, Math.max(1, limit));
}
