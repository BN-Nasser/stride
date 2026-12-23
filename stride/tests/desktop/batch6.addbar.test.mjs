// Batch 6: add-bar prefs (input shape, Enter behavior, hide/show fields). Pure logic, REAL in Node. Synthetic data only.
// Run: /usr/bin/tsx --test tests/desktop/batch6.addbar.test.mjs
import test from "node:test";
import assert from "node:assert/strict";

const m = new Map();
const store = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), clear: () => m.clear() };
globalThis.localStorage = store;
globalThis.window = { localStorage: store };

const S = await import("../../apps/desktop/src/utils/stores/addBarPrefsStore.js");

test("old saved prefs still load and get defaults for the new fields", () => {
  const p = S.normalizeAddBarPrefs({ order: ["note", "due"], inputStyle: "outline", templates: [] });
  assert.equal(p.inputStyle, "outline");
  assert.deepEqual(p.hidden, []);
  assert.equal(p.shape, "single");
  assert.equal(p.enterMode, "enter-adds");
  assert.equal(p.rows, 3);
  const d = S.normalizeAddBarPrefs(null);
  assert.deepEqual(d.order, S.ADD_BAR_FIELD_IDS);
});

test("normalize rejects bad values", () => {
  const p = S.normalizeAddBarPrefs({ hidden: ["note", "bogus", "note", 5], shape: "round", enterMode: "x", rows: 99 });
  assert.deepEqual(p.hidden, ["note"]);
  assert.equal(p.shape, "single");
  assert.equal(p.enterMode, "enter-adds");
  assert.equal(p.rows, 8);
  assert.equal(S.normalizeAddBarPrefs({ rows: 0 }).rows, 2);
  assert.equal(S.normalizeAddBarPrefs({ rows: "abc" }).rows, 3);
});

test("toggle hides a field without losing its place in the order", () => {
  let p = S.normalizeAddBarPrefs(null);
  p = S.moveAddBarField(p, "tags", -1);
  const before = p.order.slice();
  p = S.toggleAddBarField(p, "tags", false);
  assert.deepEqual(p.hidden, ["tags"]);
  assert.deepEqual(p.order, before);
  assert.ok(!S.visibleAddBarFields(p).includes("tags"));
  assert.equal(S.visibleAddBarFields(p).length, S.ADD_BAR_FIELD_IDS.length - 1);
  p = S.toggleAddBarField(p, "tags", false);
  assert.deepEqual(p.hidden, ["tags"]);
  p = S.toggleAddBarField(p, "tags", true);
  assert.deepEqual(p.hidden, []);
  assert.deepEqual(S.visibleAddBarFields(p), before);
  assert.deepEqual(S.toggleAddBarField(p, "nope", false).hidden, []);
});

test("shape and Enter mode setters reject junk", () => {
  let p = S.normalizeAddBarPrefs(null);
  p = S.setAddBarShape(p, "card");
  assert.equal(p.shape, "card");
  assert.equal(S.setAddBarShape(p, "blob").shape, "card");
  p = S.setAddBarEnterMode(p, "enter-newline");
  assert.equal(p.enterMode, "enter-newline");
  assert.equal(S.setAddBarEnterMode(p, "zzz").enterMode, "enter-newline");
});

test("prefs persist through write and read, and templates and order survive", async () => {
  let p = S.normalizeAddBarPrefs(null);
  p = S.setAddBarShape(S.toggleAddBarField(p, "location", false), "multi");
  p = S.saveAddBarTemplate(p, "Weekly report", { priority: "high", note: "n" });
  S.writeAddBarPrefs(p);
  const back = S.readAddBarPrefs();
  assert.equal(back.shape, "multi");
  assert.deepEqual(back.hidden, ["location"]);
  assert.equal(back.templates.length, 1);
  assert.equal(back.templates[0].name, "Weekly report");
  await new Promise((r) => setTimeout(r, 20)); // the synced-key write is async, like every app-store write
  assert.ok(m.has(S.ADD_BAR_PREFS_KEY));
  assert.ok(S.ADD_BAR_PREFS_KEY.startsWith("mlpv4_"), "prefs write to the synced key");
});
