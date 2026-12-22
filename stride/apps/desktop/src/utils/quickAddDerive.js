// Stage 7b Batch 2 (T02): derives the effective quick-add fields and the
// highlight segments from a shared parseAddBar result. Pure so it is testable
// without React. Cancelling a phrase is kind-level by design (shared
// disableKind): the caller re-parses with the kind disabled and the phrase
// stays in the title, so no cancel state reaches this module.
import { highlightSegments, toTaskRepeatFields, repeatFieldsForDate } from "@stride/shared";

// parse: AddBarParse from shared parseAddBar (or null when the gate is off or
// the input is empty). input: the raw add-bar text (for highlight offsets).
export function deriveQuickAdd(input, parse) {
  const text = typeof input === "string" ? input : "";
  if (!parse || parse.empty) {
    return { title: text.trim(), dueDate: undefined, dueTime: undefined, priority: undefined, tags: [], repeatRule: null, segments: [], matches: [], smart: false };
  }
  const segments = parse.smart ? highlightSegments(text, parse.matches || []) : [];
  return {
    title: parse.title || text.trim(),
    dueDate: parse.dueDate,
    dueTime: parse.dueTime,
    priority: parse.priority,
    tags: Array.isArray(parse.tags) ? parse.tags : [],
    repeatRule: parse.repeatRule || null,
    segments,
    matches: parse.matches || [],
    smart: Boolean(parse.smart),
  };
}

// The stored date/priority rule used by quickAddTask, kept pure for tests:
// an explicit picker choice wins over the parsed phrase; untouched, the
// parsed phrase wins over task defaults, then the fallback (today/"medium").
export function resolveQuickSave({ parsed, manual, touched, defaults, fallback }) {
  if (touched) return manual || fallback;
  return parsed || defaults || fallback;
}

// What the quick-add picker shows: the same rule minus the defaults step, so
// the displayed date/priority always matches the value that would be saved.
export function resolveQuickDisplay(parsed, manual, touched) {
  return touched ? manual : (parsed || manual);
}

// Builds the stored repeat fields for a new task from an optional rule:
// the legacy `repeat` string plus `repeatRule` when the rule needs it
// (shared toTaskRepeatFields; "none" when there is no rule).
export function repeatFieldsFor(rule) {
  if (!rule) return { repeat: "none" };
  return toTaskRepeatFields(rule);
}

// Repeat fields for a task being created on `dueDate`. A monthly choice that names no day is pinned to that date's day,
// so a task started on the 31st keeps the 31st instead of sliding to the 28th after February.
export function repeatFieldsForTask(repeat, rule, dueDate) {
  return repeatFieldsForDate(repeat, rule, dueDate);
}
