// Quotes settings card (approved preview 2026-12-05): master toggle, live
// widget preview, theme + background pickers, attribution-line toggle, source
// choice and the user's own quotes list. Reads/writes the shared
// mlpv4_quotes_* keys via quotesPrefsStore so the TodayView widget and the
// existing quote settings panel stay in sync.
import React, { useMemo, useState } from "react";
import { useQuotePrefs, useQuotesLibrary } from "../../utils/stores/quotesPrefsStore";
import {
  QUOTE_WIDGET_THEMES,
  QUOTE_WIDGET_BACKGROUNDS,
  themeById,
  backgroundById,
  clampWidgetHeight,
  isManualQuote,
  quoteAttribution,
  addManualQuoteToLibrary,
  removeQuoteFromLibrary,
} from "../../utils/stores/quotesWidgetModel";

const Switch = ({ on, onClick, accent, border }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={!!on}
    style={{
      width: 44, height: 24, borderRadius: 12, border: `1px solid ${on ? accent : border}`,
      background: on ? accent : "transparent", position: "relative", cursor: "pointer", flex: "none", padding: 0,
    }}
  >
    <span style={{
      position: "absolute", top: 3, insetInlineStart: on ? 23 : 3, width: 18, height: 18,
      borderRadius: "50%", background: "#fff", transition: "inset-inline-start 120ms ease",
    }} />
  </button>
);

