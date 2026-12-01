// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
// A1-A4 vector 16 (snapshot limit, guard level) + decideExtras regression. Logic REAL, backend SIMULATED.
// NOTE: the full-cycle "pending marker clears after a real apply" path is covered by the repo's sync provider
// harness (tests/sync-provider) and is NOT RUN here (needs the host runtime).
import test from 'node:test';
import assert from 'node:assert/strict';
import { decideExtras, checkExtrasApplySize, EXTRAS_APPLY_MAX } from './sync';

const pad = (n) => 'x'.repeat(n);
const bigFiltersEnv = (n) => {
  const entries = {};
  for (let i = 0; i < n; i++) entries['sf_' + i] = { name: 'filter ' + i + ' ' + pad(80), group: { combinator: 'and', rules: [{ field: 'priority', op: 'is', value: 'high' }] }, createdAt: 1, updatedAt: 1 };
  return { v: 1, owner: 'u1', entries, tombs: {} };
};

test('v16 snapshot: 850 KB map applies, 1.2 MB fails closed', () => {
  // Four sets at their caps (~4 x 60 KB) plus ~600 KB of other extras keys.
  const items850 = {
    savedFilters: bigFiltersEnv(100),
    tagDefs: { v: 1, owner: 'u1', entries: Object.fromEntries(Array.from({ length: 500 }, (_, i) => ['td_' + i, { id: 'td_' + i, name: 'tag-' + i + '-' + pad(80), color: null, pinned: false, pinOrder: 0, updatedAt: 1 }])), tombs: {} },
    taskDefaults: { v: 1, owner: 'u1', entries: {}, tombs: {} },
    calendarColorRules: { v: 1, owner: 'u1', entries: {}, tombs: {} },
    journalEntries: pad(300 * 1024),
    quotesLibrary: pad(300 * 1024),
  };
  const r850 = checkExtrasApplySize(items850);
  assert.ok(r850.bytes <= EXTRAS_APPLY_MAX, '850 KB map within the apply bound, got ' + r850.bytes);
  assert.equal(r850.ok, true);
  const items1200 = { ...items850, journalEntries: pad(700 * 1024), quotesLibrary: pad(500 * 1024) };
  const r1200 = checkExtrasApplySize(items1200);
  assert.ok(r1200.bytes > EXTRAS_APPLY_MAX, '1.2 MB map over the bound, got ' + r1200.bytes);
  assert.equal(r1200.ok, false); // fail closed; the hook throws a visible error and does not retry by itself
});

test('decideExtras regression (other extras keys unchanged)', () => {
  assert.equal(decideExtras('{}', false, null, '', null), 'none');
  assert.equal(decideExtras('{"a":1}', true, null, '', null), 'push');
  assert.equal(decideExtras('{"a":1}', true, { a: 1 }, '{"a":1}', null), 'none');
  const base = { local: '{"a":1}', remote: '{"a":1}' };
  assert.equal(decideExtras('{"a":2}', true, { a: 1 }, '{"a":1}', base), 'push');
  assert.equal(decideExtras('{"a":1}', true, { a: 2 }, '{"a":2}', base), 'apply');
  assert.equal(decideExtras('{"a":2}', true, { a: 3 }, '{"a":3}', base), 'conflict');
  assert.equal(decideExtras('{"a":1}', true, { a: 2 }, '{"a":2}', null), 'conflict');
  assert.equal(decideExtras('{}', false, { a: 2 }, '{"a":2}', null), 'apply');
});

