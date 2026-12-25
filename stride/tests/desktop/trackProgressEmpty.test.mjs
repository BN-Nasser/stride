// Track progress bars (percentage beside the name, line under it) in the
// Tracks list, inside a track/course and its stages; and honest empty
// states: no habits / no tasks means no misleading 0% ring.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const sidebar = read("../../apps/desktop/src/layout/Sidebar/Sidebar.jsx");
const courseCard = read("../../apps/desktop/src/components/CourseCard.jsx");
const quickPanel = read("../../apps/desktop/src/components/QuickPanel.jsx");
const focusOrbit = read("../../apps/desktop/src/components/DailyFocusOrbit.jsx");
const todayView = read("../../apps/desktop/src/views/TodayView.jsx");

test("tracks list shows percentage beside the name and a bar under it", () => {
  assert.match(sidebar, /trackPct/);
  assert.match(sidebar, /role="progressbar"[^>]*aria-label=\{`\$\{f\.name\} \$\{trackPct\}%`\}/);
  // Progress counts the whole subtree, and a track with no tasks shows none.
  assert.match(sidebar, /collectFolderScopeIds/);
  assert.match(sidebar, /trackTasks\.length > 0 \? Math\.round/);
});

test("course and stage show percentage beside the name and a full-width bar", () => {
  assert.match(courseCard, /aria-label=\{`\$\{course\.name\} \$\{pct\}%`\}/);
  assert.match(courseCard, /aria-label=\{`\$\{sess\.name\} /);
  assert.doesNotMatch(courseCard, /width: "40%"/);
});

test("no habits: ring shows a dash and a clear empty label, never 0%", () => {
  assert.match(quickPanel, /totalHabits > 0 \? Math\.round\(\(doneHabits \/ totalHabits\) \* 100\) : null/);
  assert.match(quickPanel, /pct === null \? "—"/);
  assert.match(quickPanel, /No habits yet/);
  assert.match(todayView, /No habits yet/);
  assert.doesNotMatch(todayView, /\{habDone\}\/\{visibleTodayHabits\.length\}<\/span>\s*<LucideIcon/);
});

test("nothing today: focus ring shows a dash, never 0%", () => {
  assert.match(focusOrbit, /totalWeight > 0[\s\S]*?: null;/);
  assert.match(focusOrbit, /overallPct === null \? "—"/);
  assert.match(focusOrbit, /No tasks or sessions today/);
});
