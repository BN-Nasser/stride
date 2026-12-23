// MOH-130: the plan/review panel plus the daily nudge that opens it.
import React from "react";
import DailyReviewPanel from "./DailyReviewPanel";
import { useReviewNudge } from "../hooks/useReviewNudge";
import { useReviewNudgeConfig, useReviewNudgeLastShown } from "../utils/stores/reviewNudgeStore";

export default function DailyReviewSection({ tasks, day, cs, accent, isMobile, lang }) {
  const [cfg] = useReviewNudgeConfig();
  const [lastShown, setLastShown] = useReviewNudgeLastShown();
  const nudge = useReviewNudge({ cfg, lastShownDay: lastShown, onShown: setLastShown });
  return <DailyReviewPanel tasks={tasks} day={day} cs={cs} accent={accent} isMobile={isMobile} lang={lang} nudge={nudge} />;
}
