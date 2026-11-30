import assert from "node:assert/strict";
import { habitLabel, priorityCounts, shortLabel } from "./statsModel.ts";

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log("PASS " + name);
}

test("priorityCounts keeps old buckets and puts unknown values in other; total equals task count", () => {
  const tasks = [{ priority: "low" }, { priority: "medium" }, {}, { priority: "" }, { priority: null }, { priority: "high" }, { priority: "urgent" }, { priority: "none" }, { priority: "Normal" }];
  const c = priorityCounts(tasks);
  assert.deepEqual(c, { low: 1, medium: 4, high: 1, urgent: 1, other: 2 });
  assert.equal(Object.values(c).reduce((a, b) => a + b, 0), tasks.length);
});
test("priorityCounts on empty list is all zero", () => {
  assert.deepEqual(priorityCounts([]), { low: 0, medium: 0, high: 0, urgent: 0, other: 0 });
});
test("habitLabel uses the Arabic name in ar, English in en, with fallbacks to id", () => {
  const h = { id: "h1", nameEn: "Read", nameAr: "قراءة", name: "Reading" };
  assert.equal(habitLabel(h, "ar"), "قراءة");
  assert.equal(habitLabel(h, "en"), "Read");
  assert.equal(habitLabel({ id: "h2", nameEn: "Walk" }, "ar"), "Walk");
  assert.equal(habitLabel({ id: "h3", nameAr: "مشي" }, "en"), "مشي");
  assert.equal(habitLabel({ id: "h4" }, "ar"), "h4");
  assert.equal(habitLabel({ id: "h5", name: "Legacy" }, "en"), "Legacy");
});
test("shortLabel cuts by characters and adds an ellipsis only when needed", () => {
  assert.equal(shortLabel("short"), "short");
  assert.equal(shortLabel("12345678901234"), "12345678901234");
  assert.equal(shortLabel("123456789012345"), "1234567890123…");
  assert.equal(Array.from(shortLabel("😀".repeat(20))).length, 14);
  assert.equal(shortLabel(""), "");
});
console.log(passed + " tests passed");
