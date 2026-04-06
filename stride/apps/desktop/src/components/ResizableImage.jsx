import React, { useState, useEffect, useRef } from "react";

export function ResizableImage({
  img, onUpdate, onDelete, accent, cs
}) {
  const [dragging, setDragging] = useState(false);
  const [resizing, setResizing] = useState(false);
  const [selected, setSelected] = useState(false);
  const dragStart = useRef(null);
  const resizeStart = useRef(null);
  const imgRef = useRef(null);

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
    resizeStart.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      width: img.width,
    };
  };

  useEffect(() => {
    if (!resizing) return;
    const onMove = (e) => {
      const dx = e.clientX - resizeStart.current.mouseX;
      const newWidth = Math.max(80, resizeStart.current.width + dx);
      onUpdate({ width: newWidth });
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
          height: "auto",
          display: "block",
          borderRadius: 6,
          pointerEvents: "none"
        }}
        draggable={false}
      />

      {/* Resize handle — زاوية يمنى سفلى */}
      {selected && (
        <div
          onMouseDown={onResizeStart}
          style={{
            position: "absolute",
            right: -6, bottom: -6,
            width: 14, height: 14,
            borderRadius: "50%",
            background: accent,
            border: "2px solid #fff",
            cursor: "se-resize",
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
