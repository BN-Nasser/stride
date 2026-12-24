import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { loadBuildConfig, resolveGoogleClientId, resolveGoogleClientSecret } = require("../../apps/desktop/electron/buildConfig.cjs");

test("packaged build config supplies the client id when env is absent", () => {
  const dir = fs.mkdtempSync(path.join(process.cwd(), ".tmp-buildconfig-"));
  fs.writeFileSync(path.join(dir, "buildConfig.json"), JSON.stringify({ googleClientId: "test-client-id" }));
  assert.equal(resolveGoogleClientId({}, loadBuildConfig(dir)), "test-client-id");
});

test("environment overrides the packaged config in development", () => {
  assert.equal(
    resolveGoogleClientId({ STRIDE_GOOGLE_CLIENT_ID: " env-id " }, { googleClientId: "packaged-id" }),
    "env-id",
  );
});

test("missing config resolves to empty (Drive reports not-configured)", () => {
  assert.equal(resolveGoogleClientId({}, loadBuildConfig("/nonexistent-stride-dir")), "");
  assert.equal(resolveGoogleClientId({}, {}), "");
});

test("desktop client secret resolves from env, then packaged config, then empty", () => {
  assert.equal(resolveGoogleClientSecret({ STRIDE_GOOGLE_CLIENT_SECRET: " env-secret " }, { googleClientSecret: "packaged" }), "env-secret");
  assert.equal(resolveGoogleClientSecret({}, { googleClientSecret: "packaged" }), "packaged");
  assert.equal(resolveGoogleClientSecret({}, {}), "");
});
