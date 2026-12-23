// Synced lists, local layer (synthetic data only). REAL logic against the shared module (via the seam); the backend is SIMULATED
// (in-memory docs). Real Firestore, real devices, the shared hook and live rules are NOT RUN.
// Run:
//   TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/desktop/syncedListsMigration.test.mjs
import test from "node:test";
import assert from "node:assert/strict";

const L = await import("../../apps/desktop/src/utils/stores/syncedListsLocal.js");
const S = await import("../../apps/desktop/src/utils/stores/syncedListsSeam.js");
const { BACKUP_KEYS, CORE_STORAGE_KEYS, BACKUP_EXTRAS, checkShape } = await import("../../apps/desktop/src/utils/backupKeys.js");

const NOW = 1_800_000_000_000;
const fakeIO = () => { const m = new Map(); return { m, get: (k) => (m.has(k) ? m.get(k) : null), set: (k, v) => { m.set(k, v); } }; };
const GROUP = { combinator: "and", rules: [{ field: "priority", op: "is", value: "high" }] };
const LEGACY = {
  savedFilters: [{ id: "sf_1", name: "High", group: GROUP, createdAt: 5 }, { id: "sf_2", name: "Also", group: GROUP, createdAt: 9 }],
  tagDefs: [{ id: "t1", name: "#work", color: null, pinned: true }, { id: "t2", name: "#home", color: null, pinned: false }],
  taskDefaults: { app: { priority: "medium" }, perList: { L1: { priority: "high" } } },
  calendarColorRules: { rules: [{ kind: "list", key: "L1", color: "#aabbcc" }, { kind: "tag", key: "work", color: "#112233" }], visible: ["L1"] },
};

test("new keys: distinct from legacy; the four envelopes are backup extras, the visible key is not", () => {
  const sets = Object.entries(L.LIST_KINDS);
  for (const [name, { key, legacyKey }] of sets) {
    assert.notEqual(key, legacyKey);
    assert.ok(key.startsWith("mlpv4_") && key.endsWith("_v1"), key);
    assert.deepEqual(BACKUP_EXTRAS[name], [key, "object"], name + " is a backup extra under its envelope key");
    assert.ok(!Object.values(CORE_STORAGE_KEYS).includes(key), key);
    assert.ok(!BACKUP_KEYS.includes(legacyKey) && !Object.values(BACKUP_EXTRAS).some(([k]) => k === legacyKey), "legacy key stays out: " + legacyKey);
    assert.equal(checkShape(name, { v: 1, owner: null, entries: {}, tombs: {} }), "");
    assert.equal(checkShape(name, { v: 2, owner: "u", entries: {}, tombs: {}, extra: 1 }), "", "newer format passes the outer check");
    for (const bad of [[], null, "x", { v: 1 }, { v: 1, entries: [], tombs: {} }]) assert.notEqual(checkShape(name, bad), "", name);
  }
  assert.equal(L.CALENDAR_VISIBLE_KEY, "mlpv4_calendar_visible");
  assert.deepEqual(BACKUP_EXTRAS.calendarVisible, [L.CALENDAR_VISIBLE_KEY, "object"], "visible is a synced setting");
  assert.ok(!Object.values(BACKUP_EXTRAS).some(([k]) => k === L.CALENDAR_VISIBLE_LEGACY_KEY), "legacy visible key stays out");
});

test("migration: each set migrates, is idempotent, and leaves the legacy bytes untouched", () => {
  for (const kind of Object.keys(L.LIST_KINDS)) {
    const io = fakeIO();
    const raw = JSON.stringify(LEGACY[kind]);
    io.set(L.LIST_KINDS[kind].legacyKey, raw);
    assert.equal(L.migrateStorage(io, kind).status, "migrated", kind);
    const env = JSON.parse(io.get(L.LIST_KINDS[kind].key));
    assert.equal(env.v, 1); assert.equal(env.owner, null); assert.deepEqual(env.tombs, {});
    assert.ok(Object.keys(env.entries).length >= 1, kind);
    assert.equal(io.get(L.LIST_KINDS[kind].legacyKey), raw, "legacy untouched");
    const before = io.get(L.LIST_KINDS[kind].key);
    assert.equal(L.migrateStorage(io, kind).status, "already");
    assert.equal(io.get(L.LIST_KINDS[kind].key), before);
  }
});

test("migration: view equals the old list (same order, same fields)", () => {
  const io = fakeIO();
  io.set(L.LIST_KINDS.savedFilters.legacyKey, JSON.stringify(LEGACY.savedFilters));
  L.migrateStorage(io, "savedFilters");
  assert.deepEqual(L.viewOf("savedFilters", JSON.parse(io.get(L.LIST_KINDS.savedFilters.key))), LEGACY.savedFilters);
  const t = L.planMigration("tagDefs", LEGACY.tagDefs);
  assert.deepEqual(L.viewOf("tagDefs", t).map((x) => x.id), ["t1", "t2"]);
  const d = L.viewOf("taskDefaults", L.planMigration("taskDefaults", LEGACY.taskDefaults));
  assert.equal(d.app.priority, "medium"); assert.equal(d.perList.L1.priority, "high");
  assert.deepEqual(L.viewOf("calendarColorRules", L.planMigration("calendarColorRules", LEGACY.calendarColorRules)).map((r) => r.key), ["L1", "work"]);
});

