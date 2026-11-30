// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTaskDefaults, resolveTaskDefaults, applyTaskDefaults } from './taskDefaults';

test('normalize and per-list resolve', () => {
  assert.deepEqual(normalizeTaskDefaults(null).priority, 'none');
  const app = normalizeTaskDefaults({ date: 'today', priority: 'low', listId: 'l1' });
  const r = resolveTaskDefaults(app, { l2: normalizeTaskDefaults({ priority: 'high' }) }, 'l2');
  assert.equal(r.priority, 'high'); assert.equal(r.date, 'today'); assert.equal(r.listId, 'l1');
});
test('apply defaults; explicit draft wins', () => {
  const d = normalizeTaskDefaults({ date: 'tomorrow', priority: 'medium', reminderMinutes: 30, listId: 'l1' });
  const out = applyTaskDefaults({}, d, '2026-11-30');
  assert.equal(out.dueDate, '2026-12-01'); assert.equal(out.priority, 'medium');
  assert.deepEqual(out.reminders, [30]); assert.equal(out.listId, 'l1');
  const keep = applyTaskDefaults({ priority: 'high', dueDate: '2026-12-05' }, d, '2026-11-30');
  assert.equal(keep.priority, 'high'); assert.equal(keep.dueDate, '2026-12-05');
});
