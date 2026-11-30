// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test";
import assert from "node:assert/strict";
import { formatLink, parseLink, searchKey, searchTargets, findLinkTrigger, applyLinkPick, extractLinks, backlinksTo, resolveLink } from "../../packages/shared/src/utils/links.ts";
import { taskToNote, noteToTask, parseCheckLines } from "../../packages/shared/src/utils/convert.ts";
import { parseDeepLink } from "../../packages/shared/src/utils/deeplink.ts";
import { buildIcs, foldLine, escapeText } from "../../packages/shared/src/utils/ics.ts";
import { upsertEntry, getEntry, currentStreak, searchEntries, entriesForMonth, dayDigest, shiftDay, isDay } from "../../packages/shared/src/utils/journal.ts";

test("links: format and parse", () => {
  assert.equal(formatLink("task", "t_1"), "stride://task/t_1");
  assert.deepEqual(parseLink("stride://note/abc-9"), { kind: "note", id: "abc-9" });
  assert.equal(parseLink("stride://bogus/1"), null);
  assert.equal(parseLink("stride://task/a b"), null);
  assert.equal(parseLink("https://x/task/1"), null);
  assert.throws(() => formatLink("task", "bad id"));
});

test("links: Arabic search key and ranking", () => {
  assert.equal(searchKey("أَحْمَد"), searchKey("احمد"));
  assert.equal(searchKey("مدرسة"), searchKey("مدرسه"));
  const items = [
    { kind: "note" as const, id: "1", title: "Project ideas" },
    { kind: "task" as const, id: "2", title: "Idea board" },
    { kind: "course" as const, id: "3", title: "Ideas" },
    { kind: "note" as const, id: "4", title: "Unrelated" },
  ];
  const r = searchTargets("idea", items).map((x) => x.id);
  assert.deepEqual(r, ["2", "3", "1"]); // prefix (2), prefix (3: "ideas" startsWith idea), word-prefix... order by rank then input order
});

test("links: trigger, pick and extract", () => {
  assert.deepEqual(findLinkTrigger("see [[pro", 9), { start: 4, query: "pro" });
  assert.equal(findLinkTrigger("see [[pro]] x", 13), null);
  assert.equal(findLinkTrigger("plain", 5), null);
  const t = findLinkTrigger("see [[pro", 9)!;
  const res = applyLinkPick("see [[pro", t, 9, { kind: "note", id: "n1", title: "Project [x]|plan" });
  assert.equal(res.text, "see [[Project  x  plan|stride://note/n1]]");
  const spans = extractLinks("a [[T|stride://task/t1]] b [[bad|stride://nope/1]] c [[N|stride://note/n2]]");
  assert.equal(spans.length, 2);
  assert.equal(spans[1].link.id, "n2");
});

test("links: backlinks and resolve", () => {
  const texts = [
    { kind: "note" as const, id: "n1", text: "x [[T|stride://task/t1]]" },
    { kind: "task" as const, id: "t1", text: "[[T|stride://task/t1]]" },
    { kind: "note" as const, id: "n2", text: "nothing" },
  ];
  assert.deepEqual(backlinksTo({ kind: "task", id: "t1" }, texts), [{ kind: "note", id: "n1" }]);
  const idx = new Map([["task:t1", "New title"]]);
  assert.deepEqual(resolveLink({ kind: "task", id: "t1" }, "Old", idx), { title: "New title", missing: false });
  assert.deepEqual(resolveLink({ kind: "task", id: "gone" }, "Old", idx), { title: "Old", missing: true });
});

const ctx = () => { let n = 0; return { newId: () => `id${++n}`, now: () => 1000 }; };

