// MOH-130: only the "already shown today" marker is device-local - it is a state, not
// a setting. The nudge itself (on/off, time, days) lives in the synced settings.
import { useStorage } from "../../hooks/useStorage";

export const REVIEW_NUDGE_LAST_KEY = "stride_local_review_nudge_last_v1";
const isDayKey = (v) => typeof v === "string";

/** [lastShownDay, setLastShownDay] - the day key the nudge was last put in front of him on this device. */
export function useReviewNudgeLastShown() {
  const [raw, setRaw] = useStorage(REVIEW_NUDGE_LAST_KEY, "", isDayKey);
  const setLastShown = (next) => setRaw(typeof next === "function" ? next(String(raw || "")) : String(next || ""));
  return [typeof raw === "string" ? raw : "", setLastShown];
}
