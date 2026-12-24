import { test } from "node:test";
import assert from "node:assert/strict";
import { isOwnerClaim, canOwnerReadUserData, claimFromClientData, aggregateOwnerStats, sanitizeAdminConfig, auditEntry, isBlocked } from "./ownerAdmin";

test("owner is a server claim, never a forged email or client field", () => {
  assert.ok(isOwnerClaim({ owner: true }));
  assert.ok(!isOwnerClaim({ owner: "true", email: "owner@example.com" }));
  assert.ok(!isOwnerClaim({ email: "mohamed@example.com" }));
  assert.ok(!isOwnerClaim(null));
  assert.deepEqual(claimFromClientData({ owner: true, role: "owner" }), {});
});

test("owner cannot read private user data by default; support grant is time-boxed", () => {
  const now = Date.UTC(2026, 11, 24);
  assert.ok(!canOwnerReadUserData({ owner: true }, null, now));
  assert.ok(!canOwnerReadUserData({ owner: true }, { grantedToOwner: true, expiresAt: now - 1 }, now));
  assert.ok(canOwnerReadUserData({ owner: true }, { grantedToOwner: true, expiresAt: now + 3600000 }, now));
  assert.ok(!canOwnerReadUserData({}, { grantedToOwner: true, expiresAt: now + 3600000 }, now));
});

test("aggregate stats count users and quota without private content", () => {
  const stats = aggregateOwnerStats([
    { uid: "a", day: "2026-12-24", syncMode: "firebase", reads: 10, writes: 2 },
    { uid: "b", day: "2026-12-24", syncMode: "drive", reads: 0, writes: 0 },
    { uid: "c", day: "2026-12-23", syncMode: "local" },
    { uid: "a", day: "2026-12-24", syncMode: "firebase", reads: 10, writes: 2 },
  ], "2026-12-24");
  assert.equal(stats.users, 3);
  assert.equal(stats.activeToday, 2);
  assert.equal(stats.onDrive, 1);
  assert.equal(stats.readsToday, 10);
  assert.equal(stats.quotaState, "ok");
});

test("admin config, audit and block helpers", () => {
  const cfg = sanitizeAdminConfig({ announcement: "Hello", featureFlags: { beta: true, "bad key!": true, off: false } });
  assert.deepEqual(cfg, { announcement: "Hello", featureFlags: { beta: true, off: false } });
  const entry = auditEntry("block-user", "owner-uid", "bad-uid", "spam", Date.UTC(2026, 11, 24));
  assert.equal(entry.action, "block-user");
  assert.ok(isBlocked({ blocked: true }));
  assert.ok(!isBlocked({ blocked: "yes" }));
});
