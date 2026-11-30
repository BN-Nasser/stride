import React from "react";
import { useStorage } from "../hooks/useStorage";
import { DEFAULT_QUOTES_LIBRARY } from "../config/quotesLibrary";

export const AppHeader = React.memo(({
  isMobile, sideNavPosition, cs, setMobileDrawerOpen, settings,
  tasksToday, ovPct, t, cloudSync, syncIcon, isDemoMode, logout,
  appIconBtnBase, accent, setSettings, tab
}) => {
  const dateLabel = new Date().toLocaleDateString(settings?.lang === "ar" ? "ar-EG" : "en-US", { weekday: "short", month: "short", day: "numeric" });
  const [quotesLibrary] = useStorage("mlpv4_quotes_library", DEFAULT_QUOTES_LIBRARY);
  const [quotePrefs] = useStorage("mlpv4_quotes_prefs", {
    enabled: true,
    mode: "mixed",
    categories: { motivational: true, islamic: true, quran: true },
    animationsEnabled: true,
    fontFamily: "ui",
    fontSize: 14,
    animationStyle: "aurora",
    animationSpeed: 1,
    animationOpacity: 1,
  });
  const [quoteState] = useStorage("mlpv4_quotes_state", { currentId: "", blockedIds: [] });

  const quoteMap = React.useMemo(() => {
    const map = new Map();
    (Array.isArray(quotesLibrary) ? quotesLibrary : []).forEach((q) => {
      if (q?.id) map.set(String(q.id), q);
    });
    return map;
  }, [quotesLibrary]);

  const matchQuoteMode = React.useCallback((q) => {
    if (!q) return false;
    if (!quotePrefs?.categories?.[q.category]) return false;
    const mode = quotePrefs?.mode || "mixed";
    if (mode === "mixed") return true;
    if (mode === "en") return q.lang === "en" && q.category === "motivational";
    if (mode === "ar") return q.lang === "ar" && q.category === "motivational";
    if (mode === "islamic") return q.category === "islamic";
    if (mode === "quran") return q.category === "quran";
    return true;
  }, [quotePrefs?.mode, quotePrefs?.categories]);

  const activeQuote = React.useMemo(() => {
    if (!quotePrefs?.enabled) return null;
    const blocked = new Set((quoteState?.blockedIds || []).map((id) => String(id)));
    const byId = quoteMap.get(String(quoteState?.currentId || ""));
    if (byId && matchQuoteMode(byId) && !blocked.has(String(byId.id))) return byId;

    const base = Array.isArray(quotesLibrary) ? quotesLibrary : DEFAULT_QUOTES_LIBRARY;
    const eligible = base.filter((q) => matchQuoteMode(q) && !blocked.has(String(q?.id || "")));
    if (eligible.length) return eligible[0];

    return base.find((q) => matchQuoteMode(q)) || base[0] || null;
  }, [quotePrefs?.enabled, quoteState?.blockedIds, quoteState?.currentId, quoteMap, quotesLibrary, matchQuoteMode]);

  const quoteFontFamily = React.useMemo(() => {
    const key = quotePrefs?.fontFamily || "ui";
    if (key === "serif") return "Georgia, 'Times New Roman', serif";
    if (key === "mono") return "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace";
    if (key === "display") return "'Trebuchet MS', 'Segoe UI', Tahoma, Arial, sans-serif";
    if (key === "arabic") return "'Noto Naskh Arabic', 'Amiri', 'Scheherazade New', serif";
    return "'Segoe UI', Tahoma, Arial, sans-serif";
  }, [quotePrefs?.fontFamily]);

  const quoteFontSize = Math.max(11, Math.min(50, Number(quotePrefs?.fontSize) || 14));

  const displayQuoteText = React.useMemo(() => {
    const raw = String(activeQuote?.text || "").trim();
    if (!raw) return "";
    const leadingPunct = raw.match(/^[\s]*([،,.·•۔]+)/u)?.[1] || "";
    const withoutPrefix = raw.replace(/^[\s•·●◦▪▸›»"'()\[\]{}\-–—،,.۔]+/u, "").trim();
    const trailingPunct = withoutPrefix.match(/[،,.·•۔]+$/u)?.[0] || "";
    const core = withoutPrefix.replace(/[،,.·•۔]+$/u, "").trim();
    if (!core) return "";
    if (settings?.lang === "ar" && leadingPunct) {
      const terminalPunct = trailingPunct || leadingPunct;
      return `${core}${terminalPunct}`;
    }
    return trailingPunct ? `${core}${trailingPunct}` : core;
  }, [activeQuote?.text, settings?.lang]);

  const currentMotionDir = settings?.lang === "ar" ? "rtl" : "ltr";

  return (
    <div style={{ background: "var(--header-bg)", padding: isMobile ? "6px 14px" : "6px 12px", borderBottom: `1px solid ${cs.border}22`, transition: "background 0.2s", [!isMobile ? (sideNavPosition === "right" ? "paddingRight" : "paddingLeft") : "paddingLeft"]: !isMobile ? 70 : undefined }}>
      <div style={{ maxWidth: "100%", margin: "0 auto", paddingInline: isMobile ? 0 : 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: isMobile ? "2px 0" : "3px 0", minHeight: isMobile ? 24 : 26, position: "relative", flexWrap: isMobile ? "wrap" : "nowrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0, position: "relative", zIndex: 2 }}>
            {isMobile && (
              <button onClick={() => setMobileDrawerOpen(true)} style={{ background: "transparent", border: "none", color: cs.text, padding: "4px 0", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="18" x2="21" y2="18" /></svg>
              </button>
            )}
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span style={{ fontSize: "var(--font-size-lg)", fontWeight: "var(--font-weight-bold)", letterSpacing: "-0.02em", whiteSpace: "nowrap", color: "var(--text-primary)" }}>
                {dateLabel}
              </span>
              <span style={{ fontSize: "var(--font-size-sm)", color: "var(--text-secondary)", fontWeight: "var(--font-weight-medium)", border: `1px solid ${cs.border}44`, borderRadius: 999, padding: "2px 10px", background: "transparent" }}>{tasksToday} {t.tasks}</span>
            </div>
          </div>
          {activeQuote && tab !== "today" && (
            <div style={{
              position: isMobile ? "static" : "absolute",
              left: isMobile ? undefined : "50%",
              transform: isMobile ? "none" : "translateX(-50%)",
              width: isMobile ? "100%" : "min(68vw, 860px)",
              flexBasis: isMobile ? "100%" : undefined,
              minWidth: 0,
              textAlign: "center",
              pointerEvents: "none",
              zIndex: 1,
            }}>
              <span
                dir={currentMotionDir}
                style={{
                  unicodeBidi: "plaintext",
                  display: "inline-block",
                  maxWidth: "100%",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  fontSize: Math.max(11, quoteFontSize - 2),
                  fontFamily: quoteFontFamily,
                  fontWeight: 700,
                  lineHeight: 1,
                  color: cs.text,
                  letterSpacing: 0,
                }}
              >
                {displayQuoteText}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

