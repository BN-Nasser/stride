// Shared notes markdown shortcuts and slash items (synthetic input, REAL pure logic). Desktop re-exports the same module.
// Run: TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/shared/notesMarkdown.test.mjs
import test from "node:test";
import assert from "node:assert/strict";

const S = await import("../../packages/shared/src/utils/notesMarkdown.ts");
const D = await import("../../apps/desktop/src/utils/notesMarkdown.js");

test("desktop re-export is the shared module", () => {
  for (const k of ["MARKDOWN_SHORTCUTS", "matchMarkdownShortcut", "SLASH_ITEMS", "SLASH_FORMATS", "filterSlashItems"]) assert.equal(D[k], S[k], k);
});
test("shortcuts map prefixes to block formats", () => {
  assert.deepEqual(S.matchMarkdownShortcut("#"), { prefix: "#", formats: { header: 1 } });
  assert.deepEqual(S.matchMarkdownShortcut("##").formats, { header: 2 });
  assert.deepEqual(S.matchMarkdownShortcut("-").formats, { list: "bullet" });
  assert.deepEqual(S.matchMarkdownShortcut("1.").formats, { list: "ordered" });
  assert.deepEqual(S.matchMarkdownShortcut("[ ]").formats, { list: "unchecked" });
  assert.deepEqual(S.matchMarkdownShortcut(">").formats, { blockquote: true });
  assert.deepEqual(S.matchMarkdownShortcut("```").formats, { "code-block": true });
});
test("no match for plain text, partial prefixes or null", () => {
  assert.equal(S.matchMarkdownShortcut("hello"), null);
  assert.equal(S.matchMarkdownShortcut("####"), null);
  assert.equal(S.matchMarkdownShortcut(null), null);
});
test("a match returns a copy, not the shared object", () => {
  const a = S.matchMarkdownShortcut("#"); a.formats.header = 9;
  assert.equal(S.matchMarkdownShortcut("#").formats.header, 1);
});
test("slash filter: empty returns all in order, EN and AR queries match", () => {
  assert.deepEqual(S.filterSlashItems("").map((i) => i.id), S.SLASH_ITEMS.map((i) => i.id));
  assert.deepEqual(S.filterSlashItems("quote").map((i) => i.id), ["quote"]);
  assert.deepEqual(S.filterSlashItems("اقتباس").map((i) => i.id), ["quote"]);
  assert.equal(S.filterSlashItems("zzz").length, 0);
});
test("every slash item has a format", () => {
  for (const it of S.SLASH_ITEMS) assert.ok(S.SLASH_FORMATS[it.id], it.id);
});
