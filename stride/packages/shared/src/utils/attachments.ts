/**
 * Attachments: the files a task carries. The bytes never live in Firestore - only the
 * pointer does - so this module owns the pointer shape, the per-account size accounting
 * and the rules about where a file sits. Nothing here talks to Drive or to the disk; the
 * backends are named, not called.
 */
export type AttachmentSource = "drive" | "local";

export interface AttachmentPointer {
  id: string;
  name: string;
  /** bytes */
  size: number;
  mime: string;
  source: AttachmentSource;
  /** the connected Google account that holds the file; null while it is local only */
  accountId: string | null;
  /** Drive file id, or the local key for a file that has not been uploaded yet */
  fileId: string;
  /** day key the file was attached, for grouping in the UI */
  addedOn: string;
}

/** Drive's simple-upload ceiling is 5 MB; above that the resumable path is needed, so this stays under it. */
export const MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024;
export const MAX_ATTACHMENTS_PER_TASK = 10;

const clean = (v: unknown, max: number): string => String(v ?? "").replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, max);
const bytes = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
};
const dayKey = (v: unknown): string => {
  const s = String(v ?? "");
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
};

/** A pointer from stored or imported data, or null when there is nothing usable to point at. */
export function normalizeAttachment(raw: unknown, fallbackDay = ""): AttachmentPointer | null {
  const o = (raw && typeof raw === "object" ? raw : null) as Record<string, unknown> | null;
  if (!o) return null;
  const name = clean(o.name, 200);
  const fileId = clean(o.fileId ?? o.driveFileId, 300);
  const size = bytes(o.size);
  if (!name || !fileId || size <= 0) return null;
  const accountId = o.accountId ? clean(o.accountId, 120) : null;
  const source: AttachmentSource = o.source === "local" || (!accountId && o.source !== "drive") ? "local" : "drive";
  return {
    id: clean(o.id, 120) || `att_${fileId.slice(0, 12)}`,
    name,
    size: Math.min(size, MAX_ATTACHMENT_BYTES),
    mime: clean(o.mime, 120) || "application/octet-stream",
    source: source === "drive" && !accountId ? "local" : source,
    accountId: source === "drive" ? accountId : null,
    fileId,
    addedOn: dayKey(o.addedOn) || dayKey(fallbackDay),
  };
}

/** A task's list, cleaned, de-duplicated by id and capped at what the detail screen can show. */
export function normalizeAttachments(raw: unknown, fallbackDay = ""): AttachmentPointer[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: AttachmentPointer[] = [];
  for (const item of raw) {
    const p = normalizeAttachment(item, fallbackDay);
    if (!p || seen.has(p.id)) continue;
    seen.add(p.id);
    out.push(p);
    if (out.length >= MAX_ATTACHMENTS_PER_TASK) break;
  }
  return out;
}

/** True while the file exists only on this device and still has to be uploaded. */
export const isLocalOnly = (p: AttachmentPointer | null | undefined): boolean => !!p && (p.source === "local" || !p.accountId);

/** Why a file cannot be attached, or null when it can. */
export function attachmentRejection(list: AttachmentPointer[] | null | undefined, size: unknown): string | null {
  const items = Array.isArray(list) ? list : [];
  if (items.length >= MAX_ATTACHMENTS_PER_TASK) return "too_many";
  const s = bytes(size);
  if (s <= 0) return "empty";
  if (s > MAX_ATTACHMENT_BYTES) return "too_large";
  return null;
}

/** Bytes held per Google account; the null key is everything that is still local only. */
export function usageByAccount(list: AttachmentPointer[] | null | undefined): Record<string, number> {
  const out: Record<string, number> = {};
  for (const p of Array.isArray(list) ? list : []) {
    const key = isLocalOnly(p) ? "local" : String(p.accountId);
    out[key] = (out[key] || 0) + bytes(p.size);
  }
  return out;
}

export const totalAttachmentBytes = (list: AttachmentPointer[] | null | undefined): number =>
  (Array.isArray(list) ? list : []).reduce((sum, p) => sum + bytes(p.size), 0);

/**
 * What goes into Firestore: the pointer and nothing else. Kept as its own function so the
 * "no file bytes in the database" rule is enforced in one place.
 */
export function attachmentDoc(p: AttachmentPointer): Record<string, string | number> {
  return { id: p.id, name: p.name, size: bytes(p.size), mime: p.mime, accountId: p.accountId ?? "", fileId: p.fileId, addedOn: p.addedOn };
}

/** Spread a file across accounts: the pointer moves, the bytes are copied by the caller. */
export function withAccount(p: AttachmentPointer, accountId: string | null): AttachmentPointer {
  if (!accountId) return { ...p, source: "local", accountId: null };
  return { ...p, source: "drive", accountId };
}

export function formatBytes(n: unknown, ar = false): string {
  const v = bytes(n);
  if (v < 1024) return ar ? `${v} بايت` : `${v} B`;
  const kb = v / 1024;
  if (kb < 1024) return `${Math.round(kb)} ${ar ? "ك.ب" : "KB"}`;
  const mb = kb / 1024;
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} ${ar ? "م.ب" : "MB"}`;
}
