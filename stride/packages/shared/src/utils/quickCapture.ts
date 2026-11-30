// Z15 quick capture: pure logic (draft state, target picker, save routing, shortcut/overlay config). No I/O, no UI, no native code.
import { htmlToText, foldArabic } from './noteText';
import { SyncRules, DEFAULT_SYNC_RULES } from './selectiveSync';
import { withSubtrees } from './selectiveSyncExt';

export const CAPTURE_DRAFT_KEY = 'stride_quick_capture_draft_v1';
export const CAPTURE_PREFS_KEY = 'stride_quick_capture_prefs_v1';
export const INBOX_FOLDER_ID = 'notes_root';

export type CaptureTarget =
  | { kind: 'note-new'; folderId: string }
  | { kind: 'note-append'; noteId: string }
  | { kind: 'course-item'; courseId: string; sessionIndex?: number }
  | { kind: 'course-notes'; courseId: string }
  | { kind: 'course-new' };

export interface CaptureDraft { id: string; html: string; target: CaptureTarget; createdAt: number; updatedAt: number }
export interface CapturePrefs { lastTarget: CaptureTarget | null; recent: CaptureTarget[]; maxRecent: number }
export const DEFAULT_CAPTURE_PREFS: CapturePrefs = { lastTarget: null, recent: [], maxRecent: 6 };
export const DEFAULT_TARGET: CaptureTarget = { kind: 'note-new', folderId: INBOX_FOLDER_ID };

const str = (v: any) => (typeof v === 'string' ? v : '');
export function targetKey(t: CaptureTarget): string {
  switch (t.kind) {
    case 'note-new': return `note-new:${t.folderId}`;
    case 'note-append': return `note-append:${t.noteId}`;
    case 'course-item': return `course-item:${t.courseId}:${t.sessionIndex ?? 0}`;
    case 'course-notes': return `course-notes:${t.courseId}`;
    default: return 'course-new';
  }
}
export function normalizeTarget(v: any): CaptureTarget {
  if (!v || typeof v !== 'object') return { ...DEFAULT_TARGET };
  switch (v.kind) {
    case 'note-new': return { kind: 'note-new', folderId: str(v.folderId) || INBOX_FOLDER_ID };
    case 'note-append': return v.noteId ? { kind: 'note-append', noteId: str(v.noteId) } : { ...DEFAULT_TARGET };
    case 'course-item': return v.courseId ? { kind: 'course-item', courseId: str(v.courseId), sessionIndex: Number.isInteger(v.sessionIndex) && v.sessionIndex >= 0 ? v.sessionIndex : 0 } : { ...DEFAULT_TARGET };
    case 'course-notes': return v.courseId ? { kind: 'course-notes', courseId: str(v.courseId) } : { ...DEFAULT_TARGET };
    case 'course-new': return { kind: 'course-new' };
    default: return { ...DEFAULT_TARGET };
  }
}

