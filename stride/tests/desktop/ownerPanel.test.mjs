// Owner panel: mounted in Settings for the server-claim owner only, tested
// against an in-memory store with the same shape as the Firestore store.
// No real Firebase, no real user data: every uid/title below is invented.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createOwnerClient, readOwnerClaim, OWNER_COLLECTIONS } from "../../apps/desktop/src/utils/ownerClient.js";

const desktopRequire = createRequire(new URL("../../apps/desktop/package.json", import.meta.url));
const React = desktopRequire("react");
const { renderToStaticMarkup } = desktopRequire("react-dom/server");
const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const TODAY = "2026-12-24";
const owner = { uid: "owner-uid" };

function fakeStore() {
  const data = {
    adminPresence: {
      "owner-uid": { uid: "owner-uid", day: TODAY, syncMode: "firebase", reads: 50, writes: 5 },
      "user-a": { uid: "user-a", day: TODAY, syncMode: "firebase", reads: 100, writes: 10, title: "Private task", email: "a@example.com" },
      "user-b": { uid: "user-b", day: TODAY, syncMode: "drive", reads: 0, writes: 0 },
      "user-c": { uid: "user-c", day: TODAY, syncMode: "local", reads: 0, writes: 0 },
      "user-d": { uid: "user-d", day: "2026-12-23", syncMode: "firebase", reads: 999, writes: 999 },
    },
    adminConfig: {
      main: { announcement: "Old announcement", featureFlags: { announcements: true, reading: true } },
    },
    adminBlocked: {
      "bad-1": { blocked: true },
      "ok-1": { blocked: false },
    },
    adminAudit: {
      seed1: { action: "announcement", actorUid: "owner-uid", targetUid: "", detail: "Old", at: "2026-12-23T10:00:00.000Z" },
    },
    // Private data exists in the same database; owner code must never touch it.
    users: {
      "user-a": { tasks: [{ title: "Private task" }] },
    },
  };
  const calls = [];
  let seq = 0;
  return {
    data,
    calls,
    async list(name) {
      calls.push(name);
      return Object.entries(data[name] || {}).map(([id, value]) => ({ id, ...value }));
    },
    async get(name, id) {
      calls.push(name);
      const value = (data[name] || {})[id];
      return value ? { id, ...value } : null;
    },
    async set(name, id, value) {
      calls.push(name);
      data[name] = data[name] || {};
      data[name][id] = { ...(data[name][id] || {}), ...value };
    },
    async add(name, value) {
      calls.push(name);
      data[name] = data[name] || {};
      data[name][`entry-${++seq}`] = { ...value };
    },
  };
}

test("owner claim comes from the server token, never an email", async () => {
  assert.equal(await readOwnerClaim({ uid: "x", getIdTokenResult: async () => ({ claims: { owner: true } }) }), true);
  assert.equal(await readOwnerClaim({ uid: "x", getIdTokenResult: async () => ({ claims: { owner: "true", email: "owner@example.com" } }) }), false);
  assert.equal(await readOwnerClaim({ uid: "x" }), false);
  assert.equal(await readOwnerClaim(null), false);
});

test("user count, sync modes and quota are aggregate numbers only", async () => {
  const store = fakeStore();
  const client = createOwnerClient(store);
  const stats = await client.loadOwnerStats(TODAY);
  assert.equal(stats.users, 5);
  assert.equal(stats.activeToday, 4);
  assert.equal(stats.onFirebase, 2);
  assert.equal(stats.onDrive, 1);
  assert.equal(stats.localOnly, 1);
  assert.equal(stats.readsToday, 150);
  assert.equal(stats.writesToday, 15);
  assert.equal(stats.quotaReadsLimit, 50000);
  assert.equal(stats.quotaWritesLimit, 20000);
  assert.equal(stats.quotaState, "ok");
  const json = JSON.stringify(stats);
  assert.ok(!json.includes("user-a") && !json.includes("Private task") && !json.includes("example.com"));
});

