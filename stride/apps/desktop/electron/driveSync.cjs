/**
 * Google Drive sync for Stride desktop.
 *
 * One folder named "Stride" on the signed-in user's own Drive holds the sync
 * file, backups and every attachment (PDF, voice, images). Nothing file-like
 * ever goes to Firebase. Sign-in is the Desktop OAuth flow done right: PKCE
 * with a loopback redirect in the system browser, narrow `drive.file` scope
 * (the app only sees files it created), refresh token encrypted with the OS
 * keychain via Electron safeStorage, never synced and never shown.
 *
 * The OAuth client id is build-time configuration (STRIDE_GOOGLE_CLIENT_ID),
 * never something the user pastes. Without it Drive sync reports
 * "not-configured" and the app keeps working locally / on Firebase.
 */
const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const FOLDER_NAME = "Stride";
const SYNC_FILE_NAME = "stride-sync.json";
const SCOPE = "https://www.googleapis.com/auth/drive.file";
const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const DRIVE_API = "https://www.googleapis.com/drive/v3";
const UPLOAD_API = "https://www.googleapis.com/upload/drive/v3";

const b64url = (buf) => Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

function createPkcePair(randomBytes = crypto.randomBytes) {
  const verifier = b64url(randomBytes(48));
  const challenge = b64url(crypto.createHash("sha256").update(verifier).digest());
  return { verifier, challenge };
}

function buildAuthUrl({ clientId, redirectUri, challenge, state }) {
  const q = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: SCOPE,
    code_challenge: challenge,
    code_challenge_method: "S256",
    access_type: "offline",
    prompt: "consent",
    state,
  });
  return `${AUTH_URL}?${q.toString()}`;
}

/**
 * deps: { clientId, fetchImpl, openExternal, tokenStore: {load, save, clear} }
 * tokenStore persists ONLY the refresh token, encrypted by the caller.
 */
