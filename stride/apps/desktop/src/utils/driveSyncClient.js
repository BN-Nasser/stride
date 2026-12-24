/**
 * Renderer side of Drive sync. The main process owns OAuth and tokens; this
 * only asks it to store the light payload / attachments on the user's Drive.
 * Quota fallback: when Firebase's free quota is exhausted, the light payload
 * (simple text data + Drive pointers, never file content) goes to Drive so
 * old and new users keep syncing; the app itself always works locally.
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

/** Returns true only when the light payload is confirmed on Drive. */
export async function quotaFallbackToDrive(lightPayload, extras) {
  const bridge = driveBridge();
  if (!bridge) return false;
  const status = await driveStatus();
  if (!status.configured) return false;
  if (!status.connected) {
    const connected = await bridge.connect().catch(() => null);
    if (!connected || connected.ok !== true) return false;
  }
  const uploaded = await bridge.uploadSync(lightPayload, extras || {}).catch(() => null);
  return Boolean(uploaded && uploaded.ok === true);
}

/** Attachment bytes go to Drive only; the caller keeps the returned pointer. */
export async function uploadAttachmentToDrive(name, mime, base64) {
  const bridge = driveBridge();
  if (!bridge) return { ok: false, reason: "not-configured" };
  return bridge.uploadAttachment(name, mime, base64);
}

export async function uploadBackupToDrive(name, text) {
  const bridge = driveBridge();
  if (!bridge) return { ok: false, reason: "not-configured" };
  return bridge.uploadBackup(name, text);
}
