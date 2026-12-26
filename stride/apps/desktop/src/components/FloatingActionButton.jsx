import React, { useState, useRef, useEffect } from "react";
import { LucideIcon } from "./icons/Icons";

export const FloatingActionButton = React.memo(({
  cs, accent, isRTL, settings,
  sidebarTaskTitle, setSidebarTaskTitle,
  addSidebarTask, activeFolderPageId, activePageType,
  newCourseInlineName, setNewCourseInlineName,
  addInlineCourse, isMobile, placement = "fixed"
}) => {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState(null); // null | 'task' | 'course'
  const inputRef = useRef(null);
  const containerRef = useRef(null);

  const isAr = settings?.lang === "ar";

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setMode(null);
      }
    };
    const timer = setTimeout(() => document.addEventListener("pointerdown", handler), 0);
    return () => { clearTimeout(timer); document.removeEventListener("pointerdown", handler); };
  }, [open]);

  // Auto focus input
  useEffect(() => {
    if (mode && inputRef.current) inputRef.current.focus();
  }, [mode]);

  const handleSubmitTask = () => {
    if ((sidebarTaskTitle || "").trim()) {
      addSidebarTask(activeFolderPageId);
      setMode(null);
      setOpen(false);
    }
  };

  const handleSubmitCourse = () => {
    if ((newCourseInlineName || "").trim()) {
      addInlineCourse(activeFolderPageId);
      setMode(null);
      setOpen(false);
    }
  };

  const fabSize = isMobile ? 56 : 52;
  const bottomOffset = 76; // right above the 64px bottom bar
  const isInline = placement === "inline";

  return (
    <div ref={containerRef} className={isInline ? undefined : "stride-fab"} style={{
      position: isInline ? "relative" : "fixed",
      bottom: isInline ? "auto" : bottomOffset,
      right: isInline ? "auto" : (isRTL ? "auto" : 24),
      left: isInline ? "auto" : (isRTL ? 24 : "auto"),
      zIndex: 9990,
      display: "flex",
      flexDirection: "column",
      alignItems: isRTL ? "flex-start" : "flex-end",
      gap: 8,
      width: isInline ? "100%" : "auto",
      marginTop: isInline ? 18 : 0,
    }}>

      {/* Popup menu / input */}
      {open && (
        <div style={{
          background: cs.card,
          border: `1px solid ${cs.border}`,
          borderRadius: 18,
          boxShadow: "0 12px 40px rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.04)",
          padding: mode ? "12px 14px" : "8px",
          minWidth: mode ? 280 : 200,
          animation: "fabSlideUp 0.2s ease-out",
          backdropFilter: "blur(12px)",
        }}>
          {!mode ? (
            // Option buttons
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <button
                onClick={() => setMode("task")}
                style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "12px 16px", border: "none", borderRadius: 14,
                  background: "transparent", color: cs.text, cursor: "pointer",
                  fontSize: 15, fontWeight: 600, width: "100%", textAlign: "left",
                  transition: "background 0.15s",
                }}
                onMouseEnter={e => e.currentTarget.style.background = accent + "18"}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}
              >
                <div style={{
                  width: 36, height: 36, borderRadius: 12,
                  background: accent + "22", display: "flex",
                  alignItems: "center", justifyContent: "center",
                  color: accent, fontSize: 18,
                }}>✓</div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{isAr ? "إضافة مهمة" : "Add Task"}</div>
                  <div style={{ fontSize: 11, color: cs.muted, fontWeight: 500 }}>{isAr ? "مهمة جديدة في الصفحة الحالية" : "New task in current page"}</div>
                </div>
              </button>

              <div style={{ height: 1, background: cs.border + "33", margin: "2px 12px" }} />

              <button
                onClick={() => setMode("course")}
                style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "12px 16px", border: "none", borderRadius: 14,
                  background: "transparent", color: cs.text, cursor: "pointer",
                  fontSize: 15, fontWeight: 600, width: "100%", textAlign: "left",
                  transition: "background 0.15s",
                }}
                onMouseEnter={e => e.currentTarget.style.background = "#8b5cf6" + "18"}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}
              >
                <div style={{
                  width: 36, height: 36, borderRadius: 12,
                  background: "#8b5cf622", display: "flex",
                  alignItems: "center", justifyContent: "center",
                  fontSize: 18, color: "#8b5cf6",
                }}><LucideIcon name="book" size={18} /></div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{isAr ? "إضافة كورس" : "Add Course"}</div>
                  <div style={{ fontSize: 11, color: cs.muted, fontWeight: 500 }}>{isAr ? "كورس جديد بسكشنات ومهام" : "New course with sections"}</div>
                </div>
              </button>
            </div>
          ) : mode === "task" ? (
            // Task input
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 20, display: "flex", alignItems: "center" }}><LucideIcon name="clipboard-list" size={20} /></span>
                <span style={{ fontSize: 14, fontWeight: 700, color: cs.text }}>{isAr ? "مهمة جديدة" : "New Task"}</span>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  ref={inputRef}
                  value={sidebarTaskTitle}
                  onChange={e => setSidebarTaskTitle(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter") handleSubmitTask();
                    if (e.key === "Escape") { setMode(null); setOpen(false); }
                  }}
                  placeholder={isAr ? "اسم المهمة..." : "Task name..."}
                  style={{
                    flex: 1, background: cs.bg, border: `1.5px solid ${accent}55`,
                    borderRadius: 12, padding: "10px 14px", color: cs.text,
                    fontSize: 14, outline: "none", transition: "border-color 0.2s",
                  }}
                  onFocus={e => e.target.style.borderColor = accent}
                  onBlur={e => e.target.style.borderColor = accent + "55"}
                />
                <button
                  onClick={handleSubmitTask}
                  style={{
                    background: accent, border: "none", borderRadius: 12,
                    color: "#fff", padding: "0 18px", cursor: "pointer",
                    fontWeight: 800, fontSize: 20,
                    boxShadow: `0 4px 12px ${accent}44`,
                    transition: "transform 0.15s",
                  }}
                  onMouseDown={e => e.currentTarget.style.transform = "scale(0.95)"}
                  onMouseUp={e => e.currentTarget.style.transform = "scale(1)"}
                >+</button>
              </div>
            </div>
          ) : (
            // Course input
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 20, display: "flex", alignItems: "center" }}><LucideIcon name="book" size={20} /></span>
                <span style={{ fontSize: 14, fontWeight: 700, color: cs.text }}>{isAr ? "كورس جديد" : "New Course"}</span>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  ref={inputRef}
                  value={newCourseInlineName}
                  onChange={e => setNewCourseInlineName(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter") handleSubmitCourse();
                    if (e.key === "Escape") { setMode(null); setOpen(false); }
                  }}
                  placeholder={isAr ? "اسم الكورس..." : "Course name..."}
                  style={{
                    flex: 1, background: cs.bg, border: `1.5px solid #8b5cf655`,
                    borderRadius: 12, padding: "10px 14px", color: cs.text,
                    fontSize: 14, outline: "none", transition: "border-color 0.2s",
                  }}
                  onFocus={e => e.target.style.borderColor = "#8b5cf6"}
                  onBlur={e => e.target.style.borderColor = "#8b5cf655"}
                />
                <button
                  onClick={handleSubmitCourse}
                  style={{
                    background: "#8b5cf6", border: "none", borderRadius: 12,
                    color: "#fff", padding: "0 18px", cursor: "pointer",
                    fontWeight: 800, fontSize: 20,
                    boxShadow: "0 4px 12px #8b5cf644",
                    transition: "transform 0.15s",
                  }}
                  onMouseDown={e => e.currentTarget.style.transform = "scale(0.95)"}
                  onMouseUp={e => e.currentTarget.style.transform = "scale(1)"}
                >+</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* FAB Button */}
      <button
        onClick={() => { setOpen(o => !o); if (open) setMode(null); }}
        style={{
          width: fabSize, height: fabSize,
          borderRadius: "50%",
          background: accent,
          border: "none",
          color: "#fff",
          fontSize: 28,
          fontWeight: 300,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: `0 6px 24px ${accent}55, 0 2px 8px rgba(0,0,0,0.3)`,
          transition: "transform 0.25s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.25s",
          transform: open ? "rotate(45deg)" : "rotate(0deg)",
        }}
      >
        +
      </button>

      <style>{`
        @keyframes fabSlideUp {
          from { transform: translateY(12px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
});
