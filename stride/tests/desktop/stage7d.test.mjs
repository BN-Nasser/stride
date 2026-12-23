// Stage 7b Batch 1 (synthetic): countdown store, smart-list modes store,
// smartFilter "tomorrow" + matchesSmartList sharing, matrix view mapping,
// stats insights. Run:
//   TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/desktop/stage7d.test.mjs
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

const { COUNTDOWNS_KEY, normalizeCountdown, normalizeCountdowns } = await import("../../apps/desktop/src/utils/stores/countdownStore.js");
const { SMART_LIST_MODES_KEY, SMART_LIST_IDS, normalizeSmartListModes } = await import("../../apps/desktop/src/utils/stores/smartListStore.js");
const { BACKUP_KEYS, CORE_STORAGE_KEYS, BACKUP_EXTRAS } = await import("../../apps/desktop/src/utils/backupKeys.js");
const { matchesSmartList } = await import("../../apps/desktop/src/hooks/useTaskFilters.js");
const { habitDoneDaysAll, focusYearGrid } = await import("../../apps/desktop/src/utils/statsInsights.js");
const { buildMatrix, DEFAULT_MATRIX_VIEW, dayCount, turningAge, sortCountdowns, isSmartListVisible } = await import("@stride/shared");

const assertDeviceLocalKey = (key) => {
  assert.ok(key.startsWith("stride_local_"), key);
  assert.ok(!Object.values(CORE_STORAGE_KEYS).includes(key));
  assert.ok(![...BACKUP_KEYS, ...Object.keys(BACKUP_EXTRAS)].includes(key));
  assert.ok(!Object.values(BACKUP_EXTRAS).some(([k]) => k === key));
};

test("countdown key stays device-local; smart-list modes are a synced setting", () => {
  assertDeviceLocalKey(COUNTDOWNS_KEY);
  assert.equal(SMART_LIST_MODES_KEY, "mlpv4_smart_list_modes");
  assert.deepEqual(BACKUP_EXTRAS.smartListModes, [SMART_LIST_MODES_KEY, "object"]);
});

test("countdown normalization drops invalid entries and defaults enums", () => {
  assert.equal(normalizeCountdown(null), null);
  assert.equal(normalizeCountdown({ id: "x", title: "", date: "2027-01-10" }), null);
  assert.equal(normalizeCountdown({ id: "x", title: "No date" }), null);
  const ok = normalizeCountdown({ id: "c1", title: "  Trip  ", date: "2027-02-01", type: "bogus", repeat: "yearly", pinned: true, showInToday: "7" });
  assert.deepEqual(ok, { id: "c1", title: "Trip", date: "2027-02-01", type: "countdown", repeat: "yearly", pinned: true, showInToday: "7" });
  assert.deepEqual(normalizeCountdowns("nope"), []);
  assert.equal(normalizeCountdowns([{ id: "a", title: "A", date: "2027-01-01" }, { bad: 1 }]).length, 1);
});

test("shared countdown math used by the panel", () => {
  const c = { id: "c1", title: "T", date: "2027-01-12", type: "countdown", repeat: "none" };
  assert.equal(dayCount(c, "2027-01-10"), 2);
  assert.equal(dayCount(c, "2027-01-12"), 0);
  const bday = { id: "c2", title: "B", date: "2001-08-29", type: "birthday", repeat: "yearly" };
  assert.equal(turningAge(bday, "2027-08-29"), 26);
  const sorted = sortCountdowns([
    { id: "far", title: "F", date: "2027-03-01", type: "countdown", repeat: "none" },
    { id: "pin", title: "P", date: "2027-06-01", type: "countdown", repeat: "none", pinned: true },
    { id: "near", title: "N", date: "2027-01-11", type: "countdown", repeat: "none" },
  ], "2027-01-10");
  assert.equal(sorted[0].id, "pin");
  assert.equal(sorted[1].id, "near");
});

test("smart list modes normalize every known id; 'all' is not a mode", () => {
  assert.ok(!SMART_LIST_IDS.includes("all"));
  assert.ok(SMART_LIST_IDS.includes("tomorrow"));
  const m = normalizeSmartListModes({ today: "hide", pinned: "showIfNotEmpty", tomorrow: "junk" });
  assert.equal(m.today, "hide");
  assert.equal(m.pinned, "showIfNotEmpty");
  assert.equal(m.tomorrow, "show");
  assert.equal(Object.keys(m).length, SMART_LIST_IDS.length);
  assert.equal(isSmartListVisible("show", 0), true);
  assert.equal(isSmartListVisible("hide", 5), false);
  assert.equal(isSmartListVisible("showIfNotEmpty", 0), false);
  assert.equal(isSmartListVisible("showIfNotEmpty", 2), true);
});