/* ---------- draft state (autosaved so a crash or app switch never loses text) ---------- */
export function newDraft(now: number, target?: CaptureTarget | null, id?: string): CaptureDraft {
  return { id: id || `${now.toString(36)}${Math.floor(Math.random() * 1679616).toString(36)}`, html: '', target: target ? normalizeTarget(target) : { ...DEFAULT_TARGET }, createdAt: now, updatedAt: now };
}
export const setDraftHtml = (d: CaptureDraft, html: string, now: number): CaptureDraft => ({ ...d, html: str(html), updatedAt: now });
export const setDraftTarget = (d: CaptureDraft, t: CaptureTarget, now: number): CaptureDraft => ({ ...d, target: normalizeTarget(t), updatedAt: now });
/** Plain text pasted into the capture box becomes safe html paragraphs (escaped, line breaks kept). */
export function textToHtml(text: string): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return String(text ?? '').replace(/\r\n?/g, '\n').split('\n').map((l) => `<p>${l ? esc(l) : '<br>'}</p>`).join('');
}
export function draftText(d: CaptureDraft): string { return htmlToText(d.html).trim(); }
export function isDraftEmpty(d: CaptureDraft | null | undefined): boolean { return !d || (draftText(d) === '' && !/<(img|span)\b[^>]*(ql-note-attachment|src=)/i.test(d.html)); }
export const serializeDraft = (d: CaptureDraft): string => JSON.stringify({ ...d, target: normalizeTarget(d.target) });
export function parseDraft(raw: string | null | undefined, now: number): CaptureDraft | null {
  try {
    const v = raw ? JSON.parse(raw) : null; if (!v || typeof v !== 'object') return null;
    const d: CaptureDraft = { id: str(v.id) || `${(Number(v.createdAt) || now).toString(36)}r`, html: str(v.html), target: normalizeTarget(v.target), createdAt: Number(v.createdAt) || now, updatedAt: Number(v.updatedAt) || now };
    return isDraftEmpty(d) ? null : d;
  } catch { return null; }
}
export function parsePrefs(raw: string | null | undefined): CapturePrefs {
  try {
    const v = raw ? JSON.parse(raw) : null; if (!v || typeof v !== 'object') return { ...DEFAULT_CAPTURE_PREFS };
    const recent = (Array.isArray(v.recent) ? v.recent : []).map(normalizeTarget);
    return { lastTarget: v.lastTarget ? normalizeTarget(v.lastTarget) : null, recent: recent.slice(0, 6), maxRecent: 6 };
  } catch { return { ...DEFAULT_CAPTURE_PREFS }; }
}
export const serializePrefs = (p: CapturePrefs): string => JSON.stringify(p);
export function rememberTarget(p: CapturePrefs, t: CaptureTarget): CapturePrefs {
  const n = normalizeTarget(t); if (n.kind === 'course-new') return { ...p, lastTarget: p.lastTarget };
  const recent = [n, ...p.recent.filter((r) => targetKey(r) !== targetKey(n))].slice(0, p.maxRecent || 6);
  return { ...p, lastTarget: n, recent };
}

/* ---------- target picker model ---------- */
export interface FolderRef { id: string; name: string; parentId?: string | null }
export interface CourseRef { id: string; name: string; sessions?: { name: string; subs?: any[] }[] } // mlpv5_course_defs shape: no session ids
export interface NoteRef { id: string; title: string; folderId?: string | null; updatedAt?: number }
export interface PickerOption { key: string; group: 'recent' | 'folder' | 'course' | 'note' | 'action'; label: string; sub?: string; target: CaptureTarget; stays_local?: boolean }
const norm = (s: string) => foldArabic(String(s || '')).toLowerCase().trim();

