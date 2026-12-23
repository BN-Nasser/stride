// MOH-130: when to put the plan nudge in front of him. The desktop app has no
// background scheduler - nothing runs while the window is closed - so this is a
// catch-up, not a clock: the first time the app is open after the nudge time on an
// allowed day it shows once and records the day. Quiet hours suppress it.
import { useEffect, useRef, useState } from "react";
import { isReminderQuietMinute, reviewNudgeDue } from "@stride/shared";
import { getTodayKey } from "../notificationEngine";
import { readReminderPrefs } from "../utils/stores/reminderPrefsStore";

export function useReviewNudge({ cfg, lastShownDay, onShown }) {
  const [open, setOpen] = useState(false);
  // refs keep one timer alive across re-renders instead of restarting it on every parent render
  const cfgRef = useRef(cfg);
  const shownRef = useRef(lastShownDay || "");
  const onShownRef = useRef(onShown);
  const openRef = useRef(false);
  cfgRef.current = cfg;
  onShownRef.current = onShown;
  if (lastShownDay && lastShownDay !== shownRef.current) shownRef.current = lastShownDay;

  useEffect(() => {
    const check = () => {
      if (openRef.current) return;
      const now = new Date();
      const today = getTodayKey(now);
      const minuteOfDay = now.getHours() * 60 + now.getMinutes();
      if (isReminderQuietMinute(minuteOfDay, readReminderPrefs().quiet)) return;
      if (!reviewNudgeDue(cfgRef.current, today, now.getDay(), minuteOfDay, shownRef.current)) return;
      shownRef.current = today;
      openRef.current = true;
      setOpen(true);
      try { onShownRef.current(today); } catch { /* storage blocked: it still shows this session */ }
    };
    check();
    const id = setInterval(check, 30000);
    return () => clearInterval(id);
  }, []);

  const dismiss = () => { openRef.current = false; setOpen(false); };
  return { open, dismiss };
}
