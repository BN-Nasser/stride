/** Strip active content from note HTML before it is placed into a print document. Notes can arrive from cloud sync, so treat them as untrusted. */
export function sanitizeNoteHtml(html: string): string {
  let s = String(html || "");
  // Remove whole elements that can run code or load things.
  s = s.replace(/<(script|style|iframe|object|embed|link|meta|base|form|svg|math|template)\b[\s\S]*?<\/\1\s*>/gi, "");
  s = s.replace(/<\/?(script|style|iframe|object|embed|link|meta|base|form|svg|math|template)\b[^>]*>/gi, "");
  // Remove event-handler and style attributes (quoted or unquoted).
  s = s.replace(/\s(on[a-z]+|style|srcdoc|formaction)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  // Neutralise script-like URLs.
  s = s.replace(/\s(href|src|xlink:href)\s*=\s*("\s*(?:javascript|vbscript|data):[^"]*"|'\s*(?:javascript|vbscript|data):[^']*'|(?:javascript|vbscript|data):[^\s>]*)/gi, "");
  return s;
}
