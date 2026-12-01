// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
// A1-A4: the 16 spec test vectors (v7/v12 updated for view-layer dedupe) + v17 (3-device same-name convergence) + merge algebra properties (500 random cases each). Pure logic REAL, backend SIMULATED.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from './syncedLists';
import { normalizeSyncRules, setExtraKeyExcluded, DEFAULT_SYNC_RULES, serializeSyncRules, parseSyncRules } from './selectiveSync';

const NOW = 1_000_000_000_000;
const G = { combinator: 'and', rules: [{ field: 'priority', op: 'is', value: 'high' }] };
const F = (u, name) => ({ name, group: G, createdAt: 1, updatedAt: u });
const env = (entries = {}, tombs = {}, owner = null) => ({ v: 1, owner, entries, tombs });

test('v1 disjoint adds', () => {
  const m = S.mergeEnvelopes('savedFilters', env({ f1: F(100, 'A') }), env({ f2: F(200, 'B') }), NOW);
  assert.equal(m.ok, true);
  assert.deepEqual(Object.keys(m.env.entries).sort(), ['f1', 'f2']);
  assert.deepEqual(m.env.tombs, {});
});
test('v2 edit vs edit: greater updatedAt wins', () => {
  const m = S.mergeEnvelopes('savedFilters', env({ f1: F(300, 'A') }), env({ f1: F(200, 'B') }), NOW);
  assert.equal(m.env.entries.f1.name, 'A');
});
test('v3 tie: greater stableStringify wins, argument order irrelevant', () => {
  const ab = S.mergeEnvelopes('savedFilters', env({ f1: F(300, 'a') }), env({ f1: F(300, 'b') }), NOW);
  const ba = S.mergeEnvelopes('savedFilters', env({ f1: F(300, 'b') }), env({ f1: F(300, 'a') }), NOW);
  assert.equal(ab.env.entries.f1.name, 'b');
  assert.deepEqual(ab.env, ba.env);
});
test('v4 delete vs older edit', () => {
  const m = S.mergeEnvelopes('savedFilters', env({}, { f1: 300 }), env({ f1: F(200, 'X') }), NOW);
  assert.equal(m.env.entries.f1, undefined);
  assert.deepEqual(m.env.tombs, { f1: 300 });
});
test('v5 delete vs newer edit: edit resurrects', () => {
  const m = S.mergeEnvelopes('savedFilters', env({}, { f1: 300 }), env({ f1: F(400, 'X') }), NOW);
  assert.equal(m.env.entries.f1.name, 'X');
  assert.deepEqual(m.env.tombs, {});
});
test('v6 equal times: tomb wins', () => {
  const m = S.mergeEnvelopes('savedFilters', env({}, { f1: 300 }), env({ f1: F(300, 'X') }), NOW);
  assert.deepEqual(m.env.tombs, { f1: 300 });
  assert.equal(m.env.entries.f1, undefined);
});
test('v7 tag name dedupe is view-only: stored merge keeps both entries, view shows the winner', () => {
  const a = env({ td_1: { name: 'work', color: 'red', pinned: false, pinOrder: 0, updatedAt: 100 } });
  const b = env({ td_2: { name: 'work', color: 'blue', pinned: false, pinOrder: 0, updatedAt: 200 } });
  const m = S.mergeEnvelopes('tagDefs', a, b, NOW);
  assert.deepEqual(Object.keys(m.env.entries).sort(), ['td_1', 'td_2']); // both live: merge fabricates no tomb
  assert.deepEqual(m.env.tombs, {});
  const view = S.viewTagDefs(m.env);
  assert.equal(view.filter((t) => t.name === 'work').length, 1); // one rendered entry per name
  assert.equal(view[0].id, 'td_2'); // greater updatedAt wins
  assert.equal(view[0].color, 'blue');
});
test('v8 owner rules', () => {
  const m = S.mergeEnvelopes('savedFilters', env({}, {}, 'u1'), env({}, {}, 'u2'), NOW);
  assert.deepEqual(m, { ok: false, reason: 'owner-mismatch' });
  const m2 = S.mergeEnvelopes('savedFilters', env({}, {}, null), env({}, {}, 'u1'), NOW);
  assert.equal(m2.ok, true);
  assert.equal(m2.env.owner, 'u1');
});
test('v9 taskDefaults: "app" tomb dropped, list tomb honored', () => {
  const app = { date: 'today', listId: null, priority: 'none', reminderMinutes: null, updatedAt: 100 };
  const m = S.mergeEnvelopes('taskDefaults', env({ app }, { app: 500, 'list:l1': 300 }), env({ 'list:l1': { date: 'none', listId: null, priority: 'low', reminderMinutes: null, updatedAt: 200 } }), NOW);
  assert.equal(m.env.entries.app.date, 'today');
  assert.equal(m.env.tombs.app, undefined);
  assert.deepEqual(m.env.tombs, { 'list:l1': 300 });
  assert.equal(m.env.entries['list:l1'], undefined);
  const d = S.deleteEntry('taskDefaults', env({ app }), 'app', 999);
  assert.equal(d.entries.app.date, 'today');
  assert.equal(d.tombs.app, undefined);
});
test('v10 pruneTombs retention', () => {
  assert.deepEqual(S.pruneTombs(env({}, { f1: 1000 }), 1000 + 91 * 86400000).tombs, {});
  assert.deepEqual(S.pruneTombs(env({}, { f1: 1000 }), 1000 + 89 * 86400000).tombs, { f1: 1000 });
});
test('v11 normalizeEnvelope clamps and rejects', () => {
  const r = S.normalizeEnvelope('savedFilters', env({ f1: F(NOW + 10_000_000, 'A'), ['__proto__']: F(1, 'x'), bad: { nope: true } }, { ['__proto__']: 5, f2: -50 }), NOW);
  assert.equal(r.env.entries.f1.updatedAt, NOW + 300000);
  assert.ok(!Object.prototype.hasOwnProperty.call(r.env.entries, '__proto__'));
  assert.ok(!Object.prototype.hasOwnProperty.call(r.env.entries, 'bad'));
  assert.ok(!Object.prototype.hasOwnProperty.call(r.env.tombs, '__proto__'));
  assert.equal(r.env.tombs.f2, 0);
  assert.equal(r.dropped, 3);
});
test('v12 migration is deterministic; same-name tags collapse in the view', () => {
  const legacyFilters = [{ id: 'sf_5', name: 'X', group: G, createdAt: 5 }, { name: 'Y', group: G, createdAt: 7 }];
  const f1 = S.migrateLegacy('savedFilters', legacyFilters, 'u1');
  const f2 = S.migrateLegacy('savedFilters', legacyFilters, 'u1');
  assert.equal(S.stableStringify(f1), S.stableStringify(f2));
  assert.equal(f1.entries.sf_5.updatedAt, 5);
  assert.equal(f1.entries.sf_7.name, 'Y');
  const tags = [{ id: 'td_1', name: 'work', color: null, pinned: true }, { id: 'td_2', name: 'work', color: 'red', pinned: false }];
  const t = S.migrateLegacy('tagDefs', tags, null);
  assert.deepEqual(Object.keys(t.entries).sort(), ['td_1', 'td_2']); // both kept in storage; the view collapses
  assert.equal(t.entries.td_1.updatedAt, 0);
  assert.equal(t.entries.td_1.pinOrder, 0);
  assert.deepEqual(t.tombs, {});
  const tv = S.viewTagDefs(t);
  assert.equal(tv.filter((x) => x.name === 'work').length, 1);
  assert.deepEqual(S.viewTagDefs(t), tv); // deterministic
  const td = S.migrateLegacy('taskDefaults', { app: { date: 'today', listId: null, priority: 'none', reminderMinutes: null }, perList: { l1: { date: 'tomorrow', listId: 'l1', priority: 'high', reminderMinutes: 30 } } }, null);
  assert.deepEqual(Object.keys(td.entries).sort(), ['app', 'list:l1']);
  assert.equal(td.entries.app.updatedAt, 0);
  const cc = S.migrateLegacy('calendarColorRules', { rules: [{ kind: 'list', key: 'L1', color: '#f00' }, { kind: 'tag', key: 't', color: '#0f0' }, { kind: 'list', key: 'L1', color: '#00f' }], visible: ['L1'] }, null);
  assert.deepEqual(Object.keys(cc.entries).sort(), ['list:L1', 'tag:t']);
  assert.equal(cc.entries['list:L1'].color, '#f00');
  assert.equal(cc.entries['list:L1'].pos, 0);
  assert.equal(cc.entries['tag:t'].pos, 1024);
  assert.equal(cc.entries['list:L1'].updatedAt, 0);
  // Two devices migrating the same legacy value then merging -> exactly the same entries, no duplicates.
  const mA = S.migrateLegacy('savedFilters', legacyFilters, null);
  const mB = S.migrateLegacy('savedFilters', legacyFilters, null);
  const mm = S.mergeEnvelopes('savedFilters', mA, mB, NOW);
  assert.deepEqual(Object.keys(mm.env.entries).sort(), ['sf_5', 'sf_7']);
  assert.equal(S.stableStringify(mm.env.entries), S.stableStringify(mA.entries));
});
test('v13 caps: over-cap push refused, merge never truncates', () => {
  const mk = (n, off = 0) => { const e = {}; for (let i = 0; i < n; i++) e[`f${i + off}`] = F(100 + i, 'N' + (i + off)); return env(e); };
  const c = S.validateCaps('savedFilters', mk(101));
  assert.equal(c.ok, false);
  assert.ok(c.errors.some((e) => e.includes('savedFilters')));
  const m = S.mergeEnvelopes('savedFilters', mk(100), mk(100, 1000), NOW);
  assert.equal(Object.keys(m.env.entries).length, 200);
  const c2 = S.validateCaps('savedFilters', m.env);
  assert.equal(c2.ok, false);
  assert.equal(Object.keys(m.env.entries).length, 200);
});
test('v14 isolation: different owners never merge, inputs not mutated', () => {
  const a = env({ f1: F(100, 'A') }, {}, 'u1');
  const b = env({ f2: F(200, 'B') }, {}, 'u2');
  const aSnap = S.stableStringify(a); const bSnap = S.stableStringify(b);
  const m = S.mergeEnvelopes('savedFilters', a, b, NOW);
  assert.deepEqual(m, { ok: false, reason: 'owner-mismatch' });
  assert.equal(S.stableStringify(a), aSnap);
  assert.equal(S.stableStringify(b), bSnap);
  const d = S.decideSyncedExtra('savedFilters', a, b, 'u1', NOW);
  assert.equal(d.action, 'owner-mismatch');
  assert.equal(d.env, undefined);
});
test('v15 hook: two devices converge in every sync order, no conflict', () => {
  const seq = (order) => {
    const cloud = { items: {} };
    const A = { local: {} };
    const B = { local: {} };
    const cycle = (dev, uid, now) => {
      for (const kind of S.SYNCED_KINDS) {
        const d = S.decideSyncedExtra(kind, dev.local[kind], cloud.items[kind], uid, now);
        assert.ok(['none', 'push', 'apply', 'both', 'carry'].includes(d.action), 'never conflict');
        if ((d.action === 'apply' || d.action === 'both') && d.env) dev.local[kind] = d.env;
        if ((d.action === 'push' || d.action === 'both') && d.env) cloud.items[kind] = d.env;
      }
    };
    // Device A creates f1 and syncs.
    A.local.savedFilters = S.upsertEntry('savedFilters', S.emptyEnvelope('savedFilters', null), 'f1', F(100, 'A'), 100);
    cycle(A, 'u1', 100);
    // Device B syncs (receives f1), edits f1 and creates f2, syncs.
    cycle(B, 'u1', 200);
    B.local.savedFilters = S.upsertEntry('savedFilters', B.local.savedFilters, 'f1', F(300, 'A2'), 300);
    B.local.savedFilters = S.upsertEntry('savedFilters', B.local.savedFilters, 'f2', F(300, 'B'), 300);
    cycle(B, 'u1', 300);
    // Device A offline deletes f1, then syncs.
    A.local.savedFilters = S.deleteEntry('savedFilters', A.local.savedFilters, 'f1', 400);
    for (const step of order) step === 'A' ? cycle(A, 'u1', 500) : cycle(B, 'u1', 500);
    assert.equal(S.stableStringify(A.local.savedFilters), S.stableStringify(B.local.savedFilters));
    assert.equal(S.stableStringify(A.local.savedFilters), S.stableStringify(cloud.items.savedFilters));
    assert.equal(A.local.savedFilters.entries.f1, undefined);
    assert.equal(A.local.savedFilters.tombs.f1, 400);
    assert.equal(A.local.savedFilters.entries.f2.name, 'B');
    assert.equal(A.local.savedFilters.owner, 'u1');
  };
  seq(['A', 'B', 'A', 'B']);
  seq(['B', 'A', 'B', 'A']);
  seq(['A', 'A', 'B']);
});
test('selective sync: excludedExtraKeys kept, toggled, excluded key is inert', () => {
  const r0 = normalizeSyncRules({ all: false, excludedExtraKeys: ['savedFilters', 'bogus', 'savedFilters'] });
  assert.deepEqual(r0.excludedExtraKeys, ['savedFilters']);
  assert.deepEqual(DEFAULT_SYNC_RULES.excludedExtraKeys, []);
  const r1 = setExtraKeyExcluded(DEFAULT_SYNC_RULES, 'tagDefs', true);
  assert.equal(r1.all, false);
  assert.deepEqual(r1.excludedExtraKeys, ['tagDefs']);
  const r2 = setExtraKeyExcluded(r1, 'tagDefs', false);
  assert.deepEqual(r2.excludedExtraKeys, []);
  assert.deepEqual(setExtraKeyExcluded(DEFAULT_SYNC_RULES, 'unknownKey', true).excludedExtraKeys, []);
  assert.deepEqual(parseSyncRules(serializeSyncRules(r1)).excludedExtraKeys, ['tagDefs']);
  // Excluded key: no push, no apply, no delete.
  const d = S.decideSyncedExtra('tagDefs', env({ td_1: { name: 'w', color: null, pinned: false, pinOrder: 0, updatedAt: 1 } }), undefined, 'u1', NOW, { excluded: true });
  assert.equal(d.action, 'none');
  // Re-include merges, never overwrites.
  const d2 = S.decideSyncedExtra('tagDefs', env({ td_1: { name: 'w', color: null, pinned: false, pinOrder: 0, updatedAt: 5 } }), env({ td_2: { name: 'x', color: null, pinned: false, pinOrder: 0, updatedAt: 9 } }), 'u1', NOW);
  assert.equal(d2.action, 'both');
  assert.ok(d2.env.entries.td_1 && d2.env.entries.td_2);
});
test('hook guards: signed out, future version, first push re-owns', () => {
  const e1 = env({ f1: F(100, 'A') });
  assert.equal(S.decideSyncedExtra('savedFilters', e1, undefined, null, NOW).action, 'none');
  assert.equal(S.decideSyncedExtra('savedFilters', { v: 2, entries: {} }, e1, 'u1', NOW).action, 'carry');
  const d = S.decideSyncedExtra('savedFilters', e1, undefined, 'u1', NOW);
  assert.equal(d.action, 'both'); // push + local re-own to uid
  assert.equal(d.env.owner, 'u1');
  // Second cycle after convergence: none.
  const d2 = S.decideSyncedExtra('savedFilters', d.env, d.env, 'u1', NOW);
  assert.equal(d2.action, 'none');
  // Remote ahead: apply. Local equal to merged: push.
  const remote = env({ f1: F(200, 'B') }, {}, 'u1');
  const d3 = S.decideSyncedExtra('savedFilters', env({ f1: F(100, 'A') }, {}, 'u1'), remote, 'u1', NOW);
  assert.equal(d3.action, 'apply');
  assert.equal(d3.env.entries.f1.name, 'B');
});
test('views are ordered', () => {
  const e = env({ b: { ...F(5, 'b'), createdAt: 5 }, a: { ...F(5, 'a'), createdAt: 5 }, c: { ...F(1, 'c'), createdAt: 1 } });
  assert.deepEqual(S.viewSavedFilters(e).map((x) => x.id), ['c', 'a', 'b']);
  const te = env({
    t1: { name: 'zz', color: null, pinned: true, pinOrder: 2, updatedAt: 1 },
    t2: { name: 'aa', color: null, pinned: true, pinOrder: 1, updatedAt: 1 },
    t3: { name: 'home/kids', color: null, pinned: false, pinOrder: 0, updatedAt: 1 },
    t4: { name: 'home', color: null, pinned: false, pinOrder: 0, updatedAt: 1 },
    t5: { name: 'abc', color: null, pinned: false, pinOrder: 0, updatedAt: 1 },
  });
  assert.deepEqual(S.viewTagDefs(te).map((t) => t.id), ['t2', 't1', 't5', 't4', 't3']);
  const de = S.migrateLegacy('taskDefaults', { app: { date: 'today', listId: null, priority: 'none', reminderMinutes: null }, perList: { l1: { date: 'none', listId: null, priority: 'high', reminderMinutes: null } } }, null);
  const v = S.viewTaskDefaults(de);
  assert.equal(v.app.date, 'today');
  assert.equal(v.perList.l1.priority, 'high');
  assert.equal(S.viewTaskDefaults(S.emptyEnvelope('taskDefaults', null)).app.date, 'none');
  const ce = env({ 'tag:t': { kind: 'tag', key: 't', color: '#0f0', pos: 5, updatedAt: 0 }, 'list:L': { kind: 'list', key: 'L', color: '#f00', pos: 2, updatedAt: 0 } });
  assert.deepEqual(S.viewColorRules(ce).map((r) => r.kind), ['list', 'tag']);
});
// ---- Merge algebra properties: 500 random cases each ----
function mulberry32(seed) { return function () { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function randEnv(rnd, kind, ownerPool) {
  const entries = {}; const tombs = {};
  const n = Math.floor(rnd() * 6);
  for (let i = 0; i < n; i++) {
    const id = 'e' + Math.floor(rnd() * 6);
    if (rnd() < 0.4) tombs[id] = Math.floor(rnd() * 500);
    else {
      const u = Math.floor(rnd() * 500);
      if (kind === 'tagDefs') entries[id] = { id, name: 'n' + Math.floor(rnd() * 3), color: null, pinned: rnd() < 0.3, pinOrder: Math.floor(rnd() * 4), updatedAt: u };
      else if (kind === 'taskDefaults') entries[id] = { date: 'today', listId: null, priority: 'none', reminderMinutes: null, updatedAt: u };
      else if (kind === 'calendarColorRules') entries[id] = { kind: 'list', key: 'k' + Math.floor(rnd() * 3), color: '#aabbcc', pos: Math.floor(rnd() * 100), updatedAt: u };
      else entries[id] = F(u, 'x' + Math.floor(rnd() * 3));
    }
  }
  if (kind === 'taskDefaults' && rnd() < 0.7) entries.app = { date: 'today', listId: null, priority: 'none', reminderMinutes: null, updatedAt: Math.floor(rnd() * 500) };
  return env(entries, tombs, ownerPool[Math.floor(rnd() * ownerPool.length)]);
}
test('v17 three devices, same-name tags: every merge order converges, view identical', () => {
  const d1 = env({ t_a: { name: 'work', color: 'red', pinned: false, pinOrder: 0, updatedAt: 100 } });
  const d2 = env({ t_b: { name: 'work', color: 'blue', pinned: false, pinOrder: 0, updatedAt: 200 } });
  const d3 = env({ t_c: { name: 'work', color: 'green', pinned: false, pinOrder: 0, updatedAt: 300 } });
  const devs: Record<string, any> = { d1, d2, d3 };
  const perms = [['d1', 'd2', 'd3'], ['d1', 'd3', 'd2'], ['d2', 'd1', 'd3'], ['d2', 'd3', 'd1'], ['d3', 'd1', 'd2'], ['d3', 'd2', 'd1']];
  const stored = new Set<string>();
  const views = new Set<string>();
  for (const [x, y, z] of perms) {
    const m1 = S.mergeEnvelopes('tagDefs', devs[x], devs[y], NOW);
    const m2 = S.mergeEnvelopes('tagDefs', m1.env, devs[z], NOW);
    stored.add(S.stableStringify(m2.env));
    views.add(S.stableStringify(S.viewTagDefs(m2.env)));
  }
  assert.equal(stored.size, 1, 'stored envelope identical across all 6 merge orders');
  assert.equal(views.size, 1, 'view output identical across all 6 merge orders');
  const l = S.mergeEnvelopes('tagDefs', S.mergeEnvelopes('tagDefs', d1, d2, NOW).env, d3, NOW);
  const r = S.mergeEnvelopes('tagDefs', d1, S.mergeEnvelopes('tagDefs', d2, d3, NOW).env, NOW);
  assert.equal(S.stableStringify(l.env), S.stableStringify(r.env), 'bracketing independence');
  const v = S.viewTagDefs(l.env);
  assert.equal(v.filter((t) => t.name === 'work').length, 1);
  assert.equal(v[0].id, 't_c'); // newest wins, regardless of order
  assert.equal(v[0].color, 'green');
});

const KINDS = ['savedFilters', 'tagDefs', 'taskDefaults', 'calendarColorRules'];
for (const kind of KINDS) {
  test('properties: ' + kind, () => {
    const rnd = mulberry32(kind.length * 1000 + 42);
    for (let i = 0; i < 500; i++) {
      const a = randEnv(rnd, kind, ['u1', 'u1', null]);
      const b = randEnv(rnd, kind, ['u1', 'u1', null]);
      const c = randEnv(rnd, kind, ['u1', 'u1', null]);
      const ab = S.mergeEnvelopes(kind, a, b, NOW); const ba = S.mergeEnvelopes(kind, b, a, NOW);
      assert.ok(ab.ok && ba.ok);
      assert.equal(S.stableStringify(ab.env), S.stableStringify(ba.env), 'commutative');
      const aa = S.mergeEnvelopes(kind, a, a, NOW);
      const aa2 = S.mergeEnvelopes(kind, aa.env, aa.env, NOW);
      assert.equal(S.stableStringify(aa2.env), S.stableStringify(aa.env), 'idempotent');
      const aba = S.mergeEnvelopes(kind, ab.env, a, NOW);
      assert.equal(S.stableStringify(aba.env), S.stableStringify(ab.env), 'absorbing');
      // No live entry without a covering tomb is lost (merge never fabricates tombs, so only a real tomb can cover an entry).
      for (const src of [a, b]) for (const id of Object.keys(src.entries)) {
        const e = src.entries[id];
        const newestTomb = Math.max(ab.env.tombs[id] ?? -1, a.tombs[id] ?? -1, b.tombs[id] ?? -1);
        if (newestTomb < e.updatedAt) {
          const got = ab.env.entries[id];
          assert.ok(got, 'live entry kept: ' + id);
          assert.ok(got.updatedAt >= e.updatedAt);
        }
      }
      const norm = S.normalizeEnvelope(kind, ab.env, NOW);
      assert.equal(norm.dropped, 0, 'output already normalized');
      // Associativity: exact for ALL four kinds (name dedupe is view-only).
      const abc1 = S.mergeEnvelopes(kind, ab.env, c, NOW); const bc = S.mergeEnvelopes(kind, b, c, NOW); const abc2 = S.mergeEnvelopes(kind, a, bc.env, NOW);
      assert.ok(abc1.ok && bc.ok && abc2.ok);
      assert.equal(S.stableStringify(abc1.env), S.stableStringify(abc2.env), 'associative');
    }
  });
}

test('v18 account isolation is symmetric: a foreign-owned LOCAL envelope is refused, never applied or pushed', () => {
  // Foreign local + untouched cloud: previously re-own-pushed; now refused outright.
  const foreign = S.upsertEntry('savedFilters', S.emptyEnvelope('savedFilters', 'other-account'), 'f1', F(100, 'A'), 100);
  const d1 = S.decideSyncedExtra('savedFilters', foreign, undefined, 'u1', 200);
  assert.equal(d1.action, 'owner-mismatch');
  assert.equal(d1.env, undefined); // nothing to apply or push
  // Foreign local + cloud owned by this account: refused too (merge would mismatch anyway).
  const own = S.upsertEntry('savedFilters', S.emptyEnvelope('savedFilters', 'u1'), 'f2', F(100, 'B'), 100);
  const d2 = S.decideSyncedExtra('savedFilters', foreign, own, 'u1', 200);
  assert.equal(d2.action, 'owner-mismatch');
  // Ownerless local still re-owns and pushes (v195 behavior intact).
  const ownerless = S.upsertEntry('savedFilters', S.emptyEnvelope('savedFilters', null), 'f3', F(100, 'C'), 100);
  const d3 = S.decideSyncedExtra('savedFilters', ownerless, undefined, 'u1', 200);
  assert.ok(d3.action === 'push' || d3.action === 'both');
  assert.equal(d3.env.owner, 'u1');
});

