// Stage 7b Batch 2 (T02): derives the effective quick-add fields and the
// highlight segments from a shared parseAddBar result. Pure so it is testable
// without React. Cancelling a phrase is kind-level by design (shared
// disableKind): the caller re-parses with the kind disabled and the phrase
// stays in the title, so no cancel state reaches this module.
import { highlightSegments, toTaskRepeatFields } from "@stride/shared";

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

// Builds the stored repeat fields for a new task from an optional rule:
// the legacy `repeat` string plus `repeatRule` when the rule needs it
// (shared toTaskRepeatFields; "none" when there is no rule).
export function repeatFieldsFor(rule) {
  if (!rule) return { repeat: "none" };
  return toTaskRepeatFields(rule);
}
