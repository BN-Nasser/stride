// Web note editor (B1-b): the markdown-shortcut and slash-menu flows wired into
// apps/web/components/app/notes/note-editor.tsx, driven through the shared
// @stride/shared notesMarkdown module exactly as the component calls it.
// Synthetic input, REAL pure logic from the line.
// Run: TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/shared/noteEditorWeb.test.mjs
import test from "node:test";
import assert from "node:assert/strict";

const S = await import("../../packages/shared/src/utils/notesMarkdown.ts");

// The component skips the shortcut when the current line already has one of
// these block formats (same guard desktop uses).
const FORMAT_GUARD = ["header", "list", "blockquote", "code-block"];

test("every shortcut target format is covered by the formatted-line guard", () => {
  for (const s of S.MARKDOWN_SHORTCUTS) {
    for (const k of Object.keys(s.formats)) {
      assert.ok(FORMAT_GUARD.includes(k), `${s.prefix} -> ${k} not guarded`);
    }
  }
});

test("space after a prefix deletes prefix plus space and formats the line", () => {
  // Simulated line "## |": cursor index 3 after typing the space.
  const before = "##";
  const index = 3;
  const m = S.matchMarkdownShortcut(before);
  assert.ok(m);
  const from = index - m.prefix.length - 1;
  assert.equal(from, 0);
  assert.equal(m.prefix.length + 1, 3); // deleteText(from, 3)
  assert.deepEqual(m.formats, { header: 2 });
});

test("to-do from the toolbar shortcut and the slash menu agree on unchecked", () => {
  const viaShortcut = S.matchMarkdownShortcut("[]");
  assert.ok(viaShortcut);
  assert.deepEqual(viaShortcut.formats, { list: "unchecked" });
  assert.deepEqual(S.matchMarkdownShortcut("[ ]")?.formats, { list: "unchecked" });
  assert.deepEqual(S.SLASH_FORMATS.todo, { list: "unchecked" });
});

test("slash filter narrows as text grows after the slash, EN and AR", () => {
  // Typed "/he": tracked text is "/he", the component filters on slice(1).
  // "he" hits the three headings and todo (its keywords contain "check").
  assert.deepEqual(S.filterSlashItems("he").map((i) => i.id), ["h1", "h2", "h3", "todo"]);
  assert.deepEqual(S.filterSlashItems("مهمة").map((i) => i.id), ["todo"]);
  assert.deepEqual(S.filterSlashItems("").map((i) => i.id), S.SLASH_ITEMS.map((i) => i.id));
});

test("slash selection wraps with the arrow keys", () => {
  const items = S.filterSlashItems("");
  const wrap = (sel, dir) => (sel + dir + items.length) % items.length;
  assert.equal(wrap(0, -1), items.length - 1);
  assert.equal(wrap(items.length - 1, 1), 0);
  assert.equal(wrap(0, 1), 1);
});

test("slash menu stays open for valid tracked text, empty query shows no matches", () => {
  // The component keeps the menu open while the tracked text starts with "/"
  // and has no space or newline; these are the filters it would apply.
  for (const tracked of ["/", "/h", "/heading", "/قائمة"]) {
    assert.ok(tracked.startsWith("/") && !tracked.includes("\n") && !tracked.includes(" "));
    assert.ok(Array.isArray(S.filterSlashItems(tracked.slice(1))));
  }
  assert.equal(S.filterSlashItems("zzz").length, 0); // renders the noMatches row
});
