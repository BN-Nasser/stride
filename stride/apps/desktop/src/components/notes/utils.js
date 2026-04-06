export function sanitizeHTML(html) {
  if (!html || typeof html !== "string") return html;
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");

  // Tags to KEEP as semantic (preserve the tag but strip styles)
  const SEMANTIC_TAGS = new Set([
    "P", "BR", "B", "STRONG", "I", "EM", "U", "S", "STRIKE", "DEL",
    "H1", "H2", "H3", "H4", "H5", "H6",
    "UL", "OL", "LI", "A", "BLOCKQUOTE", "TABLE", "THEAD", "TBODY",
    "TR", "TD", "TH", "IMG", "VIDEO", "HR", "SUP", "SUB",
    "CODE", "PRE", "MARK"
  ]);

  // Tags that cause issues or are non-semantic wrappers — unwrap them (keep text, remove the element)
  const UNWRAP_TAGS = new Set(["FONT", "ARTICLE", "SECTION", "MAIN", "HEADER", "FOOTER", "NAV", "ASIDE"]);

  const walk = (el) => {
    // Process children first (bottom-up so DOM removals don't skip siblings)
    const children = Array.from(el.childNodes);
    children.forEach(child => {
      if (child.nodeType === 1) walk(child);
    });

    if (el === doc.body) return;

    // Unwrap problematic tags — keep their text content
    if (UNWRAP_TAGS.has(el.tagName)) {
      while (el.firstChild) {
        el.parentNode.insertBefore(el.firstChild, el);
      }
      el.remove();
      return;
    }

    // For ALL elements: strip ALL inline styles
    el.removeAttribute("style");
    el.removeAttribute("class");
    el.removeAttribute("id");
    // Remove data-* attributes
    Array.from(el.attributes).forEach(attr => {
      if (attr.name.startsWith("data-")) el.removeAttribute(attr.name);
    });

    // Unwrap non-semantic containers (div, span without meaningful content)
    if (el.tagName === "SPAN" || el.tagName === "DIV") {
      // Keep divs that are inside meaningful structure
      if (el.tagName === "DIV" && el.querySelector("ul, ol, table, blockquote, h1, h2, h3, h4, h5, h6")) {
        return; // keep this div
      }
      // For DIV: convert to P if it has text content
      if (el.tagName === "DIV") {
        const p = doc.createElement("p");
        p.innerHTML = el.innerHTML;
        if (el.getAttribute("dir")) p.setAttribute("dir", el.getAttribute("dir"));
        el.replaceWith(p);
        return;
      }
      // For SPAN: just unwrap
      while (el.firstChild) {
        el.parentNode.insertBefore(el.firstChild, el);
      }
      el.remove();
      return;
    }

    // For Google Docs: <b> with font-weight normal
    if (el.tagName === "B" && el.textContent && !el.textContent.trim()) {
      el.remove();
    }
  };

  walk(doc.body);

  return doc.body.innerHTML;
}

export const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};
