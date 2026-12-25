// Shared printToPDF options for note PDF export: page size/orientation,
// margins, and Chromium header/footer templates carrying real page numbers
// at the position chosen in PDF Studio. Used by main.cjs (app:savePdf) and
// by export tests, so the tested options are the shipped options.
const esc = (v) =>
  String(v || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function buildPrintOptions(payload = {}) {
  const pageSize = String(payload.pageSize || "A4").toUpperCase();
  const orientation = String(payload.orientation || "portrait").toLowerCase();
  const pnPos = String(payload.pageNumberPosition || "bottom-center");
  const pnAlign = pnPos.endsWith("left") ? "left" : pnPos.endsWith("right") ? "right" : "center";
  const isRtl = !!payload.isRtl;
  const pn =
    payload.showPageNumbers === false
      ? ""
      : payload.pageNumberFormat === "page"
        ? `${isRtl ? "صفحة" : "Page"} <span class="pageNumber"></span>`
        : payload.pageNumberFormat === "page-count"
          ? `<span class="pageNumber"></span> / <span class="totalPages"></span>`
          : payload.pageNumberFormat === "page-full"
            ? `${isRtl ? "صفحة" : "Page"} <span class="pageNumber"></span> ${isRtl ? "من" : "of"} <span class="totalPages"></span>`
            : `<span class="pageNumber"></span>`;
  const tpl = (text, withPn, align) => {
    const parts = [esc(text), withPn ? pn : ""].filter(Boolean).join(" &mdash; ");
    if (!parts) return "<span></span>";
    return `<div style="font-size:9px;color:#64748b;width:100%;text-align:${align};padding:0 18px;font-family:Tahoma,Arial,sans-serif;">${parts}</div>`;
  };
  const headerTemplate = tpl(payload.headerText, pnPos.startsWith("top"), pnPos.startsWith("top") && pn ? pnAlign : "center");
  const footerTemplate = tpl(payload.footerText, pnPos.startsWith("bottom"), pnPos.startsWith("bottom") && pn ? pnAlign : "center");
  const mm = payload.marginsMm || {};
  const inch = (v, dflt) => Math.max(0.35, (Number(v) || dflt) / 25.4);
  const pageConfig = { A3: "A3", A4: "A4", A5: "A5", LETTER: "Letter", LEGAL: "Legal" };
  return {
    printBackground: true,
    pageSize: pageConfig[pageSize] || "A4",
    landscape: orientation === "landscape",
    preferCSSPageSize: true,
    displayHeaderFooter: headerTemplate !== "<span></span>" || footerTemplate !== "<span></span>",
    headerTemplate,
    footerTemplate,
    margins: {
      top: inch(mm.top, 20),
      bottom: inch(mm.bottom, 20),
      left: inch(mm.left, 20),
      right: inch(mm.right, 20),
    },
  };
}

module.exports = { buildPrintOptions };
