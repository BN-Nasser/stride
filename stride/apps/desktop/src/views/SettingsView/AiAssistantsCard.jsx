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
  const [provider, setProvider] = useState("claude");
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
      const grants = { enabled: Boolean(next.enabled), clients: (Array.isArray(next.clients) ? next.clients : []).map((c) => ({ id: c.id, name: c.name, scope: c.scope, perms: c.perms || null, listPerms: c.listPerms || null, tokenHash: c.tokenHash || null, tokenTail: c.tokenTail || null, createdAt: c.connectedAt || Date.now() })) };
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
  const effPerms = (c, listId) => {
    const base = c.perms && typeof c.perms === "object"
      ? { read: c.perms.read !== false, create: !!c.perms.create, edit: !!c.perms.edit, delete: !!c.perms.delete }
      : (c.scope === "write" ? { read: true, create: true, edit: true, delete: true } : { read: true, create: false, edit: false, delete: false });
    if (listId == null) return base;
    const o = (c.listPerms && (c.listPerms[listId] || c.listPerms.default)) || {};
    return { ...base, ...o };
  };
  const togglePerm = (clientId, listId, col) => {
    save({ ...prefs, clients: clients.map((c) => {
      if (c.id !== clientId) return c;
      if (listId == null) { const cur = effPerms(c, null); return { ...c, perms: { ...cur, [col]: !cur[col] } }; }
      const cur = effPerms(c, listId);
      const lp = { ...(c.listPerms || {}) };
      lp[listId] = { ...(lp[listId] || {}), [col]: !cur[col] };
      return { ...c, listPerms: lp };
    }) });
  };
  const decide = async (id, decision) => {
    const sb = storeBridge();
    if (!sb) return;
    try {
      const r = await sb.get("mlpv4_mcp_approvals");
      const cur = r && r.value ? JSON.parse(r.value) : {};
      await sb.set("mlpv4_mcp_approvals", JSON.stringify({ ...(cur && typeof cur === "object" && !Array.isArray(cur) ? cur : {}), [id]: { decision, at: Date.now() } }));
      const p = { ...pending }; delete p[id]; setPending(p);
    } catch { /* the server times the request out on its own */ }
  };
  const [freshInstinctLine, setFreshInstinctLine] = useState(null);
  const connectInstinct = async () => {
    if (clients.some((c) => c.id === "rafiq" || c.id === "instinct")) return;
    const token = genToken();
    const tokenHash = await sha256Hex(token);
    save({ ...prefs, clients: [...clients, { id: "rafiq", name: "Rafiq", scope: "read", tokenHash, tokenTail: token.slice(-4), connectedAt: Date.now() }] });
    const line = await buildConfig(token);
    setFreshInstinctLine(line);
    try { await navigator.clipboard.writeText(line); } catch { /* clipboard best effort */ }
  };
  const revoke = (id) => save({ ...prefs, clients: clients.filter((c) => c.id !== id) });
  const buildConfig = async (token) => {
    let info = null;
    if (typeof window !== "undefined" && window.strideDesktop && window.strideDesktop.mcpGetConnectInfo) {
      try { info = await window.strideDesktop.mcpGetConnectInfo(); } catch { /* generic below */ }
    }
    const server = info && info.serverPath ? {
      command: info.nodePath,
      args: [info.serverPath, "--store", info.storePath, "--require-token"],
      env: { ELECTRON_RUN_AS_NODE: "1", STRIDE_MCP_TOKEN: token },
    } : { command: "stride-mcp", args: ["--require-token"], env: { STRIDE_MCP_TOKEN: token } };
    return JSON.stringify({ mcpServers: { stride: server } }, null, 2);
  };
  const testConnection = async () => {
    if (typeof window === "undefined" || !window.strideDesktop || !window.strideDesktop.mcpDoctor) { setDoctor(t("Desktop app only.", "في تطبيق سطح المكتب فقط.")); return; }
    setDoctor("...");
    try {
      const r = await window.strideDesktop.mcpDoctor();
      setDoctor(r && r.ok ? "ok" + (r.tools ? ":" + r.tools : "") : (r && r.detail) || "failed");
    } catch (e) { setDoctor(String((e && e.message) || e)); }
  };
  const copyLine = async (name) => {
    const token = genToken();
    const tokenHash = await sha256Hex(token);
    save({ ...prefs, clients: [...clients.filter((c) => c.name !== name), { id: name.toLowerCase(), name, scope: "read", tokenHash, tokenTail: token.slice(-4), connectedAt: Date.now() }] });
    const line = await buildConfig(token);
    setFreshLine(line);
    try { await navigator.clipboard.writeText(line); } catch { /* clipboard best effort */ }
  };
  const [expanded, setExpanded] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [pending, setPending] = useState({});
  const [activity, setActivity] = useState([]);
  // Poll the store for task tracks, pending approval requests and the activity
  // log so the permissions panel mirrors what the MCP server sees.
  useEffect(() => {
    const sb = storeBridge();
    if (!sb) return;
    let live = true;
    const readJson = async (k, dflt) => { try { const r = await sb.get(k); if (r && r.value) { const v = JSON.parse(r.value); return v == null ? dflt : v; } } catch { /* keep default */ } return dflt; };
    const poll = async () => {
      const folders = await readJson("mlpv4_folders", []);
      const pend = await readJson("mlpv4_mcp_pending", {});
      const act = await readJson("mlpv4_mcp_activity", []);
      if (!live) return;
      if (Array.isArray(folders)) setTracks(folders.map((f) => ({ id: f.id, name: f.name })).filter((f) => f.id != null));
      if (pend && typeof pend === "object" && !Array.isArray(pend)) setPending(pend);
      if (Array.isArray(act)) setActivity(act);
    };
    poll();
    const iv = setInterval(poll, 3000);
    return () => { live = false; clearInterval(iv); };
  }, []);
  const toggleEnabled = async (enabled) => {
    save({ ...prefs, enabled });
    if (enabled && typeof window !== "undefined" && window.strideDesktop && window.strideDesktop.mcpDoctor) {
      try {
        const r = await window.strideDesktop.mcpDoctor();
        setDoctor(r && r.ok ? "ok" + (r.tools ? ":" + r.tools : "") : (r && r.detail) || "failed");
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
    { id: "claude", name: "Claude", badge: "C", note: t("Desktop / Code", "سطح المكتب / Code"), where: t("Paste into claude_desktop_config.json (Settings > Developer), then restart Claude.", "الصق في claude_desktop_config.json (الإعدادات > المطوّر) ثم أعد تشغيل Claude.") },
    { id: "gemini", name: "Gemini", badge: "Ge", note: t("Gemini CLI", "Gemini CLI"), where: t("Paste into ~/.gemini/settings.json, then restart Gemini CLI.", "الصق في ~/.gemini/settings.json ثم أعد تشغيل Gemini CLI.") },
    { id: "rafiq", name: "Rafiq", badge: "R", note: t("This computer", "هذا الجهاز"), where: t("Give this config to Rafiq on this computer.", "ادّي الإعداد ده لـRafiq على الجهاز ده.") },
    { id: "chatgpt", name: "ChatGPT", badge: "G", note: t("Codex only", "Codex فقط"), where: t("The ChatGPT app cannot use local MCP; use Codex or another MCP client on this computer.", "تطبيق ChatGPT ما يقدرش يستخدم MCP محلي؛ استخدم Codex أو عميل MCP آخر على الجهاز ده.") },
    { id: "other", name: t("Other", "أخرى"), badge: "+", note: t("Any MCP app", "أي تطبيق MCP"), where: t("Paste into the app's MCP settings (stdio server).", "الصق في إعدادات MCP في التطبيق (خادم stdio).") },
  ];
  const selectedProvider = providers.find((x) => x.id === provider) || providers[0];
  const lastActivity = activity.length ? activity[activity.length - 1] : null;

  return (
    <div data-testid="ai-assistants-card" style={card} dir={ar ? "rtl" : "ltr"}>
      <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: isMobile ? "var(--mob-font-lg)" : 13, fontWeight: 700, color: bg.text, cursor: "pointer" }}>
        <input type="checkbox" role="switch" data-testid="ai-assistants-switch" checked={prefs.enabled} onChange={(e) => toggleEnabled(e.target.checked)} />
        {t("AI assistants", "المساعدون الأذكياء")}
      </label>
      <div style={sub}>{t("Let an AI app read or change your Stride, only with your permission.", "اسمح لتطبيق ذكاء اصطناعي بقراءة stride أو تغييرها، بإذنك فقط.")}</div>
      {doctor && (
        <div data-testid="ai-assistants-doctor" style={{ ...sub, fontSize: 11, marginTop: 4, color: doctor.startsWith("ok") ? "#4ade80" : "#f87171" }}>
          {doctor.startsWith("ok") ? t("Local server verified on this device", "تم التحقق من الخادم المحلي على هذا الجهاز") + (doctor.includes(":") ? " \u00b7 " + doctor.split(":")[1] + t(" tools.", " أداة.") : ".") : t("Local server check failed: ", "فشل فحص الخادم المحلي: ") + doctor}
        </div>
      )}

      <div data-testid="ai-assistants-status" style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: 8 }}>
        <span style={{ ...chip, color: prefs.enabled ? "#4ade80" : bg.muted }}>{prefs.enabled ? t("On", "شغال") : t("Off", "مقفول")} {"\u00b7"} {clients.length} {t("connected", "متصل")}</span>
        <span style={{ ...sub, fontSize: 11 }}>{lastActivity ? t("Last use: ", "آخر استخدام: ") + lastActivity.client + " \u00b7 " + new Date(lastActivity.ts).toLocaleString(ar ? "ar-EG" : "en-GB") : t("No use yet.", "لسه مفيش استخدام.")}</span>
        <button data-testid="ai-assistants-test" onClick={testConnection} style={{ padding: "5px 12px", borderRadius: 99, border: "1px solid " + bg.border, background: "transparent", color: bg.text, fontWeight: 700, cursor: "pointer", fontSize: 11 }}>{t("Test connection", "اختبار الاتصال")}</button>
      </div>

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
            <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 700, color: bg.text }}>Rafiq</div>
            <div style={sub}>{t("One tap creates a local token for Rafiq on this computer. You choose what it can do.", "ضغطة واحدة تنشئ رمزًا محليًا لـ Rafiq على هذا الجهاز. أنت تختار ما يمكنه فعله.")}</div>
          </div>
        </div>
        <button data-testid="ai-assistants-instinct-connect" disabled={!prefs.enabled || clients.some((c) => c.id === "rafiq" || c.id === "instinct")} onClick={connectInstinct} style={{ border: "none", borderRadius: 10, padding: "8px 14px", fontWeight: 700, fontSize: 12, background: accent, color: "#fff", cursor: prefs.enabled && !clients.some((c) => c.id === "rafiq" || c.id === "instinct") ? "pointer" : "default", opacity: prefs.enabled && !clients.some((c) => c.id === "rafiq" || c.id === "instinct") ? 1 : 0.5 }}>
          {clients.some((c) => c.id === "rafiq" || c.id === "instinct") ? t("Connected", "متصل") : t("Connect", "اتصال")}
        </button>
      </div>
      {freshInstinctLine && (
        <div style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "10px 12px", marginTop: 8 }}>
          <code style={{ display: "block", fontSize: 11, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "8px 10px", color: bg.text, marginBottom: 6, direction: "ltr", textAlign: "left", overflowWrap: "anywhere" }}>
            {freshInstinctLine}
          </code>
          <div style={{ ...sub, fontSize: 11 }}>
            {t("Copied. The full token is shown once; paste it as Rafiq's local MCP config on this computer.", "تم النسخ. يظهر الرمز الكامل مرة واحدة؛ الصقه كإعداد MCP المحلي لـ Rafiq على هذا الجهاز.")}
          </div>
        </div>
      )}

      <div style={h}>{t("Or connect another app", "أو اتصل بتطبيق آخر")}</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(120px,1fr))", gap: 8 }}>
        {providers.map((p) => (
          <button key={p.id} data-testid={`ai-provider-${p.id}`} aria-pressed={provider === p.id} onClick={() => setProvider(p.id)} style={{ ...tile, cursor: "pointer", opacity: 1, border: provider === p.id ? `1px solid ${accent}` : tile.border }}>
            <span style={badge(p.badge)}>{p.badge}</span>
            <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700 }}>{p.name}</div>
            <div style={{ ...sub, fontSize: 11 }}>{p.note}</div>
          </button>
        ))}
      </div>

      <div style={h}>{t("Connect another app", "الاتصال بتطبيق آخر")}</div>
      <div style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "10px 12px" }}>
        <div style={{ ...sub, marginBottom: 8 }}>
          {t("1. Copy the config. 2. ", "1. انسخ الإعداد. 2. ") + selectedProvider.where + t(" 3. Come back here to choose what it can do.", " 3. عد هنا لاختيار ما يمكنه فعله.")}
        </div>
        <code style={{ display: "block", fontSize: 11, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "8px 10px", color: bg.text, marginBottom: 8, direction: "ltr", textAlign: "left", overflowWrap: "anywhere" }}>
          {freshLine || "mcpServers: stride (copy to generate)"}
        </code>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button data-testid="ai-assistants-copy" disabled={!prefs.enabled} onClick={() => copyLine(selectedProvider.name)} style={{ border: "none", borderRadius: 10, padding: "8px 14px", fontWeight: 700, fontSize: 12, background: accent, color: "#fff", cursor: prefs.enabled ? "pointer" : "default", opacity: prefs.enabled ? 1 : 0.5 }}>
            {t("Copy config for ", "انسخ إعداد ") + selectedProvider.name}
          </button>
          <div style={{ ...sub, fontSize: 11 }}>
            {t("New connections start as read only. Delete always asks you first. The full token is shown once, never saved in backups.", "تبدأ الاتصالات الجديدة للقراءة فقط. الحذف يسألك دائمًا أولًا. يظهر الرمز الكامل مرة واحدة ولا يُحفظ في النسخ الاحتياطية.")}
          </div>
        </div>
      </div>

      {(() => {
        const pendAll = Object.entries(pending).filter(([, v]) => v && v.client);
        if (pendAll.length === 0) return null;
        return (
          <>
            <div style={h}>{t("Waiting for your approval", "بانتظار موافقتك")}</div>
            {pendAll.map(([pid, v]) => (
              <div key={pid} data-testid={"ai-approval-" + pid} style={{ background: bg.card, border: "1px solid #f59e0b", borderRadius: 10, padding: "10px 12px", marginBottom: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: bg.text }}>{v.client} {t("wants to delete", "يريد حذف")} {(v.detail && v.detail.ids && v.detail.ids.length) || 0} {t("tasks", "مهام")}</div>
                {v.detail && Array.isArray(v.detail.titles) && v.detail.titles.length > 0 && (
                  <div style={{ ...sub, fontSize: 11, margin: "4px 0" }}>{v.detail.titles.map((x) => "“" + x + "”").join("، ")}</div>
                )}
                <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                  <button data-testid={"ai-approval-allow-" + pid} onClick={() => decide(pid, "allow")} style={{ border: "none", borderRadius: 10, padding: "6px 14px", fontWeight: 700, fontSize: 12, background: accent, color: "#fff", cursor: "pointer" }}>{t("Allow once", "السماح مرة واحدة")}</button>
                  <button data-testid={"ai-approval-deny-" + pid} onClick={() => decide(pid, "deny")} style={{ border: "none", borderRadius: 10, padding: "6px 14px", fontWeight: 700, fontSize: 12, background: bg.surface, color: bg.text, cursor: "pointer" }}>{t("Deny", "رفض")}</button>
                </div>
              </div>
            ))}
          </>
        );
      })()}
      {clients.length > 0 && (
        <>
          <div style={h}>{t("Connected", "المتصل")}</div>
          {clients.map((c) => {
            const openRow = expanded === c.id;
            const rows = [{ id: null, name: t("All tracks (default)", "كل المسارات (الافتراضي)") }, ...tracks];
            const acts = activity.filter((a) => a && a.client === c.name).slice(-10).reverse();
            const cols = [["read", t("Read", "قراءة")], ["create", t("Create", "إنشاء")], ["edit", t("Edit", "تعديل")], ["delete", t("Delete", "حذف")]];
            const toolWord = (tool) => ({ create_task: t("Created a task", "أنشأ مهمة"), update_task: t("Edited a task", "عدّل مهمة"), complete_task: t("Completed tasks", "أكمل مهام"), reopen_task: t("Reopened tasks", "أعاد فتح مهام"), move_task: t("Moved a task", "نقل مهمة"), delete_task: t("Tried to delete tasks", "حاول حذف مهام"), create_list: t("Created a track", "أنشأ مسارًا"), create_note: t("Created a note", "أنشأ ملاحظة"), list_notes: t("Read notes", "قرأ الملاحظات"), get_note: t("Read a note", "قرأ ملاحظة"), search_notes: t("Searched notes", "بحث في الملاحظات"), add_check_item: t("Added a check item", "أضاف عنصر تحقق") }[tool]) || t("Read", "قراءة");
            return (
              <div key={c.id} data-testid={"ai-client-" + c.id} style={{ background: bg.card, border: "1px solid " + bg.border, borderRadius: 10, padding: "10px 12px", marginBottom: 8 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <div>
                    <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 700, color: bg.text }}>{c.name}</div>
                    <div style={{ ...sub, fontSize: 11 }}>{t("Connected", "متصل")}{c.tokenTail ? " · token ••••" + c.tokenTail : ""} · {effPerms(c, null).read && !effPerms(c, null).create && !effPerms(c, null).edit && !effPerms(c, null).delete ? t("Can read all tracks", "يمكنه قراءة كل المسارات") : t("Custom permissions", "أذونات مخصصة")}</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "#4ade80" }}>{t("Active", "نشط")}</span>
                    <button data-testid={"ai-perms-toggle-" + c.id} onClick={() => setExpanded(openRow ? null : c.id)} style={{ padding: "4px 10px", borderRadius: 99, border: "1px solid " + bg.border, background: "transparent", color: bg.text, fontWeight: 700, cursor: "pointer", fontSize: 11 }}>{t("Permissions", "الأذونات")}</button>
                    <button data-testid={"ai-revoke-" + c.id} onClick={() => revoke(c.id)} style={{ padding: "4px 10px", borderRadius: 99, border: "1px solid " + bg.border, background: "transparent", color: bg.muted, fontWeight: 700, cursor: "pointer", fontSize: 11 }}>{t("Revoke", "إلغاء")}</button>
                  </div>
                </div>
                {openRow && (
                  <div data-testid={"ai-perms-" + c.id} style={{ marginTop: 10 }}>
                    <div style={{ ...h, marginTop: 4 }}>{t("What this app can do", "ما يمكن لهذا التطبيق فعله")}</div>
                    <div style={{ background: bg.surface, border: "1px solid " + bg.border, borderRadius: 10, padding: "8px 12px" }}>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr repeat(4,64px)", gap: 4, alignItems: "center", ...sub, fontSize: 11, fontWeight: 700, textAlign: "center" }}>
                        <div style={{ textAlign: ar ? "right" : "left" }} />
                        {cols.map(([col, label]) => <div key={col}>{label}</div>)}
                      </div>
                      {rows.map((row) => (
                        <div key={row.id == null ? "default" : row.id} style={{ display: "grid", gridTemplateColumns: "1fr repeat(4,64px)", gap: 4, alignItems: "center", padding: "6px 0", borderTop: "1px solid " + bg.border }}>
                          <div style={{ fontSize: 12, fontWeight: 700, color: bg.text }}>{row.name}</div>
                          {cols.map(([col]) => {
                            const on = !!effPerms(c, row.id)[col];
                            return (
                              <div key={col} style={{ textAlign: "center" }}>
                                <button data-testid={"ai-perm-" + (row.id == null ? "default" : row.id) + "-" + col} onClick={() => togglePerm(c.id, row.id, col)} style={{ width: 20, height: 20, borderRadius: 6, border: "1px solid " + (on ? accent : bg.border), background: on ? accent : "transparent", color: "#fff", cursor: "pointer", fontSize: 12, lineHeight: 1 }}>{on ? "✓" : ""}</button>
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                    <div style={{ ...h, marginTop: 12 }}>{t("Safety", "الأمان")}</div>
                    <div style={{ background: bg.surface, border: "1px solid " + bg.border, borderRadius: 10, padding: "8px 12px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "6px 0", fontSize: 12, color: bg.text }}>
                        <span>{t("Ask me before any delete", "اسألني قبل أي حذف")}</span>
                        <span style={{ ...sub, fontSize: 11 }}>{t("Always on", "دائمًا")}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "6px 0", borderTop: "1px solid " + bg.border, fontSize: 12, color: bg.text }}>
                        <span>{t("Changes over 25 tasks are refused", "التغييرات فوق 25 مهمة تُرفض")}</span>
                        <span style={{ ...sub, fontSize: 11 }}>{t("Always on", "دائمًا")}</span>
                      </div>
                    </div>
                    <div style={{ ...h, marginTop: 12 }}>{t("Activity", "النشاط")}</div>
                    <div style={{ background: bg.surface, border: "1px solid " + bg.border, borderRadius: 10, padding: "8px 12px" }}>
                      {acts.length === 0 && <div style={{ ...sub, fontSize: 11 }}>{t("Nothing yet.", "لا شيء بعد.")}</div>}
                      {acts.map((a, i) => (
                        <div key={i} data-testid={"ai-activity-" + c.id + "-" + i} style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "6px 0", borderTop: i === 0 ? "none" : "1px solid " + bg.border, fontSize: 12, color: bg.text }}>
                          <span><span style={{ ...sub, fontSize: 11, marginInlineEnd: 8 }}>{new Date(a.ts).toTimeString().slice(0, 5)}</span>{toolWord(a.tool)}</span>
                          <span style={{ ...sub, fontSize: 11, color: a.ok ? "#4ade80" : "#f59e0b" }}>{a.ok ? t("Done", "تم") : a.detail === "approval_denied" || a.detail === "approval_timeout" ? t("Refused", "رُفض") : a.detail || t("Failed", "فشل")}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </>
      )}
      <div style={{ ...sub, marginTop: 10, fontSize: 11 }}>
        {t("New clients start as read only. The full token is shown once, in the copied line.", "يبدأ كل عميل جديد للقراءة فقط. يظهر الرمز الكامل مرة واحدة في السطر المنسوخ.")}
      </div>
    </div>
  );
}