export function folderPath(id: string, folders: FolderRef[]): string {
  const by = new Map(folders.map((f) => [f.id, f])); const parts: string[] = []; const seen = new Set<string>(); let cur = by.get(id);
  while (cur && !seen.has(cur.id)) { seen.add(cur.id); if (cur.id !== INBOX_FOLDER_ID) parts.unshift(cur.name || 'Untitled'); cur = cur.parentId ? by.get(cur.parentId) : undefined; }
  return parts.length ? parts.join(' / ') : 'All notes';
}
/** Does the capture stay on this device under the selective-sync rules? (shown as a small "Stays on this device" hint) */
export function targetStaysLocal(t: CaptureTarget, ctx: { folders: FolderRef[]; notes?: NoteRef[]; rules?: SyncRules }): boolean {
  const r = withSubtrees(ctx.folders, ctx.rules || DEFAULT_SYNC_RULES); if (r.all) return false;
  if (t.kind === 'note-new') return r.excludedFolderIds.includes(t.folderId || INBOX_FOLDER_ID);
  if (t.kind === 'note-append') { const n = (ctx.notes || []).find((x) => x.id === t.noteId); return !!n && r.excludedFolderIds.includes(n.folderId || INBOX_FOLDER_ID); }
  if (t.kind === 'course-item' || t.kind === 'course-notes') return r.excludedCourseIds.includes(t.courseId);
  return false;
}
export function buildPicker(ctx: { folders: FolderRef[]; courses: CourseRef[]; notes?: NoteRef[]; prefs?: CapturePrefs; rules?: SyncRules }, query = ''): PickerOption[] {
  const q = norm(query); const prefs = ctx.prefs || DEFAULT_CAPTURE_PREFS; const out: PickerOption[] = []; const seen = new Set<string>();
  const labelFor = (t: CaptureTarget): { label: string; sub?: string } | null => {
    switch (t.kind) {
      case 'note-new': return { label: `New note in ${folderPath(t.folderId, ctx.folders)}` };
      case 'note-append': { const n = (ctx.notes || []).find((x) => x.id === t.noteId); return n ? { label: `Add to "${n.title || 'Untitled'}"`, sub: folderPath(n.folderId || INBOX_FOLDER_ID, ctx.folders) } : null; }
      case 'course-item': { const c = ctx.courses.find((x) => x.id === t.courseId); if (!c) return null; const s = (c.sessions || [])[t.sessionIndex ?? 0]; return { label: `New item in ${c.name}`, sub: s ? s.name : undefined }; }
      case 'course-notes': { const c = ctx.courses.find((x) => x.id === t.courseId); return c ? { label: `Add to ${c.name} notes`, sub: 'Saved as a note' } : null; }
      default: return { label: 'New course' };
    }
  };
  const push = (group: PickerOption['group'], t: CaptureTarget) => {
    const k = targetKey(t); const l = labelFor(t); if (!l) return; const hay = norm(l.label + ' ' + (l.sub || ''));
    if (q && !hay.includes(q)) return; if (group !== 'recent' && seen.has(k)) return;
    if (group === 'recent' && seen.has(k)) return;
    seen.add(k); out.push({ key: k, group, label: l.label, sub: l.sub, target: t, stays_local: targetStaysLocal(t, ctx) });
  };
  if (prefs.lastTarget) push('recent', prefs.lastTarget);
  for (const t of prefs.recent) push('recent', t);
  push('folder', { kind: 'note-new', folderId: INBOX_FOLDER_ID });
  for (const f of [...ctx.folders].filter((f) => f.id !== INBOX_FOLDER_ID).sort((a, b) => folderPath(a.id, ctx.folders).localeCompare(folderPath(b.id, ctx.folders)))) push('folder', { kind: 'note-new', folderId: f.id });
  for (const c of [...ctx.courses].sort((a, b) => a.name.localeCompare(b.name))) { const n = Math.max(1, Math.min((c.sessions || []).length, 12)); for (let i = 0; i < n; i++) push('course', { kind: 'course-item', courseId: c.id, sessionIndex: i }); push('course', { kind: 'course-notes', courseId: c.id }); }
  if (q.length >= 2) for (const n of [...(ctx.notes || [])].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 200)) push('note', { kind: 'note-append', noteId: n.id });
  push('action', { kind: 'course-new' });
  return out;
}

/* ---------- save routing ----------
 * Course data has NO new stored fields: a course item is a subtask addressed by session INDEX; extra text goes to a normal note.
 * All new ids derive from the capture id ("cap_<id>") so a replayed save finds what already exists and skips it. */
export type CaptureOp =
  | { op: 'createNote'; id: string; title: string; html: string; body: string; folderId: string; createdAt: number; updatedAt: number }
  | { op: 'appendToNote'; noteId: string; html: string; body: string; updatedAt: number }
  | { op: 'createCourse'; id: string; name: string; sessions: { name: string; subs: any[] }[]; createdAt: number }
  | { op: 'addCourseSubtask'; courseId: string; sessionIndex: number; title: string; createSession: boolean };
export type SavePlan =
  | { ok: true; ops: CaptureOp[]; fallback: null | 'inbox'; staysLocal: boolean; title: string; replayed: boolean; ledgerId: string }
  | { ok: false; error: 'empty' };
export const FIRST_SECTION_NAME = 'First Section';
export const MAX_ITEM_TITLE = 120;
export const MAX_LEDGER = 50;
/** Ledger of applied capture ids (persist this small list with the prefs). Needed to make note appends replay-safe. */
export const recordApplied = (ledger: string[], id: string): string[] => [id, ...ledger.filter((x) => x !== id)].slice(0, MAX_LEDGER);
export const capId = (id: string): string => `cap_${id}`;

export function deriveTitle(html: string, fallback = 'Quick note', max = 60): string {
  const first = htmlToText(html).split('\n').map((s) => s.trim()).find(Boolean) || '';
  const t = first.length > max ? first.slice(0, max - 1).trimEnd() + '…' : first; return t || fallback;
}
export function appendHtml(existing: string, add: string): string { return (existing || '') + (existing ? '<p><br></p>' : '') + add; }
/** Folder named like the course (case-insensitive, exact), else the notes root. */
export function folderForCourse(courseName: string, folders: FolderRef[]): string {
  const n = norm(courseName); const f = folders.find((x) => x.id !== INBOX_FOLDER_ID && norm(x.name) === n); return f ? f.id : INBOX_FOLDER_ID;
}
const splitFirst = (body: string): { first: string; rest: string } => { const lines = body.split('\n').map((x) => x.trim()).filter(Boolean); return { first: lines[0] || '', rest: lines.slice(1).join('\n') }; };

