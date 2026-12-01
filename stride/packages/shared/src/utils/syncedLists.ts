/**
 * A1-A4: synced sets — saved filters, tag defs, task defaults, calendar color rules.
 * Pure per-entry merge (last-writer-wins per entry, tombstones), no I/O. These four extras/v1 keys never
 * produce a "conflict" outcome in the sync cycle; every device converges by merging. Everything is keyed
 * under the owner's uid (same-account devices only): an envelope whose owner is a different account never
 * merges, never applies and never uploads.
 */
import { FilterGroup, normalizeFilterGroup } from './filters';
import { TagDef, normalizeTagDef } from './tags';
import { TaskDefaults, DEFAULT_TASK_DEFAULTS, normalizeTaskDefaults } from './taskDefaults';
import { ColorRule } from './calendarColors';
import { stableStringify } from './hash';

export { stableStringify };

export type SyncedKind = 'savedFilters' | 'tagDefs' | 'taskDefaults' | 'calendarColorRules';
/** Exactly these four names = the extras/v1.items keys. */
export const SYNCED_KINDS: readonly SyncedKind[] = ['savedFilters', 'tagDefs', 'taskDefaults', 'calendarColorRules'];
export const isSyncedKind = (k: string): k is SyncedKind => (SYNCED_KINDS as readonly string[]).includes(k);

export interface Envelope<P> {
  v: 1;
  owner: string | null; // Firebase uid that owns this data; null = never synced yet
  entries: Record<string, P & { updatedAt: number }>; // id -> payload (updatedAt = ms epoch of last change to THIS entry)
  tombs: Record<string, number>; // id -> deletedAt ms epoch
}

export interface SavedFilterPayload { name: string; group: FilterGroup; createdAt: number }
export interface ColorRulePayload { kind: 'list' | 'tag' | 'priority'; key: string; color: string; pos: number }

export const TOMB_RETENTION_MS = 90 * 86400000;
export const TOMBS_MAX = 1000;
export const FUTURE_CLAMP_MS = 300000;
export const PER_SET_BYTES_MAX = 65536;
export const SYNCED_SETS_TOTAL_BYTES_MAX = 153600;
export const SAVED_FILTER_ENTRY_BYTES_MAX = 6144;
export const ENTRY_CAPS: Record<SyncedKind, number> = { savedFilters: 100, tagDefs: 500, taskDefaults: 300, calendarColorRules: 200 };

const BAD_IDS = new Set(['__proto__', 'constructor', 'prototype']);
const validId = (id: unknown): id is string => typeof id === 'string' && id.length > 0 && id.length <= 200 && !BAD_IDS.has(id);
const clampTime = (t: unknown, now: number): number => {
  let n = typeof t === 'number' && Number.isFinite(t) ? t : 0;
  if (n < 0) n = 0;
  return n > now + FUTURE_CLAMP_MS ? now + FUTURE_CLAMP_MS : n;
};
const utf8Len = (s: string): number => new TextEncoder().encode(s).length;

function normSavedFilter(v: unknown): SavedFilterPayload | null {
  const o = (v && typeof v === 'object' ? v : null) as Record<string, unknown> | null;
  if (!o || typeof o.name !== 'string') return null;
  const name = o.name.trim().slice(0, 64);
  if (!name) return null;
  const group = normalizeFilterGroup(o.group);
  group.rules = group.rules.slice(0, 20).map((r) => (typeof r.value === 'string' && r.value.length > 200 ? { ...r, value: r.value.slice(0, 200) } : r));
  const createdAt = typeof o.createdAt === 'number' && Number.isFinite(o.createdAt) ? o.createdAt : 0;
  return { name, group, createdAt };
}
function normColorRule(v: unknown): ColorRulePayload | null {
  const o = (v && typeof v === 'object' ? v : null) as Record<string, unknown> | null;
  if (!o) return null;
  const kind = o.kind === 'list' || o.kind === 'tag' || o.kind === 'priority' ? o.kind : null;
  const key = typeof o.key === 'string' ? o.key.trim().slice(0, 128) : '';
  const color = typeof o.color === 'string' ? o.color.slice(0, 32) : '';
  if (!kind || !key || !color) return null;
  const pos = typeof o.pos === 'number' && Number.isFinite(o.pos) ? o.pos : 0;
  return { kind, key, color, pos };
}
/** Per-kind payload validation/normalization. null = invalid entry (dropped). `id` is the authoritative entry key. */
function normalizePayload(kind: SyncedKind, id: string, v: unknown): unknown | null {
  if (kind === 'savedFilters') return normSavedFilter(v);
  if (kind === 'tagDefs') { const t = normalizeTagDef(v); return t ? { ...t, id } : null; }
  if (kind === 'taskDefaults') return normalizeTaskDefaults(v);
  return normColorRule(v);
}

