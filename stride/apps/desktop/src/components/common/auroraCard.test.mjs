// AuroraCard tests. REAL: node:test SSR renderToStaticMarkup of the actual
// component. The card is a flat shell by design: one surface, one hairline
// accent-tinted border, no gradient, mesh, grain, sheen or glow layers.
// NOT RUN: real DOM interaction (no DOM library in the repo, same constraint
// as reminderPopup tests).
// Run: tsx --test apps/desktop/src/components/common/auroraCard.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AuroraCard } from "./AuroraCard.jsx";

function render(props = {}) {
  return renderToStaticMarkup(React.createElement(AuroraCard, props, React.createElement("span", { "data-testid": "kid" }, "hello")));
}

test("renders a flat surface with a hairline tinted border and children", () => {
  const html = render();
  assert.match(html, /border:1px solid #4F8EF745/);
  assert.match(html, /background:var\(--bg-card\)/);
  assert.match(html, /data-testid="kid">hello/);
  assert.match(html, /height:100%/);
});

test("no gradient, glow, blur or grain layers", () => {
  const html = render();
  assert.doesNotMatch(html, /gradient/);
  assert.doesNotMatch(html, /blur\(/);
  assert.doesNotMatch(html, /feTurbulence/);
  assert.doesNotMatch(html, /box-shadow/);
});

test("light and dark use the same flat surface token", () => {
  const light = render({ isLight: true });
  const dark = render({ isLight: false });
  assert.match(light, /background:var\(--bg-card\)/);
  assert.equal(light, dark);
});

test("accent, radius and padding pass through; a second accent adds no glow", () => {
  const html = render({ a1: "#10b981", a2: "#ec4899", radius: 18, pad: "10px" });
  assert.match(html, /border:1px solid #10b98145/);
  assert.doesNotMatch(html, /#ec4899/);
  assert.match(html, /border-radius:18px/);
  assert.match(html, /padding:10px/);
});

test("defaults: radius 12 and roomy padding; RTL changes nothing", () => {
  const rtl = render({ isAr: true });
  const ltr = render({ isAr: false });
  assert.match(ltr, /border-radius:12px/);
  assert.match(ltr, /padding:24px 20px/);
  assert.equal(rtl, ltr);
});
