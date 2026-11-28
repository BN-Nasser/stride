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
  return out;
}
