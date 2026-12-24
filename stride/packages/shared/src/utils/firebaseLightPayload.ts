/**
 * The Firebase payload guard. Hard rule from the owner: no attachment file ever
 * goes to Firebase for any user - no PDF, no voice, no image, no binary, no
 * base64. Files live on the user's own Google Drive. Firebase carries only the
 * light text data (task names, small fields, settings) plus a Drive pointer
 * (id / name / size) for each attachment, never its content.
 *
 * sanitizeForFirebase() walks any payload and:
 *  - replaces every data: URL (embedded image / audio / file) with a short
 *    `stride-drive-ref:<hash>` placeholder and reports it as extracted, so the
 *    caller can upload the bytes to Drive and keep the pointer;
 *  - drops binary-shaped fields (base64 / blob / bytes / file content keys);
 *  - normalizes attachment lists to pointer-only docs via attachmentDoc().
 * assertNoAttachmentContent() is the explicit proof used before every write.
 * rehydrateFromLocal() puts the local embedded content back after a pull, so
 * stripping for Firebase never deletes anything on the device.
 */
import { attachmentDoc, normalizeAttachments } from "./attachments";
import { stableStringify } from "./hash";

export interface ExtractedAttachment {
  /** stable content hash; the placeholder in the light payload carries it */
  hash: string;
  mime: string;
  /** decoded byte size estimate */
  size: number;
  /** the data: URL itself - for Drive upload only, never for Firebase */
  dataUrl: string;
}

export interface LightPayloadResult<T> {
  payload: T;
  extracted: ExtractedAttachment[];
  bytesBefore: number;
  bytesAfter: number;
}

export const DRIVE_REF_PREFIX = "stride-drive-ref:";