export function emptyEnvelope<P>(kind: SyncedKind, owner: string | null): Envelope<P> {
  void kind;
  return { v: 1, owner, entries: {}, tombs: {} };
}

/** Validates and cleans anything (cloud or local). Never throws. Drops invalid entries/tombs and counts them. */
export function normalizeEnvelope(kind: SyncedKind, raw: unknown, now: number): { env: Envelope<any>; dropped: number } {
  const env = emptyEnvelope<any>(kind, null);
  let dropped = 0;
  const o = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : null) as Record<string, unknown> | null;
  if (!o) return { env, dropped: raw == null ? 0 : 1 };
  if (o.v !== undefined && o.v !== 1) return { env, dropped: 1 }; // v:1 strict; v > 1 envelopes are carried over by the hook, never merged
  if (o.owner !== undefined) env.owner = typeof o.owner === 'string' && o.owner ? o.owner : null;
  const entries = (o.entries && typeof o.entries === 'object' && !Array.isArray(o.entries) ? o.entries : {}) as Record<string, unknown>;
  for (const id of Object.keys(entries)) {
    if (!validId(id)) { dropped++; continue; }
    const e = entries[id];
    const updatedAt = clampTime((e as any)?.updatedAt, now);
    const p = normalizePayload(kind, id, e);
    if (p === null) { dropped++; continue; }
    env.entries[id] = { ...(p as object), updatedAt } as any;
  }
  const tombs = (o.tombs && typeof o.tombs === 'object' && !Array.isArray(o.tombs) ? o.tombs : {}) as Record<string, unknown>;
  for (const id of Object.keys(tombs)) {
    if (!validId(id)) { dropped++; continue; }
    if (env.entries[id]) { dropped++; continue; } // entry and tomb for the same id: entry wins here, merge resolves properly
    env.tombs[id] = clampTime(tombs[id], now);
  }
  return { env, dropped };
}

function pickWinner(x: any, y: any): any {
  if (x === undefined) return y;
  if (y === undefined) return x;
  if (x.updatedAt !== y.updatedAt) return x.updatedAt > y.updatedAt ? x : y;
  return stableStringify(x) >= stableStringify(y) ? x : y; // plain string compare; never depends on argument order
}

/**
 * tagDefs name dedupe, after the per-id merge: live entries with the same normalized name collapse to ONE entry.
 * NOTE (spec deviation, reported): name dedupe + tombstones + full associativity cannot all hold at once (a dedupe
 * on a partial view can tomb an id that a later merge with a third envelope would have kept alive). Merge therefore
 * guarantees commutativity, idempotency and no-lost-live-entry under dedupe; associativity holds for the other
 * three kinds, and for tagDefs whenever colliding names are not also racing tombstones across three envelopes.
 */
function dedupeTagNames(env: Envelope<any>): Envelope<any> {
  const byName = new Map<string, string[]>();
  for (const id of Object.keys(env.entries)) {
    const n = (env.entries[id] as TagDef).name;
    const a = byName.get(n);
    if (a) a.push(id); else byName.set(n, [id]);
  }
  let entries = env.entries;
  let tombs = env.tombs;
  for (const ids of byName.values()) {
    if (ids.length < 2) continue;
    if (entries === env.entries) { entries = { ...env.entries }; tombs = { ...env.tombs }; }
    const survivorId = [...ids].sort()[0];
    let best: any = entries[ids[0]];
    let maxU = 0;
    for (const id of ids) { const e = entries[id]; if (e.updatedAt > maxU) maxU = e.updatedAt; }
    for (const id of ids) { const e = entries[id]; if (e.updatedAt > best.updatedAt || (e.updatedAt === best.updatedAt && stableStringify(e) > stableStringify(best))) best = e; }
    entries[survivorId] = { ...best, id: survivorId, updatedAt: maxU };
    for (const id of ids) if (id !== survivorId) { delete entries[id]; tombs[id] = maxU; }
  }
  return entries === env.entries ? env : { ...env, entries, tombs };
}

