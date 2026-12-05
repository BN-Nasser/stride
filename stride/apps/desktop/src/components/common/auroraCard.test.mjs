// AuroraCard tests. REAL: node:test SSR renderToStaticMarkup of the actual
// component (gradient edge, aurora mesh, grain + sheen layers, glow dots,
// light/dark bases, RTL corner flip, children passthrough, radius/padding
// passthrough). NOT RUN: real DOM interaction (no DOM library in the repo,
// same constraint as reminderPopup tests).
// Run: /usr/bin/tsx --test apps/desktop/src/components/common/auroraCard.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AuroraCard } from "./AuroraCard.jsx";

function render(props = {}) {
  return renderToStaticMarkup(React.createElement(AuroraCard, props, React.createElement("span", { "data-testid": "kid" }, "hello")));
}

test("renders tinted border + mesh + overlays + children", () => {
  const html = render();
  assert.match(html, /border:1px solid #4F8EF738/);
  assert.match(html, /radial-gradient\(120% 90%/);
  assert.match(html, /feTurbulence/);
  assert.match(html, /data-testid="kid">hello/);
  assert.match(html, /blur\(38px\)/);
  assert.match(html, /height:100%/);
});

test("light theme uses a light base and softer shadow", () => {
  const html = render({ isLight: true });
  assert.match(html, /linear-gradient\(160deg, #ffffff, #f4f6fd/);
  assert.match(html, /rgba\(0,0,0,0.16\)/);
});

test("dark default base", () => {
  const html = render();
  assert.match(html, /linear-gradient\(160deg, #111a2e, #0d1526 60%, #0c1322\)/);
});

test("accent colors and radius passthrough", () => {
  const html = render({ a1: "#10b981", a2: "#ec4899", radius: 18, pad: "10px" });
  assert.match(html, /border:1px solid #10b98138/);
  assert.match(html, /#ec48991f/);
  assert.match(html, /border-radius:18px/);
  assert.match(html, /padding:10px/);
});

test("RTL flips the corner glow dots", () => {
  const rtl = render({ isAr: true });
  const ltr = render({ isAr: false });
  assert.match(rtl, /top:-70px;left:-60px/);
  assert.match(ltr, /top:-70px;right:-60px/);
});
