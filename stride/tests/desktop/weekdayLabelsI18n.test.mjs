// Desktop i18n batch: proves the localized weekday arrays stay indexed by
// Date.getDay() (Sunday = 0) and that the habit week strip keeps its
// Saturday-first display order with the new AR letters. Display constants
// only; no stored data involved.
// Run:
//   TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/desktop/weekdayLabelsI18n.test.mjs
import test from "node:test";
import assert from "node:assert/strict";

const { HABIT_WEEKDAY_LETTERS_EN, HABIT_WEEKDAY_LETTERS_AR } = await import("../../apps/desktop/src/views/HabitsView.jsx");
const { DURATION_OPTION_AR } = await import("../../apps/desktop/src/components/HabitEditorModal.jsx");
// react and react-dom are installed for the desktop app, not for this test folder, so import them from
// the app's own node_modules. The assertions below are unchanged.
import { createRequire } from "node:module";
const desktopRequire = createRequire(new URL("../../apps/desktop/package.json", import.meta.url));
const React = desktopRequire("react");
const { renderToStaticMarkup } = desktopRequire("react-dom/server");
const { FOCUS_WEEKDAY_LABELS_EN, FOCUS_WEEKDAY_LABELS_AR } = await import("../../apps/desktop/src/features/pomodoro/FocusStatistics.jsx");
const { weekStartFromSetting, weekColumn } = await import("@stride/shared");

test("weekday arrays are indexed by Date.getDay() (Sunday = 0)", () => {
  // 2026-11-29 is a Sunday; sweep the whole week against the real locale.
  const sunday = new Date(2026, 10, 29);
  assert.equal(sunday.getDay(), 0);
  for (let i = 0; i < 7; i++) {
    const d = new Date(2026, 10, 29 + i);
    const short = d.toLocaleDateString("en-US", { weekday: "short" });
    assert.equal(FOCUS_WEEKDAY_LABELS_EN[d.getDay()], short);
    assert.equal(HABIT_WEEKDAY_LETTERS_EN[d.getDay()], short.slice(0, 2));
  }
  assert.equal(HABIT_WEEKDAY_LETTERS_EN.length, 7);
  assert.equal(HABIT_WEEKDAY_LETTERS_AR.length, 7);
  assert.equal(FOCUS_WEEKDAY_LABELS_EN.length, 7);
  assert.equal(FOCUS_WEEKDAY_LABELS_AR.length, 7);
  // Spot-check the AR arrays against the same getDay() indexing.
  assert.equal(HABIT_WEEKDAY_LETTERS_AR[0], "أح");
  assert.equal(HABIT_WEEKDAY_LETTERS_AR[6], "سب");
  assert.equal(FOCUS_WEEKDAY_LABELS_AR[0], "أحد");
  assert.equal(FOCUS_WEEKDAY_LABELS_AR[6], "سبت");
});

test("unknown duration option ids fall back to the EN label and desc", () => {
  // HabitEditorModal renders isAr ? (DURATION_OPTION_AR[opt.id]?.label || opt.label) : opt.label.
  // An id outside forever/custom must not throw and must show the EN text.
  assert.deepEqual(Object.keys(DURATION_OPTION_AR).sort(), ["custom", "forever"]);
  const opt = { id: "bogus", label: "Forever", desc: "No end date" };
  assert.equal(DURATION_OPTION_AR[opt.id]?.label || opt.label, "Forever");
  assert.equal(DURATION_OPTION_AR[opt.id]?.desc || opt.desc, "No end date");
});

test("task estimate chip EN text is byte-identical to the old JSX form", () => {
  // TaskListView/TaskCalendarView EN branch moved from JSX text `{v}m` to the
  // template `${v}m` inside the isRTL ternary. Both must render the same text.
  for (const v of [25, 30, 12.5, 90, 1]) {
    const before = renderToStaticMarkup(React.createElement("span", null, v, "m"));
    const after = renderToStaticMarkup(React.createElement("span", null, `${v}m`));
    assert.equal(after, before);
  }
});

test("habit week strip stays Saturday-first with the localized arrays", () => {
  // Same construction as HabitsView.getWeekDays: default week start is Saturday.
  const today = new Date(2026, 11, 2); // any day works; the start-of-week math pins day 1
  const ws = weekStartFromSetting(undefined);
  assert.equal(ws, 6);
  const first = new Date(today);
  first.setDate(today.getDate() - weekColumn(today.getDay(), ws));
  const en = [];
  const ar = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(first);
    d.setDate(first.getDate() + i);
    en.push(HABIT_WEEKDAY_LETTERS_EN[d.getDay()]);
    ar.push(HABIT_WEEKDAY_LETTERS_AR[d.getDay()]);
  }
  assert.deepEqual(en, ["Sa", "Su", "Mo", "Tu", "We", "Th", "Fr"]);
  assert.deepEqual(ar, ["سب", "أح", "اث", "ثل", "أر", "خم", "جم"]);
});
