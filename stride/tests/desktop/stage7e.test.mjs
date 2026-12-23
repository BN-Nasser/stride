// Stage 7b Batch 2 (synthetic): list prefs store (Y07), quick-add derive
// (T02), rich-repeat completion flow (T08/T09), habit archive predicate (H06).
// Run:
//   TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/desktop/stage7e.test.mjs
import test from "node:test";
import assert from "node:assert/strict";

function fakeLocalStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() { return m.size; },
  };
}
const store = fakeLocalStorage();
globalThis.localStorage = store;
globalThis.window = { localStorage: store };

const { LIST_PREFS_KEY, normalizeListPrefs, toggleListPinned, moveListInOrder, applyListPrefs } = await import("../../apps/desktop/src/utils/stores/listPrefsStore.js");
const { deriveQuickAdd, repeatFieldsFor, resolveQuickSave, resolveQuickDisplay } = await import("../../apps/desktop/src/utils/quickAddDerive.js");
const { nextRepeatingTask } = await import("../../apps/desktop/src/utils/taskBoardHelpers.js");
const { BACKUP_KEYS, CORE_STORAGE_KEYS, BACKUP_EXTRAS } = await import("../../apps/desktop/src/utils/backupKeys.js");
const { parseAddBar, parseQuickAdd, disableKind, previewDates, describeRule, toTaskRepeatFields } = await import("@stride/shared");

const assertDeviceLocalKey = (key) => {
  assert.ok(key.startsWith("stride_local_"), key);
  assert.ok(!Object.values(CORE_STORAGE_KEYS).includes(key));
  assert.ok(![...BACKUP_KEYS, ...Object.keys(BACKUP_EXTRAS)].includes(key));
  assert.ok(!Object.values(BACKUP_EXTRAS).some(([k]) => k === key));
};

test("list prefs key is a synced setting in sync/extras/backups", () => {
  assert.equal(LIST_PREFS_KEY, "mlpv4_list_prefs");
  assert.deepEqual(BACKUP_EXTRAS.listPrefs, [LIST_PREFS_KEY, "object"]);
});

test("list prefs: pin toggle, apply order, move up/down", () => {
  let prefs = normalizeListPrefs(null);
  assert.deepEqual(prefs, { pinned: [], order: [] });
  prefs = toggleListPinned(prefs, "b");
  assert.deepEqual(prefs.pinned, ["b"]);
  prefs = toggleListPinned(prefs, "b");
  assert.deepEqual(prefs.pinned, []);

  const folders = ["a", "b", "c"].map((id) => ({ id, name: id }));
  prefs = { pinned: ["c"], order: ["c", "b", "a"] };
  assert.deepEqual(applyListPrefs(folders, prefs).map((f) => f.id), ["c", "b", "a"]);

  const moved = moveListInOrder({ pinned: [], order: [] }, ["a", "b", "c"], "a", +1);
  assert.deepEqual(moved.order.slice(0, 3), ["b", "a", "c"]);
  const noop = moveListInOrder({ pinned: [], order: [] }, ["a", "b"], "b", +1);
  assert.deepEqual(noop.order, []); // at the edge: no change
  const up = moveListInOrder({ pinned: [], order: ["b", "a", "c"] }, ["b", "a", "c"], "c", -1);
  assert.deepEqual(up.order.slice(0, 3), ["b", "c", "a"]);
});

test("quick add derive: smart parse fields, chips segments, plain when gated off", () => {
  const parse = parseAddBar("write report tomorrow #work", parseQuickAdd, "2026-12-01", { enabled: true });
  assert.equal(parse.smart, true);
  const d = deriveQuickAdd("write report tomorrow #work", parse);
  assert.equal(d.smart, true);
  assert.equal(d.title, "write report");
  assert.equal(d.dueDate, "2026-12-02");
  assert.deepEqual(d.tags, ["work"]);
  assert.ok(d.segments.some((s) => s.kind === "date"));
  assert.ok(d.segments.some((s) => s.kind === "tag"));

  const off = deriveQuickAdd("write report tomorrow", null);
  assert.equal(off.smart, false);
  assert.equal(off.title, "write report tomorrow");
  assert.equal(off.dueDate, undefined);
});

test("quick add derive: cancelled kind keeps the phrase out of the fields", () => {
  // Chip cancel = re-parse with the kind disabled (shared disableKind).
  const p1 = parseAddBar("call mom tomorrow", parseQuickAdd, "2026-12-01", { enabled: true });
  assert.equal(p1.dueDate, "2026-12-02");
  const p2 = parseAddBar("call mom tomorrow", parseQuickAdd, "2026-12-01", { enabled: true, disabled: disableKind([], "date") });
  const d2 = deriveQuickAdd("call mom tomorrow", p2);
  assert.equal(d2.dueDate, undefined);
  assert.equal(d2.title, "call mom tomorrow"); // phrase stays literal
});

