import { Parser } from "htmlparser2";

/** Parser-based allowlist sanitizer for note HTML (notes can arrive from cloud sync, so they are untrusted).
 *  Re-serialises only known-safe tags and attributes with escaped text; everything else is dropped. Pure JS: same code on web and native. */

const TAGS = new Set([
  "p", "div", "span", "br", "hr", "h1", "h2", "h3", "h4", "h5", "h6", "strong", "b", "em", "i", "u", "s", "strike", "del", "ins",
  "sub", "sup", "ul", "ol", "li", "blockquote", "pre", "code", "a", "img", "table", "thead", "tbody", "tr", "td", "th", "caption",
]);
const VOID = new Set(["br", "hr", "img"]);
// Elements whose whole content must go, not just the tag.
const SKIP = new Set(["script", "style", "iframe", "frame", "frameset", "object", "embed", "applet", "svg", "math", "template", "noscript", "textarea", "title", "head", "select", "option", "button", "audio", "video", "canvas", "xmp", "plaintext", "noembed", "noframes"]);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const normUrl = (v: string) => v.replace(/[\u0000-\u0020\u007f-\u009f\u200b-\u200f\u2028\u2029\ufeff]/g, "");

function safeHref(v: string): string | null {
  const n = normUrl(v).toLowerCase();
  if (/^(https?:|mailto:|tel:)/.test(n)) return v.trim();
  if (n.startsWith("#")) return v.trim();
  return null;
}
function safeSrc(v: string): string | null {
  const n = normUrl(v).toLowerCase();
  if (/^https:\/\//.test(n)) return v.trim();
  if (/^data:image\/(png|jpe?g|gif|webp);base64,[a-z0-9+/=]*$/.test(n)) return normUrl(v);
  return null;
}

/** Quill 2 stores every list as <ol><li data-list="bullet|ordered|checked|unchecked" class="ql-indent-N"><span class="ql-ui"></span>..</li></ol>.
 *  Turn those flat runs into real nested ul/ol groups for export: bullet, checked and unchecked become ul (checked and unchecked get a
 *  ballot box character as text), ordered stays ol, nesting follows ql-indent-N, and the empty ql-ui span is dropped. Lists without
 *  data-list (Quill 1 notes) pass through untouched. Input is already sanitized output, so tags are well formed. */
const LIST_BLOCK = /<(ol|ul)((?:\s[^>]*)?)>((?:(?!<ol|<ul|<\/ol>|<\/ul>)[\s\S])*)<\/\1>/g;
const LI_ITEM = /<li((?:\s[^>]*)?)>([\s\S]*?)<\/li>/g;
function normalizeQuillLists(html: string): string {
  const out = html.replace(LIST_BLOCK, (whole, _tag: string, _attrs: string, inner: string) => {
    if (!/<li[^>]*\sdata-list="/.test(inner)) return whole;
    const items: { kind: string; level: number; cls: string; body: string }[] = [];
    for (const m of inner.matchAll(LI_ITEM)) {
      const attrs = m[1] || "";
      const kind = /\sdata-list="([a-z]+)"/.exec(attrs)?.[1] || "bullet";
      const indent = /\bql-indent-(\d)\b/.exec(attrs)?.[1];
      const cls = (/\sclass="([^"]*)"/.exec(attrs)?.[1] || "").split(/\s+/).filter((c) => c && !/^ql-indent-\d$/.test(c)).join(" ");
      const mark = kind === "checked" ? "\u2611 " : kind === "unchecked" ? "\u2610 " : "";
      items.push({ kind, level: indent ? Number(indent) : 0, cls, body: mark + m[2].replace(/<span class="ql-ui"><\/span>/g, "") });
    }
    if (!items.length) return whole;
    let res = "";
    const stack: { tag: string; liOpen: boolean }[] = [];
    const closeTop = () => {
      const top = stack.pop()!;
      if (top.liOpen) res += "</li>";
      res += `</${top.tag}>`;
    };
    for (const it of items) {
      const tag = it.kind === "ordered" ? "ol" : "ul";
      while (stack.length > it.level + 1) closeTop();
      if (stack.length === it.level + 1 && stack[it.level].tag !== tag) closeTop();
      while (stack.length < it.level + 1) {
        const parent = stack[stack.length - 1];
        if (parent && !parent.liOpen) { res += "<li>"; parent.liOpen = true; }
        stack.push({ tag, liOpen: false });
        res += `<${tag}>`;
      }
      const top = stack[stack.length - 1];
      if (top.liOpen) res += "</li>";
      res += `<li${it.cls ? ` class="${it.cls}"` : ""}>${it.body}`;
      top.liOpen = true;
    }
    while (stack.length) closeTop();
    return res;
  });
  return out.replace(/<span class="ql-ui"><\/span>/g, "").replace(/\sdata-list="[a-z]+"/g, "");
}

export function sanitizeNoteHtml(html: string): string {
  let out = "";
  const stack: (string | null)[] = [];
  let skip = 0;
  const parser = new Parser(
    {
      onopentag(name, attrs) {
        const tag = name.toLowerCase();
        if (skip > 0 || SKIP.has(tag)) {
          if (!VOID.has(tag)) {
            skip += 1;
            stack.push("skip");
          }
          return;
        }
        if (!TAGS.has(tag)) {
          stack.push(null); // drop the tag, keep its children
          return;
        }
        let a = "";
        for (const [k0, v] of Object.entries(attrs)) {
          const k = k0.toLowerCase();
          if (tag === "a" && k === "href") {
            const h = safeHref(v);
            if (h) a += ` href="${esc(h)}" rel="noopener noreferrer"`;
          } else if (tag === "img" && k === "src") {
            const s = safeSrc(v);
            if (s) a += ` src="${esc(s)}"`;
          } else if (tag === "img" && k === "alt") a += ` alt="${esc(v)}"`;
          else if ((tag === "td" || tag === "th") && (k === "colspan" || k === "rowspan") && /^\d{1,2}$/.test(v)) a += ` ${k}="${v}"`;
          else if (tag === "li" && k === "data-list" && /^(bullet|ordered|checked|unchecked)$/.test(v)) a += ` data-list="${v}"`;
          else if (k === "dir" && /^(ltr|rtl|auto)$/i.test(v)) a += ` dir="${v.toLowerCase()}"`;
          else if (k === "class") {
            const c = v.split(/\s+/).filter((x) => /^ql-[a-z0-9-]+$/.test(x));
            if (c.length) a += ` class="${c.join(" ")}"`;
          }
        }
        out += `<${tag}${a}>`;
        if (VOID.has(tag)) return;
        stack.push(tag);
      },
      ontext(t) {
        if (skip === 0) out += esc(t);
      },
      onclosetag(name) {
        const tag = name.toLowerCase();
        if (VOID.has(tag) && !SKIP.has(tag)) return;
        const top = stack.pop();
        if (top === "skip") skip -= 1;
        else if (top) out += `</${top}>`;
      },
    },
    { decodeEntities: true, lowerCaseTags: true, lowerCaseAttributeNames: true }
  );
  parser.write(String(html || ""));
  parser.end();
  while (stack.length) {
    const top = stack.pop();
    if (top === "skip") skip -= 1;
    else if (top) out += `</${top}>`;
  }
  return normalizeQuillLists(out);
}
