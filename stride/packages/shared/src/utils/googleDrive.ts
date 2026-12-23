/**
 * Google Drive for attachments. The file bytes live in the user's own Drive;
 * the database only ever holds the pointer. This module owns the connection
 * rules - which accounts are linked, whether a token is still usable, and what
 * the app is allowed to ask Google for. It never calls Google itself.
 */
import { normalizeAttachment, type AttachmentPointer } from "./attachments";

export const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
/** drive.file plus the identity scopes needed to know which account just connected. */
export const DRIVE_SCOPES = `openid email profile ${DRIVE_SCOPE}`;
/** Folder the app creates inside the user's Drive; created on first upload. */
export const DRIVE_FOLDER_NAME = "Stride attachments";
export const MAX_DRIVE_ACCOUNTS = 5;

/** A client id from Google Cloud Console, e.g. 1234-abc.apps.googleusercontent.com */
const CLIENT_ID_RE = /^\d+-[a-z0-9]{6,}\.apps\.googleusercontent\.com$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const clean = (v: unknown, max: number): string =>
  String(v ?? "").replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, max);
const dayKey = (v: unknown): string => {
  const s = String(v ?? "");
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
};

export interface DriveAccount {
  /** stable per Google account, from the id token / userinfo `sub` */
  id: string;
  email: string;
  name: string;
  /** day key the account was linked, so the list can say when */
  connectedOn: string;
}

/** The client id as stored in settings: trimmed, and empty when it is not usable. */
export function normalizeClientId(raw: unknown): string {
  const v = clean(raw, 200);
  return CLIENT_ID_RE.test(v) ? v : "";
}

export const isDriveClientId = (raw: unknown): boolean => normalizeClientId(raw) !== "";

/** A linked account from stored or imported data, or null when there is nothing usable. */
export function normalizeDriveAccount(raw: unknown, fallbackDay = ""): DriveAccount | null {
  const o = (raw && typeof raw === "object" ? raw : null) as Record<string, unknown> | null;
  if (!o) return null;
  const email = clean(o.email, 200).toLowerCase();
  if (!EMAIL_RE.test(email)) return null;
  const id = clean(o.id ?? o.sub ?? o.accountId, 120) || email;
  return {
    id,
    email,
    name: clean(o.name, 120),
    connectedOn: dayKey(o.connectedOn) || dayKey(fallbackDay),
  };
}

/** The account list, de-duplicated by email and capped at what the panel shows. */
export function normalizeDriveAccounts(raw: unknown, fallbackDay = ""): DriveAccount[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: DriveAccount[] = [];
  for (const item of raw) {
    const a = normalizeDriveAccount(item, fallbackDay);
    if (!a || seen.has(a.email)) continue;
    seen.add(a.email);
    out.push(a);
    if (out.length >= MAX_DRIVE_ACCOUNTS) break;
  }
  return out;
}

/** Expiry stamp from an OAuth `expires_in` (seconds), so a stale token is never used. */
export const tokenExpiry = (expiresIn: unknown, now = Date.now()): number => {
  const s = Number(expiresIn);
  return Number.isFinite(s) && s > 0 ? now + Math.round(s) * 1000 : now;
};

/** False once the token is within a minute of expiry: Google would reject it anyway. */
export function isTokenFresh(expiresAt: unknown, now = Date.now(), skewMs = 60_000): boolean {
  const at = Number(expiresAt);
  return Number.isFinite(at) && at > 0 && at - skewMs > now;
}

/** What the panel shows for an account: its name when Google gave one, else the address. */
export function accountLabel(a: DriveAccount | null | undefined): string {
  if (!a) return "";
  return a.name && a.name !== a.email ? `${a.name} (${a.email})` : a.email;
}

/** True when at least one account can receive uploads. */
export const hasDriveAccount = (accounts: DriveAccount[] | null | undefined): boolean =>
  Array.isArray(accounts) && accounts.length > 0;

/* ---------------------------------------------------------------- Drive REST */

export const DRIVE_FILES_URL = "https://www.googleapis.com/drive/v3/files";
export const DRIVE_UPLOAD_URL = "https://www.googleapis.com/upload/drive/v3/files";

/** Only the fields the pointer needs, so a listing cannot pull file bytes or extra metadata. */
export const DRIVE_FILE_FIELDS = "id,name,size,mimeType,parents";

/** A file's bytes, straight from Drive. */
export const driveDownloadUrl = (fileId: unknown): string => {
  const id = clean(fileId, 300);
  return id ? `${DRIVE_FILES_URL}/${encodeURIComponent(id)}?alt=media` : "";
};

/** Simple upload: one request, body = the bytes. Above 5 MB the caller must use the resumable path. */
export const driveUploadUrl = (): string => `${DRIVE_UPLOAD_URL}?uploadType=media&fields=${encodeURIComponent(DRIVE_FILE_FIELDS)}`;

/** Metadata-only create, used for the folder the app owns. */
export const driveCreateUrl = (): string => `${DRIVE_FILES_URL}?fields=${encodeURIComponent(DRIVE_FILE_FIELDS)}`;

/** The query for "the app's folder, if it already exists". */
export const driveFolderQuery = (name: string = DRIVE_FOLDER_NAME): string => {
  const safe = String(name).replace(/['\\]/g, "\\$&");
  return `mimeType = 'application/vnd.google-apps.folder' and name = '${safe}' and trashed = false`;
};

/** Files inside a folder, newest first, for the folder's own listing. */
export const driveFolderChildrenQuery = (folderId: unknown): string => {
  const id = clean(folderId, 300);
  return id ? `'${id}' in parents and trashed = false` : "";
};

export interface DriveFile {
  id: string;
  name: string;
  size: number;
  mime: string;
}

/** A Drive file from an API response, or null when the response is not a usable file. */
export function parseDriveFile(raw: unknown): DriveFile | null {
  const o = (raw && typeof raw === "object" ? raw : null) as Record<string, unknown> | null;
  if (!o) return null;
  const id = clean(o.id, 300);
  if (!id) return null;
  const size = Number(o.size);
  return {
    id,
    name: clean(o.name, 200) || id,
    size: Number.isFinite(size) && size > 0 ? Math.round(size) : 0,
    mime: clean(o.mimeType, 120) || "application/octet-stream",
  };
}

/** The pointer to store after an upload: Drive owns the bytes, the pointer owns the facts. */
export function attachmentFromDriveFile(file: DriveFile | null, accountId: string, addedOn = ""): AttachmentPointer | null {
  if (!file || !file.id || !accountId) return null;
  return normalizeAttachment({
    id: `att_${file.id.slice(0, 12)}`,
    name: file.name,
    size: file.size,
    mime: file.mime,
    source: "drive",
    accountId,
    fileId: file.id,
    addedOn,
  }, addedOn);
}
