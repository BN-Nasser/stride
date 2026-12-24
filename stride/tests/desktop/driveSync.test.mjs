import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { createDriveSync, createPkcePair, buildAuthUrl, SCOPE } = require("../../apps/desktop/electron/driveSync.cjs");

function fakeDrive() {
  const files = new Map();
  let seq = 0;
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url: String(url), method: options.method || "GET" });
    const u = new URL(String(url));
    const json = (obj, ok = true) => ({ ok, status: ok ? 200 : 400, json: async () => obj, text: async () => JSON.stringify(obj) });
    if (u.hostname === "oauth2.googleapis.com") return json({ access_token: "at", expires_in: 3600 });
    if (u.pathname.endsWith("/upload/drive/v3/files") || u.pathname.includes("/upload/drive/v3/files/")) {
      const body = Buffer.isBuffer(options.body) ? options.body.toString("utf8") : String(options.body || "");
      const name = /"name":"([^"]+)"/.exec(body)?.[1] || "file";
      const id = u.pathname.split("/").pop() !== "files" ? u.pathname.split("/").pop() : `file-${++seq}`;
      files.set(id, { id, name, body });
      return json({ id, name, size: body.length });
    }
    if (u.pathname.endsWith("/drive/v3/files") && (options.method || "GET") === "POST") {
      const meta = JSON.parse(options.body);
      const id = `folder-${++seq}`;
      files.set(id, { id, name: meta.name, mimeType: meta.mimeType });
      return json({ id, name: meta.name });
    }
    if (u.pathname.endsWith("/drive/v3/files")) {
      const q = decodeURIComponent(u.searchParams.get("q") || "");
      const name = /name = '([^']+)'/.exec(q)?.[1];
      const found = [...files.values()].filter((f) => f.name === name);
      return json({ files: found.map(({ id, name: n }) => ({ id, name: n })) });
    }
    const media = /\/drive\/v3\/files\/([^/]+)$/.exec(u.pathname);
    if (media && u.searchParams.get("alt") === "media") {
      const file = files.get(media[1]);
      const payload = file.body.split("\r\n\r\n").pop().split("\r\n--")[0];
      return { ok: true, status: 200, json: async () => ({}), text: async () => payload };
    }
    return json({ error: { message: "unexpected " + url } }, false);
  };
  return { fetchImpl, files, calls };
}

function makeDrive(fake) {
  let refresh = "refresh-token";
  return createDriveSync({
    clientId: "test-client-id",
    fetchImpl: fake.fetchImpl,
    openExternal: () => {},
    tokenStore: { load: () => refresh, save: (v) => { refresh = v; }, clear: () => { refresh = ""; } },
  });
}

test("PKCE pair and narrow drive.file scope", () => {
  const { verifier, challenge } = createPkcePair();
  assert.ok(verifier.length >= 43 && challenge.length >= 43 && verifier !== challenge);
  const url = buildAuthUrl({ clientId: "cid", redirectUri: "http://127.0.0.1:9/oauth2callback", challenge, state: "s" });
  assert.ok(url.includes(encodeURIComponent(SCOPE)));
  assert.ok(url.includes("code_challenge_method=S256"));
});

test("one Stride folder is created once and reused; sync payload round-trips", async () => {
  const fake = fakeDrive();
  const drive = makeDrive(fake);
  const up = await drive.uploadSyncPayload({ tasks: [{ id: "t1", title: "Hello" }] }, {});
  assert.equal(up.ok, true);
  const folders = [...fake.files.values()].filter((f) => f.mimeType === "application/vnd.google-apps.folder");
  assert.equal(folders.length, 1);
  assert.equal(folders[0].name, "Stride");
  const down = await drive.downloadSyncPayload();
  assert.equal(down.found, true);
  assert.equal(down.payload.tasks[0].title, "Hello");
  await drive.uploadSyncPayload({ tasks: [{ id: "t1", title: "Hello again" }] }, {});
  assert.equal([...fake.files.values()].filter((f) => f.mimeType === "application/vnd.google-apps.folder").length, 1);
  assert.equal([...fake.files.values()].filter((f) => f.name === "stride-sync.json").length, 1);
});

test("attachments and backups go to Drive with a pointer back", async () => {
  const fake = fakeDrive();
  const drive = makeDrive(fake);
  const pdf = Buffer.from("%PDF-fake").toString("base64");
  const att = await drive.uploadAttachment("contract.pdf", "application/pdf", pdf);
  assert.equal(att.ok, true);
  assert.ok(att.fileId);
  const backup = await drive.uploadBackup("stride-backup-2026-12-24.json", JSON.stringify({ format: "stride-backup" }));
  assert.equal(backup.ok, true);
});

