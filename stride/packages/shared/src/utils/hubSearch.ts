/**
 * One search across tasks, notes, courses and journal. Pure ranking over lists the host passes in.
 * Arabic-friendly (uses links.searchKey). Result items match links.LinkTarget plus a snippet, so a result can be
 * turned into a link with formatLink. No storage, no network.
 */
import { LinkKind, searchKey } from "./links";

export interface HubItem { kind: LinkKind; id: string; title: string; body?: string; archived?: boolean }
export interface HubHit { kind: LinkKind; id: string; title: string; snippet: string; rank: number }
export interface HubOpts { limit?: number; perKind?: number; kinds?: LinkKind[]; includeArchived?: boolean }

const KIND_ORDER: Record<LinkKind, number> = { task: 0, note: 1, course: 2, journal: 3 };
const SNIPPET = 80;

function snippetAround(body: string, key: string): string {
  const flat = body.replace(/\s+/g, " ").trim();
  if (!flat) return "";
  const k = searchKey(flat);
  const at = k.indexOf(key);
  // searchKey can change length (NFKD, diacritics), so only trust the position when lengths match
  const pos = k.length === flat.length && at >= 0 ? at : 0;
  const start = Math.max(0, pos - 20);
  const cut = flat.slice(start, start + SNIPPET);
  return (start > 0 ? "..." : "") + cut + (start + SNIPPET < flat.length ? "..." : "");
}

export function searchHub(query: string, items: HubItem[], o: HubOpts = {}): HubHit[] {
  const q = searchKey(query);
  if (!q) return [];
  const limit = Math.max(1, Math.min(100, o.limit ?? 20));
  const perKind = Math.max(1, o.perKind ?? limit);
  const kinds = o.kinds && o.kinds.length ? new Set(o.kinds) : null;
  const ranked: { h: HubHit; i: number }[] = [];
  items.forEach((it, i) => {
    if (kinds && !kinds.has(it.kind)) return;
    if (it.archived && !o.includeArchived) return;
    const tk = searchKey(it.title);
    let r = -1;
    if (tk === q) r = 0;
    else if (tk.startsWith(q)) r = 1;
    else if (tk.split(" ").some((w) => w.startsWith(q))) r = 2;
    else if (tk.includes(q)) r = 3;
    let snippet = "";
    if (r < 0 && it.body) {
      const bk = searchKey(it.body);
      if (bk.includes(q)) { r = 4; snippet = snippetAround(it.body, q); }
    }
    if (r >= 0) ranked.push({ h: { kind: it.kind, id: it.id, title: it.title, snippet, rank: r }, i });
  });
  ranked.sort((a, b) => a.h.rank - b.h.rank || KIND_ORDER[a.h.kind] - KIND_ORDER[b.h.kind] || a.i - b.i);
  const counts: Record<string, number> = {};
  const out: HubHit[] = [];
  for (const { h } of ranked) {
    counts[h.kind] = (counts[h.kind] || 0) + 1;
    if (counts[h.kind] > perKind) continue;
    out.push(h);
    if (out.length >= limit) break;
  }
  return out;
}

/** Group hits by kind in a fixed order for a sectioned result list. Empty kinds are left out. */
export function groupHits(hits: HubHit[]): { kind: LinkKind; hits: HubHit[] }[] {
  const kinds = (Object.keys(KIND_ORDER) as LinkKind[]).sort((a, b) => KIND_ORDER[a] - KIND_ORDER[b]);
  return kinds.map((kind) => ({ kind, hits: hits.filter((h) => h.kind === kind) })).filter((g) => g.hits.length > 0);
}
