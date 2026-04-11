import React, { useState, useEffect, useRef } from "react";

export function ResizableImage({
  img, onUpdate, onDelete, accent, cs
}) {
  const [dragging, setDragging] = useState(false);
  const [resizing, setResizing] = useState(false);
  const [resizeMode, setResizeMode] = useState(img?.resizeMode || "both");
  const [selected, setSelected] = useState(false);
  const dragStart = useRef(null);
  const resizeStart = useRef(null);
  const imgRef = useRef(null);

  useEffect(() => {
    setResizeMode(img?.resizeMode || "both");
  }, [img?.resizeMode]);

  // Drag
  const onDragStart = (e) => {
    e.stopPropagation();
    setDragging(true);
    setSelected(true);
    dragStart.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      imgX: img.x,
      imgY: img.y
    };
  };

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e) => {
      const dx = e.clientX - dragStart.current.mouseX;
      const dy = e.clientY - dragStart.current.mouseY;
      onUpdate({
        x: Math.max(0, dragStart.current.imgX + dx),
        y: Math.max(0, dragStart.current.imgY + dy)
      });
    };
    const onUp = () => setDragging(false);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [dragging, onUpdate]);

  // Resize من الزاوية اليمنى السفلى
  const onResizeStart = (e) => {
    e.stopPropagation();
    e.preventDefault();
    setResizing(true);
    const measuredHeight = Math.round(imgRef.current?.getBoundingClientRect?.().height || 180);
    resizeStart.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      width: img.width,
      height: typeof img.height === "number" ? img.height : measuredHeight,
    };
  };

  useEffect(() => {
    if (!resizing) return;
    const onMove = (e) => {
      const dx = e.clientX - resizeStart.current.mouseX;
      const dy = e.clientY - resizeStart.current.mouseY;
      const newWidth = Math.max(80, resizeStart.current.width + dx);
      const newHeight = Math.max(60, resizeStart.current.height + dy);

      if (resizeMode === "width") {
        onUpdate({ width: newWidth, resizeMode: "width", height: "auto" });
        return;
      }

      if (resizeMode === "height") {
        onUpdate({ height: newHeight, resizeMode: "height" });
        return;
      }

      onUpdate({ width: newWidth, height: newHeight, resizeMode: "both" });
    };
    const onUp = () => setResizing(false);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [resizing, onUpdate]);

  // أغلق selection عند الضغط خارج الصورة
  useEffect(() => {
    if (!selected) return;
    const close = (e) => {
      if (!imgRef.current?.contains(e.target))
        setSelected(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [selected]);

  const handleSizeMode = (mode) => {
    setResizeMode(mode);
    if (mode === "width") {
      onUpdate({ resizeMode: "width", height: "auto" });
      return;
    }
    onUpdate({ resizeMode: mode });
  };

  const activeHandleStyle =
    resizeMode === "width"
      ? { top: "50%", right: -7, transform: "translateY(-50%)", cursor: "e-resize" }
      : resizeMode === "height"
      ? { left: "50%", bottom: -7, transform: "translateX(-50%)", cursor: "s-resize" }
      : { right: -6, bottom: -6, cursor: "se-resize" };

  return (
    <div
      ref={imgRef}
      onMouseDown={onDragStart}
      onClick={() => setSelected(true)}
      style={{
        position: "absolute",
        left: img.x,
        top: img.y,
        width: img.width,
        height: typeof img.height === "number" ? img.height : "auto",
        cursor: dragging ? "grabbing" : "grab",
        userSelect: "none",
        outline: selected
          ? `2px solid ${accent}`
          : "2px solid transparent",
        borderRadius: 6,
        zIndex: selected ? 10 : 1,
      }}
    >
      <img
        src={img.src}
        alt=""
        style={{
          width: "100%",
          height: typeof img.height === "number" ? "100%" : "auto",
          display: "block",
          borderRadius: 6,
          pointerEvents: "none"
        }}
        draggable={false}
      />

      {selected && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            position: "absolute",
            top: -34,
            left: 0,
            display: "flex",
            direction: "ltr",
            gap: 6,
            padding: "4px 6px",
            borderRadius: 8,
            border: `1px solid ${cs?.border || "#ffffff33"}`,
            background: cs?.card || "#0b1220",
            boxShadow: "0 8px 20px #0007",
            zIndex: 30
          }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleSizeMode("width");
            }}
            title="Resize width only"
            style={{
              border: "none",
              borderRadius: 6,
              padding: "3px 7px",
              fontSize: 11,
              color: "#fff",
              cursor: "pointer",
              background: resizeMode === "width" ? accent : "#334155"
            }}
          >↔</button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleSizeMode("height");
            }}
            title="Resize height only"
            style={{
              border: "none",
              borderRadius: 6,
              padding: "3px 7px",
              fontSize: 11,
              color: "#fff",
              cursor: "pointer",
              background: resizeMode === "height" ? accent : "#334155"
            }}
          >↕</button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleSizeMode("both");
            }}
            title="Resize width and height"
            style={{
              border: "none",
              borderRadius: 6,
              padding: "3px 7px",
              fontSize: 11,
              color: "#fff",
              cursor: "pointer",
              background: resizeMode === "both" ? accent : "#334155"
            }}
          >⤡</button>
        </div>
      )}

      {/* Resize handle — زاوية يمنى سفلى */}
      {selected && (
        <div
          onMouseDown={onResizeStart}
          style={{
            position: "absolute",
            ...activeHandleStyle,
            width: 14, height: 14,
            borderRadius: "50%",
            background: accent,
            border: "2px solid #fff",
            zIndex: 20,
            boxShadow: "0 2px 6px #0006"
          }}
        />
      )}

      {/* زر الحذف */}
      {selected && (
        <button
          onMouseDown={e => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          style={{
            position: "absolute",
            top: -10, right: -10,
            width: 22, height: 22,
            borderRadius: "50%",
            background: "#ef4444",
            border: "2px solid #fff",
            color: "#fff",
            cursor: "pointer",
            fontSize: 12,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 20,
            boxShadow: "0 2px 6px #0006"
          }}
        >×</button>
      )}
    </div>
  );
}
