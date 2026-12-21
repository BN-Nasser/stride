import React from "react";
import { TabIcon, LucideIcon } from "../icons/Icons";
import { edgeColor } from "@stride/shared";

export const RailNav = React.memo(({
  isMobile,
  sideNavPosition,
  cs,
  setSettingsPreferredTab,
  setTab,
  setSidebarSelection,
  settings,
  tab,
  settingsPreferredTab,
  userPhoto,
  profileName,
  accent,
  desktopRailTabs,
  taskBoardPreset,
  applyTaskPreset,
  beginRailHold,
  endRailHold,
  railDragId,
  reorderRailIcons,
  icons,
  unreadNotices,
  railGhostPos,
  notificationCenterOpen,
  setNotificationCenterOpen,
  cloudSync,
  isDirty,
  manualSync,
  signedIn = true,
}) => {
  if (isMobile) return null;
  const titleBarOffset = 32;
  // Dark themes draw the rail on a fixed near-black gradient (#121214 at its lightest), so icon outlines are measured against that.
  const railEdge = cs.isLight ? cs.border : edgeColor(cs.border, cs.text, "#121214");
  const [aboutOpen, setAboutOpen] = React.useState(false);
  const [appVersion, setAppVersion] = React.useState("desktop");

  React.useEffect(() => {
    let cancelled = false;
    const loadVersion = async () => {
      try {
        const v = await window?.strideDesktop?.getVersion?.();
        if (!cancelled && typeof v === "string" && v.trim()) setAppVersion(v.trim());
      } catch {
        // Keep fallback value if desktop bridge is not available.
      }
    };
    loadVersion();
    return () => {
      cancelled = true;
    };
  }, []);

  const railTone = (id) => {
    const map = {
      today: { a: "#38bdf8", b: "#8b5cf6", glow: "rgba(56,189,248,0.30)" },
      tasks: { a: "#6366f1", b: "#3b82f6", glow: "rgba(99,102,241,0.30)" },
      calendar: { a: "#14b8a6", b: "#22c55e", glow: "rgba(20,184,166,0.30)" },
      next7: { a: "#f59e0b", b: "#ef4444", glow: "rgba(245,158,11,0.30)" },
      courses: { a: "#22d3ee", b: "#6366f1", glow: "rgba(34,211,238,0.28)" },
      notes: { a: "#a855f7", b: "#ec4899", glow: "rgba(168,85,247,0.30)" },
      pomodoro: { a: "#8b5cf6", b: "#ec4899", glow: "rgba(139,92,246,0.30)" },
      matrix: { a: "#ef4444", b: "#3b82f6", glow: "rgba(239,68,68,0.28)" },
      settings: cs.isLight ? { a: "#334155", b: "#475569", glow: "rgba(51,65,85,0.22)" } : { a: "#64748b", b: "#94a3b8", glow: "rgba(100,116,139,0.28)" },
      more: cs.isLight ? { a: "#475569", b: "#334155", glow: "rgba(71,85,105,0.2)" } : { a: "#94a3b8", b: "#475569", glow: "rgba(148,163,184,0.22)" },
    };
    return map[id] || { a: "#4F8EF7", b: "#8b5cf6", glow: "rgba(79,142,247,0.30)" };
  };

  const railShape = (id) => {
    if (id === "today" || id === "pomodoro") return 999;
    if (id === "notes" || id === "settings") return 16;
    return 14;
  };

  const actionStyle = (active, tone) => ({
    width: 50,
    height: 50,
    borderRadius: 14,
    border: `1px solid ${active ? `${tone.a}88` : railEdge}`,
    background: active
      ? `linear-gradient(135deg, ${tone.a}22, ${tone.b}16)`
      : "linear-gradient(180deg, rgba(255,255,255,0.025), rgba(255,255,255,0.008))",
    color: active ? tone.a : cs.muted,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    boxShadow: active ? `0 10px 24px ${tone.glow}` : "0 8px 18px rgba(0,0,0,0.22)",
    transform: active ? "translateY(-1px)" : "none",
    transition: "all 0.2s ease",
  });

  const syncTone = { a: "#f59e0b", b: "#eab308", glow: "rgba(245,158,11,0.30)" };
  const bellTone = { a: "#ef4444", b: "#f97316", glow: "rgba(239,68,68,0.30)" };
  const infoTone = { a: "#38bdf8", b: "#6366f1", glow: "rgba(56,189,248,0.30)" };
  const isSyncing = signedIn && cloudSync?.status === "saving";
  const showDirty = signedIn && isDirty;

  return (
    <div style={{ position: "fixed", [sideNavPosition]: 0, top: titleBarOffset, bottom: 0, width: 64, background: cs.isLight ? `linear-gradient(180deg, ${cs.surface}, ${cs.bg})` : "linear-gradient(180deg, rgba(10,10,12,0.99), rgba(18,18,20,0.98))", borderInlineEnd: `1px solid ${cs.border}`, zIndex: 145, display: "flex", flexDirection: "column", alignItems: "center", padding: "10px 6px", gap: 10, paddingTop: 10 }}>

      <button
        onClick={() => { setSettingsPreferredTab("account"); setTab("settings"); setSidebarSelection({ type: null, id: null }); }}
        title={settings?.lang === "ar" ? "إعدادات الحساب" : "Account settings"}
        style={{ width: 48, height: 48, borderRadius: 16, border: `1px solid ${tab === "settings" && settingsPreferredTab === "account" ? accent : railEdge}`, background: tab === "settings" && settingsPreferredTab === "account" ? `linear-gradient(135deg, ${accent}33, ${accent}18)` : "linear-gradient(180deg, rgba(255,255,255,0.03), rgba(255,255,255,0.01))", color: cs.muted, cursor: "pointer", padding: 0, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 4, overflow: "hidden", boxShadow: tab === "settings" && settingsPreferredTab === "account" ? `0 12px 30px ${accent}22` : "0 8px 18px rgba(0,0,0,0.22)" }}
      >
        {userPhoto ? (
          <img
            src={userPhoto}
            alt="profile"
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <span style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: `linear-gradient(135deg,${accent},${accent}aa)`, color: "#fff", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 800 }}>{(profileName || "M").slice(0, 1).toLowerCase()}</span>
        )}
      </button>
      {(desktopRailTabs || []).map(item => {
        const active = (item.id === "tasks" && tab === "tasks") || (item.id === "today" && tab === "today") || (item.id === "calendar" && tab === "calendar") || (item.id === "next7" && taskBoardPreset?.key === "next7") || (item.id === "courses" && tab === "courses") || (item.id === "notes" && tab === "notes") || (item.id === "pomodoro" && tab === "pomodoro") || (item.id === "matrix" && tab === "matrix") || (item.id === "settings" && tab === "settings");
        const action = () => {
          setSidebarSelection({ type: null, id: null });
          if (item.action === "tasks") setTab("tasks");
          if (item.action === "today") applyTaskPreset("today");
          if (item.action === "calendar") applyTaskPreset("calendar");
          if (item.action === "next7") applyTaskPreset("next7");
          if (item.action === "courses") setTab("courses");
          if (item.action === "notes") setTab("notes");
          if (item.action === "settings") setTab("settings");
          if (item.action === "pomodoro") setTab("pomodoro");
          if (item.action === "matrix") setTab("matrix");
        };
        return (
          <button
            key={`rail_${item.id}`}
            onClick={action}
            title={item.label}
            onPointerDown={(e) => beginRailHold(item.id, e)}
            onPointerUp={endRailHold}
            onPointerCancel={endRailHold}
            onPointerEnter={() => { if (railDragId && railDragId !== item.id) reorderRailIcons(railDragId, item.id); }}
            style={{ width: 50, height: 50, borderRadius: railShape(item.id), border: `1px solid ${active ? `${railTone(item.id).a}88` : railEdge}`, background: active ? `linear-gradient(135deg, ${railTone(item.id).a}22, ${railTone(item.id).b}16)` : "linear-gradient(180deg, rgba(255,255,255,0.025), rgba(255,255,255,0.008))", color: active ? railTone(item.id).a : cs.muted, cursor: railDragId === item.id ? "grabbing" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", opacity: railDragId && railDragId !== item.id ? 0.85 : 1, boxShadow: active ? `0 10px 24px ${railTone(item.id).glow}` : "0 8px 18px rgba(0,0,0,0.22)", transform: active ? "translateY(-1px)" : "none", transition: "all 0.2s ease" }}
          >
            <span style={{ position: "absolute", inset: 4, borderRadius: railShape(item.id), background: active ? `radial-gradient(circle at 35% 30%, ${railTone(item.id).a}24 0%, transparent 70%)` : "transparent", pointerEvents: "none" }} />
            <span style={{ width: 22, height: 22, display: "inline-flex", alignItems: "center", justifyContent: "center", color: active ? (cs.isLight ? railTone(item.id).a : "#fff") : cs.muted }}>
              <TabIcon id={item.id} size={22} icons={icons} strokeWidth={2.2} />
            </span>
            {item.id === "settings" && unreadNotices > 0 && <span style={{ position: "absolute", marginTop: -20, marginInlineStart: 18, background: "#ef4444", color: "#fff", borderRadius: 999, fontSize: 11, padding: "0 5px", lineHeight: "16px", minWidth: 16, textAlign: "center" }}>{Math.min(unreadNotices, 9)}</span>}
          </button>
        );
      })}

      {railDragId && (
        <div style={{ position: "fixed", left: railGhostPos?.x + 14, top: railGhostPos?.y + 14, pointerEvents: "none", zIndex: 260, background: accent, border: `1px solid ${accent}`, borderRadius: 10, color: "#fff", padding: "6px 9px", display: "flex", alignItems: "center", gap: 6, boxShadow: `0 10px 24px ${accent}66` }}>
          <TabIcon id={railDragId} size={13} icons={icons} />
          <span style={{ fontSize: 11, fontWeight: 800, whiteSpace: "nowrap" }}>{desktopRailTabs.find(x => x.id === railDragId)?.label || railDragId}</span>
        </div>
      )}

      <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
        <button
          type="button"
          title="Sync now"
          onClick={() => {
            if (!showDirty || isSyncing) return;
            manualSync?.();
          }}
          style={actionStyle(showDirty || isSyncing, syncTone)}
        >
          <LucideIcon
            icon="refresh-cw"
            size={20}
            strokeWidth={2.1}
            style={{ animation: isSyncing ? "spinSync 1.1s linear infinite" : "none" }}
          />
          {showDirty && (
            <span
              style={{
                position: "absolute",
                top: 10,
                right: 10,
                width: 7,
                height: 7,
                borderRadius: 999,
                background: "#fbbf24",
                boxShadow: "0 0 8px #fbbf24",
              }}
            />
          )}
        </button>

        <button
          type="button"
          title={settings?.lang === "ar" ? "الإشعارات" : "Notifications"}
          onClick={() => setNotificationCenterOpen((prev) => !prev)}
          style={actionStyle(Boolean(notificationCenterOpen), bellTone)}
        >
          <LucideIcon icon="bell" size={20} strokeWidth={2.1} />
          {unreadNotices > 0 && (
            <span style={{ position: "absolute", top: 7, right: 6, minWidth: 16, height: 16, borderRadius: 999, background: "#ef4444", color: "#fff", fontSize: 10, fontWeight: 800, lineHeight: "16px", textAlign: "center", padding: "0 4px" }}>
              {Math.min(unreadNotices, 99)}
            </span>
          )}
        </button>

        <button
          type="button"
          title={settings?.lang === "ar" ? "حول التطبيق" : "About"}
          onClick={() => setAboutOpen(true)}
          style={actionStyle(aboutOpen, infoTone)}
        >
          <LucideIcon icon="info" size={20} strokeWidth={2.1} />
        </button>
      </div>

      {aboutOpen && (
        <div
          onClick={() => setAboutOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 280,
            background: "rgba(3,6,12,0.62)",
            backdropFilter: "blur(4px)",
            WebkitBackdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "fixed",
              bottom: 92,
              [sideNavPosition === "left" ? "left" : "right"]: 72,
              width: "min(360px, calc(100vw - 140px))",
              maxHeight: "calc(100vh - 140px)",
              background: cs.isLight ? cs.card : "linear-gradient(160deg, rgba(14,18,30,0.97), rgba(10,13,22,0.97))",
              border: `1px solid ${cs.border}cc`,
              borderRadius: 18,
              padding: "22px 20px 18px",
              boxShadow: "0 24px 50px rgba(0,0,0,0.45)",
              color: cs.text,
            }}
          >
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
              <div style={{ width: 74, height: 74, borderRadius: 22, background: "linear-gradient(160deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))", border: `1px solid ${accent}55`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 16px 30px ${accent}20, inset 0 0 0 1px rgba(255,255,255,0.03)` }}>
                <img src="/icon.svg" alt="Stride app icon" style={{ width: 52, height: 52, objectFit: "contain", filter: "drop-shadow(0 8px 16px rgba(0,0,0,0.28))" }} />
              </div>
            </div>
            <div style={{ textAlign: "center", fontSize: 24, fontWeight: 900, letterSpacing: "-0.02em", color: cs.text }}>Stride</div>
            <div style={{ textAlign: "center", marginTop: 6, color: cs.muted, fontSize: 13 }}>
              {settings?.lang === "ar" ? "الإصدار" : "Version"}: {appVersion}
            </div>
            <p style={{ margin: "16px auto 14px", color: cs.muted, fontSize: 13, lineHeight: 1.65, textAlign: "center", maxWidth: 320 }}>
              {settings?.lang === "ar"
                ? "مجمد ناصر / Mohamed Nasser — مهندس ميكاترونكس يركز على الذكاء الاصطناعي، الرؤية الحاسوبية، والأنظمة الذاتية."
                : "Mohamed Nasser — Mechatronics Engineer focused on AI, Computer Vision, and Autonomous Systems."}
            </p>
            <div style={{ display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
              {[
                settings?.lang === "ar" ? "Robotics" : "Robotics",
                settings?.lang === "ar" ? "AI & CV" : "AI & CV",
                settings?.lang === "ar" ? "Edge Systems" : "Edge Systems",
              ].map((chip) => (
                <span key={chip} style={{ fontSize: 11, fontWeight: 800, color: accent, background: `${accent}14`, border: `1px solid ${accent}30`, borderRadius: 999, padding: "5px 10px" }}>
                  {chip}
                </span>
              ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 14 }}>
              <div style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 12, padding: "10px 12px" }}>
                <div style={{ fontSize: 10, color: cs.muted, marginBottom: 3 }}>{settings?.lang === "ar" ? "الاسم" : "Name"}</div>
                <div style={{ fontSize: 13, fontWeight: 800, color: cs.text }}>Mohamed Nasser</div>
              </div>
              <div style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 12, padding: "10px 12px" }}>
                <div style={{ fontSize: 10, color: cs.muted, marginBottom: 3 }}>{settings?.lang === "ar" ? "الهوية" : "Role"}</div>
                <div style={{ fontSize: 13, fontWeight: 800, color: cs.text }}>{settings?.lang === "ar" ? "مهندس ميكاترونكس" : "Mechatronics Engineer"}</div>
              </div>
            </div>
            <div style={{ textAlign: "center", fontSize: 13, color: cs.text, marginBottom: 8 }}>
              {settings?.lang === "ar" ? "Created by" : "Created by"} <span style={{ color: accent, fontWeight: 800 }}>Mohamed Nasser</span>
            </div>
            <div style={{ textAlign: "center", marginTop: 6, fontSize: 12, color: cs.muted }}>
              <a href="https://mo-nasser9.github.io/" target="_blank" rel="noreferrer" style={{ color: accent, textDecoration: "none", fontWeight: 700 }}>
                mo-nasser9.github.io
              </a>
            </div>
            <div style={{ display: "flex", justifyContent: "center", marginTop: 16 }}>
              <button
                type="button"
                onClick={() => setAboutOpen(false)}
                style={{ border: `1px solid ${cs.border}`, background: cs.surface, color: cs.text, borderRadius: 10, padding: "8px 16px", cursor: "pointer", fontSize: 13, fontWeight: 700 }}
              >
                {settings?.lang === "ar" ? "إغلاق" : "Close"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
});

