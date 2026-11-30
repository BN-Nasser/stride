/** C-C quick capture queue + apply (pure logic; storage and store writes are injected).
 *  Complements Z15 quickCapture.ts (draft/picker/planSave) and mirrors desktop electron/captureQueue.cjs
 *  semantics: write before ack, at-least-once delivery, idempotent apply via the capture-id ledger.
 *  The queue is DEVICE-LOCAL ONLY (CAPTURE_QUEUE_KEY): never synced, never inside extras/selective sync,
 *  excluded from backups. No other stored fields are introduced. */
import {
  type CaptureDraft, type CaptureTarget, type CaptureOp, type FolderRef, type CourseRef, type NoteRef,
  DEFAULT_TARGET, normalizeTarget, newDraft, setDraftHtml, isDraftEmpty, planSave, recordApplied, textToHtml,
} from './quickCapture';
import { type SyncRules, DEFAULT_SYNC_RULES } from './selectiveSync';

export const CAPTURE_QUEUE_KEY = 'stride_capture_queue_v1';
export const MAX_QUEUE_ENTRIES = 200;
export const MAX_ENTRY_BYTES = 8 * 1024 * 1024;

export interface QueueEntry { id: string; html: string; target: CaptureTarget | null; createdAt: number; queuedAt: number }

/* ---------- serialization ---------- */
const byteLen = (s: string) => { let n = 0; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0xd800 || c >= 0xe000 ? 3 : (i++, 4); } return n; };
export function parseQueue(raw: string | null | undefined): QueueEntry[] {
  try {
    const v = raw ? JSON.parse(raw) : null;
    if (!v || typeof v !== 'object' || !Array.isArray(v.entries)) return [];
    return v.entries
      .filter((e: any) => e && typeof e.id === 'string' && typeof e.html === 'string')
      .map((e: any) => ({ id: e.id, html: e.html, target: e.target ? normalizeTarget(e.target) : null, createdAt: Number(e.createdAt) || 0, queuedAt: Number(e.queuedAt) || 0 }));
  } catch { return []; }
}
export const serializeQueue = (entries: readonly QueueEntry[]): string => JSON.stringify({ v: 1, entries });

/* ---------- the queue (storage adapter injected; the adapter owns atomicity) ---------- */
export interface QueueStore { read(): string | null; write(raw: string): void }
export interface Queue {
  pending(): QueueEntry[];
  enqueue(entry: { id: string; html: string; target?: CaptureTarget | null; createdAt?: number }): { ok: boolean; duplicate?: boolean; reason?: 'bad-id' | 'bad-html' | 'too-large' | 'full' | 'write' };
  ack(id: string): boolean;
}
export function createCaptureQueue(store: QueueStore, now: () => number = Date.now): Queue {
  const load = (): QueueEntry[] => { try { return parseQueue(store.read()); } catch { return []; } };
  const save = (entries: QueueEntry[]): boolean => { try { store.write(serializeQueue(entries)); return true; } catch { return false; } };
  return {
    pending: () => load(),
    enqueue(entry) {
      if (!entry || typeof entry.id !== 'string' || !entry.id || entry.id.length > 120) return { ok: false, reason: 'bad-id' };
      if (typeof entry.html !== 'string') return { ok: false, reason: 'bad-html' };
      if (byteLen(entry.html) > MAX_ENTRY_BYTES) return { ok: false, reason: 'too-large' };
      const list = load();
      if (list.some((e) => e.id === entry.id)) return { ok: true, duplicate: true };
      if (list.length >= MAX_QUEUE_ENTRIES) return { ok: false, reason: 'full' };
      const clean: QueueEntry = { id: entry.id, html: entry.html, target: entry.target ? normalizeTarget(entry.target) : null, createdAt: Number.isFinite(entry.createdAt) ? (entry.createdAt as number) : now(), queuedAt: now() };
      return save([...list, clean]) ? { ok: true } : { ok: false, reason: 'write' };
    },
    ack(id) {
      const list = load();
      if (!list.some((e) => e.id === id)) return true; // replay safe
      return save(list.filter((e) => e.id !== id));
    },
  };
}

/* ---------- apply pending captures through the store (idempotent via the ledger) ---------- */
export interface StoreOps {
  createNote(op: Extract<CaptureOp, { op: 'createNote' }>): void;
  appendToNote(op: Extract<CaptureOp, { op: 'appendToNote' }>): void;
  createCourse(op: Extract<CaptureOp, { op: 'createCourse' }>): void;
  addCourseSubtask(op: Extract<CaptureOp, { op: 'addCourseSubtask' }>): void;
}
export interface ApplyContext { folders: FolderRef[]; courses: CourseRef[]; notes?: NoteRef[]; rules?: SyncRules; now: number; applied?: string[] }
export interface ApplyResult { applied: string[]; failed: { id: string; reason: string }[]; ledger: string[]; remaining: QueueEntry[] }
/** Apply every pending entry oldest-first. A dropped-empty or already-applied entry is acked without ops.
 *  An entry whose ops throw stays in the queue for the next run (at-least-once). */
export function applyPendingCaptures(queue: Queue, ctx: ApplyContext, ops: StoreOps): ApplyResult {
  let ledger = (ctx.applied || []).slice();
  const applied: string[] = [], failed: { id: string; reason: string }[] = [], remaining: QueueEntry[] = [];
  const sorted = queue.pending().slice().sort((a, b) => a.queuedAt - b.queuedAt);
  for (const e of sorted) {
    const draft: CaptureDraft = setDraftHtml({ ...newDraft(e.createdAt || ctx.now, e.target || { ...DEFAULT_TARGET }, e.id) }, e.html, ctx.now);
    if (isDraftEmpty(draft)) { if (queue.ack(e.id)) applied.push(e.id); continue; }
    const plan = planSave(draft, { folders: ctx.folders, courses: ctx.courses, notes: ctx.notes, rules: ctx.rules || DEFAULT_SYNC_RULES, now: ctx.now, applied: ledger });
    if (!plan.ok) { if (queue.ack(e.id)) applied.push(e.id); continue; }
    if (plan.replayed) { if (queue.ack(e.id)) applied.push(e.id); continue; }
    try {
      for (const op of plan.ops) ops[op.op](op as never);
      ledger = recordApplied(ledger, e.id);
      if (queue.ack(e.id)) applied.push(e.id); else remaining.push(e);
    } catch { failed.push({ id: e.id, reason: 'apply' }); remaining.push(e); }
  }
  return { applied, failed, ledger, remaining };
}

/* ---------- share-sheet / shortcut intake ---------- */
export interface SharePayload { text?: string; url?: string; title?: string }
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Build a capture draft from a share payload (title + url become a linked first line). Null when nothing usable arrived. */
export function draftFromShare(share: SharePayload, now: number, target?: CaptureTarget | null): CaptureDraft | null {
  const text = (share.text || '').trim(), url = (share.url || '').trim(), title = (share.title || '').trim();
  if (!text && !url) return null;
  const parts: string[] = [];
  if (url) parts.push(`<p>${title ? `<a href="${esc(url)}">${esc(title)}</a>` : `<a href="${esc(url)}">${esc(url)}</a>`}</p>`);
  if (text) parts.push(textToHtml(text));
  return setDraftHtml(newDraft(now, target || null), parts.join(''), now);
}