export function QuotesSettingsCardView({ lang, bg, accent, isMobile, quotePrefs, setQuotePrefs, myQuotes, sampleQuote, onAddQuote, onDeleteQuote, draft, setDraft }) {
  const ar = lang === "ar";
  const prefs = quotePrefs || {};
  const theme = themeById(prefs.widgetTheme);
  const background = backgroundById(prefs.widgetBackground);
  const height = clampWidgetHeight(prefs.widgetHeight);
  const showSource = prefs.showSourceLine !== false;
  const source = prefs.source || "mixed";
  const enabled = prefs.enabled !== false;
  const fontSize = Math.max(11, Math.min(24, Number(prefs.fontSize) || 15));

  const card = { background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 16, padding: isMobile ? 14 : 18, display: "flex", flexDirection: "column", gap: 10 };
  const h4 = { fontSize: 12, color: bg.muted, margin: "6px 4px 0", fontWeight: 700 };
  const box = { background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 14, padding: "0 14px" };
  const row = { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "11px 0", borderTop: `1px solid ${bg.border}`, gap: 10 };
  const pill = (on) => ({
    fontSize: 11, borderRadius: 999, padding: "3px 10px", flex: "none", cursor: "pointer",
    color: on ? accent : bg.muted, border: `1px solid ${on ? accent + "88" : bg.border}`, background: "transparent",
  });
  const set = (patch) => setQuotePrefs((p) => ({ ...(p || {}), ...patch }));

  const swatchGrid = { display: "grid", gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : "repeat(4, 1fr)", gap: 10 };
  const swatch = (css, on, label) => (
    <button
      key={label}
      type="button"
      onClick={() => {}}
      style={{
        height: 56, borderRadius: 12, border: `2px solid ${on ? accent : "transparent"}`, position: "relative",
        overflow: "hidden", background: css, cursor: "pointer", padding: 0,
      }}
    >
      <span style={{ position: "absolute", bottom: 5, insetInlineEnd: 8, fontSize: 9.5, color: "#fff", opacity: 0.9, textShadow: "0 1px 2px #0008" }}>{label}</span>
    </button>
  );

  const sourceOptions = [
    { id: "mine", label: ar ? "اقتباساتي بس" : "My quotes only", sub: ar ? "تتناوب من اللي كتبته إنت." : "Rotates through what you wrote." },
    { id: "mixed", label: ar ? "اقتباساتي + المقترحة" : "My quotes + suggested", sub: ar ? "مزيج من عندك ومن مكتبة سترايد." : "A mix of yours and the Stride library." },
    { id: "suggested", label: ar ? "المقترحة بس" : "Suggested only", sub: "" },
  ];

  return (
    <div style={card} dir={ar ? "rtl" : "ltr"} data-testid="quotes-settings-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontSize: 14, fontWeight: 800, color: bg.text }}>{ar ? "اقتباسات التحفيز" : "Motivational quotes"}</div>
        <Switch on={enabled} accent={accent} border={bg.border} onClick={() => set({ enabled: !enabled })} />
      </div>
      <div style={{ fontSize: 11, color: bg.muted }}>{ar ? "اقتباس يتجدد كل يوم في لوحتك، بشكل يناسبك." : "A quote that renews every day on your board, the way you like it."}</div>

      <div style={h4}>{ar ? "المعاينة - العرض كامل، اسحب الحافة السفلية لتغيير السُمك" : "Preview - full width, drag the bottom edge to change the thickness"}</div>
      <div
        data-testid="quotes-preview"
        style={{
          borderRadius: 16, padding: "22px 20px", textAlign: "center", background: background.css,
          border: `1px solid ${theme.accent}55`, position: "relative", width: "100%", minHeight: height,
          display: "flex", flexDirection: "column", justifyContent: "center", boxSizing: "border-box",
        }}
      >
        <span style={{ position: "absolute", top: 8, insetInlineStart: 10, fontSize: 9.5, color: theme.accent, opacity: 0.75 }}>{ar ? "ودجت الرئيسية" : "Home widget"}</span>
        <div style={{ fontSize: 14.5, fontWeight: 700, lineHeight: 1.9, color: theme.text }}>
          {sampleQuote ? `"${sampleQuote.text}"` : (ar ? "..." : "...")}
        </div>
        {showSource && sampleQuote && (
          <div data-testid="quotes-preview-attribution" style={{ fontSize: 11, color: theme.accent, marginTop: 8, opacity: 0.85 }}>
            - {quoteAttribution(sampleQuote, ar)}
          </div>
        )}
        <span style={{ position: "absolute", bottom: 6, left: "50%", transform: "translateX(-50%)", width: 48, height: 5, borderRadius: 3, background: "#aab3c2", opacity: 0.6 }} />
      </div>

      <div style={h4}>{ar ? "الشكل" : "Theme"}</div>
      <div style={swatchGrid}>
        {QUOTE_WIDGET_THEMES.map((t) => (
          <span key={t.id} onClick={() => set({ widgetTheme: t.id })} style={{ display: "contents" }} data-testid={`quote-theme-${t.id}`}>
            {swatch(t.swatch, theme.id === t.id, ar ? t.label.ar : t.label.en)}
          </span>
        ))}
      </div>

      <div style={h4}>{ar ? "الخلفية" : "Background"}</div>
      <div style={swatchGrid}>
        {QUOTE_WIDGET_BACKGROUNDS.map((b) => (
          <span key={b.id} onClick={() => set({ widgetBackground: b.id })} style={{ display: "contents" }} data-testid={`quote-bg-${b.id}`}>
            {swatch(b.css, background.id === b.id, ar ? b.label.ar : b.label.en)}
          </span>
        ))}
      </div>

      <div style={{ ...box, marginTop: 10 }}>
        <div style={{ ...row, borderTop: 0 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: bg.text }}>{ar ? "إظهار السطر الصغير تحت الاقتباس" : "Show the small line under the quote"}</div>
            <div style={{ fontSize: 11, color: bg.muted, marginTop: 2 }}>{ar ? 'اسم المصدر أو "من اقتباساتي".' : 'The source name or "From my quotes".'}</div>
          </div>
          <button type="button" data-testid="quote-source-line-toggle" style={pill(showSource)} onClick={() => set({ showSourceLine: !showSource })}>
            {showSource ? (ar ? "شغال" : "On") : (ar ? "مطفي" : "Off")}
          </button>
        </div>
      </div>

      <div style={{ ...box, marginTop: 10 }}>
        <div style={{ ...row, borderTop: 0 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: bg.text }}>{ar ? "حجم خط الجملة" : "Quote font size"}</div>
            <div style={{ fontSize: 11, color: bg.muted, marginTop: 2 }}>{fontSize}px</div>
          </div>
          <input type="range" min="11" max="24" step="1" value={fontSize} data-testid="quote-font-size" aria-label={ar ? "حجم خط الجملة" : "Quote font size"} onChange={(e) => set({ fontSize: Number(e.target.value) })} style={{ flex: 1, maxWidth: 220, accentColor: accent }} />
        </div>
      </div>

      <div style={h4}>{ar ? "المصدر" : "Source"}</div>
      <div style={box}>
        {sourceOptions.map((o, i) => (
          <div key={o.id} style={{ ...row, borderTop: i === 0 ? 0 : row.borderTop }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: bg.text }}>{o.label}</div>
              {o.sub ? <div style={{ fontSize: 11, color: bg.muted, marginTop: 2 }}>{o.sub}</div> : null}
            </div>
            <button type="button" data-testid={`quote-source-${o.id}`} style={pill(source === o.id)} onClick={() => set({ source: o.id })}>
              {source === o.id ? (ar ? "مختار" : "Selected") : " "}
            </button>
          </div>
        ))}
      </div>

      <div style={h4}>{ar ? "اقتباساتي" : "My quotes"}</div>
      <div style={box}>
        {myQuotes.length === 0 && (
          <div style={{ ...row, borderTop: 0, justifyContent: "flex-start" }}>
            <div style={{ fontSize: 11, color: bg.muted }}>{ar ? "لسه مفيش اقتباسات منك. اكتب أول واحد تحت." : "No quotes of yours yet. Write your first one below."}</div>
          </div>
        )}
        {myQuotes.map((q, i) => (
          <div key={q.id} style={{ ...row, borderTop: i === 0 ? 0 : row.borderTop }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: bg.text }}>"{q.text}"</div>
            <button type="button" data-testid={`quote-delete-${q.id}`} style={{ ...pill(false), color: "#ef4444" }} onClick={() => onDeleteQuote(q.id)}>
              {ar ? "حذف" : "Delete"}
            </button>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") onAddQuote(); }}
          placeholder={ar ? "اكتب اقتباس جديد..." : "Write a new quote..."}
          style={{ flex: 1, minWidth: 160, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "10px 12px", fontSize: 12.5, color: bg.text, outline: "none" }}
        />
        <button
          type="button"
          data-testid="quote-add"
          onClick={onAddQuote}
          disabled={!String(draft || "").trim()}
          style={{
            background: String(draft || "").trim() ? accent : `${bg.border}66`, color: "#fff", border: "none",
            borderRadius: 9, padding: "8px 16px", fontSize: 12.5, fontWeight: 600,
            cursor: String(draft || "").trim() ? "pointer" : "not-allowed",
          }}
        >
          {ar ? "إضافة" : "Add"}
        </button>
      </div>
      <div style={{ fontSize: 11, color: bg.muted, lineHeight: 1.6 }}>
        {ar
          ? "الودجت متاح على لوحة التطبيق في الديسكتوب والويب، عرضه كامل ثابت وبتحكم في سُمكه بسحب الحافة السفلية. ودجت الشاشة الرئيسية للموبايل جاي في مرحلة الموبايل."
          : "The widget lives on the in-app home board on desktop and web. Its width stays full; drag the bottom edge to change its thickness. A native phone home-screen widget comes with the mobile stage."}
      </div>
    </div>
  );
}

export default function QuotesSettingsCard({ lang, bg, accent, isMobile }) {
  const [quotePrefs, setQuotePrefs] = useQuotePrefs();
  const [library, setLibrary] = useQuotesLibrary();
  const [draft, setDraft] = useState("");
  const ar = lang === "ar";

  const myQuotes = useMemo(() => (Array.isArray(library) ? library : []).filter(isManualQuote), [library]);

  const sampleQuote = useMemo(() => {
    const lib = Array.isArray(library) ? library : [];
    const source = quotePrefs?.source || "mixed";
    const manual = lib.filter(isManualQuote);
    const suggested = lib.filter((q) => !isManualQuote(q));
    if (source === "mine") return manual[0] || null;
    if (source === "suggested") return suggested[0] || null;
    return manual[0] || suggested[0] || null;
  }, [library, quotePrefs?.source]);

  const onAddQuote = () => {
    const text = String(draft || "").trim();
    if (!text) return;
    const { list, added } = addManualQuoteToLibrary(library, { text, author: "", lang: ar ? "ar" : "en", category: "motivational" });
    if (added) {
      setLibrary(list);
      setDraft("");
    }
  };

  const onDeleteQuote = (id) => setLibrary((l) => removeQuoteFromLibrary(l, id));

  return (
    <QuotesSettingsCardView
      lang={lang}
      bg={bg}
      accent={accent}
      isMobile={isMobile}
      quotePrefs={quotePrefs}
      setQuotePrefs={setQuotePrefs}
      myQuotes={myQuotes}
      sampleQuote={sampleQuote}
      onAddQuote={onAddQuote}
      onDeleteQuote={onDeleteQuote}
      draft={draft}
      setDraft={setDraft}
    />
  );
}