test("convert: task to note keeps subtasks as check lines", () => {
  const task: any = { id: "t", title: "Plan", priority: "high", tags: ["work"], note: "Body", dueDate: "2026-12-01", dueTime: "09:00", done: false,
    subtasks: [{ id: "a", title: "One", done: true, subtasks: [{ id: "b", title: "Inner", done: false, subtasks: [] }] }, { id: "c", title: "Two", done: false, subtasks: [] }] };
  const n = taskToNote(task, ctx());
  assert.equal(n.title, "Plan");
  assert.equal(n.body, "Body\n\n- [x] One\n  - [ ] Inner\n- [ ] Two\n\nDue: 2026-12-01 09:00\n#work");
  assert.equal(n.createdAt, 1000);
});

test("convert: note to task round trip", () => {
  const task: any = { id: "t", title: "Plan", priority: "high", tags: [], note: "Body", done: false,
    subtasks: [{ id: "a", title: "One", done: true, subtasks: [{ id: "b", title: "Inner", done: false, subtasks: [] }] }, { id: "c", title: "Two", done: false, subtasks: [] }] };
  const note = taskToNote(task, ctx());
  const back = noteToTask(note, ctx());
  assert.equal(back.title, "Plan");
  assert.equal(back.note, "Body");
  assert.equal(back.subtasks.length, 2);
  assert.equal(back.subtasks[0].done, true);
  assert.equal(back.subtasks[0].subtasks[0].title, "Inner");
  assert.equal(back.done, false);
});

test("convert: note without title uses first line, empty check items are dropped", () => {
  const r = noteToTask({ id: "n", body: "First line\n- [ ] \n- [ ] real" } as any, ctx());
  assert.equal(r.title, "First line");
  assert.equal(r.subtasks.length, 1);
  assert.equal(parseCheckLines("", () => "x").subtasks.length, 0);
});

test("deep links: add, search, open, rejects", () => {
  const a = parseDeepLink("stride://add?title=Buy%20milk&due=2026-12-01&time=09:30&priority=HIGH&tags=%23home,errand");
  assert.deepEqual(a, { type: "add", title: "Buy milk", due: "2026-12-01", time: "09:30", priority: "high", tags: ["home", "errand"] });
  assert.equal((parseDeepLink("stride://add?title=x&due=2026-02-30") as any).due, undefined);
  assert.equal((parseDeepLink("stride://add?title=x&time=25:00") as any).time, undefined);
  assert.equal(parseDeepLink("stride://add?due=2026-12-01"), null);
  assert.deepEqual(parseDeepLink("stride://search?q=ملاحظات"), { type: "search", q: "ملاحظات" });
  assert.deepEqual(parseDeepLink("stride://course/c9"), { type: "open", link: { kind: "course", id: "c9" } });
  assert.equal(parseDeepLink("javascript:alert(1)"), null);
  assert.equal(parseDeepLink("stride://delete?all=1"), null);
  assert.equal((parseDeepLink("stride://add?title=a%0Ab") as any).title, "a b");
});

test("ics: escape, fold, structure", () => {
  assert.equal(escapeText("a,b;c\\d\nz"), "a\\,b\\;c\\\\d\\nz");
  const long = "X".repeat(200);
  const f = foldLine("SUMMARY:" + long);
  f.split("\r\n").forEach((l, i) => assert.ok(new TextEncoder().encode(l).length <= 75, `line ${i}`));
  assert.equal(f.replace(/\r\n /g, ""), "SUMMARY:" + long);
  const ar = foldLine("SUMMARY:" + "مرحبا".repeat(30));
  assert.equal(ar.replace(/\r\n /g, ""), "SUMMARY:" + "مرحبا".repeat(30));
  ar.split("\r\n").forEach((l) => assert.ok(new TextEncoder().encode(l).length <= 75));
});

