// Run: tsx scripts/noteSanitizeLists.check.mts  (Quill 2 list HTML -> nested ul/ol for export)
import assert from "node:assert/strict";
import { sanitizeNoteHtml as S } from "../lib/noteSanitize.ts";
const ui = '<span class="ql-ui" contenteditable="false"></span>';
const li = (t: string, k: string, c = "") => `<li data-list="${k}"${c ? ` class="${c}"` : ""}>${ui}${t}</li>`;
// bullet, checked, unchecked, ordered mixed in one <ol> (how Quill 2 stores them)
assert.equal(S(`<ol>${li("a", "bullet")}${li("b", "checked")}${li("c", "unchecked")}${li("d", "ordered")}${li("e", "ordered")}</ol>`),
  "<ul><li>a</li><li>\u2611 b</li><li>\u2610 c</li></ul><ol><li>d</li><li>e</li></ol>");
// nesting by ql-indent-N
assert.equal(S(`<ol>${li("a", "ordered")}${li("b", "ordered", "ql-indent-1")}${li("c", "ordered", "ql-indent-2")}${li("d", "ordered")}</ol>`),
  "<ol><li>a<ol><li>b<ol><li>c</li></ol></li></ol></li><li>d</li></ol>");
assert.equal(S(`<ol>${li("a", "bullet")}${li("b", "bullet", "ql-indent-1")}${li("c", "ordered", "ql-indent-1")}${li("d", "bullet")}</ol>`),
  "<ul><li>a<ul><li>b</li></ul><ol><li>c</li></ol></li><li>d</li></ul>");
// a list that starts indented still produces a well formed tree
assert.equal(S(`<ol>${li("x", "bullet", "ql-indent-1")}</ol>`), "<ul><li><ul><li>x</li></ul></li></ul>");
// direction/alignment classes on li survive, indent class is consumed, ql-ui and data-list never leak
const r = S(`<ol>${li("ب", "bullet", "ql-direction-rtl ql-align-right ql-indent-1")}</ol>`);
assert.ok(/ql-direction-rtl ql-align-right/.test(r) && !/ql-indent|ql-ui|data-list/.test(r), r);
// Quill 1 style lists and plain text are unchanged
assert.equal(S("<ul><li>one<li>two</ul>"), "<ul><li>one</li><li>two</li></ul>");
assert.equal(S("<ol><li>1</li></ol><p>t</p>"), "<ol><li>1</li></ol><p>t</p>");
// hostile data-list values are dropped
assert.ok(!/data-list/.test(S('<ol><li data-list="x&quot; onclick=&quot;1">a</li></ol>')));
assert.ok(!/onclick/.test(S('<ol><li data-list="x&quot; onclick=&quot;1">a</li></ol>')));
console.log("noteSanitizeLists checks passed");
