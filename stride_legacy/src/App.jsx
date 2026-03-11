import React, { useState, useEffect, useRef, useMemo } from "react";
import * as d3 from "d3";
import { useStorage } from "./hooks/useStorage";
import { flattenSubtasks } from "./utils/subtasks";
import { useGoogleAuth } from "./auth/useGoogleAuth";
import AuthGate from "./auth/AuthGate";
import { useCloudSync } from "./hooks/useCloudSync";
import {
  T,
  THEMES,
  ACCENTS,
  FONTS,
  BG_STYLES,
  DEFAULT_ICONS,
  ICON_POOL,
  COURSES_BASE,
  HABITS_BASE,
  TODAY,
} from "./config/appData";

const ROOT_MY_LIFE_ID = "my_life";
const ROOT_MY_LIFE_NAME = "My Life";
const ROOT_CONTENT_FOLDER_ID = "folder_content";
const ROOT_CONTENT_FOLDER_NAME = "Content";
const GRAPH_SETTINGS_DEFAULT = {
  showLocked: true,
  linkDistance: 120,
  nodeCharge: -280,
  showHabits: true,
  showCourses: true,
  showTaskStages: true,
  showCompletionPanel: true,
};
const CORE_FOLDER_PAGES_DEFAULT = {
  habits: { nameEn: "Habits", nameAr: "العادات", enabled: true },
  courses: { nameEn: "Courses", nameAr: "الكورسات", enabled: true },
};

function TrashIcon({size=12,color="currentColor"}){
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M4 7H20" stroke={color} strokeWidth="1.8" strokeLinecap="round"/>
      <path d="M9 7V5.8C9 5.35817 9.35817 5 9.8 5H14.2C14.6418 5 15 5.35817 15 5.8V7" stroke={color} strokeWidth="1.8" strokeLinecap="round"/>
      <path d="M7.5 9L8.1 18.2C8.13531 18.7413 8.58471 19.16 9.12721 19.16H14.8728C15.4153 19.16 15.8647 18.7413 15.9 18.2L16.5 9" stroke={color} strokeWidth="1.8" strokeLinecap="round"/>
      <path d="M10.5 11.2V16" stroke={color} strokeWidth="1.8" strokeLinecap="round"/>
      <path d="M13.5 11.2V16" stroke={color} strokeWidth="1.8" strokeLinecap="round"/>
    </svg>
  );
}

// ═══════════════════════════════════════════════════════════════
// BG PATTERN
// ═══════════════════════════════════════════════════════════════
function BgPattern({style,bg}){
  if(style==="solid")return null;
  const s={position:"fixed",top:0,left:0,right:0,bottom:0,pointerEvents:"none",zIndex:0,opacity:0.4};
  if(style==="grid")return<div style={{...s,backgroundImage:`linear-gradient(${bg.border} 1px,transparent 1px),linear-gradient(90deg,${bg.border} 1px,transparent 1px)`,backgroundSize:"40px 40px"}}/>;
  if(style==="dots")return<div style={{...s,backgroundImage:`radial-gradient(circle,${bg.border} 1px,transparent 1px)`,backgroundSize:"24px 24px"}}/>;
  if(style==="circuit")return(
    <svg style={{...s,width:"100%",height:"100%"}} xmlns="http://www.w3.org/2000/svg">
      <defs><pattern id="circ" x="0" y="0" width="80" height="80" patternUnits="userSpaceOnUse">
        <path d="M10 40 H30 M50 40 H70 M40 10 V30 M40 50 V70" stroke={bg.border} strokeWidth="1" fill="none"/>
        <circle cx="40" cy="40" r="3" fill={bg.border}/>
        <circle cx="10" cy="40" r="2" fill={bg.border}/>
        <circle cx="70" cy="40" r="2" fill={bg.border}/>
        <circle cx="40" cy="10" r="2" fill={bg.border}/>
        <circle cx="40" cy="70" r="2" fill={bg.border}/>
      </pattern></defs>
      <rect width="100%" height="100%" fill="url(#circ)"/>
    </svg>
  );
  if(style==="noise")return<div style={{...s,backgroundImage:"url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.15'/%3E%3C/svg%3E\")",backgroundSize:"256px 256px"}}/>;
  return null;
}

// ═══════════════════════════════════════════════════════════════
// ICON PICKER MODAL
// ═══════════════════════════════════════════════════════════════
function IconPicker({current,onSelect,onClose,t,iconLibrary}){
  return(
    <div style={{position:"fixed",inset:0,background:"#000a",zIndex:200,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div style={{background:"#0d1525",border:"1px solid #1a2235",borderRadius:20,padding:20,width:"min(400px,100%)",maxHeight:"80vh",overflow:"auto"}}>
        <div style={{fontWeight:700,fontSize:16,marginBottom:4}}>{t.iconPicker}</div>
        <div style={{fontSize:11,color:"#64748b",marginBottom:14}}>Current: {current}</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(8,1fr)",gap:6}}>
          {(iconLibrary||[]).map((ic,idx)=>(
            <button key={`${ic}_${idx}`} onClick={()=>onSelect(ic)} style={{
              fontSize:22,background:ic===current?"#1e3a5f":"transparent",
              border:`1px solid ${ic===current?"#3b82f6":"transparent"}`,
              borderRadius:8,padding:"6px",cursor:"pointer",transition:"all 0.15s",
            }}>{ic}</button>
          ))}
        </div>
        <button onClick={onClose} style={{marginTop:14,width:"100%",background:"#1a2235",border:"none",borderRadius:10,color:"#94a3b8",padding:10,cursor:"pointer",fontWeight:600}}>{t.cancel}</button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// SETTINGS PANEL
// ═══════════════════════════════════════════════════════════════
function SettingsPanel({
  settings,
  setSettings,
  icons,
  setIcons,
  iconLibrary,
  setIconLibrary,
  courses,
  habits,
  folders,
  onAddFolder,
  onRenameFolder,
  onDeleteFolder,
  graphSettings,
  setGraphSettings,
  t,
  bg,
  accent,
  user,
  configured,
  authError,
  onSignIn,
  onLogout,
  cloudSync,
  isDemoMode,
}){
  const [iconTarget,setIconTarget]=useState(null);
  const [resetConfirm,setResetConfirm]=useState(false);
  const [newIcon,setNewIcon]=useState("");
// Force dark theme on mobile
function getDefaultTheme() {
  if (typeof window !== "undefined" && /Android|iPhone|iPad|iPod|Opera Mini|IEMobile|WPDesktop/i.test(navigator.userAgent)) {
    return "midnight";
  }
  return "light";
}
const [settings, setSettings] = useState(() => ({
  theme: getDefaultTheme(),
  // ... add other default settings if needed ...
}));
  const [showSetupHint,setShowSetupHint]=useState(false);
  const [copiedEnv,setCopiedEnv]=useState(false);
  const graphPrefs={...GRAPH_SETTINGS_DEFAULT,...(graphSettings||{})};

  const handleCopyEnvTemplate=async()=>{
    const text=[
      "VITE_FIREBASE_API_KEY=your_api_key",
      "VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com",
      "VITE_FIREBASE_PROJECT_ID=your_project_id",
      "VITE_FIREBASE_APP_ID=your_app_id",
    ].join("\n");
    try{
      if(navigator?.clipboard?.writeText){
        await navigator.clipboard.writeText(text);
      }else{
        const ta=document.createElement("textarea");
        ta.value=text;
        ta.style.position="fixed";
        ta.style.opacity="0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setCopiedEnv(true);
      setTimeout(()=>setCopiedEnv(false),1400);
    }catch{}
  };

  const Section=({title,children})=>(
    <div className="section-card" style={{background:bg.card,border:`1px solid ${bg.border}`,borderRadius:14,padding:"16px",marginBottom:12}}>
      <div style={{fontWeight:700,fontSize:13,color:accent,marginBottom:12,textTransform:"uppercase",letterSpacing:1}}>{title}</div>
      {children}
    </div>
  );

  return(
    <div style={{paddingBottom:20}}>
      {iconTarget&&<IconPicker current={icons[iconTarget]} onSelect={ic=>{setIcons(p=>({...p,[iconTarget]:ic}));setIconTarget(null);}} onClose={()=>setIconTarget(null)} t={t} iconLibrary={iconLibrary}/>}

      {/* Language */}
      <Section title={`🌐 ${t.language}`}>
        <div style={{display:"flex",gap:8}}>
          {[{id:"en",label:"English 🇬🇧"},{id:"ar",label:"العربية 🇪🇬"}].map(l=>(
            <button key={l.id} onClick={()=>setSettings(p=>({...p,lang:l.id}))} style={{
              flex:1,padding:"10px",borderRadius:10,fontWeight:700,fontSize:13,cursor:"pointer",
              background:settings.lang===l.id?accent+"22":"transparent",
              border:`1px solid ${settings.lang===l.id?accent:bg.border}`,
              color:settings.lang===l.id?accent:bg.muted,transition:"all 0.2s",
            }}>{l.label}</button>
          ))}
        </div>
      </Section>

      {/* Theme */}
      <Section title={`🎨 ${t.theme}`}>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(100px,1fr))",gap:8}}>
          {Object.entries(THEMES).map(([id,th])=>(
            <button key={id} onClick={()=>setSettings(p=>({...p,theme:id}))} style={{
              padding:"10px 8px",borderRadius:12,cursor:"pointer",
              background:settings.theme===id?accent+"22":"transparent",
              border:`2px solid ${settings.theme===id?accent:bg.border}`,
              transition:"all 0.2s",
            }}>
              <div style={{display:"flex",gap:3,justifyContent:"center",marginBottom:6}}>
                {th.preview.map((c,i)=><div key={i} style={{width:14,height:14,borderRadius:"50%",background:c,border:"1px solid #ffffff22"}}/>)}
              </div>
              <div style={{fontSize:11,fontWeight:settings.theme===id?700:400,color:settings.theme===id?accent:bg.muted}}>
                {settings.lang==="ar"?th.nameAr:th.name}
              </div>
            </button>
          ))}
        </div>
      </Section>

      {/* Accent */}
      <Section title={`🌈 ${t.accent}`}>
        <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
          {ACCENTS.map(a=>(
            <button key={a.id} onClick={()=>setSettings(p=>({...p,accent:a.id}))} style={{
              width:36,height:36,borderRadius:"50%",background:a.color,cursor:"pointer",
              border:`3px solid ${settings.accent===a.id?"#fff":"transparent"}`,
              boxShadow:settings.accent===a.id?`0 0 0 2px ${a.color}`:"none",
              transition:"all 0.2s",
            }} title={settings.lang==="ar"?a.nameAr:a.name}/>
          ))}
        </div>
      </Section>

      {/* Background */}
      <Section title={`🖼️ ${t.background}`}>
        <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
          {BG_STYLES.map(s=>(
            <button key={s.id} onClick={()=>setSettings(p=>({...p,bgStyle:s.id}))} style={{
              padding:"7px 14px",borderRadius:99,fontSize:12,cursor:"pointer",fontWeight:600,
              background:settings.bgStyle===s.id?accent+"22":"transparent",
              border:`1px solid ${settings.bgStyle===s.id?accent:bg.border}`,
              color:settings.bgStyle===s.id?accent:bg.muted,transition:"all 0.2s",
            }}>{settings.lang==="ar"?s.labelAr:s.label}</button>
          ))}
        </div>
      </Section>

      {/* Font */}
      <Section title={`✏️ ${t.font}`}>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
          {FONTS.map(f=>(
            <button key={f.id} onClick={()=>setSettings(p=>({...p,font:f.id}))} style={{
              padding:"10px",borderRadius:10,fontSize:13,cursor:"pointer",fontFamily:f.style,
              background:settings.font===f.id?accent+"22":"transparent",
              border:`1px solid ${settings.font===f.id?accent:bg.border}`,
              color:settings.font===f.id?accent:bg.muted,transition:"all 0.2s",
            }}>{f.label} — Abc</button>
          ))}
        </div>
      </Section>

      <Section title={`👤 ${settings.lang==="ar"?"الحساب والمزامنة":"Account & Sync"}`}>
        <div style={{display:"grid",gridTemplateColumns:"1fr",gap:10}}>
          <button
            onClick={()=>{
              if(isDemoMode&&configured){onSignIn?.();return;}
              if(isDemoMode&&!configured){setShowSetupHint(true);}
            }}
            style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:10,padding:"10px 11px",textAlign:"left",cursor:(isDemoMode?"pointer":"default")}}
          >
            <div style={{fontSize:11,color:bg.muted,marginBottom:4}}>{settings.lang==="ar"?"الحساب":"Account"}</div>
            <div style={{fontSize:13,color:bg.text,fontWeight:700}}>
              {isDemoMode ? "Local Mode" : (user?.email || user?.displayName || "Google User")}
            </div>
            {!isDemoMode && user?.displayName && user?.email && (
              <div style={{fontSize:10,color:bg.muted,marginTop:3}}>{user.displayName}</div>
            )}
          </button>

          <button
            onClick={()=>{
              if(isDemoMode&&configured){onSignIn?.();return;}
              if(isDemoMode&&!configured){setShowSetupHint(true);}
            }}
            style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:10,padding:"10px 11px",textAlign:"left",cursor:(isDemoMode?"pointer":"default")}}
          >
            <div style={{fontSize:11,color:bg.muted,marginBottom:4}}>{settings.lang==="ar"?"المزامنة":"Sync"}</div>
            <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
              <span style={{fontSize:15}}>
                {isDemoMode ? "💾" : cloudSync?.status==="saving" ? "🔄" : cloudSync?.status==="pulling" ? "☁️" : cloudSync?.status==="error" ? "⚠️" : "✅"}
              </span>
              <span style={{fontSize:12,color:cloudSync?.status==="error"?"#fca5a5":bg.text,fontWeight:700}}>
                {isDemoMode ? "Local only" : cloudSync?.status || "idle"}
              </span>
              {!isDemoMode && cloudSync?.lastSync && (
                <span style={{fontSize:10,color:bg.muted}}>
                  {settings.lang==="ar"?"آخر مزامنة":"Last sync"}: {new Date(cloudSync.lastSync).toLocaleTimeString()}
                </span>
              )}
            </div>
            {!isDemoMode && cloudSync?.error && <div style={{fontSize:10,color:"#fca5a5",marginTop:6}}>{cloudSync.error}</div>}
            {isDemoMode && (
              <div style={{fontSize:10,color:bg.muted,marginTop:6}}>
                {configured ? "Sign in to enable cloud sync." : "Add Firebase env keys to enable login + sync."}
              </div>
            )}
          </button>

          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            {!isDemoMode && (
              <button onClick={onLogout} style={{background:"#7f1d1d22",border:"1px solid #7f1d1d",borderRadius:9,color:"#ef4444",padding:"8px 12px",fontSize:12,fontWeight:700,cursor:"pointer"}}>
                {settings.lang==="ar"?"تسجيل الخروج":"Sign out"}
              </button>
            )}
            {isDemoMode && configured && (
              <button onClick={onSignIn} style={{background:accent,border:"none",borderRadius:9,color:"#fff",padding:"8px 12px",fontSize:12,fontWeight:700,cursor:"pointer"}}>
                {settings.lang==="ar"?"تسجيل الدخول بجوجل":"Sign in with Google"}
              </button>
            )}
            {isDemoMode && !configured && (
              <button onClick={()=>setShowSetupHint(v=>!v)} style={{background:accent+"22",border:`1px solid ${accent}`,borderRadius:9,color:accent,padding:"8px 12px",fontSize:12,fontWeight:700,cursor:"pointer"}}>
                {settings.lang==="ar"?"إعداد Firebase":"Setup Firebase"}
              </button>
            )}
            {isDemoMode && !configured && (
              <button onClick={handleCopyEnvTemplate} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,color:bg.text,padding:"8px 12px",fontSize:12,fontWeight:700,cursor:"pointer"}}>
                {copiedEnv?"Copied": "Copy .env template"}
              </button>
            )}
          </div>

          {showSetupHint && isDemoMode && !configured && (
            <div style={{fontSize:10,color:bg.muted,background:bg.surface,border:`1px dashed ${bg.border}`,borderRadius:9,padding:"8px 10px",lineHeight:1.6}}>
              Add these keys in `.env` then restart app: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`.
            </div>
          )}

          {authError && <div style={{fontSize:10,color:"#fca5a5"}}>{authError}</div>}
        </div>
      </Section>

      <Section title="🧩 Icon Mode">
        <div style={{display:"flex",gap:8,marginBottom:10}}>
          {[{id:"specific",label:"Specific per item"},{id:"generic",label:"General icons"}].map(m=>(
            <button key={m.id} onClick={()=>setSettings(p=>({...p,iconMode:m.id}))} style={{
              flex:1,padding:"10px",borderRadius:10,fontWeight:700,fontSize:12,cursor:"pointer",
              background:(settings.iconMode||"specific")===m.id?accent+"22":"transparent",
              border:`1px solid ${(settings.iconMode||"specific")===m.id?accent:bg.border}`,
              color:(settings.iconMode||"specific")===m.id?accent:bg.muted,
            }}>{m.label}</button>
          ))}
        </div>
        <div style={{fontSize:11,color:bg.muted}}>Use `General icons` if your courses/habits are different from defaults.</div>
      </Section>

      <Section title="🧭 Icon Style">
        <div style={{display:"flex",gap:8}}>
          {[{id:"modern",label:"Modern (TickTick-style)"},{id:"emoji",label:"Emoji"}].map(m=>(
            <button key={m.id} onClick={()=>setSettings(p=>({...p,iconStyle:m.id}))} style={{
              flex:1,padding:"10px",borderRadius:10,fontWeight:700,fontSize:12,cursor:"pointer",
              background:(settings.iconStyle||"modern")===m.id?accent+"22":"transparent",
              border:`1px solid ${(settings.iconStyle||"modern")===m.id?accent:bg.border}`,
              color:(settings.iconStyle||"modern")===m.id?accent:bg.muted,
            }}>{m.label}</button>
          ))}
        </div>
      </Section>

      <Section title={`📂 ${t.folders}`}>
        <div style={{display:"flex",gap:6,marginBottom:10}}>
          <input value={newFolderName} onChange={e=>setNewFolderName(e.target.value)} placeholder={t.addFolder} style={{flex:1,background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,padding:"7px 9px",color:bg.text,fontSize:12,outline:"none"}}/>
          <button onClick={()=>{const v=(newFolderName||"").trim();if(!v)return;onAddFolder(v);setNewFolderName("");}} style={{background:accent,border:"none",borderRadius:8,color:"#fff",padding:"7px 11px",cursor:"pointer",fontWeight:700}}>Add</button>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:6}}>
          {(folders||[]).map(f=>(
            <div key={f.id} style={{display:"flex",alignItems:"center",gap:8,background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"7px 9px"}}>
              <span style={{width:10,height:10,borderRadius:"50%",background:f.color,display:"inline-block",flexShrink:0}}/>
              <span style={{flex:1,fontSize:12,color:bg.text}}>{f.name}</span>
              <button onClick={()=>{const v=window.prompt("Rename folder",f.name);if(v&&v.trim())onRenameFolder(f.id,v.trim());}} style={{background:"transparent",border:`1px solid ${bg.border}`,color:bg.muted,borderRadius:7,padding:"3px 8px",fontSize:11,cursor:"pointer"}}>Edit</button>
              <button onClick={()=>onDeleteFolder(f.id)} style={{background:"#7f1d1d22",border:"1px solid #7f1d1d",color:"#ef4444",borderRadius:7,padding:"3px 8px",fontSize:11,cursor:"pointer"}}>Delete</button>
            </div>
          ))}
        </div>
      </Section>

      <Section title={`🕸️ ${t.graphSettings}`}>
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          <label style={{fontSize:11,color:bg.muted}}>{t.linkDistance}: {graphPrefs.linkDistance}
            <input type="range" min="70" max="190" value={graphPrefs.linkDistance} onChange={e=>setGraphSettings(p=>({...p,linkDistance:Number(e.target.value)}))} style={{width:"100%"}}/>
          </label>
          <label style={{fontSize:11,color:bg.muted}}>{t.nodeCharge}: {graphPrefs.nodeCharge}
            <input type="range" min="-520" max="-120" step="10" value={graphPrefs.nodeCharge} onChange={e=>setGraphSettings(p=>({...p,nodeCharge:Number(e.target.value)}))} style={{width:"100%"}}/>
          </label>
          <label style={{display:"flex",alignItems:"center",gap:8,fontSize:12,color:bg.text,cursor:"pointer"}}>
            <input type="checkbox" checked={Boolean(graphPrefs.showLocked)} onChange={e=>setGraphSettings(p=>({...p,showLocked:e.target.checked}))}/>
            {t.showLocked}
          </label>
          <label style={{display:"flex",alignItems:"center",gap:8,fontSize:12,color:bg.text,cursor:"pointer"}}>
            <input type="checkbox" checked={Boolean(graphPrefs.showHabits)} onChange={e=>setGraphSettings(p=>({...p,showHabits:e.target.checked}))}/>
            Show habits on graph
          </label>
          <label style={{display:"flex",alignItems:"center",gap:8,fontSize:12,color:bg.text,cursor:"pointer"}}>
            <input type="checkbox" checked={Boolean(graphPrefs.showCourses)} onChange={e=>setGraphSettings(p=>({...p,showCourses:e.target.checked}))}/>
            Show courses on graph
          </label>
          <label style={{display:"flex",alignItems:"center",gap:8,fontSize:12,color:bg.text,cursor:"pointer"}}>
            <input type="checkbox" checked={Boolean(graphPrefs.showTaskStages)} onChange={e=>setGraphSettings(p=>({...p,showTaskStages:e.target.checked}))}/>
            Show task stages
          </label>
          <label style={{display:"flex",alignItems:"center",gap:8,fontSize:12,color:bg.text,cursor:"pointer"}}>
            <input type="checkbox" checked={Boolean(graphPrefs.showCompletionPanel)} onChange={e=>setGraphSettings(p=>({...p,showCompletionPanel:e.target.checked}))}/>
            Show completion summary
          </label>
        </div>
      </Section>

      <Section title="➕ Icon Library">
        <div style={{display:"flex",gap:6,marginBottom:10}}>
          <input value={newIcon} onChange={e=>setNewIcon(e.target.value)} placeholder="Add emoji icon" style={{flex:1,background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,padding:"7px 9px",color:bg.text,fontSize:12,outline:"none"}}/>
          <button onClick={()=>{
            const v=(newIcon||"").trim();
            if(!v)return;
            setIconLibrary(p=>p.includes(v)?p:[v,...p]);
            setNewIcon("");
          }} style={{background:accent,border:"none",borderRadius:8,color:"#fff",padding:"7px 11px",cursor:"pointer",fontWeight:700}}>+</button>
        </div>
        <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
          {(iconLibrary||[]).map((ic,idx)=>(
            <button key={`${ic}_${idx}`} onClick={()=>setIconLibrary(p=>p.filter((_,i)=>i!==idx))} title="Remove icon" style={{fontSize:18,background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,padding:"4px 7px",cursor:"pointer"}}>{ic}</button>
          ))}
        </div>
      </Section>

      {/* Custom Icons */}
      <Section title={`🎭 ${t.customIcons}`}>
        <div style={{fontSize:11,color:bg.muted,marginBottom:10}}>{t.iconPicker}</div>
        <div style={{fontWeight:600,fontSize:12,color:bg.muted,marginBottom:7}}>Habits</div>
        <div style={{display:"flex",flexWrap:"wrap",gap:7,marginBottom:12}}>
          {(habits||[]).map(h=>(
            <div key={h.id} onClick={()=>setIconTarget(h.iconKey)} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:4,cursor:"pointer",background:bg.surface,borderRadius:10,padding:"8px 10px",border:`1px solid ${bg.border}`,minWidth:52}}>
              <span style={{fontSize:22}}>{(settings.iconMode||"specific")==="generic"?(icons.habit_generic||"✅"):(icons[h.iconKey]||icons.habit_generic||"✅")}</span>
              <span style={{fontSize:9,color:bg.muted,textAlign:"center"}}>{(settings.lang==="ar"?(h.nameAr||h.nameEn||h.name):(h.nameEn||h.nameAr||h.name)||"").slice(0,8)}</span>
            </div>
          ))}
        </div>
        <div style={{fontWeight:600,fontSize:12,color:bg.muted,marginBottom:7}}>Courses</div>
        <div style={{display:"flex",flexWrap:"wrap",gap:7,marginBottom:12}}>
          {(courses||[]).map(c=>(
            <div key={c.id} onClick={()=>setIconTarget(c.iconKey)} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:4,cursor:"pointer",background:bg.surface,borderRadius:10,padding:"8px 10px",border:`1px solid ${bg.border}`,minWidth:52}}>
              <span style={{fontSize:22}}>{(settings.iconMode||"specific")==="generic"?(icons.course_generic||"📘"):(icons[c.iconKey]||icons.course_generic||"📘")}</span>
              <span style={{fontSize:9,color:bg.muted,textAlign:"center"}}>{c.name.slice(0,6)}</span>
            </div>
          ))}
        </div>
        <div style={{fontWeight:600,fontSize:12,color:bg.muted,marginBottom:7}}>Navigation</div>
        <div style={{display:"flex",flexWrap:"wrap",gap:7}}>
          {["today","tasks","courses","habits","graph","notes","stats","settings"].map(k=>(
            <div key={k} onClick={()=>setIconTarget(`tab_${k}`)} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:4,cursor:"pointer",background:bg.surface,borderRadius:10,padding:"8px 10px",border:`1px solid ${bg.border}`,minWidth:52}}>
              <span style={{fontSize:22}}>{icons[`tab_${k}`]}</span>
              <span style={{fontSize:9,color:bg.muted}}>{k}</span>
            </div>
          ))}
        </div>
        <div style={{fontWeight:600,fontSize:12,color:bg.muted,margin:"12px 0 7px"}}>General</div>
        <div style={{display:"flex",flexWrap:"wrap",gap:7}}>
          {["course_generic","habit_generic","hub","session_node","remaining"].map(k=>(
            <div key={k} onClick={()=>setIconTarget(k)} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:4,cursor:"pointer",background:bg.surface,borderRadius:10,padding:"8px 10px",border:`1px solid ${bg.border}`,minWidth:52}}>
              <span style={{fontSize:22}}>{icons[k]}</span>
              <span style={{fontSize:9,color:bg.muted}}>{k.replace("_"," ")}</span>
            </div>
          ))}
        </div>
      </Section>

      {/* Danger Zone */}
      <Section title="⚠️ Danger Zone">
        {!resetConfirm?(
          <button onClick={()=>setResetConfirm(true)} style={{width:"100%",background:"#7f1d1d22",border:"1px solid #7f1d1d",borderRadius:10,color:"#ef4444",padding:"10px",cursor:"pointer",fontWeight:600,fontSize:13}}>{t.resetData}</button>
        ):(
          <div style={{background:"#7f1d1d22",borderRadius:10,padding:"12px",border:"1px solid #7f1d1d"}}>
            <div style={{fontSize:13,color:"#fca5a5",marginBottom:10}}>{t.resetConfirm}</div>
            <div style={{display:"flex",gap:8}}>
              <button onClick={async()=>{
                try{
                  const artifactStore = typeof window !== "undefined" && window.storage && typeof window.storage.list === "function" ? window.storage : null;
                  if (artifactStore) {
                    const keys = await artifactStore.list();
                    for (const k of (keys.keys || [])) {
                      await artifactStore.delete(k);
                    }
                  } else if (typeof window !== "undefined") {
                    Object.keys(window.localStorage)
                      .filter((k) => k.startsWith("mlpv4_"))
                      .forEach((k) => window.localStorage.removeItem(k));
                  }
                } catch {}
                window.location.reload();
              }} style={{flex:1,background:"#ef4444",border:"none",borderRadius:8,color:"#fff",padding:"8px",cursor:"pointer",fontWeight:700}}>Reset</button>
              <button onClick={()=>setResetConfirm(false)} style={{flex:1,background:"#1a2235",border:"none",borderRadius:8,color:"#94a3b8",padding:"8px",cursor:"pointer"}}>{t.cancel}</button>
            </div>
          </div>
        )}
      </Section>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// GRAPH VIEW
// ═══════════════════════════════════════════════════════════════
function GraphView({progress,icons,bg,accent,iconMode,courses,habits,todayHabits,tasks,graphSettings,t,isRTL,coursesLabel,habitsLabel}){
  const svgRef=useRef(),wrapRef=useRef();
  const prefs={...GRAPH_SETTINGS_DEFAULT,...(graphSettings||{})};
  const visibleCourses=(courses||[]).filter(c=>prefs.showCourses&&(prefs.showLocked?true:!c.locked));
  const visibleHabits=(habits||[]).filter(()=>prefs.showHabits);
  const completedCourses=visibleCourses.filter(c=>(progress[c.id]||0)>=c.sessions.length).length;
  const completedHabits=visibleHabits.filter(h=>Boolean(todayHabits?.[h.id])).length;
  const stageStats={
    overdue:(tasks||[]).filter(x=>!x.done&&x.dueDate&&x.dueDate<TODAY).length,
    today:(tasks||[]).filter(x=>!x.done&&x.dueDate===TODAY).length,
    upcoming:(tasks||[]).filter(x=>!x.done&&x.dueDate&&x.dueDate>TODAY).length,
    done:(tasks||[]).filter(x=>x.done).length,
  };

  useEffect(()=>{
    if(!wrapRef.current)return;
    const W=wrapRef.current.clientWidth||700;
    const H=520;
    const cX=W/2;
    const cY=H*0.58;
    const maxR=Math.max(170,Math.min(W,H)*0.43);

    const svg=d3.select(svgRef.current).attr("width",W).attr("height",H);
    svg.selectAll("*").remove();

    const defs=svg.append("defs");
    const glow=defs.append("filter").attr("id","graphGlow");
    glow.append("feGaussianBlur").attr("stdDeviation","2.2").attr("result","cb");
    const merge=glow.append("feMerge");
    merge.append("feMergeNode").attr("in","cb");
    merge.append("feMergeNode").attr("in","SourceGraphic");
    defs.append("pattern").attr("id","graphGrid").attr("width",36).attr("height",36).attr("patternUnits","userSpaceOnUse")
      .append("path").attr("d","M 36 0 L 0 0 0 36").attr("fill","none").attr("stroke",bg.border).attr("stroke-width","0.5");

    svg.append("rect").attr("width","100%").attr("height","100%").attr("fill",bg.bg).attr("rx",16);
    svg.append("rect").attr("width","100%").attr("height","100%").attr("fill","url(#graphGrid)").attr("rx",16).attr("opacity",0.72);

    const treeData={
      id:"hub",
      label:"My Life",
      emoji:icons.hub||"🏠",
      color:accent,
      type:"hub",
      children:[],
    };

    if(prefs.showCourses){
      const coursesNode={
        id:"courses_cat",
        label:coursesLabel||(isRTL?"الكورسات":"Courses"),
        emoji:icons.tab_courses||"📚",
        color:"#8b5cf6",
        type:"cat",
        children:[],
      };
      visibleCourses.slice(0,9).forEach(c=>{
        const done=progress[c.id]||0;
        const pct=Math.round(done/Math.max(c.sessions.length,1)*100);
        const courseEmoji=iconMode==="generic"?(icons.course_generic||"📘"):(icons[c.iconKey]||icons.course_generic||"📘");
        const courseNode={
          id:c.id,
          label:c.name,
          emoji:courseEmoji,
          color:c.locked?"#475569":(c.color||accent),
          type:"course",
          locked:c.locked,
          pct,
          complete:pct>=100,
          children:[],
        };
        if(!c.locked&&pct<100&&c.sessions[done]){
          courseNode.children.push({
            id:`${c.id}_next`,
            label:c.sessions[done].name,
            emoji:icons.session_node||"▸",
            color:c.color||"#8b5cf6",
            type:"session",
          });
        }
        coursesNode.children.push(courseNode);
      });
      if(coursesNode.children.length)treeData.children.push(coursesNode);
    }

    if(prefs.showHabits){
      const habitsNode={
        id:"habits_cat",
        label:habitsLabel||(isRTL?"العادات":"Habits"),
        emoji:icons.tab_habits||"✅",
        color:"#10b981",
        type:"cat",
        children:[],
      };
      visibleHabits.slice(0,8).forEach(h=>{
        const done=Boolean(todayHabits?.[h.id]);
        habitsNode.children.push({
          id:`habit_${h.id}`,
          label:h.name,
          emoji:done?"✓":(icons[h.iconKey]||icons.habit_generic||"✅"),
          color:h.color||"#10b981",
          type:"habit",
          complete:done,
        });
      });
      if(habitsNode.children.length)treeData.children.push(habitsNode);
    }

    if(prefs.showTaskStages){
      const stagesNode={
        id:"task_cat",
        label:isRTL?"مراحل المهام":"Task stages",
        emoji:icons.tab_tasks||"☰",
        color:"#0ea5e9",
        type:"cat",
        children:[
          {id:"stage_overdue",label:`${isRTL?"متأخر":"Overdue"} (${stageStats.overdue})`,emoji:stageStats.overdue?"●":"○",color:"#ef4444",type:"stage"},
          {id:"stage_today",label:`${isRTL?"اليوم":"Today"} (${stageStats.today})`,emoji:stageStats.today?"●":"○",color:"#f59e0b",type:"stage"},
          {id:"stage_upcoming",label:`${isRTL?"قادم":"Upcoming"} (${stageStats.upcoming})`,emoji:stageStats.upcoming?"●":"○",color:"#3b82f6",type:"stage"},
          {id:"stage_done",label:`${isRTL?"منجز":"Done"} (${stageStats.done})`,emoji:stageStats.done?"●":"○",color:"#10b981",type:"stage",complete:stageStats.done>0},
        ],
      };
      treeData.children.push(stagesNode);
    }

    const root=d3.hierarchy(treeData);
    const cluster=d3.cluster().size([2*Math.PI,maxR]);
    cluster(root);

    const polar=(d)=>{
      const a=d.x-Math.PI/2;
      const r=d.y;
      return {x:cX+Math.cos(a)*r,y:cY+Math.sin(a)*r};
    };

    const links=root.links();
    const linkPath=(l)=>{
      const s=polar(l.source);
      const t2=polar(l.target);
      const mx=(s.x+t2.x)/2;
      const my=(s.y+t2.y)/2;
      return `M${s.x},${s.y} Q${mx},${my} ${t2.x},${t2.y}`;
    };

    svg.append("g").selectAll("path").data(links).join("path")
      .attr("fill","none")
      .attr("stroke",d=>`${(d.target.data.color||accent)}66`)
      .attr("stroke-width",1.7)
      .attr("stroke-linecap","round")
      .attr("stroke-dasharray",d=>d.target.data.locked?"5,4":"none")
      .attr("d",linkPath);

    const nodeSel=svg.append("g").selectAll("g").data(root.descendants()).join("g")
      .attr("transform",d=>{const p=polar(d);return `translate(${p.x},${p.y})`;});

    nodeSel.filter(d=>Boolean(d.data.complete)).append("circle")
      .attr("r",d=>d.data.type==="hub"?31:15)
      .attr("fill","none")
      .attr("stroke","#10b981")
      .attr("stroke-width",2)
      .attr("stroke-dasharray","2,3")
      .style("filter","url(#graphGlow)");

    nodeSel.filter(d=>d.data.type==="course"&&!d.data.locked).each(function(d){
      const g=d3.select(this);
      const r=12;
      const pct=d.data.pct||0;
      const circ=2*Math.PI*r;
      g.append("circle").attr("r",r).attr("fill","none").attr("stroke",bg.border).attr("stroke-width",1.8);
      g.append("circle")
        .attr("r",r)
        .attr("fill","none")
        .attr("stroke",d.data.color||accent)
        .attr("stroke-width",1.8)
        .attr("stroke-dasharray",circ)
        .attr("stroke-dashoffset",circ*(1-pct/100))
        .attr("transform","rotate(-90)")
        .attr("stroke-linecap","round")
        .style("filter","url(#graphGlow)");
    });

    nodeSel.append("circle")
      .attr("r",d=>d.data.type==="hub"?25:(d.data.type==="cat"?16:(d.data.type==="session"?8:10)))
      .attr("fill",d=>d.data.type==="hub"?bg.surface:`${(d.data.color||accent)}1f`)
      .attr("stroke",d=>d.data.color||accent)
      .attr("stroke-width",d=>d.data.type==="hub"?2.3:1.7)
      .style("filter","url(#graphGlow)");

    nodeSel.append("text")
      .attr("text-anchor","middle")
      .attr("dominant-baseline","central")
      .attr("font-size",d=>d.data.type==="hub"?15:11)
      .attr("fill",bg.text)
      .text(d=>d.data.complete?"✓":(d.data.emoji||"●"));

    nodeSel.append("text")
      .attr("text-anchor","middle")
      .attr("y",d=>d.data.type==="hub"?38:22)
      .attr("font-size",9)
      .attr("fill",bg.muted)
      .text(d=>{
        const s=String(d.data.label||"").trim();
        return s.length>18?`${s.slice(0,18)}...`:s;
      });
  },[progress,icons,bg,accent,iconMode,courses,habits,todayHabits,tasks,prefs.showCourses,prefs.showHabits,prefs.showLocked,prefs.showTaskStages,isRTL,stageStats.done,stageStats.overdue,stageStats.today,stageStats.upcoming]);

  return(
    <div ref={wrapRef} style={{width:"100%"}}>
      {prefs.showCompletionPanel&&(
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:8,marginBottom:10}}>
          <div style={{background:bg.card,border:`1px solid #10b98166`,borderRadius:12,padding:"10px 12px",boxShadow:"0 0 20px #10b9811f"}}>
            <div style={{fontSize:11,color:bg.muted,marginBottom:4}}>{isRTL?"إنجاز الكورسات":"Courses completed"}</div>
            <div style={{fontSize:20,fontWeight:800,color:"#10b981"}}>{completedCourses}/{visibleCourses.length}</div>
          </div>
          <div style={{background:bg.card,border:`1px solid #3b82f666`,borderRadius:12,padding:"10px 12px",boxShadow:"0 0 20px #3b82f61f"}}>
            <div style={{fontSize:11,color:bg.muted,marginBottom:4}}>{isRTL?"عادات اليوم المكتملة":"Habits done today"}</div>
            <div style={{fontSize:20,fontWeight:800,color:"#3b82f6"}}>{completedHabits}/{visibleHabits.length}</div>
          </div>
          {prefs.showTaskStages&&(
            <div style={{background:bg.card,border:`1px solid ${bg.border}`,borderRadius:12,padding:"10px 12px"}}>
              <div style={{fontSize:11,color:bg.muted,marginBottom:4}}>{isRTL?"مراحل المهام":"Task stages"}</div>
              <div style={{fontSize:12,color:bg.text}}>{stageStats.overdue} overdue · {stageStats.today} today · {stageStats.upcoming} upcoming · {stageStats.done} done</div>
            </div>
          )}
        </div>
      )}
      <svg ref={svgRef} style={{width:"100%",height:520,borderRadius:14,display:"block"}}/>
      <div style={{fontSize:11,color:bg.muted,textAlign:"center",marginTop:8}}>{isRTL?"الشكل المتفرع رجع بدون أي تداخل للخطوط":"Branched tree layout restored with clean non-overlapping links"}</div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// POMODORO
