import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { createGoogleAuth } = require("../../apps/desktop/electron/googleAuth.cjs");

test("google sign-in opens account chooser and returns id token", async () => {
  let opened = "";
  const auth = createGoogleAuth({
    clientId: "test-client",
    clientSecret: "x",
    openExternal: async (url) => {
      opened = url;
      const u = new URL(url);
      const cb = new URL(u.searchParams.get("redirect_uri"));
      cb.searchParams.set("code", "abc");
      cb.searchParams.set("state", u.searchParams.get("state"));
      await fetch(cb);
    },
    fetchImpl: async (url, opts) => {
      assert.match(String(opts.body), /code=abc/);
      return { ok: true, json: async () => ({ id_token: "IDTOKEN" }) };
    },
  });
  const r = await auth.signIn();
  assert.equal(r.ok, true);
  assert.equal(r.idToken, "IDTOKEN");
  const u = new URL(opened);
  assert.equal(u.searchParams.get("prompt"), "select_account");
  assert.equal(u.searchParams.get("scope"), "openid email profile");
  assert.equal(u.searchParams.get("code_challenge_method"), "S256");
});

test("google sign-in reports not-configured without client id", async () => {
  const auth = createGoogleAuth({ clientId: "", openExternal: async () => {} });
  assert.deepEqual(await auth.signIn(), { ok: false, reason: "not-configured" });
});
