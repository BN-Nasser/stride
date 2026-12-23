// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test"; import assert from "node:assert/strict";
import {
  AMBIENT_SOUNDS,
  AMBIENT_PREFS_DEFAULT,
  SLEEP_TIMER_MINUTES,
  clampAmbientVolume,
  formatSleepTimer,
  isAmbientSoundId,
  nextSleepTimer,
  normalizeAmbientPrefs,
  soundById,
} from "./ambient";

test("every sound has an English and an Arabic label", () => {
  assert.equal(AMBIENT_SOUNDS.length, 4);
  for (const s of AMBIENT_SOUNDS) {
    assert.ok(s.label.length > 2);
    assert.ok(s.labelAr.length > 2);
    assert.ok(isAmbientSoundId(s.id));
  }
});

test("unknown sound ids fall back to the first sound", () => {
  assert.equal(soundById("cafe").id, "white");
  assert.equal(soundById(null).id, "white");
  assert.equal(soundById("rain").id, "rain");
  assert.equal(isAmbientSoundId("pink"), true);
  assert.equal(isAmbientSoundId("brown "), false);
});

test("volume stays inside 0..1 and lands on the slider step", () => {
  assert.equal(clampAmbientVolume(0.42), 0.4);
  assert.equal(clampAmbientVolume(2), 1);
  assert.equal(clampAmbientVolume(-1), 0);
  assert.equal(clampAmbientVolume(0.63), 0.65);
  assert.equal(clampAmbientVolume("0.5"), 0.5);
});

test("a damaged volume falls back to the default, not to silence", () => {
  assert.equal(clampAmbientVolume(undefined), AMBIENT_PREFS_DEFAULT.volume);
  assert.equal(clampAmbientVolume("loud"), AMBIENT_PREFS_DEFAULT.volume);
  assert.equal(clampAmbientVolume(NaN), AMBIENT_PREFS_DEFAULT.volume);
});

test("the sleep timer cycles through its options and wraps", () => {
  assert.equal(nextSleepTimer(0), 15);
  assert.equal(nextSleepTimer(15), 30);
  assert.equal(nextSleepTimer(90), 0);
  assert.equal(nextSleepTimer("30"), 45);
  assert.equal(nextSleepTimer(7), 0);
  assert.deepEqual([...SLEEP_TIMER_MINUTES], [0, 15, 30, 45, 60, 90]);
});

test("sleep timer reads naturally in both languages", () => {
  assert.equal(formatSleepTimer(0), "Off");
  assert.equal(formatSleepTimer(45), "45 min");
  assert.equal(formatSleepTimer(60), "1 h");
  assert.equal(formatSleepTimer(90), "1 h 30 min");
  assert.equal(formatSleepTimer(0, true), "مقفول");
  assert.equal(formatSleepTimer(30, true), "30 د");
  assert.equal(formatSleepTimer(90, true), "1 س 30 د");
});

test("a stored preference is repaired field by field", () => {
  assert.deepEqual(normalizeAmbientPrefs(null), AMBIENT_PREFS_DEFAULT);
  assert.deepEqual(normalizeAmbientPrefs({ sound: "rain", volume: 0.2, sleepMinutes: 30 }), { sound: "rain", volume: 0.2, sleepMinutes: 30 });
  assert.deepEqual(normalizeAmbientPrefs({ sound: "cafe", volume: 9, sleepMinutes: -5 }), { sound: "brown", volume: 1, sleepMinutes: 0 });
  assert.deepEqual(normalizeAmbientPrefs({ volume: 0.05 }), { sound: "brown", volume: 0.05, sleepMinutes: 0 });
});
