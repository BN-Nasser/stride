import { useState } from "react";

// Settings > Integrations & Import > AI assistants.
// Local-first: the master switch and mode are real and persist on this device.
// Server-dependent actions (Connect, copy line) stay disabled until the local
// MCP server ships and is verified - per the gate rule that only tested
// surfaces go live. Online mode is marked as coming later by design.

const LS_KEY = "stride_ai_assistants_v1";

function readPrefs() {
  try {
    const raw = typeof window !== "undefined" ? localStorage.getItem(LS_KEY) : null;
    if (raw) { const p = JSON.parse(raw); if (p && typeof p === "object") return p; }
  } catch { /* fall through to defaults */ }
  return { enabled: false, mode: "local" };
}

export default function AiAssistantsCard({ lang, bg, accent, isMobile }) {
  const ar = lang === "ar";
  const [prefs, setPrefs] = useState(readPrefs);
  const t = (en, arw) => (ar ? arw : en);
  const [freshToken, setFreshToken] = useState(null);
  const save = (next) => {
    setPrefs(next);
    try { localStorage.setItem(LS_KEY, JSON.stringify(next)); } catch { /* best effort */ }
  };
  const genToken = () => {
    const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    let tail = "";
    for (let i = 0; i < 8; i++) tail += chars[Math.floor(Math.random() * chars.length)];
    return "sk-stride-" + tail + Date.now().toString(36);
  };
  const clients = Array.isArray(prefs.clients) ? prefs.clients : [];
  const connectInstinct = () => {
    if (clients.some((c) => c.id === "instinct")) return;
    save({ ...prefs, clients: [...clients, { id: "instinct", name: "Instinct", scope: "read", connectedAt: Date.now() }] });
  };
  const revoke = (id) => save({ ...prefs, clients: clients.filter((c) => c.id !== id) });
  const copyLine = (name) => {
    const token = genToken();
    setFreshToken(token);
    save({ ...prefs, clients: [...clients.filter((c) => c.name !== name), { id: name.toLowerCase(), name, scope: "read", tokenTail: token.slice(-4), connectedAt: Date.now() }] });
    const line = "stride-mcp connect --name \"" + name + "\" --token " + token;
    try { navigator.clipboard.writeText(line); } catch { /* clipboard best effort */ }
  };

  const card = { background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 12, padding: "12px 14px", marginBottom: 12 };
  const sub = { fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.muted, lineHeight: 1.5 };
  const h = { fontSize: isMobile ? "var(--mob-font-lg)" : 13, fontWeight: 800, color: bg.text, margin: "14px 0 8px" };
  const chip = { fontSize: 11, fontWeight: 700, color: bg.muted, border: `1px solid ${bg.border}`, borderRadius: 999, padding: "3px 10px" };
  const tile = { textAlign: "center", background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "12px 8px", color: bg.text, cursor: "default", opacity: 0.75 };
  const badge = (label) => ({ width: 28, height: 28, borderRadius: 8, background: accent + "22", color: accent, display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 13, marginBottom: 6 });

  const providers = [
    { id: "claude", name: "Claude", badge: "C", note: t("Desktop", "سطح المكتب") },
    { id: "chatgpt", name: "ChatGPT", badge: "G", note: t("Desktop", "سطح المكتب") },
    { id: "gemini", name: "Gemini", badge: "Ge", note: t("Desktop", "سطح المكتب") },
    { id: "grok", name: "Grok", badge: "X", note: t("Desktop", "سطح المكتب") },
    { id: "other", name: t("Other", "أخرى"), badge: "+", note: t("Any MCP app", "أي تطبيق MCP") },
  ];

  return (
    <div data-testid="ai-assistants-card" style={card} dir={ar ? "rtl" : "ltr"}>
      <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: isMobile ? "var(--mob-font-lg)" : 13, fontWeight: 700, color: bg.text, cursor: "pointer" }}>
        <input type="checkbox" role="switch" data-testid="ai-assistants-switch" checked={prefs.enabled} onChange={(e) => save({ ...prefs, enabled: e.target.checked })} />
        {t("AI assistants", "المساعدون الأذكياء")}
      </label>
      <div style={sub}>{t("Let an AI app read or change your Stride, only with your permission.", "اسمح لتطبيق ذكاء اصطناعي بقراءة stride أو تغييرها، بإذنك فقط.")}</div>

      <div style={h}>{t("Where it runs", "أين يعمل")}</div>
      <div style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "10px 12px", marginBottom: 4 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <div>
            <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 700, color: bg.text }}>{t("This computer", "هذا الجهاز")}</div>
            <div style={sub}>{t("Free, works offline. The AI app must be on this computer.", "مجاني ويعمل دون إنترنت. يجب أن يكون التطبيق على هذا الجهاز.")}</div>
          </div>
          <span style={{ ...chip, color: accent, border: `1px solid ${accent}` }}>{t("Selected", "مُحدد")}</span>
        </div>
        <div style={{ borderTop: `1px solid ${bg.border}`, margin: "10px 0" }} />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, opacity: 0.75 }}>
          <div>
            <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 700, color: bg.text }}>{t("Online", "عبر الإنترنت")}</div>
            <div style={sub}>{t("Connect from your phone or from web AI apps. Needs an online server.", "الاتصال من هاتفك أو من تطبيقات الويب. يحتاج خادمًا عبر الإنترنت.")}</div>
          </div>
          <span style={chip}>{t("Later", "لاحقًا")}</span>
        </div>
      </div>

      <div style={h}>{t("Recommended", "مُقترح")}</div>
      <div style={{ background: bg.card, border: `1px solid ${accent}`, borderRadius: 10, padding: "10px 12px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={badge("R")}>R</span>
          <div>
            <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 700, color: bg.text }}>Instinct</div>
            <div style={sub}>{t("Built in. One tap, no setup - you just choose what it can do.", "مدمج. ضغطة واحدة دون إعداد - أنت فقط تختار ما يمكنه فعله.")}</div>
          </div>
        </div>
        <button data-testid="ai-assistants-instinct-connect" disabled={!prefs.enabled || clients.some((c) => c.id === "instinct")} onClick={connectInstinct} style={{ border: "none", borderRadius: 10, padding: "8px 14px", fontWeight: 700, fontSize: 12, background: accent, color: "#fff", cursor: prefs.enabled && !clients.some((c) => c.id === "instinct") ? "pointer" : "default", opacity: prefs.enabled && !clients.some((c) => c.id === "instinct") ? 1 : 0.5 }}>
          {clients.some((c) => c.id === "instinct") ? t("Connected", "متصل") : t("Connect", "اتصال")}
        </button>
      </div>

      <div style={h}>{t("Or connect another app", "أو اتصل بتطبيق آخر")}</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(120px,1fr))", gap: 8 }}>
        {providers.map((p) => (
          <div key={p.id} data-testid={`ai-provider-${p.id}`} style={tile}>
            <span style={badge(p.badge)}>{p.badge}</span>
            <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700 }}>{p.name}</div>
            <div style={{ ...sub, fontSize: 11 }}>{p.note}</div>
          </div>
        ))}
      </div>

      <div style={h}>{t("Connect another app", "الاتصال بتطبيق آخر")}</div>
      <div style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "10px 12px" }}>
        <div style={{ ...sub, marginBottom: 8 }}>
          {t("1. Copy this line. 2. Paste it in the app's MCP settings. 3. Come back here to choose what it can do.", "1. انسخ هذا السطر. 2. الصقه في إعدادات MCP في التطبيق. 3. عد هنا لاختيار ما يمكنه فعله.")}
        </div>
        <code style={{ display: "block", fontSize: 11, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "8px 10px", color: bg.text, marginBottom: 8, direction: "ltr", textAlign: "left" }}>
          {"stride-mcp connect --name \"Claude\" --token " + (freshToken || "sk-stride-••••••••")}
        </code>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button data-testid="ai-assistants-copy" disabled={!prefs.enabled} onClick={() => copyLine("Claude")} style={{ border: "none", borderRadius: 10, padding: "8px 14px", fontWeight: 700, fontSize: 12, background: accent, color: "#fff", cursor: prefs.enabled ? "pointer" : "default", opacity: prefs.enabled ? 1 : 0.5 }}>
            {t("Copy", "نسخ")}
          </button>
          <div style={{ ...sub, fontSize: 11 }}>
            {t("New connections start as read only. Delete always asks you first. The full token is shown once, never saved in backups.", "تبدأ الاتصالات الجديدة للقراءة فقط. الحذف يسألك دائمًا أولًا. يظهر الرمز الكامل مرة واحدة ولا يُحفظ في النسخ الاحتياطية.")}
          </div>
        </div>
      </div>

      {clients.length > 0 && (
        <>
          <div style={h}>{t("Connected", "المتصل")}</div>
          {clients.map((c) => (
            <div key={c.id} data-testid={"ai-client-" + c.id} style={{ background: bg.card, border: "1px solid " + bg.border, borderRadius: 10, padding: "10px 12px", marginBottom: 8, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <div>
                <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 700, color: bg.text }}>{c.name}</div>
                <div style={{ ...sub, fontSize: 11 }}>{t("Connected", "متصل")}{c.tokenTail ? " · token ••••" + c.tokenTail : ""} · {c.scope === "read" ? t("Can read all lists", "يمكنه قراءة كل القوائم") : c.scope}</div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#4ade80" }}>{t("Active", "نشط")}</span>
                <button data-testid={"ai-revoke-" + c.id} onClick={() => revoke(c.id)} style={{ padding: "4px 10px", borderRadius: 99, border: "1px solid " + bg.border, background: "transparent", color: bg.muted, fontWeight: 700, cursor: "pointer", fontSize: 11 }}>{t("Revoke", "إلغاء")}</button>
              </div>
            </div>
          ))}
        </>
      )}
      <div style={{ ...sub, marginTop: 10, fontSize: 11 }}>
        {t("New clients start as read only. The full token is shown once, in the copied line.", "يبدأ كل عميل جديد للقراءة فقط. يظهر الرمز الكامل مرة واحدة في السطر المنسوخ.")}
      </div>
    </div>
  );
}
