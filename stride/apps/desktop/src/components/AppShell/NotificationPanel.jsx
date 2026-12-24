import React from "react";
import { LucideIcon } from "../icons/Icons";
import { panelWidth } from "../../utils/panelWidths";

const TYPE_META = {
  overdue: { icon: "alert-circle", color: "#f97316", title: "Overdue" },
  reminder: { icon: "bell", color: "#38bdf8", title: "Reminder" },
  habit: { icon: "flame", color: "#22c55e", title: "Habit" },
  sync: { icon: "refresh-cw", color: "#64748b", title: "Sync" },
  summary: { icon: "bar-chart-3", color: "#f59e0b", title: "Summary" },
};

const TYPE_ORDER = ["overdue", "reminder", "habit", "sync", "summary"];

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
  accent,
  markNotificationsRead,
  markNotificationRead,
}) => {
  const [activeTab, setActiveTab] = React.useState("notifications");
  if (!notificationCenterOpen) return null;

  const unreadCount = (notificationLog || []).filter(item => !(item?.readAt || item?.read)).length;
  const toTimeAgo = (value) => {
    const ts = Number(value || 0);
    if (!ts) return settings?.lang === "ar" ? "الآن" : "just now";
    const diff = Math.max(0, Date.now() - ts);
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return settings?.lang === "ar" ? "الآن" : "just now";
    if (mins < 60) return settings?.lang === "ar" ? `منذ ${mins} د` : `${mins} min ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return settings?.lang === "ar" ? `منذ ${hours} س` : `${hours} h ago`;
    const days = Math.floor(hours / 24);
    return settings?.lang === "ar" ? `منذ ${days} يوم` : `${days} d ago`;
  };

  const grouped = TYPE_ORDER.map((type) => ({
    type,
    meta: TYPE_META[type],
    items: (notificationLog || []).filter((item) => (item?.type || "reminder") === type),
  })).filter((group) => group.items.length > 0);

  const openNotification = (item) => {
    if (item?.id) markNotificationRead?.(item.id);
    if (item?.taskId) {
      setTab("tasks");
      setSidebarSelection({ type: "task", id: item.taskId });
    }
  };

  const chronological = [...(notificationLog || [])]
    .sort((a, b) => Number(b?.timestamp || b?.createdAt || 0) - Number(a?.timestamp || a?.createdAt || 0))
    .slice(0, 20);

  return (
    <div style={{ position: "fixed", bottom: isMobile ? 84 : 12, [sideNavPosition === "left" ? "left" : "right"]: isMobile ? 12 : panelWidth(settings, "rail") + 12, width: "min(420px, calc(100vw - 24px))", maxHeight: "calc(100vh - 120px)", overflow: "auto", background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 12, zIndex: 170, padding: 14, boxShadow: "0 12px 32px rgba(0,0,0,0.35)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <div>
          <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 15, fontWeight: 800, color: cs.text }}>{settings?.lang === "ar" ? "مركز الإشعارات" : "Notifications Center"}</div>
          <div style={{ fontSize: 11, color: cs.muted }}>{settings?.lang === "ar" ? `${unreadCount} غير مقروء` : `${unreadCount} unread`}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <button
            onClick={() => markNotificationsRead?.()}
            style={{ borderRadius: 8, border: `1px solid ${accent}55`, background: `${accent}18`, color: accent, cursor: "pointer", fontSize: 11, fontWeight: 700, padding: "6px 8px" }}
          >
            {settings?.lang === "ar" ? "تحديد الكل كمقروء" : "Mark all as read"}
          </button>
          <button onClick={() => setNotificationCenterOpen(false)} style={{ width: 30, height: 30, borderRadius: 7, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 15 }}>×</button>
        </div>
      </div>

      <div style={{ display: "flex", gap: 4, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 10, padding: 4, marginBottom: 12 }}>
        {[
          { id: "notifications", label: settings?.lang === "ar" ? "الإشعارات" : "Notifications" },
          { id: "activities", label: settings?.lang === "ar" ? "النشاط" : "Activities" },
        ].map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            style={{
              flex: 1,
              border: "none",
              borderRadius: 999,
              padding: "8px 10px",
              background: activeTab === tab.id ? "rgba(255,255,255,0.12)" : "transparent",
              color: activeTab === tab.id ? cs.text : cs.muted,
              fontSize: 12,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 13, color: cs.muted, marginBottom: 10 }}>{settings?.lang === "ar" ? `مهام متأخرة: ${overdueOpenCount}` : `Overdue tasks: ${overdueOpenCount}`}</div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {activeTab === "notifications" && grouped.map((group) => (
          <div key={group.type} style={{ display: "grid", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ width: 20, height: 20, borderRadius: 7, display: "inline-flex", alignItems: "center", justifyContent: "center", background: `${group.meta.color}1a`, color: group.meta.color }}>
                <LucideIcon icon={group.meta.icon} size={12} />
              </span>
              <div style={{ fontSize: 12, fontWeight: 800, color: cs.text }}>{group.meta.title}</div>
              <div style={{ flex: 1, height: 1, background: cs.border, opacity: 0.6 }} />
              <div style={{ fontSize: 11, color: cs.muted }}>{group.items.length}</div>
            </div>

            <div style={{ display: "grid", gap: 8 }}>
              {group.items.slice(0, 10).map(item => {
                const read = Boolean(item?.readAt || item?.read);
                const meta = TYPE_META[item?.type] || TYPE_META.reminder;
                return (
                  <button key={item.id} onClick={() => openNotification(item)} style={{ textAlign: "left", background: cs.surface, border: `1px solid ${read ? cs.border : meta.color + "66"}`, borderRadius: 10, padding: isMobile ? "13px 14px" : "10px 11px", color: cs.text, cursor: "pointer" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "22px 1fr", gap: 8, alignItems: "start" }}>
                      <span style={{ width: 22, height: 22, borderRadius: 7, background: read ? `${cs.border}44` : `${meta.color}1f`, display: "inline-flex", alignItems: "center", justifyContent: "center", color: read ? cs.muted : meta.color }}>
                        <LucideIcon icon={read ? "check" : meta.icon} size={13} />
                      </span>
                      <div>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                          <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 13, fontWeight: 800, color: cs.text }}>{item.title || (settings?.lang === "ar" ? "إشعار" : "Notification")}</span>
                          <span style={{ fontSize: 11, color: cs.muted, whiteSpace: "nowrap" }}>{toTimeAgo(item.timestamp || item.createdAt || item.sentAt || item.ts)}</span>
                        </div>
                        <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted, marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.body || ""}</div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {activeTab === "activities" && chronological.map((item) => {
          const read = Boolean(item?.readAt || item?.read);
          const meta = TYPE_META[item?.type] || TYPE_META.reminder;
          return (
            <button key={`activity_${item.id}`} onClick={() => openNotification(item)} style={{ textAlign: "left", background: cs.surface, border: `1px solid ${read ? cs.border : meta.color + "66"}`, borderRadius: 10, padding: isMobile ? "13px 14px" : "10px 11px", color: cs.text, cursor: "pointer" }}>
              <div style={{ display: "grid", gridTemplateColumns: "22px 1fr", gap: 8, alignItems: "start" }}>
                <span style={{ width: 22, height: 22, borderRadius: 7, background: read ? `${cs.border}44` : `${meta.color}1f`, display: "inline-flex", alignItems: "center", justifyContent: "center", color: read ? cs.muted : meta.color }}>
                  <LucideIcon icon={read ? "check" : meta.icon} size={13} />
                </span>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                    <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 13, fontWeight: 800, color: cs.text }}>{item.title || (settings?.lang === "ar" ? "نشاط" : "Activity")}</span>
                    <span style={{ fontSize: 11, color: cs.muted, whiteSpace: "nowrap" }}>{toTimeAgo(item.timestamp || item.createdAt || item.sentAt || item.ts)}</span>
                  </div>
                  <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted, marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.body || ""}</div>
                </div>
              </div>
            </button>
          );
        })}

        {!(notificationLog || []).length && (
          <div style={{ border: `1px dashed ${cs.border}`, borderRadius: 16, padding: "24px 10px", textAlign: "center", color: cs.muted }}>
            <div style={{ width: 76, height: 76, borderRadius: 22, margin: "0 auto 12px", border: `1px solid ${cs.border}`, display: "inline-flex", alignItems: "center", justifyContent: "center", background: cs.surface }}>
              <LucideIcon icon="bell-off" size={34} color={cs.muted} />
            </div>
            <div style={{ fontSize: 14, fontWeight: 800, color: cs.text }}>{settings?.lang === "ar" ? "لا توجد إشعارات بعد" : "No notifications yet"}</div>
            <div style={{ fontSize: 12, marginTop: 6, maxWidth: 260, marginInline: "auto" }}>{settings?.lang === "ar" ? "ستظهر هنا تنبيهات المهام، المزامنة، والعادات بشكل أنيق ومنظم." : "Task, sync, and habit updates will appear here in a clean timeline."}</div>
          </div>
        )}
      </div>
    </div>
  );
});
