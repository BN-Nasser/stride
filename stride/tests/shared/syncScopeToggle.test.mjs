// Toggle rule for the web per-list sync choice (synthetic rules, REAL logic from @stride/shared). Web UI itself SIMULATED.
// Run: TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/shared/syncScopeToggle.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { parseSyncRules, serializeSyncRules } from "../../packages/shared/src/index.ts";

const { toggleExtraSet } = await import("../../apps/web/lib/syncScopeToggle.ts");
const base = () => parseSyncRules(null);

test("unticking a set excludes it and turns Sync all off", () => {
  const r = toggleExtraSet({ ...base(), all: true }, "tagDefs");
  assert.deepEqual(r.excludedExtraKeys, ["tagDefs"]);
  assert.equal(r.all, false);
});
test("re-ticking while Sync all is on keeps it on", () => {
  const r = toggleExtraSet({ ...base(), all: true, excludedExtraKeys: ["savedFilters"] }, "savedFilters");
  assert.deepEqual(r.excludedExtraKeys, []);
  assert.equal(r.all, true);
});
test("re-ticking while Sync all is off leaves it off", () => {
  const r = toggleExtraSet({ ...base(), all: false, excludedExtraKeys: ["tagDefs"] }, "tagDefs");
  assert.deepEqual(r.excludedExtraKeys, []);
  assert.equal(r.all, false);
});
test("result survives a serialize and parse round trip", () => {
  const r = toggleExtraSet({ ...base(), all: true }, "taskDefaults");
  assert.deepEqual(parseSyncRules(serializeSyncRules(r)).excludedExtraKeys, ["taskDefaults"]);
});
