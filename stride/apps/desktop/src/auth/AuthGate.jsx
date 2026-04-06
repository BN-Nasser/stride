import React from "react";

export default function AuthGate({ configured, signIn, error, t, bg, accent }) {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        background: bg.bg,
        color: bg.text,
      }}
    >
      <div
        style={{
          width: "min(460px,100%)",
          border: `1px solid ${bg.border}`,
          borderRadius: 18,
          background: bg.card,
          padding: 20,
          boxShadow: `0 18px 40px ${accent}22`,
        }}
      >
        <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>{t.appName}</div>
        <div style={{ color: bg.muted, fontSize: 13, marginBottom: 18 }}>
          {configured
            ? "Sign in with Google to sync across devices. Desktop uses a full-window redirect; if sign-in fails, add 127.0.0.1 under Firebase → Authentication → Authorized domains."
            : "Firebase is not configured yet. Add your .env values first."}
        </div>
        <button
          onClick={signIn}
          disabled={!configured}
          style={{
            width: "100%",
            padding: "11px 14px",
            borderRadius: 10,
            border: "none",
            cursor: configured ? "pointer" : "not-allowed",
            background: configured ? accent : bg.border,
            color: "#fff",
            fontWeight: 700,
            fontSize: 14,
          }}
        >
          Continue with Google
        </button>
        {error && <div style={{ marginTop: 10, fontSize: 12, color: "#fca5a5" }}>{error}</div>}
      </div>
    </div>
  );
}
