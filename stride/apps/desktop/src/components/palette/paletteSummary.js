// P01: pure builder for the palette's live parse summary (date/time/priority/tags).
// Display only. In RTL the numeric date and time are wrapped in a left-to-right isolate
// (U+2066 ... U+2069) so "2026-12-02" and "17:00" keep their digit order inside an Arabic line.
export const LRI = "\u2066";
export const PDI = "\u2069";

export function ltrIsolate(s, isRTL) {
  return isRTL ? LRI + s + PDI : s;
}

/** r: a parseQuickAdd result. Returns the summary string, or null when nothing was parsed. */
export function buildParseSummary(r, parseSummaryPrefix, priorityLabels, isRTL) {
  const bits = [];
  if (r.dueDate) bits.push(`${parseSummaryPrefix.date}: ${ltrIsolate(r.dueDate, isRTL)}`);
  if (r.dueTime) bits.push(`${parseSummaryPrefix.time}: ${ltrIsolate(r.dueTime, isRTL)}`);
  if (r.priority) bits.push(`${parseSummaryPrefix.priority}: ${(priorityLabels && priorityLabels[r.priority]) || r.priority}`);
  if (r.tags && r.tags.length) bits.push(r.tags.map((x) => "#" + x).join(" "));
  return bits.length ? bits.join("  ·  ") : null;
}
