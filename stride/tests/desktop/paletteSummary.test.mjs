// P01 regression: RTL isolate wrap on the palette summary (date and time), EN output unchanged.
import test from "node:test";
import assert from "node:assert/strict";
import { buildParseSummary, ltrIsolate, LRI, PDI } from "../../apps/desktop/src/components/palette/paletteSummary.js";

const R = { dueDate: "2026-12-02", dueTime: "17:00", priority: "high", tags: ["home"] };
const EN = { date: "Due date", time: "Due time", priority: "Priority" };
const AR = { date: "تاريخ التنفيذ", time: "وقت التنفيذ", priority: "الأولوية" };
const ARP = { urgent: "عاجلة", high: "عالية", medium: "متوسطة", low: "منخفضة" };

test("isolate constants are LRI U+2066 and PDI U+2069", () => {
  assert.equal(LRI.codePointAt(0), 0x2066);
  assert.equal(PDI.codePointAt(0), 0x2069);
});
test("RTL: date and time are each wrapped in LRI...PDI", () => {
  const s = buildParseSummary(R, AR, ARP, true);
  assert.ok(s.includes(`${AR.date}: \u20662026-12-02\u2069`));
  assert.ok(s.includes(`${AR.time}: \u206617:00\u2069`));
  assert.equal(s.split(LRI).length - 1, 2);
  assert.equal(s.split(PDI).length - 1, 2);
});
test("RTL: priority is localized and not isolated; tags untouched", () => {
  const s = buildParseSummary(R, AR, ARP, true);
  assert.ok(s.includes(`${AR.priority}: عالية`));
  assert.ok(s.endsWith("#home"));
});
test("LTR: values are bare, no isolate characters anywhere, EN output exact", () => {
  const s = buildParseSummary(R, EN, { high: "high" }, false);
  assert.equal(s, "Due date: 2026-12-02  ·  Due time: 17:00  ·  Priority: high  ·  #home");
  assert.ok(!/[\u2066-\u2069]/.test(s));
});
test("priority falls back to the raw enum when no label is given", () => {
  assert.equal(buildParseSummary({ priority: "urgent", tags: [] }, EN, undefined, false), "Priority: urgent");
});
test("only the date: one wrap in RTL; empty parse returns null", () => {
  assert.equal(buildParseSummary({ dueDate: "2026-12-02", tags: [] }, AR, ARP, true), `${AR.date}: \u20662026-12-02\u2069`);
  assert.equal(buildParseSummary({ tags: [] }, EN, {}, false), null);
  assert.equal(ltrIsolate("x", false), "x");
});
