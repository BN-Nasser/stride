// Advanced canvas stroke model + cover templates + page-number print options.
// Run: node --test tests/desktop/noteExportCanvas.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const D = await import("../../apps/desktop/src/utils/drawingSvg.js");
const X = await import("../../apps/desktop/src/utils/exportTemplates.js");
const P = await import("../../apps/desktop/src/utils/pdfSettingsDefaults.js");
const { buildPrintOptions } = createRequire(import.meta.url)("../../apps/desktop/electron/pdfPrint.cjs");

const strokes = [
  { id: "1", tool: "pen", color: "#ef4444", width: 3, points: [{ x: 0, y: 0 }, { x: 50, y: 40 }], dx: 0, dy: 0 },
  { id: "2", tool: "rect", color: "#3b82f6", fill: "#3b82f6", fillOpacity: .3, dash: "dashed", width: 4, start: { x: 10, y: 60 }, end: { x: 160, y: 140 }, dx: 5, dy: 5 },
  { id: "3", tool: "diamond", color: "#22c55e", width: 3, start: { x: 200, y: 60 }, end: { x: 300, y: 140 } },
  { id: "4", tool: "triangle", color: "#eab308", width: 3, start: { x: 320, y: 60 }, end: { x: 420, y: 140 } },
  { id: "5", tool: "doubleArrow", color: "#111827", width: 3, start: { x: 10, y: 180 }, end: { x: 300, y: 180 } },
  { id: "6", tool: "text", color: "#8b5cf6", width: 3, fontSize: 26, text: "ملاحظة مهمة\nSecond line", start: { x: 20, y: 210 }, end: { x: 20, y: 210 } },
  // legacy stroke (pre-upgrade shape: no fill/dash/opacity)
  { id: "7", tool: "circle", color: "#ec4899", width: 5, start: { x: 440, y: 60 }, end: { x: 540, y: 140 }, dx: 0, dy: 0 },
];

test("drawing serializes every tool incl. legacy strokes, Arabic text escaped", () => {
  const svg = D.drawingToSvg(strokes, { background: "#fff" });
  assert.match(svg, /<svg /); assert.match(svg, /<polygon/); assert.match(svg, /<ellipse/);
  assert.match(svg, /stroke-dasharray/); assert.match(svg, /fill-opacity="0.3"/);
  assert.match(svg, /ملاحظة مهمة/); assert.match(svg, /direction="rtl"/);
  assert.equal(D.drawingToSvg([]), "");
  assert.equal(D.drawingToSvg(null), "");
  assert.ok(!D.strokeToSvg({ tool: "text", text: "<script>", start: { x: 0, y: 0 } }).includes("<script>"));
});

test("bounds cover text and shapes", () => {
  const b = D.strokeBounds(strokes[5]);
  assert.ok(b.w > 80 && b.h > 50, JSON.stringify(b));
  assert.ok(D.strokeBounds(strokes[2]).w >= 100);
});

test("12 cover templates, customizable, escaped, can be disabled", () => {
  assert.equal(X.COVER_TEMPLATES.length, 12);
  assert.equal(new Set(X.COVER_TEMPLATES.map((t) => t.id)).size, 12);
  for (const tpl of X.COVER_TEMPLATES) {
    const { html, css } = X.buildCoverHtml(
      { title: "Note <b>", created: "2026-12-25" },
      { coverEnabled: true, coverTemplate: tpl.id, coverAccent: "#123456", coverSubtitle: "Sub", coverAuthor: "Mohamed" },
      { isRtl: false, heightMm: 250 });
    assert.match(html, /stride-cover/, tpl.id);
    assert.match(html, /Note &lt;b&gt;/, tpl.id);
    assert.match(html, /Mohamed/, tpl.id);
    assert.match(css, /height:250mm/, tpl.id);
    assert.match(css, /#123456/, tpl.id);
  }
  assert.equal(X.buildCoverHtml({ title: "x" }, { coverEnabled: false }).html, "");
  const ar = X.buildCoverHtml({ title: "عنوان" }, { coverEnabled: true, coverTemplate: "aurora", coverTitle: "غلاف مخصص" }, { isRtl: true });
  assert.match(ar.html, /غلاف مخصص/); assert.match(ar.html, /dir="rtl"/);
});

test("13 export presets; defaults carry cover + page numbers", () => {
  assert.equal(Object.keys(P.PDF_STYLE_PRESETS).length, 13);
  assert.equal(P.DEFAULT_PDF_SETTINGS.coverEnabled, true);
  assert.equal(P.DEFAULT_PDF_SETTINGS.showPageNumbers, true);
  assert.ok(X.PAGE_NUMBER_POSITIONS.includes(P.DEFAULT_PDF_SETTINGS.pageNumberPosition));
  for (const preset of Object.values(P.PDF_STYLE_PRESETS)) {
    if (preset.settings.coverTemplate) assert.ok(X.COVER_TEMPLATES.some((t) => t.id === preset.settings.coverTemplate), preset.name);
  }
});

test("print options: all 6 positions, formats, header/footer, escaping", () => {
  for (const pos of X.PAGE_NUMBER_POSITIONS) {
    const o = buildPrintOptions({ pageNumberPosition: pos, pageNumberFormat: "page-full" });
    const tpl = pos.startsWith("top") ? o.headerTemplate : o.footerTemplate;
    const other = pos.startsWith("top") ? o.footerTemplate : o.headerTemplate;
    assert.match(tpl, /pageNumber/, pos); assert.match(tpl, /totalPages/, pos);
    assert.equal(other, "<span></span>", pos);
    assert.match(tpl, new RegExp(`text-align:${pos.endsWith("left") ? "left" : pos.endsWith("right") ? "right" : "center"}`), pos);
    assert.equal(o.displayHeaderFooter, true, pos);
  }
  assert.match(buildPrintOptions({ isRtl: true, pageNumberFormat: "page" }).footerTemplate, /صفحة/);
  assert.equal(buildPrintOptions({ showPageNumbers: false }).displayHeaderFooter, false);
  assert.match(buildPrintOptions({ headerText: "<x>", showPageNumbers: false }).headerTemplate, /&lt;x&gt;/);
  const m = buildPrintOptions({ marginsMm: { top: 12, bottom: 12, left: 12, right: 12 } });
  assert.ok(Math.abs(m.margins.top - 12 / 25.4) < 1e-9);
  assert.equal(X.pageNumberPreview("page-full", true), "صفحة 1 من 3");
});
