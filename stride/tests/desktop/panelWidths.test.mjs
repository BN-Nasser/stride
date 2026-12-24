// Resizable sidebars, ring labels below the ring, full folder names, and
// the sync status chip next to the account.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import React from "react";
const desktopRequire = createRequire(new URL("../../apps/desktop/package.json", import.meta.url));
const { renderToStaticMarkup } = desktopRequire("react-dom/server");
const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const cs = { card: "#111", surface: "#181818", bg: "#0a0a0a", border: "#333", text: "#eee", muted: "#999" };

test("panel defaults are narrower than the old fixed widths and clamp", async () => {
  const { PANEL_WIDTHS, clampPanelWidth, normalizePanelWidths, dragWidth } =
    await import("../../apps/desktop/src/utils/panelWidths.js");
  assert.equal(PANEL_WIDTHS.rail.default, 176); // was 208
  assert.equal(PANEL_WIDTHS.folders.default, 200); // was 220
  assert.equal(PANEL_WIDTHS.settingsRail.default, 196); // was 212
  assert.equal(PANEL_WIDTHS.quick.default, 300); // was 320
  assert.equal(clampPanelWidth("rail", 10), PANEL_WIDTHS.rail.min);
  assert.equal(clampPanelWidth("rail", 9999), PANEL_WIDTHS.rail.max);
  assert.equal(clampPanelWidth("rail", "junk"), 176);
  assert.deepEqual(normalizePanelWidths({ rail: 200 }).rail, 200);
  assert.equal(normalizePanelWidths(null).quick, 300);
  // Drag direction: inline-end handle widens toward inline end; RTL mirrors.
  assert.equal(dragWidth({ startWidth: 176, dx: 24, edge: "inline-end", rtl: false, name: "rail" }), 200);
  assert.equal(dragWidth({ startWidth: 176, dx: -24, edge: "inline-end", rtl: true, name: "rail" }), 200);
  assert.equal(dragWidth({ startWidth: 300, dx: -40, edge: "inline-start", rtl: false, name: "quick" }), 340);
  assert.equal(dragWidth({ startWidth: 300, dx: 40, edge: "inline-start", rtl: true, name: "quick" }), 340);
});

test("widths live in synced settings, legacy local widths migrate", () => {
  const state = read("../../apps/desktop/src/hooks/useAppState.js");
  assert.match(state, /panelWidths: \{\}/);
  assert.match(state, /mlpv4_left_sidebar_w/);
  assert.match(state, /stride_right_sidebar_w/);
  assert.match(state, /lang: "en"/); // English stays the default
});

test("every sidebar has a resize handle", () => {
  for (const rel of [
    "../../apps/desktop/src/components/AppShell/ResizableRightSidebar.jsx",
    "../../apps/desktop/src/components/AppShell/FolderSidebarPanel.jsx",
    "../../apps/desktop/src/views/SettingsView/SettingsPanel.jsx",
    "../../apps/desktop/src/components/ProfessionalNotes.jsx",
  ]) {
    assert.match(read(rel), /ResizeHandle/, rel);
  }
  assert.match(read("../../apps/desktop/src/components/AppShell/MainContent.jsx"), /ResizeHandle name="folders"/);
  const handle = read("../../apps/desktop/src/components/common/ResizeHandle.jsx");
  assert.match(handle, /onDoubleClick/);
  assert.match(handle, /aria-valuenow/);
});

test("ring name sits below the ring, percent alone in the centre", async () => {
  const { QuickPanel } = await import("../../apps/desktop/src/components/QuickPanel.jsx");
  const html = renderToStaticMarkup(React.createElement(QuickPanel, {
    cs, accent: "#3b82f6", lang: "en", tasks: [], t: {},
    habitDefs: [{ id: "h1", nameEn: "Water" }], todayH: { h1: true },
    pomodoroCore: { todayPomo: 0, todayFocusSecs: 0 },
    visibleCoursesForFolder: [], progress: {},
  }));
  assert.match(html, /Daily Focus/);
  assert.match(html, /Daily Habits/);
  // Percent renders inside the ring, the name after it, below the ring.
  assert.ok(html.indexOf("100%") < html.indexOf("Daily Habits"));
  const orbit = read("../../apps/desktop/src/components/DailyFocusOrbit.jsx");
  assert.ok(orbit.indexOf("Daily Focus") > orbit.indexOf("</svg>"));
});

test("folder names are one line with ellipsis and a full-name tooltip", () => {
  const sidebar = read("../../apps/desktop/src/layout/Sidebar/Sidebar.jsx");
  assert.doesNotMatch(sidebar, /WebkitLineClamp/);
  assert.doesNotMatch(sidebar, /overflowWrap: "anywhere"/);
  assert.match(sidebar, /whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"/);
  assert.match(sidebar, /title=\{f\.name\}/);
    const notes = read("../../apps/desktop/src/components/notes/Sidebar.jsx");
  assert.doesNotMatch(notes, /WebkitLineClamp/);
  assert.match(notes, /whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"/);
  assert.match(notes, /title=\{f\.name\}/);
});

test("bottom bar: 64px, seven labelled items, navigation only; sync/notifications/About are top icons", async () => {
  const { BottomBar } = await import("../../apps/desktop/src/components/AppShell/BottomBar.jsx");
  const html = renderToStaticMarkup(React.createElement(BottomBar, {
    isMobile: false, sideNavPosition: "left", cs, accent: "#3b82f6",
    settings: { lang: "en" }, tab: "today", icons: {}, unreadNotices: 0,
    setTab: () => {}, setSidebarSelection: () => {}, setSettingsPreferredTab: () => {},
    setNotificationCenterOpen: () => {}, signedIn: false, cloudSync: null,
    profileName: "Stride", setPanelWidth: () => {},
  }));
  assert.doesNotMatch(html, /sync-status|Local on this device|Notifications|About Stride/);
  const top = read("../../apps/desktop/src/components/AppShell/TopIcons.jsx");
  assert.match(top, /data-testid="sync-status"/);
  assert.match(top, /Local on this device/);
  assert.match(top, /Notifications/);
  assert.match(top, /About Stride/);
  assert.match(html, /data-testid="bottom-bar"/);
  assert.match(html, /height:64px/);
  for (const label of ["Today", "Tasks", "Habits", "Focus", "Notes", "More", "Settings"]) {
    assert.match(html, new RegExp(label), label);
  }
  assert.match(html, /aria-current="page"/);

});
