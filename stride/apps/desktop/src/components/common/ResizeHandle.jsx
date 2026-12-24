import React from "react";
import { PANEL_WIDTHS, clampPanelWidth, dragWidth } from "../../utils/panelWidths";

// One drag handle for every sidebar. Sits on the panel's inner edge
// (edge="inline-end" for a panel at the inline start, "inline-start" for a
// panel at the inline end), so in Arabic RTL it lands on the correct side
// and dragging follows the visual direction. Double-click resets to the
// default width; arrow keys resize when the handle has focus.
export function ResizeHandle({ name, width, onWidthChange, edge = "inline-end", isAr = false, color, accent, testId, inset = -6 }) {
  const spec = PANEL_WIDTHS[name] || { default: width, min: 120, max: 640 };
  const [active, setActive] = React.useState(false);
  const label = isAr ? "اسحب لتغيير العرض، نقرة مزدوجة للافتراضي" : "Drag to resize, double-click to reset";

  const onPointerDown = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startW = width;
    const rtl = isAr || (typeof document !== "undefined" && document.dir === "rtl");
    setActive(true);
    document.body.style.userSelect = "none";
    document.body.style.cursor = "col-resize";
    const onMove = (ev) => {
      onWidthChange(dragWidth({ startWidth: startW, dx: ev.clientX - startX, edge, rtl, name }));
    };
    const onUp = () => {
      setActive(false);
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
    };
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
  };

  const onKeyDown = (e) => {
    const rtl = isAr || (typeof document !== "undefined" && document.dir === "rtl");
    const step = e.shiftKey ? 24 : 8;
    let delta = 0;
    if (e.key === "ArrowRight") delta = rtl ? -step : step;
    else if (e.key === "ArrowLeft") delta = rtl ? step : -step;
    else return;
    e.preventDefault();
    const signed = edge === "inline-end" ? delta : -delta;
    onWidthChange(clampPanelWidth(name, width + signed));
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={Math.round(width)}
      aria-valuemin={spec.min}
      aria-valuemax={spec.max}
      tabIndex={0}
      title={label}
      data-testid={testId || `resize-${name}`}
      onPointerDown={onPointerDown}
      onDoubleClick={(e) => { e.preventDefault(); e.stopPropagation(); onWidthChange(spec.default); }}
      onKeyDown={onKeyDown}
      style={{
        position: "absolute", top: 0, bottom: 0, width: 12, zIndex: 30,
        [edge === "inline-end" ? "insetInlineEnd" : "insetInlineStart"]: inset,
        cursor: "col-resize", touchAction: "none", outline: "none",
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: "absolute", top: "50%", transform: "translateY(-50%)",
          insetInlineStart: "50%", marginInlineStart: -2,
          width: active ? 4 : 3, height: 56, borderRadius: 3,
          background: active ? (accent || color) : color,
          opacity: active ? 1 : 0.55,
          transition: "opacity 0.15s, width 0.15s",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}

// Helper for settings-backed widths: returns [width, setWidth] writing into
// settings.panelWidths so the choice syncs with the account.
export function usePanelWidth(settings, setSettings, name) {
  const width = clampPanelWidth(name, settings?.panelWidths?.[name]);
  const setWidth = React.useCallback((next) => {
    setSettings((prev) => {
      const value = clampPanelWidth(name, typeof next === "function" ? next(clampPanelWidth(name, prev?.panelWidths?.[name])) : next);
      if (prev?.panelWidths?.[name] === value) return prev;
      return { ...prev, panelWidths: { ...(prev?.panelWidths || {}), [name]: value } };
    });
  }, [name, setSettings]);
  return [width, setWidth];
}