/** Decide what to write. Never loses the capture: if the target no longer exists it falls back to a new note in the inbox.
 *  ctx.applied = ledger of capture ids already applied. ctx.notes must include id and title of existing notes. */
export function planSave(d: CaptureDraft, ctx: { folders: FolderRef[]; courses: CourseRef[]; notes?: NoteRef[]; rules?: SyncRules; now: number; applied?: string[] }): SavePlan {
  if (isDraftEmpty(d)) return { ok: false, error: 'empty' };
  const html = d.html; const body = draftText(d); const now = ctx.now; const notes = ctx.notes || []; const base = capId(d.id);
  let t = normalizeTarget(d.target); let fallback: 'inbox' | null = null;
  const folderOk = (id: string) => id === INBOX_FOLDER_ID || ctx.folders.some((f) => f.id === id);
  if (t.kind === 'note-new' && !folderOk(t.folderId)) { t = { ...DEFAULT_TARGET }; fallback = 'inbox'; }
  if (t.kind === 'note-append' && !notes.some((n) => n.id === (t as any).noteId)) { t = { ...DEFAULT_TARGET }; fallback = 'inbox'; }
  if ((t.kind === 'course-item' || t.kind === 'course-notes') && !ctx.courses.some((c) => c.id === (t as any).courseId)) { t = { ...DEFAULT_TARGET }; fallback = 'inbox'; }
  const title = deriveTitle(html); const staysLocal = targetStaysLocal(t, ctx);
  const done = (ctx.applied || []).includes(d.id); const noteExists = (id: string) => notes.some((n) => n.id === id);
  const mkNote = (id: string, ttl: string, h: string, folderId: string): CaptureOp[] => noteExists(id) ? [] : [{ op: 'createNote', id, title: ttl, html: h, body: htmlToText(h).trim(), folderId, createdAt: now, updatedAt: now }];
  let ops: CaptureOp[] = [];
  if (!done) switch (t.kind) {
    case 'note-new': ops = mkNote(base, title, html, t.folderId); break;
    case 'note-append': ops = [{ op: 'appendToNote', noteId: t.noteId, html, body, updatedAt: now }]; break;
    case 'course-new': {
      const { first, rest } = splitFirst(body); const name = (first || 'New course').slice(0, MAX_ITEM_TITLE);
      if (!ctx.courses.some((c) => c.id === base)) ops.push({ op: 'createCourse', id: base, name, sessions: [{ name: FIRST_SECTION_NAME, subs: [] }], createdAt: now });
      if (rest) ops.push(...mkNote(`${base}_n`, `${name} notes`, textToHtml(rest), folderForCourse(name, ctx.folders)));
      break;
    }
    case 'course-item': {
      const cid = t.courseId, si = t.sessionIndex; // read the narrowed fields before the callback: TS drops narrowing of a reassigned `let` inside closures
      const c = ctx.courses.find((x) => x.id === cid)!; const sessions = c.sessions || []; const idx = si != null && si >= 0 && si < sessions.length ? si : 0;
      const { first, rest } = splitFirst(body); const itemTitle = (first || 'Item').slice(0, MAX_ITEM_TITLE);
      ops.push({ op: 'addCourseSubtask', courseId: c.id, sessionIndex: idx, title: itemTitle, createSession: sessions.length === 0 });
      if (rest) ops.push(...mkNote(`${base}_n`, `${c.name} - ${itemTitle}`, textToHtml(rest), folderForCourse(c.name, ctx.folders)));
      break;
    }
    default: {
      const c = ctx.courses.find((x) => x.id === (t as any).courseId)!; const ttl = `${c.name} notes`; const ex = notes.find((n) => n.title === ttl && (n.folderId || INBOX_FOLDER_ID) === folderForCourse(c.name, ctx.folders)) || notes.find((n) => n.title === ttl);
      ops = ex ? [{ op: 'appendToNote', noteId: ex.id, html, body, updatedAt: now }] : mkNote(`course_notes_${c.id}`, ttl, html, folderForCourse(c.name, ctx.folders));
    }
  }
  return { ok: true, ops, fallback, title, staysLocal, replayed: done || (ops.length === 0), ledgerId: d.id };
}
/** Apply an appendToNote op to an existing note html (so both platforms merge the same way). */
export function applyAppendToNote(existingHtml: string, op: { html: string }): string { return appendHtml(existingHtml, op.html); }

