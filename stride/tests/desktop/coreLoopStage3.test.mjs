// Core loop (Tasks/Habits/Focus) trust checks: folderless tasks stay visible,
// archived habits leave Today/Focus, manual drag order is a real sort, and
// the Tasks view switcher is labelled in English and Arabic.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import React from "react";
const desktopRequire = createRequire(new URL("../../apps/desktop/package.json", import.meta.url));
const { renderToStaticMarkup } = desktopRequire("react-dom/server");
const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const cs = { card: "#111", surface: "#181818", bg: "#0a0a0a", border: "#333", text: "#eee", muted: "#999" };

test("archived habits leave the Today rail and its count", async () => {
  const { QuickPanel } = await import("../../apps/desktop/src/components/QuickPanel.jsx");
  const html = renderToStaticMarkup(React.createElement(QuickPanel, {
    cs, accent: "#3b82f6", lang: "en", tasks: [], t: {},
    habitDefs: [
      { id: "h1", nameEn: "Water" },
      { id: "h2", nameEn: "Old habit", archived: true },
    ],
    todayH: {}, pomodoroCore: { todayPomo: 0, todayFocusSecs: 0 },
    visibleCoursesForFolder: [], progress: {},
  }));
  assert.match(html, /Water/);
  assert.doesNotMatch(html, /Old habit/);
  assert.match(html, /0 \/ 1/);
});

test("tasks view switcher is labelled, Arabic included", async () => {
  const { default: TaskToolbar } = await import("../../apps/desktop/src/components/TaskBoard/TaskToolbar.jsx");
  const base = {
    search: "", setSearch: () => {}, t: { list: "List", calendar: "Calendar", taskSearch: "Search", all: "All", todayOnly: "Today", dailyTasks: "Daily" },
    bg: cs, viewMode: "list", setViewMode: () => {}, uiMode: "simple", setUiMode: () => {},
    requestNotificationPermission: () => {}, accent: "#3b82f6", iconBtnBase: {},
    smartFilter: "all", setSmartFilter: () => {}, pillStyle: () => ({}),
    smartCounts: { all: 2, today: 1, daily_focus: 1 },
  };
  const en = renderToStaticMarkup(React.createElement(TaskToolbar, { ...base, isRTL: false }));
  for (const label of ["List", "Calendar", "Kanban", "Timeline", "Matrix"]) assert.match(en, new RegExp(label), label);
  assert.match(en, /aria-pressed="true"/);
  const ar = renderToStaticMarkup(React.createElement(TaskToolbar, { ...base, isRTL: true }));
  for (const label of ["لوحة", "خط زمني", "مصفوفة"]) assert.match(ar, new RegExp(label), label);
  assert.doesNotMatch(ar, /Kanban|Timeline/);
});

test("folderless tasks count as root tasks everywhere", () => {
  const filters = read("../../apps/desktop/src/hooks/useTaskFilters.js");
  assert.match(filters, /folderScopeSet\.has\(task\.folderId \|\| "my_life"\)/);
  const state = read("../../apps/desktop/src/hooks/useAppState.js");
  assert.equal((state.match(/activeFolderScope\.has\(task\.folderId \|\| ROOT_MY_LIFE_ID\)/g) || []).length, 3);
});

test("manual order is a persisted sort and dragging switches to it", () => {
  const board = read("../../apps/desktop/src/components/TaskBoard.jsx");
  assert.match(board, /manual: "order"/);
  assert.match(board, /order: "manual"/);
  assert.match(board, /if \(sortBy !== "manual"\) setSortBy\("manual"\)/);
  const filters = read("../../apps/desktop/src/hooks/useTaskFilters.js");
  assert.match(filters, /sortBy === "manual"/);
  const toolbar = read("../../apps/desktop/src/components/TaskBoard/TaskToolbar.jsx");
  assert.match(toolbar, /value="manual"/);
});

test("habit names fall back to the plain name field", () => {
  const state = read("../../apps/desktop/src/hooks/useAppState.js");
  assert.match(state, /h\.nameEn \|\| h\.nameAr \|\| h\.name/);
  const pomo = read("../../apps/desktop/src/features/pomodoro/Pomodoro.jsx");
  assert.match(pomo, /!h\.archived/);
  assert.match(pomo, /HABITS\.slice\(0, 8\)/);
});
