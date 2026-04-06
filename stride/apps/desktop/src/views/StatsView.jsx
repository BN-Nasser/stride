import React from "react";
import { TODAY } from "../config/appData";
import { LucideIcon } from "../components/icons/Icons";

export function StatsView({
  cs, accent, isMobile, settings, t, icons,
  COURSES, progress, getCourseIcon, last7, donS, totS, recDays, noteCount,
  cloudSync, isDemoMode, handleExportBackup, handleImportBackup
}) {
  return (
    <>
      <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 14, padding: "14px", marginBottom: 11 }}>
        <div style={{ fontWeight: 700, fontSize: isMobile ? "var(--mob-font-lg)" : 14, marginBottom: 11, color: accent }}>{t.courseProgress}</div>
        {COURSES.map(c => {
          const d = progress[c.id] || 0, p = Math.round(d / c.sessions.length * 100); return (
            <div key={c.id} style={{ marginBottom: 9 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: c.locked ? cs.muted : cs.text, display: "flex", alignItems: "center", gap: 5 }}>
                  <LucideIcon name={getCourseIcon(c.iconKey) || "book"} size={14} />
                  <span>{c.name}</span>
                  {c.locked && <LucideIcon name="lock" size={12} color={cs.muted} />}
                </span>
                <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, color: c.locked ? cs.muted : c.color }}>{d}/{c.sessions.length}</span>
              </div>
              <div style={{ height: 5, background: cs.border, borderRadius: 99, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${p}%`, background: c.locked ? cs.muted : c.color, borderRadius: 99, transition: "width 0.5s", boxShadow: p > 0 ? `0 0 6px ${c.color}44` : "none" }} />
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 14, padding: "14px", marginBottom: 11 }}>
        <div style={{ fontWeight: 700, fontSize: isMobile ? "var(--mob-font-lg)" : 14, marginBottom: 12, color: accent }}>{t.lastDays}</div>
        <div style={{ display: "flex", gap: 5, alignItems: "flex-end", height: 80 }}>
          {last7.map((d, i) => (
            <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
              <div style={{ width: "100%", background: d.pct > 0 ? accent : cs.border, borderRadius: 4, height: `${Math.max(d.pct, 5)}%`, minHeight: 4, transition: "height 0.5s", opacity: d.pct > 0 ? 0.5 + d.pct / 200 : 0.3, boxShadow: d.pct > 0 ? `0 0 8px ${accent}44` : "none" }} />
              <div style={{ fontSize: 9, color: cs.muted }}>{d.label}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9, marginBottom: 12 }}>
         {[{ l: t.sessionsDone, v: donS, c: accent, e: "graduation-cap" }, { l: t.remaining, v: totS - donS, c: "#f59e0b", e: "clipboard-list" }, { l: t.recoveryDays, v: recDays, c: "#ef4444", e: "refresh-cw" }, { l: t.notesCreated, v: noteCount, c: "#8b5cf6", e: "file-text" }].map(x => (
          <div key={x.l} style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 12, padding: "14px", textAlign: "center", boxShadow: `0 0 20px ${x.c}11`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <LucideIcon name={x.e} size={22} color={x.c} />
            <div style={{ fontSize: 24, fontWeight: 800, color: x.c, margin: "4px 0", textShadow: `0 0 10px ${x.c}44` }}>{x.v}</div>
            <div style={{ fontSize: 11, color: cs.muted }}>{x.l}</div>
          </div>
        ))}
      </div>
      {/* Export/Import */}
      <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 14, padding: "16px" }}>
        <div style={{ fontWeight: 700, fontSize: isMobile ? "var(--mob-font-lg)" : 14, marginBottom: 4 }}>{t.syncTitle}</div>
        <div style={{ fontSize: 11, color: cs.muted, marginBottom: 12 }}>{isDemoMode ? "Running locally. Add Firebase .env to enable Google login + cloud sync." : t.syncDesc}</div>
         <div style={{ fontSize: 11, color: cloudSync.status === "error" ? "#fca5a5" : cloudSync.status === "saving" ? "#fbbf24" : "#10b981", marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: cloudSync.status === "error" ? "#ef4444" : cloudSync.status === "saving" ? "#f59e0b" : navigator.onLine ? "#10b981" : "#f97316", display: "inline-block", animation: cloudSync.status === "saving" ? "pulse 1s infinite" : "none" }} />
          {isDemoMode ? "local-only" : cloudSync.status === "saving" ? (settings.lang === "ar" ? "جاري الحفظ..." : "Syncing...") : cloudSync.status === "error" ? (cloudSync.error || "Error") : !navigator.onLine ? (settings.lang === "ar" ? "غير متصل — التغييرات محفوظة محلياً" : "Offline — changes saved locally") : (
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <span>{settings.lang === "ar" ? "آخر مزامنة" : "Last synced"}: {new Date(cloudSync.lastSync).toLocaleTimeString()}</span>
              <LucideIcon name="check" size={10} strokeWidth={3} />
            </div>
          )}
          {!isDemoMode && cloudSync.error && ` · ${cloudSync.error}`}
        </div>
         <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9 }}>
          <button onClick={handleExportBackup} style={{ background: accent + "22", border: `1px solid ${accent}`, borderRadius: 10, color: accent, padding: "11px", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
            <LucideIcon name="upload" size={14} />
            <span>{t.exportBackup}</span>
          </button>
          <label style={{ background: "#10b98122", border: "1px solid #10b981", borderRadius: 10, color: "#10b981", padding: "11px", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
            <LucideIcon name="download" size={14} />
            <span>{t.importBackup}</span>
            <input type="file" accept=".json" onChange={handleImportBackup} style={{ display: "none" }} />
          </label>
        </div>
      </div>
    </>
  );
}