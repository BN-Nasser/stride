import React from "react";

export function Header({
  isMobile, sideNavPosition, tab, cs, accent, settings,
  mobileDrawerOpen, setMobileDrawerOpen,
  tasksToday, ovPct, cloudSync, syncIcon, isDemoMode, isDirty, logout, t, appIconBtnBase
}) {
  return (
    <div style={{ background: "var(--header-bg)", padding: isMobile ? "16px 20px 12px" : "10px 14px 8px", borderBottom: `1px solid ${cs.border}22`, position: "sticky", top: 0, zIndex: 130, backdropFilter: "var(--bg-blur)", WebkitBackdropFilter: "var(--bg-blur)", transition: "background 0.3s", [!isMobile ? (sideNavPosition === "right" ? "paddingRight" : "paddingLeft") : "paddingLeft"]: !isMobile ? 62 : undefined }}>
      <div style={{ maxWidth: "100%", margin: "0 auto", paddingInline: isMobile ? 0 : 8 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            {isMobile && <button onClick={() => setMobileDrawerOpen(true)} style={{ background: "transparent", border: "none", color: cs.text, padding: "8px 0", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="18" x2="21" y2="18" /></svg></button>}
            <div>
              <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.01em" }}>{new Date().toLocaleDateString(settings.lang === "ar" ? "ar-EG" : "en-US", { weekday: "long", month: "short", day: "numeric" })}</div>
              <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 15, color: cs.muted, marginTop: 3 }}>{tasksToday} {t.tasks} · {ovPct}% {t.progress}</div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cloudSync.status === "error" || cloudSync.status === "conflict" ? "#fca5a5" : cloudSync.status === "synced" ? "#10b981" : isDirty ? "#fbbf24" : cs.muted, display: "flex", alignItems: "center", gap: 6 }}><span style={{ display: "inline-block", animation: cloudSync.status === "saving" ? "spinSync 1.1s linear infinite" : "none" }}>{syncIcon}</span><span>{isDemoMode ? "Local" : cloudSync.status === "conflict" ? "Paused" : cloudSync.status === "error" ? "Error" : isDirty ? "Unsaved" : cloudSync.status === "saving" ? "Syncing" : cloudSync.status === "synced" ? "Synced" : cloudSync.status === "error" ? "Error" : "Ready"}</span></span>
            {!isDemoMode && <button onClick={logout} style={{ ...appIconBtnBase, width: 38, height: 38, fontSize: 16 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg></button>}
          </div>
        </div>
        <div style={{ height: 10, background: cs.border + "44", borderRadius: 99, overflow: "hidden", marginTop: 10 }}>
          <div style={{ height: "100%", width: `${ovPct}%`, background: `linear-gradient(90deg,${accent},${accent}88)`, borderRadius: 99, transition: "width 0.6s" }} />
        </div>
      </div>
    </div>
  );
}