// ═══════════════════════════════════════════════════════════════
function Pomodoro({t,accent,bg}){
  const [mins,setMins]=useState(25),[secs,setSecs]=useState(0);
  const [run,setRun]=useState(false),[mode,setMode]=useState("work");
  const [count,setCount]=useState(0);
  const ref=useRef();
  useEffect(()=>{
    if(run){ref.current=setInterval(()=>{setSecs(s=>{if(s===0){setMins(m=>{if(m===0){setRun(false);if(mode==="work"){setCount(x=>x+1);setMode("break");setMins(5);}else{setMode("work");setMins(25);}return 0;}return m-1;});return 59;}return s-1;});},1000);}
    return()=>clearInterval(ref.current);
  },[run,mode]);
  const total=(mode==="work"?25:5)*60,elapsed=total-(mins*60+secs),pct=Math.round(elapsed/total*100);
  const R=28,circ=2*Math.PI*R;
  return(
    <div style={{background:bg.surface,borderRadius:14,padding:"14px 16px",marginBottom:12,display:"flex",alignItems:"center",gap:14,flexWrap:"wrap",border:`1px solid ${bg.border}`}}>
      <div style={{position:"relative",flexShrink:0}}>
        <svg width={70} height={70} style={{transform:"rotate(-90deg)"}}>
          <circle cx={35} cy={35} r={R} fill="none" stroke={bg.border} strokeWidth={5}/>
          <circle cx={35} cy={35} r={R} fill="none" stroke={mode==="work"?accent:"#10b981"} strokeWidth={5} strokeDasharray={circ} strokeDashoffset={circ*(1-pct/100)} strokeLinecap="round" style={{transition:"stroke-dashoffset 0.8s"}}/>
        </svg>
        <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",fontSize:13,fontWeight:800,color:bg.text,fontVariantNumeric:"tabular-nums"}}>
          {String(mins).padStart(2,"0")}:{String(secs).padStart(2,"0")}
        </div>
      </div>
      <div style={{flex:1}}>
        <div style={{fontSize:11,color:bg.muted,marginBottom:6}}>⏱️ {t.pomodoroTitle} · <span style={{color:"#f59e0b"}}>{count} {t.sessionsDone2}</span></div>
        <div style={{display:"flex",gap:6,marginBottom:8}}>
          {[{id:"work",l:t.workMode},{id:"break",l:t.breakMode}].map(m=>(
            <button key={m.id} onClick={()=>{setMode(m.id);setMins(m.id==="work"?25:5);setSecs(0);setRun(false);}} style={{background:mode===m.id?accent+"22":"transparent",color:mode===m.id?accent:bg.muted,border:`1px solid ${mode===m.id?accent:bg.border}`,borderRadius:99,padding:"3px 11px",fontSize:11,cursor:"pointer"}}>{m.l}</button>
          ))}
        </div>
        <div style={{display:"flex",gap:7}}>
          <button onClick={()=>setRun(r=>!r)} style={{background:run?"#7f1d1d":accent+"33",border:"none",borderRadius:8,color:run?"#fca5a5":accent,padding:"7px 16px",fontSize:13,fontWeight:700,cursor:"pointer"}}>{run?"⏸":"▶"}</button>
          <button onClick={()=>{setRun(false);setMins(mode==="work"?25:5);setSecs(0);}} style={{background:bg.card,border:`1px solid ${bg.border}`,borderRadius:8,color:bg.muted,padding:"7px 12px",fontSize:13,cursor:"pointer"}}>↺</button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// NOTES
// ═══════════════════════════════════════════════════════════════
function Notes({notes,setNotes,t,bg,accent}){
  const ROOT_NOTES_FOLDER_ID="notes_root";
  const editorRef=useRef(null);
  const recorderRef=useRef(null);
  const mediaStreamRef=useRef(null);
  const audioChunksRef=useRef([]);
  const fileInputRef=useRef(null);

  const normalizeStore=(raw)=>{
    if(raw&&typeof raw==="object"&&!Array.isArray(raw)&&Array.isArray(raw.notes)&&Array.isArray(raw.folders)){
      return {
        version:2,
        folders:raw.folders.length?raw.folders:[{id:ROOT_NOTES_FOLDER_ID,name:"All Notes",parentId:null,createdAt:TODAY}],
        notes:raw.notes,
      };
    }
    const legacy=Array.isArray(raw)?raw:[];
    return {
      version:2,
      folders:[{id:ROOT_NOTES_FOLDER_ID,name:"All Notes",parentId:null,createdAt:TODAY}],
      notes:legacy.map(n=>({
        id:n.id||`note_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
        title:n.title||"Untitled",
        html:n.html||String(n.body||"").split("\n").map(x=>x.replace(/</g,"&lt;").replace(/>/g,"&gt;")).join("<br/>")||"",
        folderId:ROOT_NOTES_FOLDER_ID,
        created:n.created||TODAY,
        updatedAt:Date.now(),
        tags:Array.isArray(n.tags)?n.tags:[],
        attachments:Array.isArray(n.attachments)?n.attachments:[],
      })),
    };
  };

  const store=useMemo(()=>normalizeStore(notes),[notes]);
  const [active,setActive]=useState(null);
  const [activeFolderId,setActiveFolderId]=useState(ROOT_NOTES_FOLDER_ID);
  const [expandedFolders,setExpandedFolders]=useState({[ROOT_NOTES_FOLDER_ID]:true});
  const [newNoteTitle,setNewNoteTitle]=useState("");
  const [newFolderName,setNewFolderName]=useState("");
  const [search,setSearch]=useState("");
  const [tagInput,setTagInput]=useState("");
  const [recording,setRecording]=useState(false);
  const [isMobile,setIsMobile]=useState(typeof window!=="undefined"?window.innerWidth<900:false);

  useEffect(()=>{
    if(Array.isArray(notes))setNotes(normalizeStore(notes));
  },[notes,setNotes]);

  useEffect(()=>{
    if(typeof window==="undefined")return undefined;
    const onResize=()=>setIsMobile(window.innerWidth<900);
    window.addEventListener("resize",onResize);
    return()=>window.removeEventListener("resize",onResize);
  },[]);

  useEffect(()=>()=>{try{mediaStreamRef.current?.getTracks?.().forEach(tk=>tk.stop());}catch{}},[]);

  useEffect(()=>{
    if(active&&store.notes.some(n=>n.id===active))return;
    setActive(store.notes[0]?.id||null);
  },[store.notes,active]);

  const updateStore=(updater)=>setNotes(prev=>updater(normalizeStore(prev)));
  const folders=store.folders||[];
  const notesList=store.notes||[];

  const folderChildrenMap=useMemo(()=>{
    const map=new Map();
    folders.forEach(f=>{
      const pid=f.parentId??null;
      if(!map.has(pid))map.set(pid,[]);
      map.get(pid).push(f);
    });
    return map;
  },[folders]);
  const folderChildren=(pid)=>folderChildrenMap.get(pid??null)||[];

  const collectFolderIds=(rootId)=>{
    const stack=[rootId];
    const seen=new Set();
    while(stack.length){
      const id=stack.pop();
      if(!id||seen.has(id))continue;
      seen.add(id);
      folderChildren(id).forEach(ch=>stack.push(ch.id));
    }
    return seen;
  };

  const activeScope=collectFolderIds(activeFolderId||ROOT_NOTES_FOLDER_ID);
  const filtered=notesList.filter(n=>{
    if(!activeScope.has(n.folderId||ROOT_NOTES_FOLDER_ID))return false;
    if(!search.trim())return true;
    const plain=(n.html||"").replace(/<[^>]*>/g," ");
    const hay=[n.title,plain,(n.tags||[]).join(" ")].join(" ").toLowerCase();
    return hay.includes(search.toLowerCase());
  });

  const activeNote=notesList.find(n=>n.id===active)||null;

  useEffect(()=>{
    if(!editorRef.current)return;
    const html=activeNote?.html||"";
    if(editorRef.current.innerHTML!==html)editorRef.current.innerHTML=html;
  },[activeNote?.id,activeNote?.html]);

  const createNote=()=>{
    const title=(newNoteTitle||"").trim();
    if(!title)return;
    const n={
      id:`note_${Date.now()}`,
      title,
      html:"",
      folderId:activeFolderId||ROOT_NOTES_FOLDER_ID,
      created:TODAY,
      updatedAt:Date.now(),
      tags:[],
      attachments:[],
    };
    updateStore(s=>({...s,notes:[n,...s.notes]}));
    setActive(n.id);
    setNewNoteTitle("");
  };

  const updateNote=(id,patch)=>updateStore(s=>({...s,notes:(s.notes||[]).map(n=>n.id===id?{...n,...patch,updatedAt:Date.now()}:n)}));
  const deleteNote=(id)=>{
    updateStore(s=>({...s,notes:(s.notes||[]).filter(n=>n.id!==id)}));
    if(active===id)setActive(null);
  };

  const createFolder=(parentId)=>{
    const v=(newFolderName||"").trim();
    if(!v)return;
    const f={id:`folder_${Date.now()}`,name:v,parentId:parentId??ROOT_NOTES_FOLDER_ID,createdAt:TODAY};
    updateStore(s=>({...s,folders:[...(s.folders||[]),f]}));
    setExpandedFolders(p=>({...p,[parentId??ROOT_NOTES_FOLDER_ID]:true}));
    setNewFolderName("");
  };

  const renameFolder=(id,name)=>{
    const v=(name||"").trim();
    if(!v)return;
    updateStore(s=>({...s,folders:(s.folders||[]).map(f=>f.id===id?{...f,name:v}:f)}));
  };

  const deleteFolder=(id)=>{
    if(id===ROOT_NOTES_FOLDER_ID)return;
    const ids=collectFolderIds(id);
    updateStore(s=>({
      ...s,
      folders:(s.folders||[]).filter(f=>!ids.has(f.id)),
      notes:(s.notes||[]).map(n=>ids.has(n.folderId)?{...n,folderId:ROOT_NOTES_FOLDER_ID}:n),
    }));
    if(ids.has(activeFolderId))setActiveFolderId(ROOT_NOTES_FOLDER_ID);
  };

  const applyCmd=(cmd,val)=>{
    if(!editorRef.current)return;
    editorRef.current.focus();
    try{document.execCommand("styleWithCSS",false,true);}catch{}
    document.execCommand(cmd,false,val);
    if(activeNote)updateNote(activeNote.id,{html:editorRef.current.innerHTML});
  };

  const applyDirection=(dir)=>{
    if(!editorRef.current||!activeNote)return;
    editorRef.current.focus();
    editorRef.current.style.direction=dir;
    if(dir==="rtl")editorRef.current.style.textAlign="right";
    if(dir==="ltr")editorRef.current.style.textAlign="left";
    updateNote(activeNote.id,{html:editorRef.current.innerHTML,dir});
  };

  const insertTodoLine=()=>{
    if(!editorRef.current||!activeNote)return;
    editorRef.current.focus();
    const todoHtml='<div data-todo-line="0"><span data-todo-toggle="0" contenteditable="false" style="display:inline-block;min-width:1.1em;cursor:pointer;user-select:none;">☐</span><span data-todo-text="1">&nbsp;</span></div>';
    document.execCommand("insertHTML",false,todoHtml);
    updateNote(activeNote.id,{html:editorRef.current.innerHTML});
  };

  const handleTodoToggle=(target)=>{
    if(!editorRef.current||!activeNote)return false;
    const toggle=target?.closest?.("[data-todo-toggle]");
    if(!toggle||!editorRef.current.contains(toggle))return false;
    const line=toggle.closest("[data-todo-line]");
    if(!line)return false;

    const done=line.getAttribute("data-todo-line")==="1";
    const nextDone=!done;
    line.setAttribute("data-todo-line",nextDone?"1":"0");
    toggle.textContent=nextDone?"☑":"☐";
    line.style.textDecoration=nextDone?"line-through":"none";
    line.style.opacity=nextDone?"0.72":"1";
    updateNote(activeNote.id,{html:editorRef.current.innerHTML});
    return true;
  };

  const toArabicDigits=(num)=>String(num).replace(/\d/g,d=>"٠١٢٣٤٥٦٧٨٩"[Number(d)]);

  const insertCustomListLine=(kind)=>{
    if(!editorRef.current||!activeNote)return;
    editorRef.current.focus();

    let prefix="•";
    if(kind==="star")prefix="★";
    if(kind==="dash")prefix="-";
    if(kind==="arabic"){
      const txt=(editorRef.current.innerText||"").split("\n");
      const used=txt
        .map(line=>line.trim())
        .filter(line=>/^([٠-٩]+)\./.test(line)).length;
      prefix=`${toArabicDigits(used+1)}.`;
    }

    const html=`<div data-custom-list="${kind}">${prefix}&nbsp;</div>`;
    document.execCommand("insertHTML",false,html);
    updateNote(activeNote.id,{html:editorRef.current.innerHTML});
  };

  const addTag=()=>{
    if(!activeNote)return;
    const v=(tagInput||"").trim();
    if(!v)return;
    const tags=[...(activeNote.tags||[])];
    if(!tags.includes(v))tags.push(v);
    updateNote(activeNote.id,{tags});
    setTagInput("");
  };
  const removeTag=(tag)=>{if(activeNote)updateNote(activeNote.id,{tags:(activeNote.tags||[]).filter(tg=>tg!==tag)});};

  const addAttachments=async(fileList)=>{
    if(!activeNote||!fileList?.length)return;
    const files=Array.from(fileList);
    const data=await Promise.all(files.map(file=>new Promise((resolve)=>{
      const fr=new FileReader();
      fr.onload=()=>resolve({
        id:`att_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
        name:file.name,
        type:file.type||"application/octet-stream",
        size:file.size||0,
        dataUrl:String(fr.result||""),
        createdAt:Date.now(),
      });
      fr.readAsDataURL(file);
    })));
    updateNote(activeNote.id,{attachments:[...(activeNote.attachments||[]),...data]});
  };

  const removeAttachment=(attId)=>{
    if(!activeNote)return;
    updateNote(activeNote.id,{attachments:(activeNote.attachments||[]).filter(a=>a.id!==attId)});
  };

  const startRecording=async()=>{
    if(recording||!activeNote)return;
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      mediaStreamRef.current=stream;
      const rec=new MediaRecorder(stream);
      recorderRef.current=rec;
      audioChunksRef.current=[];
      rec.ondataavailable=(e)=>{if(e.data?.size)audioChunksRef.current.push(e.data);};
      rec.onstop=()=>{
        const blob=new Blob(audioChunksRef.current,{type:"audio/webm"});
        const fr=new FileReader();
        fr.onload=()=>{
          const att={
            id:`att_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
            name:`recording_${new Date().toISOString().replace(/[:.]/g,"-")}.webm`,
            type:"audio/webm",
            size:blob.size,
            dataUrl:String(fr.result||""),
            createdAt:Date.now(),
          };
          updateNote(activeNote.id,{attachments:[...(activeNote.attachments||[]),att]});
        };
        fr.readAsDataURL(blob);
        try{mediaStreamRef.current?.getTracks?.().forEach(tk=>tk.stop());}catch{}
      };
      rec.start();
      setRecording(true);
    }catch{}
  };

  const stopRecording=()=>{
    if(!recorderRef.current)return;
    recorderRef.current.stop();
    setRecording(false);
  };

  const exportPdf=()=>{
    if(!activeNote)return;
    const w=window.open("","_blank","width=900,height=700");
    if(!w)return;
    const att=(activeNote.attachments||[]).map(a=>`<li>${a.name}</li>`).join("");
    const html=`<!doctype html><html><head><meta charset=\"utf-8\"/><title>${activeNote.title}</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#111}h1{margin:0 0 12px} .meta{color:#666;font-size:12px;margin-bottom:18px} .content{line-height:1.6} ul{margin-top:16px}</style></head><body><h1>${activeNote.title}</h1><div class=\"meta\">${activeNote.created}</div><div class=\"content\">${activeNote.html||""}</div>${att?`<h3>Attachments</h3><ul>${att}</ul>`:""}</body></html>`;
    w.document.open();
    w.document.write(html);
    w.document.close();
    setTimeout(()=>{w.focus();w.print();},220);
  };

  const renderFolderTree=(pid=ROOT_NOTES_FOLDER_ID,depth=0)=>folderChildren(pid).map(f=>{
    const open=expandedFolders[f.id]!==false;
    const children=folderChildren(f.id);
    return(
      <div key={f.id} style={{marginBottom:4,marginLeft:depth*10}}>
        <div style={{display:"flex",alignItems:"center",gap:6,background:activeFolderId===f.id?accent+"22":bg.surface,border:`1px solid ${activeFolderId===f.id?accent:bg.border}`,borderRadius:8,padding:"6px 8px"}}>
          <button onClick={()=>setExpandedFolders(p=>({...p,[f.id]:!open}))} style={{width:18,height:18,borderRadius:6,border:`1px solid ${bg.border}`,background:bg.card,color:bg.muted,cursor:"pointer"}}>{children.length?(open?"▾":"▸"):"•"}</button>
          <button onClick={()=>setActiveFolderId(f.id)} style={{flex:1,textAlign:"left",background:"transparent",border:"none",color:bg.text,fontSize:12,cursor:"pointer"}}>{f.name}</button>
          <button onClick={()=>deleteFolder(f.id)} style={{background:"#7f1d1d22",border:"1px solid #7f1d1d",borderRadius:7,color:"#ef4444",padding:"2px 6px",fontSize:10,cursor:"pointer"}}>🗑️</button>
        </div>
        {open&&renderFolderTree(f.id,depth+1)}
      </div>
    );
  });

  return(
    <div style={{display:"flex",gap:10,minHeight:isMobile?"auto":560,flexDirection:isMobile?"column":"row"}}>
      <div style={{width:isMobile?"100%":280,flexShrink:0,display:"flex",flexDirection:"column",gap:8,maxHeight:isMobile?"none":560}}>
        <div style={{display:"grid",gridTemplateColumns:"1fr auto",gap:6}}>
          <input value={newNoteTitle} onChange={e=>setNewNoteTitle(e.target.value)} onKeyDown={e=>e.key==="Enter"&&createNote()} placeholder={t.newNote} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,padding:"8px 9px",color:bg.text,fontSize:12,outline:"none"}}/>
          <button onClick={createNote} style={{background:accent,border:"none",borderRadius:8,color:"#fff",padding:"8px 12px",cursor:"pointer",fontSize:12,fontWeight:700}}>+ Note</button>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr auto auto",gap:6}}>
          <input value={newFolderName} onChange={e=>setNewFolderName(e.target.value)} onKeyDown={e=>e.key==="Enter"&&createFolder(activeFolderId)} placeholder="Folder name" style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,padding:"8px 9px",color:bg.text,fontSize:12,outline:"none"}}/>
          <button onClick={()=>createFolder(activeFolderId)} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,color:bg.text,padding:"8px 10px",cursor:"pointer",fontSize:11}}>+ Sub</button>
          <button onClick={()=>createFolder(ROOT_NOTES_FOLDER_ID)} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,color:bg.text,padding:"8px 10px",cursor:"pointer",fontSize:11}}>+ Root</button>
        </div>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder={t.searchNotes} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,padding:"8px 9px",color:bg.text,fontSize:12,outline:"none"}}/>

        <div style={{flex:1,overflowY:"auto",background:bg.card,border:`1px solid ${bg.border}`,borderRadius:12,padding:8}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}>
            <button onClick={()=>setActiveFolderId(ROOT_NOTES_FOLDER_ID)} style={{background:activeFolderId===ROOT_NOTES_FOLDER_ID?accent+"22":"transparent",border:`1px solid ${activeFolderId===ROOT_NOTES_FOLDER_ID?accent:bg.border}`,borderRadius:8,color:activeFolderId===ROOT_NOTES_FOLDER_ID?accent:bg.text,padding:"5px 8px",cursor:"pointer",fontSize:11,fontWeight:700}}>All Notes</button>
            <div style={{fontSize:10,color:bg.muted}}>{filtered.length} notes</div>
          </div>
          {renderFolderTree()}
          <div style={{height:1,background:bg.border,margin:"8px 0"}}/>
          {!filtered.length&&<div style={{fontSize:11,color:bg.muted,textAlign:"center",padding:12}}>📝</div>}
          {filtered.map(n=>(
            <div key={n.id} onClick={()=>setActive(n.id)} style={{padding:"9px 10px",borderRadius:10,marginBottom:5,cursor:"pointer",background:active===n.id?accent+"22":bg.surface,border:`1px solid ${active===n.id?accent:bg.border}`,transition:"all 0.15s"}}>
              <div style={{fontSize:12,fontWeight:700,color:active===n.id?accent:bg.text,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{n.title}</div>
              <div style={{fontSize:9,color:bg.muted,marginTop:2}}>{n.created}</div>
              {!!(n.tags||[]).length&&<div style={{display:"flex",gap:4,flexWrap:"wrap",marginTop:4}}>{(n.tags||[]).slice(0,3).map(tag=><span key={`${n.id}_${tag}`} style={{fontSize:9,padding:"1px 6px",borderRadius:99,border:`1px solid ${bg.border}`,color:bg.muted}}>#{tag}</span>)}</div>}
            </div>
          ))}
        </div>
      </div>

      <div style={{flex:1,display:"flex",flexDirection:"column",gap:8,minHeight:isMobile?400:0}}>
        {activeNote?(
          <>
            <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
              <input value={activeNote.title} onChange={e=>updateNote(activeNote.id,{title:e.target.value})} style={{flex:1,background:"transparent",border:"none",borderBottom:`1px solid ${bg.border}`,color:bg.text,fontSize:18,fontWeight:800,padding:"4px 0",outline:"none"}}/>
              <button onClick={exportPdf} style={{background:accent+"22",border:`1px solid ${accent}`,borderRadius:8,color:accent,padding:"6px 9px",fontSize:11,cursor:"pointer",fontWeight:700}}>PDF</button>
              <button onClick={()=>deleteNote(activeNote.id)} style={{background:"#7f1d1d22",border:"1px solid #7f1d1d",borderRadius:8,color:"#ef4444",padding:"6px 9px",fontSize:11,cursor:"pointer"}}>Delete</button>
            </div>

            <div style={{background:bg.card,border:`1px solid ${bg.border}`,borderRadius:12,padding:8,display:"flex",flexDirection:"column",gap:8}}>
              <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"repeat(4,minmax(0,1fr))",gap:8}}>
                <select onChange={e=>applyCmd("fontName",e.target.value)} defaultValue="" style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,padding:"7px 8px",color:bg.text,fontSize:11}}>
                  <option value="" disabled>Font family</option>
                  {["Arial","Verdana","Tahoma","Trebuchet MS","Georgia","Times New Roman","Courier New","monospace"].map(f=><option key={f} value={f}>{f}</option>)}
                </select>
                <select onChange={e=>applyCmd("fontSize",e.target.value)} defaultValue="" style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,padding:"7px 8px",color:bg.text,fontSize:11}}>
                  <option value="" disabled>Font size</option>
                  {[1,2,3,4,5,6,7].map(s=><option key={s} value={s}>Size {s}</option>)}
                </select>
                <div style={{display:"flex",alignItems:"center",gap:6,background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,padding:"6px 8px"}}>
                  <span style={{fontSize:11,color:bg.muted}}>Text</span>
                  <input type="color" onChange={e=>applyCmd("foreColor",e.target.value)} style={{background:"transparent",border:"none",padding:0,width:24,height:24,cursor:"pointer"}}/>
                </div>
                <div style={{display:"flex",alignItems:"center",gap:6,background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,padding:"6px 8px"}}>
                  <span style={{fontSize:11,color:bg.muted}}>Mark</span>
                  <input type="color" onChange={e=>applyCmd("hiliteColor",e.target.value)} style={{background:"transparent",border:"none",padding:0,width:24,height:24,cursor:"pointer"}}/>
                </div>
              </div>

              <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                {[{l:"B",c:"bold"},{l:"I",c:"italic"},{l:"U",c:"underline"},{l:"S",c:"strikeThrough"},{l:"H1",c:"formatBlock",v:"h1"},{l:"H2",c:"formatBlock",v:"h2"},{l:"Quote",c:"formatBlock",v:"blockquote"},{l:"Numbered",c:"insertOrderedList"},{l:"Bullets",c:"insertUnorderedList"},{l:"Divider",c:"insertHorizontalRule"}].map(btn=>(
                  <button key={btn.l} onClick={()=>applyCmd(btn.c,btn.v)} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,color:bg.text,padding:"6px 9px",fontSize:11,cursor:"pointer",fontWeight:700,minWidth:34}}>{btn.l}</button>
                ))}
                <button onClick={insertTodoLine} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,color:bg.text,padding:"6px 9px",fontSize:11,cursor:"pointer",fontWeight:700,minWidth:46}} title="Checkable todo line">☐ Todo</button>
                <button onClick={()=>insertCustomListLine("dot")} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,color:bg.text,padding:"6px 9px",fontSize:11,cursor:"pointer",fontWeight:700,minWidth:34}} title="Dot bullet">•</button>
                <button onClick={()=>insertCustomListLine("star")} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,color:bg.text,padding:"6px 9px",fontSize:11,cursor:"pointer",fontWeight:700,minWidth:34}} title="Star bullet">★</button>
                <button onClick={()=>insertCustomListLine("arabic")} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,color:bg.text,padding:"6px 9px",fontSize:11,cursor:"pointer",fontWeight:700,minWidth:34}} title="Arabic numbering">١.</button>
                <button onClick={()=>insertCustomListLine("dash")} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,color:bg.text,padding:"6px 9px",fontSize:11,cursor:"pointer",fontWeight:700,minWidth:34}} title="Dash list">-</button>
              </div>

              <div style={{display:"flex",flexWrap:"wrap",gap:6,alignItems:"center"}}>
                <span style={{fontSize:11,color:bg.muted,padding:"0 3px"}}>Align</span>
                <button onClick={()=>applyCmd("justifyLeft")} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,color:bg.text,padding:"6px 9px",fontSize:12,cursor:"pointer"}} title="Align left">⟸</button>
                <button onClick={()=>applyCmd("justifyCenter")} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,color:bg.text,padding:"6px 9px",fontSize:12,cursor:"pointer"}} title="Align center">≡</button>
                <button onClick={()=>applyCmd("justifyRight")} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,color:bg.text,padding:"6px 9px",fontSize:12,cursor:"pointer"}} title="Align right">⟹</button>
                <button onClick={()=>applyCmd("justifyFull")} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,color:bg.text,padding:"6px 9px",fontSize:12,cursor:"pointer"}} title="Justify">☰</button>
                <span style={{fontSize:11,color:bg.muted,padding:"0 3px 0 8px"}}>Direction</span>
                <button onClick={()=>applyDirection("ltr")} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,color:bg.text,padding:"6px 9px",fontSize:11,cursor:"pointer",fontWeight:700}} title="Left to right">LTR</button>
                <button onClick={()=>applyDirection("rtl")} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,color:bg.text,padding:"6px 9px",fontSize:11,cursor:"pointer",fontWeight:700}} title="Right to left">RTL</button>
              </div>
            </div>

            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              onPointerDown={e=>{
                if(handleTodoToggle(e.target)){
                  e.preventDefault();
                  e.stopPropagation();
                }
              }}
              onInput={e=>updateNote(activeNote.id,{html:e.currentTarget.innerHTML})}
              style={{flex:1,background:bg.bg,border:`1px solid ${bg.border}`,borderRadius:12,color:bg.text,fontSize:14,padding:"16px",outline:"none",overflowY:"auto",lineHeight:1.8,minHeight:220,boxShadow:"inset 0 0 0 1px #ffffff08",direction:activeNote.dir||"ltr"}}
            />

            <div style={{background:bg.card,border:`1px solid ${bg.border}`,borderRadius:10,padding:10}}>
              <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr auto auto",gap:8,marginBottom:8}}>
                <input value={tagInput} onChange={e=>setTagInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addTag()} placeholder="Add tag" style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,padding:"8px 9px",color:bg.text,fontSize:12,outline:"none"}}/>
                <button onClick={addTag} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,color:bg.text,padding:"8px 10px",fontSize:11,cursor:"pointer"}}>+ Tag</button>
                <button onClick={()=>fileInputRef.current?.click()} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:8,color:bg.text,padding:"8px 10px",fontSize:11,cursor:"pointer"}}>Attach</button>
              </div>
              <input ref={fileInputRef} type="file" multiple style={{display:"none"}} onChange={e=>{addAttachments(e.target.files);e.target.value="";}}/>
              <div style={{display:"flex",gap:8,marginBottom:8}}>
                {!recording?<button onClick={startRecording} style={{background:"#ef444422",border:"1px solid #ef4444",borderRadius:8,color:"#ef4444",padding:"6px 10px",fontSize:11,cursor:"pointer"}}>Start recording</button>:<button onClick={stopRecording} style={{background:"#10b98122",border:"1px solid #10b981",borderRadius:8,color:"#10b981",padding:"6px 10px",fontSize:11,cursor:"pointer"}}>Stop recording</button>}
              </div>

              <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:8}}>
                {(activeNote.tags||[]).map(tag=>(
                  <button key={tag} onClick={()=>removeTag(tag)} style={{fontSize:10,padding:"2px 8px",borderRadius:999,border:`1px solid ${bg.border}`,background:bg.surface,color:bg.muted,cursor:"pointer"}}>#{tag} ×</button>
                ))}
              </div>

              <div style={{display:"flex",flexDirection:"column",gap:7,maxHeight:180,overflowY:"auto"}}>
                {(activeNote.attachments||[]).map(att=>(
                  <div key={att.id} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"7px 9px"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
                      <a href={att.dataUrl} download={att.name} style={{flex:1,color:accent,fontSize:11,textDecoration:"none",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{att.name}</a>
                      <button onClick={()=>removeAttachment(att.id)} style={{background:"#7f1d1d22",border:"1px solid #7f1d1d",borderRadius:7,color:"#ef4444",padding:"2px 7px",fontSize:10,cursor:"pointer"}}>Delete</button>
                    </div>
                    {String(att.type||"").startsWith("image/")&&<img src={att.dataUrl} alt={att.name} style={{maxWidth:"100%",maxHeight:150,borderRadius:8}}/>}
                    {String(att.type||"").startsWith("audio/")&&<audio controls src={att.dataUrl} style={{width:"100%"}}/>}
                    {String(att.type||"").startsWith("video/")&&<video controls src={att.dataUrl} style={{width:"100%",maxHeight:170,borderRadius:8}}/>}
                  </div>
                ))}
                {!(activeNote.attachments||[]).length&&<div style={{fontSize:11,color:bg.muted}}>No attachments yet.</div>}
              </div>
            </div>
          </>
        ):(
          <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:8}}>
            <div style={{fontSize:34}}>🗂️</div>
            <div style={{color:bg.muted,fontSize:13}}>Create or select a note.</div>
          </div>
        )}
      </div>
    </div>
  );
}

