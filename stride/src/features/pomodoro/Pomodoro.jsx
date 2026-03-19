import React, { useState, useEffect, useRef } from "react";

// ═══════════════════════════════════════════════════════════════
// POMODORO
// ═══════════════════════════════════════════════════════════════
export function Pomodoro({ t, accent, bg, soundProfile = "focus", channel = "notification", isRTL = false, isMobile = false, tasks = [], habitDefs = [], habits = {}, icons = {}, settings = {}, getHabitIcon }) {
  const [viewMode, setViewMode] = useState("pomo");
  const [sessionMode, setSessionMode] = useState("work");
  const [workMinutes, setWorkMinutes] = useState(40);
  const [breakMinutes, setBreakMinutes] = useState(10);
  const [isRunning, setIsRunning] = useState(false);
  const [remainingSecs, setRemainingSecs] = useState(40 * 60);
  const [stopwatchSecs, setStopwatchSecs] = useState(0);
  const [autoStartBreak, setAutoStartBreak] = useState(true);
  const [autoStartWork, setAutoStartWork] = useState(false);
  const [todayPomo, setTodayPomo] = useState(0);
  const [todayFocusSecs, setTodayFocusSecs] = useState(0);
  const [totalPomo, setTotalPomo] = useState(0);
  const [totalFocusSecs, setTotalFocusSecs] = useState(0);
  const [records, setRecords] = useState([]);
  const timerRef = useRef(null);

  // --- Task/Habit picker ---
  const [pickerTab, setPickerTab] = useState("task");
  const [pickerSearch, setPickerSearch] = useState("");
  const [selectedItem, setSelectedItem] = useState(null);
  const [showPicker, setShowPicker] = useState(false);

  // --- Click-to-edit timer ---
  const [editingTimer, setEditingTimer] = useState(false);
  const [editTimerValue, setEditTimerValue] = useState("");
  const editTimerRef = useRef(null);

  // --- Resizable panels ---
  const [leftFlex, setLeftFlex] = useState(1.25);
  const resizingRef = useRef(false);
  const startXRef = useRef(0);
  const startFlexRef = useRef(1.25);
  const containerRef = useRef(null);

  const formatClock = (total) => {
    const safe = Math.max(0, Math.floor(Number(total) || 0));
    const hh = Math.floor(safe / 3600);
    const mm = Math.floor((safe % 3600) / 60);
    const ss = safe % 60;
    if (hh > 0) return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
    return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
  };

  const formatFocus = (secs) => {
    const safe = Math.max(0, Math.floor(Number(secs) || 0));
    const h = Math.floor(safe / 3600);
    const m = Math.floor((safe % 3600) / 60);
    if (h <= 0) return `${m}m`;
    return `${h}h ${m}m`;
  };

  const playTone = (profile) => {
    if (profile === "silent") return;
    const src = SOUND_ASSET_MAP[profile] || SOUND_ASSET_MAP.tick;
    if (!src) return;
    const audio = new Audio(src);
    audio.volume = profile === "urgent" ? 1 : 0.75;
    audio.play().catch(() => { });
  };

  const emitPomodoroAlert = (mode) => {
    const doneText = mode === "work"
      ? (isRTL ? "انتهت جلسة التركيز" : "Focus session completed")
      : (isRTL ? "انتهت الاستراحة" : "Break completed");
    if (channel === "voice" && typeof window !== "undefined" && "speechSynthesis" in window) {
      const utter = new SpeechSynthesisUtterance(doneText);
      utter.rate = 0.96;
      utter.pitch = 1;
      window.speechSynthesis.speak(utter);
      return;
    }
    playTone(soundProfile);
  };

  useEffect(() => {
    if (viewMode !== "pomo" || isRunning) return;
    setRemainingSecs((sessionMode === "work" ? workMinutes : breakMinutes) * 60);
  }, [viewMode, sessionMode, workMinutes, breakMinutes, isRunning]);

  useEffect(() => {
    if (!isRunning) return undefined;
    timerRef.current = setInterval(() => {
      if (viewMode === "stopwatch") {
        setStopwatchSecs((s) => s + 1);
        return;
      }

      setRemainingSecs((prev) => {
        if (prev > 1) return prev - 1;

        const finishedMode = sessionMode;
        emitPomodoroAlert(finishedMode);
        setIsRunning(false);

        if (finishedMode === "work") {
          const focusSec = workMinutes * 60;
          setTodayPomo((v) => v + 1);
          setTotalPomo((v) => v + 1);
          setTodayFocusSecs((v) => v + focusSec);
          setTotalFocusSecs((v) => v + focusSec);
          setRecords((prevRecords) => [
            {
              id: `pomo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              mode: "work",
              label: selectedItem ? `${selectedItem.icon} ${selectedItem.label}` : (isRTL ? "جلسة تركيز" : "Focus session"),
              startedAt: Date.now(),
              durationSec: focusSec,
            },
            ...prevRecords,
          ].slice(0, 60));
        }

        const nextMode = finishedMode === "work" ? "break" : "work";
        setSessionMode(nextMode);
        const nextSeconds = (nextMode === "work" ? workMinutes : breakMinutes) * 60;
        const shouldAutoStart = (finishedMode === "work" && autoStartBreak) || (finishedMode === "break" && autoStartWork);
        if (shouldAutoStart) setTimeout(() => setIsRunning(true), 120);
        return nextSeconds;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [isRunning, viewMode, sessionMode, workMinutes, breakMinutes, autoStartBreak, autoStartWork, soundProfile, channel, isRTL]);

  const currentTargetSecs = (sessionMode === "work" ? workMinutes : breakMinutes) * 60;
  const elapsedSecs = Math.max(0, currentTargetSecs - remainingSecs);
  const progress = currentTargetSecs > 0 ? Math.min(1, elapsedSecs / currentTargetSecs) : 0;
  const ringSize = 290;
  const ringStroke = 6;
  const ringRadius = (ringSize / 2) - ringStroke - 8;
  const ringCirc = 2 * Math.PI * ringRadius;

  const applyPreset = (work, rest) => {
    setWorkMinutes(work);
    setBreakMinutes(rest);
    if (!isRunning && viewMode === "pomo") {
      if (sessionMode === "work") setRemainingSecs(work * 60);
      if (sessionMode === "break") setRemainingSecs(rest * 60);
    }
  };

  // --- Timer click-to-edit handlers ---
  const handleTimerClick = () => {
    if (isRunning || viewMode !== "pomo") return;
    const mins = sessionMode === "work" ? workMinutes : breakMinutes;
    setEditTimerValue(String(mins));
    setEditingTimer(true);
    setTimeout(() => editTimerRef.current?.select(), 30);
  };
  const handleTimerEditDone = () => {
    const v = Math.max(1, Math.min(180, Number(editTimerValue) || 1));
    if (sessionMode === "work") { setWorkMinutes(v); setRemainingSecs(v * 60); }
    else { setBreakMinutes(v); setRemainingSecs(v * 60); }
    setEditingTimer(false);
  };

  // --- Resize handlers ---
  const onResizeStart = (e) => {
    e.preventDefault();
    resizingRef.current = true;
    startXRef.current = e.clientX;
    startFlexRef.current = leftFlex;
    const onMove = (ev) => {
      if (!resizingRef.current || !containerRef.current) return;
      const totalW = containerRef.current.offsetWidth;
      const dx = ev.clientX - startXRef.current;
      const ratio = dx / totalW * 2.1;
      setLeftFlex(Math.max(0.5, Math.min(2.2, startFlexRef.current + (isRTL ? -ratio : ratio))));
    };
    const onUp = () => { resizingRef.current = false; document.removeEventListener("mousemove", onMove); document.removeEventListener("mouseup", onUp); };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  };

  // --- Task/Habit picker data ---
  const TODAY_KEY = new Date().toISOString().slice(0, 10);
  const todayH = habits[TODAY_KEY] || {};
  const HABITS_LIST = (habitDefs || []).filter(h => h.id !== "recovery").map(h => ({ ...h, name: settings.lang === "ar" ? h.nameAr : h.nameEn }));
  const openTasks = (tasks || []).filter(x => x.status === "open" && !x.done);
  const filteredTasks = pickerSearch ? openTasks.filter(x => (x.title || "").toLowerCase().includes(pickerSearch.toLowerCase())) : openTasks;
  const filteredHabits = pickerSearch ? HABITS_LIST.filter(h => (h.name || "").toLowerCase().includes(pickerSearch.toLowerCase())) : HABITS_LIST;

  return (
    <div ref={containerRef} style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : `minmax(0,${leftFlex}fr) 6px minmax(280px,0.85fr)`, gap: 0, alignItems: "stretch" }}>
      <div style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 16, padding: isMobile ? "var(--mob-p)" : "16px 18px", display: "flex", flexDirection: "column", minHeight: isMobile ? "auto" : 560 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12, gap: 10 }}>
          <div style={{ fontSize: 19, fontWeight: 800 }}>{t.pomodoroTitle}</div>
          <div style={{ display: "inline-flex", background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 999, padding: 3, gap: 3 }}>
            <button onClick={() => { setViewMode("pomo"); setIsRunning(false); }} style={{ border: "none", borderRadius: 999, padding: "6px 14px", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, background: viewMode === "pomo" ? accent + "22" : "transparent", color: viewMode === "pomo" ? accent : bg.muted }}>Pomo</button>
            <button onClick={() => { setViewMode("stopwatch"); setIsRunning(false); }} style={{ border: "none", borderRadius: 999, padding: "6px 14px", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, background: viewMode === "stopwatch" ? accent + "22" : "transparent", color: viewMode === "stopwatch" ? accent : bg.muted }}>Stopwatch</button>
          </div>
        </div>

        {viewMode === "pomo" && (
          <>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", marginTop: 8, marginBottom: 10 }}>
              <div style={{ position: "relative", width: ringSize, height: ringSize }}>
                <svg width={ringSize} height={ringSize} style={{ transform: "rotate(-90deg)" }}>
                  <circle cx={ringSize / 2} cy={ringSize / 2} r={ringRadius} fill="none" stroke={bg.border} strokeWidth={ringStroke} />
                  <circle cx={ringSize / 2} cy={ringSize / 2} r={ringRadius} fill="none" stroke={sessionMode === "work" ? accent : "#22c55e"} strokeWidth={ringStroke} strokeDasharray={ringCirc} strokeDashoffset={ringCirc * (1 - progress)} strokeLinecap="round" style={{ transition: "stroke-dashoffset 0.45s linear" }} />
                </svg>
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
                  {editingTimer ? (
                    <input ref={editTimerRef} type="number" min={1} max={180} value={editTimerValue} onChange={e => setEditTimerValue(e.target.value)} onBlur={handleTimerEditDone} onKeyDown={e => { if (e.key === "Enter") handleTimerEditDone(); if (e.key === "Escape") setEditingTimer(false); }} style={{ fontSize: 52, fontWeight: 500, lineHeight: 1, fontVariantNumeric: "tabular-nums", letterSpacing: 1.2, textAlign: "center", background: "transparent", border: `2px solid ${accent}`, borderRadius: 12, color: bg.text, width: 160, outline: "none", padding: "4px 0" }} />
                  ) : (
                    <div onClick={handleTimerClick} title={isRTL ? "اضغط لتعديل الوقت" : "Click to edit time"} style={{ fontSize: 56, fontWeight: 500, lineHeight: 1, fontVariantNumeric: "tabular-nums", letterSpacing: 1.2, cursor: isRunning ? "default" : "pointer", userSelect: "none" }}>{formatClock(remainingSecs)}</div>
                  )}
                  <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.muted, marginTop: 8 }}>{sessionMode === "work" ? (isRTL ? "تركيز" : "Focus") : (isRTL ? "استراحة" : "Break")}</div>
                  {selectedItem && <div style={{ fontSize: 11, color: accent, marginTop: 4, maxWidth: 200, textAlign: "center", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{selectedItem.icon} {selectedItem.label}</div>}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 10 }}>
              {[{ id: "work", label: isRTL ? "تركيز" : "Focus" }, { id: "break", label: isRTL ? "استراحة" : "Break" }].map(item => (
                <button key={item.id} onClick={() => { setSessionMode(item.id); setIsRunning(false); setRemainingSecs((item.id === "work" ? workMinutes : breakMinutes) * 60); }} style={{ padding: "7px 14px", borderRadius: 999, border: `1px solid ${sessionMode === item.id ? accent : bg.border}`, background: sessionMode === item.id ? accent + "22" : "transparent", color: sessionMode === item.id ? accent : bg.muted, fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer", fontWeight: 700 }}>{item.label}</button>
              ))}
            </div>

            <div style={{ display: "flex", justifyContent: "center", gap: 7, marginBottom: 10, flexWrap: "wrap" }}>
              {[{ w: 25, b: 5, label: "25/5" }, { w: 40, b: 10, label: "40/10" }, { w: 50, b: 10, label: "50/10" }].map(p => (
                <button key={`preset_${p.label}`} onClick={() => applyPreset(p.w, p.b)} style={{ padding: "6px 10px", borderRadius: 999, border: `1px solid ${bg.border}`, background: bg.surface, color: bg.text, cursor: "pointer", fontSize: 11, fontWeight: 700 }}>{p.label}</button>
              ))}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,180px))", gap: 8, justifyContent: "center", marginBottom: 12 }}>
              <label style={{ fontSize: 11, color: bg.muted, display: "flex", flexDirection: "column", gap: 4 }}>
                {isRTL ? "دقائق التركيز" : "Focus minutes"}
                <input type="number" min={5} max={120} value={workMinutes} onChange={e => setWorkMinutes(Math.max(5, Math.min(120, Number(e.target.value) || 25)))} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px 9px", color: bg.text }} />
              </label>
              <label style={{ fontSize: 11, color: bg.muted, display: "flex", flexDirection: "column", gap: 4 }}>
                {isRTL ? "دقائق الاستراحة" : "Break minutes"}
                <input type="number" min={3} max={45} value={breakMinutes} onChange={e => setBreakMinutes(Math.max(3, Math.min(45, Number(e.target.value) || 5)))} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px 9px", color: bg.text }} />
              </label>
            </div>

            <div style={{ display: "flex", justifyContent: "center", gap: 10, marginBottom: 10 }}>
              <button onClick={() => setIsRunning(v => !v)} style={{ minWidth: 120, background: accent, border: "none", borderRadius: 999, color: "#fff", padding: "11px 20px", fontSize: isMobile ? "var(--mob-font-lg)" : 15, fontWeight: 800, cursor: "pointer" }}>{isRunning ? (isRTL ? "إيقاف" : "Pause") : (isRTL ? "ابدأ" : "Start")}</button>
              <button onClick={() => { setIsRunning(false); if (viewMode === "stopwatch") setStopwatchSecs(0); if (viewMode === "pomo") setRemainingSecs((sessionMode === "work" ? workMinutes : breakMinutes) * 60); }} style={{ minWidth: 90, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 999, color: bg.text, padding: "11px 16px", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 700, cursor: "pointer" }}>{isRTL ? "إعادة ضبط" : "Reset"}</button>
            </div>

            <div style={{ display: "flex", justifyContent: "center", gap: 14, flexWrap: "wrap", marginBottom: 10 }}>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, color: bg.muted, cursor: "pointer" }}>
                <input type="checkbox" checked={autoStartBreak} onChange={e => setAutoStartBreak(e.target.checked)} />
                {isRTL ? "تشغيل الاستراحة تلقائيا" : "Auto-start break"}
              </label>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, color: bg.muted, cursor: "pointer" }}>
                <input type="checkbox" checked={autoStartWork} onChange={e => setAutoStartWork(e.target.checked)} />
                {isRTL ? "تشغيل التركيز تلقائيا" : "Auto-start focus"}
              </label>
            </div>

            {/* --- Task / Habit Picker --- */}
            <div style={{ borderTop: `1px solid ${bg.border}`, paddingTop: 10 }}>
              <div onClick={() => setShowPicker(v => !v)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", marginBottom: showPicker ? 8 : 0 }}>
                <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, color: bg.text }}>{isRTL ? "اختر تاسك أو عادة" : "Pick Task or Habit"}</span>
                <span style={{ fontSize: 10, color: bg.muted, transform: showPicker ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s" }}>▼</span>
              </div>
              {showPicker && (
                <div style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 12, padding: 10, maxHeight: 220, display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ display: "inline-flex", background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 999, padding: 2, gap: 2, alignSelf: "center" }}>
                    <button onClick={() => setPickerTab("task")} style={{ border: "none", borderRadius: 999, padding: "5px 14px", cursor: "pointer", fontSize: 11, fontWeight: 700, background: pickerTab === "task" ? accent + "22" : "transparent", color: pickerTab === "task" ? accent : bg.muted }}>{isRTL ? "تاسك" : "Task"}</button>
                    <button onClick={() => setPickerTab("habit")} style={{ border: "none", borderRadius: 999, padding: "5px 14px", cursor: "pointer", fontSize: 11, fontWeight: 700, background: pickerTab === "habit" ? accent + "22" : "transparent", color: pickerTab === "habit" ? accent : bg.muted }}>{isRTL ? "عادة" : "Habit"}</button>
                  </div>
                  <input placeholder={isRTL ? "بحث..." : "Search..."} value={pickerSearch} onChange={e => setPickerSearch(e.target.value)} style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "6px 8px", fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.text, outline: "none" }} />
                  <div style={{ overflowY: "auto", maxHeight: 140, display: "flex", flexDirection: "column", gap: 3 }}>
                    {pickerTab === "task" && filteredTasks.map(task => {
                      const isActive = selectedItem?.type === "task" && selectedItem?.id === task.id;
                      return (
                        <div key={task.id} onClick={() => setSelectedItem(isActive ? null : { type: "task", id: task.id, label: task.title, icon: "📋" })} style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 7px", borderRadius: 8, cursor: "pointer", background: isActive ? accent + "18" : "transparent", border: isActive ? `1px solid ${accent}` : `1px solid transparent` }}>
                          <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>📋</span>
                          <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.text, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{task.title}</span>
                        </div>
                      );
                    })}
                    {pickerTab === "habit" && filteredHabits.map(hab => {
                      const icon = getHabitIcon ? getHabitIcon(hab.id) : icons[hab.id] || "✅";
                      const isActive = selectedItem?.type === "habit" && selectedItem?.id === hab.id;
                      return (
                        <div key={hab.id} onClick={() => setSelectedItem(isActive ? null : { type: "habit", id: hab.id, label: hab.name, icon })} style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 7px", borderRadius: 8, cursor: "pointer", background: isActive ? accent + "18" : "transparent", border: isActive ? `1px solid ${accent}` : `1px solid transparent` }}>
                          <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{icon}</span>
                          <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.text, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{hab.name}</span>
                        </div>
                      );
                    })}
                    {pickerTab === "task" && !filteredTasks.length && <div style={{ fontSize: 11, color: bg.muted, padding: 4 }}>{isRTL ? "لا توجد مهام" : "No tasks"}</div>}
                    {pickerTab === "habit" && !filteredHabits.length && <div style={{ fontSize: 11, color: bg.muted, padding: 4 }}>{isRTL ? "لا توجد عادات" : "No habits"}</div>}
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {viewMode === "stopwatch" && (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14 }}>
            <div style={{ fontSize: 58, fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>{formatClock(stopwatchSecs)}</div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setIsRunning(v => !v)} style={{ minWidth: 120, background: accent, border: "none", borderRadius: 999, color: "#fff", padding: "11px 20px", fontSize: isMobile ? "var(--mob-font-lg)" : 15, fontWeight: 800, cursor: "pointer" }}>{isRunning ? (isRTL ? "إيقاف" : "Pause") : (isRTL ? "ابدأ" : "Start")}</button>
              <button onClick={() => { setIsRunning(false); setStopwatchSecs(0); }} style={{ minWidth: 90, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 999, color: bg.text, padding: "11px 16px", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 700, cursor: "pointer" }}>{isRTL ? "إعادة ضبط" : "Reset"}</button>
            </div>
          </div>
        )}
      </div>

      {/* --- Resize handle --- */}
      {!isMobile && <div onMouseDown={onResizeStart} style={{ width: 6, cursor: "col-resize", display: "flex", alignItems: "center", justifyContent: "center", userSelect: "none", zIndex: 2 }}><div style={{ width: 3, height: 36, borderRadius: 3, background: bg.border }} /></div>}

      <div style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 16, padding: isMobile ? "var(--mob-p)" : "14px 14px", display: "flex", flexDirection: "column", minHeight: isMobile ? "auto" : 560 }}>
        <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 10 }}>{isRTL ? "نظرة عامة" : "Overview"}</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 }}>
          {[{ label: isRTL ? "جلسات اليوم" : "Today's Pomo", value: String(todayPomo) }, { label: isRTL ? "تركيز اليوم" : "Today's Focus", value: formatFocus(todayFocusSecs) }, { label: isRTL ? "إجمالي الجلسات" : "Total Pomo", value: String(totalPomo) }, { label: isRTL ? "إجمالي التركيز" : "Total Focus", value: formatFocus(totalFocusSecs) }].map(card => (
            <div key={card.label} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "10px 9px" }}>
              <div style={{ fontSize: 10, color: bg.muted, marginBottom: 6 }}>{card.label}</div>
              <div style={{ fontSize: 30, fontWeight: 800, lineHeight: 1.05 }}>{card.value}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <div style={{ fontSize: 28, fontWeight: 800, lineHeight: 1 }}>{isRTL ? "سجل التركيز" : "Focus Record"}</div>
          <button onClick={() => setRecords([])} style={{ background: "transparent", border: `1px solid ${bg.border}`, borderRadius: 8, color: bg.muted, padding: "4px 8px", fontSize: 10, cursor: "pointer" }}>{isRTL ? "مسح" : "Clear"}</button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, overflowY: "auto", maxHeight: 330, paddingRight: 2 }}>
          {records.map(rec => (
            <div key={rec.id} style={{ display: "grid", gridTemplateColumns: "auto 1fr auto", alignItems: "center", gap: 8, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "8px 9px" }}>
              <div style={{ width: 8, height: 8, borderRadius: 999, background: accent }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{rec.label}</div>
                <div style={{ fontSize: 10, color: bg.muted }}>{new Date(rec.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
              </div>
              <div style={{ fontSize: 11, color: bg.muted }}>{formatFocus(rec.durationSec)}</div>
            </div>
          ))}
          {!records.length && <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.muted, padding: "6px 2px" }}>{isRTL ? "لا توجد جلسات حتى الآن" : "No focus records yet."}</div>}
        </div>
      </div>
    </div>
  );
}
