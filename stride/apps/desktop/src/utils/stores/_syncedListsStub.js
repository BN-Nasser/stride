// LOCAL STUB. NOT the shared module.
// This file implements the interface in the CA spec (syncedLists.ts) only so the
// desktop stores can be built and tested before the CA delivers it. It is NOT
// committed as, and must never be mistaken for, packages/shared syncedLists.ts.
// Swap: change the single re-export line in syncedListsSeam.js to the shared
// package. Nothing else in the lane imports this file directly.
import { normalizeFilterGroup, normalizeTagDef, sortTags, normalizeTaskDefaults, DEFAULT_TASK_DEFAULTS, normalizeColorRules } from "@stride/shared";

export const SYNCED_KINDS = ["savedFilters", "tagDefs", "taskDefaults", "calendarColorRules"];
export const TOMB_RETENTION_MS = 90 * 86400000;
const CLOCK_SLACK_MS = 300000;
const BAD_IDS = new Set(["__proto__", "constructor", "prototype"]);

export const CAPS = {
  savedFilters: { entries: 100, entryBytes: 6144 },
  tagDefs: { entries: 500 },
  taskDefaults: { entries: 300 },
  calendarColorRules: { entries: 200 },
  tombs: 1000,
  setBytes: 65536,
  totalBytes: 153600,
};

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const num = (v, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : d);

export function stableStringify(v) {
  if (Array.isArray(v)) return "[" + v.map(stableStringify).join(",") + "]";
  if (isObj(v)) return "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + stableStringify(v[k])).join(",") + "}";
  return JSON.stringify(v === undefined ? null : v);
}

export const emptyEnvelope = (kind, owner = null) => ({ v: 1, owner: typeof owner === "string" && owner ? owner : null, entries: {}, tombs: {} });
export const setOwner = (env, owner) => ({ ...env, owner: typeof owner === "string" && owner ? owner : null });
export const envelopesEqual = (a, b) => stableStringify(a) === stableStringify(b);

// Payload normalizers per kind. Return null when the entry is not representable.
function normalizePayload(kind, id, p) {
  if (!isObj(p)) return null;
  if (kind === "savedFilters") {
    if (typeof p.name !== "string" || !p.name.trim()) return null;
    const group = normalizeFilterGroup(p.group);
    if (!group.rules.length) return null;
    group.rules = group.rules.slice(0, 20).map((r) => (r.value === undefined ? r : { ...r, value: r.value.slice(0, 200) }));
    return { name: p.name.trim().slice(0, 64), group, createdAt: num(p.createdAt) };
  }
  if (kind === "tagDefs") {
    const d = normalizeTagDef({ id, name: p.name, color: p.color, pinned: p.pinned });
    if (!d) return null;
    return { name: d.name, color: d.color, pinned: d.pinned, pinOrder: d.pinned ? num(p.pinOrder) : 0 };
  }
  if (kind === "taskDefaults") return normalizeTaskDefaults(p);
  if (kind === "calendarColorRules") {
    const r = normalizeColorRules([p])[0];
    if (!r || !r.key || r.key.length > 128) return null;
    return { kind: r.kind, key: r.key, color: r.color, pos: num(p.pos) };
  }
  return null;
}

const idOk = (id) => typeof id === "string" && id.length > 0 && id.length <= 200 && !BAD_IDS.has(id);
const clampTs = (t, now) => { const n = num(t, 0); return n < 0 ? 0 : n > now + CLOCK_SLACK_MS ? now + CLOCK_SLACK_MS : n; };

export function normalizeEnvelope(kind, raw, now) {
  const env = emptyEnvelope(kind, null);
  let dropped = 0;
  if (!isObj(raw) || raw.v !== 1) return { env, dropped: raw === undefined || raw === null ? 0 : 1 };
  env.owner = typeof raw.owner === "string" && raw.owner ? raw.owner : null;
  if (isObj(raw.entries)) {
    for (const id of Object.keys(raw.entries)) {
      const e = raw.entries[id];
      if (!idOk(id) || !isObj(e)) { dropped++; continue; }
      const payload = normalizePayload(kind, id, e);
      if (!payload) { dropped++; continue; }
      env.entries[id] = { ...payload, updatedAt: clampTs(e.updatedAt, now) };
    }
  }
  if (isObj(raw.tombs)) {
    for (const id of Object.keys(raw.tombs)) {
      if (!idOk(id) || typeof raw.tombs[id] !== "number" || !Number.isFinite(raw.tombs[id])) { dropped++; continue; }
      if (kind === "taskDefaults" && id === "app") { dropped++; continue; }
      env.tombs[id] = clampTs(raw.tombs[id], now);
    }
  }
  return { env, dropped };
}

