import { test } from "node:test";
import assert from "node:assert/strict";
import { initialQuotaState, isQuotaError, quotaReducer, pendingTargets, syncModeLabel } from "./syncQuota";

test("quota errors are recognised, real errors are not", () => {
  assert.ok(isQuotaError({ code: "resource-exhausted", message: "Quota exceeded" }));
  assert.ok(isQuotaError(new Error("RESOURCE_EXHAUSTED: quota")));
  assert.ok(!isQuotaError(new Error("permission-denied")));
  assert.ok(!isQuotaError(null));
});

test("quota exhausted: old user reroutes to Drive, app keeps working", () => {
  let s = initialQuotaState();
  s = quotaReducer(s, { type: "firebase-ok", hash: "h1" });
  s = quotaReducer(s, { type: "firebase-quota", now: Date.UTC(2026, 11, 24, 10) });
  assert.equal(s.mode, "drive");
  assert.deepEqual(pendingTargets(s, "h2"), ["drive"]);
  s = quotaReducer(s, { type: "drive-ok", hash: "h2" });
  assert.deepEqual(pendingTargets(s, "h2"), []); // no duplicate push
});

test("new user during quota starts on Drive immediately", () => {
  let s = initialQuotaState(); // never synced anywhere
  s = quotaReducer(s, { type: "firebase-quota", now: Date.UTC(2026, 11, 24, 10) });
  assert.equal(s.mode, "drive");
  assert.deepEqual(pendingTargets(s, "first"), ["drive"]);
});

test("when the quota resets, Firebase is allowed again and Drive copy remains", () => {
  let s = initialQuotaState();
  s = quotaReducer(s, { type: "firebase-quota", now: Date.UTC(2026, 11, 24, 10) });
  s = quotaReducer(s, { type: "drive-ok", hash: "h2" });
  s = quotaReducer(s, { type: "tick", now: Date.UTC(2026, 11, 25, 1) });
  assert.equal(s.mode, "firebase");
  assert.equal(s.lastDriveHash, "h2");
  assert.deepEqual(pendingTargets(s, "h2"), ["firebase"]); // catch Firebase up once
});

test("offline falls back to local, labels are clear in both languages", () => {
  let s = quotaReducer(initialQuotaState(), { type: "firebase-offline" });
  assert.equal(s.mode, "local");
  assert.equal(syncModeLabel("drive"), "Synced with Drive");
  assert.equal(syncModeLabel("local", true), "محلي على هذا الجهاز");
});
