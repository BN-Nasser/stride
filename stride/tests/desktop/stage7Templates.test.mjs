// Item 2 (synthetic): device-local task templates store: persistence
// round-trip, name dedupe on save, corrupt storage fallback, and the
// whitelist guarantee that synced-only or secret fields never persist.
// Run:
//   TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/desktop/stage7Templates.test.mjs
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

const {
  TASK_TEMPLATES_KEY,
  normalizeTaskTemplates,
  readTaskTemplates,
  writeTaskTemplates,
  upsertTaskTemplate,
  removeTaskTemplate,
  renameTaskTemplate,
} = await import("../../apps/desktop/src/utils/stores/taskTemplatesStore.js");

test("key is stride_local_taskTemplates (out of sync, extras and backups)", () => {
  assert.equal(TASK_TEMPLATES_KEY, "stride_local_taskTemplates");
  assert.equal(TASK_TEMPLATES_KEY.startsWith("stride_local_"), true);
});

test("empty storage reads an empty map; corrupt JSON falls back to empty", () => {
  assert.deepEqual(readTaskTemplates(), {});
  store.setItem(TASK_TEMPLATES_KEY, "{not json");
  assert.deepEqual(readTaskTemplates(), {});
  store.removeItem(TASK_TEMPLATES_KEY);
});

test("save, read back, rename, delete round-trip", () => {
  const now = 1733000000000;
  let seq = 0;
  const makeId = () => `tpl_h_${++seq}`;
  let m = upsertTaskTemplate({}, "Morning", { title: "Start day", priority: "high", tags: ["a"] }, now, makeId);
  m = writeTaskTemplates(m, now);
  const back = readTaskTemplates(now);
  assert.deepEqual(back, m, "persisted bytes read back identical");
  const id = Object.keys(back)[0];
  assert.equal(id, "tpl_h_1");
  const renamed = writeTaskTemplates(renameTaskTemplate(back, id, "Morning routine", now + 1), now + 1);
  assert.equal(readTaskTemplates(now + 1)[id].name, "Morning routine");
  const after = writeTaskTemplates(removeTaskTemplate(renamed, id, now + 2), now + 2);
  assert.deepEqual(readTaskTemplates(now + 2), {});
  assert.deepEqual(after, {});
});

test("overwrite by same name keeps one entry, its id and createdAt", () => {
  const now = 1733000000000;
  let seq = 0;
  const makeId = () => `tpl_o_${++seq}`;
  let m = upsertTaskTemplate({}, "Report", { title: "v1" }, now, makeId);
  m = upsertTaskTemplate(m, "report", { title: "v2" }, now + 10, makeId);
  assert.equal(Object.keys(m).length, 1);
  const t = Object.values(m)[0];
  assert.equal(t.id, "tpl_o_1");
  assert.equal(t.createdAt, now);
  assert.equal(t.updatedAt, now + 10);
  assert.equal(t.draft.title, "v2");
  assert.equal(t.name, "report", "latest name wins");
});

test("synced-only and secret fields can never persist, even when smuggled in a whole task", () => {
  const now = 1733000000000;
  let seq = 0;
  const makeId = () => `tpl_s_${++seq}`;
  const wholeTask = {
    id: "task_1",
    title: "Pay rent",
    priority: "high",
    folderId: "folder_x",
    pageId: "page_y",
    done: true,
    createdAt: 111,
    completedOn: "2026-11-30",
    sectionId: "sec_1",
    password: "secret",
    token: "tok",
    draft: { nested: "nope" },
  };
  const m = writeTaskTemplates(upsertTaskTemplate({}, "Rent", wholeTask, now, makeId), now);
  const raw = store.getItem(TASK_TEMPLATES_KEY);
  for (const bad of ["task_1", "folder_x", "page_y", "secret", "tok", "2026-11-30", "sec_1", "nested"]) {
    assert.equal(raw.includes(bad), false, `stored JSON must not contain ${bad}`);
  }
  const t = Object.values(readTaskTemplates(now))[0];
  assert.deepEqual(Object.keys(t).sort(), ["createdAt", "draft", "id", "name", "updatedAt"]);
  assert.deepEqual(Object.keys(t.draft).sort(), ["priority", "title"]);
});

test("normalizeTaskTemplates drops bad entries without throwing", () => {
  const now = 1733000000000;
  const m = normalizeTaskTemplates(
    { tpl_a: { id: "tpl_b", name: "x" }, junk: 42, tpl_c: { id: "tpl_c", name: "ok", draft: { title: "y" } } },
    now
  );
  assert.deepEqual(Object.keys(m), ["tpl_c"]);
  assert.equal(m.tpl_c.draft.title, "y");
});
