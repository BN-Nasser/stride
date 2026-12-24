// List/folder names must use the full sidebar width: the hover-actions
// overlay (with its opaque background) stays hidden until hover/focus,
// and names wrap on word boundaries with no clamp, ellipsis, or
// mid-word breaking ("Work" must never render as "Wor / k").
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const sidebar = read("../../apps/desktop/src/layout/Sidebar/Sidebar.jsx");
const notesSidebar = read("../../apps/desktop/src/components/notes/Sidebar.jsx");

test("hover actions overlay is hidden, background included, until hover/focus", () => {
  assert.match(sidebar, /\.sidebar-row-actions\{opacity:0;pointer-events:none/);
  assert.match(sidebar, /\.sidebar-section:hover \.sidebar-row-actions,\.sidebar-section:focus-within \.sidebar-row-actions\{opacity:1;pointer-events:auto\}/);
  // folder, filter, and tag rows all use the overlay instead of in-flow buttons
  assert.equal((sidebar.match(/className="sidebar-row-actions"/g) || []).length, 3);
});

test("list names wrap on word boundaries, never clamped or broken mid-word", () => {
  for (const src of [sidebar, notesSidebar]) {
    assert.doesNotMatch(src, /WebkitLineClamp/);
    assert.doesNotMatch(src, /overflowWrap: "anywhere"/);
    assert.match(src, /overflowWrap: "normal", wordBreak: "normal", whiteSpace: "normal"/);
  }
  // folder + filter + tag name buttons in the lists sidebar
  assert.equal((sidebar.match(/overflowWrap: "normal"/g) || []).length, 3);
});
