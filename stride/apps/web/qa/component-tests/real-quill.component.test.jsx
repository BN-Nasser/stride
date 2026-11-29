// REAL note-editor.tsx + REAL react-quill-new 3.8.3 / quill 2.0.3 (the versions resolved in the repo's pnpm-lock.yaml) in jsdom. See README.md.
const assert = require("node:assert/strict");
const React = require("react");
const { render, act, cleanup } = require("@testing-library/react");
const { Quill, default: ReactQuill } = require("react-quill-new");
const shared = require("./stubs.js");
import { NoteEditor } from "../../components/app/notes/note-editor";

const warnings = [];
for (const k of ["warn", "error", "log"]) { const o = console[k]; console[k] = (...a) => { const s = a.join(" "); if (/Cannot register/.test(s)) warnings.push(s); else o(...a); }; }
const sleep = (ms) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });
const qi = () => Quill.find(document.querySelector(".ql-container"));
const html = () => document.querySelector(".ql-editor").innerHTML;
function Host({ id }) { shared.useStrideStore((s) => s.notes); return <NoteEditor note={shared.__state.notes.find((n) => n.id === id)} />; }
let passed = 0, failed = 0;
async function test(name, fn) {
  cleanup(); shared.__resetShared(); shared.__setUid("uidA");
  try { await fn(); passed++; console.log("PASS " + name); } catch (e) { failed++; console.log("FAIL " + name + "\n  " + String(e.stack || e).split("\n").slice(0, 4).join("\n  ")); }
}
(async () => {
  await test("mount: stored value loads without an edit (no store write, no saving label)", async () => {
    render(<Host id="a" />); await sleep(700);
    assert.equal(html(), "<p>A0</p>");
    assert.deepEqual(shared.__state.updates, []);
    assert.ok(!document.body.textContent.includes("saving"));
  });
  await test("PROBE react-quill-new: value prop change and setContents('api') report onChange? (observed, asserted as observed)", async () => {
    const calls = [];
    const r = render(<ReactQuill theme="snow" value="<p>one</p>" onChange={(v, d, src) => calls.push(["onChange", src, v])} />);
    await sleep(100);
    calls.length = 0;
    r.rerender(<ReactQuill theme="snow" value="<p>two</p>" onChange={(v, d, src) => calls.push(["onChange", src, v])} />);
    await sleep(100);
    const afterValueProp = JSON.stringify(calls);
    calls.length = 0;
    await act(async () => { qi().setContents(qi().clipboard.convert({ html: "<p>three</p>" }), "api"); });
    await sleep(100);
    console.log("   value-prop change onChange calls: " + afterValueProp);
    console.log("   setContents(api) onChange calls:  " + JSON.stringify(calls));
    assert.equal(html(), "<p>three</p>");
  });
  await test("OBSERVED: a direct quill.setContents(...,'api') IS reported by onChange and saved as an edit (the app itself never calls it; it only passes the value prop)", async () => {
    render(<Host id="a" />); await sleep(300);
    await act(async () => { qi().setContents(qi().clipboard.convert({ html: "<p>programmatic</p>" }), "api"); });
    await sleep(700);
    assert.deepEqual(shared.__state.updates, [["a", "<p>programmatic</p>"]]);
  });
  await test("user edit saves once after the debounce", async () => {
    render(<Host id="a" />); await sleep(300);
    await act(async () => { qi().insertText(2, "XY", "user"); });
    await sleep(700);
    assert.deepEqual(shared.__state.updates, [["a", "<p>A0XY</p>"]]);
  });
  await test("remote update with no pending draft shows in the editor and is not echoed back", async () => {
    render(<Host id="a" />); await sleep(300);
    await act(async () => { shared.__remoteUpdate("a", "<p>REMOTE</p>"); }); await sleep(700);
    assert.equal(html(), "<p>REMOTE</p>");
    assert.deepEqual(shared.__state.updates, []);
  });
  await test("PENDING edit across a note switch (inside the debounce window): saved to a only, b untouched, b shows its own text", async () => {
    const r = render(<Host id="a" />); await sleep(300);
    await act(async () => { qi().insertText(2, "PEND", "user"); });
    // switch immediately: the 500ms-ish debounce has not fired yet
    r.rerender(<Host id="b" />);
    await sleep(900);
    console.log("   updates: " + JSON.stringify(shared.__state.updates) + "  editor: " + html());
    assert.deepEqual(shared.__state.updates, [["a", "<p>A0PEND</p>"]]);
    assert.equal(shared.__state.notes.find((n) => n.id === "b").html, "<p>B0</p>");
    assert.equal(html(), "<p>B0</p>");
  });
  await test("pending edit then unmount flushes to its own note", async () => {
    const r = render(<Host id="a" />); await sleep(300);
    await act(async () => { qi().insertText(2, "BYE", "user"); });
    r.unmount();
    assert.deepEqual(shared.__state.updates, [["a", "<p>A0BYE</p>"]]);
  });
  process.stdout.write("observed Quill register warnings: " + JSON.stringify([...new Set(warnings)]) + "\n");
  console.log("real-quill: " + passed + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
})();
