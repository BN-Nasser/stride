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
 * never something the user pastes. Google's token endpoint also requires the
 * Desktop client's secret in the exchange even with PKCE (for installed apps
 * Google does not treat it as confidential; it is baked in at build time from
 * STRIDE_GOOGLE_CLIENT_SECRET and never logged or shown). Without the client
 * id Drive sync reports "not-configured" and the app keeps working locally /
 * on Firebase.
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
 * deps: { clientId, clientSecret, fetchImpl, openExternal, tokenStore: {load, save, clear} }
 * tokenStore persists ONLY the refresh token, encrypted by the caller.
 */
function createDriveSync(deps) {
  const fetchImpl = deps.fetchImpl || fetch;
  const clientId = deps.clientId || "";
  const clientSecret = deps.clientSecret || "";
  let tokenPersisted = null; // null = no refresh token seen yet this session
  let accessToken = "";
  let accessTokenExpiresAt = 0;
  let folderId = "";

  const configured = () => Boolean(clientId);
  const connected = () => Boolean(deps.tokenStore.load());

  async function tokenRequest(body) {
    const res = await fetchImpl(TOKEN_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(clientSecret ? { ...body, client_secret: clientSecret } : body).toString(),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.access_token) throw new Error(data.error_description || data.error || "Google sign-in failed");
    accessToken = data.access_token;
    accessTokenExpiresAt = Date.now() + Math.max(60, Number(data.expires_in || 3600) - 60) * 1000;
    if (data.refresh_token) tokenPersisted = deps.tokenStore.save(data.refresh_token) !== false;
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
      let settled = false;
      const server = http.createServer((req, res) => {
        const url = new URL(req.url, "http://127.0.0.1");
        // Browsers ask for /favicon.ico (and similar) on the loopback origin;
        // only the OAuth callback may settle sign-in.
        if (url.pathname !== "/oauth2callback") { res.writeHead(404); res.end(); return; }
        const gotState = url.searchParams.get("state");
        const gotCode = url.searchParams.get("code");
        const ok = gotState === state && Boolean(gotCode);
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        res.end(ok
          ? "<html><body style='font-family:sans-serif'><h2>Stride is connected to Google Drive.</h2><p>You can close this tab.</p></body></html>"
          : "<html><body style='font-family:sans-serif'><h2>Google sign-in did not finish.</h2><p>You can close this tab and try again in Stride.</p></body></html>");
        finish(ok ? null : new Error("Google sign-in was cancelled"), gotCode);
      });
      const timer = setTimeout(() => finish(new Error("Google sign-in timed out")), 180000);
      timer.unref?.();
      function finish(err, value) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { server.close(); } catch {}
        if (err) reject(err); else resolve(value);
      }
      server.listen(0, "127.0.0.1", () => {
        redirectUri = `http://127.0.0.1:${server.address().port}/oauth2callback`;
        Promise.resolve()
          .then(() => deps.openExternal(buildAuthUrl({ clientId, redirectUri, challenge, state })))
          .catch(() => finish(new Error("Could not open the browser for Google sign-in")));
      });
      server.on("error", (err) => finish(err));
    });
    await tokenRequest({
      client_id: clientId,
      code,
      code_verifier: verifier,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
    });
    const folder = await ensureFolder();
    return { ok: true, folderId: folder, tokenPersisted: tokenPersisted !== false };
  }

  async function api(pathname, options = {}, retried = false) {
    const token = await ensureAccessToken();
    const res = await fetchImpl(pathname.startsWith("http") ? pathname : DRIVE_API + pathname, {
      ...options,
      headers: { authorization: `Bearer ${token}`, ...(options.headers || {}) },
    });
    // An access token can die before its stated expiry (revoked, clock skew):
    // refresh once and retry instead of failing the whole sync.
    if (res.status === 401 && !retried) {
      accessToken = "";
      accessTokenExpiresAt = 0;
      return api(pathname, options, true);
    }
    if (res.status === 401) { accessToken = ""; throw new Error("not-connected"); }
    return res;
  }

  async function apiJson(pathname, options) {
    const res = await api(pathname, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error?.message || `Drive request failed (${res.status})`);
    return data;
  }

  const escapeQueryValue = (v) => String(v).replace(/\\/g, "\\\\").replace(/'/g, "\\'");

  async function findInFolder(name, parentId) {
    const q = encodeURIComponent(`name = '${escapeQueryValue(name)}' and '${parentId}' in parents and trashed = false`);
    const data = await apiJson(`/files?q=${q}&fields=files(id,name,size,modifiedTime)&orderBy=createdTime`);
    return Array.isArray(data.files) && data.files.length ? data.files[0] : null;
  }

  /** The one Stride folder on the user's Drive, created automatically once. */
  async function ensureFolder() {
    if (folderId) return folderId;
    // Oldest first: if two devices ever created a Stride folder each, every
    // device deterministically converges on the same (first) one.
    const q = encodeURIComponent(`name = '${FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`);
    const data = await apiJson(`/files?q=${q}&fields=files(id,name,createdTime)&orderBy=createdTime`);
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

  const MULTIPART_MAX = 5 * 1024 * 1024; // Drive multipart upload ceiling

  async function uploadFile(name, mimeType, body) {
    const parent = await ensureFolder();
    const existing = await findInFolder(name, parent);
    const metadata = existing ? { name } : { name, parents: [parent] };
    const bytes = Buffer.isBuffer(body) ? body : Buffer.from(String(body));
    if (bytes.length > MULTIPART_MAX) {
      // Resumable upload: initiate, then PUT the bytes to the session URL.
      const init = await api(
        existing ? `${UPLOAD_API}/files/${existing.id}?uploadType=resumable&fields=id,name,size` : `${UPLOAD_API}/files?uploadType=resumable&fields=id,name,size`,
        {
          method: existing ? "PATCH" : "POST",
          headers: { "content-type": "application/json", "x-upload-content-type": mimeType, "x-upload-content-length": String(bytes.length) },
          body: JSON.stringify(metadata),
        }
      );
      const session = init.headers && typeof init.headers.get === "function" ? init.headers.get("location") : init.headers?.location;
      if (!init.ok || !session) throw new Error("Drive upload could not start");
      const put = await fetchImpl(session, { method: "PUT", headers: { "content-length": String(bytes.length) }, body: bytes });
      const putData = await put.json().catch(() => ({}));
      if (!put.ok || !putData.id) throw new Error(putData.error?.message || "Drive upload failed");
      return { id: putData.id, name: putData.name || name, size: Number(putData.size || bytes.length) };
    }
    const boundary = "stride-" + b64url(crypto.randomBytes(12));
    const payload = Buffer.concat([
      Buffer.from(`--${boundary}\r\ncontent-type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\ncontent-type: ${mimeType}\r\n\r\n`),
      bytes,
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
    return { id: data.id, name: data.name || name, size: Number(data.size || bytes.length) };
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
      let parsed;
      try { parsed = JSON.parse(file.text); } catch { return { ok: false, reason: "corrupt-sync-file" }; }
      if (!parsed || typeof parsed !== "object" || !("payload" in parsed)) return { ok: false, reason: "corrupt-sync-file" };
      return { ok: true, found: true, payload: parsed.payload, extras: parsed.extras || {}, savedAt: parsed.savedAt || "" };
    },
    /** Attachments and backups: bytes go to Drive, only the pointer travels elsewhere. */
    async uploadAttachment(name, mimeType, base64) {
      const bytes = Buffer.from(String(base64 || ""), "base64");
      // Content-addressed name: two different recordings both called
      // "MIC Rec" must never overwrite each other, and re-uploading the same
      // bytes lands on the same file instead of duplicating it.
      const digest = crypto.createHash("sha256").update(bytes).digest("hex").slice(0, 16);
      const safeName = String(name || "attachment").replace(/[\\/:*?"<>|]/g, "_").slice(0, 120) || "attachment";
      const file = await uploadFile(`${digest}-${safeName}`, mimeType || "application/octet-stream", bytes);
      return { ok: true, fileId: file.id, name: file.name, size: file.size };
    },
    /** Fetch an extracted attachment back by its content-ref hash prefix. */
    async downloadAttachmentByHash(hash) {
      const prefix = String(hash || "").replace(/[^0-9a-f]/gi, "").slice(0, 16);
      if (!prefix) return { ok: false, reason: "bad-hash" };
      const parent = await ensureFolder();
      // Uploaded names are "<sha256-prefix>-<pointer-hash>.<ext>", so the
      // pointer hash is inside the name, not at its start.
      const q = encodeURIComponent(`name contains '${prefix}' and '${parent}' in parents and trashed = false`);
      const data = await apiJson(`/files?q=${q}&fields=files(id,name,mimeType,size)&orderBy=createdTime`);
      const file = Array.isArray(data.files) ? data.files.find((f) => String(f.name).includes(prefix)) : null;
      if (!file) return { ok: false, reason: "not-found" };
      const res = await api(`/files/${file.id}?alt=media`);
      if (!res.ok) throw new Error("Drive download failed");
      const buf = Buffer.from(await res.arrayBuffer());
      return { ok: true, fileId: file.id, name: file.name, mime: file.mimeType || "application/octet-stream", base64: buf.toString("base64") };
    },
    async uploadBackup(name, text) {
      const file = await uploadFile(name, "application/json", String(text || ""));
      return { ok: true, fileId: file.id, bytes: Buffer.byteLength(String(text || "")) };
    },
    async status() {
      return { configured: configured(), connected: connected(), folderId: folderId || null, clientSecretConfigured: Boolean(clientSecret), tokenPersisted, tokenStorage: typeof deps.tokenStore.storageMethod === "function" ? deps.tokenStore.storageMethod() : null };
    },
    disconnect() {
      accessToken = "";
      folderId = "";
      deps.tokenStore.clear();
      return { ok: true };
    },
  };
}

/**
 * Encrypted refresh-token store.
 *
 * First choice is the OS keychain via Electron safeStorage (Windows DPAPI,
 * macOS Keychain, GNOME Keyring / KWallet on Linux). On Linux machines with
 * no secret service safeStorage reports encryption unavailable (backend
 * "basic_text") and a plain safeStorage-only store silently keeps the sign-in
 * for the session only. For that case the token is kept in an AES-256-GCM
 * file whose key is derived from this machine and user, so the file alone is
 * useless copied elsewhere and the token is never stored in the clear. The
 * file is owner-only (0600) and written atomically either way.
 */
const TOKEN_FILE_PREFIX = "STRIDE-TOKEN-1\n";

function machineBinding(options = {}) {
  const os = require("node:os");
  let machineId = options.machineId || "";
  if (!machineId && process.platform === "linux") {
    for (const p of ["/etc/machine-id", "/var/lib/dbus/machine-id"]) {
      try { machineId = fs.readFileSync(p, "utf8").trim(); if (machineId) break; } catch { /* keep looking */ }
    }
  }
  const user = options.username || (() => { try { return os.userInfo().username; } catch { return ""; } })();
  return ["stride-drive-token", process.platform, machineId, os.hostname(), user, os.homedir()].join("|");
}

function createTokenStore(userDataDir, safeStorage, options = {}) {
  const file = path.join(userDataDir, "stride-drive-token.bin");
  const osEncryptionUsable = () => {
    try {
      if (!safeStorage || !safeStorage.isEncryptionAvailable()) return false;
      // basic_text encrypts with a hardcoded password: not real protection.
      if (process.platform === "linux" && typeof safeStorage.getSelectedStorageBackend === "function") {
        const backend = safeStorage.getSelectedStorageBackend();
        if (backend === "basic_text" || backend === "unknown") return false;
      }
      return true;
    } catch { return false; }
  };
  const fallbackKey = (salt) => crypto.scryptSync(machineBinding(options), salt, 32);
  const encryptFallback = (plain) => {
    const salt = crypto.randomBytes(16);
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", fallbackKey(salt), iv);
    const data = Buffer.concat([cipher.update(String(plain), "utf8"), cipher.final()]);
    return { method: "aes", salt: salt.toString("base64"), iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"), data: data.toString("base64") };
  };
  const decryptFallback = (rec) => {
    const decipher = crypto.createDecipheriv("aes-256-gcm", fallbackKey(Buffer.from(rec.salt, "base64")), Buffer.from(rec.iv, "base64"));
    decipher.setAuthTag(Buffer.from(rec.tag, "base64"));
    return Buffer.concat([decipher.update(Buffer.from(rec.data, "base64")), decipher.final()]).toString("utf8");
  };
  const writeAtomic = (buf) => {
    fs.mkdirSync(userDataDir, { recursive: true });
    const tmp = `${file}.tmp-${process.pid}`;
    fs.writeFileSync(tmp, buf, { mode: 0o600 });
    fs.renameSync(tmp, file);
    try { fs.chmodSync(file, 0o600); } catch { /* Windows has no POSIX modes */ }
  };
  const store = {
    load() {
      try {
        const raw = fs.readFileSync(file);
        const text = raw.toString("utf8");
        if (text.startsWith(TOKEN_FILE_PREFIX)) {
          const rec = JSON.parse(text.slice(TOKEN_FILE_PREFIX.length));
          if (rec.method === "os") return safeStorage.decryptString(Buffer.from(rec.data, "base64"));
          if (rec.method === "aes") return decryptFallback(rec);
          return "";
        }
        // Legacy file: raw safeStorage bytes from before the versioned format.
        if (osEncryptionUsable()) return safeStorage.decryptString(raw);
        return "";
      } catch { return ""; }
    },
    save(refreshToken) {
      try {
        const rec = osEncryptionUsable()
          ? { method: "os", data: safeStorage.encryptString(String(refreshToken)).toString("base64") }
          : encryptFallback(refreshToken);
        writeAtomic(Buffer.from(TOKEN_FILE_PREFIX + JSON.stringify(rec), "utf8"));
        // Prove the sign-in really survives before reporting it saved.
        return store.load() === String(refreshToken);
      } catch { return false; }
    },
    clear() {
      try { fs.unlinkSync(file); } catch { /* already gone */ }
    },
    storageMethod() {
      return osEncryptionUsable() ? "os-keychain" : "encrypted-file";
    },
  };
  return store;
}

module.exports = { createDriveSync, createTokenStore, createPkcePair, buildAuthUrl, FOLDER_NAME, SYNC_FILE_NAME, SCOPE };
