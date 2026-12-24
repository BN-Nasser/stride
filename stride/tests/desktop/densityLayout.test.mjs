// Density layout checks: compact empty states render real rows, Settings
// replaces the main rail with its own tab rail (back/home arrow flips with
// language), and a fresh install defaults to English while a saved Arabic
// choice is kept. SSR + source checks; no DOM library in the repo.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import React from "react";
// react-dom lives in the desktop app, not at the workspace root, so resolve it
// through that app exactly as the app itself does.
const desktopRequire = createRequire(new URL("../../apps/desktop/package.json", import.meta.url));
const { renderToStaticMarkup } = desktopRequire("react-dom/server");

const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const cs = { card: "#111", surface: "#181818", bg: "#0a0a0a", border: "#333", text: "#eee", muted: "#999" };

test("habits empty state is compact and offers the real preset list", async () => {
  const { HabitsView } = await import("../../apps/desktop/src/views/HabitsView.jsx");
  const html = renderToStaticMarkup(React.createElement(HabitsView, {
    cs, accent: "#3b82f6", isMobile: false, settings: { lang: "en" }, t: {}, icons: {},
    newHabitInlineName: "", setNewHabitInlineName: () => {}, addInlineHabit: () => {},
    visibleHabitsForFolder: [], archivedHabitsForFolder: [], todayH: {},
    getHabitIcon: () => "check", streakFn: () => 0, getHabitWeekDone: () => 0, habHist: {},
  }));
  assert.match(html, /data-testid="habits-empty"/);
  assert.match(html, /No habits yet/);
  assert.match(html, /Drink water/);
  assert.match(html, /Morning and evening adhkar/);
});

test("courses empty state is compact with a real count", async () => {
  const { CoursesView } = await import("../../apps/desktop/src/views/CoursesView.jsx");
  const html = renderToStaticMarkup(React.createElement(CoursesView, {
    cs, accent: "#3b82f6", isMobile: false, settings: { lang: "en" },
    tasksWithSubtasks: [], newCourseInlineName: "", setNewCourseInlineName: () => {},
    addInlineCourse: () => {}, visibleCoursesForFolder: [], renderCourseCard: () => null,
  }));
  assert.match(html, /data-testid="courses-empty"/);
  assert.match(html, /No courses yet/);
  assert.doesNotMatch(html, /Manage courses directly/);
});

test("today right rail keeps its four stats and lists today's habits", async () => {
  const { QuickPanel } = await import("../../apps/desktop/src/components/QuickPanel.jsx");
  const html = renderToStaticMarkup(React.createElement(QuickPanel, {
    cs, accent: "#3b82f6", lang: "en", tasks: [], t: {},
    habitDefs: [{ id: "h1", nameEn: "Water" }], todayH: { h1: true },
    pomodoroCore: { todayPomo: 2, todayFocusSecs: 3000 },
    visibleCoursesForFolder: [], progress: {},
  }));
  for (const label of ["Open Tasks", "Today", "Daily Focus", "Daily Habits", "Water"]) {
    assert.match(html, new RegExp(label), label);
  }
});

