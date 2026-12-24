// Light theme + achievements on screen: Stats overview renders the
// achievements panel with counts from the real data, and its numbers use
// the theme text colour (they were hard-coded white, invisible on the
// light card). SSR only; the live Electron screenshots are the visual proof.
// Run:
//   TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/desktop/lightThemeAchievements.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import React from "react";
const desktopRequire = createRequire(new URL("../../apps/desktop/package.json", import.meta.url));
const { renderToStaticMarkup } = desktopRequire("react-dom/server");

// The Light theme from config/appData.js.
const light = { bg: "#F8FAFC", surface: "#FFFFFF", card: "#FFFFFF", hover: "#F1F5F9", border: "#CBD5E1", text: "#0F172A", muted: "#64748B", accent: "#6366F1", isLight: true };
const day = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
const tasks = Array.from({ length: 12 }, (_, i) => ({
  id: `t${i}`, title: `Done ${i}`, done: true, status: "done",
  completedOn: day(Math.floor(i / 4)), // 4 a day, 3 days in a row
}));

test("achievements panel renders in light theme with real counts", async () => {
  const { StatsView } = await import("../../apps/desktop/src/views/StatsView.jsx");
  const html = renderToStaticMarkup(React.createElement(StatsView, {
    cs: light, accent: light.accent, isMobile: false,
    settings: { lang: "en", theme: "light" }, t: {}, icons: {},
    tasks, noteCount: 3, totalFocusSecs: 3600, todayFocusSecs: 600,
    habitDefs: [{ id: "h1", name: "Water" }],
    habHist: { [day(0)]: { h1: true }, [day(1)]: { h1: true } },
    records: [], tab: "overview", setTab: () => {},
  }));
  assert.match(html, /data-testid="achievements-panel"/);
  assert.match(html, /Achievements/);
  // 12 done unlocks First + Ten; 3-day streak and 60 focus minutes too.
  assert.match(html, /4 of 12/);
  assert.match(html, /First one done/);
  assert.match(html, /Ten down/);
  assert.match(html, /Three in a row/);
  assert.match(html, /An hour of focus/);
  // Light surfaces: theme text on theme card, no white-on-white numbers.
  assert.match(html, /#0F172A/);
  assert.doesNotMatch(html, /color:#fff/i);
  assert.doesNotMatch(html, /rgba\(255,255,255/);
});

test("achievements panel renders Arabic RTL labels", async () => {
  const { StatsView } = await import("../../apps/desktop/src/views/StatsView.jsx");
  const html = renderToStaticMarkup(React.createElement(StatsView, {
    cs: light, accent: light.accent, isMobile: false,
    settings: { lang: "ar", theme: "light" }, t: {}, icons: {},
    tasks, noteCount: 0, totalFocusSecs: 0, habitDefs: [], habHist: {},
    records: [], tab: "overview", setTab: () => {},
  }));
  assert.match(html, /الإنجازات/);
  assert.match(html, /أول واحدة/);
});

test("stats source has no hard-coded white surfaces left", () => {
  const src = readFileSync(new URL("../../apps/desktop/src/views/StatsView.jsx", import.meta.url), "utf8");
  assert.doesNotMatch(src, /rgba\(255,255,255/);
  assert.doesNotMatch(src, /color = "#fff"/);
  assert.match(src, /color: bg\.text, background: bg\.bg/);
});
