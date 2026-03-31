import React from "react";

export function AppHeader({
  isMobile, sideNavPosition, cs, setMobileDrawerOpen, settings,
  tasksToday, ovPct, t, cloudSync, syncIcon, isDemoMode, logout,
  appIconBtnBase, accent
}) {
  return (
    <div style={{ background: "var(--header-bg)", padding: isMobile ? "12px 16px 0" : "32px 14px 0", borderBottom: `1px solid ${cs.border}22`, backdropFilter: "var(--bg-blur)", WebkitBackdropFilter: "var(--bg-blur)", transition: "background 0.3s", [!isMobile ? (sideNavPosition === "right" ? "paddingRight" : "paddingLeft") : "paddingLeft"]: !isMobile ? 62 : undefined }}>
      <div style={{ maxWidth: "100%", margin: "0 auto", paddingInline: isMobile ? 0 : 8 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            {isMobile && (
              <button onClick={() => setMobileDrawerOpen(true)} style={{ background: "transparent", border: "none", color: cs.text, padding: "4px 0", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="18" x2="21" y2="18" /></svg>
              </button>
            )}
            <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
              <span style={{ fontSize: 17, fontWeight: 700, letterSpacing: "-0.01em", whiteSpace: "nowrap" }}>{new Date().toLocaleDateString(settings.lang === "ar" ? "ar-EG" : "en-US", { weekday: "short", month: "short", day: "numeric" })}</span>
              <span style={{ fontSize: 13, color: cs.muted, fontWeight: 500 }}>{tasksToday} {t.tasks} · {ovPct}% {t.progress}</span>
            </div>
          </div>
          
          <div style={{ flex: 1, minWidth: 100, maxWidth: 300, height: 4, background: cs.border + "44", borderRadius: 99, overflow: "hidden", marginLeft: isMobile ? 0 : 20 }}>
            <div style={{ height: "100%", width: `${ovPct}%`, background: `linear-gradient(90deg,${accent},${accent}88)`, borderRadius: 99, transition: "width 0.6s" }} />
          </div>
        </div>
      </div>
    </div>
  );
}
