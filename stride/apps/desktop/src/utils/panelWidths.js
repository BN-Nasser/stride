// Side panel widths belong to the account: they live in settings.panelWidths
// (mlpv4_settings is synced and backed up), so a width chosen on one device
// follows the user. Every sidebar in the app reads its width from here.
//
// Defaults are deliberately narrower than the old fixed widths so the
// content keeps the space: main rail 208 -> 176, folders 220 -> 200,
// settings rail 212 -> 196, quick panel 320 -> 300, notes columns
// 240/280 -> 220/260, folder drawer 380 -> 340.
export const PANEL_WIDTHS = {
  rail: { default: 176, min: 148, max: 280 },
  folders: { default: 200, min: 160, max: 360 },
  settingsRail: { default: 196, min: 164, max: 300 },
  quick: { default: 300, min: 240, max: 520 },
  notesSidebar: { default: 220, min: 176, max: 340 },
  notesList: { default: 260, min: 200, max: 420 },
  folderDrawer: { default: 340, min: 280, max: 520 },
  readingSections: { default: 244, min: 160, max: 360 },
};

export function clampPanelWidth(name, value) {
  const spec = PANEL_WIDTHS[name];
  if (!spec) return value;
  const n = Number(value);
  if (!Number.isFinite(n)) return spec.default;
  return Math.round(Math.max(spec.min, Math.min(spec.max, n)));
}

export function normalizePanelWidths(raw) {
  const out = {};
  for (const name of Object.keys(PANEL_WIDTHS)) {
    out[name] = clampPanelWidth(name, raw && typeof raw === "object" ? raw[name] : undefined);
  }
  return out;
}

export function panelWidth(settings, name) {
  return clampPanelWidth(name, settings?.panelWidths?.[name]);
}

// Width change for a pointer drag. `edge` is the panel edge the handle sits
// on, in logical terms: a panel at the inline start has its handle on its
// inline-end edge, and dragging toward the inline end widens it. In RTL the
// inline end is physically left, so the same physical drag narrows it.
export function dragWidth({ startWidth, dx, edge, rtl, name }) {
  const towardInlineEnd = rtl ? -dx : dx;
  const delta = edge === "inline-end" ? towardInlineEnd : -towardInlineEnd;
  return clampPanelWidth(name, startWidth + delta);
}
