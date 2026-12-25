// Shared stroke model helpers for the note canvas (DrawingCanvas) and for
// PDF / Word export, so a drawing saved in a note renders identically everywhere.
// Stroke shape (backward compatible with the original canvas):
// { id, tool, color, width, points?, start?, end?, dx, dy,
//   fill?, fillOpacity?, dash?: 'solid'|'dashed'|'dotted', opacity?, rough?,
//   text?, fontSize? }   tool: pen|highlighter|line|arrow|doubleArrow|rect|
//   circle|diamond|triangle|text

export const escapeHtml = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const freehandPath = (pts) => {
  if (!pts || !pts.length) return "";
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` Q ${pts[i - 1].x} ${pts[i - 1].y} ${(pts[i - 1].x + pts[i].x) / 2} ${(pts[i - 1].y + pts[i].y) / 2}`;
  }
  if (pts.length === 1) d += ` L ${pts[0].x + 0.01} ${pts[0].y}`;
  return d;
};

export const textLines = (s) => String(s.text || "").split("\n");
export const textBox = (s) => {
  const fs = s.fontSize || 24;
  const lines = textLines(s);
  const w = Math.max(24, ...lines.map((l) => l.length * fs * 0.58));
  return { w, h: Math.max(fs * 1.3, lines.length * fs * 1.3) };
};

export const strokeBounds = (s) => {
  if (!s) return { x: 0, y: 0, w: 0, h: 0 };
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const p = (x, y) => { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); };
  if ((s.tool === "pen" || s.tool === "highlighter") && s.points?.length) s.points.forEach((pt) => p(pt.x, pt.y));
  else if (s.tool === "text" && s.start) { const b = textBox(s); p(s.start.x, s.start.y); p(s.start.x + b.w, s.start.y + b.h); }
  else if (s.start && s.end) { p(s.start.x, s.start.y); p(s.end.x, s.end.y); }
  else return { x: 0, y: 0, w: 0, h: 0 };
  const pad = Math.max(4, (s.width || 3) + 2);
  return { x: minX - pad, y: minY - pad, w: maxX - minX + pad * 2, h: maxY - minY + pad * 2 };
};

export const dashArray = (s) => {
  const w = s.width || 3;
  if (s.dash === "dashed") return `${w * 4} ${w * 3}`;
  if (s.dash === "dotted") return `0.1 ${w * 2.6}`;
  return undefined;
};

const arrowHead = (from, to, w) => {
  const ang = Math.atan2(to.y - from.y, to.x - from.x);
  const hs = 13 + w * 2;
  return `M ${to.x} ${to.y} L ${to.x - hs * Math.cos(ang - 0.45)} ${to.y - hs * Math.sin(ang - 0.45)} M ${to.x} ${to.y} L ${to.x - hs * Math.cos(ang + 0.45)} ${to.y - hs * Math.sin(ang + 0.45)}`;
};

export const shapePoints = (s) => {
  const x = Math.min(s.start.x, s.end.x), y = Math.min(s.start.y, s.end.y);
  const w = Math.abs(s.start.x - s.end.x), h = Math.abs(s.start.y - s.end.y);
  if (s.tool === "diamond") return `${x + w / 2},${y} ${x + w},${y + h / 2} ${x + w / 2},${y + h} ${x},${y + h / 2}`;
  if (s.tool === "triangle") return `${x + w / 2},${y} ${x + w},${y + h} ${x},${y + h}`;
  return "";
};

