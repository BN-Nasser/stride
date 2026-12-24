// List/folder names are one line: show what fits the current panel
// width, hide the rest behind an ellipsis, reveal more as the panel is
// dragged wider, and show the full name in a hover tooltip. The
// hover-actions overlay stays hidden until hover/focus.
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

test("list names are one line with ellipsis and a full-name tooltip", () => {
  for (const src of [sidebar, notesSidebar]) {
    assert.doesNotMatch(src, /WebkitLineClamp/);
    assert.match(src, /whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"/);
    assert.match(src, /title=\{f\.name\}/);
  }
  // folder + filter + tag name buttons in the lists sidebar
  assert.equal((sidebar.match(/textOverflow: "ellipsis", lineHeight: 1\.35/g) || []).length, 3);
});
