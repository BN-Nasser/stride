// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test";
import assert from "node:assert/strict";
import * as CQ from "./captureQueue";
import { textToHtml } from "./quickCapture";

const NOW = Date.UTC(2026, 10, 30, 8, 0);
const memStore = () => { let v = null; return { read: () => v, write: (s) => { v = s; }, get: () => v }; };
const mkQueue = (s) => CQ.createCaptureQueue(s, () => NOW);

test("queue: roundtrip, corrupt raw, shape filtering", () => {
  const s = memStore(); const q = mkQueue(s);
  assert.deepEqual(q.pending(), []);
  assert.equal(CQ.parseQueue("not json").length, 0);
  assert.equal(CQ.parseQueue('{"entries":[{"id":"a"},{"id":"b","html":"x"}]}').length, 1);
  assert.equal(q.enqueue({ id: "e1", html: "<p>hi</p>", target: { kind: "note-new", folderId: "notes_root" } }).ok, true);
  assert.equal(q.enqueue({ id: "e1", html: "<p>hi</p>" }).duplicate, true);
  assert.equal(q.pending().length, 1);
  assert.equal(q.ack("missing"), true); assert.equal(q.ack("e1"), true); assert.equal(q.pending().length, 0);
});
test("queue: caps and bad entries", () => {
  const s = memStore(); const q = mkQueue(s);
  assert.equal(q.enqueue({ id: "", html: "x" }).reason, "bad-id");
  assert.equal(q.enqueue({ id: "a".repeat(121), html: "x" }).reason, "bad-id");
  assert.equal(q.enqueue({ id: "big", html: "x".repeat(CQ.MAX_ENTRY_BYTES + 1) }).reason, "too-large");
  for (let i = 0; i < CQ.MAX_QUEUE_ENTRIES; i++) q.enqueue({ id: "i" + i, html: "x" });
  assert.equal(q.enqueue({ id: "overflow", html: "x" }).reason, "full");
});
test("apply: note-new creates once (ledger replay safe), note-append appends, fallback to inbox", () => {
  const s = memStore(); const q = mkQueue(s);
  const notes = []; const created = [], appended = [];
  const ops = {
    createNote: (op) => { created.push(op); notes.push({ id: op.id, title: op.title, folderId: op.folderId }); },
    appendToNote: (op) => { appended.push(op); },
    createCourse: () => {}, addCourseSubtask: () => {},
  };
  q.enqueue({ id: "c1", html: textToHtml("buy milk"), createdAt: NOW });
  const ctx = () => ({ folders: [], courses: [], notes, rules: CQ.DEFAULT_SYNC_RULES || undefined, now: NOW, applied: r && r.ledger });
  let r = CQ.applyPendingCaptures(q, { folders: [], courses: [], notes, now: NOW, applied: [] }, ops);
  assert.deepEqual(r.applied, ["c1"]); assert.equal(created.length, 1); assert.equal(q.pending().length, 0);
  assert.equal(created[0].id, "cap_c1"); assert.equal(created[0].folderId, "notes_root"); assert.equal(created[0].title, "buy milk");
  // a replayed run applies nothing new
  q.enqueue({ id: "c1", html: textToHtml("buy milk"), createdAt: NOW });
  r = CQ.applyPendingCaptures(q, { folders: [], courses: [], notes, now: NOW, applied: r.ledger }, ops);
  assert.equal(created.length, 1); assert.equal(q.pending().length, 0);
  // note-append to a missing note falls back to a new inbox note
  q.enqueue({ id: "c2", html: textToHtml("x"), target: { kind: "note-append", noteId: "ghost" }, createdAt: NOW });
  r = CQ.applyPendingCaptures(q, { folders: [], courses: [], notes, now: NOW, applied: r.ledger }, ops);
  assert.equal(created.length, 2); assert.equal(appended.length, 0);
});
test("apply: course item op and failing op stays queued", () => {
  const s = memStore(); const q = mkQueue(s);
  const courses = [{ id: "k1", name: "Math", sessions: [{ name: "S1", subs: [] }] }];
  const sub = [];
  const ops = { createNote: () => {}, appendToNote: () => { throw new Error("io"); }, createCourse: () => {}, addCourseSubtask: (op) => sub.push(op) };
  q.enqueue({ id: "a", html: textToHtml("task one"), target: { kind: "course-item", courseId: "k1", sessionIndex: 0 }, createdAt: NOW });
  q.enqueue({ id: "b", html: textToHtml("y"), target: { kind: "note-append", noteId: "n1" }, createdAt: NOW });
  const r = CQ.applyPendingCaptures(q, { folders: [], courses, notes: [{ id: "n1", title: "N", folderId: "notes_root" }], now: NOW, applied: [] }, ops);
  assert.deepEqual(sub, [{ op: "addCourseSubtask", courseId: "k1", sessionIndex: 0, title: "task one", createSession: false }]);
  assert.deepEqual(r.failed, [{ id: "b", reason: "apply" }]); assert.deepEqual(r.remaining.map((e) => e.id), ["b"]);
});
test("share intake: url+title link, text paragraphs, empty rejected", () => {
  const d = CQ.draftFromShare({ title: "T", url: "https://x.io", text: "note <here>" }, NOW);
  assert.ok(d.html.includes('<a href="https://x.io">T</a>')); assert.ok(d.html.includes("note &lt;here&gt;"));
  assert.equal(CQ.draftFromShare({}, NOW), null); assert.equal(CQ.draftFromShare({ text: "  " }, NOW), null);
  const onlyUrl = CQ.draftFromShare({ url: "https://x.io" }, NOW); assert.ok(onlyUrl.html.includes("https://x.io"));
});