/** One stroke -> SVG markup string (used by export; canvas renders the same shapes in JSX). */
export const strokeToSvg = (s) => {
  const c = escapeHtml(s.color || "#ef4444");
  const w = s.tool === "highlighter" ? (s.width || 3) * 4 : s.width || 3;
  const op = (s.tool === "highlighter" ? 0.35 : 1) * (s.opacity ?? 1);
  const dash = dashArray(s);
  const common = `stroke="${c}" stroke-width="${w}" opacity="${op}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ""}`;
  const fill = s.fill && s.fill !== "none" ? `fill="${escapeHtml(s.fill)}" fill-opacity="${s.fillOpacity ?? 0.35}"` : `fill="none"`;
  const t = `transform="translate(${s.dx || 0} ${s.dy || 0})"`;
  let inner = "";
  if (s.tool === "pen" || s.tool === "highlighter") inner = `<path d="${freehandPath(s.points)}" fill="none" ${common}/>`;
  else if (s.tool === "line") inner = `<line x1="${s.start.x}" y1="${s.start.y}" x2="${s.end.x}" y2="${s.end.y}" ${common}/>`;
  else if (s.tool === "arrow" || s.tool === "doubleArrow") {
    inner = `<g fill="none" ${common}><line x1="${s.start.x}" y1="${s.start.y}" x2="${s.end.x}" y2="${s.end.y}"/><path d="${arrowHead(s.start, s.end, w)}"/>${s.tool === "doubleArrow" ? `<path d="${arrowHead(s.end, s.start, w)}"/>` : ""}</g>`;
  } else if (s.tool === "rect") {
    const x = Math.min(s.start.x, s.end.x), y = Math.min(s.start.y, s.end.y);
    inner = `<rect x="${x}" y="${y}" width="${Math.abs(s.start.x - s.end.x)}" height="${Math.abs(s.start.y - s.end.y)}" rx="${Math.min(14, w * 2)}" ${fill} ${common}/>`;
  } else if (s.tool === "circle") {
    inner = `<ellipse cx="${(s.start.x + s.end.x) / 2}" cy="${(s.start.y + s.end.y) / 2}" rx="${Math.max(1, Math.abs(s.start.x - s.end.x) / 2)}" ry="${Math.max(1, Math.abs(s.start.y - s.end.y) / 2)}" ${fill} ${common}/>`;
  } else if (s.tool === "diamond" || s.tool === "triangle") {
    inner = `<polygon points="${shapePoints(s)}" ${fill} ${common}/>`;
  } else if (s.tool === "text") {
    const fs = s.fontSize || 24;
    const rtl = /[\u0600-\u06FF]/.test(s.text || "");
    inner = textLines(s).map((l, i) =>
      `<text x="${s.start.x}" y="${s.start.y + fs * 1.05 + i * fs * 1.3}" font-size="${fs}" font-family="Cairo, Tahoma, Arial, sans-serif" font-weight="600" fill="${c}" opacity="${op}"${rtl ? ` direction="rtl" text-anchor="end"` : ""}>${escapeHtml(l)}</text>`
    ).join("");
    // RTL text is anchored at the right edge of its box in the canvas too.
    if (rtl) inner = `<g transform="translate(${textBox(s).w} 0)">${inner}</g>`;
  }
  return inner ? `<g ${t}>${inner}</g>` : "";
};

/** Whole drawing -> standalone <svg> sized to its content. Empty string when no strokes. */
export const drawingToSvg = (strokes, { background = null, maxWidth = 680, maxHeight = 560 } = {}) => {
  const list = (strokes || []).filter(Boolean);
  if (!list.length) return "";
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  list.forEach((s) => {
    const b = strokeBounds(s);
    minX = Math.min(minX, b.x + (s.dx || 0)); minY = Math.min(minY, b.y + (s.dy || 0));
    maxX = Math.max(maxX, b.x + b.w + (s.dx || 0)); maxY = Math.max(maxY, b.y + b.h + (s.dy || 0));
  });
  const pad = 16;
  const w = Math.max(40, maxX - minX + pad * 2), h = Math.max(40, maxY - minY + pad * 2);
  const scale = Math.min(1, maxWidth / w, maxHeight / h);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX - pad} ${minY - pad} ${w} ${h}" width="${Math.round(w * scale)}" height="${Math.round(h * scale)}" role="img" aria-label="Note drawing">${background ? `<rect x="${minX - pad}" y="${minY - pad}" width="${w}" height="${h}" fill="${escapeHtml(background)}"/>` : ""}${list.map(strokeToSvg).join("")}</svg>`;
};

/** Drawing -> PNG data URL (Word .doc does not render inline SVG reliably). Browser only. */
export const drawingToPngDataUrl = (strokes, { background = "#ffffff" } = {}) =>
  new Promise((resolve) => {
    const svg = drawingToSvg(strokes, { background, maxWidth: 1000, maxHeight: 760 });
    if (!svg) return resolve("");
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = img.width * 2; c.height = img.height * 2;
        const ctx = c.getContext("2d");
        ctx.fillStyle = background; ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/png"));
      } catch { resolve(""); }
    };
    img.onerror = () => resolve("");
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  });
