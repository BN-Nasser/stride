import { clampTargetDays } from "@stride/shared";

/** Patch builder for the days-per-week stepper, the only habit field the web editor writes.
 *  targetDays is clamped 1-7 exactly like the desktop writer; nothing else is patched, so
 *  reminder keys, measured target/unit and any unknown keys survive the update untouched. */
export function buildTargetDaysPatch(days: unknown): { targetDays: number } {
  return { targetDays: clampTargetDays(days) };
}