export function pruneTombs(env, now, retentionMs = TOMB_RETENTION_MS) {
  let tombs = {};
  for (const id of Object.keys(env.tombs)) if (env.tombs[id] >= now - retentionMs) tombs[id] = env.tombs[id];
  const ids = Object.keys(tombs);
  if (ids.length > CAPS.tombs) { ids.sort((x, y) => tombs[y] - tombs[x] || (x < y ? -1 : 1)); const keep = new Set(ids.slice(0, CAPS.tombs)); tombs = Object.fromEntries(ids.filter((i) => keep.has(i)).map((i) => [i, tombs[i]])); }
  return { ...env, tombs };
}

const entryWins = (x, y) => (x.updatedAt !== y.updatedAt ? x.updatedAt > y.updatedAt : stableStringify(x) >= stableStringify(y));

export function mergeEnvelopes(kind, a, b, now) {
  if (a.owner && b.owner && a.owner !== b.owner) return { ok: false, reason: "owner-mismatch" };
  const entries = {}; const tombs = {};
  const ids = new Set([...Object.keys(a.entries), ...Object.keys(b.entries), ...Object.keys(a.tombs), ...Object.keys(b.tombs)]);
  for (const id of ids) {
    const ea = a.entries[id]; const eb = b.entries[id];
    const entry = ea && eb ? (entryWins(ea, eb) ? ea : eb) : ea || eb;
    const ta = a.tombs[id]; const tb = b.tombs[id];
    const tomb = ta !== undefined && tb !== undefined ? Math.max(ta, tb) : ta !== undefined ? ta : tb;
    if (kind === "taskDefaults" && id === "app") { if (entry) entries[id] = entry; continue; }
    if (tomb !== undefined && (!entry || tomb >= entry.updatedAt)) tombs[id] = tomb;
    else if (entry) entries[id] = entry;
  }
  if (kind === "tagDefs") {
    const byName = new Map();
    for (const id of Object.keys(entries)) { const n = entries[id].name; if (!byName.has(n)) byName.set(n, []); byName.get(n).push(id); }
    for (const [, list] of byName) {
      if (list.length < 2) continue;
      list.sort();
      const survivor = list[0];
      let best = entries[list[0]]; let maxU = best.updatedAt;
      for (const id of list.slice(1)) { const e = entries[id]; if (!entryWins(best, e)) best = e; maxU = Math.max(maxU, e.updatedAt); }
      entries[survivor] = { ...best, updatedAt: maxU };
      for (const id of list.slice(1)) { delete entries[id]; tombs[id] = Math.max(tombs[id] || 0, maxU); }
    }
  }
  const merged = pruneTombs({ v: 1, owner: a.owner || b.owner || null, entries, tombs }, now);
  return { ok: true, env: merged };
}

export function upsertEntry(kind, env, id, payload, now) {
  if (!idOk(id)) return env;
  const p = normalizePayload(kind, id, payload);
  if (!p) return env;
  const tombs = { ...env.tombs }; delete tombs[id];
  return { ...env, entries: { ...env.entries, [id]: { ...p, updatedAt: now } }, tombs };
}

export function deleteEntry(kind, env, id, now) {
  if (!idOk(id) || (kind === "taskDefaults" && id === "app")) return env;
  const entries = { ...env.entries }; delete entries[id];
  return { ...env, entries, tombs: { ...env.tombs, [id]: now } };
}

