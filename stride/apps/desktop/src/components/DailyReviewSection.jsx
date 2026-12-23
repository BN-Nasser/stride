// MOH-130: the plan/review panel plus the daily nudge that opens it.
import React from "react";
import DailyReviewPanel from "./DailyReviewPanel";
import { DEFAULT_REVIEW_NUDGE, normalizeReminderQuietHours, normalizeReviewReminder } from "@stride/shared";
import { useReviewNudge } from "../hooks/useReviewNudge";
import { useReviewNudgeLastShown } from "../utils/stores/reviewNudgeStore";

export default function DailyReviewSection({ tasks, day, cs, accent, isMobile, lang, settings }) {
  // the nudge settings are synced; only the "shown today" marker stays on this device
  const cfg = normalizeReviewReminder(settings?.reviewNudge ?? DEFAULT_REVIEW_NUDGE);
  const quietHours = normalizeReminderQuietHours(settings?.quietHours);
  const [lastShown, setLastShown] = useReviewNudgeLastShown();
  const nudge = useReviewNudge({ cfg, quietHours, lastShownDay: lastShown, onShown: setLastShown });
  return <DailyReviewPanel tasks={tasks} day={day} cs={cs} accent={accent} isMobile={isMobile} lang={lang} nudge={nudge} />;
}
