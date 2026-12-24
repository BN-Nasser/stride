import React from "react";
import { LucideIcon } from "../icons/Icons";

// Account, sync, notifications and About as small icons at the top.
// The bottom bar is main navigation only.
export function TopIcons({ cs, accent, settings, setTab, setSidebarSelection, setSettingsPreferredTab, userPhoto, profileName, unreadNotices, notificationCenterOpen, setNotificationCenterOpen, cloudSync, isDirty, manualSync, signedIn = true }) {
  const [aboutOpen, setAboutOpen] = React.useState(false);
  const [appVersion, setAppVersion] = React.useState("desktop");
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
  const ar = settings?.lang === "ar";
  const goAccount = () => { setSettingsPreferredTab?.("account"); setSidebarSelection?.({ type: null, id: null }); setTab?.("settings"); };
  const isSyncing = signedIn && cloudSync?.status === "saving";
  const sync = !signedIn
    ? { icon: "cloud-off", text: ar ? "محلي على هذا الجهاز" : "Local on this device", color: cs.muted }
    : cloudSync?.status === "conflict"
      ? { icon: "cloud", text: ar ? "المزامنة متوقفة: اختر نسخة" : "Sync paused: choose a copy", color: "#d97706" }
      : cloudSync?.status === "error"
        ? { icon: "cloud-off", text: ar ? "لم تتم المزامنة" : "Not synced", color: "#dc2626" }
        : isSyncing
          ? { icon: "refresh-cw", text: ar ? "جارٍ المزامنة…" : "Syncing…", color: accent }
          : isDirty
            ? { icon: "cloud-upload", text: ar ? "تغييرات لم تُزامَن بعد" : "Changes not synced yet", color: "#d97706" }
            : cloudSync?.status === "synced"
              ? { icon: "cloud-check", text: ar ? "متزامن" : "Synced", color: "#16a34a" }
              : { icon: "cloud", text: ar ? "المزامنة جاهزة" : "Sync ready", color: cs.muted };
  const btn = { width: 28, height: 28, borderRadius: 7, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", padding: 0, flexShrink: 0 };
  return (
    <div data-testid="top-icons" style={{ display: "flex", alignItems: "center", gap: 2, WebkitAppRegion: "no-drag" }}>
      <button type="button" data-testid="sync-status" title={sync.text} aria-label={sync.text}
        onClick={() => { if (!signedIn) goAccount(); else if (isDirty && !isSyncing) manualSync?.(); }}
        style={{ ...btn, color: sync.color }}>
        <LucideIcon name={sync.icon} size={16} color={sync.color} style={isSyncing ? { animation: "spinSync 1.1s linear infinite" } : undefined} />
      </button>
      <button type="button" aria-pressed={Boolean(notificationCenterOpen)} title={ar ? "الإشعارات" : "Notifications"} aria-label={ar ? "الإشعارات" : "Notifications"}
        onClick={() => setNotificationCenterOpen?.((v) => !v)} style={btn}>
        <LucideIcon icon="bell" size={16} />
        {unreadNotices > 0 && <span style={{ position: "absolute", top: 0, insetInlineEnd: 0, fontSize: 9, fontWeight: 800, color: "#dc2626" }}>{Math.min(unreadNotices, 99)}</span>}
      </button>
      <button type="button" title={ar ? "حول Stride" : "About Stride"} aria-label={ar ? "حول Stride" : "About Stride"} onClick={() => setAboutOpen(true)} style={btn}>
        <LucideIcon icon="info" size={16} />
      </button>
      <button type="button" title={profileName || (ar ? "الحساب" : "Account")} aria-label={ar ? "الحساب" : "Account"} onClick={goAccount} style={btn}>
        {userPhoto
          ? <img src={userPhoto} alt="" style={{ width: 20, height: 20, borderRadius: 6, objectFit: "cover" }} />
          : <span style={{ width: 20, height: 20, borderRadius: 6, background: accent, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800 }}>{(profileName || "S").slice(0, 1).toUpperCase()}</span>}
      </button>
      {aboutOpen && (
        <div onClick={() => setAboutOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 99999, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, WebkitAppRegion: "no-drag" }}>
          <div role="dialog" aria-label={ar ? "حول Stride" : "About Stride"} onClick={(e) => e.stopPropagation()} style={{ width: "min(380px, calc(100vw - 40px))", background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 12, padding: "24px 22px 18px", color: cs.text, textAlign: "center" }}>
            <img src="/icon.svg" alt="" style={{ width: 56, height: 56, objectFit: "contain" }} />
            <div style={{ fontSize: 24, fontWeight: 800, marginTop: 8 }}>Stride</div>
            <div style={{ color: cs.muted, fontSize: 13, marginTop: 2 }}>{ar ? "الإصدار" : "Version"} {appVersion}</div>
            <p style={{ color: cs.muted, fontSize: 13, lineHeight: 1.65, margin: "14px 0 4px" }}>
              {ar ? "Mohamed Nasser — مهندس ميكاترونكس يركز على الذكاء الاصطناعي والرؤية الحاسوبية والأنظمة الذاتية."
                  : "Mohamed Nasser — Mechatronics Engineer focused on AI, Computer Vision, and Autonomous Systems."}
            </p>
            <button type="button" onClick={() => setAboutOpen(false)} style={{ marginTop: 18, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.text, borderRadius: 8, padding: "8px 18px", cursor: "pointer", fontSize: 13, fontWeight: 700, fontFamily: "inherit" }}>
              {ar ? "إغلاق" : "Close"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