// One-time migration of the OLD local shapes. Deterministic.
export function migrateLegacy(kind, legacy, owner = null) {
  let env = emptyEnvelope(kind, owner);
  const put = (id, payload, updatedAt) => { const p = normalizePayload(kind, id, payload); if (p && idOk(id) && !env.entries[id]) env.entries[id] = { ...p, updatedAt }; };
  if (kind === "savedFilters" && Array.isArray(legacy)) {
    for (const f of legacy) {
      if (!isObj(f)) continue;
      const createdAt = num(f.createdAt);
      put(typeof f.id === "string" && f.id ? f.id : `sf_${createdAt}`, f, createdAt);
    }
  } else if (kind === "tagDefs" && Array.isArray(legacy)) {
    let pinIdx = 0;
    for (const t of legacy) {
      const d = normalizeTagDef(t);
      if (!d) continue;
      put(d.id, { ...d, pinOrder: d.pinned ? pinIdx++ : 0 }, 0);
    }
    env = dedupeTagNames(env);
  } else if (kind === "taskDefaults" && isObj(legacy)) {
    if (isObj(legacy.app)) put("app", legacy.app, 0);
    if (isObj(legacy.perList)) for (const k of Object.keys(legacy.perList).sort()) if (isObj(legacy.perList[k])) put(`list:${k}`, legacy.perList[k], 0);
  } else if (kind === "calendarColorRules") {
    const rules = Array.isArray(legacy) ? legacy : isObj(legacy) && Array.isArray(legacy.rules) ? legacy.rules : [];
    let pos = 0;
    for (const r of normalizeColorRules(rules)) {
      const id = `${r.kind}:${r.key}`;
      if (env.entries[id]) continue;
      put(id, { ...r, pos }, 0); pos += 1024;
    }
  }
  return env;
}

function dedupeTagNames(env) {
  const merged = mergeEnvelopes("tagDefs", env, emptyEnvelope("tagDefs", env.owner), Date.now());
  return merged.ok ? { ...merged.env, tombs: {} } : env;
}

export function validateCaps(kind, env) {
  const errors = [];
  const n = Object.keys(env.entries).length;
  const limit = kind === "taskDefaults" ? CAPS.taskDefaults.entries + (env.entries.app ? 1 : 0) : CAPS[kind].entries;
  if (n > limit) errors.push(`${kind}: ${n} entries, max ${limit}`);
  if (kind === "savedFilters") for (const id of Object.keys(env.entries)) if (new TextEncoder().encode(JSON.stringify(env.entries[id])).length > CAPS.savedFilters.entryBytes) errors.push(`${kind}: entry ${id} too large`);
  if (Object.keys(env.tombs).length > CAPS.tombs) errors.push(`${kind}: too many tombstones`);
  const bytes = new TextEncoder().encode(stableStringify(env)).length;
  if (bytes > CAPS.setBytes) errors.push(`${kind}: ${bytes} bytes, max ${CAPS.setBytes}`);
  return { ok: errors.length === 0, bytes, errors };
}

const byIdThen = (f) => (a, b) => (f(a) !== f(b) ? f(a) - f(b) : a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
export function viewSavedFilters(env) {
  return Object.keys(env.entries).map((id) => ({ id, name: env.entries[id].name, group: env.entries[id].group, createdAt: env.entries[id].createdAt })).sort(byIdThen((x) => x.createdAt));
}
export function viewTagDefs(env) {
  const all = Object.keys(env.entries).map((id) => ({ id, ...env.entries[id] }));
  const pinned = all.filter((t) => t.pinned).sort(byIdThen((x) => x.pinOrder));
  const rest = sortTags(all.filter((t) => !t.pinned).map(({ id, name, color, pinned }) => ({ id, name, color, pinned })));
  return [...pinned, ...rest].map(({ id, name, color, pinned }) => ({ id, name, color, pinned }));
}
export function viewTaskDefaults(env) {
  const perList = {};
  for (const id of Object.keys(env.entries)) if (id.startsWith("list:")) { const { updatedAt, ...d } = env.entries[id]; perList[id.slice(5)] = d; }
  const { updatedAt, ...app } = env.entries.app || { ...DEFAULT_TASK_DEFAULTS, updatedAt: 0 };
  return { app, perList };
}
export function viewColorRules(env) {
  return Object.keys(env.entries).map((id) => ({ id, ...env.entries[id] })).sort(byIdThen((x) => x.pos)).map(({ kind, key, color }) => ({ kind, key, color }));
}