/* ---------- shortcut and surface config ---------- */
export type CapturePlatform = 'windows' | 'linux' | 'android' | 'ios' | 'mac' | 'web';
export const DEFAULT_ACCELERATORS: Record<'windows' | 'linux' | 'mac', string[]> = {
  windows: ['Control+Alt+N', 'Control+Shift+Space', 'Control+Alt+Q'],
  linux: ['Control+Alt+N', 'Control+Shift+Space', 'Control+Alt+Q'],
  mac: ['Command+Shift+Space', 'Command+Option+N'],
};
const MODS = new Set(['control', 'ctrl', 'alt', 'option', 'shift', 'command', 'cmd', 'super', 'meta', 'commandorcontrol', 'cmdorctrl']);
const RESERVED = ['control+c', 'control+v', 'control+x', 'control+z', 'control+a', 'control+s', 'alt+f4', 'control+alt+delete', 'control+shift+escape', 'alt+tab', 'super+l', 'super+d', 'command+q', 'command+tab'];
/** Validates an Electron-style accelerator string. Returns {ok, error, normalized}. */
export function validateAccelerator(raw: string): { ok: boolean; error?: 'empty' | 'no-modifier' | 'no-key' | 'bad-key' | 'reserved'; normalized?: string } {
  const parts = String(raw || '').split('+').map((s) => s.trim()).filter(Boolean); if (!parts.length) return { ok: false, error: 'empty' };
  const mods = parts.filter((p) => MODS.has(p.toLowerCase())); const keys = parts.filter((p) => !MODS.has(p.toLowerCase()));
  if (keys.length === 0) return { ok: false, error: 'no-key' }; if (keys.length > 1 || !/^([A-Za-z0-9]|F([1-9]|1[0-9]|2[0-4])|Space|Enter|Tab|Backspace|Delete|Insert|Home|End|PageUp|PageDown|Up|Down|Left|Right|Escape|Plus|Minus|[`\-=\[\];',.\/\\])$/.test(keys[0])) return { ok: false, error: 'bad-key' };
  const isF = /^F\d+$/.test(keys[0]); if (!mods.length && !isF) return { ok: false, error: 'no-modifier' };
  const canon = (m: string) => ({ ctrl: 'Control', control: 'Control', option: 'Alt', alt: 'Alt', shift: 'Shift', cmd: 'Command', command: 'Command', meta: 'Super', super: 'Super', commandorcontrol: 'CommandOrControl', cmdorctrl: 'CommandOrControl' } as any)[m.toLowerCase()];
  const order = ['CommandOrControl', 'Control', 'Command', 'Super', 'Alt', 'Shift']; const cm = Array.from(new Set(mods.map(canon))).sort((a, b) => order.indexOf(a) - order.indexOf(b));
  const normalized = [...cm, keys[0].length === 1 ? keys[0].toUpperCase() : keys[0]].join('+');
  if (RESERVED.includes(normalized.toLowerCase())) return { ok: false, error: 'reserved' };
  return { ok: true, normalized };
}
/** Pick the first accelerator that validates and is not already taken (taken = registration failed earlier). */
export function chooseAccelerator(platform: 'windows' | 'linux' | 'mac', userChoice: string | null, taken: string[] = []): string | null {
  const t = new Set(taken.map((s) => s.toLowerCase())); const cands = [...(userChoice ? [userChoice] : []), ...DEFAULT_ACCELERATORS[platform]];
  for (const c of cands) { const v = validateAccelerator(c); if (v.ok && !t.has(v.normalized!.toLowerCase())) return v.normalized!; } return null;
}

export type EntryPoint = 'global-shortcut' | 'floating-button' | 'tray-menu' | 'cli-command' | 'overlay-bubble' | 'notification-action' | 'quick-tile' | 'share-sheet' | 'app-shortcut' | 'in-app-button';
export interface CaptureCaps { entries: EntryPoint[]; notes: string[]; needsPermission: string | null; nativeModule: boolean }
/** Honest platform capability table. env.wayland: XDG_SESSION_TYPE=wayland. env.fullscreenExclusive: video uses exclusive fullscreen. */
export function captureCapabilities(platform: CapturePlatform, env: { wayland?: boolean; overlayPermission?: boolean; androidApi?: number } = {}): CaptureCaps {
  switch (platform) {
    case 'windows': return { entries: ['global-shortcut', 'floating-button', 'tray-menu'], needsPermission: null, nativeModule: false,
      notes: ['Electron globalShortcut + always-on-top window. Borderless/windowed fullscreen video: works. Exclusive fullscreen (some games/players): the window may not draw above it; the shortcut can still open capture after leaving fullscreen.'] };
    case 'linux': return env.wayland
      ? { entries: ['floating-button', 'tray-menu', 'cli-command'], needsPermission: null, nativeModule: false,
          notes: ['Wayland blocks app-global shortcuts and often always-on-top for normal windows. Fallbacks: tray menu, and a CLI command the user binds to a key in the desktop settings. Some compositors (GNOME/KDE via the GlobalShortcuts portal) can allow a shortcut: untested.'] }
      : { entries: ['global-shortcut', 'floating-button', 'tray-menu', 'cli-command'], needsPermission: null, nativeModule: false,
          notes: ['X11: Electron globalShortcut and always-on-top work. Some window managers ignore always-on-top over fullscreen.'] };
    case 'android': return env.overlayPermission
      ? { entries: ['overlay-bubble', 'notification-action', 'quick-tile', 'share-sheet', 'app-shortcut'], needsPermission: null, nativeModule: true,
          notes: ['Bubble overlay uses a native service with TYPE_APPLICATION_OVERLAY. Cannot be built or run here: untested.'] }
      : { entries: ['notification-action', 'quick-tile', 'share-sheet', 'app-shortcut'], needsPermission: 'SYSTEM_ALERT_WINDOW (Display over other apps)', nativeModule: true,
          notes: ['The bubble needs the "Display over other apps" permission, granted by the user in system settings; until then use the notification action and Quick Settings tile. Native module required: untested.'] };
    case 'ios': return { entries: ['share-sheet', 'app-shortcut', 'in-app-button'], needsPermission: null, nativeModule: true,
      notes: ['iOS has no draw-over-apps overlay. Options: share extension, Shortcuts/Action button, Control Center control, lock-screen widget. Native extension required: untested.'] };
    case 'mac': return { entries: ['global-shortcut', 'floating-button', 'tray-menu'], needsPermission: null, nativeModule: false, notes: ['Not a requested platform; same as desktop Electron.'] };
    default: return { entries: ['in-app-button'], needsPermission: null, nativeModule: false, notes: ['Web: only inside the page.'] };
  }
}

/* ---------- floating button / bubble geometry ---------- */
export const BUBBLE = { size: 52, margin: 8, idleOpacity: 0.7, snapEdge: true } as const;
export const CAPTURE_WINDOW = { width: 440, height: 380, minWidth: 320, minHeight: 240, alwaysOnTop: true, skipTaskbar: true, focusOnShow: true, hideOnBlur: false } as const;
export interface Pt { x: number; y: number }
/** Clamp a dragged bubble to the screen and snap it to the nearest left/right edge, away from system insets. */
export function snapBubble(p: Pt, screen: { w: number; h: number }, insets: { top?: number; bottom?: number } = {}, size: number = BUBBLE.size, margin: number = BUBBLE.margin): Pt {
  const top = (insets.top || 0) + margin; const bottom = screen.h - (insets.bottom || 0) - size - margin;
  const y = Math.min(Math.max(p.y, top), Math.max(top, bottom));
  const x = p.x + size / 2 < screen.w / 2 ? margin : screen.w - size - margin; return { x, y };
}
/** Place the capture window near the bubble/cursor but fully on screen. */
export function placeWindow(anchor: Pt, screen: { w: number; h: number }, win = { w: CAPTURE_WINDOW.width, h: CAPTURE_WINDOW.height }): Pt {
  return { x: Math.round(Math.min(Math.max(anchor.x - win.w / 2, 0), Math.max(0, screen.w - win.w))), y: Math.round(Math.min(Math.max(anchor.y - win.h - 12, 0), Math.max(0, screen.h - win.h))) };
}
