// Reading tab data: saved links in user sections. Every section owns its own
// To read / Done / Trash lists (never one mixed Done across sections); a new
// section gets them automatically because status lives on each link.
// Shape: { sections: [{id,name,color,createdAt}], links: [{id,url,sectionId,
// title,description,image,siteName,host,status:"toread"|"done",trashedAt,
// savedAt,doneAt,preview:"og"|"oembed"|"fallback"|"pending"}] }
// Synced as light text only (image is a URL, never a file) via the extras layer.

export const READING_DEFAULT = {
  sections: [
    { id: "reading_programming", name: "Programming", color: "#22c55e", createdAt: 0 },
    { id: "reading_english", name: "English", color: "#38bdf8", createdAt: 0 },
    { id: "reading_career", name: "Career", color: "#f59e0b", createdAt: 0 },
  ],
  links: [],
};

const SECTION_COLORS = ["#22c55e", "#38bdf8", "#f59e0b", "#a855f7", "#ec4899", "#14b8a6", "#f97316", "#84cc16"];
export const nextSectionColor = (count) => SECTION_COLORS[Math.abs(count) % SECTION_COLORS.length];

const str = (v, max = 500) => (typeof v === "string" ? v.slice(0, max) : "");
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

export function normalizeReading(raw) {
  const base = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const sections = (Array.isArray(base.sections) ? base.sections : [])
    .filter((s) => s && typeof s === "object" && s.id && str(s.name).trim())
    .map((s) => ({ id: String(s.id), name: str(s.name, 80).trim(), color: str(s.color, 16) || "#38bdf8", createdAt: num(s.createdAt) }));
  const seen = new Set();
  const links = (Array.isArray(base.links) ? base.links : [])
    .filter((l) => l && typeof l === "object" && l.id && str(l.url))
    .filter((l) => !seen.has(String(l.id)) && seen.add(String(l.id)))
    .map((l) => ({
      id: String(l.id),
      url: str(l.url, 2048),
      sectionId: sections.some((s) => s.id === l.sectionId) ? String(l.sectionId) : (sections[0]?.id || ""),
      title: str(l.title, 300),
      description: str(l.description, 600),
      image: str(l.image, 2048),
      siteName: str(l.siteName, 120),
      host: str(l.host, 120) || hostOf(l.url),
      status: l.status === "done" ? "done" : "toread",
      trashedAt: l.trashedAt ? num(l.trashedAt) : null,
      savedAt: num(l.savedAt),
      doneAt: l.doneAt ? num(l.doneAt) : null,
      preview: ["og", "oembed", "fallback", "pending"].includes(l.preview) ? l.preview : "fallback",
    }));
  return { sections: sections.length ? sections : READING_DEFAULT.sections, links };
}

export function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; }
}

export function normalizeUrl(raw) {
  const text = String(raw || "").trim();
  if (!text) return null;
  const withScheme = /^https?:\/\//i.test(text) ? text : `https://${text}`;
  try {
    const u = new URL(withScheme);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (!u.hostname.includes(".")) return null;
    return u.toString();
  } catch { return null; }
}