test("announcement saves, clears and lands in the audit log", async () => {
  const store = fakeStore();
  const client = createOwnerClient(store);
  const saved = await client.saveAnnouncement(owner, "Stride 1.2 is out");
  assert.equal(saved.announcement, "Stride 1.2 is out");
  assert.equal((await client.loadAdminConfig()).announcement, "Stride 1.2 is out");
  const cleared = await client.saveAnnouncement(owner, "");
  assert.equal(cleared.announcement, "");
  const audit = await client.loadAuditLog();
  assert.equal(audit[0].action, "announcement");
  assert.equal(audit.length, 3);
  assert.ok(audit.every((entry) => entry.actorUid === "owner-uid"));
});

test("feature flags toggle, can be added, and reject bad names", async () => {
  const store = fakeStore();
  const client = createOwnerClient(store);
  let config = await client.setFeatureFlag(owner, "reading", false);
  assert.equal(config.featureFlags.reading, false);
  assert.equal(config.featureFlags.announcements, true);
  config = await client.setFeatureFlag(owner, "beta-sync", true);
  assert.equal(config.featureFlags["beta-sync"], true);
  await assert.rejects(() => client.setFeatureFlag(owner, "bad flag!", true), /Invalid feature flag/);
  const audit = await client.loadAuditLog();
  assert.deepEqual(audit.slice(0, 2).map((e) => e.detail).sort(), ["beta-sync=true", "reading=false"]);
});

test("ban and unban update the block list, own state and audit log", async () => {
  const store = fakeStore();
  const client = createOwnerClient(store);
  assert.deepEqual((await client.loadBlockedUsers()).map((u) => u.uid), ["bad-1"]);
  await client.setUserBlocked(owner, "spam-1", true);
  assert.equal(await client.checkBlocked("spam-1"), true);
  assert.deepEqual((await client.loadBlockedUsers()).map((u) => u.uid), ["bad-1", "spam-1"]);
  await client.setUserBlocked(owner, "spam-1", false);
  assert.equal(await client.checkBlocked("spam-1"), false);
  assert.deepEqual((await client.loadBlockedUsers()).map((u) => u.uid), ["bad-1"]);
  await assert.rejects(() => client.setUserBlocked(owner, "owner-uid", true), /own account/);
  await assert.rejects(() => client.setUserBlocked(owner, "  ", true), /Missing user id/);
  const actions = (await client.loadAuditLog()).map((e) => e.action);
  assert.ok(actions.includes("block-user") && actions.includes("unblock-user"));
});

test("presence publishing whitelists fields; owner code never touches users/", async () => {
  const store = fakeStore();
  const client = createOwnerClient(store);
  await client.publishPresence({ uid: "user-z", email: "z@example.com", displayName: "Zed" }, "drive", { reads: 7, writes: 2, title: "Secret" });
  const stored = store.data.adminPresence["user-z"];
  assert.deepEqual(Object.keys(stored).sort(), ["day", "reads", "syncMode", "uid", "updatedAt", "writes"]);
  assert.equal(stored.syncMode, "drive");
  assert.ok(!JSON.stringify(stored).includes("Secret") && !JSON.stringify(stored).includes("example.com"));

  // Exercise every owner operation, then prove only admin* was touched.
  await client.loadOwnerStats(TODAY);
  await client.loadAdminConfig();
  await client.saveAnnouncement(owner, "Hi");
  await client.setFeatureFlag(owner, "reading", true);
  await client.setUserBlocked(owner, "spam-2", true);
  await client.loadBlockedUsers();
  await client.checkBlocked("spam-2");
  await client.loadAuditLog();
  assert.ok(store.calls.length > 0);
  assert.ok(store.calls.every((name) => OWNER_COLLECTIONS.includes(name)), store.calls.join(","));
  assert.ok(!store.calls.includes("users"));
  assert.deepEqual(store.data.users, { "user-a": { tasks: [{ title: "Private task" }] } });
});

