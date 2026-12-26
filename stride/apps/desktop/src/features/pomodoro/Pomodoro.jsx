import React, { useState, useRef } from "react";
import { LucideIcon } from "../../components/common/LucideIcon";
import { FocusStatistics } from "./FocusStatistics";
import { fmtDateTime } from "../../utils/timeDisplay";
import { DEFAULT_SOUNDS } from "../../config/backgrounds";

export function Pomodoro({ ctx, t, accent, bg, isRTL = false, isMobile = false, tasks = [], habitDefs = [], habits = {}, habHist = {}, icons = {}, settings = {}, getHabitIcon, pomodoroCore }) {
  const {
    viewMode, setViewMode, sessionMode, setSessionMode,
    workMinutes, setWorkMinutes, workSeconds, setWorkSeconds,
    breakMinutes, setBreakMinutes, breakSeconds, setBreakSeconds,
    isRunning, setIsRunning, remainingSecs, setRemainingSecs,
    stopwatchSecs, setStopwatchSecs, autoStartBreak, setAutoStartBreak,
    autoStartWork, setAutoStartWork, todayPomo, setTodayPomo,
    todayFocusSecs, setTodayFocusSecs, totalPomo, setTotalPomo,
    totalFocusSecs, setTotalFocusSecs, records, setRecords,
    selectedItem, setSelectedItem, currentTargetSecs, courseDefs,
    adjustAmount, setAdjustAmount, pomodoroSkin, setPomodoroSkin,
    stopwatchSkin, setStopwatchSkin,
    stopwatchSkinPrimary, setStopwatchSkinPrimary,
    stopwatchSkinSecondary, setStopwatchSkinSecondary,
    stopwatchAnimated, setStopwatchAnimated,
    pomoSoundId, setPomoSoundId,
    pomoVolume, setPomoVolume, pomoRepeatAlert, setPomoRepeatAlert,
    playTone, stopAlert, finalizeCurrentSession, updateRecordNote
  } = pomodoroCore || ctx;

  const isAr = settings.lang === "ar";

  // ─── UI States ───
  const [showPicker, setShowPicker] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [drillPath, setDrillPath] = useState([]);
  const [pickerSearch, setPickerSearch] = useState("");
  const [timerHover, setTimerHover] = useState(false);
  const [recordsFilter, setRecordsFilter] = useState("all");
  const [recordsDate, setRecordsDate] = useState("");
  const [noteDrafts, setNoteDrafts] = useState({});

  // ─── Settings (local, extend later) ───
  const [shortBreak, setShortBreak] = useState(5);
  const [longBreak, setLongBreak] = useState(30);
  const [pomosPerLong, setPomosPerLong] = useState(4);
  const [autoPomoCycle, setAutoPomoCycle] = useState(2);
  const [pomoSound, setPomoSound] = useState(true);

  // ─── Timer Edit ───
  const [editingTimer, setEditingTimer] = useState(false);
  const [editVal, setEditVal] = useState("");
  const editRef = useRef(null);

  // ─── Resize ───
  const [leftFlex, setLeftFlex] = useState(1.25);
  const resizingRef = useRef(false);
  const startXRef = useRef(0);
  const startFlexRef = useRef(1.25);
  const containerRef = useRef(null);

  // ═══ Helpers ═══
  const fmt = (s) => { const safe=Math.max(0,Math.floor(Number(s)||0)); const h=Math.floor(safe/3600),m=Math.floor((safe%3600)/60),sec=safe%60; return h>0?`${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(sec).padStart(2,"0")}`:`${String(m).padStart(2,"0")}:${String(sec).padStart(2,"0")}`; };
  const fmtF = (s) => { const safe=Math.max(0,Math.floor(Number(s)||0)); const h=Math.floor(safe/3600),m=Math.floor((safe%3600)/60); return h>0?`${h}h${m}m`:`${m}m`; };
  const dateKey = (ts) => new Date(ts || Date.now()).toISOString().slice(0, 10);
  const todayKey = dateKey(Date.now());

  const filteredRecords = (records || []).filter((rec) => {
    const recKey = dateKey(rec?.startedAt);
    if (recordsFilter === "today") return recKey === todayKey;
    if (recordsFilter === "selected") return !!recordsDate && recKey === recordsDate;
    return true;
  });

  const elapsed = Math.max(0, currentTargetSecs - remainingSecs);
  const progress = currentTargetSecs > 0 ? Math.min(1, elapsed / currentTargetSecs) : 0;
  const timerDiameter = isMobile ? 280 : 320;
  const R = Math.floor(timerDiameter / 2);
  const sw = viewMode === "stopwatch" ? 6 : 5;
  const r = R - sw - (viewMode === "stopwatch" ? 10 : 6);
  const C = 2 * Math.PI * r;

  const pomodoroSkins = [
    {
      id: "midnight_ring",
      label: "Midnight Ring",
      labelAr: "حلقة منتصف الليل",
      mode: "ring",
      workColor: accent,
      breakColor: "#22c55e",
      track: `${bg.border}55`,
      glow: `${accent}2f`,
      center: `radial-gradient(circle at 35% 30%, ${accent}1c 0%, transparent 62%)`
    },
    {
      id: "glass_card",
      label: "Glass Card",
      labelAr: "بطاقة زجاجية",
      mode: "card",
      workColor: "#7c3aed",
      breakColor: "#06b6d4",
      track: "rgba(124,58,237,0.16)",
      glow: "rgba(124,58,237,0.28)",
      center: "linear-gradient(145deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02))"
    },
    {
      id: "prism",
      label: "Prism",
      labelAr: "منشور",
      mode: "prism",
      workColor: "#f59e0b",
      breakColor: "#ec4899",
      track: "rgba(245,158,11,0.16)",
      glow: "rgba(245,158,11,0.34)",
      center: "radial-gradient(circle at 40% 25%, rgba(236,72,153,0.18) 0%, transparent 65%)"
    },
    {
      id: "hex_core",
      label: "Hex Core",
      labelAr: "نواة سداسية",
      mode: "hex",
      workColor: "#10b981",
      breakColor: "#14b8a6",
      track: "rgba(16,185,129,0.16)",
      glow: "rgba(16,185,129,0.34)",
      center: "radial-gradient(circle at 32% 26%, rgba(16,185,129,0.22) 0%, transparent 65%)"
    },
    {
      id: "split_dial",
      label: "Split Dial",
      labelAr: "قرص مقسوم",
      mode: "split",
      workColor: "#38bdf8",
      breakColor: "#f43f5e",
      track: "rgba(56,189,248,0.18)",
      glow: "rgba(56,189,248,0.30)",
      center: "linear-gradient(90deg, rgba(56,189,248,0.12) 0 50%, rgba(244,63,94,0.12) 50% 100%)"
    },
    {
      id: "minimal_luxury",
      label: "Minimal Luxury",
      labelAr: "فخامة بسيطة",
      mode: "minimal",
      workColor: "#e5e7eb",
      breakColor: "#94a3b8",
      track: "rgba(148,163,184,0.18)",
      glow: "rgba(229,231,235,0.18)",
      center: "radial-gradient(circle at 35% 28%, rgba(255,255,255,0.10) 0%, transparent 62%)"
    },
  ];
  const activePomodoroSkin = pomodoroSkins.find((s) => s.id === pomodoroSkin) || pomodoroSkins[0];

  const hexToRgba = (hex, alpha) => {
    if (!hex || typeof hex !== "string") return `rgba(59,130,246,${alpha})`;
    const clean = hex.replace("#", "");
    const full = clean.length === 3 ? clean.split("").map((ch) => ch + ch).join("") : clean;
    const n = parseInt(full, 16);
    if (Number.isNaN(n)) return `rgba(59,130,246,${alpha})`;
    const r8 = (n >> 16) & 255;
    const g8 = (n >> 8) & 255;
    const b8 = n & 255;
    return `rgba(${r8},${g8},${b8},${alpha})`;
  };

  const stopwatchSkins = [
    { id: "nebula", label: "Nebula Ring", labelAr: "حلقة نيبولا", mode: "ring", primary: "#3b82f6", secondary: "#8b5cf6", radius: 22 },
    { id: "obsidian", label: "Obsidian Edge", labelAr: "أوبسيديان", mode: "card", primary: "#64748b", secondary: "#0f172a", radius: 18 },
    { id: "sunset", label: "Sunset Luxe", labelAr: "غروب لوكس", mode: "prism", primary: "#f59e0b", secondary: "#ec4899", radius: 32 },
    { id: "emerald", label: "Emerald Pro", labelAr: "زمرد برو", mode: "hex", primary: "#10b981", secondary: "#14b8a6", radius: 20 },
    { id: "diamond", label: "Diamond Cut", labelAr: "دايموند كت", mode: "diamond", primary: "#22d3ee", secondary: "#60a5fa", radius: 0, clipPath: "polygon(50% 0%, 90% 15%, 100% 50%, 90% 85%, 50% 100%, 10% 85%, 0% 50%, 10% 15%)" },
    { id: "minimal", label: "Minimal Mono", labelAr: "مينيمال", mode: "split", primary: "#e5e7eb", secondary: "#94a3b8", radius: 14 },
  ];
  const activeStopwatchSkin = stopwatchSkins.find((s) => s.id === stopwatchSkin) || stopwatchSkins[0];
  const skinPrimary = stopwatchSkinPrimary || activeStopwatchSkin.primary;
  const skinSecondary = stopwatchSkinSecondary || activeStopwatchSkin.secondary;
  const skinChip = `linear-gradient(135deg, ${skinPrimary} 0%, ${skinSecondary} 100%)`;
  const skinShellBg = hexToRgba(skinPrimary, 0.10);
  const skinShellBorder = hexToRgba(skinPrimary, 0.48);
  const skinShellShadow = `0 22px 56px ${hexToRgba(skinSecondary, 0.32)}`;
  const skinOuterGlow = "transparent";
  const skinOuterBorder = hexToRgba(skinPrimary, 0.42);
  const stopwatchAnimating = viewMode === "stopwatch" && isRunning && stopwatchAnimated;

  const applyRandomSkin = () => {
    const randomSkin = stopwatchSkins[Math.floor(Math.random() * stopwatchSkins.length)];
    if (!randomSkin) return;
    setStopwatchSkin(randomSkin.id);
    setStopwatchSkinPrimary("");
    setStopwatchSkinSecondary("");
  };

  const ringMode = viewMode === "pomo" ? (activePomodoroSkin.mode || "ring") : (activeStopwatchSkin.mode || "ring");
  const ringAccent = viewMode === "pomo" ? activePomodoroSkin.workColor : skinPrimary;
  const ringAccent2 = viewMode === "pomo" ? activePomodoroSkin.breakColor : skinSecondary;
  const pomodoroShellStyle = ringMode === "card"
    ? {
        inset: 26,
        borderRadius: 34,
        clipPath: "none",
        background: `linear-gradient(145deg, ${hexToRgba(activePomodoroSkin.workColor, 0.18)}, ${hexToRgba(activePomodoroSkin.breakColor, 0.10)})`,
        boxShadow: `0 26px 72px ${hexToRgba(activePomodoroSkin.workColor, 0.22)}, inset 0 1px 0 ${hexToRgba("#ffffff", 0.10)}`
      }
    : ringMode === "prism"
      ? {
          inset: 24,
          borderRadius: 28,
          clipPath: "polygon(14% 0%, 86% 0%, 100% 22%, 100% 78%, 86% 100%, 14% 100%, 0% 78%, 0% 22%)",
          background: `linear-gradient(135deg, ${hexToRgba(activePomodoroSkin.workColor, 0.24)}, ${hexToRgba(activePomodoroSkin.breakColor, 0.12)})`,
          boxShadow: `0 30px 64px ${hexToRgba(activePomodoroSkin.breakColor, 0.20)}, inset 0 0 42px ${hexToRgba(activePomodoroSkin.workColor, 0.18)}`
        }
      : ringMode === "hex"
        ? {
            inset: 22,
            borderRadius: 0,
            clipPath: "polygon(25% 4%, 75% 4%, 96% 50%, 75% 96%, 25% 96%, 4% 50%)",
            background: `linear-gradient(145deg, ${hexToRgba(activePomodoroSkin.workColor, 0.20)}, ${hexToRgba(activePomodoroSkin.breakColor, 0.12)})`,
            boxShadow: `0 24px 56px ${hexToRgba(activePomodoroSkin.workColor, 0.20)}, inset 0 0 38px ${hexToRgba(activePomodoroSkin.breakColor, 0.16)}`
          }
        : ringMode === "split"
          ? {
              inset: 22,
              borderRadius: 34,
              clipPath: "none",
              background: `linear-gradient(90deg, ${hexToRgba(activePomodoroSkin.workColor, 0.18)} 0 50%, ${hexToRgba(activePomodoroSkin.breakColor, 0.18)} 50% 100%)`,
              boxShadow: `0 24px 58px ${hexToRgba(activePomodoroSkin.breakColor, 0.18)}, inset 0 0 44px ${hexToRgba(activePomodoroSkin.workColor, 0.14)}`
            }
          : ringMode === "minimal"
            ? {
                inset: 30,
                borderRadius: 28,
                clipPath: "none",
                background: `linear-gradient(180deg, ${hexToRgba("#ffffff", 0.04)}, ${hexToRgba(activePomodoroSkin.breakColor, 0.08)})`,
                boxShadow: `0 18px 42px ${hexToRgba("#000000", 0.18)}, inset 0 0 0 1px ${hexToRgba("#ffffff", 0.06)}`
              }
            : {
                inset: 14,
                borderRadius: "50%",
                clipPath: "none",
                background: activePomodoroSkin.center,
                boxShadow: `inset 0 0 70px ${hexToRgba(activePomodoroSkin.workColor, 0.18)}`
              };
  const stopwatchFrameStyle = activeStopwatchSkin.mode === "ring"
    ? {
        borderRadius: 40,
        background: `linear-gradient(145deg, ${hexToRgba(skinPrimary, 0.22)}, ${hexToRgba(skinSecondary, 0.14)})`,
        clipPath: "none",
        boxShadow: skinShellShadow
      }
    : activeStopwatchSkin.mode === "prism"
      ? {
          borderRadius: 26,
          background: `linear-gradient(135deg, ${hexToRgba(skinPrimary, 0.24)}, ${hexToRgba(skinSecondary, 0.12)})`,
          clipPath: "polygon(12% 0%, 88% 0%, 100% 18%, 100% 82%, 88% 100%, 12% 100%, 0% 82%, 0% 18%)",
          boxShadow: skinShellShadow,
          transform: "skewY(-1.5deg)"
        }
      : activeStopwatchSkin.mode === "hex"
        ? {
            borderRadius: 0,
            background: `linear-gradient(145deg, ${hexToRgba(skinPrimary, 0.20)}, ${hexToRgba(skinSecondary, 0.12)})`,
            clipPath: "polygon(24% 5%, 76% 5%, 96% 50%, 76% 95%, 24% 95%, 4% 50%)",
            boxShadow: skinShellShadow
          }
        : activeStopwatchSkin.mode === "diamond"
          ? {
              borderRadius: 0,
              background: `linear-gradient(145deg, ${hexToRgba(skinPrimary, 0.20)}, ${hexToRgba(skinSecondary, 0.12)})`,
              clipPath: activeStopwatchSkin.clipPath,
              boxShadow: skinShellShadow
            }
          : activeStopwatchSkin.mode === "split"
            ? {
                borderRadius: 22,
                background: `linear-gradient(90deg, ${hexToRgba(skinPrimary, 0.22)} 0 50%, ${hexToRgba(skinSecondary, 0.18)} 50% 100%)`,
                clipPath: "none",
                boxShadow: skinShellShadow
              }
            : {
                borderRadius: activeStopwatchSkin.radius,
                background: skinShellBg,
                clipPath: activeStopwatchSkin.clipPath || "none",
                boxShadow: skinShellShadow
              };
  const stopwatchInnerBorder = activeStopwatchSkin.mode === "split"
    ? `linear-gradient(90deg, ${hexToRgba(skinPrimary, 0.65)}, ${hexToRgba(skinSecondary, 0.65)})`
    : skinShellBorder;
  const stopwatchProgressBar = `linear-gradient(90deg, ${skinPrimary} 0%, ${skinSecondary} 100%)`;

  // ─── Timer Edit ───
  const onTimerClick = () => {
    if (isRunning || viewMode !== "pomo") return;
    const m = sessionMode === "work" ? workMinutes : breakMinutes;
    const s = sessionMode === "work" ? workSeconds : breakSeconds;
    setEditVal(`${m}:${String(s).padStart(2,'0')}`);
    setEditingTimer(true);
    setTimeout(() => editRef.current?.select(), 30);
  };
  const onTimerDone = () => {
    let m=0,s=0;
    if(editVal.includes(":")){const p=editVal.split(":");m=parseInt(p[0])||0;s=parseInt(p[1])||0;}else{m=parseInt(editVal)||0;}
    const tot=Math.max(1,Math.min(180*60,m*60+s));
    if(sessionMode==="work"){setWorkMinutes(Math.floor(tot/60));setWorkSeconds(tot%60);setRemainingSecs(tot);}
    else{setBreakMinutes(Math.floor(tot/60));setBreakSeconds(tot%60);setRemainingSecs(tot);}
    setEditingTimer(false);
  };

  // ─── Resize ───
  const onResizeStart = (e) => {
    e.preventDefault(); resizingRef.current=true; startXRef.current=e.clientX; startFlexRef.current=leftFlex;
    const onMove=(ev)=>{if(!resizingRef.current||!containerRef.current)return;const dx=ev.clientX-startXRef.current;const ratio=dx/containerRef.current.offsetWidth*2.1;setLeftFlex(Math.max(0.5,Math.min(2.2,startFlexRef.current+(isRTL?-ratio:ratio))));};
    const onUp=()=>{resizingRef.current=false;document.removeEventListener("mousemove",onMove);document.removeEventListener("mouseup",onUp);};
    document.addEventListener("mousemove",onMove);document.addEventListener("mouseup",onUp);
  };

  // ═══ Picker Data ═══
  const HABITS = (habitDefs||[]).filter(h=>h.id!=="recovery" && !h.archived).map(h=>({...h,name:settings.lang==="ar"?(h.nameAr||h.nameEn||h.name):(h.nameEn||h.nameAr||h.name)}));
  const allTasks = tasks || [];
  const allCourses = courseDefs || [];

  let crumbs = [{ id:"root", label:isRTL?"الرئيسية":"Home", path:[] }];
  let items = [];

  if (drillPath.length === 0) {
    items = [
      { id:"tasks", label:isRTL?"المهام":"Tasks", icon:"clipboard-list", isDir:true, count:allTasks.length },
      { id:"habits", label:isRTL?"العادات":"Habits", icon:"target", isDir:true, count:HABITS.length },
      { id:"courses", label:isRTL?"الكورسات":"Courses", icon:"graduation-cap", isDir:true, count:allCourses.length },
    ];
  } else if (drillPath[0] === "tasks") {
    crumbs.push({ id:"tasks", label:isRTL?"المهام":"Tasks", path:["tasks"] });
    items = allTasks.map(t => ({ id:t.id, label:t.title, icon:"clipboard-list", type:"task", isLeaf:true }));
  } else if (drillPath[0] === "habits") {
    crumbs.push({ id:"habits", label:isRTL?"العادات":"Habits", path:["habits"] });
    items = HABITS.map(h => ({ id:h.id, label:h.name, icon:getHabitIcon?getHabitIcon(h.id):(icons[h.id]||"target"), type:"habit", isLeaf:true }));
  } else if (drillPath[0] === "courses") {
    crumbs.push({ id:"courses", label:isRTL?"الكورسات":"Courses", path:["courses"] });
    if (drillPath.length === 1) {
      items = allCourses.map(c => ({ id:c.id, label:c.name, icon:"book-open", color:c.color, isDir:true, count:(c.sessions||[]).length }));
    } else if (drillPath.length === 2) {
      const course = allCourses.find(c => c.id === drillPath[1]);
      if (course) {
        crumbs.push({ id:course.id, label:course.name, path:["courses",course.id] });
        items = (course.sessions||[]).filter(Boolean).map((s,idx) => ({ id:`${course.id}_${idx}`, label:s.name, icon:"layers", color:course.color, type:"session", sessionIdx:idx, isDir:true, count:(s?.subtasks||s?.subs||[]).length }));
      }
    } else if (drillPath.length === 3) {
      const course = allCourses.find(c => c.id === drillPath[1]);
      if (course) {
        crumbs.push({ id:course.id, label:course.name, path:["courses",course.id] });
        const sess = (course.sessions||[])[drillPath[2]];
        if (sess) {
          crumbs.push({ id:drillPath[2], label:sess.name, path:["courses",course.id,drillPath[2]] });
          const st = sess?.subtasks||sess?.subs||[];
          items = st.map((t,idx) => ({ id:`${course.id}_${drillPath[2]}_${idx}`, label:typeof t==='string'?t:(t.text||t.title||"Task"), icon:"check-circle", type:"task", isLeaf:true }));
        }
      }
    }
  }

  const filtered = pickerSearch ? items.filter(x => x.label.toLowerCase().includes(pickerSearch.toLowerCase())) : items;

  const doSelect = (item) => {
    if(["tasks","habits","courses"].includes(item.id)) return;
    let parts = crumbs.map(b=>b.label); if(parts[0]===(isRTL?"الرئيسية":"Home")) parts.shift();
    const pfx = parts.length>0 ? parts.join(" › ")+" › " : "";
    setSelectedItem({ type:item.type||(item.isDir?"course":"task"), id:item.id, label:pfx+item.label, icon:item.icon });
    setShowPicker(false);
  };

  // ═══ Shared Styles ═══
  const glass = { background: bg.card, border:`1px solid ${bg.border}` };
  const modalOverlay = { position:"fixed", inset:0, background:"rgba(0,0,0,0.55)", zIndex:550, display:"flex", alignItems:"center", justifyContent:"center", padding:"20px 20px calc(112px + env(safe-area-inset-bottom, 0px))" };
  const modalBox = { ...glass, borderRadius:16, width:420, maxHeight:"calc(100vh - 160px)", overflowY:"auto", padding:0, boxShadow:"0 24px 80px rgba(0,0,0,0.5)" };

  // ═══ Toggle Component ═══
  const Toggle = ({ on, set }) => (
    <div onClick={()=>set(!on)} style={{ width:42, height:24, borderRadius:12, background:on?accent:bg.border, cursor:"pointer", position:"relative", transition:"background .2s", flexShrink:0 }}>
      <div style={{ width:18, height:18, borderRadius:9, background:"#fff", position:"absolute", top:3, left:on?21:3, transition:"left .2s", boxShadow:"0 1px 3px rgba(0,0,0,0.3)" }} />
    </div>
  );

  // ═══ Number Input ═══
  const NumInput = ({ value, onChange, suffix }) => (
    <div style={{ display:"flex", alignItems:"center", gap:6 }}>
      <input type="number" value={value} onChange={e=>onChange(Math.max(0,parseInt(e.target.value)||0))} style={{ width:56, background:bg.card, border:`1px solid ${bg.border}`, borderRadius:8, padding:"6px 8px", color:bg.text, fontSize:13, outline:"none", textAlign:"center", fontWeight:600 }} />
      <span style={{ fontSize:12, color:bg.muted }}>{suffix}</span>
    </div>
  );

  // ═══ Settings Row ═══
  const SettingsRow = ({ label, children, noBorder }) => (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"12px 20px", borderBottom:noBorder?"none":`1px solid ${bg.border}33`, gap:12 }}>
      <span style={{ fontSize:13, color:bg.text, fontWeight:500 }}>{label}</span>
      {children}
    </div>
  );

  const SettingsSection = ({ title }) => (
    <div style={{ padding:"14px 20px 6px", fontSize:13, fontWeight:700, color:bg.text }}>{title}</div>
  );

  return (
    <div ref={containerRef} className="stride-focus" style={{ 
      display:"grid", 
      gridTemplateColumns:isMobile?"1fr":`minmax(0,${leftFlex}fr) 6px minmax(280px,0.85fr)`, 
      gap:0, 
      alignItems:"stretch", 
      flex:1, 
      minHeight:0,
      height: "100%",
      maxHeight: "calc(100vh - 80px)",
      overflow: "hidden"
    }}>
      <style>{`
        @keyframes swGlowPulse {
          0% { transform: scale(1); filter: saturate(1); }
          50% { transform: scale(1.022); filter: saturate(1.2); }
          100% { transform: scale(1); filter: saturate(1); }
        }
        @keyframes swCoreFloat {
          0% { transform: translateY(0px); }
          50% { transform: translateY(-3px); }
          100% { transform: translateY(0px); }
        }
      `}</style>

      {/* ═══════════ LEFT PANEL ═══════════ */}
      <div className="stride-focus-main" style={{ background:bg.card, border:`1px solid ${bg.border}`, borderRadius:16, display:"flex", flexDirection:"column", height:"100%", position:"relative", overflow: "hidden" }}>

        {/* ── Header ── */}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"0 16px" }}>
          <div style={{ fontSize:17, fontWeight:800, letterSpacing:"-0.3px" }}>{t.pomodoroTitle}</div>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <div style={{ display:"inline-flex", background:bg.surface, border:`1px solid ${bg.border}`, borderRadius:999, padding:3, gap:2 }}>
              <button onClick={()=>{setViewMode("pomo");setIsRunning(false);}} style={{ border:"none", borderRadius:999, padding:"6px 14px", cursor:"pointer", fontSize:12, fontWeight:700, background:viewMode==="pomo"?accent:"transparent", color:viewMode==="pomo"?"#fff":bg.muted, transition:"all .15s" }}>Pomo</button>
              <button onClick={()=>{setViewMode("stopwatch");setIsRunning(false);}} style={{ border:"none", borderRadius:999, padding:"6px 14px", cursor:"pointer", fontSize:12, fontWeight:700, background:viewMode==="stopwatch"?accent:"transparent", color:viewMode==="stopwatch"?"#fff":bg.muted, transition:"all .15s" }}>Stopwatch</button>
            </div>
            {/* ⋯ Menu */}
            <div style={{ position:"relative" }}>
              <button onClick={()=>setShowMenu(v=>!v)} style={{ background:"transparent", border:"none", color:bg.muted, cursor:"pointer", display:"flex", padding:4 }}>
                <LucideIcon name="more-horizontal" size={18} />
              </button>
              {showMenu && (
                <>
                  <div onClick={()=>setShowMenu(false)} style={{ position:"fixed", inset:0, zIndex:99 }} />
                  <div style={{ position:"absolute", right:0, top:"100%", marginTop:4, ...glass, borderRadius:12, padding:"4px 0", minWidth:170, boxShadow:"0 12px 40px rgba(0,0,0,0.5)", zIndex:100 }}>
                    <button onClick={()=>{setShowStats(true);setShowMenu(false);}} style={{ width:"100%", display:"flex", alignItems:"center", gap:10, padding:"10px 14px", border:"none", background:"transparent", color:bg.text, cursor:"pointer", borderRadius:8, fontSize:13, fontWeight:500, transition:"background .12s" }} onMouseEnter={e=>e.currentTarget.style.background=bg.surface} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                      <LucideIcon name="clock" size={15} color={bg.muted} />
                      <span>{isRTL?"الإحصائيات":"Statistics"}</span>
                    </button>
                    <button onClick={()=>{setShowSettings(true);setShowMenu(false);}} style={{ width:"100%", display:"flex", alignItems:"center", gap:10, padding:"10px 14px", border:"none", background:"transparent", color:bg.text, cursor:"pointer", borderRadius:8, fontSize:13, fontWeight:500, transition:"background .12s" }} onMouseEnter={e=>e.currentTarget.style.background=bg.surface} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                      <LucideIcon name="settings" size={15} color={bg.muted} />
                      <span>{isRTL?"إعدادات التركيز":"Focus Settings"}</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* ── Focus Target Link ── */}
        <div style={{ display:"flex", justifyContent:"center", padding: 0 }}>
          <div style={{ position:"relative" }}>
            <button onClick={()=>{setShowPicker(v=>!v);setPickerSearch("");if(!showPicker)setDrillPath([]);}} style={{ display:"flex", alignItems:"center", gap:4, background:"transparent", border:"none", color:selectedItem?accent:bg.muted, cursor:"pointer", fontSize:12, fontWeight:600, padding:"4px 8px", borderRadius:6, transition:"all .15s" }} onMouseEnter={e=>e.currentTarget.style.color=accent} onMouseLeave={e=>{if(!selectedItem)e.currentTarget.style.color=bg.muted;}}>
              <span>{selectedItem ? selectedItem.label : (isRTL?"اختر التركيز":"Focus")}</span>
              <LucideIcon name="chevron-right" size={13} />
            </button>

            {/* ── Picker Dropdown ── */}
            {showPicker && (
              <>
                <div onClick={()=>setShowPicker(false)} style={{ position:"fixed", inset:0, zIndex:149 }} />
                <div style={{ position:"absolute", top:"100%", left:"50%", transform:"translateX(-50%)", marginTop:8, width:280, ...glass, borderRadius:14, padding:0, boxShadow:"0 16px 50px rgba(0,0,0,0.5)", zIndex:150, overflow:"hidden" }}>
                  {/* Breadcrumbs */}
                  <div style={{ display:"flex", alignItems:"center", gap:2, padding:"10px 12px 6px", flexWrap:"wrap" }}>
                    {crumbs.map((bc,i) => (
                      <React.Fragment key={bc.id}>
                        {i>0 && <LucideIcon name={isRTL?"chevron-left":"chevron-right"} size={10} color={bg.muted+"77"} />}
                        <button onClick={()=>{setDrillPath(bc.path);setPickerSearch("");}} style={{ background:i===crumbs.length-1?accent+"15":"transparent", border:"none", color:i===crumbs.length-1?accent:bg.muted, fontSize:11, fontWeight:i===crumbs.length-1?700:500, cursor:"pointer", padding:"2px 6px", borderRadius:4 }}>{bc.label}</button>
                      </React.Fragment>
                    ))}
                  </div>
                  {/* Search */}
                  <div style={{ padding:"0 10px 6px" }}>
                    <div style={{ position:"relative" }}>
                      <LucideIcon name="search" size={12} color={bg.muted} style={{ position:"absolute", left:8, top:"50%", transform:"translateY(-50%)" }} />
                      <input placeholder={isRTL?"بحث...":"Search..."} value={pickerSearch} onChange={e=>setPickerSearch(e.target.value)} style={{ width:"100%", background:bg.card, border:`1px solid ${bg.border}`, borderRadius:8, padding:"7px 8px 7px 28px", fontSize:12, color:bg.text, outline:"none" }} />
                    </div>
                  </div>
                  {/* Items */}
                  <div style={{ maxHeight:240, overflowY:"auto", padding:"0 6px 6px" }}>
                    {filtered.map(item => {
                      const isSel = selectedItem?.id === item.id;
                      const canSel = !["tasks","habits","courses"].includes(item.id);
                      return (
                        <div key={item.id} style={{ display:"flex", alignItems:"center", gap:8, padding:"7px 8px", borderRadius:8, cursor:"pointer", background:isSel?accent+"15":"transparent", transition:"background .12s" }}
                          onMouseEnter={e=>{if(!isSel)e.currentTarget.style.background=bg.surface;}}
                          onMouseLeave={e=>{if(!isSel)e.currentTarget.style.background="transparent";}}
                        >
                          <div onClick={()=>item.isDir&&!item.isLeaf?setDrillPath([...drillPath,item.sessionIdx??item.id]):canSel&&doSelect(item)} style={{ display:"flex", alignItems:"center", gap:8, flex:1, minWidth:0 }}>
                            <div style={{ width:24, height:24, borderRadius:6, background:(item.color||accent)+"15", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                              <LucideIcon name={item.icon} size={13} color={isSel?accent:(item.color||bg.muted)} />
                            </div>
                            <div style={{ flex:1, minWidth:0 }}>
                              <div style={{ fontSize:12, fontWeight:item.isDir?600:400, color:bg.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{item.label}</div>
                              {item.count!==undefined && <div style={{ fontSize:10, color:bg.muted }}>{item.count} {isRTL?"عنصر":"items"}</div>}
                            </div>
                          </div>
                          {canSel && item.isDir && !item.isLeaf && (
                            <button onClick={(e)=>{e.stopPropagation();doSelect(item);}} style={{ background:isSel?accent:"transparent", border:`1px solid ${isSel?accent:bg.border}`, color:isSel?"#fff":bg.muted, padding:"3px 8px", borderRadius:999, fontSize:10, fontWeight:600, cursor:"pointer" }}>{isRTL?"تحديد":"Select"}</button>
                          )}
                          {item.isDir && <div onClick={()=>setDrillPath([...drillPath,item.sessionIdx??item.id])} style={{ cursor:"pointer", color:bg.muted, display:"flex" }}><LucideIcon name={isRTL?"chevron-left":"chevron-right"} size={13} /></div>}
                        </div>
                      );
                    })}
                    {!filtered.length && <div style={{ fontSize:11, color:bg.muted, padding:12, textAlign:"center" }}>{isRTL?"لا توجد عناصر":"No items"}</div>}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* ── Timer Area ── */}
        <div className="stride-focus-timer" style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", minHeight:0 }}>
          <div
            style={{ position:"relative", width:R*2, height:R*2 }}
            onMouseEnter={() => setTimerHover(true)}
            onMouseLeave={() => setTimerHover(false)}
          >
            {viewMode === "pomo" ? (
              <>
                {ringMode === "ring" ? (
                  <svg width={R*2} height={R*2} style={{ transform:"rotate(-90deg)", filter:isRunning?`drop-shadow(0 0 14px ${activePomodoroSkin.glow})`:"none", transition:"filter .3s" }}>
                    <circle cx={R} cy={R} r={r} fill="none" stroke={activePomodoroSkin.track} strokeWidth={sw} />
                    <circle cx={R} cy={R} r={r} fill="none" stroke={sessionMode==="work" ? activePomodoroSkin.workColor : activePomodoroSkin.breakColor} strokeWidth={sw} strokeDasharray={C} strokeDashoffset={C*(1-progress)} strokeLinecap="round" style={{ transition: "stroke-dashoffset 0.5s linear" }} />
                  </svg>
                ) : (
                  <div
                    style={{
                      position:"absolute",
                      ...pomodoroShellStyle,
                      border:`1px solid ${activePomodoroSkin.track}`,
                      
                      animation: isRunning ? "swGlowPulse 2.8s ease-in-out infinite" : "none"
                    }}
                  />
                )}
              </>
            ) : (
              <>
                <div style={{ position:"absolute", inset:14, borderRadius:activeStopwatchSkin.mode === "ring" ? "50%" : stopwatchFrameStyle.borderRadius, border:`1px solid ${skinOuterBorder}`, background:skinOuterGlow, boxShadow:`inset 0 0 70px ${skinShellBorder}`, animation: stopwatchAnimating ? "swGlowPulse 2.6s ease-in-out infinite" : "none", clipPath: activeStopwatchSkin.mode === "diamond" ? activeStopwatchSkin.clipPath : activeStopwatchSkin.mode === "hex" ? "polygon(24% 5%, 76% 5%, 96% 50%, 76% 95%, 24% 95%, 4% 50%)" : "none" }} />
                <div style={{ position:"absolute", inset:0, borderRadius:activeStopwatchSkin.mode === "ring" ? "50%" : stopwatchFrameStyle.borderRadius, border:`1px solid ${bg.border}44`, boxShadow:`0 0 42px ${skinShellBorder}`, clipPath: activeStopwatchSkin.mode === "diamond" ? activeStopwatchSkin.clipPath : stopwatchFrameStyle.clipPath || "none", opacity: activeStopwatchSkin.mode === "minimal" ? 0.65 : 1 }} />
              </>
            )}
            {viewMode === "pomo" && (
              <div style={{ position:"absolute", inset: pomodoroShellStyle.inset || 14, borderRadius: ringMode === "ring" ? "50%" : pomodoroShellStyle.borderRadius, border:`1px solid ${activePomodoroSkin.track}`, background: ringMode === "split" ? activePomodoroSkin.center : activePomodoroSkin.center, pointerEvents:"none", clipPath: pomodoroShellStyle.clipPath || "none", boxShadow: `inset 0 0 0 1px ${hexToRgba("#ffffff", 0.05)}` }} />
            )}
            <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center", flexDirection:"column" }}>
              <div style={{ display:"flex", alignItems:"center", gap:20, position: "relative" }}>
                {/* Adjust Buttons (Hover only) */}
                {viewMode === "pomo" && (
                  <button 
                    onClick={() => { setRemainingSecs(s => Math.max(adjustAmount, s - adjustAmount)); }}
                    style={{ background:"transparent", border:"none", color:activePomodoroSkin.workColor, fontSize:28, fontWeight:300, cursor:"pointer", padding:10, opacity:timerHover?0.9:0, transition:"all .2s", transform:timerHover?"none":"translateX(10px)", pointerEvents:timerHover?"auto":"none" }}
                  >
                    -
                  </button>
                )}

                {editingTimer ? (
                  <input ref={editRef} type="text" value={editVal} onChange={e=>setEditVal(e.target.value)} onBlur={onTimerDone} onKeyDown={e=>{if(e.key==="Enter")onTimerDone();if(e.key==="Escape")setEditingTimer(false);}} style={{ fontSize:52, fontWeight:300, fontVariantNumeric:"tabular-nums", textAlign:"center", background:"transparent", border:`2px solid ${accent}`, borderRadius:12, color:bg.text, width:160, outline:"none", letterSpacing:2 }} />
                ) : (
                  viewMode === "pomo" ? (
                    <div onClick={onTimerClick} title={isAr?"اضغط لتعديل":"Click to edit"} style={{ fontSize:64, fontWeight:300, fontVariantNumeric:"tabular-nums", letterSpacing:2, cursor:isRunning?"default":"pointer", userSelect:"none", lineHeight:1 }}>
                      {fmt(remainingSecs)}
                    </div>
                  ) : (
                    <div style={{ minWidth:isMobile?240:320, padding:isMobile?"18px 18px":"24px 30px", borderRadius:stopwatchFrameStyle.borderRadius, border:`1px solid ${stopwatchInnerBorder}`, background:stopwatchFrameStyle.background, boxShadow:stopwatchFrameStyle.boxShadow, textAlign:"center", clipPath: stopwatchFrameStyle.clipPath || "none", animation: stopwatchAnimating ? "swCoreFloat 2.1s ease-in-out infinite" : "none", transform: stopwatchFrameStyle.transform || "none" }}>
                      <div style={{ fontSize:11, letterSpacing:2, textTransform:"uppercase", color:bg.muted, fontWeight:800, marginBottom:6 }}>{isAr ? "ستوب واتش" : "Stopwatch"}</div>
                      <div style={{ fontSize:isMobile?58:78, fontWeight:300, fontVariantNumeric:"tabular-nums", letterSpacing:2, color:bg.text, lineHeight:1 }}>
                        {fmt(stopwatchSecs)}
                      </div>
                      <div style={{ marginTop:10, height:4, width:"100%", borderRadius:999, background:`${hexToRgba("#ffffff", 0.07)}`, overflow:"hidden" }}>
                        <div style={{ width:`${Math.max(8, Math.min(100, Math.round((stopwatchSecs % 60) / 60 * 100)))}%`, height:"100%", borderRadius:999, background:stopwatchProgressBar, boxShadow:`0 0 14px ${hexToRgba(skinPrimary, 0.32)}` }} />
                      </div>
                      <div style={{ marginTop:8, fontSize:12, color:bg.muted, fontWeight:700 }}>
                        {isRunning ? (isAr ? "جارٍ التشغيل" : "Running") : (stopwatchSecs > 0 ? (isAr ? "موقوف" : "Paused") : (isAr ? "جاهز" : "Ready"))}
                      </div>
                    </div>
                  )
                )}

                {viewMode === "pomo" && (
                  <button 
                    onClick={() => { setRemainingSecs(s => s + adjustAmount); }}
                    style={{ background:"transparent", border:"none", color:activePomodoroSkin.workColor, fontSize:28, fontWeight:300, cursor:"pointer", padding:10, opacity:timerHover?0.9:0, transition:"all .2s", transform:timerHover?"none":"translateX(-10px)", pointerEvents:timerHover?"auto":"none" }}
                  >
                    +
                  </button>
                )}
              </div>

              {/* Time Range (Hover only) */}
              <div style={{ 
                marginTop: 8, 
                fontSize: 12, 
                color: bg.muted, 
                fontWeight: 600, 
                opacity: timerHover ? 1 : 0, 
                transition: "all .3s",
                transform: timerHover ? "none" : "translateY(-5px)",
                display: viewMode === "pomo" ? "block" : "none"
              }}>
                {(() => {
                  const now = new Date();
                  const end = new Date(now.getTime() + (remainingSecs * 1000));
                  const f = (d) => fmtDateTime(d, settings);
                  return `${f(now)}-${f(end)}`;
                })()}
              </div>

              {!isRunning && ((viewMode === 'pomo' && elapsed > 0) || (viewMode === 'stopwatch' && stopwatchSecs > 0)) && (
                <div style={{ fontSize: 10, color: bg.muted, marginTop: 12, fontWeight: 800, textTransform: "uppercase", letterSpacing: 2 }}>{isAr ? "موقف مؤقتاً" : "Paused"}</div>
              )}
            </div>
          </div>
        </div>

        {/* ── Start/Stop Buttons (Context-Aware Visibility) ── */}
        <div style={{ display:"flex", flexDirection: "column", alignItems: "center", justifyContent:"center", padding:"0 16px 12px", gap: 10, flexShrink: 0, marginTop: -15 }}>
          {isRunning ? (
            <button 
              onClick={() => { setIsRunning(false); stopAlert(); }} 
              style={{ minWidth:200, background:"transparent", border:`1px solid ${accent}`, borderRadius:999, color:accent, padding:"12px 32px", fontSize:15, fontWeight:800, cursor:"pointer", transition:"all .2s" }}
            >
              {isAr ? "إيقاف مؤقت" : "Pause"}
            </button>
          ) : ((viewMode === 'pomo' && elapsed > 0) || (viewMode === 'stopwatch' && stopwatchSecs > 0)) ? (
             <div style={{ flex:1, overflowY:"auto", display:"flex", flexDirection:"column", gap:10, width: "100%", alignItems: "center" }}>
                <button 
                  onClick={() => { setIsRunning(true); stopAlert(); }} 
                  style={{ minWidth:200, background:accent, border:"none", borderRadius:999, color:"#fff", padding:"12px 32px", fontSize:15, fontWeight:800, cursor:"pointer", transition:"all .2s", boxShadow: `0 4px 12px ${accent}44` }}
                >
                  {isAr ? "استمرار" : (viewMode === "stopwatch" ? "Resume Stopwatch" : "Continue")}
                </button>
                <button 
                  onClick={() => {
                    finalizeCurrentSession({ reset: true });
                    stopAlert();
                  }} 
                  style={{ minWidth:200, background:"transparent", border:`1px solid ${bg.border}`, borderRadius:999, color:bg.muted, padding:"12px 32px", fontSize:14, fontWeight:700, cursor:"pointer", transition:"all .2s" }}
                >
                  {isAr ? "حفظ وإنهاء الجلسة" : "Save & End Session"}
                </button>
             </div>
          ) : (
            <button 
              onClick={() => { setIsRunning(true); stopAlert(); }} 
              style={{ minWidth:200, background:accent, border:"none", borderRadius:999, color:"#fff", padding:"12px 32px", fontSize:16, fontWeight:900, cursor:"pointer", transition:"all .2s", boxShadow: `0 6px 20px ${accent}44` }}
            >
              {isAr ? (viewMode === "stopwatch" ? "ابدأ ستوب واتش" : "ابدأ التركيز") : (viewMode === "stopwatch" ? "Start Stopwatch" : "Start Focus")}
            </button>
          )}
        </div>

        {/* Presets + sound, under the timer */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, flexWrap: "wrap", padding: "0 12px 14px", flexShrink: 0 }}>
          {[[25,5],[50,10],[90,15]].map(([w,b]) => {
            const active = workMinutes === w && breakMinutes === b;
            return (
              <button key={`${w}/${b}`} type="button" disabled={isRunning}
                onClick={() => { setWorkMinutes(w); setWorkSeconds(0); setBreakMinutes(b); setBreakSeconds(0); setShortBreak(b); if (sessionMode === "work") setRemainingSecs(w * 60); }}
                style={{ minHeight: 34, padding: "6px 11px", borderRadius: 8, border: `1px solid ${active ? accent : bg.border}`, background: active ? accent + "1c" : "transparent", color: active ? accent : bg.muted, fontSize: 12, fontWeight: 700, cursor: isRunning ? "default" : "pointer", fontFamily: "inherit", fontVariantNumeric: "tabular-nums" }}>
                {w} / {b}
              </button>
            );
          })}
          <select aria-label={isAr ? "صوت التنبيه" : "Alert sound"} value={pomoSoundId || ""} onChange={e => { setPomoSoundId(e.target.value); playTone && playTone(e.target.value); }}
            style={{ minHeight: 34, padding: "6px 8px", borderRadius: 8, border: `1px solid ${bg.border}`, background: bg.surface, color: bg.text, fontSize: 12, fontWeight: 600, fontFamily: "inherit" }}>
            {(DEFAULT_SOUNDS || []).map(s => <option key={s.id} value={s.id}>{isAr && s.labelAr ? s.labelAr : s.label}</option>)}
          </select>
        </div>

        {/* Today's real tasks/habits, selectable as the focus target */}
        {(() => {
          const localTodayKey = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; })();
          const todayOpen = (tasks || []).filter(x => !x.done && x.dueDate === localTodayKey);
          const openAll = (tasks || []).filter(x => !x.done);
          const rows = (todayOpen.length ? todayOpen : openAll).slice(0, 6);
          return (
            <div style={{ padding: "0 14px 14px", flexShrink: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 800, color: bg.text }}>{isAr ? "مهام اليوم" : "Today's tasks"}</span>
                <span style={{ fontSize: 12, color: bg.muted, fontVariantNumeric: "tabular-nums" }}>{todayOpen.length} / {openAll.length}</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(2,minmax(0,1fr))", gap: 6 }}>
                {rows.length === 0 && <div style={{ display: "flex", alignItems: "center", minHeight: 38, padding: "7px 10px", border: `1px solid ${bg.border}`, borderRadius: 8, fontSize: 13, color: bg.muted }}>{isAr ? "لا مهام مفتوحة" : "No open tasks"}</div>}
                {rows.map(task => {
                  const sel = selectedItem?.id === task.id;
                  return (
                    <button key={task.id} type="button" onClick={() => setSelectedItem(sel ? null : { type: "task", id: task.id, label: task.title, icon: "check-circle" })}
                      style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 38, padding: "7px 10px", background: sel ? accent + "1c" : bg.surface, border: `1px solid ${sel ? accent : bg.border}`, borderRadius: 8, cursor: "pointer", color: bg.text, fontSize: 13, fontWeight: 600, textAlign: "start", fontFamily: "inherit" }}>
                      <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{task.title}</span>
                      {task.dueDate && <span style={{ fontSize: 11, color: bg.muted, fontVariantNumeric: "tabular-nums" }}>{task.dueDate}</span>}
                    </button>
                  );
                })}
              </div>
              {HABITS.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                  {HABITS.slice(0, 8).map(h => {
                    const done = Boolean((habits || {})[localTodayKey]?.[h.id]);
                    return (
                      <span key={h.id} style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 32, padding: "5px 9px", border: `1px solid ${done ? "#16a34a" : bg.border}`, borderRadius: 8, fontSize: 12, fontWeight: 600, color: bg.text }}>
                        <span style={{ width: 8, height: 8, borderRadius: "50%", background: done ? "#16a34a" : bg.muted }} />
                        {isAr ? (h.nameAr || h.nameEn || h.name) : (h.nameEn || h.nameAr || h.name)}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}
      </div>

      {/* ═══ Resize ═══ */}
      {!isMobile && <div onMouseDown={onResizeStart} style={{ width:6, cursor:"col-resize", display:"flex", alignItems:"center", justifyContent:"center", userSelect:"none", zIndex:2 }}><div style={{ width:3, height:36, borderRadius:3, background:bg.border }} /></div>}

      {/* ═══════════ RIGHT PANEL ═══════════ */}
      <div style={{ background:bg.card, border:`1px solid ${bg.border}`, borderRadius:12, padding:isMobile?"var(--mob-p)":"14px", display:"flex", flexDirection:"column", height:"100%", gap: 12, boxShadow: "0 8px 32px rgba(0,0,0,0.2)", overflow: "hidden" }}>
        <div style={{ flexShrink: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <div style={{ fontSize:16, fontWeight:900, letterSpacing:"-0.5px", color: bg.text }}>{isAr? "نظرة عامة" : "Overview"}</div>
            <div style={{ padding: 8, background: accent + "15", borderRadius: 12 }}>
              <LucideIcon name="bar-chart-3" size={18} color={accent} />
            </div>
          </div>

          {/* Stats Grid */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(4,minmax(0,1fr))", gap:8 }}>
            {[
              { l:isAr?"بومو اليوم":"Today's Pomo", v:String(todayPomo), icon: "flame", color: "#f59e0b", bg: "rgba(245, 158, 11, 0.05)" },
              { l:isAr?"التركيز":"Focus", v:fmtF(todayFocusSecs), icon: "timer", color: accent, bg: accent + "08" },
              { l:isAr?"الإجمالي":"Total Count", v:String(totalPomo), icon: "zap", color: "#8b5cf6", bg: "rgba(139, 92, 246, 0.05)" },
              { l:isAr?"إجمالي التركيز":"Total Focus", v:fmtF(totalFocusSecs), icon: "award", color: "#ec4899", bg: "rgba(236, 72, 153, 0.05)" },
            ].map(c => (
              <div key={c.l} style={{ background:c.bg, border:`1px solid ${c.color}22`, borderRadius:10, padding:"10px", display: "flex", flexDirection: "column", gap: 4, position: "relative", overflow: "hidden", transition: "transform 0.2s" }} onMouseEnter={e => e.currentTarget.style.transform = "translateY(-2px)"} onMouseLeave={e => e.currentTarget.style.transform = "none"}>
                <div style={{ position: "absolute", top: -10, right: -10, opacity: 0.05 }}>
                  <LucideIcon name={c.icon} size={60} color={c.color} />
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, opacity: 0.8 }}>
                  <LucideIcon name={c.icon} size={13} color={c.color} />
                  <span style={{ fontSize:10, fontWeight:800, textTransform: "uppercase", letterSpacing: "0.05em", color: bg.muted }}>{c.l}</span>
                </div>
                <div style={{ fontSize:18, fontWeight:900, color: c.color, letterSpacing: "-0.5px" }}>{c.v}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Focus Record */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, gap: 16, overflow: "hidden" }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
            <div style={{ fontSize:15, fontWeight:900, letterSpacing: "-0.2px" }}>{isAr?"سجل الجلسات":"Session Records"}</div>
            <button onClick={()=>{setRecords([]);setNoteDrafts({});}} style={{ background:"transparent", border:`1px solid ${bg.border}44`, borderRadius:10, color:bg.muted, padding:"6px 14px", fontSize:11, fontWeight:800, cursor:"pointer", transition: "all 0.2s" }} onMouseEnter={e => { e.currentTarget.style.borderColor = accent; e.currentTarget.style.color = accent; }} onMouseLeave={e => { e.currentTarget.style.borderColor = bg.border + "44"; e.currentTarget.style.color = bg.muted; }}>
              {isAr?"مسح الكل":"Clear All"}
            </button>
          </div>

          <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
            {[{k:"all",l:isAr?"الكل":"All"},{k:"today",l:isAr?"اليوم":"Today"},{k:"selected",l:isAr?"تاريخ محدد":"By Date"}].map((f) => (
              <button
                key={f.k}
                onClick={() => setRecordsFilter(f.k)}
                style={{
                  border: `1px solid ${recordsFilter === f.k ? accent : `${bg.border}55`}`,
                  background: recordsFilter === f.k ? `${accent}22` : "transparent",
                  color: recordsFilter === f.k ? accent : bg.muted,
                  borderRadius: 999,
                  padding: "5px 11px",
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: "pointer"
                }}
              >
                {f.l}
              </button>
            ))}
            {recordsFilter === "selected" && (
              <input
                type="date"
                value={recordsDate}
                onChange={(e) => setRecordsDate(e.target.value)}
                style={{ background:bg.surface, border:`1px solid ${bg.border}`, borderRadius:10, color:bg.text, padding:"4px 8px", fontSize:12 }}
              />
            )}
          </div>
          
          <div className="stats-scroll-smooth" style={{ display:"flex", flexDirection:"column", gap:10, overflowY:"auto", paddingRight:6 }}>
            {filteredRecords.map(rec => (
              <div key={rec.id} style={{ display:"flex", alignItems:"center", gap:14, background:"rgba(255,255,255,0.02)", border:`1px solid ${bg.border}15`, borderRadius:18, padding:"14px", transition: "all 0.2s" }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.04)"} onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.02)"}>
                <div style={{ width:40, height:40, borderRadius:14, background:accent + "11", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, border: `1px solid ${accent}25` }}>
                   <LucideIcon name="check-circle-2" size={18} color={accent} />
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:14, fontWeight:800, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", color: bg.text }}>{rec.label}</div>
                  <div style={{ fontSize:11, color:bg.muted, fontWeight:600, marginTop: 2 }}>
                    {new Date(rec.startedAt).toLocaleDateString([], { year:"numeric", month:"short", day:"numeric" })} • {fmtDateTime(rec.startedAt, settings)}
                  </div>
                  <div style={{ marginTop: 8, display:"flex", gap:6, alignItems:"center" }}>
                    <input
                      type="text"
                      placeholder={isAr ? "أضف ملاحظة للجلسة" : "Add session note"}
                      value={noteDrafts[rec.id] ?? rec.note ?? ""}
                      onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [rec.id]: e.target.value }))}
                      style={{ flex:1, minWidth:0, background:bg.surface, border:`1px solid ${bg.border}`, borderRadius:9, color:bg.text, padding:"6px 8px", fontSize:11 }}
                    />
                    <button
                      onClick={() => {
                        const nextNote = noteDrafts[rec.id] ?? rec.note ?? "";
                        updateRecordNote?.(rec.id, nextNote);
                      }}
                      style={{ border:`1px solid ${accent}77`, background:`${accent}22`, color:accent, borderRadius:9, padding:"6px 10px", fontSize:10, fontWeight:800, cursor:"pointer" }}
                    >
                      {isAr ? "حفظ" : "Save"}
                    </button>
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
                  <button
                    onClick={() => {
                      setRecords((prev) => (Array.isArray(prev) ? prev.filter((item) => item.id !== rec.id) : prev));
                      setNoteDrafts((prev) => {
                        const next = { ...prev };
                        delete next[rec.id];
                        return next;
                      });
                    }}
                    title={isAr ? "مسح الجلسة" : "Delete session"}
                    style={{ background:"transparent", border:`1px solid ${bg.border}66`, color:bg.muted, borderRadius:8, width:24, height:24, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer" }}
                  >
                    <LucideIcon name="trash-2" size={12} />
                  </button>
                  <div style={{ fontSize:14, color:accent, fontWeight:900 }}>{fmtF(rec.durationSec)}</div>
                  <div style={{ fontSize:9, color:bg.muted, fontWeight:700, textTransform: "uppercase" }}>{rec.mode === "stopwatch" ? "STOPWATCH" : (isAr ? "بومودورو" : "POMO")}</div>
                </div>
              </div>
            ))}
            {!filteredRecords.length && (
              <div style={{ display:"flex", alignItems:"center", gap:8, minHeight:44, padding:"8px 10px", color:bg.muted, border:`1px solid ${bg.border}`, borderRadius:9 }}>
                <LucideIcon name="coffee" size={16} color={accent} />
                <span style={{ fontSize:13, fontWeight:700, color: bg.text }}>{isAr?"لا توجد سجلات لهذا الفلتر":"No records for this filter"}</span>
                <span style={{ fontSize:12, fontVariantNumeric:"tabular-nums" }}>0 / {(records || []).length}</span>
              </div>
            )}
          </div>
          {(() => {
            const days = Array.from({ length: 7 }, (_, i) => {
              const d = new Date(); d.setDate(d.getDate() - (6 - i));
              const key = dateKey(d.getTime());
              const secs = (records || []).filter(r => dateKey(r.startedAt) === key).reduce((n, r) => n + (Number(r.durationSec) || 0), 0);
              const count = (records || []).filter(r => dateKey(r.startedAt) === key).length;
              return { key, d, secs, count };
            });
            const max = Math.max(60, ...days.map(x => x.secs));
            return (
              <div style={{ flexShrink: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 800, color: bg.text }}>{isAr ? "آخر ٧ أيام" : "Last 7 days"}</span>
                  <span style={{ fontSize: 12, color: bg.muted, fontVariantNumeric: "tabular-nums" }}>{fmtF(days.reduce((n, x) => n + x.secs, 0))}</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                  {days.map(x => (
                    <div key={x.key} style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 30 }}>
                      <span style={{ width: 64, fontSize: 11, color: bg.muted, fontVariantNumeric: "tabular-nums" }}>{x.d.toLocaleDateString(isAr ? "ar-EG" : "en-US", { weekday: "short", day: "numeric" })}</span>
                      <span style={{ flex: 1, height: 10, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 5, overflow: "hidden" }}>
                        <span style={{ display: "block", height: "100%", width: `${Math.round((x.secs / max) * 100)}%`, background: accent }} />
                      </span>
                      <span style={{ width: 70, textAlign: "end", fontSize: 11, fontWeight: 700, color: bg.text, fontVariantNumeric: "tabular-nums" }}>{x.count} · {fmtF(x.secs)}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* ── Focus Settings Modal (Redesign) ── */}
      {showSettings && (
        <div style={modalOverlay}>
          <div style={{ ...modalBox, width: 440, padding: 0 }}>
            <div style={{ padding: "24px", borderBottom: `1px solid ${bg.border}33`, display: "flex", justifyContent: "space-between", alignItems: "center", background: "transparent" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ background: accent + "15", padding: 10, borderRadius: 14 }}>
                  <LucideIcon name="settings-2" size={20} color={accent} />
                </div>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 900 }}>{isAr ? "إعدادات التركيز" : "Focus Settings"}</div>
                  <div style={{ fontSize: 11, color: bg.muted }}>{isAr ? "قم بتخصيص تجربتك الفريدة" : "Customize your focus experience"}</div>
                </div>
              </div>
              <button onClick={() => setShowSettings(false)} style={{ background: bg.surface, border: `1px solid ${bg.border}44`, color: bg.text, cursor: "pointer", width: 32, height: 32, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", transition: "all .2s" }} onMouseEnter={e => e.currentTarget.style.background = bg.border + "44"} onMouseLeave={e => e.currentTarget.style.background = bg.surface}>
                <LucideIcon name="x" size={16} />
              </button>
            </div>

            <div style={{ padding:"16px 20px", display:"flex", flexDirection:"column", gap:20, minWidth:0, height: "100%", overflow: "hidden" }}>
              {/* Section: Timer Configuration */}
              <SettingsSection title={isAr ? "العداد الفواصل" : "Timer & Cycles"} />
              <div style={{ background: bg.surface + "55", borderRadius: 18, margin: "0 12px", border: `1px solid ${bg.border}15` }}>
                <SettingsRow label={isAr ? "مدة التركيز" : "Pomo Duration"}>
                  <NumInput value={workMinutes} onChange={v=>{setWorkMinutes(v);if(!isRunning&&sessionMode==="work")setRemainingSecs(v*60);}} suffix={isAr ? "دقيقة" : "Min"} />
                </SettingsRow>
                <SettingsRow label={isAr ? "استراحة قصيرة" : "Short Break"}>
                  <NumInput value={shortBreak} onChange={v=>{setShortBreak(v);setBreakMinutes(v);if(!isRunning&&sessionMode==="break")setRemainingSecs(v*60);}} suffix={isAr ? "دقيقة" : "Min"} />
                </SettingsRow>
                <SettingsRow label={isAr ? "استراحة طويلة" : "Long Break"}>
                  <NumInput value={longBreak} onChange={setLongBreak} suffix={isAr ? "دقيقة" : "Min"} />
                </SettingsRow>
                <SettingsRow label={isAr ? "فواصل للاستراحة الطويلة" : "Pomos per long break"} noBorder>
                  <NumInput value={pomosPerLong} onChange={setPomosPerLong} suffix={isAr ? "جولات" : "Pomos"} />
                </SettingsRow>
              </div>

              <SettingsSection title={isAr ? "تصاميم تايمر البومودورو" : "Pomodoro Skins"} />
              <div style={{ margin: "0 12px", display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                {pomodoroSkins.map((skin) => {
                  const active = activePomodoroSkin.id === skin.id;
                  return (
                    <button
                      key={skin.id}
                      onClick={() => setPomodoroSkin(skin.id)}
                      style={{
                        border:`1px solid ${active ? skin.workColor : `${bg.border}55`}`,
                        background: active ? `${skin.workColor}18` : `${bg.surface}99`,
                        color:bg.text,
                        borderRadius:14,
                        padding:"10px 11px",
                        cursor:"pointer",
                        textAlign:"left",
                        display:"flex",
                        flexDirection:"column",
                        gap:7
                      }}
                    >
                      <div style={{ height:26, borderRadius:8, background:`linear-gradient(135deg, ${skin.workColor} 0%, ${skin.breakColor} 100%)`, border:`1px solid ${bg.border}44` }} />
                      <div style={{ fontSize:11, fontWeight:800, color: active ? skin.workColor : bg.text }}>{isAr ? skin.labelAr : skin.label}</div>
                    </button>
                  );
                })}
              </div>

              {/* Section: Interaction & Hover */}
              <SettingsSection title={isAr ? "التفاعل والتعديل" : "Interaction & Adjustments"} />
              <div style={{ background: bg.surface + "55", borderRadius: 18, margin: "0 12px", border: `1px solid ${bg.border}15` }}>
                <SettingsRow label={isAr ? "مقدار التعديل السريع" : "Quick Adjust Amount"}>
                  <div style={{ display: "flex", background: bg.card, borderRadius: 10, padding: 4, gap: 4, border: `1px solid ${bg.border}33` }}>
                    {[1, 5, 10].map(m => (
                      <button key={m} onClick={() => setAdjustAmount(m * 60)} style={{ border: "none", borderRadius: 8, padding: "6px 12px", fontSize: 11, fontWeight: 700, cursor: "pointer", background: adjustAmount === m * 60 ? accent : "transparent", color: adjustAmount === m * 60 ? "#fff" : bg.muted, transition: "all .2s" }}>
                        {m}{isAr ? "د" : "m"}
                      </button>
                    ))}
                  </div>
                </SettingsRow>
                <SettingsRow label={isAr ? "بدء الاستراحة آلياً" : "Auto-Start Break"}>
                  <Toggle on={autoStartBreak} set={setAutoStartBreak} />
                </SettingsRow>
                <SettingsRow label={isAr ? "بدء التركيز آلياً" : "Auto-Start Next Pomo"} noBorder>
                  <Toggle on={autoStartWork} set={setAutoStartWork} />
                </SettingsRow>
              </div>

              <SettingsSection title={isAr ? "ستايل الستوب واتش" : "Stopwatch Skins"} />
              <div style={{ background: bg.surface + "55", borderRadius: 18, margin: "0 12px", border: `1px solid ${bg.border}15`, padding: "8px 0" }}>
                <SettingsRow label={isAr ? "تغيير عشوائي للشكل" : "Random Skin"}>
                  <button
                    onClick={applyRandomSkin}
                    style={{ border:`1px solid ${accent}88`, background:`${accent}22`, color:accent, borderRadius:10, padding:"7px 12px", fontSize:11, fontWeight:800, cursor:"pointer" }}
                  >
                    {isAr ? "Random" : "Random"}
                  </button>
                </SettingsRow>
                <SettingsRow label={isAr ? "الحركة أثناء التشغيل" : "Animated while running"}>
                  <Toggle on={stopwatchAnimated} set={setStopwatchAnimated} />
                </SettingsRow>
                <SettingsRow label={isAr ? "اللون الأساسي" : "Primary color"}>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <input type="color" value={skinPrimary} onChange={(e) => setStopwatchSkinPrimary(e.target.value)} style={{ width:34, height:28, border:"none", background:"transparent", cursor:"pointer" }} />
                    <button onClick={() => setStopwatchSkinPrimary("")} style={{ border:`1px solid ${bg.border}`, background:"transparent", color:bg.muted, borderRadius:8, padding:"5px 9px", fontSize:10, fontWeight:700, cursor:"pointer" }}>{isAr ? "افتراضي" : "Default"}</button>
                  </div>
                </SettingsRow>
                <SettingsRow label={isAr ? "اللون الثانوي" : "Secondary color"} noBorder>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <input type="color" value={skinSecondary} onChange={(e) => setStopwatchSkinSecondary(e.target.value)} style={{ width:34, height:28, border:"none", background:"transparent", cursor:"pointer" }} />
                    <button onClick={() => setStopwatchSkinSecondary("")} style={{ border:`1px solid ${bg.border}`, background:"transparent", color:bg.muted, borderRadius:8, padding:"5px 9px", fontSize:10, fontWeight:700, cursor:"pointer" }}>{isAr ? "افتراضي" : "Default"}</button>
                  </div>
                </SettingsRow>
              </div>

              <div style={{ margin: "10px 12px 0", display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                {stopwatchSkins.map((skin) => {
                  const active = (activeStopwatchSkin.id === skin.id);
                  return (
                    <button
                      key={skin.id}
                      onClick={() => {
                        setStopwatchSkin(skin.id);
                        setStopwatchSkinPrimary("");
                        setStopwatchSkinSecondary("");
                      }}
                      style={{
                        border:`1px solid ${active ? accent : `${bg.border}55`}`,
                        background: active ? `${accent}16` : `${bg.surface}99`,
                        color:bg.text,
                        borderRadius:14,
                        padding:"10px 11px",
                        cursor:"pointer",
                        textAlign:"left",
                        display:"flex",
                        flexDirection:"column",
                        gap:7
                      }}
                    >
                      <div style={{ height:26, borderRadius:8, background:`linear-gradient(135deg, ${skin.primary} 0%, ${skin.secondary} 100%)`, border:`1px solid ${bg.border}44` }} />
                      <div style={{ fontSize:11, fontWeight:800, color: active ? accent : bg.text }}>{isAr ? skin.labelAr : skin.label}</div>
                    </button>
                  );
                })}
              </div>

              {/* Section: Professional Sounds */}
              <SettingsSection title={isAr ? "الأصوات والتنبيهات" : "Notification Sounds"} />
              <div style={{ background: bg.surface + "55", borderRadius: 18, margin: "0 12px", border: `1px solid ${bg.border}15`, padding: "4px 0" }}>
                <SettingsRow label={isAr ? "قوة الصوت" : "Volume Level"}>
                   <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, maxWidth: 120 }}>
                     <LucideIcon name="volume-2" size={14} color={bg.muted} />
                     <input type="range" min="0" max="1" step="0.1" value={pomoVolume} onChange={e => setPomoVolume(parseFloat(e.target.value))} style={{ width: "100%", accentColor: accent, cursor: "pointer" }} />
                   </div>
                </SettingsRow>
                <SettingsRow label={isAr ? "تنبيه مستمر (كل 10ث)" : "Continuous Alert"} noBorder>
                  <Toggle on={pomoRepeatAlert} set={setPomoRepeatAlert} />
                </SettingsRow>
              </div>

              <div style={{ margin: "12px 12px 0", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, maxHeight: 240, overflowY: "auto", paddingRight: 4 }}>
                {DEFAULT_SOUNDS.map(s => {
                  const isActive = pomoSoundId === s.id;
                  return (
                    <div key={s.id} onClick={() => { setPomoSoundId(s.id); playTone(s.id); }} style={{ padding: "12px", background: isActive ? accent + "15" : bg.surface + "77", borderRadius: 16, border: `1px solid ${isActive ? accent : bg.border + "33"}`, cursor: "pointer", position: "relative", transition: "all .2s", minHeight: 62 }}>
                      <div style={{ fontSize: 9, color: isActive ? accent : bg.muted, fontWeight: 900, letterSpacing: 1.2, marginBottom: 4 }}>PRO SOUND</div>
                      <div style={{ fontSize: 11, fontWeight: 800, color: isActive ? accent : bg.text }}>{isAr ? s.labelAr : s.label}</div>
                      <div style={{ position: "absolute", right: 10, bottom: 10, opacity: isActive ? 1 : 0.4 }}>
                        <LucideIcon name={isActive ? "check-circle-2" : "play"} size={14} color={isActive ? accent : bg.muted} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════ STATISTICS OVERLAY ═══════════ */}
      {showStats && (
        <FocusStatistics
          settings={settings}
          onClose={()=>setShowStats(false)}
          accent={accent}
          bg={bg}
          isRTL={isRTL}
          isMobile={isMobile}
          records={records}
          todayPomo={todayPomo}
          todayFocusSecs={todayFocusSecs}
          totalPomo={totalPomo}
          totalFocusSecs={totalFocusSecs}
          tasks={tasks}
          habitDefs={habitDefs}
          habits={habits}
          habHist={habHist}
        />
      )}
    </div>
  );
}