test("migration: calendar visible splits to the synced key; absent legacy yields empty envelopes", () => {
  const io = fakeIO();
  io.set(L.LIST_KINDS.calendarColorRules.legacyKey, JSON.stringify(LEGACY.calendarColorRules));
  L.migrateStorage(io, "calendarColorRules");
  assert.deepEqual(JSON.parse(io.get(L.CALENDAR_VISIBLE_KEY)), { visible: ["L1"] });
  assert.ok(!("visible" in JSON.parse(io.get(L.LIST_KINDS.calendarColorRules.key))));
  const empty = fakeIO();
  assert.equal(L.migrateStorage(empty, "tagDefs").status, "migrated");
  assert.deepEqual(JSON.parse(empty.get(L.LIST_KINDS.tagDefs.key)).entries, {});
});

test("migration: unreadable legacy writes nothing; failed write retries next time", () => {
  const io = fakeIO();
  io.set(L.LIST_KINDS.tagDefs.legacyKey, "{not json");
  assert.equal(L.migrateStorage(io, "tagDefs").status, "legacy-unreadable");
  assert.equal(io.get(L.LIST_KINDS.tagDefs.key), null);
  const lossy = fakeIO(); const realSet = lossy.set; lossy.set = () => {}; // store that drops writes
  lossy.m.set(L.LIST_KINDS.savedFilters.legacyKey, JSON.stringify(LEGACY.savedFilters));
  assert.equal(L.migrateStorage(lossy, "savedFilters").status, "retry");
  lossy.set = realSet;
  assert.equal(L.migrateStorage(lossy, "savedFilters").status, "migrated");
});

test("applyView: only changed entries get a new stamp; removals become tombstones", () => {
  let env = L.planMigration("savedFilters", LEGACY.savedFilters);
  const v = L.viewOf("savedFilters", env);
  const renamed = v.map((f) => (f.id === "sf_1" ? { ...f, name: "Urgent" } : f));
  env = L.applyView("savedFilters", env, renamed, NOW);
  assert.equal(env.entries.sf_1.updatedAt, NOW);
  assert.equal(env.entries.sf_2.updatedAt, 9);
  env = L.applyView("savedFilters", env, renamed.filter((f) => f.id !== "sf_2"), NOW + 1);
  assert.equal(env.entries.sf_2, undefined);
  assert.equal(env.tombs.sf_2, NOW + 1);
  const same = L.applyView("savedFilters", env, L.viewOf("savedFilters", env), NOW + 2);
  assert.deepEqual(same, env);
});

test("applyView: tags keep pin order, defaults keep app entry, rules keep order", () => {
  let env = L.emptyEnvelope ? L.emptyEnvelope("tagDefs") : S.emptyEnvelope("tagDefs");
  const tags = [{ id: "a", name: "#a", color: null, pinned: true }, { id: "b", name: "#b", color: null, pinned: true }, { id: "c", name: "#c", color: null, pinned: false }];
  env = L.applyView("tagDefs", env, tags, NOW);
  assert.deepEqual(L.viewOf("tagDefs", env).filter((t) => t.pinned).map((t) => t.id), ["a", "b"]);
  env = L.applyView("tagDefs", env, [tags[1], tags[0], tags[2]], NOW + 1);
  assert.deepEqual(L.viewOf("tagDefs", env).filter((t) => t.pinned).map((t) => t.id), ["b", "a"]);
  let d = S.emptyEnvelope("taskDefaults");
  d = L.applyView("taskDefaults", d, { app: { priority: "low" }, perList: { X: { priority: "high" } } }, NOW);
  d = L.applyView("taskDefaults", d, { app: { priority: "low" }, perList: {} }, NOW + 1);
  assert.equal(d.tombs["list:X"], NOW + 1);
  assert.ok(d.entries.app);
  d = L.applyView("taskDefaults", d, { perList: {} }, NOW + 2);
  assert.ok(d.entries.app, "app default is never deleted");
  let r = S.emptyEnvelope("calendarColorRules");
  const rules = [{ kind: "list", key: "A", color: "#aabbcc" }, { kind: "tag", key: "b", color: "#112233" }];
  r = L.applyView("calendarColorRules", r, rules, NOW);
  assert.deepEqual(L.viewOf("calendarColorRules", r), rules);
});

test("two devices (same account): edits to different entries both survive, in either merge order", () => {
  const base = L.planMigration("savedFilters", LEGACY.savedFilters);
  const devA = L.applyView("savedFilters", base, L.viewOf("savedFilters", base).map((f) => (f.id === "sf_1" ? { ...f, name: "A edit" } : f)), NOW);
  const devB = L.applyView("savedFilters", base, L.viewOf("savedFilters", base).map((f) => (f.id === "sf_2" ? { ...f, name: "B edit" } : f)), NOW + 5);
  const ab = S.mergeEnvelopes("savedFilters", devA, devB, NOW + 10);
  const ba = S.mergeEnvelopes("savedFilters", devB, devA, NOW + 10);
  assert.ok(ab.ok && ba.ok);
  assert.deepEqual(ab.env, ba.env);
  assert.deepEqual(L.viewOf("savedFilters", ab.env).map((f) => f.name), ["A edit", "B edit"]);
});