function TabIcon({id,size=18}){
  const stroke={stroke:"currentColor",strokeWidth:1.9,fill:"none",strokeLinecap:"round",strokeLinejoin:"round"};
  const w=size,h=size;
  if(id==="today")return <svg width={w} height={h} viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2" {...stroke}/><path d="M8 3v4M16 3v4M3 10h18" {...stroke}/></svg>;
  if(id==="tasks")return <svg width={w} height={h} viewBox="0 0 24 24"><path d="M9 7h11M9 12h11M9 17h11" {...stroke}/><path d="M4 7l1.5 1.5L7.5 6M4 12l1.5 1.5L7.5 11M4 17l1.5 1.5L7.5 16" {...stroke}/></svg>;
  if(id==="courses")return <svg width={w} height={h} viewBox="0 0 24 24"><path d="M4 6.5c0-1 0.8-1.8 1.8-1.8H20v14.8H5.8c-1 0-1.8-0.8-1.8-1.8z" {...stroke}/><path d="M4 6.5v11" {...stroke}/></svg>;
  if(id==="habits")return <svg width={w} height={h} viewBox="0 0 24 24"><path d="M20 7L10 17l-5-5" {...stroke}/></svg>;
  if(id==="graph")return <svg width={w} height={h} viewBox="0 0 24 24"><circle cx="6" cy="12" r="2" {...stroke}/><circle cx="18" cy="6" r="2" {...stroke}/><circle cx="18" cy="18" r="2" {...stroke}/><path d="M8 12h8M17 8l-4 3M17 16l-4-3" {...stroke}/></svg>;
  if(id==="notes")return <svg width={w} height={h} viewBox="0 0 24 24"><path d="M7 3h10l4 4v14H7z" {...stroke}/><path d="M17 3v4h4M10 12h7M10 16h7" {...stroke}/></svg>;
  if(id==="stats")return <svg width={w} height={h} viewBox="0 0 24 24"><path d="M4 20V9M10 20V4M16 20v-7M22 20v-4" {...stroke}/></svg>;
  if(id==="settings")return <svg width={w} height={h} viewBox="0 0 24 24"><path d="M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z" {...stroke}/><path d="M19 12a7 7 0 00-.1-1l2-1.5-2-3.5-2.4 1a7 7 0 00-1.7-1L14.5 3h-5L9.2 5a7 7 0 00-1.7 1l-2.4-1-2 3.5 2 1.5a7 7 0 000 2l-2 1.5 2 3.5 2.4-1a7 7 0 001.7 1l.3 2h5l.3-2a7 7 0 001.7-1l2.4 1 2-3.5-2-1.5c.1-.3.1-.7.1-1z" {...stroke}/></svg>;
  return <span style={{fontSize:size}}>•</span>;
}

