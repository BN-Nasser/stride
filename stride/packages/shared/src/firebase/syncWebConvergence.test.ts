// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
// A1-A4 convergence: desktop syncs the four sets through the extras channel, web through StrideSyncPayload
// (participating via payload setters). Both channels merge per-entry against the same cloud extras document,
// which is the rendezvous: web applies the merged envelope through its payload setter AND pushes it back to the
// extras document, so payload-authoritative sourcing cannot let the two channels diverge. Both sync orders are
// exercised with edits and tombstones on both sides, for all four kinds. Logic REAL (the shipped decide/merge/
// route/collect functions run verbatim), transport SIMULATED (in-memory cloud; no Firestore, no hook runtime).
import test from 'node:test';
import assert from 'node:assert/strict';
import { SYNCED_PAYLOAD_SETTERS, collectSyncedLocals, routeSyncedApply, checkSyncedSetterApplySize } from './sync';
import { SYNCED_KINDS, decideSyncedExtra, emptyEnvelope, upsertEntry, deleteEntry, stableStringify } from '../utils/syncedLists';

const G = { combinator: 'and', rules: [{ field: 'priority', op: 'is', value: 'high' }] };
const filterPayload = (u, name) => ({ name, group: G, createdAt: 1, updatedAt: u });
const tagPayload = (u, name) => ({ id: 'x', name, color: null, pinned: false, pinOrder: 0, updatedAt: u });
const colorPayload = (u, key) => ({ kind: 'tag', key, color: '#abcdef', pos: 0, updatedAt: u });
const defaultsPayload = (u) => ({ defaultPriority: u % 2 ? 'high' : 'medium', updatedAt: u });

function makeWorld() {
  const cloud = { extras: {}, payload: {} }; // extras/v1 is the rendezvous; payload mirrors the web store after each web cycle
  const desk = { local: {} }; // desktop: extras channel
  const web = { store: {} }; // web: payload channel (store state == its StrideSyncPayload values)
  const setters = {};
  for (const kind of SYNCED_KINDS) setters[SYNCED_PAYLOAD_SETTERS[kind]] = (env) => { web.store[kind] = env; };

  const deskCycle = (uid, now) => {
    for (const kind of SYNCED_KINDS) {
      const d = decideSyncedExtra(kind, desk.local[kind], cloud.extras[kind], uid, now);
      assert.ok(['none', 'push', 'apply', 'both', 'carry'].includes(d.action), 'never conflict, never owner-mismatch');
      if ((d.action === 'apply' || d.action === 'both') && d.env) desk.local[kind] = d.env;
      if ((d.action === 'push' || d.action === 'both') && d.env) cloud.extras[kind] = d.env;
    }
  };
  // Mirrors the hook's synced-set block for a payload-participating host: locals come from the payload
  // (authoritative), applies route through the payload setters, pushes go to the extras document.
  const webCycle = (uid, now) => {
    const payload = {};
    for (const kind of SYNCED_KINDS) if (web.store[kind] !== undefined) payload[kind] = web.store[kind];
    const localE = collectSyncedLocals(setters, payload, undefined, uid);
    const applyAll = {};
    const pushes = [];
    for (const kind of SYNCED_KINDS) {
      const d = decideSyncedExtra(kind, localE[kind], cloud.extras[kind], uid, now);
      assert.ok(['none', 'push', 'apply', 'both', 'carry'].includes(d.action), 'never conflict, never owner-mismatch');
      if ((d.action === 'apply' || d.action === 'both') && d.env) applyAll[kind] = d.env;
      if ((d.action === 'push' || d.action === 'both') && d.env) pushes.push({ kind, env: d.env });
    }
    const routed = routeSyncedApply(setters, applyAll);
    assert.deepEqual(routed.viaExtras, {}); // full participation: everything applies through payload setters
    const setterApply = {};
    for (const r of routed.viaSetters) setterApply[r.key] = r.env;
    assert.ok(checkSyncedSetterApplySize(setterApply).ok, 'small fixtures stay under the apply bound');
    for (const r of routed.viaSetters) setters[r.setter](r.env);
    for (const p of pushes) cloud.extras[p.kind] = p.env;
    for (const kind of SYNCED_KINDS) if (web.store[kind] !== undefined) cloud.payload[kind] = web.store[kind]; // the next core payload push carries the store
  };
  return { cloud, desk, web, deskCycle, webCycle };
}

