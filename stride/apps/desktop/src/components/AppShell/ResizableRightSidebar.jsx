import React from "react";
import { ResizeHandle } from "../common/ResizeHandle";
import { PANEL_WIDTHS, clampPanelWidth } from "../../utils/panelWidths";

// The quick/selection panel. Width is controlled from settings.panelWidths
// (synced with the account); the handle sits on its inner edge, so dragging
// follows the visual direction in English and Arabic alike.
export function ResizableRightSidebar({
  children,
  width,
  onWidthChange,
  defaultWidth = PANEL_WIDTHS.quick.default,
  isMobile,
  sideNavPosition,
  isRTL,
  cs,
  accent,
}) {
  if (isMobile) {
    return <div style={{ width: "100%" }}>{children}</div>;
  }
  const w = clampPanelWidth("quick", width ?? defaultWidth);
  // Panel sits opposite the main rail: rail left -> panel at inline end,
  // handle on its inline-start edge; rail right -> the mirror.
  const edge = sideNavPosition === "right" ? "inline-end" : "inline-start";
  return (
    <div
      style={{ width: w, flexShrink: 0, height: "100%", position: "relative", zIndex: 5 }}
      className="resizable-sidebar"
      data-testid="quick-panel"
    >
      {onWidthChange && (
        <ResizeHandle
          name="quick"
          width={w}
          onWidthChange={onWidthChange}
          edge={edge}
          isAr={!!isRTL}
          color={cs?.border}
          accent={accent}
        />
      )}
      <div style={{ height: "100%", overflowY: "auto", overflowX: "hidden", minWidth: 0 }}>
        {children}
      </div>
    </div>
  );
}
