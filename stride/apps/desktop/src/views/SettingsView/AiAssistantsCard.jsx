import { useState, useEffect } from "react";

// Settings > Integrations & Import > AI assistants.
// Local-first: the master switch, client grants and tokens persist in the app
// store (mlpv4_mcp_grants via the desktop storage bridge, localStorage as the
// web fallback), which is the same store the local MCP server enforces against.
// Online mode is marked as coming later by design.

const LS_KEY = "stride_ai_assistants_v1";
const GRANTS_KEY = "mlpv4_mcp_grants";
const storeBridge = () => (typeof window !== "undefined" && window.storage && window.storage.get && window.storage.set) ? window.storage : null;

function readPrefs() {
  try {
    const raw = typeof window !== "undefined" ? localStorage.getItem(LS_KEY) : null;
    if (raw) { const p = JSON.parse(raw); if (p && typeof p === "object") return p; }
  } catch { /* fall through to defaults */ }
  return { enabled: false, mode: "local" };
}

async function sha256Hex(s) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export default function AiAssistantsCard({ lang, bg, accent, isMobile }) {
  const ar = lang === "ar";
  const [prefs, setPrefs] = useState(readPrefs);
  const t = (en, arw) => (ar ? arw : en);
  const [freshLine, setFreshLine] = useState(null);
  const [doctor, setDoctor] = useState(null);
  // The store file is the source of truth the server enforces: adopt it on mount.
  useEffect(() => {
    const sb = storeBridge();
    if (!sb) return;
    let live = true;
    sb.get(GRANTS_KEY).then((r) => {
      if (!live || !r || !r.value) return;
      try {
        const g = JSON.parse(r.value);
        if (g && typeof g === "object") setPrefs((p) => ({ ...p, enabled: Boolean(g.enabled), clients: Array.isArray(g.clients) ? g.clients : p.clients }));
      } catch { /* keep localStorage state */ }
    }).catch(() => {});
    return () => { live = false; };
  }, []);
  const save = (next) => {
    setPrefs(next);
    try { localStorage.setItem(LS_KEY, JSON.stringify(next)); } catch { /* best effort */ }
    const sb = storeBridge();
    if (sb) {
      const grants = { enabled: Boolean(next.enabled), clients: (Array.isArray(next.clients) ? next.clients : []).map((c) => ({ id: c.id, name: c.name, scope: c.scope, tokenHash: c.tokenHash || null, tokenTail: c.tokenTail || null, createdAt: c.connectedAt || Date.now() })) };
      sb.set(GRANTS_KEY, JSON.stringify(grants)).catch(() => {});
    }
  };
  const genToken = () => {
    const bytes = new Uint8Array(18);
    crypto.getRandomValues(bytes);
    const b64 = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return "sk-stride-" + b64;
  };
  const clients = Array.isArray(prefs.clients) ? prefs.clients : [];
  const connectInstinct = () => {
    if (clients.some((c) => c.id === "instinct")) return;
    save({ ...prefs, clients: [...clients, { id: "instinct", name: "Instinct", scope: "read", connectedAt: Date.now() }] });
  };
  const revoke = (id) => save({ ...prefs, clients: clients.filter((c) => c.id !== id) });
  const copyLine = async (name) => {
    const token = genToken();
    const tokenHash = await sha256Hex(token);
    save({ ...prefs, clients: [...clients.filter((c) => c.name !== name), { id: name.toLowerCase(), name, scope: "read", tokenHash, tokenTail: token.slice(-4), connectedAt: Date.now() }] });
    let line = "stride-mcp connect --name \"" + name + "\" --token " + token;
    // On the desktop app the line is the real, tested command for this device.
    if (typeof window !== "undefined" && window.strideDesktop && window.strideDesktop.mcpGetConnectInfo) {
      try {
        const info = await window.strideDesktop.mcpGetConnectInfo();
        if (info && info.serverPath && info.storePath) {
          line = "ELECTRON_RUN_AS_NODE=1 \"" + info.nodePath + "\" \"" + info.serverPath + "\" --store \"" + info.storePath + "\" --require-token --token " + token;
        }
      } catch { /* fall back to the generic line */ }
    }
    setFreshLine(line);
    try { await navigator.clipboard.writeText(line); } catch { /* clipboard best effort */ }
  };
  const toggleEnabled = async (enabled) => {
    save({ ...prefs, enabled });
    if (enabled && typeof window !== "undefined" && window.strideDesktop && window.strideDesktop.mcpDoctor) {
      try {
        const r = await window.strideDesktop.mcpDoctor();
        setDoctor(r && r.ok ? "ok" : (r && r.detail) || "failed");
      } catch (e) { setDoctor(String((e && e.message) || e)); }
    } else if (!enabled) setDoctor(null);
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
        <input type="checkbox" role="switch" data-testid="ai-assistants-switch" checked={prefs.enabled} onChange={(e) => toggleEnabled(e.target.checked)} />
        {t("AI assistants", "المساعدون الأذكياء")}
      </label>
      <div style={sub}>{t("Let an AI app read or change your Stride, only with your permission.", "اسمح لتطبيق ذكاء اصطناعي بقراءة stride أو تغييرها، بإذنك فقط.")}</div>
      {doctor && (
        <div data-testid="ai-assistants-doctor" style={{ ...sub, fontSize: 11, marginTop: 4, color: doctor === "ok" ? "#4ade80" : "#f87171" }}>
          {doctor === "ok" ? t("Local server verified on this device.", "تم التحقق من الخادم المحلي على هذا الجهاز.") : t("Local server check failed: ", "فشل فحص الخادم المحلي: ") + doctor}
        </div>
      )}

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
        <code style={{ display: "block", fontSize: 11, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "8px 10px", color: bg.text, marginBottom: 8, direction: "ltr", textAlign: "left", overflowWrap: "anywhere" }}>
          {freshLine || "stride-mcp connect --name \"Claude\" --token sk-stride-••••••••"}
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
