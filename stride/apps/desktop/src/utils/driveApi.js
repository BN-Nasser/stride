// The Drive calls themselves: the app's folder, an upload, a download, a delete.
//
// Every call goes through the in-memory token store, so nothing here can write a
// token to settings or a backup. Files are created under drive.file, which means
// the app only ever sees the files it made itself.
import {
  DRIVE_FILES_URL,
  DRIVE_FILE_FIELDS,
  DRIVE_FOLDER_NAME,
  driveCreateUrl,
  driveDownloadUrl,
  driveFolderQuery,
  driveUploadUrl,
  parseDriveFile,
  attachmentFromDriveFile,
} from "@stride/shared";
import { tokenFor } from "./driveTokens";

const FIELDS = encodeURIComponent(DRIVE_FILE_FIELDS);

function authHeaders(accountId) {
  const token = tokenFor(accountId);
  if (!token) throw new Error("no_token");
  return { Authorization: `Bearer ${token}` };
}

async function readJson(res) {
  const text = await res.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = null; }
  if (!res.ok) {
    const reason = body?.error?.status || body?.error?.message || `http_${res.status}`;
    throw new Error(reason);
  }
  return body;
}

/** The folder the app owns inside this account, created the first time it is needed. */
export async function ensureFolder(accountId, name = DRIVE_FOLDER_NAME) {
  const headers = authHeaders(accountId);
  const list = await readJson(await fetch(`${DRIVE_FILES_URL}?q=${encodeURIComponent(driveFolderQuery(name))}&fields=${FIELDS}&spaces=drive`, { headers }));
  const found = parseDriveFile(list?.files?.[0]);
  if (found) return found.id;
  const created = await readJson(await fetch(driveCreateUrl(), {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ name, mimeType: "application/vnd.google-apps.folder" }),
  }));
  const folder = parseDriveFile(created);
  if (!folder) throw new Error("folder_failed");
  return folder.id;
}

/**
 * Upload one file and return the pointer to store. The bytes go to Drive; what
 * comes back is only what the task needs to find them again.
 */
export async function uploadFile({ accountId, file, folderId, addedOn = "" }) {
  const headers = authHeaders(accountId);
  if (!file || !file.size) throw new Error("empty");
  const parent = folderId || (await ensureFolder(accountId));
  const mime = file.type || "application/octet-stream";
  const boundary = `stride-${Math.random().toString(36).slice(2)}`;
  const meta = { name: file.name, mimeType: mime, parents: [parent] };
  const body = new Blob([
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n`,
    JSON.stringify(meta),
    `\r\n--${boundary}\r\nContent-Type: ${mime}\r\n\r\n`,
    file,
    `\r\n--${boundary}--`,
  ]);
  const res = await fetch(driveUploadUrl(), {
    method: "POST",
    headers: { ...headers, "Content-Type": `multipart/related; boundary=${boundary}` },
    body,
  });
  const created = parseDriveFile(await readJson(res));
  return attachmentFromDriveFile(created, accountId, addedOn);
}

/** The file's bytes, for opening or saving it again. */
export async function downloadFile(accountId, fileId) {
  const headers = authHeaders(accountId);
  const res = await fetch(driveDownloadUrl(fileId), { headers });
  if (!res.ok) throw new Error(`http_${res.status}`);
  return res.blob();
}

/** Remove the file from Drive. The pointer is dropped by the caller. */
export async function deleteFile(accountId, fileId) {
  const headers = authHeaders(accountId);
  const res = await fetch(`${DRIVE_FILES_URL}/${encodeURIComponent(fileId)}`, { method: "DELETE", headers });
  if (!res.ok && res.status !== 404) throw new Error(`http_${res.status}`);
  return true;
}
