import React from "react";

export function QuoteSettingsPanel({
  isAr,
  isMobile,
  cs,
  accent,
  quotePrefs,
  setQuotePrefs,
  quoteAnimationConfig,
  quoteAnimationSpeed,
  quoteAnimationOpacity,
  quoteFontSize,
  quoteLoading,
  setQuoteLoading,
  fetchExternalQuotes,
  setQuoteState,
  manualQuoteDraft,
  setManualQuoteDraft,
  addManualQuote,
}) {
  return (
    <div style={{ marginTop: 12, borderTop: `1px solid ${cs.border}55`, paddingTop: 12, display: "grid", gridTemplateColumns: "1fr", gap: 10 }}>
      <div style={{
        display: "grid",
        gridTemplateColumns: isMobile ? "1fr" : "repeat(3, minmax(170px,1fr))",
        gap: 10,
        padding: isMobile ? "10px" : "12px",
        borderRadius: 12,
        border: `1px solid ${cs.border}2f`,
        background: "linear-gradient(160deg, rgba(255,255,255,0.02), rgba(255,255,255,0.005))",
      }}>
        <label style={{ fontSize: 11, color: cs.muted, display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontWeight: 700, letterSpacing: 0.3 }}>{isAr ? "وضع اللغة" : "Language Mode"}</span>
          <select value={quotePrefs.mode || "mixed"} onChange={(e) => setQuotePrefs((p) => ({ ...(p || {}), mode: e.target.value }))} style={{ background: "rgba(255,255,255,0.01)", border: `1px solid ${cs.border}aa`, borderRadius: 10, color: cs.text, padding: "9px 10px", outline: "none" }}>
            <option value="mixed" style={{ background: "#0f1118", color: "#e5e7eb" }}>{isAr ? "مختلط" : "Mixed"}</option>
            <option value="en" style={{ background: "#0f1118", color: "#e5e7eb" }}>English</option>
            <option value="ar" style={{ background: "#0f1118", color: "#e5e7eb" }}>العربية</option>
            <option value="islamic" style={{ background: "#0f1118", color: "#e5e7eb" }}>{isAr ? "إسلامي" : "Islamic"}</option>
            <option value="quran" style={{ background: "#0f1118", color: "#e5e7eb" }}>{isAr ? "قرآني" : "Quran"}</option>
          </select>
        </label>

        <label style={{ fontSize: 11, color: cs.muted, display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontWeight: 700, letterSpacing: 0.3 }}>{isAr ? "أقصى مرات الظهور" : "Max Show Count"}</span>
          <input type="number" min="1" max="30" value={quotePrefs.maxShowsPerQuote || 5} onChange={(e) => setQuotePrefs((p) => ({ ...(p || {}), maxShowsPerQuote: Math.max(1, Math.min(30, Number(e.target.value) || 1)) }))} style={{ background: "rgba(255,255,255,0.01)", border: `1px solid ${cs.border}aa`, borderRadius: 10, color: cs.text, padding: "9px 10px", appearance: "textfield" }} />
        </label>

        <label style={{ fontSize: 11, color: cs.muted, display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontWeight: 700, letterSpacing: 0.3 }}>{isAr ? "أيام التبريد" : "Cooldown Days"}</span>
          <input type="number" min="0" max="90" value={quotePrefs.cooldownDays || 7} onChange={(e) => setQuotePrefs((p) => ({ ...(p || {}), cooldownDays: Math.max(0, Math.min(90, Number(e.target.value) || 0)) }))} style={{ background: "rgba(255,255,255,0.01)", border: `1px solid ${cs.border}aa`, borderRadius: 10, color: cs.text, padding: "9px 10px", appearance: "textfield" }} />
        </label>

        <label style={{ fontSize: 11, color: cs.muted, display: "flex", alignItems: "center", gap: 8, paddingTop: isMobile ? 0 : 20 }}>
          <input type="checkbox" checked={!!quotePrefs.autoFetch} onChange={(e) => setQuotePrefs((p) => ({ ...(p || {}), autoFetch: e.target.checked }))} style={{ width: 16, height: 16, accentColor: accent }} />
          <span style={{ fontWeight: 600 }}>{isAr ? "تحميل تلقائي لكوتس جديدة" : "Auto Fetch New Quotes"}</span>
        </label>

        <label style={{ fontSize: 11, color: cs.muted, display: "flex", alignItems: "center", gap: 8 }}>
          <input type="checkbox" checked={quotePrefs.animationsEnabled !== false} onChange={(e) => setQuotePrefs((p) => ({ ...(p || {}), animationsEnabled: e.target.checked }))} style={{ width: 16, height: 16, accentColor: accent }} />
          <span style={{ fontWeight: 600 }}>{isAr ? "إظهار الأنيميشن" : "Enable Animations"}</span>
        </label>

        <label style={{ fontSize: 11, color: cs.muted, display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontWeight: 700, letterSpacing: 0.3 }}>{isAr ? "فاصل التحميل (أيام)" : "Fetch Interval (Days)"}</span>
          <input type="number" min="1" max="30" value={quotePrefs.autoFetchEveryDays || 3} onChange={(e) => setQuotePrefs((p) => ({ ...(p || {}), autoFetchEveryDays: Math.max(1, Math.min(30, Number(e.target.value) || 1)) }))} style={{ background: "rgba(255,255,255,0.01)", border: `1px solid ${cs.border}aa`, borderRadius: 10, color: cs.text, padding: "9px 10px", appearance: "textfield" }} />
        </label>

        <label style={{ fontSize: 11, color: cs.muted, display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontWeight: 700, letterSpacing: 0.3 }}>{isAr ? "مدة ظهور الكوت (دقائق)" : "Quote Duration (Minutes)"}</span>
          <input type="number" min="1" max="1440" value={quotePrefs.rotateEveryMinutes || 180} onChange={(e) => setQuotePrefs((p) => ({ ...(p || {}), rotateEveryMinutes: Math.max(1, Math.min(1440, Number(e.target.value) || 1)) }))} style={{ background: "rgba(255,255,255,0.01)", border: `1px solid ${cs.border}aa`, borderRadius: 10, color: cs.text, padding: "9px 10px", appearance: "textfield" }} />
        </label>

        <label style={{ fontSize: 11, color: cs.muted, display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontWeight: 700, letterSpacing: 0.3 }}>{isAr ? "أنيميشن الخلفية" : "Background Animation"}</span>
          <select value={quotePrefs.animationStyle || "aurora"} onChange={(e) => setQuotePrefs((p) => ({ ...(p || {}), animationStyle: e.target.value }))} style={{ background: "rgba(255,255,255,0.01)", border: `1px solid ${cs.border}aa`, borderRadius: 10, color: cs.text, padding: "9px 10px", outline: "none" }}>
            <option value="aurora" style={{ background: "#0f1118", color: "#e5e7eb" }}>{quoteAnimationConfig.label === "Aurora" ? "Aurora" : "أورورا"}</option>
            <option value="waves" style={{ background: "#0f1118", color: "#e5e7eb" }}>{isAr ? "موجات" : "Waves"}</option>
            <option value="glow" style={{ background: "#0f1118", color: "#e5e7eb" }}>{isAr ? "توهج" : "Glow"}</option>
            <option value="prism" style={{ background: "#0f1118", color: "#e5e7eb" }}>{isAr ? "بريزم" : "Prism"}</option>
            <option value="midnight" style={{ background: "#0f1118", color: "#e5e7eb" }}>{isAr ? "منتصف الليل" : "Midnight"}</option>
            <option value="nebula" style={{ background: "#0f1118", color: "#e5e7eb" }}>{isAr ? "سديم" : "Nebula"}</option>
            <option value="pulse" style={{ background: "#0f1118", color: "#e5e7eb" }}>{isAr ? "نبض" : "Pulse"}</option>
            <option value="glass" style={{ background: "#0f1118", color: "#e5e7eb" }}>{isAr ? "زجاج" : "Glass"}</option>
          </select>
        </label>

        <div style={{ gridColumn: isMobile ? "auto" : "1 / -1", display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(4, minmax(0, 1fr))", gap: 8 }}>
          {Object.entries({ aurora: isAr ? "أورورا" : "Aurora", waves: isAr ? "موجات" : "Waves", glow: isAr ? "توهج" : "Glow", prism: isAr ? "بريزم" : "Prism", midnight: isAr ? "منتصف الليل" : "Midnight", nebula: isAr ? "سديم" : "Nebula", pulse: isAr ? "نبض" : "Pulse", glass: isAr ? "زجاج" : "Glass" }).map(([key, label]) => {
            const selected = (quotePrefs.animationStyle || "aurora") === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setQuotePrefs((p) => ({ ...(p || {}), animationStyle: key }))}
                style={{
                  position: "relative",
                  overflow: "hidden",
                  borderRadius: 12,
                  border: `1px solid ${selected ? accent : cs.border}aa`,
                  background: quoteAnimationConfig.background,
                  minHeight: 52,
                  padding: "8px 10px",
                  color: cs.text,
                  cursor: "pointer",
                  textAlign: "left",
                  boxShadow: selected ? `0 8px 18px ${accent}1f` : "none",
                }}
              >
                <div style={{ position: "absolute", inset: 0, opacity: 0.55, pointerEvents: "none" }}>
                  <div style={{ position: "absolute", inset: 0, borderRadius: 12, background: `linear-gradient(90deg, transparent 0%, ${accent}22 45%, transparent 100%)`, animation: `quoteFlowLine ${Math.max(1.8, 4 / quoteAnimationSpeed)}s linear infinite` }} />
                </div>
                <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
                  <div style={{ fontSize: 11, fontWeight: 800 }}>{label}</div>
                  <div style={{ fontSize: 9, color: cs.muted, opacity: 0.9 }}>{selected ? (isAr ? "محدد" : "Selected") : (isAr ? "اضغط للاختيار" : "Tap to choose")}</div>
                </div>
              </button>
            );
          })}
        </div>

        <label style={{ fontSize: 11, color: cs.muted, display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontWeight: 700, letterSpacing: 0.3 }}>{isAr ? "نوع خط الكوت" : "Quote Font Family"}</span>
          <select value={quotePrefs.fontFamily || "ui"} onChange={(e) => setQuotePrefs((p) => ({ ...(p || {}), fontFamily: e.target.value }))} style={{ background: "rgba(255,255,255,0.01)", border: `1px solid ${cs.border}aa`, borderRadius: 10, color: cs.text, padding: "9px 10px", outline: "none" }}>
            <option value="ui" style={{ background: "#0f1118", color: "#e5e7eb" }}>{isAr ? "افتراضي" : "Default UI"}</option>
            <option value="display" style={{ background: "#0f1118", color: "#e5e7eb" }}>{isAr ? "احترافي" : "Display"}</option>
            <option value="serif" style={{ background: "#0f1118", color: "#e5e7eb" }}>{isAr ? "كلاسيكي" : "Serif"}</option>
            <option value="mono" style={{ background: "#0f1118", color: "#e5e7eb" }}>{isAr ? "أحادي" : "Monospace"}</option>
            <option value="arabic" style={{ background: "#0f1118", color: "#e5e7eb" }}>{isAr ? "عربي" : "Arabic"}</option>
          </select>
        </label>

        <label style={{ fontSize: 11, color: cs.muted, display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontWeight: 700, letterSpacing: 0.3 }}>{isAr ? "حجم خط الكوت" : "Quote Font Size"}</span>
          <input type="number" min="11" max="24" value={quoteFontSize} onChange={(e) => setQuotePrefs((p) => ({ ...(p || {}), fontSize: Math.max(11, Math.min(24, Number(e.target.value) || 11)) }))} style={{ background: "rgba(255,255,255,0.01)", border: `1px solid ${cs.border}aa`, borderRadius: 10, color: cs.text, padding: "9px 10px", appearance: "textfield" }} />
        </label>

        <label style={{ fontSize: 11, color: cs.muted, display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontWeight: 700, letterSpacing: 0.3 }}>{isAr ? "سرعة الأنيميشن" : "Animation Speed"}</span>
          <input type="range" min="0.5" max="3" step="0.1" value={quoteAnimationSpeed} onChange={(e) => setQuotePrefs((p) => ({ ...(p || {}), animationSpeed: Math.max(0.5, Math.min(3, Number(e.target.value) || 1)) }))} style={{ width: "100%", accentColor: accent }} />
        </label>

        <label style={{ fontSize: 11, color: cs.muted, display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontWeight: 700, letterSpacing: 0.3 }}>{isAr ? "شدة الخلفية" : "Animation Opacity"}</span>
          <input type="range" min="0.15" max="1" step="0.05" value={quoteAnimationOpacity} onChange={(e) => setQuotePrefs((p) => ({ ...(p || {}), animationOpacity: Math.max(0.15, Math.min(1, Number(e.target.value) || 1)) }))} style={{ width: "100%", accentColor: accent }} />
        </label>

        <div style={{ display: "flex", gap: 8, alignItems: "flex-end", flexWrap: "wrap" }}>
          <button
            onClick={async () => {
              setQuoteLoading(true);
              try { await fetchExternalQuotes(); } finally { setQuoteLoading(false); }
            }}
            style={{ background: `linear-gradient(135deg, ${accent}, ${accent}cc)`, border: "none", borderRadius: 10, color: "#fff", padding: "9px 14px", fontWeight: 800, cursor: "pointer", boxShadow: `0 8px 18px ${accent}33` }}
          >
            {quoteLoading ? (isAr ? "جارٍ التحميل..." : "Loading...") : (isAr ? "تحميل كوتس جديدة" : "Fetch New Quotes")}
          </button>
          <button
            onClick={() => setQuoteState((p) => ({ ...(p || {}), blockedIds: [] }))}
            style={{ background: "transparent", border: `1px solid ${cs.border}bb`, borderRadius: 10, color: cs.muted, padding: "9px 12px", fontWeight: 700, cursor: "pointer" }}
          >
            {isAr ? "إعادة الكوتس المخفية" : "Restore Hidden"}
          </button>
        </div>
      </div>

      <div style={{ marginTop: 2, border: `1px dashed ${cs.border}55`, borderRadius: 12, padding: isMobile ? "10px" : "12px" }}>
        <div style={{ fontSize: 11, fontWeight: 800, color: cs.muted, marginBottom: 10, letterSpacing: 0.5 }}>{isAr ? "إضافة كوت يدوي للمكتبة" : "Add Quote Manually"}</div>
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "2fr 1fr 1fr 1fr auto", gap: 8, alignItems: "center" }}>
          <input
            value={manualQuoteDraft.text}
            onChange={(e) => setManualQuoteDraft((p) => ({ ...p, text: e.target.value }))}
            placeholder={isAr ? "اكتب نص الكوت هنا..." : "Type quote text..."}
            style={{ background: "rgba(255,255,255,0.01)", border: `1px solid ${cs.border}aa`, borderRadius: 10, color: cs.text, padding: "9px 10px" }}
          />
          <input
            value={manualQuoteDraft.author}
            onChange={(e) => setManualQuoteDraft((p) => ({ ...p, author: e.target.value }))}
            placeholder={isAr ? "الكاتب" : "Author"}
            style={{ background: "rgba(255,255,255,0.01)", border: `1px solid ${cs.border}aa`, borderRadius: 10, color: cs.text, padding: "9px 10px" }}
          />
          <select value={manualQuoteDraft.lang} onChange={(e) => setManualQuoteDraft((p) => ({ ...p, lang: e.target.value }))} style={{ background: "rgba(255,255,255,0.01)", border: `1px solid ${cs.border}aa`, borderRadius: 10, color: cs.text, padding: "9px 10px" }}>
            <option value="en" style={{ background: "#0f1118", color: "#e5e7eb" }}>English</option>
            <option value="ar" style={{ background: "#0f1118", color: "#e5e7eb" }}>العربية</option>
          </select>
          <select value={manualQuoteDraft.category} onChange={(e) => setManualQuoteDraft((p) => ({ ...p, category: e.target.value }))} style={{ background: "rgba(255,255,255,0.01)", border: `1px solid ${cs.border}aa`, borderRadius: 10, color: cs.text, padding: "9px 10px" }}>
            <option value="motivational" style={{ background: "#0f1118", color: "#e5e7eb" }}>{isAr ? "تحفيزي" : "Motivational"}</option>
            <option value="islamic" style={{ background: "#0f1118", color: "#e5e7eb" }}>{isAr ? "إسلامي" : "Islamic"}</option>
            <option value="quran" style={{ background: "#0f1118", color: "#e5e7eb" }}>{isAr ? "قرآني" : "Quran"}</option>
          </select>
          <button
            onClick={addManualQuote}
            disabled={!String(manualQuoteDraft.text || "").trim()}
            style={{
              background: String(manualQuoteDraft.text || "").trim() ? accent : `${cs.border}66`,
              border: "none",
              borderRadius: 10,
              color: "#fff",
              padding: "9px 14px",
              fontWeight: 800,
              cursor: String(manualQuoteDraft.text || "").trim() ? "pointer" : "not-allowed",
            }}
          >
            {isAr ? "إضافة" : "Add"}
          </button>
        </div>
      </div>
    </div>
  );
}
