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
  const state = { scope: "in", existing: new Set(["a", "b"]), failNext: false };
  const saver = new NoteDraftSaver({
    save: (id, html) => {
      if (state.failNext) throw new Error("boom");
      saves.push([id, html]);
    },
    exists: (id) => state.existing.has(id),
    scope: () => state.scope,
    onStatus: (id, s) => status.push([id, s]),
    setTimer: (fn, ms) => {
      const t = { fn, ms, live: true };
      timers.push(t);
      return t;
    },
    clearTimer: (t) => (t.live = false),
    ...over,
  });
  const fire = () => timers.filter((t) => t.live).forEach((t) => ((t.live = false), t.fn()));
  return { saver, saves, status, state, timers, fire };
}

test("debounce: edits collapse into one save of the latest html", () => {
  const { saver, saves, fire, timers } = setup();
  saver.edit("a", "<p>1</p>");
  saver.edit("a", "<p>12</p>");
  assert.equal(timers.filter((t) => t.live).length, 1);
  assert.equal(timers[0].ms, 450);
  fire();
  assert.deepEqual(saves, [["a", "<p>12</p>"]]);
  assert.equal(saver.draft("a"), undefined);
});
test("switch within the debounce window: flush writes the old note, never the new one", () => {
  const { saver, saves } = setup();
  saver.edit("a", "<p>typed in a</p>");
  saver.flush(); // what the editor does when note.id changes
  saver.edit("b", "<p>typed in b</p>");
  saver.flush();
  assert.deepEqual(saves, [["a", "<p>typed in a</p>"], ["b", "<p>typed in b</p>"]]);
});
test("unmount flush saves the pending edit once, timer is stopped", () => {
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
test("failed save keeps the draft, reports error, and flush does not retry it", () => {
  const { saver, saves, status, state, fire } = setup();
  state.failNext = true;
  saver.edit("a", "<p>keep me</p>");
  fire();
  assert.equal(saver.draft("a"), "<p>keep me</p>");
  assert.equal(saver.hasFailed("a"), true);
  assert.deepEqual(status.at(-1), ["a", "error"]);
  state.failNext = false;
  saver.flush();
  assert.equal(saves.length, 0);
  assert.equal(shouldAdoptStoreHtml({ hasUnsavedDraft: saver.draft("a") !== undefined, draftHtml: "", storeHtml: "<p>remote</p>" }), false);
});
test("retry after a failure writes the kept draft and clears it", () => {
  const { saver, saves, status, state, fire } = setup();
  state.failNext = true;
  saver.edit("a", "<p>keep me</p>");
  fire();
  state.failNext = false;
  saver.retry("a");
  assert.deepEqual(saves, [["a", "<p>keep me</p>"]]);
  assert.equal(saver.draft("a"), undefined);
  assert.deepEqual(status.at(-1), ["a", "saved"]);
});
test("typing again after a failure clears the failed flag and schedules a save", () => {
  const { saver, saves, state, fire } = setup();
  state.failNext = true;
  saver.edit("a", "<p>1</p>");
  fire();
  state.failNext = false;
  saver.edit("a", "<p>12</p>");
  assert.equal(saver.hasFailed("a"), false);
  fire();
  assert.deepEqual(saves, [["a", "<p>12</p>"]]);
});
test("a failure on note a does not block saving note b", () => {
  const { saver, saves, state, fire } = setup();
  state.failNext = true;
  saver.edit("a", "<p>a</p>");
  fire();
  state.failNext = false;
  saver.edit("b", "<p>b</p>");
  fire();
  assert.deepEqual(saves, [["b", "<p>b</p>"]]);
  assert.equal(saver.draft("a"), "<p>a</p>");
});
test("sign out or account change: a draft started under another scope is not written, stays recoverable", () => {
  const { saver, saves, status, state, fire } = setup();
  saver.edit("a", "<p>x</p>");
  state.scope = "out";
  fire();
  assert.equal(saves.length, 0);
  assert.equal(saver.draft("a"), "<p>x</p>");
  assert.deepEqual(status.at(-1), ["a", "error"]);
  saver.retry("a"); // explicit user retry adopts the current scope
  assert.deepEqual(saves, [["a", "<p>x</p>"]]);
});
test("a note that no longer exists drops its draft without writing", () => {
  const { saver, saves, state, fire } = setup();
  saver.edit("a", "<p>x</p>");
  state.existing.delete("a");
  fire();
  assert.equal(saves.length, 0);
  assert.equal(saver.draft("a"), undefined);
});
test("discard removes a failed draft", () => {
  const { saver, state, fire } = setup();
  state.failNext = true;
  saver.edit("a", "<p>x</p>");
  fire();
  saver.discard("a");
  assert.equal(saver.draft("a"), undefined);
  assert.equal(saver.hasFailed("a"), false);
});
console.log(passed + " tests passed");
