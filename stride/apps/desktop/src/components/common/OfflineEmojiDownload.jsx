import React, { useEffect, useState } from "react";

const CACHE = "twemoji-offline";

/**
 * Browser/PWA only. The installed desktop app already ships every emoji graphic.
 * Downloads all Twemoji SVGs (about 8 MB) into the service-worker cache so any emoji
 * icon works offline. Never runs on its own.
 */
export default function OfflineEmojiDownload({ bg, accent, isMobile, isAr }) {
  const supported = typeof window !== "undefined" && "caches" in window && "serviceWorker" in navigator && !window.strideDesktop;
  const [state, setState] = useState("idle");
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    if (!supported) return;
    (async () => {
      try {
        const c = await caches.open(CACHE);
        const keys = await c.keys();
        if (keys.length > 3000) { setDone(keys.length); setTotal(keys.length); setState("done"); }
      } catch { /* ignore */ }
    })();
  }, [supported]);

  if (!supported) return null;

  const run = async () => {
    setState("running");
    try {
      const names = await (await fetch("./twemoji/index.json")).json();
      const c = await caches.open(CACHE);
      setTotal(names.length);
      let n = 0;
      for (let i = 0; i < names.length; i += 40) {
        await Promise.all(names.slice(i, i + 40).map(async (name) => {
          const url = `./twemoji/${name}`;
          if (!(await c.match(url))) { const r = await fetch(url); if (r.ok) await c.put(url, r); }
          n += 1;
        }));
        setDone(n);
      }
      setState("done");
    } catch {
      setState("error");
    }
  };

  const label = isAr
    ? { t: "الإيموجي بدون إنترنت", b: "تنزيل كل الإيموجي (حوالي ٨ ميجا)", d: "تم التنزيل", e: "فشل التنزيل، حاول مرة أخرى", r: "جارٍ التنزيل" }
    : { t: "Emoji offline", b: "Download all emoji (about 8 MB)", d: "Downloaded", e: "Download failed, try again", r: "Downloading" };
  return (
    <div style={{ marginTop: 10, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: isMobile ? "12px 14px" : "8px 10px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
      <div>
        <div style={{ fontSize: 10, color: bg.muted }}>{label.t}</div>
        <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 11, color: bg.muted }}>
          {state === "done" ? `${label.d}: ${done}` : state === "running" ? `${label.r}: ${done} / ${total}` : state === "error" ? label.e : label.b}
        </div>
      </div>
      {state !== "done" && (
        <button type="button" disabled={state === "running"} onClick={run} style={{ padding: "6px 14px", borderRadius: 8, border: `1px solid ${accent}66`, background: "transparent", color: accent, cursor: state === "running" ? "default" : "pointer", fontWeight: 700, fontSize: 12 }}>
          {isAr ? "تنزيل" : "Download"}
        </button>
      )}
    </div>
  );
}
