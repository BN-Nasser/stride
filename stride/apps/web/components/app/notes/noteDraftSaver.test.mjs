import assert from "node:assert/strict";
import { NoteDraftSaver, shouldAdoptStoreHtml } from "./noteDraftSaver.ts";

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log("PASS " + name);
}

function setup(over = {}) {
  const saves = [];
  const status = [];
  const timers = [];
  const state = { owner: "uidA", existing: new Set(["a", "b"]), failNext: false };
  const store = new Map();
  const make = () =>
    new NoteDraftSaver({
      save: (id, html) => {
        if (state.failNext) throw new Error("boom");
        saves.push([state.owner, id, html]);
      },
      exists: (id) => state.existing.has(id),
      owner: () => state.owner,
      onStatus: (id, s) => status.push([id, s]),
      store,
      setTimer: (fn, ms) => {
        const t = { fn, ms, live: true };
        timers.push(t);
        return t;
      },
      clearTimer: (t) => (t.live = false),
      ...over,
    });
  const saver = make();
  const fire = () => timers.filter((t) => t.live).forEach((t) => ((t.live = false), t.fn()));
  return { saver, make, saves, status, state, timers, fire, store };
}

test("debounce: edits collapse into one save of the latest html", () => {
  const { saver, saves, fire, timers } = setup();
  saver.edit("a", "<p>1</p>");
  saver.edit("a", "<p>12</p>");
  assert.equal(timers.filter((t) => t.live).length, 1);
  assert.equal(timers[0].ms, 450);
  fire();
  assert.deepEqual(saves, [["uidA", "a", "<p>12</p>"]]);
  assert.equal(saver.draft("a"), undefined);
});
test("switch within the debounce window: flush writes the old note, never the new one", () => {
  const { saver, saves } = setup();
  saver.edit("a", "<p>typed in a</p>");
  saver.flush();
  saver.edit("b", "<p>typed in b</p>");
  saver.flush();
  assert.deepEqual(saves.map((s) => s.slice(1)), [["a", "<p>typed in a</p>"], ["b", "<p>typed in b</p>"]]);
});
test("unmount flush saves once and the timer is stopped", () => {
  const { saver, saves, fire } = setup();
  saver.edit("a", "<p>x</p>");
  saver.flush();
  fire();
  assert.equal(saves.length, 1);
});
test("remote update mid-typing: unsaved draft blocks adopting, then clears after the save", () => {
  const { saver, fire } = setup();
  saver.edit("a", "<p>local</p>");
  assert.equal(shouldAdoptStoreHtml({ hasUnsavedDraft: saver.draft("a") !== undefined, draftHtml: "<p>local</p>", storeHtml: "<p>remote</p>" }), false);
  fire();
  assert.equal(shouldAdoptStoreHtml({ hasUnsavedDraft: saver.draft("a") !== undefined, draftHtml: "<p>local</p>", storeHtml: "<p>remote2</p>" }), true);
  assert.equal(shouldAdoptStoreHtml({ hasUnsavedDraft: false, draftHtml: "x", storeHtml: "x" }), false);
});
test("failed save keeps the draft with hold=error and flush does not retry it", () => {
  const { saver, saves, status, state, fire } = setup();
  state.failNext = true;
  saver.edit("a", "<p>keep me</p>");
  fire();
  assert.equal(saver.draft("a"), "<p>keep me</p>");
  assert.equal(saver.holdReason("a"), "error");
  assert.deepEqual(status.at(-1), ["a", "error"]);
  state.failNext = false;
  saver.flush();
  assert.equal(saves.length, 0);
});
test("retry writes the kept draft and clears it", () => {
  const { saver, saves, status, state, fire } = setup();
  state.failNext = true;
  saver.edit("a", "<p>keep me</p>");
  fire();
  state.failNext = false;
  saver.retry("a");
  assert.deepEqual(saves, [["uidA", "a", "<p>keep me</p>"]]);
  assert.equal(saver.draft("a"), undefined);
  assert.deepEqual(status.at(-1), ["a", "saved"]);
});
test("typing again after a failure replaces the draft and saves it", () => {
  const { saver, saves, state, fire } = setup();
  state.failNext = true;
  saver.edit("a", "<p>1</p>");
  fire();
  state.failNext = false;
  saver.edit("a", "<p>12</p>");
  assert.equal(saver.holdReason("a"), null);
  fire();
  assert.deepEqual(saves.map((s) => s.slice(1)), [["a", "<p>12</p>"]]);
});
test("a failure on note a does not block saving note b", () => {
  const { saver, saves, state, fire } = setup();
  state.failNext = true;
  saver.edit("a", "<p>a</p>");
  fire();
  state.failNext = false;
  saver.edit("b", "<p>b</p>");
  fire();
  assert.deepEqual(saves.map((s) => s.slice(1)), [["b", "<p>b</p>"]]);
  assert.equal(saver.draft("a"), "<p>a</p>");
});
test("a note that no longer exists drops its draft without writing", () => {
  const { saver, saves, state, fire } = setup();
  saver.edit("a", "<p>x</p>");
  state.existing.delete("a");
  fire();
  assert.equal(saves.length, 0);
  assert.equal(saver.draft("a"), undefined);
});
test("discard removes a held draft", () => {
  const { saver, state, fire } = setup();
  state.failNext = true;
  saver.edit("a", "<p>x</p>");
  fire();
  saver.discard("a");
  assert.equal(saver.draft("a"), undefined);
});
test("account switch A to B: A's pending draft is not written, not visible under B, and B's own notes are untouched", () => {
  const { saver, saves, state, fire } = setup();
  saver.edit("a", "<p>A's text</p>");
  state.owner = "uidB";
  fire();
  assert.equal(saves.length, 0);
  assert.equal(saver.draft("a"), undefined);
  assert.equal(saver.holdReason("a"), null);
});
test("account switch keeps A's draft; when A returns it is restored as a hold, never auto-written", () => {
  const { saver, saves, status, state, fire } = setup();
  saver.edit("a", "<p>A's text</p>");
  state.owner = "uidB";
  fire();
  state.owner = "uidA";
  saver.adoptOwner();
  assert.equal(saver.draft("a"), "<p>A's text</p>");
  assert.equal(saver.holdReason("a"), "restored");
  assert.deepEqual(status.at(-1), ["a", "error"]);
  saver.flush();
  assert.equal(saves.length, 0);
  saver.retry("a");
  assert.deepEqual(saves, [["uidA", "a", "<p>A's text</p>"]]);
});
test("same note id in two accounts keeps two separate drafts", () => {
  const { saver, saves, state } = setup();
  saver.edit("a", "<p>A</p>");
  state.owner = "uidB";
  saver.edit("a", "<p>B</p>");
  saver.flush();
  assert.deepEqual(saves, [["uidB", "a", "<p>B</p>"]]);
  state.owner = "uidA";
  assert.equal(saver.draft("a"), "<p>A</p>");
});
test("logout (owner becomes null): the old account's draft is not reclassified or written as signed-out", () => {
  const { saver, saves, state, fire } = setup();
  saver.edit("a", "<p>A</p>");
  state.owner = null;
  fire();
  assert.equal(saves.length, 0);
  assert.equal(saver.draft("a"), undefined);
  state.owner = "uidA";
  assert.equal(saver.draft("a"), "<p>A</p>");
});
test("draft typed under null (before auth or as guest) is written only while owner is still null, and held once a uid appears", () => {
  const { saver, saves, state, fire } = setup();
  state.owner = null;
  saver.edit("a", "<p>guest</p>");
  fire();
  assert.deepEqual(saves, [[null, "a", "<p>guest</p>"]]);
  saver.edit("b", "<p>early</p>");
  state.owner = "uidX";
  fire();
  assert.equal(saves.length, 1);
  assert.equal(saver.draft("b"), undefined);
  state.owner = null;
  assert.equal(saver.draft("b"), "<p>early</p>");
});
test("drafts survive the editor unmounting when the store map is shared (a new saver sees them)", () => {
  const { saver, make, state } = setup();
  saver.edit("a", "<p>A</p>");
  state.owner = "uidB";
  const next = make();
  state.owner = "uidA";
  next.adoptOwner();
  assert.equal(next.draft("a"), "<p>A</p>");
  assert.equal(next.holdReason("a"), "restored");
});
console.log(passed + " tests passed");
