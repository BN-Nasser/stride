import React, { useRef, useEffect, useState } from "react";
import { GripVertical } from "lucide-react";

export function ResizableRightSidebar({
  children,
  defaultWidth = 320,
  minWidth = 180,
  isMobile,
  sideNavPosition,
  isRTL,
  cs,
  accent,
  onResizingChange
}) {
  const sidebarRef = useRef(null);
  const handleRef = useRef(null);
  const isResizingRef = useRef(false);
  const [, forceRender] = useState(0);

  // Load saved width from localStorage
  useEffect(() => {
    if (isMobile) return;
    const saved = localStorage.getItem("stride_right_sidebar_w");
    if (saved && sidebarRef.current) {
      const w = parseInt(saved, 10);
      sidebarRef.current.style.width = `${w}px`;
    } else if (sidebarRef.current) {
      sidebarRef.current.style.width = `${defaultWidth}px`;
    }
  }, [isMobile, defaultWidth]);

  useEffect(() => {
    if (isMobile) return;

    const handle = handleRef.current;
    const sidebar = sidebarRef.current;
    if (!handle || !sidebar) return;

    let startX = 0;
    let startW = 0;
    let rafId = null;

    const onPointerDown = (e) => {
      e.preventDefault();
      e.stopPropagation();
      startX = e.clientX;
      startW = sidebar.getBoundingClientRect().width;
      isResizingRef.current = true;
      forceRender(n => n + 1);
      if (onResizingChange) onResizingChange(true);
      document.body.style.userSelect = "none";
      document.body.style.cursor = "col-resize";
      handle.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e) => {
      if (!isResizingRef.current) return;
      if (rafId) cancelAnimationFrame(rafId);

      rafId = requestAnimationFrame(() => {
        const dx = e.clientX - startX;
        const rtlMultiplier = isRTL ? -1 : 1;
        const dir = (sideNavPosition === "left" ? -1 : 1) * rtlMultiplier;
        
        let newW = startW + (dx * dir);
        
        // Hard stop at minWidth - never disappear
        if (newW < minWidth) {
          newW = minWidth;
        }
        
        sidebar.style.width = `${newW}px`;
      });
    };

    const onPointerUp = (e) => {
      if (!isResizingRef.current) return;
      if (rafId) cancelAnimationFrame(rafId);
      isResizingRef.current = false;
      forceRender(n => n + 1);
      if (onResizingChange) onResizingChange(false);
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
      try { handle.releasePointerCapture(e.pointerId); } catch(ex) {}
      
      let finalW = sidebar.getBoundingClientRect().width;
      if (finalW < minWidth) finalW = minWidth;
      
      sidebar.style.transition = "width 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)";
      sidebar.style.width = `${finalW}px`;
      
      setTimeout(() => { sidebar.style.transition = ""; }, 300);
      localStorage.setItem("stride_right_sidebar_w", finalW);
    };

    handle.addEventListener("pointerdown", onPointerDown);
    handle.addEventListener("pointermove", onPointerMove);
    handle.addEventListener("pointerup", onPointerUp);
    handle.addEventListener("lostpointercapture", onPointerUp);

    return () => {
      handle.removeEventListener("pointerdown", onPointerDown);
      handle.removeEventListener("pointermove", onPointerMove);
      handle.removeEventListener("pointerup", onPointerUp);
      handle.removeEventListener("lostpointercapture", onPointerUp);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isMobile, sideNavPosition, minWidth, isRTL]);

  if (isMobile) {
    return <div style={{ width: "100%" }}>{children}</div>;
  }

  const isResizing = isResizingRef.current;
  const isOnRightEdge = sideNavPosition === "left";

  return (
    <div
      ref={sidebarRef}
      style={{
        flexShrink: 0,
        height: "100%",
        display: "flex",
        flexDirection: isOnRightEdge ? "row" : "row-reverse",
        position: "relative",
        zIndex: isResizing ? 100 : 5,
      }}
      className="resizable-sidebar"
    >
      {isResizing && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.05)", zIndex: 99,
          pointerEvents: "none"
        }} />
      )}

      {/* Drag Handle */}
      <div
        ref={handleRef}
        className="resizable-handle"
        style={{
          width: 0,
          cursor: "col-resize",
          background: "transparent",
          zIndex: 101,
          position: "relative",
          flexShrink: 0,
          touchAction: "none",
        }}
      >
        <div style={{ position: "absolute", top: 0, bottom: 0, insetInlineStart: -10, width: 10, cursor: "col-resize", touchAction: "none" }} />
        <div
           className="handle-dots"
           style={{
             position: "absolute", insetInlineStart: -7, width: 14,
             display: "flex", alignItems: "center", justifyContent: "center",
             pointerEvents: "none",
             opacity: isResizing ? 1 : 0,
             color: accent || cs.muted,
             transition: "opacity 0.2s"
           }}
        >
          <GripVertical size={16} />
        </div>
      </div>

      <style>{`
        .resizable-handle:hover .handle-dots { opacity: 1 !important; }
        .resizable-handle:hover { background: rgba(255,255,255,0.03) !important; }
      `}</style>
      
      {/* Sidebar Content */}
      <div style={{ flex: 1, overflowY: "auto", overflowX: "hidden", minWidth: 0, height: "100%" }}>
        {children}
      </div>
    </div>
  );
}
