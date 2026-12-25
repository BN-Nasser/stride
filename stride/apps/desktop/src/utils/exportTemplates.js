// Premium PDF/Word cover templates + page-number model for note export.
// Covers are pure CSS (gradients/patterns) so they print identically in
// Electron printToPDF, the preview iframe, and Word .doc HTML.
import { escapeHtml } from "./drawingSvg.js";

export const PAGE_NUMBER_POSITIONS = [
  "top-left", "top-center", "top-right",
  "bottom-left", "bottom-center", "bottom-right",
];
export const PAGE_NUMBER_FORMATS = ["number", "page", "page-count", "page-full"];

/** Preview label for a page-number format (real numbers come from Electron/Word fields). */
export const pageNumberPreview = (format, isRtl) => {
  if (format === "page") return isRtl ? "صفحة 1" : "Page 1";
  if (format === "page-count") return "1 / 3";
  if (format === "page-full") return isRtl ? "صفحة 1 من 3" : "Page 1 of 3";
  return "1";
};

// layout: center | start | band | frame   (start = inline-start aligned, RTL aware)
export const COVER_TEMPLATES = [
  { id: "aurora", name: "Aurora", ar: "الشفق", desc: "Deep violet glow", accent: "#8b5cf6", dark: true, layout: "center",
    swatch: "radial-gradient(120% 90% at 20% 0%, #7c3aed 0%, transparent 55%), radial-gradient(120% 90% at 85% 100%, #0ea5e9 0%, transparent 55%), linear-gradient(160deg,#14102e,#0b1026)" },
  { id: "midnightGold", name: "Midnight Gold", ar: "ذهبي ليلي", desc: "Black & gold frame", accent: "#c9a227", dark: true, layout: "frame",
    swatch: "linear-gradient(160deg,#171717,#050505)" },
  { id: "royal", name: "Royal", ar: "ملكي", desc: "Navy with gold band", accent: "#d4af37", dark: true, layout: "band",
    swatch: "linear-gradient(180deg,#0a1f44 0 72%,#d4af37 72% 74%,#081733 74%)" },
  { id: "sunset", name: "Sunset", ar: "غروب", desc: "Warm gradient", accent: "#f97316", dark: true, layout: "center",
    swatch: "linear-gradient(165deg,#431407,#9a3412 45%,#f59e0b 130%)" },
  { id: "ocean", name: "Ocean", ar: "محيط", desc: "Teal waves", accent: "#14b8a6", dark: true, layout: "center",
    swatch: "radial-gradient(90% 60% at 50% 115%, #14b8a6 0%, transparent 60%), linear-gradient(180deg,#04202b,#07304a)" },
  { id: "geometric", name: "Geometric", ar: "هندسي", desc: "Bold shapes", accent: "#6366f1", dark: false, layout: "start",
    swatch: "conic-gradient(from 210deg at 88% 12%, #6366f1 0 25%, #ec4899 0 50%, transparent 0), linear-gradient(150deg,#ffffff,#eef2ff)" },
  { id: "minimal", name: "Minimal", ar: "بسيط", desc: "Clean & quiet", accent: "#111827", dark: false, layout: "start",
    swatch: "linear-gradient(180deg,#ffffff,#f8fafc)" },
  { id: "notebook", name: "Notebook", ar: "دفتر", desc: "Ruled paper", accent: "#dc2626", dark: false, layout: "start",
    swatch: "repeating-linear-gradient(180deg,#fffdf5 0 22px,#dbeafe 22px 23px)" },
  { id: "academic", name: "Academic", ar: "أكاديمي", desc: "Thesis style", accent: "#1e3a5f", dark: false, layout: "frame",
    swatch: "linear-gradient(180deg,#ffffff,#f1f5f9)" },
  { id: "blueprint", name: "Blueprint", ar: "مخطط", desc: "Engineering grid", accent: "#7dd3fc", dark: true, layout: "start",
    swatch: "repeating-linear-gradient(0deg,transparent 0 23px,rgba(125,211,252,.35) 23px 24px),repeating-linear-gradient(90deg,transparent 0 23px,rgba(125,211,252,.35) 23px 24px),linear-gradient(160deg,#0b3b6e,#082c52)" },
  { id: "botanical", name: "Botanical", ar: "نباتي", desc: "Soft green", accent: "#16a34a", dark: false, layout: "center",
    swatch: "radial-gradient(60% 45% at 8% 6%, #bbf7d0 0%, transparent 60%), radial-gradient(60% 45% at 95% 95%, #86efac 0%, transparent 60%), linear-gradient(160deg,#f0fdf4,#ffffff)" },
  { id: "mono", name: "Mono", ar: "أحادي", desc: "Black on white", accent: "#000000", dark: false, layout: "band",
    swatch: "linear-gradient(180deg,#ffffff 0 70%,#000 70% 72%,#ffffff 72%)" },
];

