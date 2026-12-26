import React from "react";

export const MobileDetailsOverlay = ({
  isMobile,
  sidebarSelection,
  setSidebarSelection,
  cs,
  settings,
  renderQuickOrSelectionPanel
}) => {
  if (!isMobile || !sidebarSelection || !sidebarSelection.type) return null;

  return (
    <div className="stride-sheet" style={{ position: "fixed", inset: 0, zIndex: 300, background: cs.bg, display: "flex", flexDirection: "column", animation: "slideUpPopup 0.3s cubic-bezier(0.16, 1, 0.3, 1)" }}>
      <div style={{ padding: "16px 20px", borderBottom: `1px solid ${cs.border}`, display: "flex", alignItems: "center", gap: 16, background: cs.card, position: "sticky", top: 0, zIndex: 10 }}>
        <button onClick={() => setSidebarSelection(null)} style={{ background: "transparent", border: "none", color: cs.text, fontSize: 28, padding: 0, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5" /><path d="M12 19l-7-7 7-7" /></svg>
        </button>
        <div style={{ fontSize: 18, fontWeight: 800, color: cs.text }}>
          {sidebarSelection.type === "task" ? (settings.lang === "ar" ? "تفاصيل المهمة" : "Task Details") :
            sidebarSelection.type === "course" ? (settings.lang === "ar" ? "تفاصيل الكورس" : "Course Details") :
              sidebarSelection.type === "habit" ? (settings.lang === "ar" ? "تفاصيل العادة" : "Habit Details") :
                "Details"}
        </div>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: "16px", background: cs.bg, paddingBottom: 60 }}>
        {renderQuickOrSelectionPanel()}
      </div>
      <style>{`@keyframes slideUpPopup { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }`}</style>
    </div>
  );
};

