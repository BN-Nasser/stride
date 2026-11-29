// Plain-node regression tests for the web nav resolution.
// Run: node --experimental-strip-types navConfig.test.mjs
import assert from "node:assert/strict";
import { resolveNav, isActiveRoute, DEFAULT_SIDE_IDS, DEFAULT_BOTTOM_IDS, BOTTOM_SLOTS } from "./navConfig.ts";

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log("PASS " + name);
}

test("no settings: default side list, default bottom bar with More", () => {
  for (const s of [undefined, {}]) {
    const r = resolveNav(s);
    assert.deepEqual(r.side, DEFAULT_SIDE_IDS);
    assert.deepEqual(r.bottom, DEFAULT_BOTTOM_IDS);
    assert.equal(r.showMore, true);
    assert.deepEqual(r.extra, []);
  }
});

test("explicit side order is honored and Settings is appended when missing", () => {
  const r = resolveNav({ sideNavOrder: ["notes", "tasks", "today"], sideNavVisible: ["notes", "tasks", "today"] });
  assert.deepEqual(r.side, ["notes", "tasks", "today", "settings"]);
});

test("pages the config never mentions are offered as extra, not inserted", () => {
  const r = resolveNav({ sideNavOrder: ["today", "tasks"], sideNavVisible: ["today", "tasks"] });
  assert.deepEqual(r.side, ["today", "tasks", "settings"]);
  assert.ok(r.extra.includes("courses"));
  assert.ok(r.extra.includes("calendar"));
  assert.ok(!r.extra.includes("settings"));
});

test("a page the user explicitly hid (in order, not visible) is neither side nor extra", () => {
  const r = resolveNav({ sideNavOrder: ["today", "calendar", "tasks"], sideNavVisible: ["today", "tasks"] });
  assert.deepEqual(r.side, ["today", "tasks", "settings"]);
  assert.ok(!r.extra.includes("calendar"));
});

test("unknown and desktop-only ids are ignored, duplicates collapse", () => {
  const r = resolveNav({ sideNavOrder: ["next7", "tasks", "pomodoro", "tasks", "bogus", "today"], sideNavVisible: [] });
  assert.deepEqual(r.side, ["tasks", "today", "settings"]);
});

test("non-array or non-string config entries do not throw", () => {
  const r = resolveNav({ sideNavOrder: "tasks", sideNavVisible: [1, null, "tasks"], bottomNavOrder: { a: 1 } });
  assert.deepEqual(r.side, ["tasks", "settings"]);
  assert.deepEqual(r.bottom, DEFAULT_BOTTOM_IDS);
  assert.equal(r.showMore, true);
});

test("bottom bar: explicit More in the list shows the More button", () => {
  const r = resolveNav({ bottomNavOrder: ["today", "tasks", "more"], bottomNavVisible: ["today", "tasks", "more"] });
  assert.deepEqual(r.bottom, ["today", "tasks"]);
  assert.equal(r.showMore, true);
});

test("bottom bar: exactly the slot count without More stays as configured", () => {
  const ids = ["today", "tasks", "habits", "notes", "stats"];
  const r = resolveNav({ bottomNavOrder: ids, bottomNavVisible: ids });
  assert.deepEqual(r.bottom, ids);
  assert.equal(r.showMore, false);
  assert.equal(r.bottom.length, BOTTOM_SLOTS);
});

test("bottom bar: too many items keep the first four and add More", () => {
  const ids = ["today", "tasks", "habits", "notes", "stats", "graph"];
  const r = resolveNav({ bottomNavOrder: ids, bottomNavVisible: ids });
  assert.deepEqual(r.bottom, ["today", "tasks", "habits", "notes"]);
  assert.equal(r.showMore, true);
});

test("bottom bar: More plus five pages still fits in five slots", () => {
  const ids = ["today", "tasks", "habits", "notes", "stats", "more"];
  const r = resolveNav({ bottomNavOrder: ids, bottomNavVisible: ids });
  assert.equal(r.bottom.length + (r.showMore ? 1 : 0), BOTTOM_SLOTS);
  assert.deepEqual(r.bottom, ["today", "tasks", "habits", "notes"]);
});

test("bottom bar: only unsupported ids falls back to the default bar with More", () => {
  const r = resolveNav({ bottomNavOrder: ["next7", "pomodoro"], bottomNavVisible: ["next7", "pomodoro"] });
  assert.deepEqual(r.bottom, DEFAULT_BOTTOM_IDS);
  assert.equal(r.showMore, true);
});

test("visible ids missing from order are appended; visible filters order", () => {
  const r = resolveNav({ bottomNavOrder: ["today", "tasks", "habits"], bottomNavVisible: ["tasks", "notes"] });
  assert.deepEqual(r.bottom, ["tasks", "notes"]);
});

test("isActiveRoute: /app is exact, others match nested paths but not prefixes of a longer name", () => {
  assert.equal(isActiveRoute("/app", "/app"), true);
  assert.equal(isActiveRoute("/app/tasks", "/app"), false);
  assert.equal(isActiveRoute("/app/tasks", "/app/tasks"), true);
  assert.equal(isActiveRoute("/app/tasks/123", "/app/tasks"), true);
  assert.equal(isActiveRoute("/app/tasksx", "/app/tasks"), false);
  assert.equal(isActiveRoute(null, "/app"), false);
});

console.log(passed + " tests passed");
