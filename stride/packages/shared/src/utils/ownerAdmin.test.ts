import { test } from "node:test";
import assert from "node:assert/strict";
import { isOwnerClaim, canOwnerReadUserData, claimFromClientData, aggregateOwnerStats, sanitizeAdminConfig, sanitizePresence, auditEntry, isBlocked } from "./ownerAdmin";

test("owner is a server claim, never a forged email or client field", () => {
  assert.ok(isOwnerClaim({ owner: true }));
  assert.ok(!isOwnerClaim({ owner: "true", email: "owner@example.com" }));
  assert.ok(!isOwnerClaim({ email: "mohamed@example.com" }));
  assert.ok(!isOwnerClaim(null));
  assert.deepEqual(claimFromClientData({ owner: true, role: "owner" }), {});
});

test("owner never reads private user data, grant or not", () => {
  const now = Date.UTC(2026, 11, 24);
  assert.ok(!canOwnerReadUserData({ owner: true }, null, now));
  assert.ok(!canOwnerReadUserData({ owner: true }, { grantedToOwner: true, expiresAt: now + 3600000 }, now));
  assert.ok(!canOwnerReadUserData({}, { grantedToOwner: true, expiresAt: now + 3600000 }, now));
});

test("presence whitelist drops private fields before aggregation", () => {
  const clean = sanitizePresence({ uid: "a", day: "2026-12-24", syncMode: "firebase", reads: 3.9, writes: -2, title: "Secret task", email: "a@example.com", tasks: [1] });
  assert.deepEqual(clean, { uid: "a", day: "2026-12-24", syncMode: "firebase", reads: 3, writes: 0 });
  assert.equal(sanitizePresence({ day: "2026-12-24" }), null);
  assert.deepEqual(sanitizePresence({ uid: "b", day: "junk", syncMode: "evil" }), { uid: "b", day: "", syncMode: "local", reads: 0, writes: 0 });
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
  // Aggregate-only: the result carries counts, never a uid or content.
  assert.deepEqual(Object.keys(stats).sort(), ["activeToday", "localOnly", "onDrive", "onFirebase", "quotaReadsLimit", "quotaState", "quotaWritesLimit", "readsToday", "users", "writesToday"]);
  assert.ok(!JSON.stringify(stats).includes('"a"'));
});

test("quota state flips at the Spark near and exhausted thresholds", () => {
  const near = aggregateOwnerStats([{ uid: "a", day: "2026-12-24", syncMode: "firebase", reads: 40000, writes: 0 }], "2026-12-24");
  assert.equal(near.quotaState, "near");
  const exhausted = aggregateOwnerStats([{ uid: "a", day: "2026-12-24", syncMode: "firebase", reads: 0, writes: 20000 }], "2026-12-24");
  assert.equal(exhausted.quotaState, "exhausted");
});

test("admin config, audit and block helpers", () => {
  const cfg = sanitizeAdminConfig({ announcement: "Hello", featureFlags: { beta: true, "bad key!": true, off: false } });
  assert.deepEqual(cfg, { announcement: "Hello", featureFlags: { beta: true, off: false } });
  const entry = auditEntry("block-user", "owner-uid", "bad-uid", "spam", Date.UTC(2026, 11, 24));
  assert.equal(entry.action, "block-user");
  assert.ok(isBlocked({ blocked: true }));
  assert.ok(!isBlocked({ blocked: "yes" }));
});
