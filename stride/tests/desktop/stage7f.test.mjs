// Stage 7b Batch 3 (synthetic): notes markdown shortcuts + slash menu helpers
// (N02), add-bar prefs store (Y09).
// Run:
//   TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/desktop/stage7f.test.mjs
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

const { matchMarkdownShortcut, filterSlashItems, SLASH_ITEMS, SLASH_FORMATS } = await import("../../apps/desktop/src/utils/notesMarkdown.js");
const {
  ADD_BAR_PREFS_KEY, ADD_BAR_FIELD_IDS, normalizeAddBarPrefs, moveAddBarField,
  resetAddBarOrder, setAddBarInputStyle, saveAddBarTemplate, deleteAddBarTemplate,
  readAddBarPrefs, writeAddBarPrefs, TEMPLATE_FIELD_ALLOWLIST,
} = await import("../../apps/desktop/src/utils/stores/addBarPrefsStore.js");
const { BACKUP_KEYS, CORE_STORAGE_KEYS, BACKUP_EXTRAS } = await import("../../apps/desktop/src/utils/backupKeys.js");

test("markdown shortcuts: prefixes map to the right block formats", () => {
  assert.deepEqual(matchMarkdownShortcut("#"), { prefix: "#", formats: { header: 1 } });
  assert.deepEqual(matchMarkdownShortcut("##"), { prefix: "##", formats: { header: 2 } });
  assert.deepEqual(matchMarkdownShortcut("###"), { prefix: "###", formats: { header: 3 } });
  assert.deepEqual(matchMarkdownShortcut("-"), { prefix: "-", formats: { list: "bullet" } });
  assert.deepEqual(matchMarkdownShortcut("*"), { prefix: "*", formats: { list: "bullet" } });
  assert.deepEqual(matchMarkdownShortcut("1."), { prefix: "1.", formats: { list: "ordered" } });
  assert.deepEqual(matchMarkdownShortcut("[]"), { prefix: "[]", formats: { list: "unchecked" } });
  assert.deepEqual(matchMarkdownShortcut("[ ]"), { prefix: "[ ]", formats: { list: "unchecked" } });
  assert.deepEqual(matchMarkdownShortcut(">"), { prefix: ">", formats: { blockquote: true } });
  assert.deepEqual(matchMarkdownShortcut("```"), { prefix: "```", formats: { "code-block": true } });
});

test("markdown shortcuts: non-prefixes and mid-text do not convert", () => {
  assert.equal(matchMarkdownShortcut(""), null);
  assert.equal(matchMarkdownShortcut("hello #"), null);
  assert.equal(matchMarkdownShortcut("# heading"), null);
  assert.equal(matchMarkdownShortcut("2."), null);
  assert.equal(matchMarkdownShortcut("- item"), null);
  assert.equal(matchMarkdownShortcut("####"), null);
});

test("slash menu: full list on empty query, filter by label/keyword/arabic", () => {
  assert.equal(filterSlashItems("").length, SLASH_ITEMS.length);
  assert.deepEqual(filterSlashItems("heading").map((i) => i.id), ["h1", "h2", "h3"]);
  assert.deepEqual(filterSlashItems("TODO").map((i) => i.id), ["todo"]);
  assert.deepEqual(filterSlashItems("قائمة").map((i) => i.id), ["bullet", "ordered"]);
  assert.equal(filterSlashItems("zzz-no-match").length, 0);
  // every menu id has a Quill format mapping
  for (const it of SLASH_ITEMS) assert.ok(SLASH_FORMATS[it.id], it.id);
});

test("add bar prefs key is device-local and excluded from sync/extras/backups", () => {
  assert.ok(ADD_BAR_PREFS_KEY.startsWith("stride_local_"), ADD_BAR_PREFS_KEY);
  assert.ok(!Object.values(CORE_STORAGE_KEYS).includes(ADD_BAR_PREFS_KEY));
  assert.ok(![...BACKUP_KEYS, ...Object.keys(BACKUP_EXTRAS)].includes(ADD_BAR_PREFS_KEY));
  assert.ok(!Object.values(BACKUP_EXTRAS).some(([k]) => k === ADD_BAR_PREFS_KEY));
});

test("add bar prefs: normalize defaults, unknown ids dropped, new fields appended", () => {
  const p = normalizeAddBarPrefs(null);
  assert.deepEqual(p.order, ADD_BAR_FIELD_IDS);
  assert.equal(p.inputStyle, "filled");
  assert.deepEqual(p.templates, []);

  const p2 = normalizeAddBarPrefs({ order: ["note", "bogus", "due"], inputStyle: "neon", templates: [{ bad: true }] });
  assert.deepEqual(p2.order.slice(0, 2), ["note", "due"]);
  assert.ok(p2.order.includes("type") && p2.order.length === ADD_BAR_FIELD_IDS.length);
  assert.equal(p2.inputStyle, "filled");
  assert.deepEqual(p2.templates, []);
});

test("add bar prefs: move up/down with edge no-ops, reset restores default", () => {
  let p = normalizeAddBarPrefs(null);
  p = moveAddBarField(p, "due", -1);
  assert.deepEqual(p.order.slice(0, 3), ["due", "type", "start"]);
  const edge = moveAddBarField(p, "due", -1);
  assert.deepEqual(edge.order, p.order); // already first: no change
  p = moveAddBarField(p, "due", +1);
  assert.deepEqual(p.order.slice(0, 3), ADD_BAR_FIELD_IDS.slice(0, 3));
  p = moveAddBarField(p, "note", +1);
  assert.deepEqual(p.order, ADD_BAR_FIELD_IDS); // last item: no-op
  const re = resetAddBarOrder({ ...p, order: ["note", "due"] });
  assert.deepEqual(re.order, ADD_BAR_FIELD_IDS);
});

test("add bar prefs: input style validation", () => {
  const p = normalizeAddBarPrefs(null);
  assert.equal(setAddBarInputStyle(p, "outline").inputStyle, "outline");
  assert.equal(setAddBarInputStyle(p, "soft").inputStyle, "soft");
  assert.equal(setAddBarInputStyle(p, "garbage").inputStyle, "filled");
});

test("add bar templates: save keeps allowlisted fields, replace by name, delete, round trip", () => {
  let p = normalizeAddBarPrefs(null);
  p = saveAddBarTemplate(p, "Work task", { priority: "high", taskType: "work", note: "n", bogusField: "x" });
  assert.equal(p.templates.length, 1);
  assert.equal(p.templates[0].fields.priority, "high");
  assert.equal(p.templates[0].fields.bogusField, undefined);
  for (const k of Object.keys(p.templates[0].fields)) assert.ok(TEMPLATE_FIELD_ALLOWLIST.includes(k), k);
  p = saveAddBarTemplate(p, "Work task", { priority: "low" });
  assert.equal(p.templates.length, 1); // same name replaces
  assert.equal(p.templates[0].fields.priority, "low");
  p = saveAddBarTemplate(p, "  ", { priority: "low" });
  assert.equal(p.templates.length, 1); // blank name rejected

  writeAddBarPrefs(p);
  const back = readAddBarPrefs();
  assert.equal(back.templates.length, 1);
  p = deleteAddBarTemplate(back, back.templates[0].id);
  assert.equal(p.templates.length, 0);
});
