import React from "react";
import { createRoot } from "react-dom/client";
import ErrorBoundary from "./ErrorBoundary";
import { setupQuill } from "./components/notes/quillSetup";
import { initNativeShell } from "./mobile/capacitor";
import "./mobile/mobile.css";

// Capacitor (Android) shell / small screens: mark the document so the
// mobile layout in mobile.css applies. No-op change on desktop.
initNativeShell();

// Initialize Quill global settings and modules IMMEDIATELY
setupQuill();

const rootEl = document.getElementById("root");
const root = createRoot(rootEl);

const renderFatal = (message) => {
  root.render(
    <div
      style={{
        minHeight: "100vh",
        background: "#0f172a",
        color: "#e2e8f0",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        fontFamily: "system-ui,sans-serif",
      }}
    >
      <div
        style={{
          width: "min(720px,100%)",
          background: "#111827",
          border: "1px solid #334155",
          borderRadius: 12,
          padding: 16,
        }}
      >
        <h2 style={{ margin: 0, fontSize: 18 }}>Startup Error</h2>
        <p style={{ color: "#94a3b8", fontSize: 14 }}>
          The app failed during startup. Send this message.
        </p>
        <pre
          style={{
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
            fontSize: 12,
            color: "#fca5a5",
            background: "#0b1220",
            borderRadius: 8,
            padding: 12,
            margin: 0,
          }}
        >
          {message}
        </pre>
      </div>
    </div>
  );
};

window.addEventListener("unhandledrejection", (event) => {
  const reason = event?.reason?.message || String(event?.reason || "Unhandled rejection");
  renderFatal(reason);
});

window.addEventListener("error", (event) => {
  if (!event?.message) return;
  // Ignore non-fatal Quill internal errors (null selection during init)
  if (event.message.includes("Cannot read properties of null (reading 'index')")) return;
  renderFatal(event.message);
});

const loadApp = async () => {
  try {
    const isCapture = typeof location !== "undefined" && /^#\/capture(\/|$|\?)/.test(location.hash || "");
    const isSticky = typeof location !== "undefined" && /^#\/sticky\//.test(location.hash || "");
    const module = isCapture ? await import("./components/capture/CaptureWindow") : isSticky ? await import("./components/sticky/StickyWindow") : await import("./App");
    const App = module.default;
    root.render(
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    );
  } catch (err) {
    console.error("Fatal startup error:", err);
    renderFatal(err?.message || "Failed to load App module");
  }
};

loadApp();