function TaskBoard({tasks,setTasks,folders,t,bg,accent,isRTL,activeFolderId,onActiveFolderChange}){
  const iconBtnBase={
    width:30,height:30,display:"inline-flex",alignItems:"center",justifyContent:"center",
    borderRadius:8,border:`1px solid ${bg.border}`,background:bg.surface,color:bg.muted,
    cursor:"pointer",fontSize:14,flexShrink:0,
  };
  const [title,setTitle]=useState("");
  const [folderId,setFolderId]=useState(ROOT_MY_LIFE_ID);
  const [priority,setPriority]=useState("medium");
  const [taskType,setTaskType]=useState("personal");
  const [startDate,setStartDate]=useState(TODAY);
  const [dueDate,setDueDate]=useState(TODAY);
  const [dueTime,setDueTime]=useState("");
  const [repeat,setRepeat]=useState("none");
  const [reminder,setReminder]=useState("none");
  const [estimateMin,setEstimateMin]=useState(25);
  const [tagsInput,setTagsInput]=useState("");
  const [subtaskInput,setSubtaskInput]=useState("");
  const [note,setNote]=useState("");
  const [location,setLocation]=useState("");
  const [advancedOpen,setAdvancedOpen]=useState(false);
  const [search,setSearch]=useState("");
  const [uiMode,setUiMode]=useState("simple");
  const [statusFilter,setStatusFilter]=useState("open");
  const [smartFilter,setSmartFilter]=useState("all");
  const [dueFilter,setDueFilter]=useState("all");
  const [folderFilter,setFolderFilter]=useState("all");
  const [priorityFilter,setPriorityFilter]=useState("all");
  const [sortBy,setSortBy]=useState("created_desc");
  const [viewMode,setViewMode]=useState("list");
  const [editingId,setEditingId]=useState(null);
  const [listDragTaskId,setListDragTaskId]=useState(null);
  const [quickAddOpen,setQuickAddOpen]=useState(false);
  const [quickTitle,setQuickTitle]=useState("");
  const [quickFolderId,setQuickFolderId]=useState(ROOT_MY_LIFE_ID);
  const [quickPriority,setQuickPriority]=useState("medium");
  const [quickTaskType,setQuickTaskType]=useState("personal");
  const [quickDate,setQuickDate]=useState(TODAY);
  const [taskTypeFilter,setTaskTypeFilter]=useState("all");
  const [calendarMode,setCalendarMode]=useState("month");
  const [calendarMonth,setCalendarMonth]=useState(()=>new Date(`${TODAY}T00:00:00`));
  const [selectedCalendarDate,setSelectedCalendarDate]=useState(TODAY);
  const remindedRef=useRef(new Set());
  const listLongPressRef=useRef(null);

  const myLifeFolderId = useMemo(() => {
    if ((folders || []).some((f) => f.id === ROOT_MY_LIFE_ID)) return ROOT_MY_LIFE_ID;
    return (folders || [])[0]?.id || ROOT_MY_LIFE_ID;
  }, [folders]);

  useEffect(()=>{
    if((folders||[]).some(f=>f.id===folderId))return;
    setFolderId(myLifeFolderId);
  },[folders,folderId,myLifeFolderId]);

  useEffect(()=>{
    if((folders||[]).some(f=>f.id===quickFolderId))return;
    setQuickFolderId(myLifeFolderId);
  },[folders,quickFolderId,myLifeFolderId]);

  useEffect(()=>{
    if(!activeFolderId||activeFolderId==="all"){
      setFolderFilter("all");
      return;
    }
    setFolderFilter(activeFolderId);
    if((folders||[]).some(f=>f.id===activeFolderId)){
      setFolderId(activeFolderId);
      setQuickFolderId(activeFolderId);
    }
  },[activeFolderId,folders]);

  const folderScopeSet = useMemo(() => {
    if (folderFilter === "all") return null;
    const childrenByParent = new Map();
    (folders || []).forEach((folder) => {
      const pid = folder.parentId ?? null;
      if (!childrenByParent.has(pid)) childrenByParent.set(pid, []);
      childrenByParent.get(pid).push(folder.id);
    });
    const stack = [folderFilter];
    const seen = new Set();
    while (stack.length) {
      const id = stack.pop();
      if (!id || seen.has(id)) continue;
      seen.add(id);
      (childrenByParent.get(id) || []).forEach((childId) => stack.push(childId));
    }
    return seen;
  }, [folders, folderFilter]);

  useEffect(()=>{
    if(typeof window==="undefined"||!("Notification" in window))return;
    const timer=setInterval(()=>{
      if(Notification.permission!=="granted")return;
      const now=Date.now();
      (tasks||[]).forEach(task=>{
        if(task.done||!task.dueDate||!task.reminder||task.reminder==="none")return;
        const dueAt=new Date(`${task.dueDate}T${task.dueTime||"23:59"}:00`).getTime();
        if(Number.isNaN(dueAt))return;
        let offset=0;
        if(task.reminder==="15m")offset=15*60*1000;
        if(task.reminder==="60m")offset=60*60*1000;
        if(task.reminder==="1d")offset=24*60*60*1000;
        const remindAt=dueAt-offset;
        if(now>=remindAt && now<=dueAt){
          const key=`${task.id}_${task.dueDate}_${task.dueTime||""}`;
          if(remindedRef.current.has(key))return;
          remindedRef.current.add(key);
          const body=[task.dueDate,task.dueTime||"",task.location||""].filter(Boolean).join(" • ");
          new Notification(task.title,{body});
        }
      });
    },30000);
    return()=>clearInterval(timer);
  },[tasks]);

  const nextDateFromRepeat=(dateStr,repeatRule)=>{
    if(!dateStr||repeatRule==="none")return dateStr;
    const d=new Date(dateStr+"T00:00:00");
    if(Number.isNaN(d.getTime()))return dateStr;
    if(repeatRule==="daily")d.setDate(d.getDate()+1);
    if(repeatRule==="weekdays"){
      d.setDate(d.getDate()+1);
      while([0,6].includes(d.getDay()))d.setDate(d.getDate()+1);
    }
    if(repeatRule==="weekly")d.setDate(d.getDate()+7);
    if(repeatRule==="monthly")d.setMonth(d.getMonth()+1);
    return d.toISOString().slice(0,10);
  };

  const addTask=()=>{
    const clean=(title||"").trim();
    if(!clean)return;
    const parsedTags=(tagsInput||"")
      .split(",")
      .map(x=>x.trim())
      .filter(Boolean)
      .slice(0,8);
    const parsedSubtasks=(subtaskInput||"")
      .split(",")
      .map(x=>x.trim())
      .filter(Boolean)
      .slice(0,20)
      .map((txt,i)=>({id:`sub_${Date.now()}_${i}`,title:txt,done:false}));
    const task={
      id:`task_${Date.now()}`,
      title:clean,
      folderId:folderId||myLifeFolderId,
      priority,
      taskType,
      startDate:startDate||TODAY,
      dueDate:dueDate||TODAY,
      dueTime:dueTime||"",
      repeat,
      reminder,
      estimateMin:Number(estimateMin)||0,
      tags:parsedTags,
      subtasks:parsedSubtasks,
      note:(note||"").trim(),
      location:(location||"").trim(),
      pinned:false,
      done:false,
      createdAt:Date.now(),
    };
    setTasks(p=>[task,...(p||[])]);
    setTitle("");
    setNote("");
    setLocation("");
    setTagsInput("");
    setSubtaskInput("");
    setDueTime("");
    setRepeat("none");
    setReminder("none");
    setEstimateMin(25);
  };

  const toggleTask=(id)=>setTasks(p=>{
    let generated=null;
    const next=(p||[]).map(x=>{
      if(x.id!==id)return x;
      const willDone=!x.done;
      if(willDone && x.repeat && x.repeat!=="none"){
        generated={
          ...x,
          id:`task_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
          dueDate:nextDateFromRepeat(x.dueDate,x.repeat),
          dueTime:x.dueTime||"",
          done:false,
          createdAt:Date.now(),
        };
      }
      return {
        ...x,
        done:willDone,
        completedOn:willDone?TODAY:null,
        completedAt:willDone?Date.now():null,
      };
    });
    return generated?[generated,...next]:next;
  });
  const deleteTask=(id)=>setTasks(p=>(p||[]).filter(x=>x.id!==id));
  const duplicateTask=(task)=>setTasks(p=>[{...task,id:`task_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,done:false,completedOn:null,completedAt:null,createdAt:Date.now()},...(p||[])]);
  const pinTask=(id)=>setTasks(p=>(p||[]).map(x=>x.id===id?{...x,pinned:!x.pinned}:x));
  const toggleSubtask=(taskId,subId)=>setTasks(p=>(p||[]).map(x=>x.id!==taskId?x:{...x,subtasks:(x.subtasks||[]).map(s=>s.id===subId?{...s,done:!s.done}:s)}));
  const addSubtaskToTask=(taskId,titleText)=>{
    const clean=(titleText||"").trim();
    if(!clean)return;
    setTasks(p=>(p||[]).map(x=>x.id!==taskId?x:{...x,subtasks:[...(x.subtasks||[]),{id:`sub_${Date.now()}_${Math.random().toString(36).slice(2,5)}`,title:clean,done:false}]}));
  };
  const updateTask=(id,patch)=>setTasks(p=>(p||[]).map(x=>x.id===id?{...x,...patch}:x));
  const renameTask=(id,oldTitle)=>{
    const v=window.prompt(t.taskTitle,oldTitle);
    if(!v||!v.trim())return;
    setTasks(p=>(p||[]).map(x=>x.id===id?{...x,title:v.trim()}:x));
  };

  const isToday=(d)=>d===TODAY;
  const isUpcoming=(d)=>d>TODAY;
  const isOverdue=(d)=>d<TODAY;
  const isDueSoon=(task)=>{
    if(!task?.dueDate||task.done)return false;
    const dueAt=new Date(`${task.dueDate}T${task.dueTime||"23:59"}:00`).getTime();
    const now=Date.now();
    return dueAt>=now && dueAt-now<=24*60*60*1000;
  };

  const filtered=(tasks||[]).filter(task=>{
    if(search){
      const hay=[task.title,task.note,(task.tags||[]).join(" "),task.location].join(" ").toLowerCase();
      if(!hay.includes(search.toLowerCase()))return false;
    }
    if(smartFilter==="high" && task.priority!=="high")return false;
    if(smartFilter==="repeating" && (!task.repeat||task.repeat==="none"))return false;
    if(smartFilter==="pinned" && !task.pinned)return false;
    if(smartFilter==="due_soon" && !isDueSoon(task))return false;
    if(smartFilter==="daily_focus"){
      const isDailyRepeat=task.repeat==="daily"||task.repeat==="weekdays";
      const isTodayTask=isToday(task.dueDate);
      if(task.done || (!isDailyRepeat && !isTodayTask))return false;
    }
    if(statusFilter==="open" && task.done)return false;
    if(statusFilter==="done" && !task.done)return false;
    if(folderScopeSet && !folderScopeSet.has(task.folderId))return false;
    if(priorityFilter!=="all" && task.priority!==priorityFilter)return false;
    if(taskTypeFilter!=="all" && task.taskType!==taskTypeFilter)return false;
    if(dueFilter==="today" && !isToday(task.dueDate))return false;
    if(dueFilter==="upcoming" && !isUpcoming(task.dueDate))return false;
    if(dueFilter==="overdue" && !isOverdue(task.dueDate))return false;
    return true;
  }).sort((a,b)=>{
    if((a.pinned?1:0)!==(b.pinned?1:0))return (b.pinned?1:0)-(a.pinned?1:0);
    if(sortBy==="created_desc" && (typeof a.order === "number" || typeof b.order === "number")){
      if(typeof a.order !== "number")return 1;
      if(typeof b.order !== "number")return -1;
      if(a.order!==b.order)return a.order-b.order;
    }
    if(sortBy==="due_asc")return String(a.dueDate||"").localeCompare(String(b.dueDate||""));
    if(sortBy==="title_asc")return String(a.title||"").localeCompare(String(b.title||""));
    if(sortBy==="priority_desc"){
      const rank={high:3,medium:2,low:1};
      return (rank[b.priority]||0)-(rank[a.priority]||0);
    }
    return (b.createdAt||0)-(a.createdAt||0);
  });

  const priorityColor={low:"#64748b",medium:"#f59e0b",high:"#ef4444"};
  const grouped=filtered.reduce((acc,task)=>{
    const k=task.dueDate||t.noDate;
    if(!acc[k])acc[k]=[];
    acc[k].push(task);
    return acc;
  },{});

  const weekLabels=isRTL?["ح","ن","ث","ر","خ","ج","س"]:["Su","Mo","Tu","We","Th","Fr","Sa"];
  const monthTitle=calendarMonth.toLocaleDateString(isRTL?"ar-EG":"en-US",{month:"long",year:"numeric"});
  const monthStart=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth(),1);
  const monthEnd=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,0);
  const startOffset=monthStart.getDay();
  const daysInMonth=monthEnd.getDate();
  const calendarCells=[];
  for(let i=0;i<startOffset;i++)calendarCells.push(null);
  for(let d=1;d<=daysInMonth;d++){
    const dt=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth(),d).toISOString().slice(0,10);
    calendarCells.push(dt);
  }
  while(calendarCells.length%7!==0)calendarCells.push(null);
  const byDate=filtered.reduce((acc,task)=>{
    const key=task.dueDate||t.noDate;
    if(!acc[key])acc[key]=[];
    acc[key].push(task);
    return acc;
  },{});
  const selectedDateTasks=byDate[selectedCalendarDate]||[];
  const prevMonth=()=>setCalendarMonth(new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()-1,1));
  const nextMonth=()=>setCalendarMonth(new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,1));
  const goToday=()=>{const now=new Date(`${TODAY}T00:00:00`);setCalendarMonth(new Date(now.getFullYear(),now.getMonth(),1));setSelectedCalendarDate(TODAY);};

  const doneCount=(tasks||[]).filter(x=>x.done).length;
  const openCount=(tasks||[]).length-doneCount;
  const requestNotificationPermission=async()=>{
    if(typeof window==="undefined"||!("Notification" in window))return;
    if(Notification.permission==="default")await Notification.requestPermission();
  };
  const completeFiltered=()=>{
    const ids=new Set(filtered.map(x=>x.id));
    setTasks(p=>(p||[]).map(x=>ids.has(x.id)?{...x,done:true}:x));
  };
  const clearCompleted=()=>setTasks(p=>(p||[]).filter(x=>!x.done));
  const dailyFocusCount=(tasks||[]).filter(task=>{
    if(task.done)return false;
    const isDailyRepeat=task.repeat==="daily"||task.repeat==="weekdays";
    return isToday(task.dueDate)||isDailyRepeat;
  }).length;

  const reorderListTasks=(fromId,toId)=>{
    if(!fromId||!toId||fromId===toId)return;
    const ids=filtered.map(x=>x.id);
    const fromIdx=ids.indexOf(fromId);
    const toIdx=ids.indexOf(toId);
    if(fromIdx<0||toIdx<0)return;
    const next=[...ids];
    const [m]=next.splice(fromIdx,1);
    next.splice(toIdx,0,m);
    const orderMap=new Map(next.map((id,i)=>[id,i+1]));
    setTasks(prev=>(prev||[]).map(task=>orderMap.has(task.id)?{...task,order:orderMap.get(task.id)}:task));
  };

  const startListPress=(taskId)=>{
    clearTimeout(listLongPressRef.current);
    listLongPressRef.current=setTimeout(()=>setListDragTaskId(taskId),260);
  };
  const endListPress=()=>{
    clearTimeout(listLongPressRef.current);
  };

  const quickAddTask=()=>{
    const clean=(quickTitle||"").trim();
    if(!clean)return;
    const task={
      id:`task_${Date.now()}`,
      title:clean,
      folderId:quickFolderId||myLifeFolderId,
      priority:quickPriority,
      taskType:quickTaskType,
      startDate:quickDate||TODAY,
      dueDate:quickDate||TODAY,
      dueTime:"",
      repeat:"none",
      reminder:"none",
      estimateMin:25,
      tags:[],
      subtasks:[],
      note:"",
      location:"",
      pinned:false,
      done:false,
      createdAt:Date.now(),
    };
    setTasks(p=>[task,...(p||[])]);
    setQuickTitle("");
    setQuickPriority("medium");
    setQuickTaskType("personal");
    setQuickDate(TODAY);
    setQuickAddOpen(false);
  };

  return(
    <div>
      <div style={{background:bg.card,border:`1px solid ${bg.border}`,borderRadius:14,padding:12,marginBottom:10}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,marginBottom:10}}>
          <div style={{fontSize:14,fontWeight:700}}>{t.taskHub}</div>
          <div style={{display:"flex",gap:6}}>
            <button onClick={()=>setUiMode(m=>m==="simple"?"pro":"simple")} title={uiMode==="simple"?t.proView:t.simpleView} style={{...iconBtnBase,width:"auto",padding:"0 10px",gap:6}}>
              <span>{uiMode==="simple"?"◫":"◧"}</span><span style={{fontSize:11,fontWeight:700}}>{uiMode==="simple"?t.simpleView:t.proView}</span>
            </button>
            <button onClick={()=>setSmartFilter("daily_focus")} title={t.dailyTasks} style={{...iconBtnBase,width:"auto",padding:"0 10px",gap:6,color:smartFilter==="daily_focus"?accent:bg.muted,border:`1px solid ${smartFilter==="daily_focus"?accent:bg.border}`,background:smartFilter==="daily_focus"?accent+"22":bg.surface}}>
              <span>☀</span><span style={{fontSize:11,fontWeight:700}}>{dailyFocusCount}</span>
            </button>
          </div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:uiMode==="simple"?"1fr auto":"repeat(auto-fit,minmax(140px,1fr))",gap:8,marginBottom:8}}>
          <input value={title} onChange={e=>setTitle(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addTask()} placeholder={t.taskTitle} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"9px 10px",color:bg.text,outline:"none"}}/>
          {uiMode==="pro" && <select value={folderId} onChange={e=>setFolderId(e.target.value)} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"9px 8px",color:bg.text}}>
            {(folders||[]).map(f=><option key={f.id} value={f.id}>{f.name}</option>)}
          </select>}
          <button onClick={addTask} title={t.addTask} style={{background:accent,border:"none",borderRadius:9,color:"#fff",fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}><span style={{fontSize:16}}>＋</span><span>{t.addTask}</span></button>
        </div>
        {uiMode==="pro" && <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:8}}>
          <select value={priority} onChange={e=>setPriority(e.target.value)} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"9px 8px",color:bg.text}}>
            <option value="low">{t.low}</option>
            <option value="medium">{t.medium}</option>
            <option value="high">{t.high}</option>
          </select>
          <select value={taskType} onChange={e=>setTaskType(e.target.value)} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"9px 8px",color:bg.text}}>
            <option value="personal">{t.personal}</option>
            <option value="work">{t.work}</option>
            <option value="study">{t.study}</option>
          </select>
          <input type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"9px 8px",color:bg.text}}/>
        </div>}
        {uiMode==="pro" && <button onClick={()=>setAdvancedOpen(v=>!v)} title={advancedOpen?t.hideOptions:t.moreOptions} style={{marginTop:8,width:"100%",background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"8px 10px",color:bg.muted,cursor:"pointer",fontSize:12,fontWeight:600,display:"flex",alignItems:"center",justifyContent:"center",gap:7}}><span>{advancedOpen?"▴":"▾"}</span><span>{advancedOpen?t.hideOptions:t.moreOptions}</span></button>}
        {uiMode==="pro" && advancedOpen&&(
          <div style={{marginTop:8,display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:8}}>
            <label style={{display:"flex",flexDirection:"column",gap:4,fontSize:11,color:bg.muted}}>{t.startDate}
              <input type="date" value={startDate} onChange={e=>setStartDate(e.target.value)} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"8px",color:bg.text}}/>
            </label>
            <label style={{display:"flex",flexDirection:"column",gap:4,fontSize:11,color:bg.muted}}>{t.dueTime}
              <input type="time" value={dueTime} onChange={e=>setDueTime(e.target.value)} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"8px",color:bg.text}}/>
            </label>
            <label style={{display:"flex",flexDirection:"column",gap:4,fontSize:11,color:bg.muted}}>{t.repeat}
              <select value={repeat} onChange={e=>setRepeat(e.target.value)} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"8px",color:bg.text}}>
                <option value="none">{t.noRepeat}</option>
                <option value="daily">{t.daily}</option>
                <option value="weekdays">{t.weekdays}</option>
                <option value="weekly">{t.weekly}</option>
                <option value="monthly">{t.monthly}</option>
              </select>
            </label>
            <label style={{display:"flex",flexDirection:"column",gap:4,fontSize:11,color:bg.muted}}>{t.reminder}
              <select value={reminder} onChange={e=>setReminder(e.target.value)} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"8px",color:bg.text}}>
                <option value="none">{t.noReminder}</option>
                <option value="at_time">{t.atTime}</option>
                <option value="15m">{t.before15}</option>
                <option value="60m">{t.before60}</option>
                <option value="1d">{t.beforeDay}</option>
              </select>
            </label>
            <label style={{display:"flex",flexDirection:"column",gap:4,fontSize:11,color:bg.muted}}>{t.estimate}
              <input type="number" min="0" max="600" value={estimateMin} onChange={e=>setEstimateMin(e.target.value)} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"8px",color:bg.text}}/>
            </label>
            <label style={{display:"flex",flexDirection:"column",gap:4,fontSize:11,color:bg.muted}}>{t.tags}
              <input value={tagsInput} onChange={e=>setTagsInput(e.target.value)} placeholder="work, deep, urgent" style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"8px",color:bg.text}}/>
            </label>
            <label style={{display:"flex",flexDirection:"column",gap:4,fontSize:11,color:bg.muted}}>{t.subtasks}
              <input value={subtaskInput} onChange={e=>setSubtaskInput(e.target.value)} placeholder={t.subtaskHint} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"8px",color:bg.text}}/>
            </label>
            <label style={{display:"flex",flexDirection:"column",gap:4,fontSize:11,color:bg.muted}}>{t.location}
              <input value={location} onChange={e=>setLocation(e.target.value)} placeholder="Home / Office" style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"8px",color:bg.text}}/>
            </label>
            <label style={{display:"flex",flexDirection:"column",gap:4,fontSize:11,color:bg.muted,gridColumn:"1 / -1"}}>{t.taskNotes}
              <textarea value={note} onChange={e=>setNote(e.target.value)} rows={2} placeholder="Details..." style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"8px",color:bg.text,resize:"vertical"}}/>
            </label>
          </div>
        )}
      </div>

      <div style={{background:bg.card,border:`1px solid ${bg.border}`,borderRadius:14,padding:12,marginBottom:10}}>
        {uiMode==="pro" && <div style={{display:"flex",gap:8,justifyContent:"space-between",alignItems:"center",marginBottom:8,flexWrap:"wrap"}}>
          <div style={{fontSize:11,color:bg.muted}}>{openCount} open • {doneCount} done</div>
          <div style={{display:"flex",gap:6}}>
            <button onClick={completeFiltered} title={t.completeAll} style={{...iconBtnBase}}>✓</button>
            <button onClick={clearCompleted} title={t.clearDone} style={{...iconBtnBase,border:"1px solid #7f1d1d",background:"#7f1d1d22",color:"#ef4444"}}>🗑</button>
          </div>
        </div>}
        <div style={{display:"flex",gap:8,marginBottom:8,flexWrap:"wrap"}}>
          {(uiMode==="simple"?[{id:"all",label:t.all,ic:"◎"},{id:"today",label:t.todayOnly,ic:"◉"},{id:"daily_focus",label:t.dailyTasks,ic:"☀"}]:[{id:"all",label:t.all,ic:"◎"},{id:"today",label:t.todayOnly,ic:"◉"},{id:"daily_focus",label:t.dailyTasks,ic:"☀"},{id:"upcoming",label:t.upcoming,ic:"⇢"},{id:"overdue",label:t.overdue,ic:"⚠"},{id:"due_soon",label:t.dueSoon,ic:"⏳"},{id:"high",label:t.highPriority,ic:"‼"},{id:"repeating",label:t.repeating,ic:"↻"},{id:"pinned",label:t.pinned,ic:"📌"}]).map(f=>(
            <button key={f.id} title={f.label} onClick={()=>setSmartFilter(f.id)} style={{...iconBtnBase,width:32,height:32,borderRadius:999,border:`1px solid ${smartFilter===f.id?accent:bg.border}`,background:smartFilter===f.id?accent+"22":"transparent",color:smartFilter===f.id?accent:bg.muted,fontSize:13}}>{f.ic}</button>
          ))}
        </div>
        {uiMode==="pro" && <div style={{display:"flex",gap:8,marginBottom:8,flexWrap:"wrap"}}>
          {[{id:"open",label:t.open},{id:"done",label:t.done},{id:"all",label:t.all}].map(f=>(
            <button key={f.id} onClick={()=>setStatusFilter(f.id)} style={{padding:"6px 12px",borderRadius:999,border:`1px solid ${statusFilter===f.id?accent:bg.border}`,background:statusFilter===f.id?accent+"22":"transparent",color:statusFilter===f.id?accent:bg.muted,cursor:"pointer",fontSize:12}}>{f.label}</button>
          ))}
          {[{id:"all",label:t.all},{id:"today",label:t.todayOnly},{id:"upcoming",label:t.upcoming},{id:"overdue",label:t.overdue}].map(f=>(
            <button key={f.id} onClick={()=>setDueFilter(f.id)} style={{padding:"6px 12px",borderRadius:999,border:`1px solid ${dueFilter===f.id?accent:bg.border}`,background:dueFilter===f.id?accent+"22":"transparent",color:dueFilter===f.id?accent:bg.muted,cursor:"pointer",fontSize:12}}>{f.label}</button>
          ))}
        </div>}
        <div style={{display:"grid",gridTemplateColumns:uiMode==="simple"?"1fr auto auto":"repeat(auto-fit,minmax(130px,1fr))",gap:8}}>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder={t.taskSearch} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"8px 10px",color:bg.text,outline:"none"}}/>
          {uiMode==="pro" && <select value={folderFilter} onChange={e=>{setFolderFilter(e.target.value);onActiveFolderChange?.(e.target.value);}} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"8px 10px",color:bg.text}}>
            <option value="all">{t.all}</option>
            {(folders||[]).map(f=><option key={f.id} value={f.id}>{f.name}</option>)}
          </select>}
          {uiMode==="pro" && <select value={priorityFilter} onChange={e=>setPriorityFilter(e.target.value)} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"8px 10px",color:bg.text}}>
            <option value="all">{t.all}</option>
            <option value="low">{t.low}</option>
            <option value="medium">{t.medium}</option>
            <option value="high">{t.high}</option>
          </select>}
          {uiMode==="pro" && <select value={taskTypeFilter} onChange={e=>setTaskTypeFilter(e.target.value)} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"8px 10px",color:bg.text}}>
            <option value="all">{t.allTypes}</option>
            <option value="personal">{t.personal}</option>
            <option value="work">{t.work}</option>
            <option value="study">{t.study}</option>
          </select>}
          {uiMode==="pro" && <select value={sortBy} onChange={e=>setSortBy(e.target.value)} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"8px 10px",color:bg.text}}>
            <option value="created_desc">{t.createdNewest}</option>
            <option value="due_asc">{t.dueEarliest}</option>
            <option value="priority_desc">{t.highPriority}</option>
            <option value="title_asc">{t.titleAZ}</option>
          </select>}
          <div style={{display:"flex",gap:6}}>
            {[{id:"list",label:t.list,ic:"☰"},{id:"calendar",label:t.calendar,ic:"▦"}].map(v=>(
              <button key={v.id} title={v.label} onClick={()=>setViewMode(v.id)} style={{...iconBtnBase,flex:1,border:`1px solid ${viewMode===v.id?accent:bg.border}`,background:viewMode===v.id?accent+"22":"transparent",color:viewMode===v.id?accent:bg.muted}}>{v.ic}</button>
            ))}
          </div>
        </div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,flexWrap:"wrap",marginTop:8}}>
          <button onClick={requestNotificationPermission} title={t.enableNotify} style={{...iconBtnBase,width:"auto",padding:"0 10px",gap:6}}><span>🔔</span><span style={{fontSize:11}}>{t.enableNotify}</span></button>
          {typeof window!=="undefined" && "Notification" in window && Notification.permission==="granted" && <span style={{fontSize:11,color:"#10b981"}}>{t.notificationsOn}</span>}
        </div>
      </div>

      {viewMode==="list" && (
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          {!filtered.length&&<div style={{background:bg.card,border:`1px dashed ${bg.border}`,borderRadius:12,padding:20,textAlign:"center",color:bg.muted}}>{t.noTasks}</div>}
          {filtered.map(task=>{
            const folder=(folders||[]).find(f=>f.id===task.folderId);
            return(
              <div
                key={task.id}
                onPointerDown={()=>startListPress(task.id)}
                onPointerUp={()=>{endListPress();setListDragTaskId(null);}}
                onPointerCancel={()=>{endListPress();setListDragTaskId(null);}}
                onPointerEnter={()=>{if(listDragTaskId&&listDragTaskId!==task.id)reorderListTasks(listDragTaskId,task.id);}}
                style={{display:"flex",alignItems:"center",gap:10,background:listDragTaskId===task.id?accent+"22":bg.card,border:`1px solid ${listDragTaskId===task.id?accent:(task.done?bg.border:priorityColor[task.priority]+"55")}`,borderRadius:12,padding:"10px 12px",opacity:task.done?0.65:1,boxShadow:`0 4px 14px ${task.done?"#0000":priorityColor[task.priority]+"1f"}`,cursor:listDragTaskId===task.id?"grabbing":"pointer"}}
              >
                <button onClick={()=>toggleTask(task.id)} style={{width:20,height:20,borderRadius:"50%",border:`2px solid ${task.done?"#10b981":bg.border}`,background:task.done?"#10b981":"transparent",color:"#fff",cursor:"pointer",fontSize:11,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{task.done?"✓":""}</button>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{display:"flex",gap:6,alignItems:"center",flexWrap:"wrap"}}>
                    <div style={{fontWeight:600,fontSize:13,textDecoration:task.done?"line-through":"none"}}>{task.title}</div>
                    {task.pinned&&<span style={{fontSize:10,color:accent}}>{t.pinned}</span>}
                  </div>
                  <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap",fontSize:10,color:bg.muted,marginTop:3}}>
                    <span>{folder?.name||"Inbox"}</span>
                    <span>{task.dueDate}{task.dueTime?` ${task.dueTime}`:""}</span>
                    <span style={{color:priorityColor[task.priority]}}>{t[task.priority]}</span>
                    <span>{t[task.taskType]||task.taskType}</span>
                    {task.repeat&&task.repeat!=="none"&&<span>{t[task.repeat]||task.repeat}</span>}
                    {task.estimateMin>0&&<span>{task.estimateMin}m</span>}
                    {task.location&&<span>📍 {task.location}</span>}
                  </div>
                  {!!(task.tags||[]).length&&<div style={{display:"flex",gap:5,flexWrap:"wrap",marginTop:4}}>{(task.tags||[]).map((tg,i)=><span key={`${task.id}_${i}`} style={{fontSize:9,padding:"1px 6px",borderRadius:999,background:bg.surface,border:`1px solid ${bg.border}`,color:bg.muted}}>#{tg}</span>)}</div>}
                  {!!(task.subtasks||[]).length&&<div style={{display:"flex",flexDirection:"column",gap:4,marginTop:5}}>{(task.subtasks||[]).map(st=><label key={st.id} style={{display:"flex",alignItems:"center",gap:6,fontSize:10,color:bg.muted,cursor:"pointer"}}><input type="checkbox" checked={Boolean(st.done)} onChange={()=>toggleSubtask(task.id,st.id)}/><span style={{textDecoration:st.done?"line-through":"none"}}>{st.title}</span></label>)}</div>}
                  {!!task.note&&<div style={{fontSize:10,color:bg.muted,marginTop:4,lineHeight:1.4}}>{task.note}</div>}
                  {editingId===task.id&&(
                    <div style={{marginTop:8,padding:8,background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:7}}>
                      <input defaultValue={task.title} onBlur={e=>updateTask(task.id,{title:e.target.value})} placeholder={t.taskTitle} style={{background:bg.card,border:`1px solid ${bg.border}`,borderRadius:8,padding:"7px",color:bg.text}}/>
                      <select defaultValue={task.priority} onChange={e=>updateTask(task.id,{priority:e.target.value})} style={{background:bg.card,border:`1px solid ${bg.border}`,borderRadius:8,padding:"7px",color:bg.text}}><option value="low">{t.low}</option><option value="medium">{t.medium}</option><option value="high">{t.high}</option></select>
                      <input type="date" defaultValue={task.dueDate||""} onChange={e=>updateTask(task.id,{dueDate:e.target.value})} style={{background:bg.card,border:`1px solid ${bg.border}`,borderRadius:8,padding:"7px",color:bg.text}}/>
                      <input type="time" defaultValue={task.dueTime||""} onChange={e=>updateTask(task.id,{dueTime:e.target.value})} style={{background:bg.card,border:`1px solid ${bg.border}`,borderRadius:8,padding:"7px",color:bg.text}}/>
                      <input defaultValue={(task.tags||[]).join(", ")} onBlur={e=>updateTask(task.id,{tags:e.target.value.split(",").map(x=>x.trim()).filter(Boolean).slice(0,8)})} placeholder={t.tags} style={{background:bg.card,border:`1px solid ${bg.border}`,borderRadius:8,padding:"7px",color:bg.text}}/>
                      <input defaultValue={task.location||""} onBlur={e=>updateTask(task.id,{location:e.target.value})} placeholder={t.location} style={{background:bg.card,border:`1px solid ${bg.border}`,borderRadius:8,padding:"7px",color:bg.text}}/>
                      <input placeholder={t.addSubtask} onKeyDown={e=>{if(e.key!=="Enter")return;addSubtaskToTask(task.id,e.currentTarget.value);e.currentTarget.value="";}} style={{gridColumn:"1 / -1",background:bg.card,border:`1px solid ${bg.border}`,borderRadius:8,padding:"7px",color:bg.text}}/>
                      <textarea defaultValue={task.note||""} onBlur={e=>updateTask(task.id,{note:e.target.value})} rows={2} placeholder={t.taskNotes} style={{gridColumn:"1 / -1",background:bg.card,border:`1px solid ${bg.border}`,borderRadius:8,padding:"7px",color:bg.text}}/>
                    </div>
                  )}
                </div>
                <button onClick={()=>pinTask(task.id)} title={t.pinned} style={{...iconBtnBase,color:task.pinned?accent:bg.muted,border:`1px solid ${task.pinned?accent:bg.border}`}}>📌</button>
                <button onClick={()=>duplicateTask(task)} title="Duplicate" style={iconBtnBase}>⧉</button>
                <button onClick={()=>setEditingId(x=>x===task.id?null:task.id)} title={t.editTask} style={iconBtnBase}>✎</button>
                <button onClick={()=>renameTask(task.id,task.title)} title={t.taskTitle} style={iconBtnBase}>⌨</button>
                <button onClick={()=>deleteTask(task.id)} title="Delete" style={{...iconBtnBase,border:"1px solid #7f1d1d",background:"#7f1d1d22",color:"#ef4444"}}>🗑</button>
              </div>
            );
          })}
        </div>
      )}

      {viewMode==="calendar" && (
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,flexWrap:"wrap",background:bg.card,border:`1px solid ${bg.border}`,borderRadius:12,padding:10}}>
            <div style={{display:"flex",alignItems:"center",gap:8}}>
              <button onClick={prevMonth} style={{...iconBtnBase}}>‹</button>
              <div style={{fontSize:13,fontWeight:700,minWidth:130,textAlign:"center"}}>{monthTitle}</div>
              <button onClick={nextMonth} style={{...iconBtnBase}}>›</button>
            </div>
            <div style={{display:"flex",gap:6}}>
              <button onClick={goToday} style={{...iconBtnBase,width:"auto",padding:"0 10px",fontSize:11}}>{t.goToday}</button>
              <button onClick={()=>setCalendarMode(m=>m==="month"?"agenda":"month")} style={{...iconBtnBase,width:"auto",padding:"0 10px",fontSize:11}}>{calendarMode==="month"?t.agendaView:t.monthView}</button>
            </div>
          </div>

          {calendarMode==="month" && (
            <div style={{background:bg.card,border:`1px solid ${bg.border}`,borderRadius:12,padding:10}}>
              <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:6,marginBottom:6}}>
                {weekLabels.map((w,idx)=><div key={`${w}_${idx}`} style={{fontSize:10,color:bg.muted,textAlign:"center"}}>{w}</div>)}
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:6}}>
                {calendarCells.map((cell,idx)=>{
                  if(!cell)return <div key={`empty_${idx}`} style={{height:62,opacity:0.25,background:bg.surface,border:`1px dashed ${bg.border}`,borderRadius:8}}/>;
                  const count=(byDate[cell]||[]).length;
                  const done=(byDate[cell]||[]).filter(x=>x.done).length;
                  const selected=cell===selectedCalendarDate;
                  const isTodayCell=cell===TODAY;
                  return(
                    <button key={cell} onClick={()=>setSelectedCalendarDate(cell)} style={{height:62,textAlign:"left",padding:6,borderRadius:8,cursor:"pointer",background:selected?accent+"22":bg.surface,border:`1px solid ${selected?accent:(isTodayCell?accent+"88":bg.border)}`,color:bg.text}}>
                      <div style={{fontSize:11,fontWeight:700}}>{Number(cell.slice(-2))}</div>
                      <div style={{fontSize:9,color:bg.muted,marginTop:3}}>{count?`${count} t`:""}</div>
                      <div style={{height:2,background:bg.border,borderRadius:99,marginTop:4,overflow:"hidden"}}><div style={{height:"100%",width:`${count?Math.round(done/count*100):0}%`,background:"#10b981"}}/></div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div style={{background:bg.card,border:`1px solid ${bg.border}`,borderRadius:12,padding:10}}>
            <div style={{fontSize:12,fontWeight:700,color:accent,marginBottom:8}}>{selectedCalendarDate}</div>
            <div style={{display:"flex",flexDirection:"column",gap:6}}>
              {selectedDateTasks.map(task=>{
                const folder=(folders||[]).find(f=>f.id===task.folderId);
                return(
                  <div key={task.id} style={{display:"flex",alignItems:"center",gap:8,padding:"6px 8px",background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9}}>
                    <button onClick={()=>toggleTask(task.id)} style={{width:18,height:18,borderRadius:"50%",border:`2px solid ${task.done?"#10b981":bg.border}`,background:task.done?"#10b981":"transparent",color:"#fff",cursor:"pointer",fontSize:10,display:"flex",alignItems:"center",justifyContent:"center"}}>{task.done?"✓":""}</button>
                    <span style={{flex:1,fontSize:12,textDecoration:task.done?"line-through":"none"}}>{task.title}</span>
                    <span style={{fontSize:10,color:bg.muted}}>{folder?.name||"Inbox"}</span>
                    {task.repeat&&task.repeat!=="none"&&<span style={{fontSize:10,color:bg.muted}}>{t[task.repeat]||task.repeat}</span>}
                  </div>
                );
              })}
              {!selectedDateTasks.length&&<div style={{fontSize:11,color:bg.muted,textAlign:"center",padding:12}}>{t.noTasksThisDay}</div>}
            </div>
          </div>
        </div>
      )}

      {/* Floating Add Task */}
      <button
        onClick={()=>setQuickAddOpen(true)}
        title={t.addTask}
        style={{
          position:"fixed",
          bottom:82,
          [isRTL?"left":"right"]:18,
          width:56,
          height:56,
          borderRadius:"50%",
          border:"none",
          background:`linear-gradient(135deg,${accent},${accent}cc)`,
          color:"#fff",
          fontSize:28,
          lineHeight:1,
          cursor:"pointer",
          boxShadow:`0 10px 24px ${accent}66, 0 0 0 1px ${accent}88 inset`,
          zIndex:160,
        }}
      >
        +
      </button>

      {quickAddOpen&&(
        <div onClick={()=>setQuickAddOpen(false)} style={{position:"fixed",inset:0,background:"#0008",zIndex:170,display:"flex",alignItems:"flex-end",justifyContent:"center",padding:12}}>
          <div onClick={e=>e.stopPropagation()} style={{width:"min(560px,100%)",background:bg.card,border:`1px solid ${bg.border}`,borderRadius:16,padding:12,boxShadow:"0 20px 40px #0007"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
              <div style={{fontSize:14,fontWeight:700}}>{t.addTask}</div>
              <button onClick={()=>setQuickAddOpen(false)} style={{width:28,height:28,borderRadius:7,border:`1px solid ${bg.border}`,background:bg.surface,color:bg.muted,cursor:"pointer"}}>×</button>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr auto",gap:8,marginBottom:8}}>
              <input autoFocus value={quickTitle} onChange={e=>setQuickTitle(e.target.value)} onKeyDown={e=>e.key==="Enter"&&quickAddTask()} placeholder={t.taskTitle} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"10px",color:bg.text,outline:"none"}}/>
              <button onClick={quickAddTask} style={{background:accent,border:"none",borderRadius:9,color:"#fff",padding:"0 14px",fontWeight:700,cursor:"pointer"}}>{t.addTask}</button>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:8}}>
              <select value={quickFolderId} onChange={e=>setQuickFolderId(e.target.value)} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"9px",color:bg.text}}>
                {(folders||[]).map(f=><option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
              <select value={quickPriority} onChange={e=>setQuickPriority(e.target.value)} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"9px",color:bg.text}}>
                <option value="low">{t.low}</option>
                <option value="medium">{t.medium}</option>
                <option value="high">{t.high}</option>
              </select>
              <select value={quickTaskType} onChange={e=>setQuickTaskType(e.target.value)} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"9px",color:bg.text}}>
                <option value="personal">{t.personal}</option>
                <option value="work">{t.work}</option>
                <option value="study">{t.study}</option>
              </select>
              <input type="date" value={quickDate} onChange={e=>setQuickDate(e.target.value)} style={{background:bg.surface,border:`1px solid ${bg.border}`,borderRadius:9,padding:"9px",color:bg.text}}/>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════════════════════════
