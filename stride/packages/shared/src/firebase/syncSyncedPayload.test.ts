// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
// A1-A4: the four approved envelopes ride StrideSyncPayload into useStrideCloudSync. Participation is per-kind via the
// payload setter; the payload is authoritative for its kinds; same-account isolation is enforced before any merge.
// Logic REAL, backend SIMULATED (no Firestore here; the full cycle runs in the repo's sync provider harness - NOT RUN here).
import test from 'node:test';
import assert from 'node:assert/strict';
import { SYNCED_PAYLOAD_SETTERS, payloadSyncedKinds, collectSyncedLocals, routeSyncedApply, checkSyncedSetterApplySize } from './sync';
import { decideSyncedExtra, emptyEnvelope } from '../utils/syncedLists';

const env = (owner, name) => ({ v: 1, owner, entries: { e1: { name, group: { combinator: 'and', rules: [] }, createdAt: 1, updatedAt: 2 } }, tombs: {} });
const allSetters = { setSavedFilters() {}, setTagDefs() {}, setTaskDefaults() {}, setCalendarColorRules() {} };

test('participation: exactly the kinds with a payload setter sync from the payload', () => {
  assert.deepEqual(payloadSyncedKinds(allSetters), ['savedFilters', 'tagDefs', 'taskDefaults', 'calendarColorRules']);
  assert.deepEqual(payloadSyncedKinds({ setTagDefs() {} }), ['tagDefs']);
  assert.deepEqual(payloadSyncedKinds({}), []);
  assert.deepEqual(payloadSyncedKinds(null), []);
});

test('sourcing: the payload is authoritative for participating kinds, extras is the fallback otherwise', () => {
  const payload = { savedFilters: env('u1', 'from-payload'), tagDefs: env('u1', 'from-payload') };
  const extras = { savedFilters: env('u1', 'from-extras'), taskDefaults: env('u1', 'from-extras') };
  const locals = collectSyncedLocals({ setSavedFilters() {} }, payload, extras, 'u1');
  assert.equal(locals.savedFilters.entries.e1.name, 'from-payload'); // setter present: payload wins over extras
  assert.equal(locals.taskDefaults.entries.e1.name, 'from-extras'); // no setter: extras map is the source
  assert.equal(locals.tagDefs, undefined); // setter absent: payload value NOT picked up
});

test('first sync: a participating kind absent from the payload stays absent locally, so the cloud copy applies', () => {
  const locals = collectSyncedLocals(allSetters, { notes: [] }, undefined, 'u1');
  assert.deepEqual(locals, {});
  // composed: nothing local + cloud envelope owned by the signed-in account applies and routes to the payload setter
  const cloud = env('u1', 'cloud');
  const d = decideSyncedExtra('savedFilters', undefined, cloud, 'u1', 1000);
  assert.equal(d.action, 'apply');
  const r = routeSyncedApply(allSetters, { savedFilters: d.env });
  assert.deepEqual(r.viaExtras, {});
  assert.equal(r.viaSetters.length, 1);
  assert.equal(r.viaSetters[0].setter, 'setSavedFilters');
});

test('account isolation: a payload envelope owned by another account is never merged, applied or uploaded', () => {
  for (const kind of ['savedFilters', 'tagDefs', 'taskDefaults', 'calendarColorRules']) {
    const foreign = { v: 1, owner: 'other-account', entries: { x: { updatedAt: 1 } }, tombs: {} };
    const payload = { [kind]: foreign };
    // dropped from the local view before any decision: nothing of the other account reaches the merge or the cloud
    const locals = collectSyncedLocals(allSetters, payload, undefined, 'u1');
    assert.equal(locals[kind], undefined, kind + ': foreign-owned payload envelope dropped');
    const d = decideSyncedExtra(kind, locals[kind], undefined, 'u1', 1000);
    assert.equal(d.action, 'none', kind + ': nothing to push');
    // foreign-owned CLOUD envelope: owner-mismatch (handled by the existing other-account conflict flow), never an apply/push
    const d2 = decideSyncedExtra(kind, undefined, foreign, 'u1', 1000);
    assert.equal(d2.action, 'owner-mismatch', kind);
    assert.equal(d2.env, undefined, kind + ': no envelope to apply or upload');
  }
});