test("not configured / not connected never throws the app over", async () => {
  const drive = createDriveSync({ clientId: "", fetchImpl: async () => { throw new Error("no"); }, openExternal: () => {}, tokenStore: { load: () => "", save: () => {}, clear: () => {} } });
  assert.deepEqual(await drive.status(), { configured: false, connected: false, folderId: null, clientSecretConfigured: false, tokenPersisted: null, tokenStorage: null });
  assert.deepEqual(await drive.connect(), { ok: false, reason: "not-configured" });
});

test("same-name attachments with different bytes never overwrite each other", async () => {
  const fake = fakeDrive();
  const drive = makeDrive(fake);
  const a = await drive.uploadAttachment("MIC Rec.webm", "audio/webm", Buffer.from("first").toString("base64"));
  const b = await drive.uploadAttachment("MIC Rec.webm", "audio/webm", Buffer.from("second-different").toString("base64"));
  assert.notEqual(a.fileId, b.fileId);
  const again = await drive.uploadAttachment("MIC Rec.webm", "audio/webm", Buffer.from("first").toString("base64"));
  assert.equal(again.fileId, a.fileId); // same bytes: same file, no duplicate
});

test("a 401 refreshes the access token once and retries", async () => {
  let driveCalls = 0;
  const fetchImpl = async (url) => {
    const u = new URL(String(url));
    if (u.hostname === "oauth2.googleapis.com") return { ok: true, status: 200, json: async () => ({ access_token: "at", expires_in: 3600 }) };
    driveCalls += 1;
    if (driveCalls === 1) return { ok: false, status: 401, json: async () => ({ error: { message: "unauth" } }) };
    return { ok: true, status: 200, json: async () => ({ files: [{ id: "folder1", name: "Stride" }] }) };
  };
  const drive = createDriveSync({ clientId: "cid", fetchImpl, openExternal: () => {}, tokenStore: { load: () => "rt", save: () => true, clear: () => {} } });
  assert.equal(await drive.ensureFolder(), "folder1");
  assert.equal(driveCalls, 2);
});

test("connect ignores favicon, completes on the callback, sends the desktop client secret", async () => {
  const tokenBodies = [];
  let authUrl = "";
  const fetchImpl = async (url, options = {}) => {
    const u = new URL(String(url));
    if (u.hostname === "oauth2.googleapis.com") {
      tokenBodies.push(new URLSearchParams(String(options.body)));
      return { ok: true, status: 200, json: async () => ({ access_token: "at", refresh_token: "rt", expires_in: 3600 }) };
    }
    if ((options.method || "GET") === "POST") return { ok: true, status: 200, json: async () => ({ id: "folder1", name: "Stride" }) };
    return { ok: true, status: 200, json: async () => ({ files: [] }) };
  };
  const drive = createDriveSync({
    clientId: "cid", clientSecret: "desktop-secret", fetchImpl,
    openExternal: (u) => { authUrl = u; },
    tokenStore: { load: () => "", save: () => true, clear: () => {} },
  });
  const pending = drive.connect();
  await new Promise((r) => setTimeout(r, 30));
  const redirect = new URL(authUrl).searchParams.get("redirect_uri");
  const state = new URL(authUrl).searchParams.get("state");
  await fetch(new URL(redirect).origin + "/favicon.ico");
  const res = await fetch(`${redirect}?state=${encodeURIComponent(state)}&code=test-code`);
  assert.equal(res.status, 200);
  const done = await pending;
  assert.equal(done.ok, true);
  assert.equal(done.tokenPersisted, true);
  assert.equal(tokenBodies.length, 1);
  assert.equal(tokenBodies[0].get("client_secret"), "desktop-secret");
  assert.ok(tokenBodies[0].get("code_verifier"));
});

test("attachments over the multipart ceiling use a resumable upload", async () => {
  const seen = [];
  const fetchImpl = async (url, options = {}) => {
    const u = new URL(String(url));
    if (u.hostname === "oauth2.googleapis.com") return { ok: true, status: 200, json: async () => ({ access_token: "at", expires_in: 3600 }) };
    if (u.hostname === "upload.example") {
      seen.push({ put: true, bytes: options.body.length });
      return { ok: true, status: 200, json: async () => ({ id: "big1", name: "big.webm", size: options.body.length }) };
    }
    if (u.searchParams.get("uploadType") === "resumable") {
      seen.push({ init: true, len: options.headers["x-upload-content-length"] });
      return { ok: true, status: 200, headers: { get: (h) => (h === "location" ? "https://upload.example/session" : null) }, json: async () => ({}) };
    }
    if ((options.method || "GET") === "POST") return { ok: true, status: 200, json: async () => ({ id: "folder1", name: "Stride" }) };
    return { ok: true, status: 200, json: async () => ({ files: [] }) };
  };
  const drive = createDriveSync({ clientId: "cid", fetchImpl, openExternal: () => {}, tokenStore: { load: () => "rt", save: () => true, clear: () => {} } });
  const big = Buffer.alloc(5 * 1024 * 1024 + 10, 7).toString("base64");
  const up = await drive.uploadAttachment("big.webm", "audio/webm", big);
  assert.equal(up.ok, true);
  assert.equal(up.fileId, "big1");
  assert.equal(seen.length, 2);
  assert.equal(seen[1].bytes, 5 * 1024 * 1024 + 10);
});

