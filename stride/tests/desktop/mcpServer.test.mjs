import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const desktop = path.join(here, "..", "..", "apps", "desktop");

test("mcp server is included in the packaged app files", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(desktop, "package.json"), "utf8"));
  assert.ok(pkg.build.files.includes("mcp/server.mjs"), "electron-builder files must ship mcp/server.mjs");
  assert.ok(fs.existsSync(path.join(desktop, "mcp", "server.mjs")));
});

test("mcp server passes its full stdio test client", () => {
  const out = execFileSync(process.execPath, [path.join(desktop, "mcp", "test-client.mjs")], {
    encoding: "utf8",
    timeout: 120000,
  });
  assert.ok(out.includes("ALL PASS"), out);
  assert.ok(!out.includes("FAIL "), out);
});
