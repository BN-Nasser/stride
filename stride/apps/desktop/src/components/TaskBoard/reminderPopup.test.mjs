// Item 1 follow-up (touch 53, synthetic): popup coverage with no new
// dependency. REAL: react-dom/server renderToStaticMarkup of the actual
// ReminderPopup component (markup, labels, data-testids, bdi direction
// wrapping, 12h/24h body times, EN + AR) plus direct node tests of the pure
// model (labels, snooze intents incl. reminderSnoozeUntilFor delegation,
// done/focus intents). NOT RUN: real click simulation (no DOM library in the
// repo, by decision), so the snooze panel toggle is asserted only through the
// model's option list and the SSR initial state (options hidden).
// Run: /usr/bin/tsx --test apps/desktop/src/components/TaskBoard/reminderPopup.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReminderPopup from "./ReminderPopup.jsx";
import {
  codeLabelFor,
  snoozeOptionLabel,
  popupBodySegments,
  fmtBodySegment,
  popupDoneAction,
  popupFocusAction,
  popupSnoozeAction,
  SNOOZE_OPTIONS,
} from "./reminderPopupModel.js";

const BG = { bg: "#0b1220", surface: "#16202f", card: "#101a2b", border: "#263448", text: "#e5edf7", muted: "#8fa1b8" };
const ACCENT = "#6c8cff";
const ALERT = { key: "t1_2026-12-01_17:00_15m", code: "15m", taskId: "t1", title: "Submit the quarterly report", body: "2026-12-01 • 17:00 • Office" };

function render(over = {}) {
  return renderToStaticMarkup(
    React.createElement(ReminderPopup, {
      alert: ALERT, bg: BG, accent: ACCENT, isRTL: false, settings: {},
      onDone() {}, onStartFocus() {}, onSnooze() {}, onDismiss() {},
      ...over,
    })
  );
}

test("SSR markup EN: title, code label, action buttons, bdi body segments", () => {
  const html = render();
  assert.ok(html.includes('data-testid="reminder-popup"'));
  assert.ok(html.includes('data-testid="reminder-popup-title"') && html.includes("Submit the quarterly report"));
  assert.ok(html.includes('data-testid="reminder-popup-code"') && html.includes("15 min before"));
  assert.ok(html.includes('data-testid="reminder-popup-done"') && html.includes("Done"));
  assert.ok(html.includes('data-testid="reminder-popup-focus"') && html.includes("Start Focus"));
  assert.ok(html.includes('data-testid="reminder-popup-snooze"') && html.includes("Snooze"));
  assert.ok(html.includes('data-testid="reminder-popup-close"'));
  // Each body segment is direction-isolated; 12h default renders 5:00 PM.
  assert.ok(html.includes("<bdi>2026-12-01</bdi>"));
  assert.ok(html.includes("<bdi>5:00 PM</bdi>"));
  assert.ok(html.includes("<bdi>Office</bdi>"));
});

test("SSR markup EN: snooze options hidden before the toggle (initial state)", () => {
  const html = render();
  assert.ok(!html.includes("reminder-popup-snooze-opts"));
  assert.ok(!html.includes("reminder-popup-snooze-10m"));
});

test("SSR markup AR: rtl direction and Arabic labels", () => {
  const html = render({ isRTL: true });
  assert.ok(html.includes('dir="rtl"'));
  assert.ok(html.includes("تم"));
  assert.ok(html.includes("بدء التركيز"));
  assert.ok(html.includes("تأجيل"));
  assert.ok(html.includes("قبل 15 دقيقة"));
});

test("SSR honors settings.timeFormat 24h in body times", () => {
  const html = render({ settings: { timeFormat: "24h" } });
  assert.ok(html.includes("<bdi>17:00</bdi>"));
  assert.ok(!html.includes("5:00 PM"));
});

test("SSR renders nothing when alert is null", () => {
  assert.equal(render({ alert: null }), "");
});

test("model: code labels EN/AR with fallback", () => {
  assert.equal(codeLabelFor("60m", false), "1 hour before");
  assert.equal(codeLabelFor("60m", true), "قبل ساعة");
  assert.equal(codeLabelFor("nope", false), "Reminder");
  assert.equal(codeLabelFor("nope", true), "تذكير");
});

test("model: snooze option labels EN/AR and option order", () => {
  assert.deepEqual(SNOOZE_OPTIONS.map(([o]) => o), ["10m", "1h", "tomorrow9"]);
  assert.equal(snoozeOptionLabel("10m", false), "10 min");
  assert.equal(snoozeOptionLabel("1h", true), "1 ساعة");
  assert.equal(snoozeOptionLabel("tomorrow9", false), "Tomorrow 9:00");
  assert.equal(snoozeOptionLabel("tomorrow9", true), "غدًا 9:00");
  assert.equal(snoozeOptionLabel("bogus", false), null);
});

test("model: body segments split and time formatting honors 12h/24h", () => {
  assert.deepEqual(popupBodySegments("2026-12-01 • 17:00 • Office"), ["2026-12-01", "17:00", "Office"]);
  assert.equal(fmtBodySegment("17:00", {}), "5:00 PM");
  assert.equal(fmtBodySegment("17:00", { timeFormat: "24h" }), "17:00");
  assert.equal(fmtBodySegment("Office", {}), "Office");
});

test("model: done and focus intents carry the task id", () => {
  assert.deepEqual(popupDoneAction(ALERT), { type: "done", taskId: "t1" });
  assert.deepEqual(popupFocusAction(ALERT), { type: "focus", taskId: "t1" });
});

test("model: snooze intents delegate to reminderSnoozeUntilFor (10m, 1h, tomorrow9)", () => {
  const now = new Date(2026, 11, 1, 16, 50, 0).getTime(); // 2026-12-01 16:50 local
  const s10 = popupSnoozeAction(ALERT, "10m", now);
  assert.equal(s10.untilMs, now + 10 * 60000);
  const s1h = popupSnoozeAction(ALERT, "1h", now);
  assert.equal(s1h.untilMs, now + 60 * 60000);
  const st9 = popupSnoozeAction(ALERT, "tomorrow9", now);
  assert.equal(st9.untilMs, new Date(2026, 11, 2, 9, 0, 0).getTime());
  for (const s of [s10, s1h, st9]) {
    assert.equal(s.type, "snooze");
    assert.equal(s.key, ALERT.key);
    assert.equal(s.rearmKey, ALERT.key); // host clears this from the reminded set
  }
});
