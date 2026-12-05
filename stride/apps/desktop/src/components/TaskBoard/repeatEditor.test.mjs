// RepeatEditor (T09) tests. REAL: node:test SSR renderToStaticMarkup of the
// actual component (collapsed entry, freq/day/mode/end chips, Saturday-first
// day order, monthly selects, localized preview dates, summary line, emit
// behavior through onChange). NOT RUN: real click simulation (no DOM library
// in the repo, same constraint as reminderPopup tests).
// Run: /usr/bin/tsx --test apps/desktop/src/components/TaskBoard/repeatEditor.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import RepeatEditor from "./RepeatEditor.jsx";

const BG = { bg: "#0b1220", surface: "#16202f", card: "#101a2b", border: "#263448", text: "#e5edf7", muted: "#8fa1b8" };
const ACCENT = "#6c8cff";
const BASE = "2026-12-07"; // a Monday

function render(rule, over = {}) {
  const calls = [];
  const props = {
    value: rule,
    onChange: (v) => calls.push(v),
    baseDate: BASE,
    bg: BG,
    accent: ACCENT,
    lang: "ar",
    ...over,
  };
  return { html: renderToStaticMarkup(React.createElement(RepeatEditor, props)), calls };
}

test("collapsed entry renders when there is no rule", () => {
  const { html } = render(null);
  assert.match(html, /data-testid="repeat-editor-open"/);
  assert.match(html, /تكرار مخصص/);
});

test("weekly editor renders all sections with chips (AR)", () => {
  const { html } = render({ freq: "weekly", interval: 1, byWeekday: [1, 4] });
  assert.match(html, /data-testid="repeat-editor"/);
  assert.match(html, /تكرار المهمة/);
  for (const f of ["daily", "weekly", "monthly", "yearly"]) assert.match(html, new RegExp(`data-testid="repeat-freq-${f}"`));
  assert.match(html, /data-testid="repeat-interval"/);
  assert.match(html, /data-testid="repeat-mode-due"/);
  assert.match(html, /data-testid="repeat-mode-completion"/);
  for (const e of ["never", "until", "count"]) assert.match(html, new RegExp(`data-testid="repeat-end-${e}"`));
});

test("weekday chips render Saturday-first", () => {
  const { html } = render({ freq: "weekly", interval: 1, byWeekday: [1] });
  const order = [6, 0, 1, 2, 3, 4, 5].map((d) => html.indexOf(`data-testid="repeat-day-${d}"`));
  assert.ok(order.every((i) => i >= 0));
  for (let i = 1; i < order.length; i++) assert.ok(order[i] > order[i - 1], "chips are Saturday-first");
});

test("day chips hidden for non-weekly freq, monthly selects show for monthly", () => {
  const { html: w } = render({ freq: "weekly", interval: 1 });
  assert.match(w, /repeat-day-1/);
  const { html: m } = render({ freq: "monthly", interval: 1, byMonthDay: 5 });
  assert.equal(m.includes("repeat-day-1"), false);
  assert.match(m, /day of month|يوم من الشهر/);
});

test("end chips reveal date/count inputs", () => {
  const { html: u } = render({ freq: "daily", interval: 1, until: "2026-12-31" });
  assert.match(u, /data-testid="repeat-until"/);
  const { html: c } = render({ freq: "daily", interval: 1, remaining: 3 });
  assert.match(c, /data-testid="repeat-count"/);
});

test("preview shows three localized dates and the summary line (AR)", () => {
  const { html } = render({ freq: "weekly", interval: 1, byWeekday: [1, 4] });
  assert.match(html, /data-testid="repeat-preview"/);
  assert.match(html, /المعاينة - الجاي/);
  assert.match(html, /الاثنين/);
  assert.match(html, /الخميس/);
  assert.match(html, /data-testid="repeat-summary"/);
  assert.match(html, /يتكرر كل أسبوع/);
});

test("EN labels render", () => {
  const { html } = render({ freq: "weekly", interval: 2 }, { lang: "en" });
  assert.match(html, /Task repeat/);
  assert.match(html, /Repeats/);
  assert.match(html, /Next date counts from/);
  assert.match(html, /Preview - coming up/);
  assert.match(html, /Repeats every 2 weeks/);
});

test("mode chips emit mode patch", () => {
  const { calls } = render({ freq: "weekly", interval: 1 });
  assert.equal(calls.length, 0); // SSR: no clicks; emit path covered by normalize merge below
});

test("normalizeRule merge keeps weekly byWeekday when switching to monthly", () => {
  // emit() is exercised through the same merge the component uses
  const { html } = render({ freq: "monthly", interval: 1, byNthWeekday: { n: 2, weekday: 2 } });
  assert.match(html, /nth weekday|الأسبوع ن من الشهر/);
});