test("two devices: a delete beats an older edit, a newer edit beats an older delete", () => {
  const base = L.planMigration("savedFilters", LEGACY.savedFilters);
  const del = L.applyView("savedFilters", base, L.viewOf("savedFilters", base).filter((f) => f.id !== "sf_1"), NOW + 10);
  const oldEdit = L.applyView("savedFilters", base, L.viewOf("savedFilters", base).map((f) => (f.id === "sf_1" ? { ...f, name: "x" } : f)), NOW);
  const m1 = S.mergeEnvelopes("savedFilters", del, oldEdit, NOW + 20).env;
  assert.equal(m1.entries.sf_1, undefined);
  const newEdit = L.applyView("savedFilters", base, L.viewOf("savedFilters", base).map((f) => (f.id === "sf_1" ? { ...f, name: "y" } : f)), NOW + 30);
  const m2 = S.mergeEnvelopes("savedFilters", del, newEdit, NOW + 40).env;
  assert.equal(m2.entries.sf_1.name, "y");
  assert.equal(m2.tombs.sf_1, undefined);
});

test("two devices: same-name tags stay in storage but collapse to one in the view, and an edit clears the hidden duplicate", () => {
  const a = L.applyView("tagDefs", S.emptyEnvelope("tagDefs"), [{ id: "x1", name: "#same", color: null, pinned: false }], NOW);
  const b = L.applyView("tagDefs", S.emptyEnvelope("tagDefs"), [{ id: "x2", name: "#same", color: null, pinned: false }], NOW + 1);
  const m = S.mergeEnvelopes("tagDefs", a, b, NOW + 5).env;
  assert.equal(Object.keys(m.entries).length, 2); // shared merge keeps both (dedupe is view-only)
  const v = L.viewOf("tagDefs", m);
  assert.equal(v.length, 1);
  const after = L.applyView("tagDefs", m, v, NOW + 9); // UI writes back the one visible tag
  assert.equal(Object.keys(after.entries).length, 1);
  assert.equal(Object.keys(after.tombs).length, 1);
});

test("account isolation (SIMULATED cloud: one in-memory doc per uid)", () => {
  const cloud = new Map(); // uid -> { kind -> envelope }
  const push = (uid, kind, env) => {
    const doc = cloud.get(uid) || {};
    const cur = doc[kind] || S.emptyEnvelope(kind, uid);
    const stamped = S.setOwner(env, uid);
    const r = S.mergeEnvelopes(kind, cur, stamped, NOW);
    if (!r.ok) return r;
    cloud.set(uid, { ...doc, [kind]: r.env });
    return r;
  };
  const alice = L.planMigration("savedFilters", LEGACY.savedFilters);
  const bob = L.applyView("savedFilters", S.emptyEnvelope("savedFilters"), [{ id: "bob1", name: "Bob only", group: GROUP, createdAt: 1 }], NOW);
  assert.ok(push("uid-alice", "savedFilters", alice).ok);
  assert.ok(push("uid-bob", "savedFilters", bob).ok);
  assert.deepEqual(Object.keys(cloud.get("uid-alice").savedFilters.entries).sort(), ["sf_1", "sf_2"]);
  assert.deepEqual(Object.keys(cloud.get("uid-bob").savedFilters.entries), ["bob1"]);
  // A device signed in as bob whose local envelope is stamped alice must be refused, both ways.
  const staleAlice = S.setOwner(alice, "uid-alice");
  const r = S.mergeEnvelopes("savedFilters", S.setOwner(bob, "uid-bob"), staleAlice, NOW);
  assert.equal(r.ok, false); assert.equal(r.reason, "owner-mismatch");
  assert.deepEqual(Object.keys(cloud.get("uid-bob").savedFilters.entries), ["bob1"], "bob's doc never receives alice's data");
});

test("caps: oversize sets are rejected, normal sets pass", () => {
  assert.ok(S.validateCaps("savedFilters", L.planMigration("savedFilters", LEGACY.savedFilters)).ok);
  let env = S.emptyEnvelope("savedFilters");
  for (let i = 0; i < 101; i++) env = { ...env, entries: { ...env.entries, ["f" + i]: { name: "n", group: GROUP, createdAt: i, updatedAt: 1 } } };
  assert.equal(S.validateCaps("savedFilters", env).ok, false);
});

test("hostile envelope content is normalized away", () => {
  const raw = { v: 1, owner: "u", entries: { __proto__x: 1, ok: { name: "n", group: GROUP, createdAt: 1, updatedAt: NOW * 10 }, bad: "x" }, tombs: { constructor: 5, t: "no" } };
  const { env, dropped } = S.normalizeEnvelope("savedFilters", raw, NOW);
  assert.ok(dropped >= 3);
  assert.equal(env.entries.ok.updatedAt <= NOW + 300000, true);
});
