// Web storage layer for the four synced lists (synthetic data only). REAL logic from @stride/shared, in-memory storage.
// No Firestore, no auth, no browser: SIMULATED storage, NOT RUN against a real device or backend.
// Run: TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/shared/syncedListsWeb.test.mjs
import test from "node:test";
import assert from "node:assert/strict";

const W = await import("../../apps/web/lib/syncedListsWeb.ts");
const NOW = 1_800_000_000_000;
const mem = () => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, v); } }; };

test("keys match the desktop key names", () => {
  assert.deepEqual(W.WEB_LIST_KEYS, {
    savedFilters: "mlpv4_saved_filters_v1",
    tagDefs: "mlpv4_tag_defs_v1",
    taskDefaults: "mlpv4_task_defaults_v1",
    calendarColorRules: "mlpv4_calendar_color_rules_v1",
  });
});

test("missing key reads as empty envelope", () => {
  for (const k of W.SYNCED_KINDS) {
    const r = W.readList(mem(), k, NOW);
    assert.equal(r.status, "empty");
    assert.deepEqual(Object.keys(r.env.entries), []);
  }
});

test("upsert then read: saved filter round-trips and shows in the view", () => {
  const s = mem();
  const grp = { combinator: "and", rules: [{ field: "priority", op: "is", value: "high" }] };
  assert.equal(W.upsertLocal(s, "savedFilters", "sf_1", { name: "High", group: grp, createdAt: 5 }, NOW), true);
  const r = W.readList(s, "savedFilters", NOW + 1);
  assert.equal(r.status, "ok");
  const v = W.viewOfList("savedFilters", r.env);
  assert.equal(v.length, 1);
  assert.equal(v[0].id, "sf_1");
  assert.equal(v[0].name, "High");
});

test("delete leaves a tombstone and removes the entry", () => {
  const s = mem();
  W.upsertLocal(s, "calendarColorRules", "list:L1", { kind: "list", key: "L1", color: "#aabbcc", pos: 0 }, NOW);
  assert.equal(W.deleteLocal(s, "calendarColorRules", "list:L1", NOW + 5), true);
  const env = W.readList(s, "calendarColorRules", NOW + 6).env;
  assert.deepEqual(Object.keys(env.entries), []);
  assert.ok("list:L1" in env.tombs);
});

test("unreadable stored text is never overwritten", () => {
  const s = mem();
  s.setItem(W.WEB_LIST_KEYS.tagDefs, "{not json");
  assert.equal(W.readList(s, "tagDefs", NOW).status, "unreadable");
  assert.equal(W.upsertLocal(s, "tagDefs", "t1", { name: "#work", color: null, pinned: false, pinOrder: 0 }, NOW), false);
  assert.equal(W.deleteLocal(s, "tagDefs", "t1", NOW), false);
  assert.equal(s.getItem(W.WEB_LIST_KEYS.tagDefs), "{not json");
});

test("write failure is reported and storage is not half-written", () => {
  const s = mem();
  const bad = { getItem: s.getItem, setItem: () => { throw new Error("quota"); } };
  assert.equal(W.upsertLocal(bad, "taskDefaults", "app", { priority: "medium" }, NOW), false);
  assert.equal(s.m.size, 0);
});

test("a write that does not read back identically returns false", () => {
  const lossy = { getItem: () => null, setItem: () => {} };
  assert.equal(W.upsertLocal(lossy, "taskDefaults", "app", { priority: "medium" }, NOW), false);
});

test("oversized entry never throws and never leaves unreadable text", () => {
  const s = mem();
  const big = { name: "x".repeat(20000), group: { combinator: "and", rules: [] }, createdAt: 1 };
  const ok = W.upsertLocal(s, "savedFilters", "sf_big", big, NOW);
  assert.equal(typeof ok, "boolean");
  const raw = s.getItem(W.WEB_LIST_KEYS.savedFilters);
  if (raw !== null) assert.doesNotThrow(() => JSON.parse(raw));
});