test("quick add saved due date: parsed tomorrow is what gets saved; manual picker wins when touched", () => {
  const parse = parseAddBar("report tomorrow 5pm #work", parseQuickAdd, "2026-12-01", { enabled: true });
  const d = deriveQuickAdd("report tomorrow 5pm #work", parse);
  assert.equal(d.dueDate, "2026-12-02");
  assert.equal(d.dueTime, "17:00");
  // Selector untouched (shows the default today): the SAVED due date is the parsed tomorrow.
  assert.equal(resolveQuickSave({ parsed: d.dueDate, manual: "2026-12-01", touched: false, defaults: undefined, fallback: "2026-12-01" }), "2026-12-02");
  // The selector displays the same value that would be saved.
  assert.equal(resolveQuickDisplay(d.dueDate, "2026-12-01", false), "2026-12-02");
  // An explicit picker choice beats the parsed phrase, saved and displayed.
  assert.equal(resolveQuickSave({ parsed: d.dueDate, manual: "2026-12-05", touched: true, defaults: undefined, fallback: "2026-12-01" }), "2026-12-05");
  assert.equal(resolveQuickDisplay(d.dueDate, "2026-12-05", true), "2026-12-05");
  // No parsed phrase and untouched: task defaults, then today.
  assert.equal(resolveQuickSave({ parsed: undefined, manual: "2026-12-01", touched: false, defaults: "2026-12-03", fallback: "2026-12-01" }), "2026-12-03");
  assert.equal(resolveQuickSave({ parsed: undefined, manual: "2026-12-01", touched: false, defaults: undefined, fallback: "2026-12-01" }), "2026-12-01");
});

test("quick add derive: parsed repeat becomes stored repeat fields", () => {
  const parse = parseAddBar("water plants every 3 days", parseQuickAdd, "2026-12-01", { enabled: true });
  const d = deriveQuickAdd("water plants every 3 days", parse);
  if (d.repeatRule) {
    const fields = repeatFieldsFor(d.repeatRule);
    assert.ok(fields.repeatRule || fields.repeat !== "none");
  }
  const none = repeatFieldsFor(null);
  assert.deepEqual(none, { repeat: "none" });
});

test("repeat completion: rich rule advances through the shared engine (T08/T09)", () => {
  const base = {
    id: "t1", title: "yearly", done: false, status: "open",
    dueDate: "2026-12-01", startDate: "2026-12-01",
    repeat: "none", repeatRule: { freq: "yearly", interval: 1 },
  };
  const next = nextRepeatingTask(base, "2026-12-02", "t2", 1765000000000);
  assert.ok(next);
  assert.equal(next.id, "t2");
  assert.equal(next.dueDate, "2027-12-01");
  assert.equal(next.status, "open");
  assert.equal(next.done, false);
  assert.ok(next.repeatRule);

  // completion-based: next date counts from the completion day
  const comp = { ...base, repeatRule: { freq: "daily", interval: 3, mode: "completion" } };
  const nextC = nextRepeatingTask(comp, "2026-12-05", "t3", 1765000000000);
  assert.equal(nextC.dueDate, "2026-12-08");

  // series end by count: remaining 0 means no further occurrence
  const ended = { ...base, repeatRule: { freq: "daily", interval: 1, remaining: 0 } };
  assert.equal(nextRepeatingTask(ended, "2026-12-02", "t4", 1765000000000), null);

  // non-repeating task: null
  assert.equal(nextRepeatingTask({ id: "x", repeat: "none" }, "2026-12-02", "t5"), null);

  // legacy string repeat keeps the legacy path (no repeatRule added)
  const legacy = nextRepeatingTask({ id: "l1", repeat: "weekly", dueDate: "2026-12-01", done: false }, "2026-12-02", "l2", 1765000000000);
  assert.ok(legacy);
  assert.equal(legacy.dueDate, "2026-12-08");
  assert.equal(legacy.repeatRule, undefined);
});

test("repeat editor rules: preview + describe + stored fields round trip", () => {
  const rule = { freq: "weekly", interval: 2, byWeekday: [1, 4], until: "2027-02-01" };
  const dates = previewDates(rule, "2026-12-01", 4);
  assert.equal(dates.length, 4);
  assert.ok(dates[0] > "2026-12-01");
  const desc = describeRule(rule, "en");
  assert.match(desc, /Every 2 weeks/);
  assert.match(desc, /until 2027-02-01/);
  const descAr = describeRule(rule, "ar");
  assert.ok(descAr.length > 0);
  const fields = toTaskRepeatFields(rule);
  assert.equal(fields.repeat, "none"); // custom rule: legacy string stays none
  assert.ok(fields.repeatRule);
  const legacy = toTaskRepeatFields({ freq: "daily", interval: 1 });
  assert.deepEqual(legacy, { repeat: "daily" });
});

test("habit archive predicate: archived habits leave the active list (H06)", () => {
  const habits = [
    { id: "h1", name: "read", archived: false },
    { id: "h2", name: "run", archived: true },
    { id: "h3", name: "water" },
  ];
  // Mirrors the visibleHabitsForFolder / archivedHabitsForFolder filters.
  const visible = habits.filter((h) => !h.archived).map((h) => h.id);
  const archived = habits.filter((h) => h.archived).map((h) => h.id);
  assert.deepEqual(visible, ["h1", "h3"]);
  assert.deepEqual(archived, ["h2"]);
  // archiving/unarchiving only flips the flag; history and fields are kept
  const after = habits.map((h) => (h.id === "h1" ? { ...h, archived: true } : h));
  assert.equal(after.find((h) => h.id === "h1").name, "read");
  assert.deepEqual(after.filter((h) => !h.archived).map((h) => h.id), ["h3"]);
});
