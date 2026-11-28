import JSZip from "jszip";
import { sanitizeNoteHtml } from "@/lib/noteSanitize";

/** Minimal, dependency-light HTML -> real .docx (OOXML) converter for note content.
 *  Handles paragraphs, headings, bold/italic/underline/strike, lists (as indented text bullets), blockquote, line breaks and
 *  Arabic/English runs with per-paragraph direction. Images, tables and attachments are NOT exported. */

const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
// XML 1.0 forbids most control characters; one of them makes Word report the file as corrupt.
const stripBad = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "");
const xmlEsc = (s: string) => stripBad(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function decode(s: string): string {
  return s
    .replace(/&nbsp;/g, "\u00a0")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_m, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_m, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&amp;/g, "&");
}

type Run = { text: string; b?: boolean; i?: boolean; u?: boolean; s?: boolean; size?: number; br?: boolean; color?: string };
type Para = { runs: Run[]; indent?: number; quote?: boolean; spaceAfter?: number };

/** Split text into Arabic / non-Arabic segments so Arabic gets complex-script (rtl) formatting. */
function segments(text: string): { t: string; ar: boolean }[] {
  const out: { t: string; ar: boolean }[] = [];
  let cur = "";
  let curAr = false;
  let started = false;
  for (const ch of text) {
    const neutral = /[\s\d.,;:!?()\-"'\u060c\u061b\u061f]/.test(ch);
    const kind: boolean = neutral && started ? curAr : ARABIC.test(ch);
    if (!started) {
      curAr = kind;
      started = true;
    }
    if (kind !== curAr) {
      out.push({ t: cur, ar: curAr });
      cur = "";
      curAr = kind;
    }
    cur += ch;
  }
  if (cur) out.push({ t: cur, ar: curAr });
  return out;
}

function runXml(r: Run): string {
  if (r.br) return "<w:r><w:br/></w:r>";
  return segments(r.text)
    .map((seg) => {
      const sz = r.size ? `<w:sz w:val="${r.size}"/><w:szCs w:val="${r.size}"/>` : "";
      const props =
        `<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Arial"/>` +
        (r.b ? "<w:b/><w:bCs/>" : "") +
        (r.i ? "<w:i/><w:iCs/>" : "") +
        (r.u ? '<w:u w:val="single"/>' : "") +
        (r.s ? "<w:strike/>" : "") +
        (r.color ? `<w:color w:val="${r.color}"/>` : "") +
        sz +
        (seg.ar ? "<w:rtl/>" : "");
      return `<w:r><w:rPr>${props}</w:rPr><w:t xml:space="preserve">${xmlEsc(seg.t)}</w:t></w:r>`;
    })
    .join("");
}

function paraXml(p: Para): string {
  const text = p.runs.map((r) => r.text).join("");
  // Direction from the first strong letter (Arabic vs Latin), like a bidi "auto" paragraph.
  const first = Array.from(text).find((c) => ARABIC.test(c) || /[A-Za-z]/.test(c));
  const rtl = !!first && ARABIC.test(first);
  const ppr =
    (rtl ? "<w:bidi/>" : "") +
    `<w:spacing w:after="${p.spaceAfter ?? 120}" w:line="300" w:lineRule="auto"/>` +
    (p.indent || p.quote
      ? `<w:ind ${rtl ? "w:right" : "w:left"}="${(p.indent || 0) * 360 + (p.quote ? 360 : 0)}"/>`
      : "") +
    (p.quote ? `<w:pBdr><w:${rtl ? "right" : "left"} w:val="single" w:sz="18" w:space="8" w:color="6366F1"/></w:pBdr>` : "");
  return `<w:p><w:pPr>${ppr}</w:pPr>${p.runs.map(runXml).join("")}</w:p>`;
}

export function htmlToParas(html: string): Para[] {
  const paras: Para[] = [];
  let cur: Run[] = [];
  const st = { b: 0, i: 0, u: 0, s: 0, quote: 0, head: 0 };
  const lists: { ordered: boolean; n: number }[] = [];
  let liPrefix: string | null = null;
  let inPre = 0;
  const flush = (force = false) => {
    if (cur.length || force) {
      paras.push({ runs: cur, indent: lists.length ? lists.length : 0, quote: st.quote > 0 });
    }
    cur = [];
  };
  const push = (text: string) => {
    if (!text) return;
    if (liPrefix) {
      cur.push({ text: liPrefix });
      liPrefix = null;
    }
    const size = st.head ? ({ 1: 40, 2: 34, 3: 30, 4: 28 } as Record<number, number>)[st.head] || 28 : undefined;
    cur.push({ text, b: st.b > 0 || st.head > 0, i: st.i > 0, u: st.u > 0, s: st.s > 0, size });
  };
  const tokens = sanitizeNoteHtml(html).match(/<\/?[a-zA-Z][^>]*>|<!--[\s\S]*?-->|[^<]+/g) || [];
  for (const tk of tokens) {
    if (tk.startsWith("<!--")) continue;
    if (tk[0] !== "<") {
      push(decode(inPre ? tk : tk.replace(/\s+/g, " ")));
      continue;
    }
    const m = /^<(\/?)([a-zA-Z0-9]+)/.exec(tk);
    if (!m) continue;
    const close = m[1] === "/";
    const tag = m[2].toLowerCase();
    const d = close ? -1 : 1;
    if (tag === "strong" || tag === "b") st.b = Math.max(0, st.b + d);
    else if (tag === "em" || tag === "i") st.i = Math.max(0, st.i + d);
    else if (tag === "u") st.u = Math.max(0, st.u + d);
    else if (tag === "s" || tag === "strike" || tag === "del") st.s = Math.max(0, st.s + d);
    else if (tag === "br") cur.push({ text: "", br: true });
    else if (/^h[1-6]$/.test(tag)) {
      flush();
      st.head = close ? 0 : Number(tag[1]);
    } else if (tag === "ul" || tag === "ol") {
      flush();
      if (close) lists.pop();
      else lists.push({ ordered: tag === "ol", n: 0 });
    } else if (tag === "li") {
      if (close) flush();
      else {
        flush();
        const l = lists[lists.length - 1];
        if (l) {
          l.n += 1;
          liPrefix = l.ordered ? `${l.n}. ` : "\u2022 ";
        }
      }
    } else if (tag === "blockquote") {
      flush();
      st.quote = Math.max(0, st.quote + d);
    } else if (tag === "pre") {
      flush();
      inPre = Math.max(0, inPre + d);
    } else if (tag === "p" || tag === "div") {
      if (close) flush(cur.length === 0 && tag === "p" && false);
      else flush();
    }
  }
  flush();
  return paras;
}

const CT = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`;
const RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
const DOC_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`;

export async function buildNoteDocx(title: string, html: string, type: "blob" | "base64"): Promise<Blob | string> {
  const paras: Para[] = [
    { runs: [{ text: title || "Untitled", b: true, size: 44 }], spaceAfter: 80 },
    { runs: [{ text: `Exported: ${new Date().toLocaleDateString()}`, size: 18, color: "64748B" }], spaceAfter: 240 },
    ...htmlToParas(html || ""),
    { runs: [{ text: "Exported from Stride Notes", size: 16, color: "94A3B8" }], spaceAfter: 0 },
  ];
  const body = paras.map(paraXml).join("");
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const zip = new JSZip();
  zip.file("[Content_Types].xml", CT);
  zip.file("_rels/.rels", RELS);
  zip.file("word/document.xml", document);
  zip.file("word/styles.xml", STYLES);
  zip.file("word/_rels/document.xml.rels", DOC_RELS);
  return zip.generateAsync({ type, mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", compression: "DEFLATE" }) as Promise<Blob | string>;
}