test("owner panel is mounted in Settings, owner tab only for the owner", () => {
  const panel = read("../../apps/desktop/src/views/SettingsView/SettingsPanel.jsx");
  assert.match(panel, /import OwnerPanel from "\.\/OwnerPanel"/);
  assert.match(panel, /readOwnerClaim\(user\)/);
  assert.match(panel, /\.\.\.\(isOwner \? \[\{ id: "owner"/);
  assert.match(panel, /<OwnerPanel db=\{db\} user=\{user\} isOwner=\{isOwner\}/);
  assert.match(panel, /owner: \["users", "quota", "announcement", "feature-flags", "blocked", "audit-log"\]/);
  const ownerPanel = read("../../apps/desktop/src/views/SettingsView/OwnerPanel.jsx");
  for (const id of ["owner-panel", "owner-users", "owner-quota", "owner-announcement-input",
    "owner-feature-flags", "owner-block-input", "owner-blocked-list", "owner-audit-log"]) {
    assert.ok(ownerPanel.includes(`"${id}"`), id);
  }
  assert.doesNotMatch(ownerPanel, /"users"/);
  const app = read("../../apps/desktop/src/App.jsx");
  assert.match(app, /<AdminNotice user=\{ctx\.user\} syncMode=\{cloudSync\.syncMode\}/);
});

test("firestore rules: owner never reads/writes user data, audit is append-only", () => {
  const rules = read("../../apps/desktop/firestore.rules");
  const usersMatch = rules.match(/match \/users\/\{uid\}\/\{document=\*\*\} \{([\s\S]*?)\n    \}/);
  assert.ok(usersMatch, "users match exists");
  assert.doesNotMatch(usersMatch[1], /isOwner/);
  assert.match(usersMatch[1], /request\.auth\.uid == uid/);
  assert.match(rules, /allow update, delete: if false/);
  assert.match(rules, /adminPresence[\s\S]*?hasOnly\(\['uid', 'day', 'syncMode', 'reads', 'writes', 'updatedAt'\]\)/);
  assert.match(rules, /match \/adminConfig\/\{doc\} \{\s*allow read: if signedIn\(\);\s*allow write: if isOwner\(\)/);
  assert.doesNotMatch(rules, /supportGrant/);
});

test("settings inner cards are flush: square, 0 inset from rail and edge", () => {
  const panel = read("../../apps/desktop/src/views/SettingsView/SettingsPanel.jsx");
  // Sections carry no padding; the header carries its own inset.
  assert.match(panel, /borderRadius: 0, padding: 0, minWidth: 0/);
  assert.match(panel, /\.settings-plus-root \.section-card div \{\s*border-radius: 0 !important;/);
  assert.match(panel, /\.settings-plus-root \.section-card > div \{\s*margin-inline: 0 !important;/);
  // Rail itself has no padding and its rows are square full-width.
  assert.match(panel, /borderRadius: 0, padding: 0, height: compactSettingsLayout/);
  assert.match(panel, /padding: "6px 12px", borderRadius: 0, minHeight: 34/);
  assert.doesNotMatch(panel, /padding: isMobile \? "12px" : "12px 14px"/);
});

test("owner panel renders labels in English and Arabic, nothing for non-owners", async () => {
  const { default: OwnerPanel } = await import("../../apps/desktop/src/views/SettingsView/OwnerPanel.jsx");
  const client = createOwnerClient(fakeStore());
  const bg = { card: "#111", surface: "#181818", border: "#333", text: "#eee", muted: "#999" };
  const hidden = renderToStaticMarkup(React.createElement(OwnerPanel, {
    user: owner, isOwner: false, client, bg, accent: "#3b82f6",
  }));
  assert.equal(hidden, "");
  const en = renderToStaticMarkup(React.createElement(OwnerPanel, {
    user: owner, isOwner: true, client, bg, accent: "#3b82f6",
  }));
  for (const label of ["Owner", "Aggregate only", "Announcement to all users", "Feature flags", "Blocked accounts", "Audit log"]) {
    assert.ok(en.includes(label), label);
  }
  const ar = renderToStaticMarkup(React.createElement(OwnerPanel, {
    user: owner, isOwner: true, ar: true, client, bg, accent: "#3b82f6",
  }));
  for (const label of ["المالك", "أرقام مجمعة فقط", "إعلان لكل المستخدمين", "أعلام المزايا", "الحسابات المحظورة", "سجل التدقيق"]) {
    assert.ok(ar.includes(label), label);
  }
});
