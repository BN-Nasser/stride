/**
 * PDF Export Settings Management
 * Handles default values, localStorage persistence, and preset styles
 */

export const DEFAULT_PDF_SETTINGS = {
  // Page settings
  pageSize: "a4", // a4, a3, letter, legal
  orientation: "portrait", // portrait, landscape
  margins: "normal", // narrow (10mm), normal (20mm), wide (30mm), custom
  customMargins: { top: 20, bottom: 20, left: 20, right: 20 }, // in mm
  backgroundColor: "#ffffff",

  // Typography
  fontFamily: "Cairo", // Cairo, Amiri, Tajawal, Georgia, Times New Roman, Arial
  fontSize: 14, // 8-24px
  lineHeight: 1.6, // 1.0-3.0
  paragraphSpacing: 8, // 0-30px
  textColor: "#000000",

  // Images
  showImages: true,
  imageSize: 100, // 25-150%
  imageAlignment: "center", // left, center, right
  imagePosition: "inline", // inline, top, bottom
  imageBorderRadius: 4, // 0-20px
  showImageCaption: true,

  // Header & Footer
  showHeader: false,
  headerContent: "",
  headerAlignment: "center", // left, center, right
  showFooter: false,
  footerContent: "",
  showPageNumbers: true,
  pageNumberPosition: "bottom-center", // top|bottom - left|center|right (6 positions)
  pageNumberFormat: "page-full", // number (1), page (Page 1), page-count (1/3), page-full (Page 1 of 3)
  showNoteTitle: true,
  showDate: true,
  headerText: "",
  footerText: "",

  // Cover page (see utils/exportTemplates.js COVER_TEMPLATES)
  coverEnabled: true,
  coverTemplate: "aurora",
  coverAccent: "#8b5cf6",
  coverKicker: "Stride",
  coverTitle: "", // empty = note title
  coverSubtitle: "",
  coverAuthor: "",
  coverDateText: "", // empty = note date
  coverAlign: "", // "" = template default, center, start, end
  coverTitleScale: 100, // %
  showCoverSubtitle: true,
  showCoverAuthor: true,
  showCoverDate: true,
  showTitleAfterCover: false,

  // Style preset name (for reference)
  presetName: "Modern",
};

export const PDF_STYLE_PRESETS = {
  classic: {
    name: "Classic",
    description: "Traditional look",
    settings: {
      pageSize: "a4",
      orientation: "portrait",
      margins: "normal",
      fontFamily: "Times New Roman",
      fontSize: 12,
      lineHeight: 1.5,
      paragraphSpacing: 6,
      backgroundColor: "#ffffff",
      textColor: "#000000",
      showHeader: true,
      showPageNumbers: true,
      pageNumberFormat: "page",
      coverTemplate: "academic", coverAccent: "#1e3a5f",
    },
  },
  modern: {
    name: "Modern",
    description: "Clean, contemporary design",
    settings: {
      pageSize: "a4",
      orientation: "portrait",
      margins: "wide",
      fontFamily: "Cairo",
      fontSize: 14,
      lineHeight: 1.7,
      paragraphSpacing: 10,
      backgroundColor: "#ffffff",
      textColor: "#1a1a2e",
      showHeader: true,
      showPageNumbers: true,
      pageNumberFormat: "page-full",
      showNoteTitle: true, coverTemplate: "aurora", coverAccent: "#8b5cf6", pageNumberPosition: "bottom-center",
    },
  },
  minimal: {
    name: "Minimal",
    description: "Bare essentials",
    settings: {
      pageSize: "a4",
      orientation: "portrait",
      margins: "narrow",
      fontFamily: "Arial",
      fontSize: 11,
      lineHeight: 1.4,
      paragraphSpacing: 4,
      backgroundColor: "#ffffff",
      textColor: "#333333",
      showHeader: false,
      showFooter: false,
      showPageNumbers: false, coverEnabled: false,
    },
  },
  darkPrint: {
    name: "Dark Print",
    description: "High contrast for screen viewing",
    settings: {
      pageSize: "a4",
      orientation: "portrait",
      margins: "normal",
      fontFamily: "Cairo",
      fontSize: 13,
      lineHeight: 1.6,
      paragraphSpacing: 8,
      backgroundColor: "#1a1a2e",
      textColor: "#e8ebf0",
      showHeader: true,
      showPageNumbers: true,
      pageNumberFormat: "page",
    },
  },
  academic: {
    name: "Academic",
    description: "Research paper style",
    settings: {
      pageSize: "a4",
      orientation: "portrait",
      margins: "normal",
      fontFamily: "Georgia",
      fontSize: 12,
      lineHeight: 2, // double spacing
      paragraphSpacing: 12,
      backgroundColor: "#ffffff",
      textColor: "#000000",
      showHeader: true,
      showFooter: true,
      showPageNumbers: true,
      pageNumberFormat: "page-count",
    },
  },
  gold: { name: "Midnight Gold", description: "Black, gold frame cover", settings: {
    fontFamily: "Georgia", fontSize: 13, lineHeight: 1.7, backgroundColor: "#ffffff", textColor: "#1c1917",
    coverEnabled: true, coverTemplate: "midnightGold", coverAccent: "#c9a227",
    showPageNumbers: true, pageNumberPosition: "bottom-center", pageNumberFormat: "page" } },
  royal: { name: "Royal Report", description: "Navy & gold band", settings: {
    fontFamily: "Cairo", fontSize: 13.5, lineHeight: 1.7, backgroundColor: "#ffffff", textColor: "#0f172a",
    coverEnabled: true, coverTemplate: "royal", coverAccent: "#d4af37",
    showPageNumbers: true, pageNumberPosition: "bottom-right", pageNumberFormat: "page-full" } },
  notebook: { name: "Notebook", description: "Ruled paper cover", settings: {
    fontFamily: "Cairo", fontSize: 14, lineHeight: 1.8, backgroundColor: "#fffdf5", textColor: "#1e293b",
    coverEnabled: true, coverTemplate: "notebook", coverAccent: "#dc2626",
    showPageNumbers: true, pageNumberPosition: "top-right", pageNumberFormat: "number" } },
  blueprint: { name: "Blueprint", description: "Engineering grid", settings: {
    fontFamily: "Arial", fontSize: 12.5, lineHeight: 1.6, backgroundColor: "#ffffff", textColor: "#0c2d4d",
    coverEnabled: true, coverTemplate: "blueprint", coverAccent: "#0284c7",
    showPageNumbers: true, pageNumberPosition: "bottom-right", pageNumberFormat: "page-count" } },
  sunset: { name: "Sunset", description: "Warm gradient cover", settings: {
    fontFamily: "Tajawal", fontSize: 14, lineHeight: 1.75, backgroundColor: "#fffaf5", textColor: "#431407",
    coverEnabled: true, coverTemplate: "sunset", coverAccent: "#f97316",
    showPageNumbers: true, pageNumberPosition: "bottom-center", pageNumberFormat: "page" } },
  botanical: { name: "Botanical", description: "Soft green cover", settings: {
    fontFamily: "Amiri", fontSize: 14.5, lineHeight: 1.85, backgroundColor: "#ffffff", textColor: "#14532d",
    coverEnabled: true, coverTemplate: "botanical", coverAccent: "#16a34a",
    showPageNumbers: true, pageNumberPosition: "bottom-center", pageNumberFormat: "page-full" } },
  book: { name: "Book", description: "Serif, wide margins", settings: {
    fontFamily: "Amiri", fontSize: 14, lineHeight: 1.9, margins: "wide", backgroundColor: "#fdfbf7", textColor: "#292524",
    coverEnabled: true, coverTemplate: "minimal", coverAccent: "#92400e",
    showPageNumbers: true, pageNumberPosition: "bottom-center", pageNumberFormat: "number" } },
  report: { name: "Business Report", description: "Geometric, crisp", settings: {
    fontFamily: "Cairo", fontSize: 12.5, lineHeight: 1.6, backgroundColor: "#ffffff", textColor: "#111827",
    coverEnabled: true, coverTemplate: "geometric", coverAccent: "#6366f1",
    showPageNumbers: true, pageNumberPosition: "bottom-left", pageNumberFormat: "page-count" } },
};

