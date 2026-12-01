/** O05: nested tags, colors, pinned order, quick create from "#a/b". Pure model; storage decision on the line. */

export interface TagDef { id: string; name: string; color: string | null; pinned: boolean; pinOrder?: number }

export const TAG_COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'gray'] as const;
export type TagColor = (typeof TAG_COLORS)[number];

export function normalizeTagName(name: string): string {
  return name.trim().replace(/^#+/, '').replace(/\s+/g, '-').toLowerCase().slice(0, 64);
}
export const isValidTagName = (name: string): boolean => /^[\p{L}\p{N}][\p{L}\p{N}\-_\/]*$/u.test(name) && !name.includes('//') && !name.endsWith('/');

/** Parent chain of a nested tag: "a/b/c" -> ["a", "a/b"]. */
export function tagAncestors(name: string): string[] {
  const parts = name.split('/');
  return parts.slice(0, -1).map((_, i) => parts.slice(0, i + 1).join('/'));
}
export const isDescendant = (tag: string, ancestor: string): boolean => tag === ancestor || tag.startsWith(ancestor + '/');

/** Parse "#tag" or "#a/b" from free text; returns cleaned text and tags (created chain included). */
export function extractTags(text: string): { text: string; tags: string[] } {
  const tags: string[] = [];
  const cleaned = text.replace(/#([\p{L}\p{N}][\p{L}\p{N}\-_\/]*)/gu, (_, t) => { tags.push(normalizeTagName(t)); return ''; }).replace(/\s{2,}/g, ' ').trim();
  const withAncestors = [...new Set(tags.flatMap((t) => [...tagAncestors(t), t]))];
  return { text: cleaned, tags: withAncestors };
}

export function normalizeTagDef(v: unknown): TagDef | null {
  const o = (v && typeof v === 'object' ? v : null) as Record<string, unknown> | null;
  if (!o || typeof o.name !== 'string') return null;
  const name = normalizeTagName(o.name);
  if (!isValidTagName(name)) return null;
  const pinOrder = typeof o.pinOrder === 'number' && Number.isFinite(o.pinOrder) && o.pinOrder >= 0 ? Math.floor(o.pinOrder) : 0;
  return { id: typeof o.id === 'string' && o.id ? o.id : name, name, color: TAG_COLORS.includes(o.color as TagColor) ? (o.color as TagColor) : null, pinned: o.pinned === true, pinOrder };
}

/** Display order: pinned first (user order), then a stable name order with ancestors before descendants. */
export function sortTags(tags: TagDef[]): TagDef[] {
  const pinned = tags.filter((t) => t.pinned).sort((a, b) => ((a.pinOrder ?? 0) - (b.pinOrder ?? 0)) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const rest = tags.filter((t) => !t.pinned).sort((a, b) => a.name.localeCompare(b.name));
  return [...pinned, ...rest];
}