test("ics: all-day, timed, repeat, done skipped", () => {
  const now = Date.UTC(2026, 10, 29, 12, 0, 0);
  const tasks: any[] = [
    { id: "t1", title: "All day", dueDate: "2026-12-31", tags: ["a", "b"], repeat: "weekly", done: false, subtasks: [], priority: "low" },
    { id: "t2", title: "Timed, with comma", dueDate: "2026-12-01", dueTime: "23:30", estimateMin: 45, note: "line1\nline2", done: false, subtasks: [], priority: "low" },
    { id: "t3", title: "Done", dueDate: "2026-12-01", done: true, subtasks: [], priority: "low" },
    { id: "t4", title: "No date", done: false, subtasks: [], priority: "low" },
  ];
  const s = buildIcs(tasks, { now, calendarName: "Stride" });
  assert.ok(s.startsWith("BEGIN:VCALENDAR\r\n") && s.endsWith("END:VCALENDAR\r\n"));
  assert.ok(s.includes("DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101"));
  assert.ok(s.includes("RRULE:FREQ=WEEKLY"));
  assert.ok(s.includes("CATEGORIES:a,b"));
  assert.ok(s.includes("DTSTART:20261201T233000\r\nDTEND:20261202T001500"));
  assert.ok(s.includes("SUMMARY:Timed\\, with comma"));
  assert.ok(s.includes("DESCRIPTION:line1\\nline2"));
  assert.ok(!s.includes("t3@") && !s.includes("t4@"));
  assert.ok(s.includes("DTSTAMP:20261129T120000Z"));
  assert.equal((s.match(/BEGIN:VEVENT/g) || []).length, 2);
  assert.ok(buildIcs(tasks, { now, includeDone: true }).includes("t3@stride.local"));
});

test("journal: upsert, remove blank, streak, search, digest", () => {
  let e = upsertEntry([], "2026-11-29", { text: "Good day", mood: 4 }, 10);
  e = upsertEntry(e, "2026-11-28", { text: "ok" }, 11);
  e = upsertEntry(e, "2026-11-26", { text: "gap" }, 12);
  assert.equal(e.length, 3);
  assert.equal(e[0].date, "2026-11-29");
  assert.equal(currentStreak(e, "2026-11-29"), 2);
  assert.equal(currentStreak(e, "2026-11-30"), 2); // today still empty: counts through yesterday
  assert.equal(currentStreak(e, "2026-12-05"), 0);
  const upd = upsertEntry(e, "2026-11-29", { text: "Better" }, 99);
  assert.equal(getEntry(upd, "2026-11-29")!.createdAt, 10);
  assert.equal(getEntry(upd, "2026-11-29")!.updatedAt, 99);
  assert.equal(getEntry(upd, "2026-11-29")!.mood, 4);
  const cleared = upsertEntry(upd, "2026-11-29", { text: "  ", mood: null }, 100);
  assert.equal(getEntry(cleared, "2026-11-29"), undefined);
  assert.equal(searchEntries(e, "good").length, 1);
  assert.equal(entriesForMonth(e, "2026-11").length, 3);
  assert.throws(() => upsertEntry([], "2026-13-01", { text: "x" }, 1));
  assert.equal(shiftDay("2026-12-01", -1), "2026-11-30");
  assert.ok(isDay("2024-02-29") && !isDay("2026-02-29"));
  const dg = dayDigest("2026-11-29", {
    tasks: [{ id: "a", title: "A", done: true, completedOn: "2026-11-29" }, { id: "b", title: "B", done: false, dueDate: "2026-11-29" }, { id: "c", title: "C", done: true, completedOn: "2026-11-28" }],
    habitDays: { h1: { "2026-11-29": true }, h2: { "2026-11-29": false } },
    notes: [{ id: "n", title: "N", updatedAt: 5 }, { id: "m", updatedAt: 6 }],
    dayOfMs: (ms) => (ms === 5 ? "2026-11-29" : "2026-11-01"),
  });
  assert.deepEqual(dg, { completed: [{ id: "a", title: "A" }], due: [{ id: "b", title: "B" }], habitsDone: ["h1"], notesTouched: [{ id: "n", title: "N" }] });
});
