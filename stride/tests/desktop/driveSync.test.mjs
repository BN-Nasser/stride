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
  assert.deepEqual(await drive.status(), { configured: false, connected: false, folderId: null });
  assert.deepEqual(await drive.connect(), { ok: false, reason: "not-configured" });
});
