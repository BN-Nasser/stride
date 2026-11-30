// jsdom component checks for components/app/notes/note-editor.tsx (REAL source) against the stubs in ./stubs.js. See README.md for limits.
const { JSDOM } = require("jsdom");
const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost" });
global.window = dom.window; global.document = dom.window.document;
Object.defineProperty(global, "navigator", { value: dom.window.navigator, configurable: true }); // Node 22 has its own read-only navigator
global.IS_REACT_ACT_ENVIRONMENT = true;
const assert = require("node:assert/strict");
const { render, act, cleanup, fireEvent } = require("@testing-library/react");
const shared = require("./stubs.js");
import { NoteEditor } from "../../components/app/notes/note-editor";

const sleep = (ms) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });
const note = (id) => shared.__state.notes.find((n) => n.id === id);
const q = () => document.querySelector("[data-testid=q]");
const type = async (v) => { await act(async () => { fireEvent.change(q(), { target: { value: v } }); }); };
const text = () => document.body.textContent;
const btn = (label) => [...document.querySelectorAll("button")].find((b) => b.textContent === label);
let passed = 0, failed = 0;
async function test(name, fn) {
  cleanup(); shared.__resetShared(); shared.__setUid("uidA");
  try { await fn(); passed++; console.log("PASS " + name); } catch (e) { failed++; console.log("FAIL " + name + "\n  " + String(e.stack || e).split("\n").slice(0, 4).join("\n  ")); }
}
function Host({ id }) { shared.useStrideStore((s) => s.notes); return <NoteEditor note={note(id) || { id }} />; }

(async () => {
  await test("typing saves after the debounce and shows the neutral accepted label", async () => {
    render(<Host id="a" />);
    await type("<p>hello</p>"); assert.ok(text().includes("saving"));
    await sleep(600);
    assert.deepEqual(shared.__state.updates, [["a", "<p>hello</p>"]]);
    assert.ok(text().includes("Edit accepted"));
  });
  await test("switching notes within the debounce window writes the old note only", async () => {
    const r = render(<Host id="a" />);
    await type("<p>typed in a</p>");
    r.rerender(<Host id="b" />);
    await sleep(600);
    assert.deepEqual(shared.__state.updates, [["a", "<p>typed in a</p>"]]);
    assert.equal(note("b").html, "<p>B0</p>");
    assert.equal(q().value, "<p>B0</p>");
  });
  await test("unmount flushes the pending edit to its note", async () => {
    const r = render(<Host id="a" />);
    await type("<p>bye</p>");
    r.unmount();
    assert.deepEqual(shared.__state.updates, [["a", "<p>bye</p>"]]);
  });
  await test("a remote update while typing does not replace typed text, and flows in after the save", async () => {
    render(<Host id="a" />);
    await type("<p>mine</p>");
    await act(async () => { shared.__remoteUpdate("a", "<p>remote</p>"); });
    assert.equal(q().value, "<p>mine</p>");
    await sleep(600);
    assert.deepEqual(shared.__state.updates, [["a", "<p>mine</p>"]]);
    await act(async () => { shared.__remoteUpdate("a", "<p>remote2</p>"); });
    assert.equal(q().value, "<p>remote2</p>");
  });
  await test("failed save keeps the text, shows page-session wording, Apply edit retries", async () => {
    shared.__state.failUpdates = true;
    render(<Host id="a" />);
    await type("<p>keep</p>");
    await sleep(600);
    assert.equal(q().value, "<p>keep</p>");
    assert.ok(text().includes("only in this page session"));
    shared.__state.failUpdates = false;
    await act(async () => { fireEvent.click(btn("Apply edit")); });
    assert.deepEqual(shared.__state.updates, [["a", "<p>keep</p>"]]);
    assert.ok(text().includes("Edit accepted"));
  });
  await test("account switch A to B with a pending draft: not written, not shown under B", async () => {
    render(<Host id="a" />);
    await type("<p>A text</p>");
    await act(async () => { shared.__setUid("uidB"); });
    await sleep(600);
    assert.deepEqual(shared.__state.updates, []);
    assert.equal(q().value, "<p>A0</p>");
    assert.ok(!text().includes("page session"));
  });
  await test("account returns to A: draft restored as a hold and written only on Apply edit", async () => {
    render(<Host id="a" />);
    await type("<p>A text</p>");
    await act(async () => { shared.__setUid("uidB"); });
    await sleep(600);
    await act(async () => { shared.__setUid("uidA"); });
    assert.equal(q().value, "<p>A text</p>");
    assert.ok(text().includes("unsent edit"));
    await sleep(600);
    assert.deepEqual(shared.__state.updates, []);
    await act(async () => { fireEvent.click(btn("Apply edit")); });
    assert.deepEqual(shared.__state.updates, [["a", "<p>A text</p>"]]);
  });
  await test("sign out: the old account draft is not written as signed-out", async () => {
    render(<Host id="a" />);
    await type("<p>A text</p>");
    await act(async () => { shared.__setUid(null); });
    await sleep(600);
    assert.deepEqual(shared.__state.updates, []);
    assert.equal(q().value, "<p>A0</p>");
  });
  await test("Use current version drops the held draft", async () => {
    shared.__state.failUpdates = true;
    render(<Host id="a" />);
    await type("<p>drop me</p>");
    await sleep(600);
    shared.__state.failUpdates = false;
    await act(async () => { fireEvent.click(btn("Use current version")); });
    assert.equal(q().value, "<p>A0</p>");
    assert.ok(!text().includes("page session"));
  });
  console.log("note-editor: " + passed + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
})();
