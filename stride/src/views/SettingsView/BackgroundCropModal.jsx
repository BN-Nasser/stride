import React, { useState, useEffect } from "react";

export function BackgroundCropModal({ src, bg, accent, lang, onCancel, onSave, isMobile }) {
  const presets = [
    { id: "9:16", ratio: 9 / 16, outW: 1080, outH: 1920 },
    { id: "16:9", ratio: 16 / 9, outW: 1920, outH: 1080 },
    { id: "1:1", ratio: 1, outW: 1200, outH: 1200 },
  ];
  const [preset, setPreset] = useState("9:16");
  const activePreset = presets.find((p) => p.id === preset) || presets[0];
  const frameW = 320;
  const frameH = Math.round(frameW / activePreset.ratio);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [imgMeta, setImgMeta] = useState(null);

  useEffect(() => {
    if (!src) return;
    const img = new Image();
    img.onload = () => setImgMeta({ w: img.width, h: img.height });
    img.src = src;
  }, [src]);

  const saveCrop = () => {
    if (!src || !imgMeta?.w || !imgMeta?.h) return;
    const img = new Image();
    img.onload = () => {
      const coverScale = Math.max(frameW / img.width, frameH / img.height);
      const scale = coverScale * zoom;
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const drawX = (frameW - drawW) / 2 + offsetX;
      const drawY = (frameH - drawH) / 2 + offsetY;
      const outW = activePreset.outW;
      const outH = activePreset.outH;
      const outScale = outW / frameW;
      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.scale(outScale, outScale);
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      onSave(canvas.toDataURL("image/jpeg", 0.9));
    };
    img.src = src;
  };

  const coverScale = imgMeta
    ? Math.max(frameW / imgMeta.w, frameH / imgMeta.h)
    : 1;
  const drawW = imgMeta ? imgMeta.w * coverScale * zoom : 0;
  const drawH = imgMeta ? imgMeta.h * coverScale * zoom : 0;
  const drawX = (frameW - drawW) / 2 + offsetX;
  const drawY = (frameH - drawH) / 2 + offsetY;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "#000a",
        zIndex: 220,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 14,
      }}
    >
      <div
        style={{
          width: "min(760px,100%)",
          background: bg.card,
          border: `1px solid ${bg.border}`,
          borderRadius: 14,
          padding: 12,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 10,
            gap: 8,
          }}
        >
          <div
            style={{
              fontSize: isMobile ? "var(--mob-font-lg)" : 14,
              fontWeight: 800,
              color: bg.text,
            }}
          >
            {lang === "ar" ? "قص الخلفية" : "Crop Background"}
          </div>
          <button
            onClick={onCancel}
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              border: `1px solid ${bg.border}`,
              background: bg.surface,
              color: bg.muted,
              cursor: "pointer",
            }}
          >
            ×
          </button>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(250px,320px) 1fr",
            gap: 12,
            alignItems: "start",
          }}
        >
          <div
            style={{
              width: frameW,
              height: frameH,
              borderRadius: 12,
              overflow: "hidden",
              border: `1px solid ${bg.border}`,
              background: bg.surface,
              position: "relative",
            }}
          >
            {src && (
              <img
                src={src}
                alt="crop"
                style={{
                  position: "absolute",
                  left: drawX,
                  top: drawY,
                  width: drawW,
                  height: drawH,
                  objectFit: "cover",
                  userSelect: "none",
                  pointerEvents: "none",
                }}
              />
            )}
            <div
              style={{
                position: "absolute",
                inset: 0,
                boxShadow: "inset 0 0 0 1px #ffffff66",
                pointerEvents: "none",
              }}
            />
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {presets.map((item) => {
                const active = item.id === preset;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setPreset(item.id);
                      setOffsetX(0);
                      setOffsetY(0);
                      setZoom(1);
                    }}
                    style={{
                      padding: "5px 9px",
                      borderRadius: 999,
                      border: `1px solid ${active ? accent : bg.border}`,
                      background: active ? accent + "20" : bg.surface,
                      color: active ? accent : bg.muted,
                      cursor: "pointer",
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    {item.id}
                  </button>
                );
              })}
            </div>
            <label style={{ fontSize: 11, color: bg.muted }}>
              {lang === "ar" ? "تكبير" : "Zoom"}
              <input
                type="range"
                min="1"
                max="2.4"
                step="0.01"
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                style={{ width: "100%" }}
              />
            </label>
            <label style={{ fontSize: 11, color: bg.muted }}>
              {lang === "ar" ? "إزاحة أفقي" : "Horizontal"}
              <input
                type="range"
                min="-220"
                max="220"
                step="1"
                value={offsetX}
                onChange={(e) => setOffsetX(Number(e.target.value))}
                style={{ width: "100%" }}
              />
            </label>
            <label style={{ fontSize: 11, color: bg.muted }}>
              {lang === "ar" ? "إزاحة عمودي" : "Vertical"}
              <input
                type="range"
                min="-260"
                max="260"
                step="1"
                value={offsetY}
                onChange={(e) => setOffsetY(Number(e.target.value))}
                style={{ width: "100%" }}
              />
            </label>
            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <button
                onClick={() => {
                  setZoom(1);
                  setOffsetX(0);
                  setOffsetY(0);
                }}
                style={{
                  background: bg.surface,
                  border: `1px solid ${bg.border}`,
                  borderRadius: 9,
                  color: bg.muted,
                  padding: "8px 12px",
                  cursor: "pointer",
                  fontWeight: 700,
                }}
              >
                {lang === "ar" ? "إعادة ضبط" : "Reset"}
              </button>
              <button
                onClick={saveCrop}
                style={{
                  background: accent,
                  border: `1px solid ${accent}`,
                  borderRadius: 9,
                  color: "#fff",
                  padding: "8px 12px",
                  cursor: "pointer",
                  fontWeight: 800,
                }}
              >
                {lang === "ar" ? "حفظ الخلفية" : "Save background"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
