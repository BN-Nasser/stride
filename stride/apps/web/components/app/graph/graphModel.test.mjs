import assert from "node:assert/strict";
import { GRAPH_CAPS, buildNodes, groupInfo } from "./graphModel.ts";

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log("PASS " + name);
}

test("groupInfo reports shown, total and whether it was cut", () => {
  assert.deepEqual(groupInfo(5, 40), { shown: 5, total: 5, capped: false });
  assert.deepEqual(groupInfo(40, 40), { shown: 40, total: 40, capped: false });
  assert.deepEqual(groupInfo(41, 40), { shown: 40, total: 41, capped: true });
  assert.deepEqual(groupInfo(0, 10), { shown: 0, total: 0, capped: false });
});
test("buildNodes keeps order tasks, habits, courses and the old caps", () => {
  const tasks = Array.from({ length: 45 }, (_, i) => ({ id: "t" + i, title: "Task " + i }));
  const habits = Array.from({ length: 25 }, (_, i) => ({ id: "h" + i }));
  const courses = Array.from({ length: 12 }, (_, i) => ({ id: "c" + i, name: "Course " + i }));
  const nodes = buildNodes(tasks, habits, courses, (h) => "H-" + h.id);
  assert.equal(nodes.length, GRAPH_CAPS.tasks + GRAPH_CAPS.habits + GRAPH_CAPS.courses);
  assert.equal(nodes[0].group, "tasks");
  assert.equal(nodes[40].group, "habits");
  assert.equal(nodes[60].group, "courses");
  assert.equal(nodes[40].name, "H-h0");
  assert.equal(new Set(nodes.map((n) => n.id)).size, nodes.length);
});
test("names are not cut and fall back to the id", () => {
  const long = "x".repeat(80);
  const nodes = buildNodes([{ id: "t1", title: long }, { id: "t2" }], [], [{ id: "c1" }], () => "");
  assert.equal(nodes[0].name, long);
  assert.equal(nodes[1].name, "t2");
  assert.equal(nodes[2].name, "c1");
});
test("colours and sizes match the previous graph", () => {
  const n = buildNodes([{ id: "t" }], [{ id: "h" }], [{ id: "c" }], () => "h");
  assert.deepEqual(n.map((x) => [x.color, x.val]), [["#6366f1", 4], ["#10b981", 3], ["#8b5cf6", 5]]);
});
console.log(passed + " tests passed");