test('same-account adoption still works: owner-less local envelope adopts the signed-in account on push', () => {
  const local = env(null, 'mine'); // never synced yet
  const locals = collectSyncedLocals(allSetters, { savedFilters: local }, undefined, 'u1');
  assert.ok(locals.savedFilters, 'owner-less envelope is kept');
  const d = decideSyncedExtra('savedFilters', locals.savedFilters, undefined, 'u1', 1000);
  assert.ok(d.action === 'push' || d.action === 'both');
  assert.equal(d.env.owner, 'u1');
});

test('routeSyncedApply splits payload kinds (setters) from extras kinds (durable extras path)', () => {
  const items = { savedFilters: env('u1', 'a'), tagDefs: env('u1', 'b'), taskDefaults: env('u1', 'c') };
  const r = routeSyncedApply({ setSavedFilters() {}, setTagDefs() {} }, items);
  assert.deepEqual(r.viaSetters.map((x) => x.setter).sort(), ['setSavedFilters', 'setTagDefs']);
  assert.deepEqual(Object.keys(r.viaExtras), ['taskDefaults']);
});

test('account isolation (c): a foreign-owned envelope is refused on BOTH channels - never applied, never pushed', () => {
  // Extras channel (desktop): decideSyncedExtra refuses foreign local AND foreign cloud copies.
  const foreign = env('other-account', 'foreign');
  for (const kind of ['savedFilters', 'tagDefs', 'taskDefaults', 'calendarColorRules']) {
    const dLocal = decideSyncedExtra(kind, foreign, undefined, 'u1', 1000);
    assert.equal(dLocal.action, 'owner-mismatch', kind + ': foreign local refused');
    assert.equal(dLocal.env, undefined, kind + ': nothing to apply or push');
    const dCloud = decideSyncedExtra(kind, undefined, foreign, 'u1', 1000);
    assert.equal(dCloud.action, 'owner-mismatch', kind + ': foreign cloud refused');
    assert.equal(dCloud.env, undefined, kind + ': nothing to apply or push');
  }
  // Payload channel (web): collectSyncedLocals drops a foreign-owned payload envelope before any merge.
  const locals = collectSyncedLocals(allSetters, { savedFilters: foreign }, undefined, 'u1');
  assert.deepEqual(locals, {});
  // Composition mirroring the hook filter: owner-mismatch decisions never reach the apply or push sets.
  const decisions = ['savedFilters'].map((kind) => ({ ...decideSyncedExtra(kind, foreign, undefined, 'u1', 1000), key: kind }));
  const exec = decisions.filter((d) => d.action !== 'none' && d.action !== 'carry' && d.action !== 'owner-mismatch');
  assert.deepEqual(exec, []);
});

test('size guard (d): the setter apply path fails closed at the same 900 KB bound as the extras path', () => {
  // Boundary: exactly at the bound passes, one byte over fails.
  const atBound = { savedFilters: 'x'.repeat(900 * 1024 - JSON.stringify({ savedFilters: '' }).length) };
  assert.ok(checkSyncedSetterApplySize(atBound).ok, 'at the bound applies');
  const over = { savedFilters: 'y'.repeat(900 * 1024) };
  const res = checkSyncedSetterApplySize(over);
  assert.equal(res.ok, false);
  assert.ok(res.bytes > 900 * 1024);
  // Fail-closed ordering, mirroring the hook block: the guard runs BEFORE any setter, so nothing is applied.
  const applied = [];
  const spiedSetters = { setSavedFilters: (v) => applied.push(v) };
  const routed = routeSyncedApply(spiedSetters, over);
  assert.equal(routed.viaSetters.length, 1);
  const setterApply = {};
  for (const r of routed.viaSetters) setterApply[r.key] = r.env;
  if (!checkSyncedSetterApplySize(setterApply).ok) {
    // hook: throw -> visible error, cycle ends, no retry loop
  } else {
    for (const r of routed.viaSetters) spiedSetters[r.setter](r.env);
  }
  assert.deepEqual(applied, [], 'no setter ran for an oversized incoming set');
});

