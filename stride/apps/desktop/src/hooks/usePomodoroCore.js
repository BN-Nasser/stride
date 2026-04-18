import { useState, useEffect, useRef } from "react";
import { SOUND_ASSET_MAP } from "../config/backgrounds";
import { useStorage } from "./useStorage";

export function usePomodoroCore({ settings }) {
  const [viewMode, setViewMode] = useState("pomo");
  const [sessionMode, setSessionMode] = useState("work");
  
  // Storage hooks to survive reloads!
  const [workMinutes, setWorkMinutes] = useStorage("mlpv4_pomo_wm", 40);
  const [workSeconds, setWorkSeconds] = useStorage("mlpv4_pomo_ws", 0);
  const [breakMinutes, setBreakMinutes] = useStorage("mlpv4_pomo_bm", 10);
  const [breakSeconds, setBreakSeconds] = useStorage("mlpv4_pomo_bs", 0);
  
  const [isRunning, setIsRunning] = useState(false);
  
  // We don't save remainingSecs globally to avoid constant localStorage writes, 
  // but since this hook is at the App level, it survives navigation.
  const [remainingSecs, setRemainingSecs] = useState(40 * 60);
  const [stopwatchSecs, setStopwatchSecs] = useState(0);
  
  const [autoStartBreak, setAutoStartBreak] = useStorage("mlpv4_pomo_autob", true);
  const [autoStartWork, setAutoStartWork] = useStorage("mlpv4_pomo_autow", false);
  
  const [todayPomo, setTodayPomo] = useStorage("mlpv4_pomo_today_c", 0);
  const [todayFocusSecs, setTodayFocusSecs] = useStorage("mlpv4_pomo_today_s", 0);
  const [totalPomo, setTotalPomo] = useStorage("mlpv4_pomo_total_c", 0);
  const [totalFocusSecs, setTotalFocusSecs] = useStorage("mlpv4_pomo_total_s", 0);
  const [records, setRecords] = useStorage("mlpv4_pomo_records", []);
  const [dailyFocusLog, setDailyFocusLog] = useStorage("mlpv4_pomo_daily", {});
  
  const [selectedItem, setSelectedItem] = useState(null);
  const timerRef = useRef(null);
  const sessionStartRef = useRef(null);

  // New Global Timer Settings (Adjust Amount & Custom Sound ID)
  const [adjustAmount, setAdjustAmount] = useStorage("mlpv4_pomo_adj", 60);
  const [pomodoroSkin, setPomodoroSkin] = useStorage("mlpv4_pomo_skin", "midnight_ring");
  const [stopwatchSkin, setStopwatchSkin] = useStorage("mlpv4_sw_skin", "nebula");
  const [stopwatchSkinPrimary, setStopwatchSkinPrimary] = useStorage("mlpv4_sw_skin_primary", "");
  const [stopwatchSkinSecondary, setStopwatchSkinSecondary] = useStorage("mlpv4_sw_skin_secondary", "");
  const [stopwatchAnimated, setStopwatchAnimated] = useStorage("mlpv4_sw_animated", true);
  const [pomoSoundId, setPomoSoundId] = useStorage("mlpv4_pomo_sid", "tick");
  const [pomoVolume, setPomoVolume] = useStorage("mlpv4_pomo_v", 0.8);
  const [pomoRepeatAlert, setPomoRepeatAlert] = useStorage("mlpv4_pomo_ra", false);

  const alertIntervalRef = useRef(null);

  const isRTL = settings?.lang === "ar";
  const channel = settings?.notifyChannel || "notification";
  // TEST: Uncomment to verify Electron notification bridge works:
  // window.strideDesktop?.notify({ title: "✅ Test", body: "Bridge works!", silent: false });

  const stopAlert = () => {
    if (alertIntervalRef.current) {
      clearInterval(alertIntervalRef.current);
      alertIntervalRef.current = null;
    }
  };

  const playTone = (profile) => {
    const activeProfile = profile || pomoSoundId;
    if (activeProfile === "silent") return;
    const src = SOUND_ASSET_MAP[activeProfile] || SOUND_ASSET_MAP.tick;
    if (!src) return;
    const audio = new Audio(src);
    audio.volume = pomoVolume;
    audio.play().catch(() => {});
  };

  const emitPomodoroAlert = (mode) => {
    const doneText = mode === "work"
      ? (isRTL ? "انتهت جلسة التركيز" : "Focus session completed")
      : (isRTL ? "انتهت الاستراحة" : "Break completed");
    const notifTitle = mode === "work" ? (isRTL ? "بومودورو: انتهى التركيز" : "Pomodoro: Focus Done") : (isRTL ? "بومودورو: انتهت الاستراحة" : "Pomodoro: Break Done");

    if (channel === "notification") {
      // Use Electron IPC bridge (preferred in desktop app)
      if (window?.strideDesktop?.notify) {
        window.strideDesktop.notify({ title: notifTitle, body: doneText, silent: true });
      }
      // Fallback: Web Notification API
      else if (typeof window !== "undefined" && "Notification" in window) {
        if (Notification.permission === "granted") {
          const notif = new Notification(notifTitle, { body: doneText, icon: "/icon.svg", silent: true });
          notif.onclick = () => window.focus();
        } else if (Notification.permission !== "denied") {
          Notification.requestPermission();
        }
      }
    }

    if (channel === "voice" && typeof window !== "undefined" && "speechSynthesis" in window) {
      const utter = new SpeechSynthesisUtterance(doneText);
      utter.rate = 0.96;
      utter.pitch = 1;
      window.speechSynthesis.speak(utter);
      return;
    }

    playTone(pomoSoundId);
    if (pomoRepeatAlert) {
      stopAlert();
      alertIntervalRef.current = setInterval(() => playTone(pomoSoundId), 10000); // Every 10s
    }
  };

  const currentTargetSecs = sessionMode === "work" 
     ? (workMinutes * 60 + workSeconds) 
     : (breakMinutes * 60 + breakSeconds);

  useEffect(() => {
    if (viewMode !== "pomo" || isRunning) return;
    setRemainingSecs(currentTargetSecs);
  }, [viewMode, sessionMode, workMinutes, workSeconds, breakMinutes, breakSeconds]);

  const targetEndTimeRef = useRef(null);
  const startTimeRef = useRef(null);

  const appendRecord = ({ mode = "work", durationSec = 0, startedAt, note = "" }) => {
    const safeDuration = Math.max(0, Math.floor(Number(durationSec) || 0));
    if (safeDuration <= 0) return;

    const label = selectedItem
      ? `${selectedItem.icon || "✓"} ${selectedItem.label}`
      : (isRTL ? "جلسة تركيز" : "Focus session");

    setRecords((prevRecords) => [
      {
        id: `pomo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        mode,
        label,
        startedAt: Number(startedAt) || Date.now(),
        durationSec: safeDuration,
        note: String(note || "").trim(),
      },
      ...(Array.isArray(prevRecords) ? prevRecords : []),
    ].slice(0, 200));
  };

  const trackFocusSeconds = (seconds) => {
    const safeSeconds = Math.max(0, Math.floor(Number(seconds) || 0));
    if (safeSeconds <= 0) return;

    setTodayFocusSecs((v) => v + safeSeconds);
    setTotalFocusSecs((v) => v + safeSeconds);

    const dKey = new Date().toISOString().slice(0, 10);
    setDailyFocusLog((prev) => ({
      ...prev,
      [dKey]: (prev?.[dKey] || 0) + safeSeconds,
    }));
  };

  const finalizeCurrentSession = ({ note = "", reset = true } = {}) => {
    if (viewMode === "stopwatch") {
      const safeDuration = Math.max(0, Math.floor(Number(stopwatchSecs) || 0));
      if (safeDuration > 0) {
        const startedAt = sessionStartRef.current || (Date.now() - safeDuration * 1000);
        appendRecord({ mode: "stopwatch", durationSec: safeDuration, startedAt, note });
        trackFocusSeconds(safeDuration);
      }
      setIsRunning(false);
      if (reset) setStopwatchSecs(0);
      sessionStartRef.current = null;
      return safeDuration;
    }

    const elapsed = Math.max(0, Math.floor(Number(currentTargetSecs) - Number(remainingSecs)));
    if (elapsed > 0 && sessionMode === "work") {
      const startedAt = sessionStartRef.current || (Date.now() - elapsed * 1000);
      appendRecord({ mode: "work", durationSec: elapsed, startedAt, note });
      trackFocusSeconds(elapsed);
    }

    setIsRunning(false);
    if (reset) setRemainingSecs(currentTargetSecs);
    sessionStartRef.current = null;
    return elapsed;
  };

  const updateRecordNote = (recordId, note) => {
    const safeId = String(recordId || "");
    if (!safeId) return;
    setRecords((prevRecords) => {
      if (!Array.isArray(prevRecords)) return prevRecords;
      return prevRecords.map((rec) => rec?.id === safeId ? { ...rec, note: String(note || "").trim() } : rec);
    });
  };

  useEffect(() => {
    if (!isRunning) {
      targetEndTimeRef.current = null;
      startTimeRef.current = null;
      return undefined;
    }

    if (viewMode === "pomo") {
      targetEndTimeRef.current = Date.now() + remainingSecs * 1000;
      if (!sessionStartRef.current) {
        const elapsed = Math.max(0, Math.floor(Number(currentTargetSecs) - Number(remainingSecs)));
        sessionStartRef.current = Date.now() - elapsed * 1000;
      }
    } else {
      startTimeRef.current = Date.now() - stopwatchSecs * 1000;
      if (!sessionStartRef.current) {
        sessionStartRef.current = Date.now() - (Math.max(0, Math.floor(Number(stopwatchSecs) || 0)) * 1000);
      }
    }

    timerRef.current = setInterval(() => {
      if (viewMode === "stopwatch") {
        const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
        setStopwatchSecs(elapsed);
        return;
      }

      const now = Date.now();
      const remaining = Math.ceil((targetEndTimeRef.current - now) / 1000);

      if (remaining > 0) {
        setRemainingSecs(remaining);
      } else {
        const finishedMode = sessionMode;
        emitPomodoroAlert(finishedMode);
        setIsRunning(false);

        if (finishedMode === "work") {
          const focusSec = workMinutes * 60 + workSeconds;
          setTodayPomo((v) => v + 1);
          setTotalPomo((v) => v + 1);
          trackFocusSeconds(focusSec);
          appendRecord({
            mode: "work",
            durationSec: focusSec,
            startedAt: sessionStartRef.current || (Date.now() - focusSec * 1000),
          });
        }

        sessionStartRef.current = null;

        const nextMode = finishedMode === "work" ? "break" : "work";
        setSessionMode(nextMode);
        
        const nextSeconds = nextMode === "work" 
           ? (workMinutes * 60 + workSeconds) 
           : (breakMinutes * 60 + breakSeconds);
           
        setRemainingSecs(nextSeconds);

        const shouldAutoStart = (finishedMode === "work" && autoStartBreak) || (finishedMode === "break" && autoStartWork);
        if (shouldAutoStart) setTimeout(() => setIsRunning(true), 120);
      }
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [isRunning, viewMode, sessionMode, workMinutes, workSeconds, breakMinutes, breakSeconds, autoStartBreak, autoStartWork, pomoSoundId, channel, isRTL, selectedItem]);

  return {
    viewMode, setViewMode,
    sessionMode, setSessionMode,
    workMinutes, setWorkMinutes,
    workSeconds, setWorkSeconds,
    breakMinutes, setBreakMinutes,
    breakSeconds, setBreakSeconds,
    isRunning, setIsRunning,
    remainingSecs, setRemainingSecs,
    stopwatchSecs, setStopwatchSecs,
    autoStartBreak, setAutoStartBreak,
    autoStartWork, setAutoStartWork,
    todayPomo, setTodayPomo,
    todayFocusSecs, setTodayFocusSecs,
    totalPomo, setTotalPomo,
    totalFocusSecs, setTotalFocusSecs,
    records, setRecords,
    dailyFocusLog, setDailyFocusLog,
    selectedItem, setSelectedItem,
    currentTargetSecs,
    adjustAmount, setAdjustAmount,
    pomodoroSkin, setPomodoroSkin,
    stopwatchSkin, setStopwatchSkin,
    stopwatchSkinPrimary, setStopwatchSkinPrimary,
    stopwatchSkinSecondary, setStopwatchSkinSecondary,
    stopwatchAnimated, setStopwatchAnimated,
    pomoSoundId, setPomoSoundId,
    pomoVolume, setPomoVolume,
    pomoRepeatAlert, setPomoRepeatAlert,
    playTone, stopAlert,
    finalizeCurrentSession,
    updateRecordNote
  };
}