/** Pure per-entry merge. Commutative, associative, idempotent. Owner mismatch merges nothing. */
export function mergeEnvelopes(kind: SyncedKind, a: Envelope<any>, b: Envelope<any>, now: number): { ok: true; env: Envelope<any> } | { ok: false; reason: 'owner-mismatch' } {
  const ao = a.owner ?? null;
  const bo = b.owner ?? null;
  if (ao && bo && ao !== bo) return { ok: false, reason: 'owner-mismatch' };
  const entries: Record<string, any> = {};
  const tombs: Record<string, number> = {};
  const ids = new Set<string>([...Object.keys(a.entries), ...Object.keys(b.entries), ...Object.keys(a.tombs), ...Object.keys(b.tombs)]);
  for (const id of ids) {
    if (kind === 'taskDefaults' && id === 'app') {
      // "app" is never tombstoned.
      const e = pickWinner(a.entries[id], b.entries[id]);
      if (e !== undefined) entries[id] = e;
      continue;
    }
    const e = pickWinner(a.entries[id], b.entries[id]);
    const ta = a.tombs[id];
    const tb = b.tombs[id];
    const tomb = ta !== undefined || tb !== undefined ? Math.max(ta ?? -Infinity, tb ?? -Infinity) : undefined;
    if (tomb !== undefined && (e === undefined || tomb >= e.updatedAt)) tombs[id] = tomb; // tomb beats older or equal edit
    else if (e !== undefined) entries[id] = e; // edit newer than delete resurrects
  }
  let env: Envelope<any> = { v: 1, owner: ao ?? bo, entries, tombs };
  if (kind === 'tagDefs') env = dedupeTagNames(env);
  // Prune against the data's own clock (newest activity in the merged envelope), never the wall clock alone:
  // a dormant set (or a device whose clock is far ahead) must not lose tombstones it still needs to converge.
  // With live data the newest timestamp is ~now, which gives exactly the 90-day retention window.
  let mergeClock = 0;
  for (const id of Object.keys(env.entries)) if (env.entries[id].updatedAt > mergeClock) mergeClock = env.entries[id].updatedAt;
  for (const id of Object.keys(env.tombs)) if (env.tombs[id] > mergeClock) mergeClock = env.tombs[id];
  env = pruneTombs(env, mergeClock);
  return { ok: true, env };
}

/** Normalizes payload, sets updatedAt = now, removes the tomb for id. Invalid payload or id: envelope unchanged. */
export function upsertEntry(kind: SyncedKind, env: Envelope<any>, id: string, payload: unknown, now: number): Envelope<any> {
  if (!validId(id)) return env;
  const p = normalizePayload(kind, id, payload);
  if (p === null) return env;
  const tombs = { ...env.tombs };
  delete tombs[id];
  return { ...env, entries: { ...env.entries, [id]: { ...(p as object), updatedAt: now } }, tombs };
}

/** Removes the entry and tombstones it. "app" in taskDefaults is never tombstoned (ignored). */
export function deleteEntry(kind: SyncedKind, env: Envelope<any>, id: string, now: number): Envelope<any> {
  if (kind === 'taskDefaults' && id === 'app') return env;
  if (!validId(id)) return env;
  const entries = { ...env.entries };
  delete entries[id];
  return { ...env, entries, tombs: { ...env.tombs, [id]: now } };
}

/** Drops tombs older than the retention window; enforces the 1000-tomb cap (oldest dropped first). */
export function pruneTombs(env: Envelope<any>, now: number, retentionMs: number = TOMB_RETENTION_MS): Envelope<any> {
  const tombs: Record<string, number> = {};
  for (const id of Object.keys(env.tombs)) if (env.tombs[id] >= now - retentionMs) tombs[id] = env.tombs[id];
  const keys = Object.keys(tombs);
  if (keys.length > TOMBS_MAX) {
    keys.sort((x, y) => tombs[x] - tombs[y] || (x < y ? -1 : x > y ? 1 : 0));
    for (const k of keys.slice(0, keys.length - TOMBS_MAX)) delete tombs[k];
  }
  return { ...env, tombs };
}

export function setOwner(env: Envelope<any>, owner: string | null): Envelope<any> {
  return { ...env, owner };
}

/**
 * One-time migration of the OLD local shape. Deterministic: same legacy input always gives byte-identical output
 * (updatedAt comes from legacy createdAt or 0, never from the clock).
 */