// Margin values in mm for each preset
export const MARGIN_PRESETS = {
  narrow: { top: 10, bottom: 10, left: 10, right: 10 },
  normal: { top: 20, bottom: 20, left: 20, right: 20 },
  wide: { top: 30, bottom: 30, left: 30, right: 30 },
};

// Page size dimensions in mm
export const PAGE_SIZES = {
  a4: { width: 210, height: 297, name: "A4" },
  a3: { width: 297, height: 420, name: "A3" },
  letter: { width: 215.9, height: 279.4, name: "Letter" },
  legal: { width: 215.9, height: 355.6, name: "Legal" },
};

// Font options
export const FONT_OPTIONS = [
  "Cairo",
  "Amiri", 
  "Tajawal",
  "Georgia",
  "Times New Roman",
  "Arial",
];

/**
 * Load PDF settings from localStorage, with fallback to defaults
 */
export function loadPdfSettings() {
  try {
    const stored = localStorage.getItem("stride_pdf_settings");
    if (stored) {
      const parsed = JSON.parse(stored);
      return {
        ...DEFAULT_PDF_SETTINGS,
        ...parsed,
        customMargins: { ...DEFAULT_PDF_SETTINGS.customMargins, ...parsed.customMargins }
      };
    }
  } catch (err) {
    console.warn("Failed to load PDF settings from localStorage:", err);
  }
  return {
    ...DEFAULT_PDF_SETTINGS,
    customMargins: { ...DEFAULT_PDF_SETTINGS.customMargins }
  };
}

/**
 * Save PDF settings to localStorage
 */
export function savePdfSettings(settings) {
  try {
    localStorage.setItem("stride_pdf_settings", JSON.stringify(settings));
  } catch (err) {
    console.warn("Failed to save PDF settings to localStorage:", err);
  }
}

/**
 * Apply a preset to current settings
 */
export function applyPreset(currentSettings, presetKey) {
  const preset = PDF_STYLE_PRESETS[presetKey];
  if (!preset) return currentSettings;
  return {
    ...currentSettings,
    ...preset.settings,
    presetName: preset.name,
  };
}

/**
 * Convert margin preset name to values, or return custom margins
 */
export function getMarginPixels(settings) {
  if (settings.margins === "custom") {
    return settings.customMargins || MARGIN_PRESETS.normal;
  }
  return MARGIN_PRESETS[settings.margins] || MARGIN_PRESETS.normal;
}

/**
 * Get page dimensions for current settings
 */
export function getPageDimensions(settings) {
  const pageSize = PAGE_SIZES[settings.pageSize] || PAGE_SIZES.a4;
  if (settings.orientation === "landscape") {
    return { width: pageSize.height, height: pageSize.width };
  }
  return { width: pageSize.width, height: pageSize.height };
}
