// Guard: the LOCAL STUB must not outlive the swap to the shared module.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const stores = path.join(root, "apps/desktop/src/utils/stores");
const stubFile = path.join(stores, "_syncedListsStub.js");
const seamSrc = fs.readFileSync(path.join(stores, "syncedListsSeam.js"), "utf8");
const sharedIndex = fs.readFileSync(path.join(root, "packages/shared/src/index.ts"), "utf8");
const sharedHasModule = /syncedLists/.test(sharedIndex);

function walk(dir, out = []) {
  for (const n of fs.readdirSync(dir, { withFileTypes: true })) {
    if (n.name === "node_modules") continue;
    const p = path.join(dir, n.name);
    if (n.isDirectory()) walk(p, out); else if (/\.(js|jsx|ts|tsx|mjs)$/.test(n.name)) out.push(p);
  }
  return out;
}

test("only the seam imports the stub", () => {
  const offenders = walk(path.join(root, "apps/desktop/src")).filter((f) => f !== stubFile && !f.endsWith("syncedListsSeam.js") && /_syncedListsStub/.test(fs.readFileSync(f, "utf8")));
  assert.deepEqual(offenders, []);
});

test("stub file is labelled LOCAL STUB", () => {
  if (fs.existsSync(stubFile)) assert.match(fs.readFileSync(stubFile, "utf8"), /LOCAL STUB/);
});

test("after the shared module lands, the stub is gone and the seam points at @stride/shared", () => {
  if (!sharedHasModule) return; // stub still allowed until the swap
  assert.equal(fs.existsSync(stubFile), false, "stub file must be deleted in the swap commit");
  assert.doesNotMatch(seamSrc, /_syncedListsStub/);
  assert.match(seamSrc, /@stride\/shared/);
});
