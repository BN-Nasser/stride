/**
 * Renderer side of Drive sync. The main process owns OAuth and tokens; this
 * only asks it to store the light payload / attachments on the user's Drive.
 * Quota fallback: when Firebase's free quota is exhausted, the light payload
 * (simple text data + Drive pointers, never file content) goes to Drive so
 * old and new users keep syncing; the app itself always works locally.
 *
 * Extracted attachments (voice recordings, embedded images/PDFs lifted out of
 * the Firebase payload) are uploaded here too, content-addressed by hash, so
 * the bytes live in the one Stride folder on the user's own Drive and only
 * the `stride-drive-ref:<hash>` pointer travels through Firebase.
 */
export function driveBridge() {
  return typeof window !== "undefined" ? window.strideDrive || null : null;
}

export async function driveStatus() {
  const bridge = driveBridge();
  if (!bridge) return { configured: false, connected: false };
  try { return await bridge.status(); } catch { return { configured: false, connected: false }; }
}

export async function connectDrive() {
  const bridge = driveBridge();
  if (!bridge) return { ok: false, reason: "not-configured" };
  return bridge.connect();
}

export async function disconnectDrive() {
  const bridge = driveBridge();
  if (!bridge || typeof bridge.disconnect !== "function") return { ok: false, reason: "not-configured" };
  return bridge.disconnect();
}

const UPLOADED_KEY = "stride-drive-uploaded-hashes";

function uploadedHashes() {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(UPLOADED_KEY) : null;
    const list = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(list) ? list : []);
  } catch { return new Set(); }
}

function rememberUploaded(hashes) {
  try {
    if (typeof localStorage === "undefined") return;
    // Keep the most recent 2000 hashes; older files are still on Drive and
    // re-uploading one is a same-name overwrite, never a duplicate.
    localStorage.setItem(UPLOADED_KEY, JSON.stringify([...hashes].slice(-2000)));
  } catch { /* storage full: dedup is an optimization, not correctness */ }
}

const EXT_BY_MIME = {
  "audio/webm": "webm", "audio/mpeg": "mp3", "audio/wav": "wav", "audio/ogg": "ogg",
  "image/png": "png", "image/jpeg": "jpg", "image/gif": "gif", "image/webp": "webp",
  "image/svg+xml": "svg", "application/pdf": "pdf",
};

/** data: URL -> base64 body for the Drive bridge (handles non-base64 bodies). */
export function dataUrlToBase64(dataUrl) {
  const comma = String(dataUrl).indexOf(",");
  if (comma < 0) return "";
  const head = String(dataUrl).slice(0, comma);
  const body = String(dataUrl).slice(comma + 1);
  if (/;base64/i.test(head)) return body.replace(/\s/g, "");
  let text = body;
  try { text = decodeURIComponent(body); } catch { /* raw body as-is */ }
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  bytes.forEach((b) => { binary += String.fromCharCode(b); });
  return btoa(binary);
}

/**
 * Upload extracted attachments to Drive. Only when already connected unless
 * connectIfNeeded (quota fallback, where Drive is the sync path). Returns
 * { uploaded, skipped, failed }; never throws, local data is untouched.
 */
export async function uploadExtractedToDrive(extracted, { connectIfNeeded = false } = {}) {
  const result = { uploaded: 0, skipped: 0, failed: 0 };
  const list = Array.isArray(extracted) ? extracted.filter((e) => e && e.hash && e.dataUrl) : [];
  if (!list.length) return result;
  const bridge = driveBridge();
  if (!bridge) { result.skipped = list.length; return result; }
  const status = await driveStatus();
  if (!status.configured) { result.skipped = list.length; return result; }
  if (!status.connected) {
    if (!connectIfNeeded) { result.skipped = list.length; return result; }
    const connected = await bridge.connect().catch(() => null);
    if (!connected || connected.ok !== true) { result.failed = list.length; return result; }
  }
  const done = uploadedHashes();
  for (const item of list) {
    if (done.has(item.hash)) { result.skipped += 1; continue; }
    const ext = EXT_BY_MIME[item.mime] || "bin";
    const up = await bridge.uploadAttachment(`${item.hash}.${ext}`, item.mime, dataUrlToBase64(item.dataUrl)).catch(() => null);
    if (up && up.ok === true) { result.uploaded += 1; done.add(item.hash); }
    else result.failed += 1;
  }
  rememberUploaded(done);
  return result;
}

/** Returns true only when the light payload is confirmed on Drive. */
export async function quotaFallbackToDrive(lightPayload, extras, extracted) {
  const bridge = driveBridge();
  if (!bridge) return false;
  const status = await driveStatus();
  if (!status.configured) return false;
  if (!status.connected) {
    const connected = await bridge.connect().catch(() => null);
    if (!connected || connected.ok !== true) return false;
  }
  const uploaded = await bridge.uploadSync(lightPayload, extras || {}).catch(() => null);
  if (!uploaded || uploaded.ok !== true) return false;
  // Attachments ride along: quota fallback must not strand voice/images
  // locally while the light payload syncs through Drive.
  await uploadExtractedToDrive(extracted, { connectIfNeeded: false }).catch(() => null);
  return true;
}

/** Attachment bytes go to Drive only; the caller keeps the returned pointer. */
export async function uploadAttachmentToDrive(name, mime, base64) {
  const bridge = driveBridge();
  if (!bridge) return { ok: false, reason: "not-configured" };
  return bridge.uploadAttachment(name, mime, base64);
}

/** Fetch an extracted attachment back from Drive by its pointer hash. */
export async function downloadExtractedFromDrive(hash) {
  const bridge = driveBridge();
  if (!bridge || typeof bridge.downloadAttachmentByHash !== "function") return { ok: false, reason: "not-configured" };
  return bridge.downloadAttachmentByHash(hash);
}

export async function uploadBackupToDrive(name, text) {
  const bridge = driveBridge();
  if (!bridge) return { ok: false, reason: "not-configured" };
  return bridge.uploadBackup(name, text);
}