function createDriveSync(deps) {
  const fetchImpl = deps.fetchImpl || fetch;
  const clientId = deps.clientId || "";
  let accessToken = "";
  let accessTokenExpiresAt = 0;
  let folderId = "";

  const configured = () => Boolean(clientId);
  const connected = () => Boolean(deps.tokenStore.load());

  async function tokenRequest(body) {
    const res = await fetchImpl(TOKEN_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(body).toString(),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.access_token) throw new Error(data.error_description || data.error || "Google sign-in failed");
    accessToken = data.access_token;
    accessTokenExpiresAt = Date.now() + Math.max(60, Number(data.expires_in || 3600) - 60) * 1000;
    if (data.refresh_token) deps.tokenStore.save(data.refresh_token);
    return data;
  }

  async function ensureAccessToken() {
    if (!configured()) throw new Error("not-configured");
    if (accessToken && Date.now() < accessTokenExpiresAt) return accessToken;
    const refresh = deps.tokenStore.load();
    if (!refresh) throw new Error("not-connected");
    await tokenRequest({ client_id: clientId, refresh_token: refresh, grant_type: "refresh_token" });
    return accessToken;
  }

  /** Interactive sign-in: system browser + loopback redirect + PKCE. */
  async function connect() {
    if (!configured()) return { ok: false, reason: "not-configured" };
    const { verifier, challenge } = createPkcePair();
    const state = b64url(crypto.randomBytes(16));
    let redirectUri = "";
    const code = await new Promise((resolve, reject) => {
      const server = http.createServer((req, res) => {
        const url = new URL(req.url, "http://127.0.0.1");
        const gotState = url.searchParams.get("state");
        const gotCode = url.searchParams.get("code");
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        res.end("<html><body style='font-family:sans-serif'><h2>Stride is connected to Google Drive.</h2><p>You can close this tab.</p></body></html>");
        server.close();
        if (gotState !== state || !gotCode) reject(new Error("Google sign-in was cancelled"));
        else resolve(gotCode);
      });
      server.listen(0, "127.0.0.1", () => {
        redirectUri = `http://127.0.0.1:${server.address().port}/oauth2callback`;
        deps.openExternal(buildAuthUrl({ clientId, redirectUri, challenge, state }));
      });
      server.on("error", reject);
      setTimeout(() => { try { server.close(); } catch {} reject(new Error("Google sign-in timed out")); }, 180000).unref?.();
    });
    await tokenRequest({
      client_id: clientId,
      code,
      code_verifier: verifier,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
    });
    const folder = await ensureFolder();
    return { ok: true, folderId: folder };
  }

  async function api(pathname, options = {}) {
    const token = await ensureAccessToken();
    const res = await fetchImpl(pathname.startsWith("http") ? pathname : DRIVE_API + pathname, {
      ...options,
      headers: { authorization: `Bearer ${token}`, ...(options.headers || {}) },
    });
    if (res.status === 401) { accessToken = ""; throw new Error("not-connected"); }
    return res;
  }

  async function findInFolder(name, parentId) {
    const q = encodeURIComponent(`name = '${name.replace(/'/g, "\\'")}' and '${parentId}' in parents and trashed = false`);
    const res = await api(`/files?q=${q}&fields=files(id,name,size,modifiedTime)`);
    const data = await res.json().catch(() => ({}));
    return Array.isArray(data.files) && data.files.length ? data.files[0] : null;
  }

  /** The one Stride folder on the user's Drive, created automatically once. */
  async function ensureFolder() {
    if (folderId) return folderId;
    const q = encodeURIComponent(`name = '${FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`);
    const res = await api(`/files?q=${q}&fields=files(id,name)`);
    const data = await res.json().catch(() => ({}));
    if (Array.isArray(data.files) && data.files.length) {
      folderId = data.files[0].id;
      return folderId;
    }
    const created = await api("/files", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: FOLDER_NAME, mimeType: "application/vnd.google-apps.folder" }),
    });
    const createdData = await created.json().catch(() => ({}));
    if (!created.ok || !createdData.id) throw new Error("Could not create the Stride folder on Drive");
    folderId = createdData.id;
    return folderId;
  }

  async function uploadFile(name, mimeType, body) {
    const parent = await ensureFolder();
    const existing = await findInFolder(name, parent);
    const metadata = existing ? { name } : { name, parents: [parent] };
    const boundary = "stride-" + b64url(crypto.randomBytes(12));
    const payload = Buffer.concat([
      Buffer.from(`--${boundary}\r\ncontent-type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\ncontent-type: ${mimeType}\r\n\r\n`),
      Buffer.isBuffer(body) ? body : Buffer.from(String(body)),
      Buffer.from(`\r\n--${boundary}--`),
    ]);
    const url = existing
      ? `${UPLOAD_API}/files/${existing.id}?uploadType=multipart&fields=id,name,size`
      : `${UPLOAD_API}/files?uploadType=multipart&fields=id,name,size`;
    const res = await api(url, {
      method: existing ? "PATCH" : "POST",
      headers: { "content-type": `multipart/related; boundary=${boundary}` },
      body: payload,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.id) throw new Error(data.error?.message || "Drive upload failed");
    return { id: data.id, name: data.name || name, size: Number(data.size || payload.length) };
  }

  async function downloadFileByName(name) {
    const parent = await ensureFolder();
    const file = await findInFolder(name, parent);
    if (!file) return null;
    const res = await api(`/files/${file.id}?alt=media`);
    if (!res.ok) throw new Error("Drive download failed");
    return { id: file.id, text: await res.text() };
  }

  return {
    configured,
    connected,
    connect,
    ensureFolder,
    /** Light sync payload (simple data + Drive pointers) to the user's Drive. */
    async uploadSyncPayload(payload, extras) {
      const text = JSON.stringify({ format: "stride-drive-sync", version: 1, savedAt: new Date().toISOString(), payload, extras: extras || {} });
      const file = await uploadFile(SYNC_FILE_NAME, "application/json", text);
      return { ok: true, fileId: file.id, bytes: Buffer.byteLength(text) };
    },
    async downloadSyncPayload() {
      const file = await downloadFileByName(SYNC_FILE_NAME);
      if (!file) return { ok: true, found: false };
      const parsed = JSON.parse(file.text);
      return { ok: true, found: true, payload: parsed.payload, extras: parsed.extras || {}, savedAt: parsed.savedAt || "" };
    },
    /** Attachments and backups: bytes go to Drive, only the pointer travels elsewhere. */
    async uploadAttachment(name, mimeType, base64) {
      const file = await uploadFile(name, mimeType || "application/octet-stream", Buffer.from(String(base64 || ""), "base64"));
      return { ok: true, fileId: file.id, name: file.name, size: file.size };
    },
    async uploadBackup(name, text) {
      const file = await uploadFile(name, "application/json", String(text || ""));
      return { ok: true, fileId: file.id, bytes: Buffer.byteLength(String(text || "")) };
    },
    async status() {
      return { configured: configured(), connected: connected(), folderId: folderId || null };
    },
    disconnect() {
      accessToken = "";
      folderId = "";
      deps.tokenStore.clear();
      return { ok: true };
    },
  };
}

/** Encrypted refresh-token store backed by Electron safeStorage when available. */
function createTokenStore(userDataDir, safeStorage) {
  const file = path.join(userDataDir, "stride-drive-token.bin");
  return {
    load() {
      try {
        const raw = fs.readFileSync(file);
        if (safeStorage && safeStorage.isEncryptionAvailable()) return safeStorage.decryptString(raw);
        return "";
      } catch { return ""; }
    },
    save(refreshToken) {
      if (!safeStorage || !safeStorage.isEncryptionAvailable()) return false;
      fs.writeFileSync(file, safeStorage.encryptString(String(refreshToken)), { mode: 0o600 });
      return true;
    },
    clear() {
      try { fs.unlinkSync(file); } catch { /* already gone */ }
    },
  };
}

module.exports = { createDriveSync, createTokenStore, createPkcePair, buildAuthUrl, FOLDER_NAME, SYNC_FILE_NAME, SCOPE };
