// MOH-130: the daily plan nudge. Device-local, like the other reminder prefs: the
// time he wants a nudge is a property of this machine, not of the account.
import { useStorage } from "../../hooks/useStorage";
import { DEFAULT_REVIEW_NUDGE, normalizeReviewReminder } from "@stride/shared";

export const REVIEW_NUDGE_KEY = "stride_local_review_nudge_v1";
export const REVIEW_NUDGE_LAST_KEY = "stride_local_review_nudge_last_v1";

const isObject = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const isDayKey = (v) => typeof v === "string";

/** [config, setConfig]. Missing or damaged values fall back to the shared default (off, 20:00, Sat-Thu). */
export function useReviewNudgeConfig() {
  const [raw, setRaw] = useStorage(REVIEW_NUDGE_KEY, DEFAULT_REVIEW_NUDGE, isObject);
  const setConfig = (next) => setRaw((cur) => normalizeReviewReminder(typeof next === "function" ? next(normalizeReviewReminder(cur)) : next));
  return [normalizeReviewReminder(raw), setConfig];
}

/** [lastShownDay, setLastShownDay] - the day key the nudge was last put in front of him. */
export function useReviewNudgeLastShown() {
  const [raw, setRaw] = useStorage(REVIEW_NUDGE_LAST_KEY, "", isDayKey);
  const setLastShown = (next) => setRaw(typeof next === "function" ? next(String(raw || "")) : String(next || ""));
  return [typeof raw === "string" ? raw : "", setLastShown];
}