test("a corrupt Drive sync file is reported, never thrown into the app", async () => {
  const fetchImpl = async (url) => {
    const u = new URL(String(url));
    if (u.hostname === "oauth2.googleapis.com") return { ok: true, status: 200, json: async () => ({ access_token: "at", expires_in: 3600 }) };
    if (u.searchParams.get("alt") === "media") return { ok: true, status: 200, text: async () => "{not json", json: async () => ({}) };
    const q = decodeURIComponent(u.searchParams.get("q") || "");
    if (q.includes("stride-sync.json")) return { ok: true, status: 200, json: async () => ({ files: [{ id: "sync1", name: "stride-sync.json" }] }) };
    return { ok: true, status: 200, json: async () => ({ files: [{ id: "folder1", name: "Stride" }] }) };
  };
  const drive = createDriveSync({ clientId: "cid", fetchImpl, openExternal: () => {}, tokenStore: { load: () => "rt", save: () => true, clear: () => {} } });
  assert.deepEqual(await drive.downloadSyncPayload(), { ok: false, reason: "corrupt-sync-file" });
});

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const { createTokenStore } = require("../../apps/desktop/electron/driveSync.cjs");

function tempDir() { return fs.mkdtempSync(path.join(os.tmpdir(), "stride-token-")); }
const noKeychain = { isEncryptionAvailable: () => false, getSelectedStorageBackend: () => "basic_text" };

test("token survives a restart on Linux with no secret service, never in the clear", () => {
  const dir = tempDir();
  const first = createTokenStore(dir, noKeychain, { machineId: "machine-a", username: "mo" });
  assert.equal(first.storageMethod(), "encrypted-file");
  assert.equal(first.save("refresh-token-value"), true);
  const onDisk = fs.readFileSync(path.join(dir, "stride-drive-token.bin"), "utf8");
  assert.ok(!onDisk.includes("refresh-token-value"), "token must not be stored in the clear");
  if (process.platform !== "win32") assert.equal(fs.statSync(path.join(dir, "stride-drive-token.bin")).mode & 0o777, 0o600);
  // A fresh store instance is the next app launch.
  const relaunched = createTokenStore(dir, noKeychain, { machineId: "machine-a", username: "mo" });
  assert.equal(relaunched.load(), "refresh-token-value");
  // The same file copied to another machine/user does not open.
  const elsewhere = createTokenStore(dir, noKeychain, { machineId: "machine-b", username: "mo" });
  assert.equal(elsewhere.load(), "");
  relaunched.clear();
  assert.equal(relaunched.load(), "");
});

test("a tampered token file loads as signed out, never throws", () => {
  const dir = tempDir();
  const store = createTokenStore(dir, noKeychain, { machineId: "machine-a", username: "mo" });
  assert.equal(store.save("refresh-token-value"), true);
  const file = path.join(dir, "stride-drive-token.bin");
  const rec = JSON.parse(fs.readFileSync(file, "utf8").split("\n")[1]);
  rec.data = Buffer.from("tampered-bytes!!").toString("base64");
  fs.writeFileSync(file, "STRIDE-TOKEN-1\n" + JSON.stringify(rec));
  assert.equal(store.load(), "");
});

test("OS keychain is used when available, and legacy raw files still load", () => {
  const dir = tempDir();
  const fakeOs = {
    isEncryptionAvailable: () => true,
    getSelectedStorageBackend: () => "gnome_libsecret",
    encryptString: (s) => Buffer.from("os:" + Buffer.from(s).toString("base64")),
    decryptString: (b) => Buffer.from(b.toString().slice(3), "base64").toString(),
  };
  const store = createTokenStore(dir, fakeOs, { machineId: "machine-a", username: "mo" });
  assert.equal(store.storageMethod(), "os-keychain");
  assert.equal(store.save("refresh-token-value"), true);
  assert.equal(createTokenStore(dir, fakeOs).load(), "refresh-token-value");
  // Pre-fix format: raw safeStorage bytes with no header.
  fs.writeFileSync(path.join(dir, "stride-drive-token.bin"), fakeOs.encryptString("legacy-token"));
  assert.equal(store.load(), "legacy-token");
});
