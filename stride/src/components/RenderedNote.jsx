import React, { useState, useRef, useEffect } from "react";
import { LucideIcon } from "./icons/Icons";

/**
 * RenderedNote — Professional interactive note renderer.
 * Renders `- [ ] text` as clickable checkboxes with professional styling.
 * Completed items get strikethrough + faded color + smooth animation.
 * Double-click or pencil icon to switch to edit mode.
 */
export function RenderedNote({ value, onChange, placeholder, cs, accent, isMobile, textareaId, style = {} }) {
  const [editMode, setEditMode] = useState(false);
  const textareaRef = useRef(null);
  const containerRef = useRef(null);

  // Auto-focus textarea when entering edit mode
  useEffect(() => {
    if (editMode && textareaRef.current) {
      textareaRef.current.focus();
      // Place cursor at end
      const len = textareaRef.current.value.length;
      textareaRef.current.setSelectionRange(len, len);
    }
  }, [editMode]);

  const text = value || "";
  const lines = text.split("\n");

  // Toggle a checklist item at a given line index
  const toggleLine = (lineIndex) => {
    const newLines = [...lines];
    const line = newLines[lineIndex];
    if (/^\s*-\s*\[\s\]/.test(line)) {
      newLines[lineIndex] = line.replace(/\[\s\]/, "[x]");
    } else if (/^\s*-\s*\[x\]/i.test(line)) {
      newLines[lineIndex] = line.replace(/\[x\]/i, "[ ]");
    }
    onChange(newLines.join("\n"));
  };

  // Parse a line and return its type + content
  const parseLine = (line) => {
    // Checklist unchecked: - [ ] text
    const unchecked = line.match(/^(\s*)-\s*\[\s\]\s*(.*)/);
    if (unchecked) return { type: "todo", done: false, text: unchecked[2], indent: unchecked[1].length };

    // Checklist checked: - [x] text
    const checked = line.match(/^(\s*)-\s*\[x\]\s*(.*)/i);
    if (checked) return { type: "todo", done: true, text: checked[2], indent: checked[1].length };

    // Bullet list: - text
    const bullet = line.match(/^(\s*)-\s+(.*)/);
    if (bullet) return { type: "bullet", text: bullet[2], indent: bullet[1].length };

    // Numbered list: 1. text
    const numbered = line.match(/^(\s*)(\d+)\.\s+(.*)/);
    if (numbered) return { type: "numbered", num: numbered[2], text: numbered[3], indent: numbered[1].length };

    // Heading: ### text
    const heading = line.match(/^(#{1,3})\s+(.*)/);
    if (heading) return { type: "heading", level: heading[1].length, text: heading[2] };

    // Divider: ---
    if (/^-{3,}$/.test(line.trim())) return { type: "divider" };

    // Empty line
    if (!line.trim()) return { type: "empty" };

    // Normal text
    return { type: "text", text: line };
  };

  // If no content and not editing, show placeholder
  if (!text.trim() && !editMode) {
    return (
      <div
        onClick={() => setEditMode(true)}
        style={{
          flex: 1, width: "100%", cursor: "text",
          color: cs.muted + "88", fontSize: isMobile ? "var(--mob-font-lg)" : 16,
          lineHeight: 1.7, padding: "4px 0",
          ...style
        }}
      >
        {placeholder || "Write your notes here..."}
      </div>
    );
  }

  // Edit mode — show textarea
  if (editMode) {
    return (
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, position: "relative", ...style }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", marginBottom: 4 }}>
          <button
            onClick={() => setEditMode(false)}
            style={{
              display: "flex", alignItems: "center", gap: 4,
              background: accent + "18", border: `1px solid ${accent}44`,
              borderRadius: 6, padding: "3px 10px", cursor: "pointer",
              color: accent, fontSize: 12, fontWeight: 600,
              transition: "all 0.15s"
            }}
          >
            <LucideIcon name="eye" size={13} /> Preview
          </button>
        </div>
        <textarea
          ref={textareaRef}
          id={textareaId}
          value={value || ""}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          dir="auto"
          style={{
            flex: 1, width: "100%", background: "transparent",
            border: "none", outline: "none", color: cs.text,
            fontSize: isMobile ? "var(--mob-font-lg)" : 16,
            lineHeight: 1.7, resize: "none", minHeight: 120,
            fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
          }}
        />
      </div>
    );
  }

  // Rendered mode — professional display
  return (
    <div
      ref={containerRef}
      style={{
        flex: 1, width: "100%", overflowY: "auto",
        padding: "2px 0", position: "relative",
        ...style
      }}
    >
      {/* Edit toggle */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", marginBottom: 6 }}>
        <button
          onClick={() => setEditMode(true)}
          style={{
            display: "flex", alignItems: "center", gap: 4,
            background: "transparent", border: `1px solid ${cs.border}`,
            borderRadius: 6, padding: "3px 10px", cursor: "pointer",
            color: cs.muted, fontSize: 12, fontWeight: 600,
            transition: "all 0.15s"
          }}
          onMouseEnter={e => { e.currentTarget.style.background = cs.surface; e.currentTarget.style.color = cs.text; }}
          onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = cs.muted; }}
        >
          <LucideIcon name="pencil" size={13} /> Edit
        </button>
      </div>

      {/* Rendered lines */}
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {lines.map((line, i) => {
          const parsed = parseLine(line);

          if (parsed.type === "empty") {
            return <div key={i} style={{ height: 8 }} />;
          }

          if (parsed.type === "divider") {
            return (
              <div key={i} style={{
                height: 1, background: `linear-gradient(90deg, transparent, ${cs.border}, transparent)`,
                margin: "12px 0"
              }} />
            );
          }

          if (parsed.type === "heading") {
            const sizes = { 1: 22, 2: 18, 3: 16 };
            return (
              <div key={i} style={{
                fontSize: sizes[parsed.level] || 16,
                fontWeight: 700, color: accent,
                marginTop: 12, marginBottom: 4,
                borderBottom: parsed.level === 1 ? `2px solid ${accent}33` : "none",
                paddingBottom: parsed.level === 1 ? 6 : 0
              }}>
                {parsed.text}
              </div>
            );
          }

          if (parsed.type === "todo") {
            return (
              <div
                key={i}
                onClick={() => toggleLine(i)}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "7px 10px", borderRadius: 10, cursor: "pointer",
                  marginLeft: (parsed.indent || 0) * 8,
                  background: parsed.done ? `${accent}08` : "transparent",
                  border: `1px solid ${parsed.done ? accent + "20" : "transparent"}`,
                  transition: "all 0.25s ease",
                }}
                onMouseEnter={e => {
                  if (!parsed.done) e.currentTarget.style.background = cs.surface;
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = parsed.done ? `${accent}08` : "transparent";
                }}
              >
                {/* Checkbox */}
                <div style={{
                  width: 22, height: 22, borderRadius: 7, flexShrink: 0,
                  border: `2px solid ${parsed.done ? "#10b981" : cs.border}`,
                  background: parsed.done ? "#10b981" : "transparent",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  transition: "all 0.25s ease",
                  boxShadow: parsed.done ? "0 0 10px #10b98133" : "none",
                }}>
                  {parsed.done && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </div>

                {/* Text */}
                <span style={{
                  fontSize: isMobile ? "var(--mob-font-lg)" : 15,
                  fontWeight: 500,
                  color: parsed.done ? cs.muted : cs.text,
                  textDecoration: parsed.done ? "line-through" : "none",
                  opacity: parsed.done ? 0.5 : 1,
                  transition: "all 0.25s ease",
                  flex: 1,
                  lineHeight: 1.5,
                }}>
                  {parsed.text || " "}
                </span>

                {/* Completion indicator */}
                {parsed.done && (
                  <span style={{
                    fontSize: 10, fontWeight: 700,
                    color: "#10b981", opacity: 0.6,
                    letterSpacing: "0.05em",
                  }}>
                    DONE
                  </span>
                )}
              </div>
            );
          }

          if (parsed.type === "bullet") {
            return (
              <div key={i} style={{
                display: "flex", alignItems: "flex-start", gap: 8,
                padding: "3px 10px",
                marginLeft: (parsed.indent || 0) * 8,
              }}>
                <div style={{
                  width: 6, height: 6, borderRadius: "50%",
                  background: accent, flexShrink: 0, marginTop: 8,
                }} />
                <span style={{
                  fontSize: isMobile ? "var(--mob-font-lg)" : 15,
                  color: cs.text, lineHeight: 1.7,
                }}>
                  {parsed.text}
                </span>
              </div>
            );
          }

          if (parsed.type === "numbered") {
            return (
              <div key={i} style={{
                display: "flex", alignItems: "flex-start", gap: 8,
                padding: "3px 10px",
                marginLeft: (parsed.indent || 0) * 8,
              }}>
                <span style={{
                  fontSize: 13, fontWeight: 700,
                  color: accent, minWidth: 20, textAlign: "right",
                  flexShrink: 0, marginTop: 2,
                }}>
                  {parsed.num}.
                </span>
                <span style={{
                  fontSize: isMobile ? "var(--mob-font-lg)" : 15,
                  color: cs.text, lineHeight: 1.7,
                }}>
                  {parsed.text}
                </span>
              </div>
            );
          }

          // Default: plain text
          return (
            <div key={i} style={{
              fontSize: isMobile ? "var(--mob-font-lg)" : 15,
              color: cs.text, lineHeight: 1.7, padding: "2px 10px",
            }}>
              {parsed.text}
            </div>
          );
        })}
      </div>
    </div>
  );
}
