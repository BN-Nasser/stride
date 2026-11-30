// Formatting and paste probe for NOTE_EDITOR_FORMATS with the pinned real react-quill-new 3.8.3 / quill 2.0.3 in jsdom. See README.md for limits.
const assert = require("node:assert/strict");
const React = require("react");
const { render, act, cleanup } = require("@testing-library/react");
const { Quill, default: ReactQuill } = require("react-quill-new");
const shared = require("./stubs.js");
import { NoteEditor } from "../../components/app/notes/note-editor";

const D = Quill.import("attributors/style/direction"); D.whitelist = ["rtl", "ltr"]; Quill.register(D, true);
// Same list as note-editor.tsx NOTE_EDITOR_FORMATS now (no "bullet"); WITH adds the old redundant entry.
const WITHOUT = ["header", "bold", "italic", "underline", "strike", "list", "blockquote", "code-block", "link", "align", "direction"];
const WITH = [...WITHOUT.slice(0, 6), "bullet", ...WITHOUT.slice(6)];
const warn = [];
for (const k of ["warn", "error"]) console[k] = (...a) => warn.push(a.join(" "));
const sleep = (ms) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });
const qi = () => Quill.find(document.querySelector(".ql-container"));
let passed = 0, failed = 0;
async function test(name, fn) {
  cleanup(); warn.length = 0; shared.__resetShared(); shared.__setUid("uidA");
  try { await fn(); passed++; process.stdout.write("PASS " + name + "\n"); } catch (e) { failed++; process.stdout.write("FAIL " + name + "\n  " + String(e.stack || e).split("\n").slice(0, 4).join("\n  ") + "\n"); }
}
async function formats(list) {
  render(<ReactQuill theme="snow" value="<p>one</p><p>two</p>" formats={list} />); await sleep(100);
  const q = qi(), out = {};
  await act(async () => { q.formatLine(0, 1, "list", "bullet", "user"); }); out.bullet = q.root.innerHTML;
  await act(async () => { q.formatLine(0, 1, "list", false, "user"); q.formatLine(0, 1, "list", "ordered", "user"); }); out.ordered = q.root.innerHTML;
  await act(async () => { q.formatLine(0, 1, "list", false, "user"); q.formatLine(0, 1, "direction", "rtl", "user"); }); out.rtl = q.root.innerHTML;
  await act(async () => { q.formatLine(0, 1, "direction", false, "user"); q.formatLine(0, 1, "align", "center", "user"); }); out.align = q.root.innerHTML;
  return out;
}
// jsdom has no ClipboardEvent/DataTransfer: a plain Event carrying a minimal clipboardData is dispatched at the editor root, which runs Quill's real paste handler.
async function paste(list, htmlText) {
  const changes = [];
  render(<ReactQuill theme="snow" value="<p></p>" formats={list} onChange={(v) => changes.push(v)} />); await sleep(100);
  const q = qi(); q.focus(); q.setSelection(0, 0, "api");
  const ev = new window.Event("paste", { bubbles: true, cancelable: true });
  ev.clipboardData = { types: ["text/html", "text/plain"], files: [], items: [], getData: (t) => (t === "text/html" ? htmlText : "x") };
  await act(async () => { q.root.dispatchEvent(ev); await new Promise((r) => setTimeout(r, 200)); });
  return { html: q.root.innerHTML, defaultPrevented: ev.defaultPrevented };
}
(async () => {
  await test("formatLine bullet/ordered/rtl/align: identical HTML with and without 'bullet'", async () => {
    const a = await formats(WITHOUT); cleanup();
    const b = await formats(WITH);
    assert.deepEqual(a, b);
    assert.ok(a.bullet.includes('data-list="bullet"') && a.ordered.includes('data-list="ordered"') && a.rtl.includes("direction: rtl") && a.align.includes("ql-align-center"));
  });
  await test("'bullet' in formats only adds the register warning", async () => {
    warn.length = 0; await formats(WITHOUT); const w1 = warn.slice(); cleanup(); warn.length = 0; await formats(WITH); const w2 = warn.slice();
    assert.equal(w1.filter((s) => /Cannot register/.test(s)).length, 0);
    assert.ok(w2.some((s) => /Cannot register "bullet"/.test(s)));
  });
  await test("PASTE <ul> bullet HTML through Quill's paste handler: same result with and without 'bullet'", async () => {
    const h = "<ul><li>alpha</li><li>beta</li></ul>";
    const a = await paste(WITHOUT, h); cleanup();
    const b = await paste(WITH, h);
    process.stdout.write("   pasted: " + a.html + "\n");
    assert.equal(a.html, b.html);
    assert.ok(a.html.includes('data-list="bullet"') && a.html.includes("alpha") && a.html.includes("beta"));
  });
  await test("the real NoteEditor mounts with no 'Cannot register' warning", async () => {
    render(<NoteEditor note={shared.__state.notes[0]} />); await sleep(300);
    assert.equal(warn.filter((s) => /Cannot register/.test(s)).length, 0);
  });
  process.stdout.write("real-quill-formats: " + passed + " passed, " + failed + " failed\n");
  process.exit(failed ? 1 : 0);
})();