// Edits and tombstones seeded on BOTH channels before either fully syncs; then the remaining cycles run in the
// given order and every copy of every kind must converge byte-identically.
function scenario(order) {
  const w = makeWorld();
  const { cloud, desk, web } = w;
  // Desktop creates the first entries and syncs (extras channel).
  desk.local.savedFilters = upsertEntry('savedFilters', emptyEnvelope('savedFilters', null), 'f1', filterPayload(100, 'desk-filter'), 100);
  desk.local.tagDefs = upsertEntry('tagDefs', emptyEnvelope('tagDefs', null), 't1', tagPayload(100, 'desk-tag'), 100);
  desk.local.calendarColorRules = upsertEntry('calendarColorRules', emptyEnvelope('calendarColorRules', null), 'c1', colorPayload(100, 'desk-rule'), 100);
  w.deskCycle('u1', 100);
  // Web pulls them through its payload setters, then edits on its own channel.
  w.webCycle('u1', 200);
  assert.equal(web.store.savedFilters.entries.f1.name, 'desk-filter'); // cloud -> payload setter applied
  web.store.savedFilters = upsertEntry('savedFilters', web.store.savedFilters, 'f2', filterPayload(250, 'web-filter'), 250);
  web.store.tagDefs = upsertEntry('tagDefs', web.store.tagDefs, 't1', tagPayload(250, 'web-tag-edit'), 250);
  web.store.taskDefaults = upsertEntry('taskDefaults', emptyEnvelope('taskDefaults', null), 'app', defaultsPayload(250), 250);
  // Desktop, offline until now: tombstones f1 (which web kept) and edits c1; web later deletes t1 with an OLDER
  // tomb than desktop's next edit, so the edit resurrects.
  desk.local.savedFilters = deleteEntry('savedFilters', desk.local.savedFilters, 'f1', 300);
  desk.local.calendarColorRules = upsertEntry('calendarColorRules', desk.local.calendarColorRules, 'c1', colorPayload(300, 'desk-rule-v2'), 300);
  desk.local.tagDefs = upsertEntry('tagDefs', desk.local.tagDefs, 't1', tagPayload(350, 'desk-tag-final'), 350);
  web.store.tagDefs = deleteEntry('tagDefs', web.store.tagDefs, 't1', 320); // 320 < 350: resurrection case
  web.store.calendarColorRules = deleteEntry('calendarColorRules', web.store.calendarColorRules, 'c1', 400); // 400 > 300: tomb wins
  for (const step of order) step === 'D' ? w.deskCycle('u1', 500) : w.webCycle('u1', 500);
  return w;
}

function assertConverged(w) {
  for (const kind of SYNCED_KINDS) {
    const d = stableStringify(w.desk.local[kind]);
    assert.equal(stableStringify(w.web.store[kind]), d, kind + ': web store == desktop extras');
    assert.equal(stableStringify(w.cloud.extras[kind]), d, kind + ': cloud extras == desktop extras');
    assert.equal(stableStringify(w.cloud.payload[kind]), d, kind + ': cloud payload copy == desktop extras');
    assert.equal(w.desk.local[kind].owner, 'u1');
  }
  // The scenario's semantics survived the merge, not just some state:
  assert.equal(w.desk.local.savedFilters.entries.f1, undefined);
  assert.equal(w.desk.local.savedFilters.tombs.f1, 300);
  assert.equal(w.desk.local.savedFilters.entries.f2.name, 'web-filter');
  assert.equal(w.desk.local.tagDefs.entries.t1.name, 'desk-tag-final'); // newer edit resurrected over the older tomb
  assert.equal(w.desk.local.tagDefs.tombs.t1, undefined);
  assert.equal(w.desk.local.calendarColorRules.entries.c1, undefined); // newer tomb beat the edit
  assert.equal(w.desk.local.calendarColorRules.tombs.c1, 400);
  assert.ok(w.desk.local.taskDefaults.entries.app);
}

test('convergence: desktop-extras <-> web-payload, desktop syncs first after the edits', () => {
  assertConverged(scenario(['D', 'W', 'D', 'W']));
});

test('convergence: desktop-extras <-> web-payload, web syncs first after the edits', () => {
  assertConverged(scenario(['W', 'D', 'W', 'D']));
});

test('convergence: three passes with either channel first also converge', () => {
  assertConverged(scenario(['D', 'W', 'D']));
  assertConverged(scenario(['W', 'D', 'W']));
});

