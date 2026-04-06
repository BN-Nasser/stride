"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", background: "#08080f", color: "#f1f5f9", fontFamily: "system-ui" }}>
        <div
          style={{
            display: "flex",
            minHeight: "100vh",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "1.25rem",
            padding: "1.5rem",
            textAlign: "center",
            maxWidth: "28rem",
            margin: "0 auto",
          }}
        >
          <p style={{ fontSize: "0.75rem", letterSpacing: "0.2em", color: "#818cf8", textTransform: "uppercase" }}>
            Critical error
          </p>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 700, margin: 0 }}>Stride needs a refresh</h1>
          <p style={{ fontSize: "0.875rem", color: "#94a3b8", margin: 0 }}>
            The app shell failed to render. Reload the page or clear site data if this continues.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              marginTop: "0.5rem",
              padding: "0.6rem 1.25rem",
              borderRadius: "0.5rem",
              border: "none",
              background: "#6366f1",
              color: "#fff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