export const coverTemplate = (id) => COVER_TEMPLATES.find((t) => t.id === id) || COVER_TEMPLATES[0];

/**
 * Cover page HTML+CSS. heightMm = printable height (page minus margins) so the
 * cover fills exactly one page in print; in Word a slightly shorter block is used.
 */
export function buildCoverHtml(note, settings, { isRtl = false, heightMm = 240, word = false } = {}) {
  if (!settings?.coverEnabled) return { html: "", css: "" };
  const t = coverTemplate(settings.coverTemplate);
  const accent = settings.coverAccent || t.accent;
  const title = settings.coverTitle?.trim() || note?.title || "Untitled";
  const subtitle = settings.showCoverSubtitle === false ? "" : (settings.coverSubtitle?.trim() || "");
  const author = settings.showCoverAuthor === false ? "" : (settings.coverAuthor?.trim() || "");
  const date = settings.showCoverDate === false ? "" : (settings.coverDateText?.trim() || note?.created || new Date().toLocaleDateString(isRtl ? "ar-EG" : "en-GB"));
  const align = settings.coverAlign || (t.layout === "start" ? "start" : "center");
  const alignCss = align === "center" ? "center" : align === "end" ? (isRtl ? "left" : "right") : (isRtl ? "right" : "left");
  const fg = t.dark ? "#f8fafc" : "#0f172a";
  const sub = t.dark ? "rgba(248,250,252,.78)" : "rgba(15,23,42,.68)";
  const scale = Number(settings.coverTitleScale || 100) / 100;

  const deco = {
    aurora: `background:radial-gradient(120% 90% at 18% 0%, ${accent}66 0%, transparent 55%),radial-gradient(120% 90% at 88% 100%, #0ea5e955 0%, transparent 55%),linear-gradient(160deg,#171233,#0b1026);`,
    midnightGold: `background:linear-gradient(160deg,#1a1a1a,#050505);border:2px solid ${accent};outline:1px solid ${accent}66;outline-offset:-14px;`,
    royal: `background:linear-gradient(180deg,#0a1f44 0 74%,${accent} 74% 75.2%,#081733 75.2%);`,
    sunset: `background:linear-gradient(165deg,#431407,#9a3412 48%,${accent} 135%);`,
    ocean: `background:radial-gradient(95% 55% at 50% 118%, ${accent}88 0%, transparent 62%),radial-gradient(70% 40% at 85% -5%, #38bdf844 0%, transparent 60%),linear-gradient(180deg,#04202b,#07304a);`,
    geometric: `background:conic-gradient(from 210deg at 90% 8%, ${accent} 0 22%, #ec4899 0 44%, transparent 0),conic-gradient(from 30deg at 4% 96%, #06b6d4 0 20%, transparent 0),linear-gradient(150deg,#ffffff,#eef2ff);`,
    minimal: `background:linear-gradient(180deg,#ffffff,#f8fafc);`,
    notebook: `background:repeating-linear-gradient(180deg,#fffdf5 0 30px,#dbeafe 30px 31px);border-inline-start:3px solid ${accent}55;`,
    academic: `background:linear-gradient(180deg,#ffffff,#f1f5f9);border:1.5px solid ${accent};outline:4px double ${accent}88;outline-offset:-12px;`,
    blueprint: `background:repeating-linear-gradient(0deg,transparent 0 27px,rgba(125,211,252,.28) 27px 28px),repeating-linear-gradient(90deg,transparent 0 27px,rgba(125,211,252,.28) 27px 28px),linear-gradient(160deg,#0b3b6e,#082c52);`,
    botanical: `background:radial-gradient(55% 40% at 6% 4%, #bbf7d0 0%, transparent 62%),radial-gradient(55% 40% at 96% 96%, ${accent}44 0%, transparent 62%),linear-gradient(160deg,#f0fdf4,#ffffff);`,
    mono: `background:linear-gradient(180deg,#ffffff 0 72%,#000 72% 73%,#ffffff 73%);`,
  }[t.id] || "";

  const css = `
    .stride-cover{box-sizing:border-box;${word ? "min-height:22cm;" : `height:${heightMm}mm;`}border-radius:${word ? "0" : "6mm"};
      ${deco}color:${fg};display:flex;flex-direction:column;justify-content:center;
      padding:${word ? "3cm 2.2cm" : "16mm 14mm"};text-align:${alignCss};page-break-after:always;break-after:page;
      -webkit-print-color-adjust:exact;print-color-adjust:exact;position:relative;overflow:hidden;}
    .stride-cover-rule{width:22mm;height:1.4mm;border-radius:2mm;background:${accent};margin:${alignCss === "center" ? "0 auto 8mm" : "0 0 8mm"};}
    .stride-cover-kicker{font-size:11pt;letter-spacing:.35em;text-transform:uppercase;color:${accent};font-weight:700;margin:0 0 6mm;}
    .stride-cover-title{font-size:${Math.round(34 * scale)}pt;line-height:1.2;font-weight:800;margin:0;unicode-bidi:isolate;overflow-wrap:anywhere;}
    .stride-cover-subtitle{font-size:15pt;line-height:1.6;color:${sub};margin:6mm 0 0;unicode-bidi:isolate;overflow-wrap:anywhere;}
    .stride-cover-foot{margin-top:auto;padding-top:10mm;font-size:12pt;color:${sub};line-height:1.9;}
    .stride-cover-author{font-weight:700;color:${fg};font-size:13pt;}
  `;
  if (word) {
    const wordBg = { aurora:"#171233", midnightGold:"#0a0a0a", royal:"#0a1f44", sunset:"#7c2d12", ocean:"#07304a",
      geometric:"#eef2ff", minimal:"#ffffff", notebook:"#fffdf5", academic:"#ffffff", blueprint:"#0b3b6e",
      botanical:"#f0fdf4", mono:"#ffffff" }[t.id] || "#171233";
    const wcss = `.stride-cover-word{border:2.5pt solid ${accent};} .stride-cover-word td{padding:2.6cm 1.6cm;}`;
    const whtml = `<table class="stride-cover-word" dir="${isRtl ? "rtl" : "ltr"}" width="100%" cellspacing="0" cellpadding="0" style="page-break-after:always;border-collapse:collapse;">
      <tr><td bgcolor="${wordBg}" align="${alignCss}" style="background:${wordBg};text-align:${alignCss};">
        <p style="color:${accent};font-size:11pt;letter-spacing:3pt;font-weight:bold;margin:0 0 18pt;">${escapeHtml(settings.coverKicker?.trim() || "Stride")}</p>
        <p style="color:${fg};font-size:${Math.round(30 * scale)}pt;font-weight:bold;line-height:1.25;margin:0 0 14pt;">${escapeHtml(title)}</p>
        ${subtitle ? `<p style="color:${sub};font-size:14pt;line-height:1.6;margin:0 0 30pt;">${escapeHtml(subtitle)}</p>` : ""}
        ${author ? `<p style="color:${fg};font-size:13pt;font-weight:bold;margin:60pt 0 4pt;">${escapeHtml(author)}</p>` : ""}
        ${date ? `<p style="color:${sub};font-size:12pt;margin:0;">${escapeHtml(date)}</p>` : ""}
      </td></tr></table>`;
    return { html: whtml, css: wcss };
  }
  const html = `<section class="stride-cover" dir="${isRtl ? "rtl" : "ltr"}">
      <div class="stride-cover-rule"></div>
      <p class="stride-cover-kicker">${escapeHtml(settings.coverKicker?.trim() || "Stride")}</p>
      <h1 class="stride-cover-title">${escapeHtml(title)}</h1>
      ${subtitle ? `<p class="stride-cover-subtitle">${escapeHtml(subtitle)}</p>` : ""}
      <div class="stride-cover-foot">
        ${author ? `<div class="stride-cover-author">${escapeHtml(author)}</div>` : ""}
        ${date ? `<div>${escapeHtml(date)}</div>` : ""}
      </div>
    </section>`;
  return { html, css };
}