export default function App() {
  const { user, loading: authLoading, error: authError, configured, signIn, logout } = useGoogleAuth();
  const isDemoMode = !configured;
  const effectiveUser = user || (isDemoMode ? { uid: "local-device", displayName: "Local Mode" } : null);
  const [settings,setSettings,sL]=useStorage("mlpv4_settings",{lang:"en",theme:"midnight",accent:"blue",bgStyle:"circuit",font:"system",iconMode:"specific"});
  const [icons,setIcons,iL]=useStorage("mlpv4_icons",DEFAULT_ICONS);
  const [iconLibrary,setIconLibrary,ilL]=useStorage("mlpv4_icon_library",ICON_POOL);
  const [courseDefs,setCourseDefs,cdL]=useStorage("mlpv4_course_defs",COURSES_BASE);
  const [habitDefs,setHabitDefs,hdL]=useStorage("mlpv4_habit_defs",HABITS_BASE);
  const [folders,setFolders,fdL]=useStorage("mlpv4_folders",[
    {id:ROOT_MY_LIFE_ID,name:ROOT_MY_LIFE_NAME,color:"#3b82f6",parentId:null},
    {id:ROOT_CONTENT_FOLDER_ID,name:ROOT_CONTENT_FOLDER_NAME,color:"#f59e0b",parentId:ROOT_MY_LIFE_ID},
  ]);
  const [tasks,setTasks,tkL]=useStorage("mlpv4_tasks",[]);
  const [graphSettings,setGraphSettings,gsL]=useStorage("mlpv4_graph_settings",GRAPH_SETTINGS_DEFAULT);
  const [progress,setProgress,pL]=useStorage("mlpv4_prog",{});
  const [subProg,setSubProg,spL]=useStorage("mlpv4_sub",{});
  const [habits,setHabits,hL]=useStorage("mlpv4_hab",{});
  const [habHist,setHabHist]=useStorage("mlpv4_hist",{});
  const [notes,setNotes]=useStorage("mlpv4_notes",[]);
  const [coreFolderPages,setCoreFolderPages,cfpL]=useStorage("mlpv4_core_folder_pages",CORE_FOLDER_PAGES_DEFAULT);
  const [folderPages,setFolderPages,fpL]=useStorage("mlpv4_folder_pages",[]);
  const [folderPageItems,setFolderPageItems,fpiL]=useStorage("mlpv4_folder_page_items",{});
  const [recStart,setRecStart,rL]=useStorage("mlpv4_rec",TODAY);
  const [tab,setTab]=useState("today");
  const [todayFocusDate,setTodayFocusDate]=useState(TODAY);
  const [todayOpen,setTodayOpen]=useState({ timeline:true, habits:true, study:true });
  const [expandedTodayTaskId,setExpandedTodayTaskId]=useState(null);
  const [dragTodayTaskId,setDragTodayTaskId]=useState(null);
  const [folderSidebarOpen,setFolderSidebarOpen]=useState(false);
  const [activeFolderId,setActiveFolderId]=useState(ROOT_MY_LIFE_ID);
  const [folderCollapsed,setFolderCollapsed]=useState({});
  const [editingFolderId,setEditingFolderId]=useState(null);
  const [editingFolderName,setEditingFolderName]=useState("");
  const [addingChildForId,setAddingChildForId]=useState(null);
  const [newChildFolderName,setNewChildFolderName]=useState("");
  const [newRootFolderName,setNewRootFolderName]=useState("");
  const [sidebarTaskTitle,setSidebarTaskTitle]=useState("");
  const [sidebarHabitName,setSidebarHabitName]=useState("");
  const [sidebarCourseName,setSidebarCourseName]=useState("");
  const [folderSwipePage,setFolderSwipePage]=useState("habits");
  const [activeFolderPageId,setActiveFolderPageId]=useState("habits");
  const [newFolderPageName,setNewFolderPageName]=useState("");
  const [editingPageId,setEditingPageId]=useState(null);
  const [editingPageName,setEditingPageName]=useState("");
  const [editingCourseId,setEditingCourseId]=useState(null);
  const [editingCourseName,setEditingCourseName]=useState("");
  const [editingHabitId,setEditingHabitId]=useState(null);
  const [editingHabitName,setEditingHabitName]=useState("");
  const [habitEditorId,setHabitEditorId]=useState(null);
  const [habitEditorDraft,setHabitEditorDraft]=useState({name:"",targetDays:7,color:"#10b981",iconKey:""});
  const [editingSessionRef,setEditingSessionRef]=useState(null);
  const [editingSessionName,setEditingSessionName]=useState("");
  const [editingSubtaskRef,setEditingSubtaskRef]=useState(null);
  const [editingSubtaskName,setEditingSubtaskName]=useState("");
  const [newCourseInlineName,setNewCourseInlineName]=useState("");
  const [newHabitInlineName,setNewHabitInlineName]=useState("");
  const [folderPageItemInput,setFolderPageItemInput]=useState("");
  const [expSubtaskTaskId,setExpSubtaskTaskId]=useState(null);
  const [expC,setExpC]=useState(null);
  const [expS,setExpS]=useState(null);
  const [showPomo,setShowPomo]=useState(false);
  const habitSwipeStartRef=useRef(null);
  const longPressTimerRef=useRef(null);
  const dayStripRef=useRef(null);
  const dayDragRef=useRef({active:false,startX:0,scrollLeft:0,moved:false});
  const suppressDayClickRef=useRef(false);

  const loaded=sL&&iL&&ilL&&cdL&&hdL&&fdL&&tkL&&gsL&&pL&&spL&&hL&&fpL&&fpiL&&rL&&cfpL;

  const bg=THEMES[settings.theme||"midnight"]||THEMES.midnight;
  const accentObj=ACCENTS.find(a=>a.id===(settings.accent||"blue"))||ACCENTS[0];
  const accent=accentObj.color;
  const fontStyle=FONTS.find(f=>f.id===settings.font)?.style||"system-ui,sans-serif";
  const t=T[settings.lang||"en"]||T.en;
  const isRTL=settings.lang==="ar";

  const folderChildrenMap = useMemo(() => {
    const map = new Map();
    (folders || []).forEach((folder) => {
      const pid = folder.parentId ?? null;
      if (!map.has(pid)) map.set(pid, []);
      map.get(pid).push(folder);
    });
    return map;
  }, [folders]);

  const collectFolderScopeIds = (rootId) => {
    if (!rootId || rootId === "all") return null;
    const stack = [rootId];
    const seen = new Set();
    while (stack.length) {
      const id = stack.pop();
      if (!id || seen.has(id)) continue;
      seen.add(id);
      (folderChildrenMap.get(id) || []).forEach((child) => stack.push(child.id));
    }
    return seen;
  };

  const activeFolderScope = collectFolderScopeIds(activeFolderId);

  const HABITS=(habitDefs||[]).map(h=>({
    ...h,
    folderId:h.folderId||ROOT_MY_LIFE_ID,
    targetDays:Number(h.targetDays)||7,
    name:settings.lang==="ar"?h.nameAr:h.nameEn,
  }));
  const COURSES=(courseDefs||[]).map(c=>({
    ...c,
    folderId:c.folderId||ROOT_MY_LIFE_ID,
    name:settings.lang==="ar"?(c.nameAr||c.nameEn||c.name):(c.nameEn||c.nameAr||c.name),
  }));
  const visibleCoursesForFolder = COURSES.filter(c=>!activeFolderScope||activeFolderScope.has(c.folderId||ROOT_MY_LIFE_ID));
  const iconMode=settings.iconMode||"specific";
  const getCourseIcon=(key)=>iconMode==="generic"?(icons.course_generic||"📘"):(icons[key]||icons.course_generic||"📘");
  const getHabitIcon=(key)=>iconMode==="generic"?(icons.habit_generic||"✅"):(icons[key]||icons.habit_generic||"✅");

  const TABS=[
    {id:"today",label:t.today,ik:"tab_today"},
    {id:"tasks",label:t.tasks,ik:"tab_tasks"},
    {id:"courses",label:settings.lang==="ar"?"المهام الفرعية":"Subtasks",ik:"tab_courses"},
    {id:"habits",label:t.habits,ik:"tab_habits"},
    {id:"graph",label:t.graph,ik:"tab_graph"},
    {id:"notes",label:t.notes,ik:"tab_notes"},
    {id:"stats",label:t.stats,ik:"tab_stats"},
    {id:"settings",label:t.settings,ik:"tab_settings"},
  ];

  const todayH=habits[TODAY]||{};
  const toggleHab=id=>{const u={...todayH,[id]:!todayH[id]};setHabits(h=>({...h,[TODAY]:u}));setHabHist(h=>({...h,[TODAY]:u}));};
  const visibleHabitsForFolder = HABITS.filter(h=>!activeFolderScope||activeFolderScope.has(h.folderId||ROOT_MY_LIFE_ID));
  const activeHabitEditor = HABITS.find(h=>h.id===habitEditorId) || null;
  const activeHabitWeekDone = activeHabitEditor ? getHabitWeekDone(activeHabitEditor.id) : 0;
  const visibleTodayHabits = visibleHabitsForFolder;
  const habDone=visibleTodayHabits.filter(h=>todayH[h.id]).length;
  const tasksToday=(tasks||[]).filter(x=>x.dueDate===TODAY&&!x.done).length;
  const dayStrip = Array.from({ length: 1441 }, (_, i) => {
    const d = new Date(`${TODAY}T00:00:00`);
    d.setDate(d.getDate() + (i - 720));
    const iso = d.toISOString().slice(0, 10);
    const isTodayDay = iso === TODAY;
    const isYesterday = iso === new Date(new Date(`${TODAY}T00:00:00`).getTime()-86400000).toISOString().slice(0,10);
    const isTomorrow = iso === new Date(new Date(`${TODAY}T00:00:00`).getTime()+86400000).toISOString().slice(0,10);
    let label = d.toLocaleDateString(settings.lang === "ar" ? "ar-EG" : "en-US", { weekday: "short" });
    if (settings.lang === "ar") {
      if (isYesterday) label = "أمس";
      if (isTodayDay) label = "اليوم";
      if (isTomorrow) label = "غدًا";
    } else {
      if (isYesterday) label = "Yesterday";
      if (isTodayDay) label = "Today";
      if (isTomorrow) label = "Tomorrow";
    }
    return { iso, day: d.getDate(), label, isTodayDay };
  });

  const onDayStripMouseDown=(e)=>{
    if(!dayStripRef.current)return;
    dayDragRef.current={active:true,startX:e.clientX,scrollLeft:dayStripRef.current.scrollLeft,moved:false};
  };
  const onDayStripMouseMove=(e)=>{
    const st=dayDragRef.current;
    if(!st.active||!dayStripRef.current)return;
    const dx=e.clientX-st.startX;
    if(Math.abs(dx)>4)st.moved=true;
    dayStripRef.current.scrollLeft=st.scrollLeft-dx;
  };
  const onDayStripMouseUp=()=>{
    if(dayDragRef.current.moved){
      suppressDayClickRef.current=true;
      setTimeout(()=>{suppressDayClickRef.current=false;},0);
    }
    dayDragRef.current.active=false;
  };
  const onDayStripTouchStart=(e)=>{
    if(!dayStripRef.current||!e.touches?.length)return;
    const x=e.touches[0].clientX;
    dayDragRef.current={active:true,startX:x,scrollLeft:dayStripRef.current.scrollLeft,moved:false};
  };
  const onDayStripTouchMove=(e)=>{
    const st=dayDragRef.current;
    if(!st.active||!dayStripRef.current||!e.touches?.length)return;
    const dx=e.touches[0].clientX-st.startX;
    if(Math.abs(dx)>4)st.moved=true;
    dayStripRef.current.scrollLeft=st.scrollLeft-dx;
  };
  const onDayStripTouchEnd=()=>onDayStripMouseUp();

  const todayFocusTasks = (tasks || [])
    .filter((task) => task.dueDate === todayFocusDate)
    .filter((task) => !activeFolderScope || activeFolderScope.has(task.folderId))
    .sort((a, b) => {
      if ((a.done ? 1 : 0) !== (b.done ? 1 : 0)) return (a.done ? 1 : 0) - (b.done ? 1 : 0);
      const ao = a.order ?? a.createdAt ?? 0;
      const bo = b.order ?? b.createdAt ?? 0;
      return ao - bo;
    });

  const todayPendingTasks = todayFocusTasks.filter(task=>!task.done);
  const todayCompletedTasks = (tasks || [])
    .filter(task=>task.done)
    .filter(task=>!activeFolderScope || activeFolderScope.has(task.folderId))
    .filter(task=>{
      const completedDay = task.completedOn || (task.done ? task.dueDate : null);
      return completedDay===todayFocusDate;
    })
    .sort((a,b)=>(b.completedAt||b.createdAt||0)-(a.completedAt||a.createdAt||0));

  const tasksWithSubtasks = (tasks || [])
    .filter(task=>(task.subtasks||[]).length>0)
    .filter(task=>!activeFolderScope || activeFolderScope.has(task.folderId))
    .sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));

  const toggleTaskDone = (id) => {
    setTasks((prev) => (prev || []).map((task) => {
      if (task.id !== id) return task;
      const nextDone = !task.done;
      return {
        ...task,
        done: nextDone,
        completedOn: nextDone ? TODAY : null,
        completedAt: nextDone ? Date.now() : null,
      };
    }));
  };

  const reorderTodayTasks=(fromId,toId)=>{
    if(!fromId||!toId||fromId===toId)return;
    setTasks(prev=>{
      const src=[...(prev||[])];
      const day=src.filter(t=>t.dueDate===todayFocusDate).sort((a,b)=>(a.order??a.createdAt??0)-(b.order??b.createdAt??0));
      const fromIdx=day.findIndex(t=>t.id===fromId);
      const toIdx=day.findIndex(t=>t.id===toId);
      if(fromIdx<0||toIdx<0)return prev;
      const [m]=day.splice(fromIdx,1);
      day.splice(toIdx,0,m);
      const orderMap=new Map(day.map((t,i)=>[t.id,i+1]));
      return src.map(t=>orderMap.has(t.id)?{...t,order:orderMap.get(t.id)}:t);
    });
  };

  const startTodayTaskPress=(taskId)=>{
    clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current=setTimeout(()=>setDragTodayTaskId(taskId),280);
  };
  const endTodayTaskPress=()=>{
    clearTimeout(longPressTimerRef.current);
  };

  const getCur=cid=>{const c=COURSES.find(x=>x.id===cid);if(!c)return null;const d=progress[cid]||0;if(d>=c.sessions.length)return null;return{index:d,session:c.sessions[d]};};
  const getSub=(cid,si)=>{const c=COURSES.find(x=>x.id===cid);if(!c)return null;const key=`${cid}_${si}`;const leaves=flattenSubtasks(c.sessions[si].subs);const d=subProg[key]||0;if(d>=leaves.length)return null;return{index:d,name:leaves[d].title};};
  const isDoneS=(cid,si)=>(progress[cid]||0)>si;
  const isDoneSub=(cid,si,xi)=>(subProg[`${cid}_${si}`]||0)>xi;
  const doSub=(cid,si)=>{const c=COURSES.find(x=>x.id===cid);const key=`${cid}_${si}`;const totalLeaves=flattenSubtasks(c.sessions[si].subs).length;const cur=subProg[key]||0;if(cur<totalLeaves){const nxt=cur+1;setSubProg(p=>({...p,[key]:nxt}));if(nxt>=totalLeaves){const sd=progress[cid]||0;if(sd===si)setProgress(p=>({...p,[cid]:si+1}));}}};
  const doSess=cid=>{const c=COURSES.find(x=>x.id===cid);const cur=progress[cid]||0;if(cur<c.sessions.length){const totalLeaves=flattenSubtasks(c.sessions[cur].subs).length;setSubProg(p=>({...p,[`${cid}_${cur}`]:totalLeaves}));setProgress(p=>({...p,[cid]:cur+1}));}};
  const undo=cid=>{
    const c=COURSES.find(x=>x.id===cid);
    if(!c)return;

    const sessionIdx=progress[cid]||0;
    const activeIdx=Math.min(sessionIdx,c.sessions.length-1);
    const activeKey=`${cid}_${activeIdx}`;
    const activeSub=subProg[activeKey]||0;

    // Undo last sub-task step inside the current/last active session.
    if(activeSub>0){
      setSubProg(p=>({...p,[activeKey]:activeSub-1}));
      return;
    }

    // If there is no sub-task to undo, move one session back and keep it on last leaf.
    if(sessionIdx>0){
      const prevIdx=sessionIdx-1;
      const prevLeaves=flattenSubtasks(c.sessions[prevIdx].subs).length;
      setProgress(p=>({...p,[cid]:prevIdx}));
      setSubProg(p=>({...p,[`${cid}_${prevIdx}`]:Math.max(prevLeaves-1,0)}));
    }
  };

  const addCourse=(name,folderId=ROOT_CONTENT_FOLDER_ID)=>{
    const id=`course_${Date.now()}`;
    const course={
      id,
      name,
      nameEn:name,
      nameAr:name,
      iconKey:id,
      color:ACCENTS[Math.floor(Math.random()*ACCENTS.length)].color,
      folderId,
      locked:false,
      sessions:[{name:"Session 1",subs:["Subtask 1"]}],
    };
    setCourseDefs(p=>[...p,course]);
  };

  const addInlineCourse=()=>{
    const v=(newCourseInlineName||"").trim();
    if(!v)return;
    addCourse(v,ROOT_CONTENT_FOLDER_ID);
    setNewCourseInlineName("");
  };

  const renameCourse=(cid,name)=>setCourseDefs(p=>p.map(c=>c.id===cid?{...c,name,nameEn:name,nameAr:name}:c));

  const renameCourseSession=(cid,sessionIndex,name)=>{
    const clean=(name||"").trim();
    if(!clean)return;
    setCourseDefs(prev=>(prev||[]).map(c=>{
      if(c.id!==cid)return c;
      const sessions=(c.sessions||[]).map((s,si)=>si!==sessionIndex?s:{...s,name:clean});
      return {...c,sessions};
    }));
  };

  const renameCourseLeafSubtask=(cid,sessionIndex,leafIndex,name)=>{
    const clean=(name||"").trim();
    if(!clean)return;
    const renameLeaf=(items,targetLeafIndex,newTitle)=>{
      let leafCounter=-1;
      const visit=(arr)=>{
        return (arr||[]).map((item)=>{
          const node=typeof item==="string"
            ? {title:item,children:[]}
            : {title:typeof item?.title==="string"?item.title:"Untitled",children:Array.isArray(item?.children)?item.children:[]};
          if(node.children.length){
            return {title:node.title,children:visit(node.children)};
          }
          leafCounter+=1;
          if(leafCounter===targetLeafIndex)return {title:newTitle,children:[]};
          return {title:node.title,children:[]};
        });
      };
      return visit(items||[]);
    };

    setCourseDefs(prev=>(prev||[]).map(c=>{
      if(c.id!==cid)return c;
      const sessions=(c.sessions||[]).map((s,si)=>{
        if(si!==sessionIndex)return s;
        return {...s,subs:renameLeaf(s.subs||[],leafIndex,clean)};
      });
      return {...c,sessions};
    }));
  };

  const startSessionRename=(cid,sessionIndex,currentName)=>{
    setEditingSessionRef({cid,sessionIndex});
    setEditingSessionName(currentName||"");
  };
  const commitSessionRename=()=>{
    if(!editingSessionRef)return;
    renameCourseSession(editingSessionRef.cid,editingSessionRef.sessionIndex,editingSessionName);
    setEditingSessionRef(null);
    setEditingSessionName("");
  };
  const cancelSessionRename=()=>{
    setEditingSessionRef(null);
    setEditingSessionName("");
  };

  const startSubtaskRename=(cid,sessionIndex,leafIndex,currentTitle)=>{
    setEditingSubtaskRef({cid,sessionIndex,leafIndex});
    setEditingSubtaskName(currentTitle||"");
  };
  const commitSubtaskRename=()=>{
    if(!editingSubtaskRef)return;
    renameCourseLeafSubtask(editingSubtaskRef.cid,editingSubtaskRef.sessionIndex,editingSubtaskRef.leafIndex,editingSubtaskName);
    setEditingSubtaskRef(null);
    setEditingSubtaskName("");
  };
  const cancelSubtaskRename=()=>{
    setEditingSubtaskRef(null);
    setEditingSubtaskName("");
  };

  const startCourseRename=(cid,currentName)=>{
    setEditingCourseId(cid);
    setEditingCourseName(currentName||"");
  };
  const commitCourseRename=()=>{
    const v=(editingCourseName||"").trim();
    if(!editingCourseId||!v)return;
    renameCourse(editingCourseId,v);
    setEditingCourseId(null);
    setEditingCourseName("");
  };
  const cancelCourseRename=()=>{
    setEditingCourseId(null);
    setEditingCourseName("");
  };

  const deleteCourse=(cid)=>{
    setCourseDefs(p=>p.filter(c=>c.id!==cid));
    setProgress(p=>{const n={...p};delete n[cid];return n;});
    setSubProg(p=>{
      const n={...p};
      Object.keys(n).forEach(k=>{if(k.startsWith(`${cid}_`))delete n[k];});
      return n;
    });
  };

  const addHabit=(name,folderId=ROOT_CONTENT_FOLDER_ID)=>{
    const id=`habit_${Date.now()}`;
    const habit={
      id,
      nameEn:name,
      nameAr:name,
      iconKey:id,
      color:ACCENTS[Math.floor(Math.random()*ACCENTS.length)].color,
      targetDays:7,
      folderId,
    };
    setHabitDefs(p=>[...p,habit]);
  };

  const addInlineHabit=()=>{
    const v=(newHabitInlineName||"").trim();
    if(!v)return;
    addHabit(v,ROOT_CONTENT_FOLDER_ID);
    setNewHabitInlineName("");
  };

  const renameHabit=(hid,name)=>setHabitDefs(p=>p.map(h=>h.id===hid?{...h,nameEn:name,nameAr:name}:h));

  const startHabitRename=(hid,currentName)=>{
    setEditingHabitId(hid);
    setEditingHabitName(currentName||"");
  };
  const commitHabitRename=()=>{
    const v=(editingHabitName||"").trim();
    if(!editingHabitId||!v)return;
    renameHabit(editingHabitId,v);
    setEditingHabitId(null);
    setEditingHabitName("");
  };
  const cancelHabitRename=()=>{
    setEditingHabitId(null);
    setEditingHabitName("");
  };

  const openHabitEditor=(habit)=>{
    if(!habit)return;
    setHabitEditorId(habit.id);
    setHabitEditorDraft({
      name:settings.lang==="ar"?(habit.nameAr||habit.nameEn||habit.name):(habit.nameEn||habit.nameAr||habit.name),
      targetDays:Number(habit.targetDays)||7,
      color:habit.color||"#10b981",
      iconKey:icons[habit.iconKey]||icons.habit_generic||"✅",
    });
  };

  const closeHabitEditor=()=>{
    setHabitEditorId(null);
    setHabitEditorDraft({name:"",targetDays:7,color:"#10b981",iconKey:""});
  };

  const saveHabitEditor=()=>{
    if(!habitEditorId)return;
    const name=(habitEditorDraft.name||"").trim();
    if(!name)return;
    setHabitDefs(prev=>(prev||[]).map(h=>h.id===habitEditorId?{
      ...h,
      nameEn:name,
      nameAr:name,
      targetDays:Math.max(1,Math.min(7,Number(habitEditorDraft.targetDays)||7)),
      color:habitEditorDraft.color||h.color,
    }:h));
    const baseHabit=(habitDefs||[]).find(h=>h.id===habitEditorId);
    if(baseHabit?.iconKey){
      setIcons(prev=>({...prev,[baseHabit.iconKey]:habitEditorDraft.iconKey||prev[baseHabit.iconKey]}));
    }
    closeHabitEditor();
  };

  function getHabitWeekDone(hid){
    const base=new Date(`${TODAY}T00:00:00`);
    const day=base.getDay();
    const diffToMonday=(day+6)%7;
    const weekStart=new Date(base);
    weekStart.setDate(base.getDate()-diffToMonday);
    let done=0;
    for(let i=0;i<7;i++){
      const d=new Date(weekStart);
      d.setDate(weekStart.getDate()+i);
      const k=d.toISOString().slice(0,10);
      if((habHist[k]||{})[hid])done+=1;
    }
    return done;
  }

  const deleteHabit=(hid)=>{
    setHabitDefs(p=>p.filter(h=>h.id!==hid));
    setHabits(p=>{
      const next={};
      Object.entries(p||{}).forEach(([day,obj])=>{const n={...(obj||{})};delete n[hid];next[day]=n;});
      return next;
    });
    setHabHist(p=>{
      const next={};
      Object.entries(p||{}).forEach(([day,obj])=>{const n={...(obj||{})};delete n[hid];next[day]=n;});
      return next;
    });
  };

  const addFolder=(name,parentId=ROOT_MY_LIFE_ID)=>{
    const id=`folder_${Date.now()}`;
    const color=ACCENTS[Math.floor(Math.random()*ACCENTS.length)].color;
    setFolders(p=>[...p,{id,name,color,parentId}]);
  };
  const renameFolder=(fid,name)=>setFolders(p=>(p||[]).map(f=>f.id===fid?{...f,name}:f));
  const deleteFolder=(fid)=>{
    if(fid===ROOT_MY_LIFE_ID)return;
    const idsToDelete=new Set([fid]);
    let changed=true;
    while(changed){
      changed=false;
      (folders||[]).forEach(f=>{
        if(f.parentId && idsToDelete.has(f.parentId) && !idsToDelete.has(f.id)){
          idsToDelete.add(f.id);
          changed=true;
        }
      });
    }
    setFolders(p=>(p||[]).filter(f=>!idsToDelete.has(f.id)));
    setTasks(p=>(p||[]).filter(task=>!idsToDelete.has(task.folderId)));
    setHabitDefs(p=>(p||[]).filter(h=>!idsToDelete.has(h.folderId||ROOT_MY_LIFE_ID)));
    setCourseDefs(p=>(p||[]).filter(c=>!idsToDelete.has(c.folderId||ROOT_MY_LIFE_ID)));
  };

  const beginFolderRename=(folder)=>{
    if(!folder)return;
    setEditingFolderId(folder.id);
    setEditingFolderName(folder.name||"");
  };

  const commitFolderRename=()=>{
    const fid=editingFolderId;
    const nextName=(editingFolderName||"").trim();
    if(!fid){
      setEditingFolderName("");
      return;
    }
    if(nextName)renameFolder(fid,nextName);
    setEditingFolderId(null);
    setEditingFolderName("");
  };

  const cancelFolderRename=()=>{
    setEditingFolderId(null);
    setEditingFolderName("");
  };

  const addSidebarTask=()=>{
    const v=(sidebarTaskTitle||"").trim();
    if(!v||!selectedFolder)return;
    setTasks(p=>[{id:`task_${Date.now()}`,title:v,folderId:selectedFolder.id,priority:"medium",taskType:"personal",startDate:TODAY,dueDate:TODAY,dueTime:"",repeat:"none",reminder:"none",estimateMin:25,tags:[],subtasks:[],note:"",location:"",pinned:false,done:false,createdAt:Date.now()},...(p||[])]);
    setSidebarTaskTitle("");
  };

  const addSidebarHabit=()=>{
    const v=(sidebarHabitName||"").trim();
    if(!v||!selectedFolder)return;
    addHabit(v,ROOT_CONTENT_FOLDER_ID);
    setSidebarHabitName("");
  };

  const addSidebarCourse=()=>{
    const v=(sidebarCourseName||"").trim();
    if(!v||!selectedFolder)return;
    addCourse(v,ROOT_CONTENT_FOLDER_ID);
    setSidebarCourseName("");
  };

  useEffect(()=>{
    const current=folders||[];
    const byId=new Map(current.map(f=>[f.id,f]));
    const next=[];
    const pushIfMissing=(folder)=>{if(!next.some(x=>x.id===folder.id))next.push(folder);};

    const myLife=byId.get(ROOT_MY_LIFE_ID)||{id:ROOT_MY_LIFE_ID,name:ROOT_MY_LIFE_NAME,color:"#3b82f6",parentId:null};
    pushIfMissing({...myLife,name:ROOT_MY_LIFE_NAME,parentId:null});

    const contentFolder=byId.get(ROOT_CONTENT_FOLDER_ID)||{id:ROOT_CONTENT_FOLDER_ID,name:ROOT_CONTENT_FOLDER_NAME,color:"#f59e0b",parentId:ROOT_MY_LIFE_ID};
    pushIfMissing({...contentFolder,name:ROOT_CONTENT_FOLDER_NAME,parentId:ROOT_MY_LIFE_ID});

    // Keep all other custom folders, but remove legacy default buckets.
    current.forEach(f=>{
      if([ROOT_MY_LIFE_ID,ROOT_CONTENT_FOLDER_ID,"work","personal","folder_courses","folder_habits"].includes(f.id))return;
      const parentId=(f.parentId??null)===null?ROOT_MY_LIFE_ID:(f.parentId??null);
      next.push({...f,parentId});
    });

    const changed = JSON.stringify(current) !== JSON.stringify(next);
    if(changed){
      setFolders(next);
      setTasks(prev=>(prev||[]).map(task=>{
        if(["work","personal","folder_courses","folder_habits"].includes(task.folderId))return {...task,folderId:ROOT_MY_LIFE_ID};
        return task;
      }));
    }
  },[folders,setFolders]);

  useEffect(()=>{
    let changed=false;
    const next=(folders||[]).map(f=>{
      const normalized={...f};
      if(typeof normalized.parentId==="undefined"){
        normalized.parentId = normalized.id===ROOT_MY_LIFE_ID ? null : ROOT_MY_LIFE_ID;
        changed=true;
      }
      if(normalized.id!==ROOT_MY_LIFE_ID && (normalized.parentId??null)===null){
        normalized.parentId=ROOT_MY_LIFE_ID;
        changed=true;
      }
      return normalized;
    });
    if(changed)setFolders(next);
  },[folders,setFolders]);

  useEffect(()=>{
    const validFolderIds=new Set((folders||[]).map(f=>f.id));
    const fallback=validFolderIds.has(ROOT_MY_LIFE_ID)?ROOT_MY_LIFE_ID:(folders||[])[0]?.id;
    if(!fallback)return;
    setTasks(prev=>{
      let changed=false;
      const next=(prev||[]).map(task=>{
        if(task.folderId && validFolderIds.has(task.folderId))return task;
        changed=true;
        return {...task,folderId:fallback};
      });
      return changed?next:prev;
    });
    setHabitDefs(prev=>{
      let changed=false;
      const next=(prev||[]).map(habit=>{
        const hid=ROOT_CONTENT_FOLDER_ID;
        if(habit.folderId===hid)return habit;
        changed=true;
        return {...habit,folderId:validFolderIds.has(hid)?hid:fallback};
      });
      return changed?next:prev;
    });
    setCourseDefs(prev=>{
      let changed=false;
      const next=(prev||[]).map(course=>{
        const cid=ROOT_CONTENT_FOLDER_ID;
        if(course.folderId===cid)return course;
        changed=true;
        return {...course,folderId:validFolderIds.has(cid)?cid:fallback};
      });
      return changed?next:prev;
    });
  },[folders,setTasks,setHabitDefs,setCourseDefs]);

  useEffect(()=>{
    if(activeFolderId!=="all" && !(folders||[]).some(f=>f.id===activeFolderId)){
      setActiveFolderId(ROOT_MY_LIFE_ID);
    }
  },[folders,activeFolderId]);

  useEffect(()=>{
    const currentFolderId=activeFolderId||ROOT_MY_LIFE_ID;
    const availableIds=[];
    if(coreFolderPages?.habits?.enabled!==false)availableIds.push("habits");
    if(coreFolderPages?.courses?.enabled!==false)availableIds.push("courses");
    (folderPages||[])
      .filter(p=>(p.folderId||ROOT_MY_LIFE_ID)===currentFolderId)
      .forEach(p=>availableIds.push(p.id));
    if(availableIds.includes(activeFolderPageId))return;
    const nextId=availableIds[0]||"habits";
    setActiveFolderPageId(nextId);
    if(nextId==="habits"||nextId==="courses")setFolderSwipePage(nextId);
  },[activeFolderId,activeFolderPageId,coreFolderPages,folderPages]);

  const allActiveCourses=COURSES.filter(c=>!c.locked);
  const todayCourses=allActiveCourses.filter(c=>!activeFolderScope||activeFolderScope.has(c.folderId||ROOT_MY_LIFE_ID));
  const totS=allActiveCourses.reduce((a,c)=>a+c.sessions.length,0);
  const donS=allActiveCourses.reduce((a,c)=>a+(progress[c.id]||0),0);
  const ovPct=totS?Math.round(donS/totS*100):0;
  const recDays=Math.max(0,Math.floor((new Date(TODAY)-new Date(recStart||TODAY))/(864e5)));
  const streakFn=hid=>{let s=0,d=new Date();for(let i=0;i<365;i++){const k=d.toISOString().slice(0,10);if((habHist[k]||{})[hid]){s++;d.setDate(d.getDate()-1);}else break;}return s;};
  const last7=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);const k=d.toISOString().slice(0,10);const denom=Math.max(HABITS.length,1);return{label:["Su","Mo","Tu","We","Th","Fr","Sa"][d.getDay()],pct:Math.round(HABITS.filter(h=>(habHist[k]||{})[h.id]).length/denom*100)};});

  const syncPayload = useMemo(
    () => ({
      settings,
      icons,
      iconLibrary,
      courseDefs,
      habitDefs,
      folders,
      tasks,
      graphSettings,
      progress,
      subProg,
      habits,
      habHist,
      notes,
      recStart,
    }),
    [settings, icons, iconLibrary, courseDefs, habitDefs, folders, tasks, graphSettings, progress, subProg, habits, habHist, notes, recStart]
  );

  const cloudSetters = useMemo(
    () => ({
      setSettings,
      setIcons,
      setIconLibrary,
      setCourseDefs,
      setHabitDefs,
      setFolders,
      setTasks,
      setGraphSettings,
      setProgress,
      setSubProg,
      setHabits,
      setHabHist,
      setNotes,
      setRecStart,
    }),
    [setSettings, setIcons, setIconLibrary, setCourseDefs, setHabitDefs, setFolders, setTasks, setGraphSettings, setProgress, setSubProg, setHabits, setHabHist, setNotes, setRecStart]
  );

  const cloudSync = useCloudSync({
    user,
    ready: loaded,
    enabled: Boolean(user) && configured,
    payload: syncPayload,
    setters: cloudSetters,
  });

  const syncIcon = isDemoMode
    ? "💾"
    : cloudSync.status === "saving"
      ? "🔄"
      : cloudSync.status === "pulling"
        ? "☁️"
        : cloudSync.status === "error"
          ? "⚠️"
          : cloudSync.status === "synced"
            ? "✅"
            : "☁️";

  if(authLoading||!loaded)return<div style={{minHeight:"100vh",background:bg.bg,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:12}}>
    <div style={{width:40,height:40,border:`3px solid ${accent}`,borderTopColor:"transparent",borderRadius:"50%",animation:"spin 0.8s linear infinite"}}/>
    <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
  </div>;

  const cs={...bg};
  const graphPrefs={...GRAPH_SETTINGS_DEFAULT,...(graphSettings||{})};

  if(!effectiveUser){
    return <AuthGate configured={configured} signIn={signIn} error={authError} t={t} bg={cs} accent={accent} />;
  }

  const folderChildren=(pid)=>folderChildrenMap.get(pid??null)||[];
  const selectedFolder=(folders||[]).find(f=>f.id===activeFolderId) || (folders||[]).find(f=>f.id===ROOT_MY_LIFE_ID) || null;
  const selectedFolderChildren=selectedFolder?folderChildren(selectedFolder.id):[];
  const selectedFolderTaskIds=selectedFolder?collectFolderScopeIds(selectedFolder.id):null;
  const selectedFolderTasks=(tasks||[])
    .filter(task=>!selectedFolderTaskIds||selectedFolderTaskIds.has(task.folderId))
    .sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  const selectedFolderHabits=HABITS.filter(h=>!selectedFolderTaskIds||selectedFolderTaskIds.has(h.folderId||ROOT_MY_LIFE_ID));
  const selectedFolderCourses=COURSES.filter(c=>!selectedFolderTaskIds||selectedFolderTaskIds.has(c.folderId||ROOT_MY_LIFE_ID));
  const folderCustomPages=(folderPages||[]).filter(p=>(p.folderId||ROOT_MY_LIFE_ID)===(activeFolderId||ROOT_MY_LIFE_ID));
  const coreFolderViewPages=[
    coreFolderPages?.habits?.enabled!==false?{id:"habits",name:settings.lang==="ar"?(coreFolderPages?.habits?.nameAr||"العادات"):(coreFolderPages?.habits?.nameEn||"Habits")} : null,
    coreFolderPages?.courses?.enabled!==false?{id:"courses",name:settings.lang==="ar"?(coreFolderPages?.courses?.nameAr||"الكورسات"):(coreFolderPages?.courses?.nameEn||"Courses")} : null,
  ].filter(Boolean);
  const folderViewPages=[
    ...coreFolderViewPages,
    ...folderCustomPages,
  ];
  const hasHiddenCorePages=coreFolderPages?.habits?.enabled===false||coreFolderPages?.courses?.enabled===false;
  const currentFolderPage=folderViewPages.find(p=>p.id===activeFolderPageId)||folderViewPages[0];
  const folderPageKey=`${activeFolderId||ROOT_MY_LIFE_ID}__${activeFolderPageId}`;
  const folderPageList=folderPageItems[folderPageKey]||[];

  const addFolderCustomPage=()=>{
    const v=(newFolderPageName||"").trim();
    if(!v)return;
    const page={id:`page_${Date.now()}`,name:v,folderId:activeFolderId||ROOT_MY_LIFE_ID};
    setFolderPages(p=>[...(p||[]),page]);
    setActiveFolderPageId(page.id);
    setNewFolderPageName("");
  };

  const beginRenameFolderPage=(page)=>{
    if(!page)return;
    setEditingPageId(page.id);
    setEditingPageName(page.name||"");
  };

  const commitRenameFolderPage=()=>{
    const pid=editingPageId;
    const v=(editingPageName||"").trim();
    if(!pid||!v)return;
    if(pid==="habits"||pid==="courses"){
      const langKey=settings.lang==="ar"?"nameAr":"nameEn";
      setCoreFolderPages(prev=>({
        ...(prev||{}),
        [pid]:{...(prev?.[pid]||CORE_FOLDER_PAGES_DEFAULT[pid]),[langKey]:v},
      }));
    }else{
      setFolderPages(prev=>(prev||[]).map(p=>p.id===pid?{...p,name:v}:p));
    }
    setEditingPageId(null);
    setEditingPageName("");
  };

  const cancelRenameFolderPage=()=>{
    setEditingPageId(null);
    setEditingPageName("");
  };

  const deleteFolderCustomPage=(pageId)=>{
    if(!pageId)return;
    if(pageId==="habits"||pageId==="courses"){
      const otherCoreIds=["habits","courses"].filter(id=>id!==pageId&&(coreFolderPages?.[id]?.enabled!==false));
      const remainingCount=otherCoreIds.length+(folderCustomPages||[]).length;
      if(remainingCount===0)return;
      setCoreFolderPages(prev=>({
        ...(prev||{}),
        [pageId]:{...(prev?.[pageId]||CORE_FOLDER_PAGES_DEFAULT[pageId]),enabled:false},
      }));
      if(activeFolderPageId===pageId){
        const nextId=otherCoreIds[0]||folderCustomPages[0]?.id||"habits";
        setActiveFolderPageId(nextId);
        if(nextId==="habits"||nextId==="courses")setFolderSwipePage(nextId);
      }
      return;
    }
    const key=`${activeFolderId||ROOT_MY_LIFE_ID}__${pageId}`;
    setFolderPages(prev=>(prev||[]).filter(p=>p.id!==pageId));
    setFolderPageItems(prev=>{
      const next={...(prev||{})};
      delete next[key];
      return next;
    });
    if(activeFolderPageId===pageId){
      const nextId=coreFolderViewPages[0]?.id||folderCustomPages.filter(p=>p.id!==pageId)[0]?.id||"habits";
      setActiveFolderPageId(nextId);
      if(nextId==="habits"||nextId==="courses")setFolderSwipePage(nextId);
    }
  };

  const restoreCoreFolderPages=()=>{
    setCoreFolderPages(prev=>({
      habits:{...(prev?.habits||CORE_FOLDER_PAGES_DEFAULT.habits),enabled:true},
      courses:{...(prev?.courses||CORE_FOLDER_PAGES_DEFAULT.courses),enabled:true},
    }));
  };

  const addFolderPageItem=()=>{
    const v=(folderPageItemInput||"").trim();
    if(!v)return;
    setFolderPageItems(p=>({
      ...(p||{}),
      [folderPageKey]:[{id:`item_${Date.now()}`,text:v},...((p||{})[folderPageKey]||[])],
    }));
    setFolderPageItemInput("");
  };

  const deleteFolderPageItem=(itemId)=>{
    setFolderPageItems(p=>({
      ...(p||{}),
      [folderPageKey]:(((p||{})[folderPageKey]||[]).filter(x=>x.id!==itemId)),
    }));
  };

  const startAddChildFolder=(parentId)=>{
    setAddingChildForId(parentId);
    setNewChildFolderName("");
  };

  const commitAddChildFolder=()=>{
    const parentId=addingChildForId;
    const v=(newChildFolderName||"").trim();
    if(!parentId||!v)return;
    addFolder(v,parentId);
    setAddingChildForId(null);
    setNewChildFolderName("");
  };

  const cancelAddChildFolder=()=>{
    setAddingChildForId(null);
    setNewChildFolderName("");
  };

  const onHabitsTouchStart=(e)=>{
    if(!e.touches?.length)return;
    habitSwipeStartRef.current=e.touches[0].clientX;
  };
  const onHabitsTouchEnd=(e)=>{
    if(habitSwipeStartRef.current==null||!e.changedTouches?.length)return;
    const dx=e.changedTouches[0].clientX-habitSwipeStartRef.current;
    habitSwipeStartRef.current=null;
    if(dx>55&&coreFolderPages?.courses?.enabled!==false){
      setFolderSwipePage("courses");
      setActiveFolderPageId("courses");
    }else if(dx<-55&&coreFolderPages?.habits?.enabled!==false){
      setFolderSwipePage("habits");
      setActiveFolderPageId("habits");
    }
  };

  const renderFolderTree=(parentId=null,depth=0)=>folderChildren(parentId).map(f=>{
    const children=folderChildren(f.id);
    const open=!folderCollapsed[f.id];
    const isEditing=editingFolderId===f.id;
    return(
      <div key={f.id} style={{marginBottom:6}}>
        <div style={{display:"flex",alignItems:"center",gap:6,padding:"7px 8px",borderRadius:8,background:cs.surface,border:`1px solid ${cs.border}`,marginLeft:depth*12}}>
          <button onClick={()=>setFolderCollapsed(p=>({...p,[f.id]:!(p?.[f.id])}))} style={{width:20,height:20,borderRadius:6,border:`1px solid ${cs.border}`,background:cs.card,color:cs.muted,cursor:"pointer"}}>{children.length?(open?"▾":"▸"):"•"}</button>
          <span style={{width:8,height:8,borderRadius:"50%",background:f.color,display:"inline-block"}}/>
          {isEditing?(
            <input
              autoFocus
              value={editingFolderName}
              onChange={e=>setEditingFolderName(e.target.value)}
              onKeyDown={e=>{if(e.key==="Enter")commitFolderRename();if(e.key==="Escape")cancelFolderRename();}}
              style={{flex:1,background:cs.card,border:`1px solid ${accent}`,borderRadius:6,padding:"3px 6px",color:cs.text,fontSize:12,outline:"none"}}
            />
          ):(
            <button onClick={()=>{setActiveFolderId(f.id);setTab("habits");setFolderSidebarOpen(false);}} style={{flex:1,textAlign:"left",background:"transparent",border:"none",color:activeFolderId===f.id?accent:cs.text,fontSize:12,cursor:"pointer",padding:0,fontWeight:activeFolderId===f.id?700:500}}>{f.name}</button>
          )}
          <button onClick={()=>startAddChildFolder(f.id)} style={{width:22,height:22,borderRadius:6,border:`1px solid ${cs.border}`,background:cs.card,color:cs.muted,cursor:"pointer"}}>+</button>
          {isEditing?(
            <>
              <button onClick={commitFolderRename} style={{width:24,height:22,borderRadius:6,border:`1px solid ${accent}`,background:accent+"22",color:accent,cursor:"pointer",fontSize:11}}>✓</button>
              <button onClick={cancelFolderRename} style={{width:24,height:22,borderRadius:6,border:`1px solid ${cs.border}`,background:cs.card,color:cs.muted,cursor:"pointer",fontSize:11}}>✕</button>
            </>
          ):(
            <button onClick={()=>beginFolderRename(f)} style={{width:22,height:22,borderRadius:6,border:`1px solid ${cs.border}`,background:cs.card,color:cs.muted,cursor:"pointer"}}>✎</button>
          )}
          {f.id!==ROOT_MY_LIFE_ID&&<button onClick={()=>deleteFolder(f.id)} style={{width:22,height:22,borderRadius:6,border:"1px solid #7f1d1d",background:"#7f1d1d22",color:"#ef4444",cursor:"pointer"}}>×</button>}
        </div>
        {addingChildForId===f.id&&(
          <div style={{display:"grid",gridTemplateColumns:"1fr auto auto",gap:6,marginTop:6,marginLeft:depth*12}}>
            <input
              autoFocus
              value={newChildFolderName}
              onChange={e=>setNewChildFolderName(e.target.value)}
              onKeyDown={e=>{if(e.key==="Enter")commitAddChildFolder();if(e.key==="Escape")cancelAddChildFolder();}}
              placeholder={settings.lang==="ar"?"اسم فولدر فرعي":"Subfolder name"}
              style={{background:cs.card,border:`1px solid ${cs.border}`,borderRadius:7,padding:"6px 8px",color:cs.text,fontSize:11,outline:"none"}}
            />
            <button onClick={commitAddChildFolder} style={{border:`1px solid ${accent}`,background:accent+"22",color:accent,borderRadius:7,padding:"0 10px",fontSize:11,cursor:"pointer",fontWeight:700}}>Add</button>
            <button onClick={cancelAddChildFolder} style={{border:`1px solid ${cs.border}`,background:cs.surface,color:cs.muted,borderRadius:7,padding:"0 10px",fontSize:11,cursor:"pointer"}}>×</button>
          </div>
        )}
        {open&&children.length>0&&<div style={{marginTop:6}}>{renderFolderTree(f.id,depth+1)}</div>}
      </div>
    );
  });

  return(
    <div dir={isRTL?"rtl":"ltr"} style={{minHeight:"100vh",background:cs.bg,color:cs.text,fontFamily:fontStyle,paddingBottom:70,position:"relative"}}>
      <style>{`
        *{box-sizing:border-box}
        ::-webkit-scrollbar{width:4px;height:4px}
        ::-webkit-scrollbar-track{background:${cs.bg}}
        ::-webkit-scrollbar-thumb{background:${cs.border};border-radius:99px}
        button{transition:all 0.15s;outline:none}
        button:active{transform:scale(0.97)}
        @keyframes fi{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}
        @keyframes pulse{0%,100%{opacity:0.3}50%{opacity:0.7}}
        @keyframes floatCard{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}
        @keyframes spinSync{to{transform:rotate(360deg)}}
        @keyframes glowPulse{0%,100%{box-shadow:0 0 0 rgba(0,0,0,0)}50%{box-shadow:0 0 18px ${accent}33}}
        .tc{animation:fi 0.2s ease}
        .section-card{animation:fi 0.32s ease both}
        .section-card:hover{border-color:${accent}55}
        .stat-card{animation:floatCard 3.2s ease-in-out infinite,glowPulse 3.2s ease-in-out infinite}
        input,textarea{transition:border-color 0.2s}
        input:focus,textarea:focus{border-color:${accent}!important}
      `}</style>

      <BgPattern style={settings.bgStyle||"circuit"} bg={cs}/>

      <button onClick={()=>setFolderSidebarOpen(true)} title="Folders" style={{position:"fixed",top:76,right:isRTL?"auto":12,left:isRTL?12:"auto",zIndex:140,width:40,height:40,borderRadius:11,border:`1px solid ${cs.border}`,background:cs.card,color:accent,cursor:"pointer",boxShadow:`0 8px 20px ${accent}22`}}>🗂</button>

      {folderSidebarOpen&&(
        <div onClick={()=>setFolderSidebarOpen(false)} style={{position:"fixed",inset:0,background:"#0008",zIndex:180,display:"flex",justifyContent:isRTL?"flex-start":"flex-end"}}>
          <div onClick={e=>e.stopPropagation()} style={{width:"min(360px,92vw)",height:"100%",background:cs.card,borderLeft:isRTL?"none":`1px solid ${cs.border}`,borderRight:isRTL?`1px solid ${cs.border}`:"none",padding:12,overflowY:"auto"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
              <div style={{fontSize:14,fontWeight:700}}>{t.folders}</div>
              <button onClick={()=>setFolderSidebarOpen(false)} style={{width:28,height:28,borderRadius:7,border:`1px solid ${cs.border}`,background:cs.surface,color:cs.muted,cursor:"pointer"}}>×</button>
            </div>
            <div style={{display:"flex",gap:6,marginBottom:10}}>
              <input value={newRootFolderName} onChange={e=>setNewRootFolderName(e.target.value)} placeholder={t.addFolder} style={{flex:1,background:cs.surface,border:`1px solid ${cs.border}`,borderRadius:8,padding:"8px 9px",color:cs.text,outline:"none"}}/>
              <button onClick={()=>{const v=(newRootFolderName||"").trim();if(!v)return;addFolder(v,activeFolderId==="all"?ROOT_MY_LIFE_ID:activeFolderId);setNewRootFolderName("");}} style={{background:accent,border:"none",borderRadius:8,color:"#fff",padding:"0 12px",fontWeight:700,cursor:"pointer"}}>+</button>
            </div>
            <div>{renderFolderTree(null)}</div>

            {selectedFolder&&(
              <div style={{marginTop:12,paddingTop:10,borderTop:`1px solid ${cs.border}`}}>
                <div style={{fontSize:12,fontWeight:700,marginBottom:8,color:accent}}>Folder Content</div>

                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}>
                  <div style={{fontSize:11,color:cs.muted}}>Sections</div>
                  <div style={{display:"flex",gap:6}}>
                    <button onClick={()=>setTab("courses")} style={{border:`1px solid ${cs.border}`,background:cs.surface,color:cs.muted,borderRadius:7,padding:"3px 8px",fontSize:10,cursor:"pointer"}}>Courses</button>
                    <button onClick={()=>setTab("tasks")} style={{border:`1px solid ${cs.border}`,background:cs.surface,color:cs.muted,borderRadius:7,padding:"3px 8px",fontSize:10,cursor:"pointer"}}>Tasks</button>
                    <button onClick={()=>setTab("habits")} style={{border:`1px solid ${cs.border}`,background:cs.surface,color:cs.muted,borderRadius:7,padding:"3px 8px",fontSize:10,cursor:"pointer"}}>Habits</button>
                  </div>
                </div>

                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}>
                  <div style={{fontSize:11,color:cs.muted}}>Subfolders ({selectedFolderChildren.length})</div>
                  <button onClick={()=>setActiveFolderId(selectedFolder.id)} style={{border:`1px solid ${cs.border}`,background:cs.surface,color:cs.muted,borderRadius:7,padding:"3px 8px",fontSize:10,cursor:"pointer"}}>+ Folder</button>
                </div>
                {selectedFolderChildren.map((f)=>(
                  <div key={`sf_${f.id}`} style={{display:"flex",alignItems:"center",gap:6,background:cs.surface,border:`1px solid ${cs.border}`,borderRadius:8,padding:"6px 8px",marginBottom:6}}>
                    <span style={{width:8,height:8,borderRadius:"50%",background:f.color,display:"inline-block"}}/>
                    {editingFolderId===f.id?(
                      <input
                        autoFocus
                        value={editingFolderName}
                        onChange={e=>setEditingFolderName(e.target.value)}
                        onKeyDown={e=>{if(e.key==="Enter")commitFolderRename();if(e.key==="Escape")cancelFolderRename();}}
                        style={{flex:1,background:cs.card,border:`1px solid ${accent}`,borderRadius:6,padding:"3px 6px",color:cs.text,fontSize:11,outline:"none"}}
                      />
                    ):(
                      <button onClick={()=>{setActiveFolderId(f.id);setTab("habits");setFolderSidebarOpen(false);}} style={{flex:1,textAlign:"left",background:"transparent",border:"none",color:cs.text,fontSize:11,cursor:"pointer",padding:0}}>{f.name}</button>
                    )}
                    {editingFolderId===f.id?(
                      <>
                        <button onClick={commitFolderRename} style={{border:`1px solid ${accent}`,background:accent+"22",color:accent,borderRadius:6,padding:"2px 6px",fontSize:10,cursor:"pointer"}}>Save</button>
                        <button onClick={cancelFolderRename} style={{border:`1px solid ${cs.border}`,background:cs.card,color:cs.muted,borderRadius:6,padding:"2px 6px",fontSize:10,cursor:"pointer"}}>Cancel</button>
                      </>
                    ):(
                      <button onClick={()=>beginFolderRename(f)} style={{border:`1px solid ${cs.border}`,background:cs.card,color:cs.muted,borderRadius:6,padding:"2px 6px",fontSize:10,cursor:"pointer"}} title="Edit">✏️</button>
                    )}
                    {f.id!==ROOT_MY_LIFE_ID&&<button onClick={()=>deleteFolder(f.id)} style={{border:"1px solid #7f1d1d",background:"#7f1d1d22",color:"#ef4444",borderRadius:6,padding:"2px 6px",fontSize:10,cursor:"pointer"}} title="Delete">🗑️</button>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* HEADER */}
      <div style={{background:cs.headerBg,padding:"16px 14px 12px",borderBottom:`1px solid ${cs.border}`,position:"sticky",top:0,zIndex:50,backdropFilter:"blur(12px)"}}>
        <div style={{maxWidth:820,margin:"0 auto"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10,gap:10,flexWrap:"wrap"}}>
            <div>
              <div style={{fontSize:10,color:accent,letterSpacing:3,textTransform:"uppercase",marginBottom:2}}>{t.appName}</div>
              <div style={{fontSize:17,fontWeight:800}}>{new Date().toLocaleDateString(settings.lang==="ar"?"ar-EG":"en-US",{weekday:"long",month:"short",day:"numeric"})}</div>
              <div style={{display:"flex",gap:8,alignItems:"center",marginTop:6,flexWrap:"wrap"}}>
                <span style={{fontSize:10,color:cs.muted,background:cs.card,padding:"3px 8px",borderRadius:99,border:`1px solid ${cs.border}`}}>{isDemoMode ? "Local Mode" : (user.email || user.displayName || "Google User")}</span>
                <span style={{fontSize:10,color:cloudSync.status==="error"?"#fca5a5":cs.muted,background:cs.card,padding:"3px 8px",borderRadius:99,border:`1px solid ${cloudSync.status==="saving"?accent:cs.border}`}}>
                  <span style={{display:"inline-block",marginInlineEnd:5,animation:cloudSync.status==="saving"?"spinSync 1.1s linear infinite":"none"}}>{syncIcon}</span>
                  {isDemoMode && "Local only"}
                  {!isDemoMode && cloudSync.status === "saving" && "Syncing..."}
                  {!isDemoMode && cloudSync.status === "pulling" && "Loading cloud..."}
                  {!isDemoMode && cloudSync.status === "synced" && "Synced"}
                  {!isDemoMode && cloudSync.status === "error" && "Sync error"}
                  {!isDemoMode && cloudSync.status === "idle" && "Cloud ready"}
                </span>
                <span style={{fontSize:10,color:cs.muted,background:cs.card,padding:"3px 8px",borderRadius:99,border:`1px solid ${cs.border}`}}>{tasksToday} {t.tasks}</span>
                {!isDemoMode && <button onClick={logout} style={{fontSize:10,padding:"3px 8px",borderRadius:99,border:`1px solid ${cs.border}`,background:cs.surface,color:cs.muted,cursor:"pointer"}}>⎋ Sign out</button>}
                {isDemoMode && configured && <button onClick={signIn} style={{fontSize:10,padding:"3px 8px",borderRadius:99,border:`1px solid ${accent}`,background:accent+"22",color:accent,cursor:"pointer",fontWeight:700}}>🔐 Sign in</button>}
                {isDemoMode && !configured && <button onClick={()=>setTab("settings")} style={{fontSize:10,padding:"3px 8px",borderRadius:99,border:`1px solid ${cs.border}`,background:cs.surface,color:cs.muted,cursor:"pointer"}}>⚙ Setup Login</button>}
              </div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(96px,1fr))",gap:8,width:"min(250px,100%)",flexShrink:0}}>
              <div className="stat-card" style={{textAlign:"center",background:cs.card,borderRadius:10,padding:"7px 10px",border:`1px solid ${"#ef4444"}33`,minWidth:0}}>
                <div style={{fontSize:16,fontWeight:800,color:"#ef4444"}}>{icons.recovery}{recDays}</div>
                <div style={{fontSize:9,color:cs.muted}}>{t.recoveryDays}</div>
              </div>
              <div className="stat-card" style={{textAlign:"center",background:cs.card,borderRadius:10,padding:"7px 10px",border:`1px solid ${accent}33`,minWidth:0}}>
                <div style={{fontSize:16,fontWeight:800,color:accent}}>{ovPct}%</div>
                <div style={{fontSize:9,color:cs.muted}}>{t.progress}</div>
              </div>
            </div>
          </div>
          <div style={{height:3,background:cs.border,borderRadius:99,overflow:"hidden"}}>
            <div style={{height:"100%",width:`${ovPct}%`,background:`linear-gradient(90deg,${accent},${accent}88)`,borderRadius:99,transition:"width 0.6s",boxShadow:`0 0 8px ${accent}66`}}/>
          </div>
        </div>
      </div>

      {/* CONTENT */}
      <div style={{maxWidth:820,margin:"0 auto",padding:"12px",position:"relative",zIndex:1}} className="tc">

        {/* TODAY */}
        {tab==="today"&&(
          <>
            <div style={{background:cs.card,border:`1px solid ${cs.border}`,borderRadius:12,padding:"10px 12px",marginBottom:10}}>
              <button onClick={()=>setTodayOpen(p=>({...p,timeline:!p.timeline}))} style={{width:"100%",display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8,background:"transparent",border:"none",color:cs.text,cursor:"pointer",padding:0}}>
                <div style={{fontSize:13,fontWeight:700,display:"flex",alignItems:"center",gap:6}}>
                  <span>{t.today}</span>
                  {selectedFolder&&<span style={{fontSize:10,fontWeight:600,color:accent,background:accent+"1a",border:`1px solid ${accent}55`,borderRadius:99,padding:"2px 7px"}}>{selectedFolder.name}</span>}
                </div>
                <div style={{fontSize:11,color:cs.muted}}>{todayPendingTasks.length} open • {todayCompletedTasks.length} done {todayOpen.timeline?"▴":"▾"}</div>
              </button>
              {todayOpen.timeline&&<>
              <div
                ref={dayStripRef}
                onMouseDown={onDayStripMouseDown}
                onMouseMove={onDayStripMouseMove}
                onMouseUp={onDayStripMouseUp}
                onMouseLeave={onDayStripMouseUp}
                onTouchStart={onDayStripTouchStart}
                onTouchMove={onDayStripTouchMove}
                onTouchEnd={onDayStripTouchEnd}
                style={{display:"flex",gap:8,overflowX:"auto",paddingBottom:4,cursor:dayDragRef.current.active?"grabbing":"grab",userSelect:"none"}}
              >
                {dayStrip.map((d)=>(
                  <button key={d.iso} onClick={()=>{if(suppressDayClickRef.current)return;setTodayFocusDate(d.iso);}} style={{minWidth:78,padding:"7px 8px",borderRadius:10,cursor:"pointer",background:todayFocusDate===d.iso?accent+"22":cs.surface,border:`1px solid ${todayFocusDate===d.iso?accent:cs.border}`,color:todayFocusDate===d.iso?accent:cs.muted,textAlign:"center"}}>
                    <div style={{fontSize:10,fontWeight:700,marginBottom:2}}>{d.label}</div>
                    <div style={{fontSize:14,fontWeight:800,color:todayFocusDate===d.iso?accent:cs.text}}>{d.day}</div>
                  </button>
                ))}
              </div>
              <div style={{display:"flex",flexDirection:"column",gap:6,marginTop:10}}>
                {!todayPendingTasks.length&&!todayCompletedTasks.length&&<div style={{fontSize:11,color:cs.muted,textAlign:"center",padding:"8px 4px"}}>No tasks for selected day</div>}
                {todayPendingTasks.map(task=>{
                  const folder=(folders||[]).find(f=>f.id===task.folderId);
                  return(
                    <div
                      key={task.id}
                      onPointerDown={()=>startTodayTaskPress(task.id)}
                      onPointerUp={()=>{endTodayTaskPress();setDragTodayTaskId(null);}}
                      onPointerCancel={()=>{endTodayTaskPress();setDragTodayTaskId(null);}}
                      onPointerEnter={()=>{if(dragTodayTaskId&&dragTodayTaskId!==task.id)reorderTodayTasks(dragTodayTaskId,task.id);}}
                      style={{display:"flex",flexDirection:"column",gap:6,padding:"7px 9px",background:dragTodayTaskId===task.id?accent+"22":cs.surface,border:`1px solid ${dragTodayTaskId===task.id?accent:cs.border}`,borderRadius:9,opacity:task.done?0.65:1,cursor:dragTodayTaskId===task.id?"grabbing":"pointer"}}
                    >
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                      <button onClick={()=>toggleTaskDone(task.id)} style={{width:18,height:18,borderRadius:"50%",border:`2px solid ${task.done?"#10b981":cs.border}`,background:task.done?"#10b981":"transparent",color:"#fff",cursor:"pointer",fontSize:10,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{task.done?"✓":""}</button>
                      <div onClick={()=>setExpandedTodayTaskId(x=>x===task.id?null:task.id)} style={{flex:1,minWidth:0}}>
                        <div style={{fontSize:12,fontWeight:600,textDecoration:task.done?"line-through":"none"}}>{task.title}</div>
                        <div style={{fontSize:10,color:cs.muted}}>{folder?.name||"Inbox"} • {t[task.taskType]||task.taskType} • {task.priority}</div>
                      </div>
                      <span style={{fontSize:11,color:cs.muted}}>{expandedTodayTaskId===task.id?"▴":"▾"}</span>
                      {!!task.dueTime&&<div style={{fontSize:10,color:cs.muted}}>{task.dueTime}</div>}
                      </div>
                      {expandedTodayTaskId===task.id&&(
                        <div style={{fontSize:10,color:cs.muted,background:cs.card,border:`1px solid ${cs.border}`,borderRadius:8,padding:8,lineHeight:1.5}}>
                          {(task.note||"").trim()||"No details"}
                          {!!(task.tags||[]).length&&<div style={{marginTop:4}}>{(task.tags||[]).map((tg,i)=><span key={`${task.id}_tg_${i}`} style={{marginInlineEnd:4}}>#{tg}</span>)}</div>}
                        </div>
                      )}
                    </div>
                  );
                })}
                {!!todayCompletedTasks.length&&(
                  <div style={{marginTop:6,paddingTop:8,borderTop:`1px solid ${cs.border}`}}>
                    <div style={{fontSize:11,fontWeight:700,color:cs.muted,marginBottom:6}}>Completed on {todayFocusDate} ({todayCompletedTasks.length})</div>
                    <div style={{display:"flex",flexDirection:"column",gap:6}}>
                      {todayCompletedTasks.map(task=>{
                        const folder=(folders||[]).find(f=>f.id===task.folderId);
                        return(
                          <div key={`done_${task.id}`} style={{display:"flex",alignItems:"center",gap:8,padding:"7px 9px",background:cs.surface,border:`1px solid ${cs.border}`,borderRadius:9,opacity:0.7}}>
                            <button onClick={()=>toggleTaskDone(task.id)} style={{width:18,height:18,borderRadius:"50%",border:"2px solid #10b981",background:"#10b981",color:"#fff",cursor:"pointer",fontSize:10,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>✓</button>
                            <div style={{flex:1,minWidth:0}}>
                              <div style={{fontSize:12,fontWeight:600,textDecoration:"line-through"}}>{task.title}</div>
                              <div style={{fontSize:10,color:cs.muted}}>{folder?.name||"My Life"} • {t[task.taskType]||task.taskType} • {task.priority}</div>
                            </div>
                            {!!task.dueTime&&<div style={{fontSize:10,color:cs.muted}}>{task.dueTime}</div>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
              </>}
            </div>

            <button onClick={()=>setShowPomo(p=>!p)} style={{width:"100%",background:cs.card,border:`1px solid ${cs.border}`,borderRadius:12,padding:"10px 14px",color:cs.text,fontSize:13,cursor:"pointer",display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
              <span>⏱️ {t.pomodoroTitle}</span><span style={{color:cs.muted}}>{showPomo?"▲":"▼"}</span>
            </button>
            {showPomo&&<Pomodoro t={t} accent={accent} bg={cs}/>}

            <div style={{background:cs.card,borderRadius:14,padding:"13px",marginBottom:12,border:`1px solid ${cs.border}`}}>
              <button onClick={()=>setTodayOpen(p=>({...p,habits:!p.habits}))} style={{width:"100%",display:"flex",justifyContent:"space-between",marginBottom:8,background:"transparent",border:"none",color:cs.text,cursor:"pointer",padding:0}}>
                <div style={{fontWeight:700,fontSize:14}}>{icons.tab_habits} {t.todayHabits}</div>
                <div style={{fontSize:12,fontWeight:700,color:habDone===visibleTodayHabits.length?"#10b981":cs.muted}}>{habDone}/{visibleTodayHabits.length} {todayOpen.habits?"▴":"▾"}</div>
              </button>
              {todayOpen.habits&&<>
              <div style={{height:3,background:cs.border,borderRadius:99,overflow:"hidden",marginBottom:10}}>
                <div style={{height:"100%",width:`${Math.round(habDone/Math.max(visibleTodayHabits.length,1)*100)}%`,background:`linear-gradient(90deg,#10b981,${accent})`,borderRadius:99,transition:"width 0.4s"}}/>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(130px,1fr))",gap:6}}>
                {visibleTodayHabits.map(h=>(
                  <div key={h.id} onClick={()=>toggleHab(h.id)} style={{display:"flex",alignItems:"center",gap:7,background:todayH[h.id]?h.color+"18":cs.surface,border:`1px solid ${todayH[h.id]?h.color+"66":cs.border}`,borderRadius:10,padding:"8px 9px",cursor:"pointer",transition:"all 0.2s",boxShadow:todayH[h.id]?`0 0 10px ${h.color}22`:"none"}}>
                    <span style={{fontSize:16}}>{todayH[h.id]?"✅":getHabitIcon(h.iconKey)}</span>
                    <span style={{fontSize:11,fontWeight:600,color:todayH[h.id]?h.color:cs.muted}}>{h.name}</span>
                  </div>
                ))}
              </div>
              </>}
            </div>

            <button onClick={()=>setTodayOpen(p=>({...p,study:!p.study}))} style={{width:"100%",display:"flex",justifyContent:"space-between",alignItems:"center",fontWeight:700,fontSize:14,marginBottom:10,background:"transparent",border:"none",color:cs.text,cursor:"pointer",padding:0}}>{icons.tab_courses} {t.studySessions} <span style={{fontSize:12,color:cs.muted}}>{todayOpen.study?"▴":"▾"}</span></button>
            {todayOpen.study&&todayCourses.map(course=>{
              const cur=getCur(course.id),done=progress[course.id]||0,pct=Math.round(done/course.sessions.length*100);
              const curLeaves=cur?flattenSubtasks(cur.session.subs):[];
              const fin=done>=course.sessions.length,sk=cur?`${course.id}_${cur.index}`:null,subD=sk?(subProg[sk]||0):0,curSub=cur?getSub(course.id,cur.index):null;
              return(
                <div key={course.id} style={{background:cs.card,border:`1px solid ${fin?"#065f46":cs.border}`,borderRadius:14,padding:"13px",marginBottom:9,boxShadow:fin?`0 0 20px #10b98118`:"none"}}>
                  <div style={{display:"flex",alignItems:"center",gap:9,marginBottom:8}}>
                    <span style={{fontSize:22}}>{getCourseIcon(course.iconKey)}</span>
                    <div style={{flex:1}}>
                      <div style={{fontWeight:700,fontSize:14}}>{course.name}</div>
                      <div style={{fontSize:11,color:cs.muted}}>{done}/{course.sessions.length} sessions</div>
                    </div>
                    <div style={{fontSize:15,fontWeight:800,color:pct===100?"#10b981":course.color}}>{pct}%</div>
                  </div>
                  <div style={{height:3,background:cs.border,borderRadius:99,overflow:"hidden",marginBottom:9}}>
                    <div style={{height:"100%",width:`${pct}%`,background:fin?"#10b981":course.color,borderRadius:99,transition:"width 0.5s",boxShadow:`0 0 6px ${course.color}66`}}/>
                  </div>
                  {fin?(
                    <div style={{textAlign:"center",padding:"9px",background:"#10b98118",borderRadius:10,color:"#10b981",fontWeight:600,fontSize:13}}>🎉 {t.complete}</div>
                  ):cur&&(
                    <>
                      <div style={{background:cs.surface,borderRadius:10,padding:"11px",marginBottom:7,borderLeft:`3px solid ${course.color}`,boxShadow:`inset 3px 0 0 ${course.color}44`}}>
                        <div style={{fontSize:10,color:cs.muted,marginBottom:2}}>Session {cur.index+1}/{course.sessions.length}</div>
                        <div style={{fontSize:14,fontWeight:700,marginBottom:8}}>{cur.session.name}</div>
                        <div style={{fontSize:10,color:cs.muted,marginBottom:4}}>{subD}/{curLeaves.length} sub-tasks</div>
                        <div style={{height:2,background:cs.border,borderRadius:99,overflow:"hidden",marginBottom:7}}>
                          <div style={{height:"100%",width:`${Math.round(subD/Math.max(curLeaves.length,1)*100)}%`,background:course.color,borderRadius:99,transition:"width 0.4s"}}/>
                        </div>
                        {curLeaves.map((sub,xi)=>{
                          const d2=isDoneSub(course.id,cur.index,xi),isCur=xi===subD;
                          return(
                            <div key={xi} style={{display:"flex",alignItems:"center",gap:7,padding:"5px 7px",paddingLeft:7 + sub.depth * 14,borderRadius:7,marginBottom:2,background:isCur?`${course.color}11`:"transparent",border:isCur?`1px solid ${course.color}33`:"1px solid transparent"}}>
                              <div style={{width:13,height:13,borderRadius:"50%",flexShrink:0,fontSize:7,display:"flex",alignItems:"center",justifyContent:"center",background:d2?course.color:isCur?`${course.color}44`:cs.border,color:d2?"#fff":cs.muted}}>{d2?"✓":xi+1}</div>
                              <span style={{fontSize:12,color:d2?cs.muted:isCur?cs.text:cs.muted,textDecoration:d2?"line-through":"none"}}>{sub.title}</span>
                              {isCur&&<span style={{marginLeft:"auto",fontSize:9,background:course.color,color:"#fff",padding:"1px 6px",borderRadius:99,fontWeight:700,flexShrink:0,animation:"pulse 1.5s infinite"}}>{t.now}</span>}
                            </div>
                          );
                        })}
                      </div>
                      <div style={{display:"flex",gap:7}}>
                        {curSub?(
                          <button onClick={()=>doSub(course.id,cur.index)} style={{flex:1,padding:"9px",background:course.color,border:"none",borderRadius:10,color:"#fff",fontWeight:700,fontSize:13,cursor:"pointer",boxShadow:`0 4px 12px ${course.color}44`}}>{t.subTaskDone}</button>
                        ):(
                          <button onClick={()=>doSess(course.id)} style={{flex:1,padding:"9px",background:course.color,border:"none",borderRadius:10,color:"#fff",fontWeight:700,fontSize:13,cursor:"pointer",boxShadow:`0 4px 12px ${course.color}44`}}>{t.sessionComplete}</button>
                        )}
                        <button onClick={()=>undo(course.id)} style={{padding:"9px 12px",background:cs.card,border:`1px solid ${cs.border}`,borderRadius:10,color:cs.muted,fontSize:14,cursor:"pointer"}}>↩</button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </>
        )}

        {/* COURSES */}
        {tab==="courses"&&(
          <>
            <div style={{background:cs.card,border:`1px solid ${cs.border}`,borderRadius:12,padding:"10px 12px",marginBottom:10}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
                <div style={{fontSize:12,color:cs.muted}}>{settings.lang==="ar"?"كل المهام التي تحتوي على مهام فرعية":"All tasks with subtasks"}</div>
                <div style={{fontSize:11,color:cs.muted}}>{tasksWithSubtasks.length}</div>
              </div>
              <div style={{display:"flex",flexDirection:"column",gap:6}}>
                {!tasksWithSubtasks.length&&<div style={{fontSize:11,color:cs.muted}}>{settings.lang==="ar"?"لا توجد مهام فرعية بعد":"No subtasks tasks yet"}</div>}
                {tasksWithSubtasks.map(task=>{
                  const total=(task.subtasks||[]).length;
                  const done=(task.subtasks||[]).filter(s=>s.done).length;
                  const pct=Math.round(done/Math.max(total,1)*100);
                  const isExp=expSubtaskTaskId===task.id;
                  return(
                    <div key={`subhub_${task.id}`} style={{background:cs.surface,border:`1px solid ${cs.border}`,borderRadius:9,padding:"7px 9px"}}>
                      <button onClick={()=>setExpSubtaskTaskId(isExp?null:task.id)} style={{width:"100%",display:"flex",alignItems:"center",gap:8,background:"transparent",border:"none",color:cs.text,cursor:"pointer",padding:0}}>
                        <div style={{flex:1,textAlign:"left"}}>
                          <div style={{fontSize:12,fontWeight:700}}>{task.title}</div>
                          <div style={{fontSize:10,color:cs.muted}}>{done}/{total} • {pct}%</div>
                        </div>
                        <div style={{fontSize:10,color:cs.muted}}>{isExp?"▲":"▼"}</div>
                      </button>
                      <div style={{height:3,background:cs.border,borderRadius:99,overflow:"hidden",marginTop:6}}>
                        <div style={{height:"100%",width:`${pct}%`,background:accent,borderRadius:99}}/>
                      </div>
                      {isExp&&(
                        <div style={{marginTop:6,display:"flex",flexDirection:"column",gap:4}}>
                          {(task.subtasks||[]).map(sub=>(
                            <div key={sub.id} style={{fontSize:11,color:sub.done?cs.muted:cs.text,textDecoration:sub.done?"line-through":"none"}}>{sub.done?"✓":"•"} {sub.title}</div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{background:cs.card,border:`1px solid ${cs.border}`,borderRadius:12,padding:"10px 12px",marginBottom:10,display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}>
              <div style={{fontSize:12,color:cs.muted}}>Manage courses directly from this tab</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr auto",gap:6,minWidth:190}}>
                <input
                  value={newCourseInlineName}
                  onChange={e=>setNewCourseInlineName(e.target.value)}
                  onKeyDown={e=>e.key==="Enter"&&addInlineCourse()}
                  placeholder={settings.lang==="ar"?"اسم الكورس":"Course name"}
                  style={{background:cs.surface,border:`1px solid ${cs.border}`,borderRadius:8,padding:"6px 8px",color:cs.text,fontSize:11,outline:"none"}}
                />
                <button onClick={addInlineCourse} style={{background:accent,border:"none",borderRadius:8,color:"#fff",padding:"7px 11px",cursor:"pointer",fontWeight:700,fontSize:12}}>+ Add Course</button>
              </div>
            </div>

            {visibleCoursesForFolder.map(course=>{
          const done=progress[course.id]||0,pct=Math.round(done/course.sessions.length*100);
          const isExp=expC===course.id;
          return(
            <div key={course.id} style={{background:course.locked?cs.surface:cs.card,border:`1px solid ${course.locked?cs.border:cs.border}`,borderRadius:14,marginBottom:9,overflow:"hidden",opacity:course.locked?0.55:1}}>
              <div onClick={()=>!course.locked&&setExpC(isExp?null:course.id)} style={{padding:"13px 15px",display:"flex",alignItems:"center",gap:11,cursor:course.locked?"default":"pointer"}}>
                <span style={{fontSize:20}}>{getCourseIcon(course.iconKey)}</span>
                <div style={{flex:1,minWidth:0}}>
                  {editingCourseId===course.id?(
                    <input
                      value={editingCourseName}
                      onChange={e=>setEditingCourseName(e.target.value)}
                      onClick={e=>e.stopPropagation()}
                      onKeyDown={e=>{if(e.key==="Enter")commitCourseRename();if(e.key==="Escape")cancelCourseRename();}}
                      style={{width:"100%",background:cs.surface,border:`1px solid ${accent}`,borderRadius:8,padding:"6px 8px",color:cs.text,fontSize:13,outline:"none",marginBottom:5}}
                    />
                  ):(
                    <div style={{fontWeight:700,fontSize:14,marginBottom:5}}>{course.name}{course.locked&&` 🔒`}</div>
                  )}
                  <div style={{height:4,background:cs.border,borderRadius:99,overflow:"hidden"}}>
                    <div style={{height:"100%",width:`${pct}%`,background:course.locked?cs.muted:course.color,borderRadius:99,transition:"width 0.5s",boxShadow:pct>0?`0 0 6px ${course.color}55`:"none"}}/>
                  </div>
                </div>
                <div style={{textAlign:"right"}}>
                  <div style={{fontSize:13,fontWeight:700,color:course.locked?cs.muted:course.color}}>{pct}%</div>
                  <div style={{fontSize:10,color:cs.muted}}>{done}/{course.sessions.length}</div>
                </div>
                <button onClick={e=>{e.stopPropagation();setCourseDefs(p=>(p||[]).map(c=>c.id===course.id?{...c,locked:!c.locked}:c));}} style={{background:"transparent",border:`1px solid ${cs.border}`,borderRadius:8,color:cs.muted,padding:"4px 8px",fontSize:11,cursor:"pointer"}} title={course.locked?"Unlock":"Lock"}>{course.locked?"🔓":"🔒"}</button>
                {editingCourseId===course.id?(
                  <>
                    <button onClick={e=>{e.stopPropagation();commitCourseRename();}} style={{background:accent,border:"none",borderRadius:8,color:"#fff",padding:"4px 8px",fontSize:11,cursor:"pointer"}} title="Save">Save</button>
                    <button onClick={e=>{e.stopPropagation();cancelCourseRename();}} style={{background:"transparent",border:`1px solid ${cs.border}`,borderRadius:8,color:cs.muted,padding:"4px 8px",fontSize:11,cursor:"pointer"}} title="Cancel">Cancel</button>
                  </>
                ):(
                  <button onClick={e=>{e.stopPropagation();startCourseRename(course.id,course.name);}} style={{background:"transparent",border:`1px solid ${cs.border}`,borderRadius:8,color:cs.muted,padding:"4px 8px",fontSize:11,cursor:"pointer"}} title="Edit">✏️</button>
                )}
                <button onClick={e=>{e.stopPropagation();deleteCourse(course.id);}} style={{background:"#7f1d1d22",border:"1px solid #7f1d1d",borderRadius:8,color:"#ef4444",padding:"4px 8px",fontSize:11,cursor:"pointer"}} title="Delete">🗑️</button>
                {!course.locked&&<span style={{color:cs.muted,fontSize:10}}>{isExp?"▲":"▼"}</span>}
              </div>
              {isExp&&!course.locked&&(
                <div style={{borderTop:`1px solid ${cs.border}`}}>
                  {course.sessions.map((sess,si)=>{
                    const sD=isDoneS(course.id,si),isCurS=(progress[course.id]||0)===si;
                    const sk=`${course.id}_${si}`,sd=subProg[sk]||0,isExpS=expS===`${course.id}_${si}`;
                    const leaves=flattenSubtasks(sess.subs);
                    const isEditingSession=editingSessionRef?.cid===course.id&&editingSessionRef?.sessionIndex===si;
                    return(
                      <div key={si} style={{borderBottom:`1px solid ${cs.bg}`}}>
                        <div onClick={()=>setExpS(isExpS?null:`${course.id}_${si}`)} style={{display:"flex",alignItems:"center",gap:9,padding:"10px 15px",cursor:"pointer",background:isCurS?`${course.color}09`:"transparent"}}>
                          <div style={{width:21,height:21,borderRadius:"50%",flexShrink:0,fontSize:9,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center",background:sD?course.color:isCurS?`${course.color}33`:cs.border,color:sD?"#fff":isCurS?course.color:cs.muted}}>{sD?"✓":si+1}</div>
                          <div style={{flex:1}}>
                            {isEditingSession?(
                              <input
                                value={editingSessionName}
                                onChange={e=>setEditingSessionName(e.target.value)}
                                onClick={e=>e.stopPropagation()}
                                onKeyDown={e=>{if(e.key==="Enter")commitSessionRename();if(e.key==="Escape")cancelSessionRename();}}
                                style={{width:"100%",background:cs.surface,border:`1px solid ${accent}`,borderRadius:7,padding:"4px 7px",color:cs.text,fontSize:12,outline:"none"}}
                              />
                            ):(
                              <div style={{fontSize:13,color:sD?cs.muted:isCurS?cs.text:cs.muted,textDecoration:sD?"line-through":"none"}}>{sess.name}</div>
                            )}
                            {!sD&&sd>0&&<div style={{height:2,background:cs.border,borderRadius:99,marginTop:3,overflow:"hidden",width:"50%"}}><div style={{height:"100%",width:`${Math.round(sd/Math.max(leaves.length,1)*100)}%`,background:course.color,borderRadius:99}}/></div>}
                          </div>
                          {isEditingSession?(
                            <>
                              <button onClick={e=>{e.stopPropagation();commitSessionRename();}} style={{background:accent,border:"none",borderRadius:7,color:"#fff",padding:"3px 7px",fontSize:10,cursor:"pointer"}}>Save</button>
                              <button onClick={e=>{e.stopPropagation();cancelSessionRename();}} style={{background:"transparent",border:`1px solid ${cs.border}`,borderRadius:7,color:cs.muted,padding:"3px 7px",fontSize:10,cursor:"pointer"}}>Cancel</button>
                            </>
                          ):(
                            <button onClick={e=>{e.stopPropagation();startSessionRename(course.id,si,sess.name);}} style={{background:"transparent",border:`1px solid ${cs.border}`,borderRadius:7,color:cs.muted,padding:"3px 7px",fontSize:10,cursor:"pointer"}}>✏️</button>
                          )}
                          {isCurS&&<span style={{fontSize:8,background:course.color,color:"#fff",padding:"2px 6px",borderRadius:99,fontWeight:700,flexShrink:0}}>{t.current}</span>}
                          <span style={{color:cs.muted,fontSize:9}}>{isExpS?"▲":"▼"}</span>
                        </div>
                        {isExpS&&(
                          <div style={{padding:"5px 15px 10px 46px"}}>
                            {leaves.map((sub,xi)=>{
                              const d2=isDoneSub(course.id,si,xi),isCurSub=!sD&&isCurS&&xi===(subProg[sk]||0);
                              const isEditingSub=editingSubtaskRef?.cid===course.id&&editingSubtaskRef?.sessionIndex===si&&editingSubtaskRef?.leafIndex===xi;
                              return(
                                <div key={xi} style={{display:"flex",alignItems:"center",gap:7,padding:"5px 9px",paddingLeft:9 + sub.depth * 14,borderRadius:7,marginBottom:2,background:isCurSub?`${course.color}11`:"transparent",border:isCurSub?`1px solid ${course.color}33`:"1px solid transparent"}}>
                                  <div style={{width:12,height:12,borderRadius:"50%",flexShrink:0,background:d2?course.color:isCurSub?`${course.color}44`:cs.border,display:"flex",alignItems:"center",justifyContent:"center",fontSize:7}}>{d2?"✓":""}</div>
                                  {isEditingSub?(
                                    <input
                                      value={editingSubtaskName}
                                      onChange={e=>setEditingSubtaskName(e.target.value)}
                                      onClick={e=>e.stopPropagation()}
                                      onKeyDown={e=>{if(e.key==="Enter")commitSubtaskRename();if(e.key==="Escape")cancelSubtaskRename();}}
                                      style={{flex:1,background:cs.surface,border:`1px solid ${accent}`,borderRadius:6,padding:"3px 6px",color:cs.text,fontSize:11,outline:"none"}}
                                    />
                                  ):(
                                    <span style={{fontSize:12,color:d2?cs.muted:isCurSub?cs.text:cs.muted,textDecoration:d2?"line-through":"none"}}>{sub.title}</span>
                                  )}
                                  {isEditingSub?(
                                    <>
                                      <button onClick={e=>{e.stopPropagation();commitSubtaskRename();}} style={{fontSize:9,background:accent,border:"none",color:"#fff",padding:"2px 6px",borderRadius:99,cursor:"pointer",fontWeight:700,flexShrink:0}}>Save</button>
                                      <button onClick={e=>{e.stopPropagation();cancelSubtaskRename();}} style={{fontSize:9,background:"transparent",border:`1px solid ${cs.border}`,color:cs.muted,padding:"2px 6px",borderRadius:99,cursor:"pointer",fontWeight:700,flexShrink:0}}>Cancel</button>
                                    </>
                                  ):(
                                    <button onClick={e=>{e.stopPropagation();startSubtaskRename(course.id,si,xi,sub.title);}} style={{fontSize:9,background:"transparent",border:`1px solid ${cs.border}`,color:cs.muted,padding:"2px 6px",borderRadius:99,cursor:"pointer",fontWeight:700,flexShrink:0}}>✏️</button>
                                  )}
                                  {isCurSub&&<button onClick={e=>{e.stopPropagation();doSub(course.id,si);}} style={{marginLeft:"auto",fontSize:9,background:course.color,border:"none",color:"#fff",padding:"2px 7px",borderRadius:99,cursor:"pointer",fontWeight:700,flexShrink:0}}>✓</button>}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
            })}
          </>
        )}

        {/* TASKS */}
        {tab==="tasks"&&(
          <TaskBoard tasks={tasks} setTasks={setTasks} folders={folders} t={t} bg={cs} accent={accent} isRTL={isRTL} activeFolderId={activeFolderId} onActiveFolderChange={setActiveFolderId}/>
        )}

        {/* HABITS */}
        {tab==="habits"&&(
          <>
            <div
              onTouchStart={onHabitsTouchStart}
              onTouchEnd={onHabitsTouchEnd}
              style={{background:cs.card,border:`1px solid ${cs.border}`,borderRadius:12,padding:"10px 12px",marginBottom:10}}
            >
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,marginBottom:8}}>
                <div style={{fontSize:12,color:cs.muted}}>{settings.lang==="ar"?"اسحب للتنقل بين الصفحات":"Swipe to move between pages"}</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr auto",gap:6,minWidth:180}}>
                  <input
                    value={newFolderPageName}
                    onChange={e=>setNewFolderPageName(e.target.value)}
                    onKeyDown={e=>e.key==="Enter"&&addFolderCustomPage()}
                    placeholder={settings.lang==="ar"?"اسم الصفحة":"Page name"}
                    style={{background:cs.surface,border:`1px solid ${cs.border}`,borderRadius:8,padding:"6px 8px",color:cs.text,fontSize:11,outline:"none"}}
                  />
                  <button onClick={addFolderCustomPage} style={{background:accent,border:"none",borderRadius:8,color:"#fff",padding:"6px 10px",cursor:"pointer",fontWeight:700,fontSize:12}}>+ Page</button>
                </div>
              </div>
              {hasHiddenCorePages&&(
                <div style={{marginBottom:8}}>
                  <button onClick={restoreCoreFolderPages} style={{background:"transparent",border:`1px solid ${cs.border}`,borderRadius:8,color:cs.muted,padding:"5px 9px",cursor:"pointer",fontWeight:700,fontSize:11}}>{settings.lang==="ar"?"استعادة الصفحات الأساسية":"Restore core pages"}</button>
                </div>
              )}
              <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                {folderViewPages.map(p=>{
                  const isEditing=editingPageId===p.id;
                  return(
                    <div key={p.id} style={{display:"flex",alignItems:"center",gap:4,background:cs.surface,border:`1px solid ${activeFolderPageId===p.id?accent:cs.border}`,borderRadius:8,padding:3}}>
                      {isEditing?(
                        <>
                          <input
                            value={editingPageName}
                            onChange={e=>setEditingPageName(e.target.value)}
                            onKeyDown={e=>e.key==="Enter"&&commitRenameFolderPage()}
                            placeholder={settings.lang==="ar"?"اسم الصفحة":"Page name"}
                            style={{background:cs.bg,border:`1px solid ${cs.border}`,borderRadius:6,padding:"4px 7px",color:cs.text,fontSize:11,outline:"none",minWidth:110}}
                          />
                          <button onClick={commitRenameFolderPage} style={{background:accent,border:"none",borderRadius:6,color:"#fff",padding:"4px 8px",cursor:"pointer",fontSize:10,fontWeight:700}}>Save</button>
                          <button onClick={cancelRenameFolderPage} style={{background:"transparent",border:`1px solid ${cs.border}`,borderRadius:6,color:cs.muted,padding:"4px 8px",cursor:"pointer",fontSize:10,fontWeight:700}}>Cancel</button>
                        </>
                      ):(
                        <>
                          <button onClick={()=>{setActiveFolderPageId(p.id);if(p.id==="habits"||p.id==="courses")setFolderSwipePage(p.id);}} style={{background:"transparent",border:"none",borderRadius:6,color:activeFolderPageId===p.id?accent:cs.muted,padding:"5px 8px",cursor:"pointer",fontSize:11,fontWeight:700}}>{p.name}</button>
                          <>
                            <button onClick={()=>beginRenameFolderPage(p)} style={{background:"transparent",border:`1px solid ${cs.border}`,borderRadius:7,color:cs.muted,padding:"3px 7px",fontSize:10,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}} title="Rename page">✏️</button>
                            <button onClick={()=>deleteFolderCustomPage(p.id)} style={{background:"linear-gradient(180deg,#ef444422,#ef444412)",border:"1px solid #ef444455",borderRadius:7,color:"#ef4444",padding:"3px 7px",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 2px 10px #ef444422"}} title="Delete page"><TrashIcon size={11} color="#ef4444"/></button>
                          </>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {(currentFolderPage?.id||"habits")==="habits"&&(
              <>
                <div style={{background:cs.card,border:`1px solid ${cs.border}`,borderRadius:12,padding:"10px 12px",marginBottom:10,display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}>
                  <div style={{fontSize:12,color:cs.muted}}>{settings.lang==="ar"?"عادات الفولدر الحالي":"Habits in current folder"}</div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr auto",gap:6,minWidth:190}}>
                    <input
                      value={newHabitInlineName}
                      onChange={e=>setNewHabitInlineName(e.target.value)}
                      onKeyDown={e=>e.key==="Enter"&&addInlineHabit()}
                      placeholder={settings.lang==="ar"?"اسم العادة":"Habit name"}
                      style={{background:cs.surface,border:`1px solid ${cs.border}`,borderRadius:8,padding:"6px 8px",color:cs.text,fontSize:11,outline:"none"}}
                    />
                    <button onClick={addInlineHabit} style={{background:accent,border:"none",borderRadius:8,color:"#fff",padding:"7px 11px",cursor:"pointer",fontWeight:700,fontSize:12}}>+ Add Habit</button>
                  </div>
                </div>

                <div style={{background:cs.card,borderRadius:14,padding:"16px",marginBottom:12,border:`1px solid ${"#ef4444"}33`,boxShadow:"0 0 30px #ef444418",display:"flex",alignItems:"center",gap:16}}>
                  <div style={{fontSize:52,fontWeight:900,color:"#ef4444",lineHeight:1,textShadow:"0 0 20px #ef444488"}}>{icons.recovery}{recDays}</div>
                  <div><div style={{fontSize:15,fontWeight:700}}>{t.recoveryDays}</div><div style={{fontSize:11,color:cs.muted}}>💪 Keep going!</div></div>
                </div>
                {visibleHabitsForFolder.map(h=>(
                  <div key={h.id} onClick={()=>toggleHab(h.id)} style={{display:"flex",alignItems:"center",gap:12,background:todayH[h.id]?h.color+"18":cs.card,border:`1px solid ${todayH[h.id]?h.color+"66":cs.border}`,borderRadius:12,padding:"13px 14px",cursor:"pointer",transition:"all 0.2s",marginBottom:8,boxShadow:todayH[h.id]?`0 4px 20px ${h.color}22`:"none"}}>
                    <div style={{width:36,height:36,borderRadius:10,background:todayH[h.id]?h.color:cs.surface,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,transition:"all 0.2s",flexShrink:0,boxShadow:todayH[h.id]?`0 0 12px ${h.color}66`:"none"}}>{todayH[h.id]?"✓":getHabitIcon(h.iconKey)}</div>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontSize:14,fontWeight:600,color:todayH[h.id]?h.color:cs.text}}>{h.name}</div>
                      <div style={{fontSize:11,color:cs.muted}}>{icons.recovery} {streakFn(h.id)} {t.streak} · {getHabitWeekDone(h.id)}/{h.targetDays||7} {settings.lang==="ar"?"أيام":"days"}</div>
                    </div>
                    <button onClick={e=>{e.stopPropagation();openHabitEditor(h);}} style={{background:"transparent",border:`1px solid ${cs.border}`,borderRadius:8,color:cs.muted,padding:"4px 8px",fontSize:11,cursor:"pointer"}} title="Edit">✏️</button>
                    <button onClick={e=>{e.stopPropagation();deleteHabit(h.id);}} style={{background:"#7f1d1d22",border:"1px solid #7f1d1d",borderRadius:8,color:"#ef4444",padding:"4px 8px",fontSize:11,cursor:"pointer"}} title="Delete">🗑️</button>
                    <div style={{width:22,height:22,borderRadius:"50%",border:`2px solid ${todayH[h.id]?h.color:cs.border}`,background:todayH[h.id]?h.color:"transparent",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,color:"#fff",flexShrink:0,transition:"all 0.2s"}}>{todayH[h.id]?"✓":""}</div>
                  </div>
                ))}
              </>
            )}

            {(currentFolderPage?.id||"habits")==="courses"&&(
              <>
                <div style={{background:cs.card,border:`1px solid ${cs.border}`,borderRadius:12,padding:"10px 12px",marginBottom:10,display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}>
                  <div style={{fontSize:12,color:cs.muted}}>{settings.lang==="ar"?"كورسات الفولدر الحالي":"Courses in current folder"}</div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr auto",gap:6,minWidth:190}}>
                    <input
                      value={newCourseInlineName}
                      onChange={e=>setNewCourseInlineName(e.target.value)}
                      onKeyDown={e=>e.key==="Enter"&&addInlineCourse()}
                      placeholder={settings.lang==="ar"?"اسم الكورس":"Course name"}
                      style={{background:cs.surface,border:`1px solid ${cs.border}`,borderRadius:8,padding:"6px 8px",color:cs.text,fontSize:11,outline:"none"}}
                    />
                    <button onClick={addInlineCourse} style={{background:accent,border:"none",borderRadius:8,color:"#fff",padding:"7px 11px",cursor:"pointer",fontWeight:700,fontSize:12}}>+ Add Course</button>
                  </div>
                </div>
                {visibleCoursesForFolder.map(course=>{
                  const done=progress[course.id]||0,pct=Math.round(done/course.sessions.length*100);
                  const isExp=expC===course.id;
                  return(
                    <div key={course.id} style={{background:course.locked?cs.surface:cs.card,border:`1px solid ${cs.border}`,borderRadius:14,marginBottom:9,overflow:"hidden",opacity:course.locked?0.62:1}}>
                      <div onClick={()=>!course.locked&&setExpC(isExp?null:course.id)} style={{padding:"13px 15px",display:"flex",alignItems:"center",gap:11,cursor:course.locked?"default":"pointer"}}>
                        <span style={{fontSize:20}}>{getCourseIcon(course.iconKey)}</span>
                        <div style={{flex:1,minWidth:0}}>
                          {editingCourseId===course.id?(
                            <input
                              value={editingCourseName}
                              onChange={e=>setEditingCourseName(e.target.value)}
                              onClick={e=>e.stopPropagation()}
                              onKeyDown={e=>{if(e.key==="Enter")commitCourseRename();if(e.key==="Escape")cancelCourseRename();}}
                              style={{width:"100%",background:cs.surface,border:`1px solid ${accent}`,borderRadius:8,padding:"6px 8px",color:cs.text,fontSize:13,outline:"none",marginBottom:5}}
                            />
                          ):(
                            <div style={{fontWeight:700,fontSize:14,marginBottom:5}}>{course.name}{course.locked&&" 🔒"}</div>
                          )}
                          <div style={{height:4,background:cs.border,borderRadius:99,overflow:"hidden"}}><div style={{height:"100%",width:`${pct}%`,background:course.locked?cs.muted:course.color,borderRadius:99}}/></div>
                        </div>
                        <div style={{textAlign:"right"}}><div style={{fontSize:13,fontWeight:700,color:course.locked?cs.muted:course.color}}>{pct}%</div><div style={{fontSize:10,color:cs.muted}}>{done}/{course.sessions.length}</div></div>
                        <button onClick={e=>{e.stopPropagation();setCourseDefs(p=>(p||[]).map(c=>c.id===course.id?{...c,locked:!c.locked}:c));}} style={{background:"transparent",border:`1px solid ${cs.border}`,borderRadius:8,color:cs.muted,padding:"4px 8px",fontSize:11,cursor:"pointer"}} title={course.locked?"Unlock":"Lock"}>{course.locked?"🔓":"🔒"}</button>
                        {editingCourseId===course.id?(
                          <>
                            <button onClick={e=>{e.stopPropagation();commitCourseRename();}} style={{background:accent,border:"none",borderRadius:8,color:"#fff",padding:"4px 8px",fontSize:11,cursor:"pointer"}} title="Save">Save</button>
                            <button onClick={e=>{e.stopPropagation();cancelCourseRename();}} style={{background:"transparent",border:`1px solid ${cs.border}`,borderRadius:8,color:cs.muted,padding:"4px 8px",fontSize:11,cursor:"pointer"}} title="Cancel">Cancel</button>
                          </>
                        ):(
                          <button onClick={e=>{e.stopPropagation();startCourseRename(course.id,course.name);}} style={{background:"transparent",border:`1px solid ${cs.border}`,borderRadius:8,color:cs.muted,padding:"4px 8px",fontSize:11,cursor:"pointer"}} title="Edit">✏️</button>
                        )}
                        <button onClick={e=>{e.stopPropagation();deleteCourse(course.id);}} style={{background:"#7f1d1d22",border:"1px solid #7f1d1d",borderRadius:8,color:"#ef4444",padding:"4px 8px",fontSize:11,cursor:"pointer"}} title="Delete">🗑️</button>
                        {!course.locked&&<span style={{color:cs.muted,fontSize:10}}>{isExp?"▲":"▼"}</span>}
                      </div>
                      {isExp&&!course.locked&&(
                        <div style={{borderTop:`1px solid ${cs.border}`}}>
                          {course.sessions.map((sess,si)=>{
                            const sD=isDoneS(course.id,si),isCurS=(progress[course.id]||0)===si;
                            const sk=`${course.id}_${si}`,sd=subProg[sk]||0,isExpS=expS===`${course.id}_${si}`;
                            const leaves=flattenSubtasks(sess.subs);
                            const isEditingSession=editingSessionRef?.cid===course.id&&editingSessionRef?.sessionIndex===si;
                            return(
                              <div key={si} style={{borderBottom:`1px solid ${cs.bg}`}}>
                                <div onClick={()=>setExpS(isExpS?null:`${course.id}_${si}`)} style={{display:"flex",alignItems:"center",gap:9,padding:"10px 15px",cursor:"pointer",background:isCurS?`${course.color}09`:"transparent"}}>
                                  <div style={{width:21,height:21,borderRadius:"50%",flexShrink:0,fontSize:9,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center",background:sD?course.color:isCurS?`${course.color}33`:cs.border,color:sD?"#fff":isCurS?course.color:cs.muted}}>{sD?"✓":si+1}</div>
                                  <div style={{flex:1}}>
                                    {isEditingSession?(
                                      <input
                                        value={editingSessionName}
                                        onChange={e=>setEditingSessionName(e.target.value)}
                                        onClick={e=>e.stopPropagation()}
                                        onKeyDown={e=>{if(e.key==="Enter")commitSessionRename();if(e.key==="Escape")cancelSessionRename();}}
                                        style={{width:"100%",background:cs.surface,border:`1px solid ${accent}`,borderRadius:7,padding:"4px 7px",color:cs.text,fontSize:12,outline:"none"}}
                                      />
                                    ):(
                                      <div style={{fontSize:13,color:sD?cs.muted:isCurS?cs.text:cs.muted,textDecoration:sD?"line-through":"none"}}>{sess.name}</div>
                                    )}
                                  </div>
                                  {isEditingSession?(
                                    <>
                                      <button onClick={e=>{e.stopPropagation();commitSessionRename();}} style={{background:accent,border:"none",borderRadius:7,color:"#fff",padding:"3px 7px",fontSize:10,cursor:"pointer"}}>Save</button>
                                      <button onClick={e=>{e.stopPropagation();cancelSessionRename();}} style={{background:"transparent",border:`1px solid ${cs.border}`,borderRadius:7,color:cs.muted,padding:"3px 7px",fontSize:10,cursor:"pointer"}}>Cancel</button>
                                    </>
                                  ):(
                                    <button onClick={e=>{e.stopPropagation();startSessionRename(course.id,si,sess.name);}} style={{background:"transparent",border:`1px solid ${cs.border}`,borderRadius:7,color:cs.muted,padding:"3px 7px",fontSize:10,cursor:"pointer"}}>✏️</button>
                                  )}
                                  <span style={{color:cs.muted,fontSize:9}}>{isExpS?"▲":"▼"}</span>
                                </div>
                                {isExpS&&(
                                  <div style={{padding:"6px 15px 10px 46px",fontSize:11,color:cs.muted}}>
                                    <div style={{marginBottom:6}}>{leaves.length} sub tasks</div>
                                    <div style={{display:"flex",flexDirection:"column",gap:4}}>
                                      {leaves.map((sub,xi)=>{
                                        const isEditingSub=editingSubtaskRef?.cid===course.id&&editingSubtaskRef?.sessionIndex===si&&editingSubtaskRef?.leafIndex===xi;
                                        return(
                                          <div key={xi} style={{display:"flex",alignItems:"center",gap:6,paddingLeft:sub.depth*12}}>
                                            {isEditingSub?(
                                              <input
                                                value={editingSubtaskName}
                                                onChange={e=>setEditingSubtaskName(e.target.value)}
                                                onClick={e=>e.stopPropagation()}
                                                onKeyDown={e=>{if(e.key==="Enter")commitSubtaskRename();if(e.key==="Escape")cancelSubtaskRename();}}
                                                style={{flex:1,background:cs.surface,border:`1px solid ${accent}`,borderRadius:6,padding:"3px 6px",color:cs.text,fontSize:11,outline:"none"}}
                                              />
                                            ):(
                                              <span style={{fontSize:11,color:cs.text}}>{sub.title}</span>
                                            )}
                                            {isEditingSub?(
                                              <>
                                                <button onClick={e=>{e.stopPropagation();commitSubtaskRename();}} style={{fontSize:9,background:accent,border:"none",color:"#fff",padding:"2px 6px",borderRadius:99,cursor:"pointer"}}>Save</button>
                                                <button onClick={e=>{e.stopPropagation();cancelSubtaskRename();}} style={{fontSize:9,background:"transparent",border:`1px solid ${cs.border}`,color:cs.muted,padding:"2px 6px",borderRadius:99,cursor:"pointer"}}>Cancel</button>
                                              </>
                                            ):(
                                              <button onClick={e=>{e.stopPropagation();startSubtaskRename(course.id,si,xi,sub.title);}} style={{fontSize:9,background:"transparent",border:`1px solid ${cs.border}`,color:cs.muted,padding:"2px 6px",borderRadius:99,cursor:"pointer"}}>✏️</button>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </>
            )}

            {currentFolderPage && currentFolderPage.id!=="habits" && currentFolderPage.id!=="courses" && (
              <div style={{background:cs.card,border:`1px solid ${cs.border}`,borderRadius:12,padding:12}}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,marginBottom:8,flexWrap:"wrap"}}>
                  {editingPageId===currentFolderPage.id?(
                    <div style={{display:"flex",alignItems:"center",gap:6,flexWrap:"wrap"}}>
                      <input
                        value={editingPageName}
                        onChange={e=>setEditingPageName(e.target.value)}
                        onKeyDown={e=>e.key==="Enter"&&commitRenameFolderPage()}
                        placeholder={settings.lang==="ar"?"اسم الصفحة":"Page name"}
                        style={{background:cs.surface,border:`1px solid ${cs.border}`,borderRadius:8,padding:"6px 8px",color:cs.text,fontSize:12,outline:"none",minWidth:160}}
                      />
                      <button onClick={commitRenameFolderPage} style={{background:accent,border:"none",borderRadius:8,color:"#fff",padding:"6px 10px",cursor:"pointer",fontWeight:700,fontSize:11}}>Save</button>
                      <button onClick={cancelRenameFolderPage} style={{background:"transparent",border:`1px solid ${cs.border}`,borderRadius:8,color:cs.muted,padding:"6px 10px",cursor:"pointer",fontWeight:700,fontSize:11}}>Cancel</button>
                    </div>
                  ):(
                    <div style={{fontSize:13,fontWeight:700}}>{currentFolderPage.name}</div>
                  )}
                  {editingPageId!==currentFolderPage.id&&(
                    <div style={{display:"flex",alignItems:"center",gap:6}}>
                      <button onClick={()=>beginRenameFolderPage(currentFolderPage)} style={{background:"transparent",border:`1px solid ${cs.border}`,borderRadius:8,color:cs.muted,padding:"5px 9px",fontSize:11,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}} title="Rename page">✏️</button>
                      <button onClick={()=>deleteFolderCustomPage(currentFolderPage.id)} style={{background:"linear-gradient(180deg,#ef444422,#ef444412)",border:"1px solid #ef444455",borderRadius:8,color:"#ef4444",padding:"5px 9px",fontSize:11,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 2px 10px #ef444422"}} title="Delete page"><TrashIcon size={12} color="#ef4444"/></button>
                    </div>
                  )}
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr auto",gap:6,marginBottom:10}}>
                  <input value={folderPageItemInput} onChange={e=>setFolderPageItemInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addFolderPageItem()} placeholder={settings.lang==="ar"?"أضف عنصرا":"Add item"} style={{background:cs.surface,border:`1px solid ${cs.border}`,borderRadius:8,padding:"8px 9px",color:cs.text,outline:"none"}}/>
                  <button onClick={addFolderPageItem} style={{background:accent,border:"none",borderRadius:8,color:"#fff",padding:"0 12px",cursor:"pointer",fontWeight:700}}>Add</button>
                </div>
                <div style={{display:"flex",flexDirection:"column",gap:6}}>
                  {!folderPageList.length&&<div style={{fontSize:11,color:cs.muted}}>{settings.lang==="ar"?"الصفحة فارغة":"This page is empty"}</div>}
                  {folderPageList.map(item=>(
                    <div key={item.id} style={{display:"flex",alignItems:"center",gap:8,background:cs.surface,border:`1px solid ${cs.border}`,borderRadius:8,padding:"7px 9px"}}>
                      <div style={{flex:1,fontSize:12}}>{item.text}</div>
                      <button onClick={()=>deleteFolderPageItem(item.id)} style={{background:"linear-gradient(180deg,#ef444422,#ef444412)",border:"1px solid #ef444455",color:"#ef4444",borderRadius:7,padding:"3px 7px",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 2px 10px #ef444422"}} title="Delete"><TrashIcon size={11} color="#ef4444"/></button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* GRAPH */}
        {tab==="graph"&&(
          <>
            <div style={{background:cs.card,border:`1px solid ${cs.border}`,borderRadius:12,padding:"10px 12px",marginBottom:10}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,flexWrap:"wrap",marginBottom:8}}>
                <div style={{fontSize:12,color:cs.muted}}>{settings.lang==="ar"?"تحكم كامل في عرض الجراف":"Professional graph controls"}</div>
                <div style={{fontSize:11,color:cs.muted}}>{settings.lang==="ar"?"بدون تداخل خطوط":"No line overlaps"}</div>
              </div>
              <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
                {[
                  {key:"showHabits",label:settings.lang==="ar"?"عرض العادات":"Show habits"},
                  {key:"showCourses",label:settings.lang==="ar"?"عرض الكورسات":"Show courses"},
                  {key:"showTaskStages",label:settings.lang==="ar"?"مراحل المهام":"Task stages"},
                  {key:"showCompletionPanel",label:settings.lang==="ar"?"ملخص الإنجاز":"Completion panel"},
                ].map(opt=>(
                  <button key={opt.key} onClick={()=>setGraphSettings(p=>({...p,[opt.key]:!({...GRAPH_SETTINGS_DEFAULT,...(p||{})}[opt.key])}))} style={{padding:"6px 10px",borderRadius:999,border:`1px solid ${graphPrefs[opt.key]?accent:cs.border}`,background:graphPrefs[opt.key]?accent+"22":"transparent",color:graphPrefs[opt.key]?accent:cs.muted,cursor:"pointer",fontSize:11,fontWeight:700}}>{opt.label}</button>
                ))}
              </div>
            </div>
            <GraphView
              progress={progress}
              icons={icons}
              bg={cs}
              accent={accent}
              iconMode={iconMode}
              courses={visibleCoursesForFolder}
              habits={visibleHabitsForFolder}
              todayHabits={todayH}
              tasks={selectedFolderTasks}
              graphSettings={graphSettings}
              t={t}
              isRTL={isRTL}
              coursesLabel={settings.lang==="ar"?(coreFolderPages?.courses?.nameAr||"الكورسات"):(coreFolderPages?.courses?.nameEn||"Courses")}
              habitsLabel={settings.lang==="ar"?(coreFolderPages?.habits?.nameAr||"العادات"):(coreFolderPages?.habits?.nameEn||"Habits")}
            />
            <div style={{marginTop:12,display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(120px,1fr))",gap:7}}>
              {[{l:"Hub",c:"#fff"},{l:"Category",c:"#8b5cf6"},{l:"Course",c:accent},{l:"Session",c:"#f59e0b"},{l:"Locked",c:cs.muted}].map(x=>(
                <div key={x.l} style={{display:"flex",alignItems:"center",gap:7,background:cs.card,borderRadius:9,padding:"7px 11px",border:`1px solid ${cs.border}`}}>
                  <div style={{width:9,height:9,borderRadius:"50%",background:x.c,flexShrink:0,boxShadow:`0 0 4px ${x.c}`}}/>
                  <span style={{fontSize:11,color:cs.muted}}>{x.l}</span>
                </div>
              ))}
            </div>
          </>
        )}

        {/* NOTES */}
        {tab==="notes"&&<Notes notes={notes} setNotes={setNotes} t={t} bg={cs} accent={accent}/>}

        {/* STATS */}
        {tab==="stats"&&(
          <>
            <div style={{background:cs.card,border:`1px solid ${cs.border}`,borderRadius:14,padding:"14px",marginBottom:11}}>
              <div style={{fontWeight:700,fontSize:14,marginBottom:11,color:accent}}>{t.courseProgress}</div>
              {COURSES.map(c=>{const d=progress[c.id]||0,p=Math.round(d/c.sessions.length*100);return(
                <div key={c.id} style={{marginBottom:9}}>
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
                    <span style={{fontSize:12,color:c.locked?cs.muted:cs.text}}>{getCourseIcon(c.iconKey)} {c.name}{c.locked&&" 🔒"}</span>
                    <span style={{fontSize:12,fontWeight:700,color:c.locked?cs.muted:c.color}}>{d}/{c.sessions.length}</span>
                  </div>
                  <div style={{height:5,background:cs.border,borderRadius:99,overflow:"hidden"}}>
                    <div style={{height:"100%",width:`${p}%`,background:c.locked?cs.muted:c.color,borderRadius:99,transition:"width 0.5s",boxShadow:p>0?`0 0 6px ${c.color}44`:"none"}}/>
                  </div>
                </div>
              );})}
            </div>
            <div style={{background:cs.card,border:`1px solid ${cs.border}`,borderRadius:14,padding:"14px",marginBottom:11}}>
              <div style={{fontWeight:700,fontSize:14,marginBottom:12,color:accent}}>{t.lastDays}</div>
              <div style={{display:"flex",gap:5,alignItems:"flex-end",height:80}}>
                {last7.map((d,i)=>(
                  <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
                    <div style={{width:"100%",background:d.pct>0?accent:cs.border,borderRadius:4,height:`${Math.max(d.pct,5)}%`,minHeight:4,transition:"height 0.5s",opacity:d.pct>0?0.5+d.pct/200:0.3,boxShadow:d.pct>0?`0 0 8px ${accent}44`:"none"}}/>
                    <div style={{fontSize:9,color:cs.muted}}>{d.label}</div>
                  </div>
                ))}
              </div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:9,marginBottom:12}}>
              {[{l:t.sessionsDone,v:donS,c:accent,e:icons.tab_courses},{l:t.remaining,v:totS-donS,c:"#f59e0b",e:icons.remaining||"📋"},{l:t.recoveryDays,v:recDays,c:"#ef4444",e:icons.recovery},{l:t.notesCreated,v:(notes||[]).length,c:"#8b5cf6",e:icons.tab_notes}].map(x=>(
                <div key={x.l} style={{background:cs.card,border:`1px solid ${cs.border}`,borderRadius:12,padding:"14px",textAlign:"center",boxShadow:`0 0 20px ${x.c}11`}}>
                  <div style={{fontSize:22}}>{x.e}</div>
                  <div style={{fontSize:24,fontWeight:800,color:x.c,margin:"4px 0",textShadow:`0 0 10px ${x.c}44`}}>{x.v}</div>
                  <div style={{fontSize:11,color:cs.muted}}>{x.l}</div>
                </div>
              ))}
            </div>
            {/* Export/Import */}
            <div style={{background:cs.card,border:`1px solid ${cs.border}`,borderRadius:14,padding:"16px"}}>
              <div style={{fontWeight:700,fontSize:14,marginBottom:4}}>{t.syncTitle}</div>
              <div style={{fontSize:11,color:cs.muted,marginBottom:12}}>{isDemoMode ? "Running locally. Add Firebase .env to enable Google login + cloud sync." : t.syncDesc}</div>
              <div style={{fontSize:11,color:cloudSync.status==="error"?"#fca5a5":cs.muted,marginBottom:10}}>
                Status: {isDemoMode ? "local-only" : cloudSync.status}
                {!isDemoMode && cloudSync.lastSync && ` · Last sync: ${new Date(cloudSync.lastSync).toLocaleTimeString()}`}
                {!isDemoMode && cloudSync.error && ` · ${cloudSync.error}`}
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:9}}>
                <button onClick={()=>{const b=new Blob([JSON.stringify({progress,subProg,habits,habHist,notes,settings,icons,iconLibrary,courseDefs,habitDefs,folders,tasks,graphSettings},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=`mylife_${TODAY}.json`;a.click();}} style={{background:accent+"22",border:`1px solid ${accent}`,borderRadius:10,color:accent,padding:"11px",fontSize:13,fontWeight:600,cursor:"pointer"}}>📤 {t.exportBackup}</button>
                <label style={{background:"#10b98122",border:"1px solid #10b981",borderRadius:10,color:"#10b981",padding:"11px",fontSize:13,fontWeight:600,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>
                  📥 {t.importBackup}
                  <input type="file" accept=".json" onChange={e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=ev=>{try{const d=JSON.parse(ev.target.result);if(d.progress)setProgress(d.progress);if(d.subProg)setSubProg(d.subProg);if(d.habits)setHabits(d.habits);if(d.habHist)setHabHist(d.habHist);if(d.notes)setNotes(d.notes);if(d.settings)setSettings(d.settings);if(d.icons)setIcons(d.icons);if(d.iconLibrary)setIconLibrary(d.iconLibrary);if(d.courseDefs)setCourseDefs(d.courseDefs);if(d.habitDefs)setHabitDefs(d.habitDefs);if(d.folders)setFolders(d.folders);if(d.tasks)setTasks(d.tasks);if(d.graphSettings)setGraphSettings(d.graphSettings);}catch{}};r.readAsText(f);}} style={{display:"none"}}/>
                </label>
              </div>
            </div>
          </>
        )}

        {/* SETTINGS */}
        {tab==="settings"&&<SettingsPanel settings={settings} setSettings={setSettings} icons={icons} setIcons={setIcons} iconLibrary={iconLibrary} setIconLibrary={setIconLibrary} courses={COURSES} habits={HABITS} folders={folders} onAddFolder={addFolder} onRenameFolder={renameFolder} onDeleteFolder={deleteFolder} graphSettings={graphSettings} setGraphSettings={setGraphSettings} t={t} bg={cs} accent={accent} user={user} configured={configured} authError={authError} onSignIn={signIn} onLogout={logout} cloudSync={cloudSync} isDemoMode={isDemoMode}/>}

        {activeHabitEditor&&(
          <div onClick={closeHabitEditor} style={{position:"fixed",inset:0,background:"#0009",zIndex:190,display:"flex",alignItems:"center",justifyContent:"center",padding:14}}>
            <div onClick={e=>e.stopPropagation()} style={{width:"min(560px,100%)",background:cs.card,border:`1px solid ${cs.border}`,borderRadius:16,padding:14,boxShadow:"0 20px 50px #0008"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
                <div style={{fontSize:15,fontWeight:800}}>{settings.lang==="ar"?"تحرير العادة":"Edit Habit"}</div>
                <button onClick={closeHabitEditor} style={{width:30,height:30,borderRadius:8,border:`1px solid ${cs.border}`,background:cs.surface,color:cs.muted,cursor:"pointer"}}>×</button>
              </div>

              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:8,marginBottom:10}}>
                <div style={{background:cs.surface,border:`1px solid ${cs.border}`,borderRadius:10,padding:"8px 10px"}}>
                  <div style={{fontSize:10,color:cs.muted}}>{settings.lang==="ar"?"الاستمرارية":"Streak"}</div>
                  <div style={{fontSize:17,fontWeight:800,color:habitEditorDraft.color||accent}}>{streakFn(activeHabitEditor.id)} {settings.lang==="ar"?"يوم":"days"}</div>
                </div>
                <div style={{background:cs.surface,border:`1px solid ${cs.border}`,borderRadius:10,padding:"8px 10px"}}>
                  <div style={{fontSize:10,color:cs.muted}}>{settings.lang==="ar"?"هذا الأسبوع":"This week"}</div>
                  <div style={{fontSize:17,fontWeight:800,color:habitEditorDraft.color||accent}}>{activeHabitWeekDone}/{Math.max(1,Math.min(7,Number(habitEditorDraft.targetDays)||7))}</div>
                </div>
              </div>

              <div style={{display:"grid",gridTemplateColumns:"1fr",gap:10}}>
                <label style={{fontSize:11,color:cs.muted}}>
                  {settings.lang==="ar"?"اسم العادة":"Habit name"}
                  <input
                    value={habitEditorDraft.name}
                    onChange={e=>setHabitEditorDraft(p=>({...p,name:e.target.value}))}
                    onKeyDown={e=>e.key==="Enter"&&saveHabitEditor()}
                    style={{width:"100%",marginTop:5,background:cs.surface,border:`1px solid ${cs.border}`,borderRadius:9,padding:"8px 10px",color:cs.text,outline:"none"}}
                  />
                </label>

                <label style={{fontSize:11,color:cs.muted}}>
                  {settings.lang==="ar"?"هدف الأيام أسبوعيًا":"Target days per week"}: {Math.max(1,Math.min(7,Number(habitEditorDraft.targetDays)||7))}
                  <input
                    type="range"
                    min="1"
                    max="7"
                    value={Math.max(1,Math.min(7,Number(habitEditorDraft.targetDays)||7))}
                    onChange={e=>setHabitEditorDraft(p=>({...p,targetDays:Number(e.target.value)}))}
                    style={{width:"100%",marginTop:6}}
                  />
                </label>

                <div>
                  <div style={{fontSize:11,color:cs.muted,marginBottom:6}}>{settings.lang==="ar"?"اللون":"Color"}</div>
                  <div style={{display:"flex",flexWrap:"wrap",gap:7}}>
                    {ACCENTS.map(a=>(
                      <button key={a.id} onClick={()=>setHabitEditorDraft(p=>({...p,color:a.color}))} style={{width:24,height:24,borderRadius:"50%",border:`2px solid ${(habitEditorDraft.color||"")===a.color?"#fff":"transparent"}`,boxShadow:(habitEditorDraft.color||"")===a.color?`0 0 0 2px ${a.color}`:"none",background:a.color,cursor:"pointer"}} title={settings.lang==="ar"?a.nameAr:a.name}/>
                    ))}
                  </div>
                </div>

                <div>
                  <div style={{fontSize:11,color:cs.muted,marginBottom:6}}>{settings.lang==="ar"?"الأيقونة":"Icon"}</div>
                  <div style={{display:"flex",gap:7,flexWrap:"wrap",maxHeight:110,overflow:"auto",padding:2}}>
                    {(iconLibrary||[]).slice(0,48).map((ic,idx)=>(
                      <button key={`${ic}_${idx}`} onClick={()=>setHabitEditorDraft(p=>({...p,iconKey:ic}))} style={{fontSize:18,background:habitEditorDraft.iconKey===ic?accent+"22":cs.surface,border:`1px solid ${habitEditorDraft.iconKey===ic?accent:cs.border}`,borderRadius:8,padding:"4px 7px",cursor:"pointer"}}>{ic}</button>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginTop:12}}>
                <button onClick={saveHabitEditor} style={{background:accent,border:"none",borderRadius:10,color:"#fff",padding:"9px 10px",fontWeight:700,cursor:"pointer"}}>{settings.lang==="ar"?"حفظ":"Save"}</button>
                <button onClick={closeHabitEditor} style={{background:cs.surface,border:`1px solid ${cs.border}`,borderRadius:10,color:cs.muted,padding:"9px 10px",fontWeight:700,cursor:"pointer"}}>{settings.lang==="ar"?"إلغاء":"Cancel"}</button>
                <button onClick={()=>{deleteHabit(activeHabitEditor.id);closeHabitEditor();}} style={{background:"#7f1d1d22",border:"1px solid #7f1d1d",borderRadius:10,color:"#ef4444",padding:"9px 10px",fontWeight:700,cursor:"pointer"}}>{settings.lang==="ar"?"حذف":"Delete"}</button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM NAV */}
      <div style={{position:"fixed",bottom:0,left:0,right:0,background:cs.navBg,borderTop:`1px solid ${cs.border}`,display:"flex",zIndex:100,backdropFilter:"blur(12px)"}}>
        {TABS.map(tb=>(
          <button key={tb.id} onClick={()=>setTab(tb.id)} style={{flex:1,padding:"9px 0 7px",background:"none",border:"none",cursor:"pointer",color:tab===tb.id?accent:cs.muted,borderTop:tab===tb.id?`2px solid ${accent}`:"2px solid transparent",transition:"all 0.2s"}}>
            <div style={{fontSize:16,display:"flex",alignItems:"center",justifyContent:"center",filter:tab===tb.id?`drop-shadow(0 0 4px ${accent})`:"none"}}>{(settings.iconStyle||"modern")==="modern"?<TabIcon id={tb.id} size={17}/>:icons[tb.ik]}</div>
            <div style={{fontSize:9,fontWeight:tab===tb.id?700:400,marginTop:1}}>{tb.label}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
