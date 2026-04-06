import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || "Unknown runtime error",
    };
  }

  componentDidCatch(error) {
    console.error("UI crash:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#0f172a",
            color: "#e2e8f0",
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
            <h2 style={{ margin: 0, fontSize: 18 }}>Application Error</h2>
            <p style={{ color: "#94a3b8", fontSize: 14 }}>
              The app crashed during rendering. Copy this message and send it.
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
              {this.state.errorMessage}
            </pre>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