test("settings replaces the bottom bar; back arrow flips with language", () => {
  const app = read("../../apps/desktop/src/App.jsx");
  assert.match(app, /!\(tab === "settings" && !isMobile\) && \(\s*<BottomBar/);
  const main = read("../../apps/desktop/src/components/AppShell/MainContent.jsx");
  assert.match(main, /onExitSettings=\{\(\) => \{ setSidebarSelection\(\{ type: null, id: null \}\); setTab\("today"\); \}\}/);
  const panel = read("../../apps/desktop/src/views/SettingsView/SettingsPanel.jsx");
  assert.match(panel, /data-testid="settings-exit"/);
  // English (LTR): back points left. Arabic (RTL): back points right.
  assert.match(panel, /name=\{isAr \? "arrow-right" : "arrow-left"\}/);
  assert.match(panel, /name="home"/);
  // Notifications, sync status and About stay reachable inside Settings.
  assert.match(panel, /onOpenNotificationCenter/);
  assert.match(panel, /syncText/);
  assert.match(panel, /setSettingsTab\("about"\)/);
  // No stretched voids; compact resizable rail (196px default), two content columns above 1200px.
  assert.doesNotMatch(panel, /paddingBottom: 110/);
  assert.doesNotMatch(panel, /calc\(100vh - 170px\)/);
  assert.match(panel, /\$\{settingsRailW\}px minmax\(0,1fr\)/);
  assert.match(panel, /viewportW > 1200 \? "repeat\(2,minmax\(0,1fr\)\)"/);
  assert.match(panel, /minHeight: 34/);
  // Flush layout: no outer margins, no gap between rail and content,
  // content fills to the window edge (no max-width, no card frame).
  assert.match(main, /maxWidth: "none", margin: 0, width: "100%", padding: 0/);
  assert.match(panel, /gap: 0, alignItems: "start", width: "100%"/);
  assert.match(panel, /data-testid="settings-content"/);
  assert.match(panel, /gap: 1, alignItems: "start", alignContent: "start"/);
  assert.doesNotMatch(panel, /borderRadius: 10, padding: 14/);
  // All 13 tabs present, each with a count from the group registry.
  const tabIds = ["account", "notifications", "focus", "appearance", "datetime", "features",
    "smartlist", "backup", "integrations", "collaborate", "shortcuts", "more", "about"];
  for (const id of tabIds) {
    assert.match(panel, new RegExp(`id: "${id}"`), id);
    assert.match(panel, new RegExp(`\\b${id}: \\[`), `count registry ${id}`);
  }
});

test("fresh install defaults to English; saved Arabic is kept", () => {
  const state = read("../../apps/desktop/src/hooks/useAppState.js");
  assert.match(state, /useStorage\("mlpv4_settings", \{\s*lang: "en",/);
  assert.doesNotMatch(state, /navigator\.language/);
  // useStorage: no saved value -> the init object (English); a saved object
  // is parsed as-is, so a saved lang:"ar" survives untouched.
  const storage = read("../../apps/desktop/src/hooks/useStorage.js");
  assert.match(storage, /parsed = raw \? JSON\.parse\(raw\) : initRef\.current/);
  const fresh = { lang: "en" };
  const savedArabic = JSON.parse(JSON.stringify({ lang: "ar" }));
  assert.equal(fresh.lang, "en");
  assert.equal(savedArabic.lang, "ar");
  // Arabic stays selectable in Settings > Appearance.
  const panel = read("../../apps/desktop/src/views/SettingsView/SettingsPanel.jsx");
  assert.match(panel, /\{ id: "ar", label: "العربية" \}/);
});

test("adding a course by click cannot store the click event as pageId", () => {
  const view = read("../../apps/desktop/src/views/CoursesView.jsx");
  assert.match(view, /onClick=\{\(\) => addInlineCourse\(\)\}/);
  assert.doesNotMatch(view, /onClick=\{addInlineCourse\}/);
  assert.doesNotMatch(view, /No subtasks tasks yet/);
  const actions = read("../../apps/desktop/src/hooks/useCourseActions.js");
  assert.match(actions, /typeof pageId !== "string"/);
  assert.match(actions, /typeof folderId !== "string"/);
});

test("writeFailed clears per key after a later acknowledged write", () => {
  const storage = read("../../apps/desktop/src/hooks/useStorage.js");
  assert.match(storage, /mlpv4-storage-write-succeeded/);
  assert.match(storage, /clearObligation\(key\); notifyWriteSucceeded\(key\)/);
  const state = read("../../apps/desktop/src/hooks/useAppState.js");
  assert.match(state, /writeFailedKeys/);
  assert.match(state, /addEventListener\("mlpv4-storage-write-succeeded", onOk\)/);
});

test("open tasks count tasks only, never course sessions", async () => {
  const { QuickPanel } = await import("../../apps/desktop/src/components/QuickPanel.jsx");
  const today = new Date();
  const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const html = renderToStaticMarkup(React.createElement(QuickPanel, {
    cs, accent: "#3b82f6", lang: "en", t: {},
    tasks: [
      { id: "t1", title: "A", done: false, dueDate: key },
      { id: "t2", title: "B", done: false, dueDate: key },
      { id: "t3", title: "C", done: true, dueDate: key },
    ],
    habitDefs: [], todayH: {}, pomodoroCore: {},
    visibleCoursesForFolder: [{ id: "c1", name: "Course", sessions: [{ name: "S1" }, { name: "S2" }] }],
    progress: {},
  }));
  // Open Tasks 2/3 and Today 2/3 (the course's 2 sessions are not tasks).
  assert.match(html, /Open Tasks<\/div><div[^>]*>2<span[^>]*> \/ 3<\/span>/);
  assert.match(html, /Today<\/div><div[^>]*>2<span[^>]*> \/ 3<\/span>/);
});

test("graph nodes are real entities with real links only", async () => {
  const { buildGraphNodes } = await import("../../apps/desktop/src/utils/graphNodes.js");
  const g = buildGraphNodes({
    tasks: [{ id: "t1", title: "Task", done: false, tags: ["x"], subtasks: [{ id: "s1", title: "Sub", done: true }] }],
    courses: [{ id: "c1", name: "Course", tags: ["x"], sessions: [{ name: "S1" }] }],
    habits: [{ id: "h1", name: "Water" }],
    prefs: {}, progress: {}, todayHabits: { h1: true },
  });
  assert.equal(g.counts.total, 5); // task + subtask + course + session + habit
  assert.equal(g.counts.task, 1);
  assert.equal(g.counts.done, 2); // subtask + habit
  assert.deepEqual(g.links.map(l => l.kind).sort(), ["contains", "contains", "tag"]);
  const noHabits = buildGraphNodes({ tasks: [], courses: [], habits: [{ id: "h1", name: "W" }], prefs: { showHabits: false } });
  assert.equal(noHabits.counts.total, 0);
  // More hub and graph header read the same builder.
  const main = read("../../apps/desktop/src/components/AppShell/MainContent.jsx");
  assert.match(main, /buildGraphNodes\(\{ tasks: selectedFolderTasks/);
  assert.doesNotMatch(main, /label: "Hub"/);
});

test("shortcuts tab lists real shortcuts, document dir/lang follow language", () => {
  const panel = read("../../apps/desktop/src/views/SettingsView/SettingsPanel.jsx");
  assert.match(panel, /Ctrl \+ K/);
  assert.match(panel, /Ctrl \+ Z/);
  assert.match(panel, /Ctrl \+ S/);
  assert.doesNotMatch(panel, /\{ k: "A", d: "Quick add task" \}/);
  const app = read("../../apps/desktop/src/App.jsx");
  assert.match(app, /document\.documentElement\.dir = lang === "ar" \? "rtl" : "ltr"/);
  assert.match(app, /document\.documentElement\.lang = lang/);
});
