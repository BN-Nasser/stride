import React, { useState, useRef } from "react";
import { LucideIcon } from "../../components/common/LucideIcon";
import { FocusStatistics } from "./FocusStatistics";
import { DEFAULT_SOUNDS } from "../../config/backgrounds";

export function Pomodoro({ ctx, t, accent, bg, isRTL = false, isMobile = false, tasks = [], habitDefs = [], habits = {}, icons = {}, settings = {}, getHabitIcon, pomodoroCore }) {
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
    adjustAmount, setAdjustAmount, pomoSoundId, setPomoSoundId,
    pomoVolume, setPomoVolume, pomoRepeatAlert, setPomoRepeatAlert,
    playTone, stopAlert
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

  const elapsed = Math.max(0, currentTargetSecs - remainingSecs);
  const progress = currentTargetSecs > 0 ? Math.min(1, elapsed / currentTargetSecs) : 0;
  const R = 170, sw = 5, r = R - sw - 6, C = 2 * Math.PI * r;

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
  const HABITS = (habitDefs||[]).filter(h=>h.id!=="recovery").map(h=>({...h,name:settings.lang==="ar"?h.nameAr:h.nameEn}));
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
  const glass = { background:`${bg.surface}dd`, backdropFilter:"blur(16px)", WebkitBackdropFilter:"blur(16px)", border:`1px solid ${bg.border}55` };
  const modalOverlay = { position:"fixed", inset:0, background:"rgba(0,0,0,0.55)", backdropFilter:"blur(4px)", zIndex:300, display:"flex", alignItems:"center", justifyContent:"center" };
  const modalBox = { ...glass, borderRadius:16, width:420, maxHeight:"80vh", overflowY:"auto", padding:0, boxShadow:"0 24px 80px rgba(0,0,0,0.5)" };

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
    <div ref={containerRef} style={{ display:"grid", gridTemplateColumns:isMobile?"1fr":`minmax(0,${leftFlex}fr) 6px minmax(280px,0.85fr)`, gap:0, alignItems:"stretch", flex:1, minHeight:0 }}>

      {/* ═══════════ LEFT PANEL ═══════════ */}
      <div style={{ background:bg.card, border:`1px solid ${bg.border}`, borderRadius:16, display:"flex", flexDirection:"column", height:"100%", position:"relative" }}>

        {/* ── Header ── */}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"12px 16px 0" }}>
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
        <div style={{ display:"flex", justifyContent:"center", padding:"16px 0 0" }}>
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
        <div 
          style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center" }}
          onMouseEnter={()=>setTimerHover(true)}
          onMouseLeave={()=>setTimerHover(false)}
        >
          <div style={{ position:"relative", width:R*2, height:R*2 }}>
            <svg width={R*2} height={R*2} style={{ transform:"rotate(-90deg)", filter:isRunning?`drop-shadow(0 0 12px ${accent}33)`:"none", transition:"filter .3s" }}>
              <circle cx={R} cy={R} r={r} fill="none" stroke={bg.border+"44"} strokeWidth={sw} />
              <circle cx={R} cy={R} r={r} fill="none" stroke={sessionMode==="work"?accent:"#22c55e"} strokeWidth={sw} strokeDasharray={C} strokeDashoffset={C*(1-progress)} strokeLinecap="round" style={{ transition: "stroke-dashoffset 0.5s linear" }} />
            </svg>
            <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center", flexDirection:"column" }}>
              <div style={{ display:"flex", alignItems:"center", gap:20, position: "relative" }}>
                {/* Adjust Buttons (Hover only) */}
                <button 
                  onClick={() => { if(viewMode==='pomo') setRemainingSecs(s => Math.max(adjustAmount, s - adjustAmount)); }}
                  style={{ background:"transparent", border:"none", color:accent, fontSize:28, fontWeight:300, cursor:"pointer", padding:10, opacity:timerHover?0.8:0, transition:"all .3s", transform:timerHover?"none":"translateX(10px)", pointerEvents:timerHover?"auto":"none" }}
                >
                  -
                </button>

                {editingTimer ? (
                  <input ref={editRef} type="text" value={editVal} onChange={e=>setEditVal(e.target.value)} onBlur={onTimerDone} onKeyDown={e=>{if(e.key==="Enter")onTimerDone();if(e.key==="Escape")setEditingTimer(false);}} style={{ fontSize:52, fontWeight:300, fontVariantNumeric:"tabular-nums", textAlign:"center", background:"transparent", border:`2px solid ${accent}`, borderRadius:12, color:bg.text, width:160, outline:"none", letterSpacing:2 }} />
                ) : (
                  <div onClick={onTimerClick} title={isAr?"اضغط لتعديل":"Click to edit"} style={{ fontSize:64, fontWeight:300, fontVariantNumeric:"tabular-nums", letterSpacing:2, cursor:isRunning?"default":"pointer", userSelect:"none", lineHeight:1 }}>
                    {viewMode === "pomo" ? fmt(remainingSecs) : fmt(stopwatchSecs)}
                  </div>
                )}

                <button 
                  onClick={() => { if(viewMode==='pomo') setRemainingSecs(s => s + adjustAmount); }}
                  style={{ background:"transparent", border:"none", color:accent, fontSize:28, fontWeight:300, cursor:"pointer", padding:10, opacity:timerHover?0.8:0, transition:"all .3s", transform:timerHover?"none":"translateX(-10px)", pointerEvents:timerHover?"auto":"none" }}
                >
                  +
                </button>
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
                  const f = (d) => d.toLocaleTimeString([], { hour:"2-digit", minute:"2-digit", hour12: false });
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
        <div style={{ display:"flex", flexDirection: "column", alignItems: "center", justifyContent:"center", padding:"0 16px 24px", gap: 12 }}>
          {isRunning ? (
            <button 
              onClick={() => { setIsRunning(false); stopAlert(); }} 
              style={{ minWidth:200, background:"transparent", border:`1px solid ${accent}`, borderRadius:999, color:accent, padding:"12px 32px", fontSize:15, fontWeight:800, cursor:"pointer", transition:"all .2s" }}
            >
              {isAr ? "إيقاف مؤقت" : "Pause"}
            </button>
          ) : ((viewMode === 'pomo' && elapsed > 0) || (viewMode === 'stopwatch' && stopwatchSecs > 0)) ? (
             <div style={{ display: "flex", flexDirection: "column", gap: 10, width: "100%", alignItems: "center" }}>
                <button 
                  onClick={() => { setIsRunning(true); stopAlert(); }} 
                  style={{ minWidth:200, background:accent, border:"none", borderRadius:999, color:"#fff", padding:"12px 32px", fontSize:15, fontWeight:800, cursor:"pointer", transition:"all .2s", boxShadow: `0 4px 12px ${accent}44` }}
                >
                  {isAr ? "استمرار" : "Continue"}
                </button>
                <button 
                  onClick={() => { setIsRunning(false); setRemainingSecs(currentTargetSecs); setStopwatchSecs(0); stopAlert(); }} 
                  style={{ minWidth:200, background:"transparent", border:`1px solid ${bg.border}`, borderRadius:999, color:bg.muted, padding:"12px 32px", fontSize:14, fontWeight:700, cursor:"pointer", transition:"all .2s" }}
                >
                  {isAr ? "إنهاء الجلسة" : "End Session"}
                </button>
             </div>
          ) : (
            <button 
              onClick={() => { setIsRunning(true); stopAlert(); }} 
              style={{ minWidth:200, background:accent, border:"none", borderRadius:999, color:"#fff", padding:"12px 32px", fontSize:16, fontWeight:900, cursor:"pointer", transition:"all .2s", boxShadow: `0 6px 20px ${accent}44` }}
            >
              {isAr ? "ابدأ التركيز" : "Start Focus"}
            </button>
          )}
        </div>
      </div>

      {/* ═══ Resize ═══ */}
      {!isMobile && <div onMouseDown={onResizeStart} style={{ width:6, cursor:"col-resize", display:"flex", alignItems:"center", justifyContent:"center", userSelect:"none", zIndex:2 }}><div style={{ width:3, height:36, borderRadius:3, background:bg.border }} /></div>}

      {/* ═══════════ RIGHT PANEL ═══════════ */}
      <div style={{ background:bg.card, border:`1px solid ${bg.border}`, borderRadius:20, padding:isMobile?"var(--mob-p)":"24px", display:"flex", flexDirection:"column", height:"100%", gap: 24, boxShadow: "0 8px 32px rgba(0,0,0,0.2)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize:20, fontWeight:900, letterSpacing:"-0.5px", background: `linear-gradient(to right, ${bg.text}, ${bg.muted})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>{isAr? "نظرة عامة" : "Overview"}</div>
          <div style={{ padding: 8, background: accent + "15", borderRadius: 12 }}>
            <LucideIcon name="bar-chart-3" size={18} color={accent} />
          </div>
        </div>

        {/* Stats Grid - Premium Cards */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
          {[
            { l:isAr?"بومو اليوم":"Today's Pomo", v:String(todayPomo), icon: "flame", color: "#f59e0b", bg: "rgba(245, 158, 11, 0.05)" },
            { l:isAr?"التركيز":"Focus", v:fmtF(todayFocusSecs), icon: "timer", color: accent, bg: accent + "08" },
            { l:isAr?"الإجمالي":"Total Count", v:String(totalPomo), icon: "zap", color: "#8b5cf6", bg: "rgba(139, 92, 246, 0.05)" },
            { l:isAr?"إجمالي التركيز":"Total Focus", v:fmtF(totalFocusSecs), icon: "award", color: "#ec4899", bg: "rgba(236, 72, 153, 0.05)" },
          ].map(c => (
            <div key={c.l} style={{ background:c.bg, border:`1px solid ${c.color}22`, borderRadius:20, padding:"18px", display: "flex", flexDirection: "column", gap: 6, position: "relative", overflow: "hidden", transition: "transform 0.2s" }} onMouseEnter={e => e.currentTarget.style.transform = "translateY(-2px)"} onMouseLeave={e => e.currentTarget.style.transform = "none"}>
              <div style={{ position: "absolute", top: -10, right: -10, opacity: 0.05 }}>
                <LucideIcon name={c.icon} size={60} color={c.color} />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, opacity: 0.8 }}>
                <LucideIcon name={c.icon} size={13} color={c.color} />
                <span style={{ fontSize:10, fontWeight:800, textTransform: "uppercase", letterSpacing: "0.05em", color: bg.muted }}>{c.l}</span>
              </div>
              <div style={{ fontSize:24, fontWeight:900, color: c.color, letterSpacing: "-0.5px" }}>{c.v}</div>
            </div>
          ))}
        </div>

        {/* Focus Record - Premium List */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, gap: 16 }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
            <div style={{ fontSize:15, fontWeight:900, letterSpacing: "-0.2px" }}>{isAr?"سجل الجلسات":"Session Records"}</div>
            <button onClick={()=>setRecords([])} style={{ background:"transparent", border:`1px solid ${bg.border}44`, borderRadius:10, color:bg.muted, padding:"6px 14px", fontSize:11, fontWeight:800, cursor:"pointer", transition: "all 0.2s" }} onMouseEnter={e => { e.currentTarget.style.borderColor = accent; e.currentTarget.style.color = accent; }} onMouseLeave={e => { e.currentTarget.style.borderColor = bg.border + "44"; e.currentTarget.style.color = bg.muted; }}>
              {isAr?"مسح الكل":"Clear All"}
            </button>
          </div>
          
          <div className="stats-scroll-smooth" style={{ display:"flex", flexDirection:"column", gap:10, overflowY:"auto", paddingRight:6 }}>
            {records.map(rec => (
              <div key={rec.id} style={{ display:"flex", alignItems:"center", gap:14, background:"rgba(255,255,255,0.02)", border:`1px solid ${bg.border}15`, borderRadius:18, padding:"14px", transition: "all 0.2s" }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.04)"} onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.02)"}>
                <div style={{ width:40, height:40, borderRadius:14, background:accent + "11", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, border: `1px solid ${accent}25` }}>
                   <LucideIcon name="check-circle-2" size={18} color={accent} />
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:14, fontWeight:800, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", color: bg.text }}>{rec.label}</div>
                  <div style={{ fontSize:11, color:bg.muted, fontWeight:600, marginTop: 2 }}>{new Date(rec.startedAt).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
                  <div style={{ fontSize:14, color:accent, fontWeight:900 }}>{fmtF(rec.durationSec)}</div>
                  <div style={{ fontSize:9, color:bg.muted, fontWeight:700, textTransform: "uppercase" }}>{isAr ? "دقيقة" : "mins"}</div>
                </div>
              </div>
            ))}
            {!records.length && (
              <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:60, color:bg.muted, opacity: 0.6 }}>
                  <div style={{ width: 80, height: 80, borderRadius: "50%", background: "rgba(255,255,255,0.02)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 20 }}>
                  <LucideIcon name="coffee" size={40} strokeWidth={1} />
                </div>
                <div style={{ fontSize:15, fontWeight:800, color: bg.text }}>{isAr?"لا توجد سجلات بعد":"No records yet"}</div>
                <div style={{ fontSize:12, marginTop:6, fontWeight:500, textAlign: "center" }}>{isAr?"أكمل 5 دقائق لحفظ الجلسة":"Focus for 5+ mins to save"}</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Focus Settings Modal (Premium Redesign) ── */}
      {showSettings && (
        <div style={modalOverlay}>
          <div style={{ ...modalBox, width: 440, padding: 0 }}>
            <div style={{ padding: "24px", borderBottom: `1px solid ${bg.border}33`, display: "flex", justifyContent: "space-between", alignItems: "center", background: `linear-gradient(to bottom, ${accent}08, transparent)` }}>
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

            <div style={{ padding: "0 8px 24px", display: "flex", flexDirection: "column", gap: 8 }}>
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

              <div style={{ margin: "12px 12px 0", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, maxHeight: 180, overflowY: "auto", paddingRight: 4 }}>
                {DEFAULT_SOUNDS.map(s => {
                  const isActive = pomoSoundId === s.id;
                  return (
                    <div key={s.id} onClick={() => { setPomoSoundId(s.id); playTone(s.id); }} style={{ padding: "12px", background: isActive ? accent + "15" : bg.surface + "77", borderRadius: 16, border: `1px solid ${isActive ? accent : bg.border + "33"}`, cursor: "pointer", position: "relative", transition: "all .2s" }}>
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
        />
      )}
    </div>
  );
}
