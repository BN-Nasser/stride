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
  pageNumberPosition: "bottom-center", // bottom-left, bottom-center, bottom-right
  pageNumberFormat: "page", // 1, page, page-count (1/3), page-full (Page 1 of 3)
  showNoteTitle: true,
  showDate: true,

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
      pagNumberFormat: "page",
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
      showNoteTitle: true,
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
      showPageNumbers: false,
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
