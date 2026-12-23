import test from "node:test";
import assert from "node:assert/strict";
import {
  DRIVE_SCOPE,
  DRIVE_SCOPES,
  MAX_DRIVE_ACCOUNTS,
  normalizeClientId,
  isDriveClientId,
  normalizeDriveAccount,
  normalizeDriveAccounts,
  tokenExpiry,
  isTokenFresh,
  accountLabel,
  hasDriveAccount,
} from "./googleDrive";

test("scope asks for drive.file and nothing wider", () => {
  assert.equal(DRIVE_SCOPE, "https://www.googleapis.com/auth/drive.file");
  assert.ok(DRIVE_SCOPES.includes(DRIVE_SCOPE));
  assert.doesNotMatch(DRIVE_SCOPES, /auth\/drive(\s|$)/);
  assert.doesNotMatch(DRIVE_SCOPES, /auth\/drive\.readonly/);
});

test("client id is kept only when it looks like a Google client id", () => {
  const good = "105297902094-lhe7qo5tth6uu686i3b4mfnaee20jeat.apps.googleusercontent.com";
  assert.equal(normalizeClientId(good), good);
  assert.equal(normalizeClientId(`  ${good}  `), good);
  assert.equal(normalizeClientId("not-a-client-id"), "");
  assert.equal(normalizeClientId("105297902094-lhe7qo5tth6uu686i3b4mfnaee20jeat"), "");
  assert.equal(normalizeClientId(null), "");
  assert.equal(isDriveClientId(good), true);
  assert.equal(isDriveClientId(""), false);
});

test("a linked account needs a real address and keeps its name", () => {
  const a = normalizeDriveAccount({ sub: "1188", email: "Mohamed@Example.com", name: "Mohamed", connectedOn: "2026-12-23" }, "2026-12-24");
  assert.deepEqual(a, { id: "1188", email: "mohamed@example.com", name: "Mohamed", connectedOn: "2026-12-23" });
  assert.equal(normalizeDriveAccount({ email: "nope" }), null);
  assert.equal(normalizeDriveAccount(null), null);
  // no id from Google: the address is the identity
  assert.equal(normalizeDriveAccount({ email: "a@b.co" }, "2026-12-24")?.id, "a@b.co");
  assert.equal(normalizeDriveAccount({ email: "a@b.co" }, "2026-12-24")?.connectedOn, "2026-12-24");
});

test("account list de-duplicates by address and stops at the cap", () => {
  const raw = [
    { email: "one@example.com" },
    { email: "ONE@example.com" },
    { email: "two@example.com" },
    { email: "bad" },
  ];
  const list = normalizeDriveAccounts(raw, "2026-12-23");
  assert.deepEqual(list.map((a) => a.email), ["one@example.com", "two@example.com"]);
  const many = Array.from({ length: MAX_DRIVE_ACCOUNTS + 3 }, (_, i) => ({ email: `u${i}@example.com` }));
  assert.equal(normalizeDriveAccounts(many).length, MAX_DRIVE_ACCOUNTS);
  assert.deepEqual(normalizeDriveAccounts("nope"), []);
});

test("tokens are used only while they are still good", () => {
  const now = 1_000_000;
  assert.equal(tokenExpiry(3600, now), now + 3_600_000);
  assert.equal(tokenExpiry("bad", now), now);
  assert.equal(isTokenFresh(now + 3_600_000, now), true);
  assert.equal(isTokenFresh(now + 30_000, now), false);
  assert.equal(isTokenFresh(now - 1, now), false);
  assert.equal(isTokenFresh(undefined, now), false);
});

test("labels and the upload gate follow the account list", () => {
  assert.equal(accountLabel({ id: "1", email: "a@b.co", name: "", connectedOn: "" }), "a@b.co");
  assert.equal(accountLabel({ id: "1", email: "a@b.co", name: "Ahmed", connectedOn: "" }), "Ahmed (a@b.co)");
  assert.equal(accountLabel(null), "");
  assert.equal(hasDriveAccount([]), false);
  assert.equal(hasDriveAccount(null), false);
  assert.equal(hasDriveAccount([{ id: "1", email: "a@b.co", name: "", connectedOn: "" }]), true);
});
