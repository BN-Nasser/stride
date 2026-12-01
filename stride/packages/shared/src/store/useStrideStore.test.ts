// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
// A1-A4: the shared store carries the four approved envelopes through the payload selectors used by the web provider.
import test from 'node:test';
import assert from 'node:assert/strict';
import { useStrideStore, selectSyncPayload } from './useStrideStore';

const env = (owner) => ({ v: 1, owner, entries: { e1: { name: 'f', group: { combinator: 'and', rules: [] }, createdAt: 1, updatedAt: 2 } }, tombs: {} });

test('hydrate + selectSyncPayload + exportPayload carry the four approved envelopes', () => {
  useStrideStore.getState().resetToDefaults();
  useStrideStore.getState().hydrate({ savedFilters: env('u1'), tagDefs: env('u1'), taskDefaults: env('u1'), calendarColorRules: env('u1') });
  const p = selectSyncPayload(useStrideStore.getState());
  for (const k of ['savedFilters', 'tagDefs', 'taskDefaults', 'calendarColorRules']) assert.equal(p[k].owner, 'u1', k + ' in selectSyncPayload');
  const x = useStrideStore.getState().exportPayload();
  for (const k of ['savedFilters', 'tagDefs', 'taskDefaults', 'calendarColorRules']) assert.equal(x[k].owner, 'u1', k + ' in exportPayload');
});

test('hosts without the sets keep an unchanged payload shape (optional fields stay absent)', () => {
  useStrideStore.getState().resetToDefaults();
  const p = JSON.parse(JSON.stringify(selectSyncPayload(useStrideStore.getState())));
  for (const k of ['savedFilters', 'tagDefs', 'taskDefaults', 'calendarColorRules']) assert.equal(k in p, false, k + ' absent after JSON round trip');
});

