import React from "react";

export const NotificationPanel = React.memo(({
  notificationCenterOpen,
  sideNavPosition,
  cs,
  settings,
  setNotificationCenterOpen,
  overdueOpenCount,
  isMobile,
  notificationLog,
  setTab,
  setSidebarSelection,
  accent
}) => {
  if (!notificationCenterOpen) return null;

  return (
    <div style={{ position: "fixed", top: 90, [sideNavPosition === "left" ? "left" : "right"]: 64, width: "min(380px,92vw)", maxHeight: "calc(100vh - 150px)", overflow: "auto", background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 12, zIndex: 170, padding: 12, boxShadow: "0 20px 40px #0006" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 15, fontWeight: 800 }}>{settings?.lang === "ar" ? "مركز الإشعارات" : "Notifications Center"}</div>
        <button onClick={() => setNotificationCenterOpen(false)} style={{ width: 30, height: 30, borderRadius: 7, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 15 }}>×</button>
      </div>
      <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted, marginBottom: 8 }}>{settings?.lang === "ar" ? `مهام متأخرة: ${overdueOpenCount}` : `Overdue tasks: ${overdueOpenCount}`}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {(notificationLog || []).slice(0, 40).map(item => (
          <button key={item.id} onClick={() => { setTab("tasks"); if (item.taskId) setSidebarSelection({ type: "task", id: item.taskId }); }} style={{ textAlign: "left", background: cs.surface, border: `1px solid ${item.readAt ? cs.border : accent + "66"}`, borderRadius: 9, padding: isMobile ? "14px 16px" : "9px 10px", color: cs.text, cursor: "pointer" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
              <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 700 }}>{item.title}</span>
              <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted }}>{item.channel || "notification"}</span>
            </div>
            <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted, marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.body || ""}</div>
          </button>
        ))}
        {!(notificationLog || []).length && <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted, padding: "8px 4px" }}>{settings?.lang === "ar" ? "لا توجد إشعارات بعد" : "No notifications yet."}</div>}
      </div>
    </div>
  );
});