// Data URLs in the wild carry parameters (audio/webm;codecs=opus;base64,...)
// and non-base64 bodies (image/svg+xml;utf8,<svg...>). Both must be caught:
// the body runs until a quote, whitespace or "<" (HTML attribute boundaries).
const DATA_URL_RE = /data:([a-z0-9.+-]+\/[a-z0-9.+-]+)?((?:;[^,\s"']*)?),([^\s"'<]+|<[^"']*)/i;
const DATA_URL_RE_G = /data:([a-z0-9.+-]+\/[a-z0-9.+-]+)?((?:;[^,\s"']*)?),([^\s"'<]+|<[^"']*)/gi;
// Detection is wider than extraction (raw unencoded SVG bodies): assert must
// catch anything extraction could not cleanly lift out, never leak it.
const DATA_URL_DETECT = /data:[a-z0-9.+-]+\/[a-z0-9.+-]+(?:;[^,\s"']*)?,/i;
const BINARY_KEYS = new Set([
  "base64", "contentBase64", "dataBase64", "fileData", "fileContent",
  "blob", "bytes", "binary", "audioData", "voiceData", "pdfData", "imageData",
]);
const LONG_BASE64_RE = /^[A-Za-z0-9+/=\s]{512,}$/;

export function utf8Bytes(value: unknown): number {
  return new TextEncoder().encode(typeof value === "string" ? value : stableStringify(value ?? null)).length;
}

/** Small stable hash (FNV-1a 64-bit, hex) - identity for placeholders, not security. */
export function contentHash(text: string): string {
  let h1 = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const mask = 0xffffffffffffffffn;
  for (let i = 0; i < text.length; i++) {
    h1 ^= BigInt(text.charCodeAt(i));
    h1 = (h1 * prime) & mask;
  }
  return h1.toString(16).padStart(16, "0");
}

function dataUrlSize(dataUrl: string): number {
  const comma = dataUrl.indexOf(",");
  const body = comma >= 0 ? dataUrl.slice(comma + 1) : "";
  if (/;base64/i.test(dataUrl.slice(0, comma + 1))) return Math.floor((body.length * 3) / 4);
  try { return utf8Bytes(decodeURIComponent(body)); } catch { return body.length; }
}

function extractDataUrl(whole: string, mime: string | undefined, extracted: Map<string, ExtractedAttachment>): string {
  const hash = contentHash(whole);
  if (!extracted.has(hash)) {
    extracted.set(hash, { hash, mime: String(mime || "application/octet-stream").toLowerCase(), size: dataUrlSize(whole), dataUrl: whole });
  }
  return hash;
}

/**
 * Attachment lists: pointer docs pass through, but note recordings carry
 * their bytes inline ({ name, type: "audio", data: "data:audio/..." }) with
 * no fileId/size. Those must not vanish from the synced payload: extract the
 * bytes for Drive and keep a pointer whose fileId is the content ref, so the
 * other device knows the recording exists and where its bytes live.
 */
function sanitizeAttachments(value: unknown[], extracted: Map<string, ExtractedAttachment>): unknown[] {
  const out: unknown[] = [];
  for (const item of value) {
    const o = item && typeof item === "object" ? (item as Record<string, unknown>) : null;
    const inline = o ? [o.data, o.dataUrl, o.content].find((v) => typeof v === "string" && DATA_URL_RE.test(v)) as string | undefined : undefined;
    if (o && inline) {
      const m = DATA_URL_RE.exec(inline);
      const whole = m ? m[0] : inline;
      const hash = extractDataUrl(whole, m?.[1], extracted);
      const created = Number(o.createdAt);
      const doc: Record<string, unknown> = {
        id: String(o.id || `att_${hash.slice(0, 12)}`),
        name: String(o.name || "attachment"),
        size: dataUrlSize(whole),
        mime: String(m?.[1] || o.mime || "application/octet-stream").toLowerCase(),
        accountId: "",
        fileId: DRIVE_REF_PREFIX + hash,
        addedOn: typeof o.addedOn === "string" ? o.addedOn : Number.isFinite(created) && created > 0 ? new Date(created).toISOString().slice(0, 10) : "",
      };
      if (typeof o.type === "string") doc.type = o.type;
      if (typeof o.duration === "string") doc.duration = o.duration;
      out.push(doc);
    } else {
      out.push(...normalizeAttachments([item]).map((p) => attachmentDoc(p)));
    }
    if (out.length >= 10) break;
  }
  return out;
}

function sanitizeValue(value: unknown, extracted: Map<string, ExtractedAttachment>, keyHint: string): unknown {
  if (typeof value === "string") {
    // Embedded anywhere (note HTML <img src="data:...">, settings background, ...):
    // every data: URL becomes a Drive-ref placeholder, the bytes are extracted.
    if (DATA_URL_DETECT.test(value)) {
      // A whole-field data URL with a raw body (unencoded SVG) cannot be
      // delimited inside the string: the field itself is the file.
      const trimmed = value.trim();
      if (/^data:/i.test(trimmed) && /[\s<]/.test(trimmed)) {
        const mime = /^data:([a-z0-9.+-]+\/[a-z0-9.+-]+)/i.exec(trimmed)?.[1];
        return DRIVE_REF_PREFIX + extractDataUrl(trimmed, mime, extracted);
      }
      return value.replace(DATA_URL_RE_G, (whole, mime) => DRIVE_REF_PREFIX + extractDataUrl(whole, mime, extracted));
    }
    // A long bare base64 blob under a binary-shaped key is file content, not text.
    if ((BINARY_KEYS.has(keyHint) || keyHint === "data") && LONG_BASE64_RE.test(value)) {
      const hash = contentHash(value);
      if (!extracted.has(hash)) extracted.set(hash, { hash, mime: "application/octet-stream", size: Math.floor((value.length * 3) / 4), dataUrl: value });
      return DRIVE_REF_PREFIX + hash;
    }
    return value;
  }
  if (Array.isArray(value)) {
    if (keyHint === "attachments") {
      return sanitizeAttachments(value, extracted);
    }
    return value.map((item) => sanitizeValue(item, extracted, ""));
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (BINARY_KEYS.has(k) && typeof v !== "string") continue; // raw bytes object: never to Firebase
      out[k] = sanitizeValue(v, extracted, k);
    }
    return out;
  }
  return value;
}

/** Light copy of a payload that is safe for Firebase, plus what was taken out. */
export function sanitizeForFirebase<T>(payload: T): LightPayloadResult<T> {
  const extracted = new Map<string, ExtractedAttachment>();
  const light = sanitizeValue(payload, extracted, "") as T;
  return {
    payload: light,
    extracted: [...extracted.values()],
    bytesBefore: utf8Bytes(payload),
    bytesAfter: utf8Bytes(light),
  };
}

/**
 * Explicit proof for tests and for the write path: throws if any attachment
 * content (data: URL, binary field, long base64 blob) is present anywhere.
 */
export function assertNoAttachmentContent(payload: unknown, path = "$"): void {
  if (typeof payload === "string") {
    if (DATA_URL_DETECT.test(payload)) throw new Error(`Attachment content in Firebase payload at ${path}`);
    return;
  }
  if (Array.isArray(payload)) {
    payload.forEach((item, i) => assertNoAttachmentContent(item, `${path}[${i}]`));
    return;
  }
  if (payload && typeof payload === "object") {
    for (const [k, v] of Object.entries(payload as Record<string, unknown>)) {
      if (BINARY_KEYS.has(k) && v != null && !(typeof v === "string" && v.startsWith(DRIVE_REF_PREFIX))) {
        throw new Error(`Binary field "${k}" in Firebase payload at ${path}`);
      }
      if (typeof v === "string" && (BINARY_KEYS.has(k) || k === "data") && LONG_BASE64_RE.test(v)) {
        throw new Error(`Base64 file content in Firebase payload at ${path}.${k}`);
      }
      assertNoAttachmentContent(v, `${path}.${k}`);
    }
  }
}

/** Put locally-held embedded content back into a pulled light payload. */
export function rehydrateFromLocal<T>(light: T, localOriginal: unknown): T {
  const extracted = new Map<string, ExtractedAttachment>();
  sanitizeValue(localOriginal, extracted, "");
  if (!extracted.size) return light;
  const walk = (value: unknown): unknown => {
    if (typeof value === "string" && value.includes(DRIVE_REF_PREFIX)) {
      return value.replace(/stride-drive-ref:([0-9a-f]{16})/g, (whole, hash) => extracted.get(hash)?.dataUrl || whole);
    }
    if (Array.isArray(value)) return value.map(walk);
    if (value && typeof value === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = walk(v);
      // A note-recording pointer pulled from the cloud gets its inline bytes
      // back as `data` (what the player reads); the ref stays as fileId so
      // the next sanitize extracts the same hash and nothing duplicates.
      const fid = (value as Record<string, unknown>).fileId;
      if (typeof fid === "string" && fid.startsWith(DRIVE_REF_PREFIX)) {
        const local = extracted.get(fid.slice(DRIVE_REF_PREFIX.length));
        if (local) { out.fileId = fid; out.data = local.dataUrl; }
      }
      return out;
    }
    return value;
  };
  return walk(light) as T;
}
