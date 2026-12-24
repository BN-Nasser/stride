import React from "react";
import { TabIcon, LucideIcon } from "../icons/Icons";

// One labelled bottom navigation for desktop (64px). The user's lists stay
// in their own resizable panel; account, sync status, notifications and
// About sit at the two ends of this same bar. Inside Settings the bar is
// hidden and the settings tab rail takes over, with its back/home button.
export const BottomBar = React.memo(({
  isMobile, cs, setSettingsPreferredTab, setTab,
  setSidebarSelection, settings, tab, userPhoto, profileName, accent,
  icons, unreadNotices, notificationCenterOpen, setNotificationCenterOpen,
  cloudSync, isDirty, manualSync, signedIn = true,
}) => {
  const [aboutOpen, setAboutOpen] = React.useState(false);
  const [appVersion, setAppVersion] = React.useState("desktop");
  const navRefs = React.useRef([]);
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const v = await window?.strideDesktop?.getVersion?.();
        if (!cancelled && typeof v === "string" && v.trim()) setAppVersion(v.trim());
      } catch { /* keep fallback */ }
    })();
    return () => { cancelled = true; };
  }, []);
  if (isMobile) return null;
  const ar = settings?.lang === "ar";
  const go = (id) => { setSidebarSelection({ type: null, id: null }); setTab(id); };
  const items = [
    { id: "today", label: ar ? "اليوم" : "Today" },
    { id: "tasks", label: ar ? "المهام" : "Tasks" },
    { id: "habits", label: ar ? "العادات" : "Habits" },
    { id: "pomodoro", label: ar ? "التركيز" : "Focus" },
    { id: "notes", label: ar ? "الملاحظات" : "Notes" },
    { id: "more", label: ar ? "المزيد" : "More" },
    { id: "settings", label: ar ? "الإعدادات" : "Settings" },
  ];
  const moreActive = ["more", "courses", "stats", "graph", "calendar", "matrix"].includes(tab);
  const isSyncing = signedIn && cloudSync?.status === "saving";
  const sync = !signedIn
    ? { icon: "cloud-off", text: ar ? "محلي على هذا الجهاز" : "Local on this device", color: cs.muted, hint: ar ? "سجّل الدخول من الإعدادات > الحساب للمزامنة" : "Sign in under Settings > Account to sync" }
    : cloudSync?.status === "conflict"
      ? { text: ar ? "المزامنة متوقفة: اختر نسخة" : "Sync paused: choose a copy", color: "#d97706", hint: cloudSync?.error || "" }
      : cloudSync?.status === "error"
        ? { text: ar ? "لم تتم المزامنة" : "Not synced", color: "#dc2626", hint: cloudSync?.error || (ar ? "بياناتك محفوظة على هذا الجهاز" : "Your data is safe on this device") }
        : isSyncing
          ? { icon: "refresh-cw", text: ar ? "جارٍ المزامنة…" : "Syncing…", color: accent, hint: "" }
          : isDirty
            ? { icon: "cloud-upload", text: ar ? "تغييرات لم تُزامَن بعد" : "Changes not synced yet", color: "#d97706", hint: ar ? "اضغط للمزامنة الآن" : "Click to sync now" }
            : cloudSync?.status === "synced"
              ? { icon: "cloud-check", text: ar ? "متزامن" : "Synced", color: "#16a34a", hint: "" }
              : { icon: "cloud", text: ar ? "المزامنة جاهزة" : "Sync ready", color: cs.muted, hint: "" };
  const cell = (active) => ({
    display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2,
    width: 118, maxWidth: "13vw", height: 52, padding: "4px 6px", borderRadius: 10, border: "none",
    background: active ? accent + "1c" : "transparent",
    color: active ? accent : cs.muted, cursor: "pointer",
    fontSize: 12.5, fontWeight: active ? 700 : 500, fontFamily: "inherit", lineHeight: 1.15,
  });
  const onNavKeyDown = (e, index) => {
    const last = items.length - 1;
    let next = null;
    if (e.key === "Home") next = 0;
    else if (e.key === "End") next = last;
    else if (e.key === "ArrowRight") next = ar ? index - 1 : index + 1;
    else if (e.key === "ArrowLeft") next = ar ? index + 1 : index - 1;
    if (next === null) return;
    e.preventDefault();
    navRefs.current[Math.max(0, Math.min(last, next))]?.focus();
  };
  return (
    <nav data-testid="bottom-bar" aria-label={ar ? "التنقل الرئيسي" : "Main navigation"} style={{ position: "fixed", left: 0, right: 0, bottom: 0, height: 64, background: cs.surface, borderTop: `1px solid ${cs.border}`, zIndex: 145, display: "flex", alignItems: "center", padding: "6px 12px", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, flexShrink: 1 }}>
        <button type="button" className="bottom-bar-btn" onClick={() => { setSettingsPreferredTab("account"); go("settings"); }} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", borderRadius: 10, border: "none", background: "transparent", color: cs.text, cursor: "pointer", fontFamily: "inherit", minWidth: 0 }}>
          {userPhoto
            ? <img src={userPhoto} alt="" style={{ width: 28, height: 28, borderRadius: 8, objectFit: "cover", flexShrink: 0 }} />
            : <span style={{ width: 28, height: 28, borderRadius: 8, background: accent, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 800, flexShrink: 0 }}>{(profileName || "S").slice(0, 1).toUpperCase()}</span>}
          <span style={{ minWidth: 0, maxWidth: 130, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: 700, fontSize: 13.5 }}>{profileName || "Stride"}</span>
        </button>
        <button type="button" className="bottom-bar-btn" data-testid="sync-status" title={sync.hint || sync.text} aria-label={sync.text}
          onClick={() => { if (!signedIn) { setSettingsPreferredTab("account"); go("settings"); } else if (isDirty && !isSyncing) manualSync?.(); }}
          style={{ display: "flex", alignItems: "center", gap: 7, padding: "6px 9px", borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.card || "transparent", color: sync.color, cursor: (!signedIn || (isDirty && !isSyncing)) ? "pointer" : "default", fontSize: 12, fontWeight: 700, fontFamily: "inherit", whiteSpace: "nowrap" }}>
          <LucideIcon name={sync.icon || "cloud"} size={15} color={sync.color} style={isSyncing ? { animation: "spinSync 1.1s linear infinite", flexShrink: 0 } : { flexShrink: 0 }} />
          <span>{sync.text}</span>
        </button>
      </div>
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 2, minWidth: 0 }}>
        {items.map((item, index) => {
          const active = item.id === "more" ? moreActive : tab === item.id || (item.id === "tasks" && tab === "folder");
          return (
            <button key={item.id} type="button" className="bottom-bar-btn" ref={(el) => { navRefs.current[index] = el; }}
              aria-current={active ? "page" : undefined} onClick={() => go(item.id)} onKeyDown={(e) => onNavKeyDown(e, index)} style={cell(active)}>
              <TabIcon id={item.id} size={20} icons={icons} strokeWidth={2} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 2, flexShrink: 0 }}>
        <button type="button" className="bottom-bar-btn" aria-pressed={Boolean(notificationCenterOpen)} onClick={() => setNotificationCenterOpen((v) => !v)} style={{ ...cell(Boolean(notificationCenterOpen)), width: 92, position: "relative" }}>
          <LucideIcon icon="bell" size={20} strokeWidth={2} />
          <span>{ar ? "الإشعارات" : "Notifications"}</span>
          {unreadNotices > 0 && <span style={{ position: "absolute", top: 3, insetInlineEnd: 14, fontSize: 11, fontWeight: 800, color: "#dc2626" }}>{Math.min(unreadNotices, 99)}</span>}
        </button>
        <button type="button" className="bottom-bar-btn" onClick={() => setAboutOpen(true)} style={{ ...cell(aboutOpen), width: 92 }}>
          <LucideIcon icon="info" size={20} strokeWidth={2} />
          <span>{ar ? "حول Stride" : "About Stride"}</span>
        </button>
      </div>
      {aboutOpen && (
        <div onClick={() => setAboutOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 280, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div role="dialog" aria-label={ar ? "حول Stride" : "About Stride"} onClick={(e) => e.stopPropagation()} style={{ width: "min(380px, calc(100vw - 40px))", background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 12, padding: "24px 22px 18px", color: cs.text, textAlign: "center" }}>
            <img src="/icon.svg" alt="" style={{ width: 56, height: 56, objectFit: "contain" }} />
            <div style={{ fontSize: 24, fontWeight: 800, marginTop: 8 }}>Stride</div>
            <div style={{ color: cs.muted, fontSize: 13, marginTop: 2 }}>{ar ? "الإصدار" : "Version"} {appVersion}</div>
            <p style={{ color: cs.muted, fontSize: 13, lineHeight: 1.65, margin: "14px 0 4px" }}>
              {ar ? "Mohamed Nasser — مهندس ميكاترونكس يركز على الذكاء الاصطناعي والرؤية الحاسوبية والأنظمة الذاتية."
                  : "Mohamed Nasser — Mechatronics Engineer focused on AI, Computer Vision, and Autonomous Systems."}
            </p>
            <div style={{ fontSize: 13, marginTop: 8 }}>
              <a href="https://mo-nasser9.github.io/" target="_blank" rel="noreferrer" style={{ color: accent, textDecoration: "none", fontWeight: 700 }}>mo-nasser9.github.io</a>
            </div>
            <button type="button" onClick={() => setAboutOpen(false)} style={{ marginTop: 18, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.text, borderRadius: 8, padding: "8px 18px", cursor: "pointer", fontSize: 13, fontWeight: 700, fontFamily: "inherit" }}>
              {ar ? "إغلاق" : "Close"}
            </button>
          </div>
        </div>
      )}
    </nav>
  );
});