// Clean fallback when no preview can be fetched: site icon + domain + a title
// made from the URL path, never an empty card.
export function fallbackPreview(url) {
  const host = hostOf(url);
  let title = host;
  try {
    const u = new URL(url);
    const parts = u.pathname.split("/").filter(Boolean)
      .map((p) => decodeURIComponent(p).replace(/[-_]+/g, " ").replace(/\.(html?|php|aspx?)$/i, "")
        .replace(/\b(activity|status|watch|posts?|reel|videos?)\b/gi, " ")
        .replace(/\b\d{6,}\b/g, " ").replace(/\s+/g, " ").trim())
      .filter((p) => p.length > 2 && !/^\d+$/.test(p));
    const last = parts[parts.length - 1];
    if (last) title = last.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 120);
    if (host === "youtube.com" || host === "youtu.be") title = "YouTube video";
    if ((host === "x.com" || host === "twitter.com") && parts[0]) title = `Post by ${parts[0]}`;
    if (host === "facebook.com" && parts[0] && parts[0].length > 2) title = parts[0].replace(/\b\w/g, (c) => c.toUpperCase());
  } catch { /* keep host */ }
  return {
    title: title || url,
    description: "",
    image: host ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128` : "",
    siteName: host,
    host,
    preview: "fallback",
  };
}

const decodeEntities = (s) => String(s || "")
  .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&nbsp;/g, " ")
  .replace(/&#(\d+);/g, (_, n) => { try { return String.fromCodePoint(Number(n)); } catch { return ""; } })
  .replace(/\s+/g, " ").trim();

function metaContent(html, keys) {
  for (const key of keys) {
    const re = new RegExp(`<meta[^>]+(?:property|name)=["']${key.replace(/[:]/g, "\\:")}["'][^>]*>`, "i");
    const tag = html.match(re)?.[0];
    if (tag) {
      const c = tag.match(/content=["']([^"']*)["']/i)?.[1];
      if (c && decodeEntities(c)) return decodeEntities(c);
    }
    const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${key.replace(/[:]/g, "\\:")}["']`, "i");
    const c2 = html.match(re2)?.[1];
    if (c2 && decodeEntities(c2)) return decodeEntities(c2);
  }
  return "";
}

/** Parse OpenGraph / Twitter card / title from page HTML. Returns null when nothing usable. */
export function parseOpenGraph(html, pageUrl) {
  if (typeof html !== "string" || !html) return null;
  const head = html.slice(0, 300000);
  const title = metaContent(head, ["og:title", "twitter:title"]) ||
    decodeEntities(head.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] || "");
  const description = metaContent(head, ["og:description", "twitter:description", "description"]);
  let image = metaContent(head, ["og:image:secure_url", "og:image", "twitter:image", "twitter:image:src"]);
  if (image) { try { image = new URL(image, pageUrl).toString(); } catch { image = ""; } }
  const siteName = metaContent(head, ["og:site_name"]) || hostOf(pageUrl);
  // Login walls / bot checks / error pages carry junk titles; a clean fallback beats them.
  if (/^(error|attention required|just a moment|access denied|403|404|sign in|log ?in)\b/i.test(title) ||
      /login, sign in|sign in to|log in to (facebook|linkedin)/i.test(title)) return null;
  if (!title && !description && !image) return null;
  const fb = fallbackPreview(pageUrl);
  return {
    title: (title || fb.title).slice(0, 300),
    description: description.slice(0, 600),
    image: image || fb.image,
    siteName: siteName.slice(0, 120),
    host: hostOf(pageUrl),
    preview: "og",
  };
}

export function parseOembed(jsonText, pageUrl) {
  try {
    const j = JSON.parse(jsonText);
    if (!j || typeof j !== "object") return null;
    const fb = fallbackPreview(pageUrl);
    const author = str(j.author_name, 120);
    // X/Twitter oEmbed has no title; the post text lives in the embed HTML.
    const embedText = decodeEntities(str(j.html, 4000).replace(/<[^>]+>/g, " ").replace(/&mdash;.*$/, ""));
    const title = str(j.title, 300) || embedText.slice(0, 160) || fb.title;
    return {
      title,
      description: author ? `${author}` : "",
      image: str(j.thumbnail_url, 2048) || fb.image,
      siteName: str(j.provider_name, 120) || fb.siteName,
      host: hostOf(pageUrl),
      preview: "oembed",
    };
  } catch { return null; }
}

/** Per-section counts; every number equals its visible rows. */
export function sectionCounts(data, sectionId) {
  const links = (data?.links || []).filter((l) => l.sectionId === sectionId);
  return {
    toread: links.filter((l) => !l.trashedAt && l.status !== "done").length,
    done: links.filter((l) => !l.trashedAt && l.status === "done").length,
    trash: links.filter((l) => l.trashedAt).length,
  };
}

export function visibleLinks(data, sectionId, view, query) {
  const q = String(query || "").trim().toLowerCase();
  return (data?.links || [])
    .filter((l) => l.sectionId === sectionId)
    .filter((l) => view === "trash" ? !!l.trashedAt : !l.trashedAt && (view === "done" ? l.status === "done" : l.status !== "done"))
    .filter((l) => !q || `${l.title} ${l.description} ${l.host} ${l.url}`.toLowerCase().includes(q))
    .sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
}

/** First http(s) link inside shared text (share sheets send title + link). */
export function extractSharedUrl(text) {
  const m = String(text || "").match(/https?:\/\/[^\s<>"']+/i);
  if (!m) return null;
  return normalizeUrl(m[0].replace(/[),.;!?]+$/, ""));
}