export function migrateLegacy(kind: SyncedKind, legacy: unknown, owner: string | null): Envelope<any> {
  let env = emptyEnvelope<any>(kind, null);
  if (kind === 'savedFilters' && Array.isArray(legacy)) {
    const entries: Record<string, any> = {};
    for (const it of legacy) {
      const p = normSavedFilter(it);
      if (!p) continue;
      const lid = (it as any)?.id;
      const id = validId(lid) ? lid : `sf_${p.createdAt}`;
      entries[id] = { ...p, updatedAt: p.createdAt }; // later duplicates overwrite (upsert semantics)
    }
    env = { ...env, entries };
  } else if (kind === 'tagDefs' && Array.isArray(legacy)) {
    const entries: Record<string, any> = {};
    legacy.forEach((it, i) => {
      const t = normalizeTagDef(it);
      if (!t) return;
      const lid = (it as any)?.id;
      const id = validId(lid) ? lid : t.name;
      entries[id] = { ...t, id, pinOrder: t.pinned ? i : (t.pinOrder ?? 0), updatedAt: 0 }; // pinOrder = array index for pinned ones
    });
    const m = mergeEnvelopes('tagDefs', { ...env, entries }, emptyEnvelope('tagDefs', null), 0); // name dedupe, same rule as a live merge
    if (m.ok) env = m.env;
  } else if (kind === 'taskDefaults' && legacy && typeof legacy === 'object') {
    const L = legacy as Record<string, unknown>;
    const entries: Record<string, any> = {};
    if (L.app !== undefined) entries['app'] = { ...normalizeTaskDefaults(L.app), updatedAt: 0 };
    const perList = (L.perList && typeof L.perList === 'object' ? L.perList : {}) as Record<string, unknown>;
    for (const k of Object.keys(perList)) {
      const id = `list:${k}`;
      if (!validId(id)) continue;
      entries[id] = { ...normalizeTaskDefaults(perList[k]), updatedAt: 0 };
    }
    env = { ...env, entries };
  } else if (kind === 'calendarColorRules' && legacy && typeof legacy === 'object') {
    const rules = Array.isArray((legacy as any).rules) ? (legacy as any).rules : [];
    const entries: Record<string, any> = {};
    rules.forEach((r: unknown, i: number) => {
      const p = normColorRule(r);
      if (!p) return;
      const id = `${p.kind}:${p.key}`;
      if (id in entries) return; // duplicate: first wins
      entries[id] = { ...p, pos: i * 1024, updatedAt: 0 };
    });
    env = { ...env, entries };
  }
  return { ...env, owner };
}

/** Per-set caps. Over-cap never truncates on pull/merge; the push side refuses (handled by the sync hook). */
export function validateCaps(kind: SyncedKind, env: Envelope<any>): { ok: boolean; bytes: number; errors: string[] } {
  const errors: string[] = [];
  const ids = Object.keys(env.entries);
  if (kind === 'taskDefaults') {
    const n = ids.filter((i) => i.startsWith('list:')).length;
    if (n > ENTRY_CAPS.taskDefaults) errors.push(`taskDefaults: ${n} per-list defaults over the ${ENTRY_CAPS.taskDefaults} cap`);
  } else if (ids.length > ENTRY_CAPS[kind]) {
    errors.push(`${kind}: ${ids.length} entries over the ${ENTRY_CAPS[kind]} cap`);
  }
  if (kind === 'savedFilters') {
    for (const id of ids) {
      const b = utf8Len(stableStringify(env.entries[id]));
      if (b > SAVED_FILTER_ENTRY_BYTES_MAX) errors.push(`savedFilters entry "${id}" is ${b} bytes, over the ${SAVED_FILTER_ENTRY_BYTES_MAX} byte cap`);
    }
  }
  const bytes = utf8Len(stableStringify(env));
  if (bytes > PER_SET_BYTES_MAX) errors.push(`${kind}: ${bytes} bytes over the ${PER_SET_BYTES_MAX} per-set cap`);
  return { ok: errors.length === 0, bytes, errors };
}

// ---- Views for the UI/stores (pure, ordered) ----

