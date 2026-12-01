// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createUndoStack, pushUndo, canUndo, applyUndo } from './undoStack';
import { normalizeFocusTimerPreset, DEFAULT_FOCUS_PRESETS, totalCycleMinutes } from './focusTimers';
import { HABIT_PRESETS, habitPresetLabel, habitPresetsByCategory } from './habitPresets';
import { instantToWall, wallToInstant, displayTime, isValidWallTime } from './floatingTime';

test('undo stack push/apply/limit', () => {
  let s = createUndoStack<number>(2);
  assert.equal(canUndo(s), false);
  s = pushUndo(s, { label: 'a', undo: (n) => n - 1 });
  s = pushUndo(s, { label: 'b', undo: (n) => n - 2 });
  s = pushUndo(s, { label: 'c', undo: (n) => n - 4 });
  assert.equal(s.entries.length, 2);
  const r = applyUndo(s, 10)!;
  assert.equal(r.state, 6);
  assert.equal(r.stack.entries.length, 1);
});
test('focus timer presets', () => {
  const p = normalizeFocusTimerPreset({ name: 'Deep', focusMinutes: 90, breakMinutes: 20, cycles: 3 })!;
  assert.equal(totalCycleMinutes(p), 310);
  assert.equal(normalizeFocusTimerPreset({ focusMinutes: 0 }), null);
  assert.equal(DEFAULT_FOCUS_PRESETS.length, 2);
});
test('habit presets', () => {
  assert.ok(HABIT_PRESETS.length >= 10);
  assert.ok(HABIT_PRESETS.every((p) => p.en && p.ar));
  assert.equal(habitPresetLabel(HABIT_PRESETS[0], 'ar'), 'شرب ماء');
  assert.ok(habitPresetsByCategory('mind').length >= 3);
});
test('floating vs zoned time', () => {
  assert.equal(isValidWallTime('09:30'), true); assert.equal(isValidWallTime('9:30'), false);
  const instant = wallToInstant('2026-12-01', '09:00', 'Africa/Cairo');
  const w = instantToWall(instant, 'Africa/Cairo');
  assert.deepEqual(w, { date: '2026-12-01', time: '09:00' });
  const fl = displayTime({ date: '2026-12-01', time: '09:00', floating: true }, instant, 'America/Los_Angeles');
  assert.equal(fl.time, '09:00');
  const zn = displayTime({ date: '2026-12-01', time: '09:00', floating: false }, instant, 'America/Los_Angeles');
  assert.notEqual(zn.time, '09:00'); // fixed instant shifts with the zone
});
