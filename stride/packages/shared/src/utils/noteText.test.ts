// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test"; import assert from "node:assert/strict";
import { htmlToText, noteStats, noteOutline, findInNote, noteRowPreview, foldArabic } from "./noteText";
test("text + stats incl Arabic", () => {
  const h = "<h1>عنوان</h1><p>Hello &amp; world <b>again</b></p><ul><li>one</li><li>two</li></ul>";
  assert.equal(htmlToText(h), "عنوان\nHello & world again\none\ntwo");
  assert.equal(noteStats(h).words, 6); assert.equal(noteStats("").words, 0); assert.equal(noteStats("<p>a</p>").minutes, 1);
});
test("outline", () => assert.deepEqual(noteOutline("<h2>A <i>b</i></h2><p>x</p><h1>C</h1>").map((o) => [o.level, o.text]), [[2, "A b"], [1, "C"]]));
test("find: case, whole word, arabic marks", () => {
  assert.equal(findInNote("<p>Cat cat concat</p>", "cat").length, 3);
  assert.equal(findInNote("<p>Cat cat concat</p>", "cat", { wholeWord: true }).length, 2);
  assert.equal(findInNote("<p>Cat cat</p>", "cat", { caseSensitive: true }).length, 1);
  assert.equal(findInNote("<p>مُحَمَّد محمد</p>", "محمد").length, 2);
  assert.equal(findInNote("<p>x</p>", "  ").length, 0);
});
test("note row preview: an html-only note shows text, never markup", () => {
  const p = noteRowPreview({ body: "", html: '<h1 class="ql-direction-rtl">promet engineering</h1><p>Tokens and Cost</p>' }, 80);
  assert.equal(p.includes("<"), false);
  assert.match(p, /promet engineering/);
});
test("note row preview: a stored body wins over the html", () => {
  assert.equal(noteRowPreview({ body: "hello  world", html: "<p>ignored</p>" }, 80), "hello world");
});
test("note row preview: truncates with an ellipsis", () => {
  const p = noteRowPreview({ body: "a".repeat(200) }, 10);
  assert.equal(p.length, 11);
  assert.ok(p.endsWith("\u2026"));
});
test("note row preview: an empty note previews empty, not markup", () => {
  assert.equal(noteRowPreview({ body: "", html: "<p><br></p>" }, 80), "");
  assert.equal(noteRowPreview(null, 80), "");
});

test("find returns offsets in the text the reader sees, even with Arabic diacritics", () => {
  const html = "<p>مُحَمَّد قال: محمد</p>";
  const plain = htmlToText(html);
  const hits = findInNote(html, "محمد");
  assert.equal(hits.length, 2);
  // the span covers the visible word, marks included, and folds back to the query
  for (const h of hits) assert.equal(foldArabic(plain.slice(h.start, h.end)), "محمد");
  const ascii = htmlToText("<p>Cat cat concat</p>");
  const cat = findInNote("<p>Cat cat concat</p>", "cat", { wholeWord: true });
  assert.deepEqual(cat.map(h => ascii.slice(h.start, h.end)), ["Cat", "cat"]);
});

test("a note preview never cuts an emoji in half", () => {
  const p = noteRowPreview({ body: "🌱🌱🌱🌱🌱", html: "" }, 3);
  assert.equal(p, "🌱🌱🌱…");
  assert.equal(Array.from(p).length, 4);
});

test("plain text keeps which checklist items are done", () => {
  const html = '<ul><li data-list="checked">milk</li><li data-list="unchecked">bread</li></ul>';
  assert.equal(htmlToText(html), "\u2611 milk\n\u2610 bread");
  assert.equal(htmlToText('<ol><li data-list="ordered">first</li></ol>'), "\u2022 first");
  // a list item with no Quill kind stays a bare line, so older notes read as before
  assert.equal(htmlToText("<ul><li>one</li></ul>"), "one");
  assert.equal(noteStats(html).words, 2);
});

test("search still finds words in a checklist note, with the boxes in the text", () => {
  const html = '<ul><li data-list="unchecked">buy milk</li><li data-list="checked">call the bank</li></ul>';
  const plain = htmlToText(html);
  assert.equal(plain, "\u2610 buy milk\n\u2611 call the bank");
  const hits = findInNote(html, "bank");
  assert.equal(hits.length, 1);
  assert.equal(plain.slice(hits[0].start, hits[0].end), "bank");
  // and the box marker is not treated as part of the word
  assert.equal(findInNote(html, "buy", { wholeWord: true }).length, 1);
});