test("matchesSmartList: tomorrow and today use the passed day keys", () => {
  const day = "2027-01-10";
  const tmr = "2027-01-11";
  assert.ok(matchesSmartList({ dueDate: tmr }, "tomorrow", "", day, tmr));
  assert.ok(!matchesSmartList({ dueDate: day }, "tomorrow", "", day, tmr));
  assert.ok(matchesSmartList({ dueDate: day }, "today", "", day, tmr));
  assert.ok(!matchesSmartList({}, "today", "", day, tmr));
  assert.ok(matchesSmartList({ priority: "high" }, "high", "", day, tmr));
  assert.ok(!matchesSmartList({ priority: "low" }, "high", "", day, tmr));
  assert.ok(matchesSmartList({ pinned: true }, "pinned", "", day, tmr));
  assert.ok(matchesSmartList({ repeat: "daily" }, "repeating", "", day, tmr));
  assert.ok(!matchesSmartList({ repeat: "none" }, "repeating", "", day, tmr));
  assert.ok(matchesSmartList({}, "unknown_id", "", day, tmr)); // unhandled ids match everything
  assert.ok(matchesSmartList({ tags: ["x"] }, "tag", "", day, tmr)); // tag with no value matches everything
  assert.ok(!matchesSmartList({ tags: ["y"] }, "tag", "x", day, tmr));
});

test("matrix view maps folderId as the list rule field and splits quadrants", () => {
  const today = "2027-01-10";
  const tasks = [
    { id: "q1", done: false, priority: "high", dueDate: "2027-01-11", folderId: "f1" },
    { id: "q2", done: false, priority: "high", dueDate: "2027-03-01", folderId: "f2" },
    { id: "q3", done: false, priority: "low", dueDate: "2027-01-09", folderId: "f1" },
    { id: "q4", done: false, priority: "low", dueDate: "", folderId: "f2" },
    { id: "done", done: true, priority: "high", dueDate: "2027-01-10", folderId: "f1" },
  ];
  const m = buildMatrix(DEFAULT_MATRIX_VIEW, tasks, today);
  assert.deepEqual(m[1], ["q1"]);
  assert.deepEqual(m[2], ["q2"]);
  assert.deepEqual(m[3], ["q3"]); // overdue counts as urgent
  assert.deepEqual(m[4], ["q4"]);
  const listView = { ...DEFAULT_MATRIX_VIEW, important: { kind: "list", folderId: "f1" } };
  const m2 = buildMatrix(listView, tasks, today);
  // q1 and q3 are both in f1 (important) and due within 2 days / overdue (urgent).
  assert.deepEqual(m2[1], ["q1", "q3"]);
  assert.deepEqual(m2[3], []);
  assert.deepEqual(m2[4], ["q2", "q4"]);
});

test("habitDoneDaysAll reads the day-first habHist shape", () => {
  const hist = {
    "2027-01-08": { h1: true },
    "2027-01-09": { h1: false, h2: true },
    "2027-01-10": { h1: false },
  };
  assert.deepEqual(habitDoneDaysAll(hist), ["2027-01-08", "2027-01-09"]);
  assert.deepEqual(habitDoneDaysAll(null), []);
});

test("focusYearGrid starts weeks on Saturday and ends at the end day", () => {
  // 2027-01-10 is a Sunday; its Saturday is 2027-01-09.
  const grid = focusYearGrid({ "2027-01-09": 600, "2027-01-10": 300 }, "2027-01-10", 2);
  assert.equal(grid.length, 2);
  assert.equal(grid[1][0].day, "2027-01-09");
  assert.equal(grid[1][0].secs, 600);
  assert.equal(grid[1][1].day, "2027-01-10");
  assert.equal(grid[1][1].secs, 300);
  assert.equal(grid[1].length, 7);
  const firstWeekStart = new Date(`${grid[0][0].day}T00:00:00Z`).getUTCDay();
  assert.equal(firstWeekStart, 6); // Saturday
  assert.deepEqual(focusYearGrid({}, "not-a-day"), []);
});