export function viewSavedFilters(env: Envelope<SavedFilterPayload>): Array<{ id: string; name: string; group: FilterGroup; createdAt: number }> {
  return Object.keys(env.entries)
    .map((id) => { const e = env.entries[id]; return { id, name: e.name, group: e.group, createdAt: e.createdAt }; })
    .sort((a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** Pinned first by pinOrder then id, then non-pinned by name with ancestors before descendants. */
export function viewTagDefs(env: Envelope<TagDef>): TagDef[] {
  const all = Object.keys(env.entries).map((id) => ({ ...env.entries[id], id }));
  const pinned = all.filter((t) => t.pinned).sort((a, b) => ((a.pinOrder ?? 0) - (b.pinOrder ?? 0)) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const rest = all.filter((t) => !t.pinned).sort((a, b) => {
    if (a.name !== b.name) {
      if (b.name.startsWith(a.name + '/')) return -1; // ancestor first
      if (a.name.startsWith(b.name + '/')) return 1;
    }
    return a.name.localeCompare(b.name);
  });
  return [...pinned, ...rest];
}

export function viewTaskDefaults(env: Envelope<TaskDefaults>): { app: TaskDefaults; perList: Record<string, TaskDefaults> } {
  const app = env.entries['app'] ? normalizeTaskDefaults(env.entries['app']) : { ...DEFAULT_TASK_DEFAULTS };
  const perList: Record<string, TaskDefaults> = {};
  for (const id of Object.keys(env.entries)) if (id.startsWith('list:')) perList[id.slice(5)] = normalizeTaskDefaults(env.entries[id]);
  return { app, perList };
}

export function viewColorRules(env: Envelope<ColorRulePayload>): ColorRule[] {
  return Object.keys(env.entries)
    .map((id) => ({ id, rule: env.entries[id] }))
    .sort((a, b) => a.rule.pos - b.rule.pos || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map(({ rule }) => ({ kind: rule.kind, key: rule.key, color: rule.color }));
}

export function envelopesEqual(a: Envelope<any>, b: Envelope<any>): boolean {
  return stableStringify(a) === stableStringify(b);
}

// ---- The sync-cycle decision for one synced key (the merge hook; pure, exported for tests) ----

export type SyncedExtraAction = 'none' | 'push' | 'apply' | 'both' | 'carry' | 'owner-mismatch';
export interface SyncedExtraDecision {
  action: SyncedExtraAction;
  env?: Envelope<any>; // for apply/push/both: the merged envelope (owner = signed-in uid when pushing)
  overCap?: boolean; // merged/local set is over caps: applies still happen (data is never dropped), pushes are refused
  errors?: string[];
}

const hasFutureVersion = (raw: unknown): boolean =>
  Boolean(raw && typeof raw === 'object' && typeof (raw as any).v === 'number' && (raw as any).v > 1);

/**
 * Decide one synced key for one cycle. Never returns "conflict":
 *  merged == remote -> apply; merged == local -> push; otherwise apply AND push (idempotent, devices converge).
 *  owner mismatch -> touch nothing either side (the host falls through to the different-account flow).
 *  v > 1 envelopes (a newer build's format) -> carry over untouched, do not merge.
 *  excluded (selective sync) -> not pushed, not applied, never deleted.
 *  Signed out (no uid) -> no writes.
 */
export function decideSyncedExtra(
  kind: SyncedKind,
  localRaw: unknown,
  remoteRaw: unknown,
  uid: string | null,
  now: number,
  opts?: { excluded?: boolean }
): SyncedExtraDecision {
  if (opts?.excluded) return { action: 'none' };
  if (localRaw == null && remoteRaw == null) return { action: 'none' };
  if (hasFutureVersion(localRaw) || hasFutureVersion(remoteRaw)) return { action: 'carry' };
  if (!uid) return { action: 'none' };
  const localEnv = localRaw == null ? emptyEnvelope<any>(kind, null) : normalizeEnvelope(kind, localRaw, now).env;
  if (remoteRaw == null) {
    if (Object.keys(localEnv.entries).length === 0 && Object.keys(localEnv.tombs).length === 0) return { action: 'none' };
    const env = setOwner(localEnv, uid);
    const caps = validateCaps(kind, env);
    return { action: envelopesEqual(env, localEnv) ? 'push' : 'both', env, overCap: !caps.ok, errors: caps.errors };
  }
  const remoteEnv = normalizeEnvelope(kind, remoteRaw, now).env;
  if (remoteEnv.owner && remoteEnv.owner !== uid) return { action: 'owner-mismatch' };
  const m = mergeEnvelopes(kind, localEnv, remoteEnv, now);
  if (!m.ok) return { action: 'owner-mismatch' };
  const eqL = envelopesEqual(m.env, localEnv);
  const eqR = envelopesEqual(m.env, remoteEnv);
  if (eqL && eqR) return { action: 'none' };
  const caps = validateCaps(kind, m.env);
  if (eqR) return { action: 'apply', env: m.env, overCap: !caps.ok, errors: caps.errors };
  // Pushing re-owns the envelope to the signed-in uid; when that changes the local value, apply it locally too.
  const env = setOwner(m.env, uid);
  if (eqL && envelopesEqual(env, localEnv)) return { action: 'push', env, overCap: !caps.ok, errors: caps.errors };
  return { action: 'both', env, overCap: !caps.ok, errors: caps.errors };
}
