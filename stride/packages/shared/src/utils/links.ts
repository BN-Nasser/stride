/**
 * Z18: links between tasks, notes, courses and journal days.
 * Pure logic. No stored data contract: a link is a string, so nothing here changes sync or backups.
 */
export type LinkKind = "task" | "note" | "course" | "journal";
export interface StrideLink {
  kind: LinkKind;
  id: string;
}
export interface LinkTarget {
  kind: LinkKind;
  id: string;
  title: string;
}

const KINDS: LinkKind[] = ["task", "note", "course", "journal"];
const ID_RE = /^[A-Za-z0-9_\-:.]{1,128}$/;

export function formatLink(kind: LinkKind, id: string): string {
  if (!KINDS.includes(kind) || !ID_RE.test(id)) throw new Error("Invalid link target");
  return `stride://${kind}/${id}`;
}

export function parseLink(value: string): StrideLink | null {
  if (typeof value !== "string" || value.length > 200) return null;
  const m = /^stride:\/\/(task|note|course|journal)\/([A-Za-z0-9_\-:.]{1,128})$/.exec(value.trim());
  if (!m) return null;
  return { kind: m[1] as LinkKind, id: m[2] };
}

/** Arabic-friendly search key: lower case, no diacritics or tatweel, alef and ya variants merged. */
export function searchKey(s: string): string {
  return String(s ?? "")
    .normalize("NFKD")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[\u0622\u0623\u0625]/g, "\u0627")
    .replace(/\u0649/g, "\u064A")
    .replace(/\u0629/g, "\u0647")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Ranked search for the "[[" picker: exact, then prefix, then word prefix, then substring. Stable order inside a rank. */
export function searchTargets(query: string, items: LinkTarget[], limit = 8): LinkTarget[] {
  const q = searchKey(query);
  const ranked: { t: LinkTarget; r: number; i: number }[] = [];
  items.forEach((t, i) => {
    const k = searchKey(t.title);
    let r = -1;
    if (!q) r = 4;
    else if (k === q) r = 0;
    else if (k.startsWith(q)) r = 1;
    else if (k.split(" ").some((w) => w.startsWith(q))) r = 2;
    else if (k.includes(q)) r = 3;
    if (r >= 0) ranked.push({ t, r, i });
  });
  ranked.sort((a, b) => a.r - b.r || a.i - b.i);
  return ranked.slice(0, Math.max(0, limit)).map((x) => x.t);
}

/** Detects an open "[[query" immediately before the caret. Returns where to replace and the text typed so far. */
export function findLinkTrigger(text: string, caret: number): { start: number; query: string } | null {
  if (typeof text !== "string" || caret < 2 || caret > text.length) return null;
  const before = text.slice(0, caret);
  const start = before.lastIndexOf("[[");
  if (start < 0) return null;
  const query = before.slice(start + 2);
  if (query.includes("]") || query.includes("\n") || query.length > 80) return null;
  return { start, query };
}

/** Replaces the open trigger with a stored token: [[Title|stride://kind/id]]. */
export function applyLinkPick(text: string, trigger: { start: number }, caret: number, target: LinkTarget): { text: string; caret: number } {
  const safeTitle = target.title.replace(/[\[\]|\n]/g, " ").trim();
  const token = `[[${safeTitle}|${formatLink(target.kind, target.id)}]]`;
  const next = text.slice(0, trigger.start) + token + text.slice(caret);
  return { text: next, caret: trigger.start + token.length };
}

export interface LinkSpan {
  start: number;
  end: number;
  title: string;
  link: StrideLink;
}

/** All stored link tokens in a text, in order. Tokens with an invalid link are skipped. */
export function extractLinks(text: string): LinkSpan[] {
  const out: LinkSpan[] = [];
  if (typeof text !== "string") return out;
  const re = /\[\[([^\]|\n]{0,200})\|(stride:\/\/[^\]\n]{1,200})\]\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const link = parseLink(m[2]);
    if (link) out.push({ start: m.index, end: m.index + m[0].length, title: m[1].trim(), link });
  }
  return out;
}

/** Backlinks: which items mention a target. `texts` maps an item to its text (note body, task note). */
export function backlinksTo(target: StrideLink, texts: { kind: LinkKind; id: string; text: string }[]): { kind: LinkKind; id: string }[] {
  return texts
    .filter((t) => !(t.kind === target.kind && t.id === target.id))
    .filter((t) => extractLinks(t.text).some((l) => l.link.kind === target.kind && l.link.id === target.id))
    .map((t) => ({ kind: t.kind, id: t.id }));
}

/** Titles shown for a link: the live title if the target exists, else the stored title, flagged missing. */
export function resolveLink(link: StrideLink, storedTitle: string, index: Map<string, string>): { title: string; missing: boolean } {
  const live = index.get(`${link.kind}:${link.id}`);
  return live !== undefined ? { title: live, missing: false } : { title: storedTitle, missing: true };
}
