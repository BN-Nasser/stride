import React from "react";
import { TabIcon } from "./icons/Icons";

export const BottomNavEditor = React.memo(({
  isNavEditMode, setIsNavEditMode,
  settings, setSettings,
  cs, accent, icons,
  APP_ORDERED_BOTTOM, bottomNavVisible,
  toggleBottomNavItem, moveBottomNavItem
}) => {
  if (!isNavEditMode) return null;

  const ALL_NAV_ITEMS = APP_ORDERED_BOTTOM || [];
  const visibleItems = ALL_NAV_ITEMS.filter(
    item => (bottomNavVisible || []).includes(item.id)
  );
  const hiddenItems = ALL_NAV_ITEMS.filter(
    item => !(bottomNavVisible || []).includes(item.id)
  );

  // مواقع الـ More menu items
  const moreItems = hiddenItems.filter(
    item => item.id !== "more"
  );

  return (
    <>
      {/* Overlay */}
      <div
        onClick={() => setIsNavEditMode(false)}
        style={{
          position: "fixed", inset: 0,
          background: "#0007", zIndex: 400
        }}
      />

      {/* Bottom Sheet */}
      <div style={{
        position: "fixed",
        bottom: 0, left: 0, right: 0,
        background: cs.card,
        borderRadius: "20px 20px 0 0",
        zIndex: 401,
        padding: "0 0 40px",
        maxHeight: "75vh",
        overflowY: "auto",
        boxShadow: "0 -8px 40px #0008"
      }}>
        {/* Handle */}
        <div style={{
          width: 40, height: 4,
          background: cs.border,
          borderRadius: 99,
          margin: "12px auto 0"
        }} />

        {/* Header */}
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "16px 20px 8px"
        }}>
          <div style={{
            fontSize: 16, fontWeight: 700,
            color: cs.text
          }}>
            Customize Navigation
          </div>
          <button
            onClick={() => setIsNavEditMode(false)}
            style={{
              background: accent,
              border: "none",
              borderRadius: 99,
              color: "#fff",
              padding: "6px 16px",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer"
            }}
          >Done</button>
        </div>

        {/* VISIBLE section */}
        <div style={{
          padding: "8px 16px 0",
          fontSize: 11,
          fontWeight: 700,
          color: cs.muted,
          letterSpacing: "0.08em",
          textTransform: "uppercase"
        }}>
          Visible in bar
        </div>

        <div style={{ padding: "4px 12px" }}>
          {visibleItems.map((item, idx) => (
            <div
              key={item.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "12px 10px",
                borderRadius: 10,
                marginBottom: 2,
                background: cs.surface,
                border: `1px solid ${cs.border}22`
              }}
            >
              {/* Drag handle icon (static for now, just visual) */}
              <div style={{
                color: cs.muted,
                cursor: "default",
                fontSize: 14,
                display: "flex",
                flexDirection: "column",
                gap: 2
              }}>
                <div style={{ width: 16, height: 2, background: cs.muted, borderRadius: 99, opacity: 0.5 }} />
                <div style={{ width: 16, height: 2, background: cs.muted, borderRadius: 99, opacity: 0.5 }} />
                <div style={{ width: 16, height: 2, background: cs.muted, borderRadius: 99, opacity: 0.5 }} />
              </div>

              {/* Move up/down buttons */}
              <div style={{
                display: "flex",
                flexDirection: "column",
                gap: 1
              }}>
                <button
                  onClick={(e) => { e.stopPropagation(); moveBottomNavItem(item.id, "up"); }}
                  disabled={idx === 0}
                  style={{
                    width: 20, height: 16,
                    border: "none",
                    background: "transparent",
                    color: idx === 0 ? cs.border : cs.muted,
                    cursor: idx === 0 ? "default" : "pointer",
                    fontSize: 10, lineHeight: 1
                  }}
                >▲</button>
                <button
                  onClick={(e) => { e.stopPropagation(); moveBottomNavItem(item.id, "down"); }}
                  disabled={idx === visibleItems.length - 1}
                  style={{
                    width: 20, height: 16,
                    border: "none",
                    background: "transparent",
                    color: idx === visibleItems.length - 1
                      ? cs.border : cs.muted,
                    cursor: idx === visibleItems.length - 1
                      ? "default" : "pointer",
                    fontSize: 10, lineHeight: 1
                  }}
                >▼</button>
              </div>

              {/* Icon */}
              <div style={{
                width: 36, height: 36,
                borderRadius: 10,
                background: accent + "18",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 18
              }}>
                <TabIcon id={item.id} size={20} icons={icons} />
              </div>

              {/* Label */}
              <span style={{
                flex: 1,
                fontSize: 14,
                fontWeight: 600,
                color: cs.text
              }}>
                {item.label}
              </span>

              {/* Toggle visibility */}
              <button
                onClick={(e) => { e.stopPropagation(); toggleBottomNavItem(item.id); }}
                style={{
                  width: 44, height: 26,
                  borderRadius: 99,
                  border: "none",
                  background: accent,
                  cursor: "pointer",
                  position: "relative",
                  transition: "background 0.2s"
                }}
              >
                <div style={{
                  width: 20, height: 20,
                  borderRadius: "50%",
                  background: "#fff",
                  position: "absolute",
                  top: 3, right: 3,
                  transition: "right 0.2s"
                }} />
              </button>
            </div>
          ))}
        </div>

        {/* MORE section */}
        <div style={{
          padding: "16px 16px 0",
          fontSize: 11,
          fontWeight: 700,
          color: cs.muted,
          letterSpacing: "0.08em",
          textTransform: "uppercase"
        }}>
          Inside ··· More menu
        </div>

        <div style={{ padding: "4px 12px" }}>
          {moreItems.length === 0 && (
            <div style={{
              padding: "16px 10px",
              color: cs.muted,
              fontSize: 13,
              textAlign: "center"
            }}>
              Hide items from the bar to add them here
            </div>
          )}
          {moreItems.map(item => (
            <div
              key={item.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "12px 10px",
                borderRadius: 10,
                marginBottom: 2,
                background: cs.surface,
                border: `1px solid ${cs.border}22`,
                opacity: 0.7
              }}
            >
              <div style={{
                width: 36, height: 36,
                borderRadius: 10,
                background: cs.border + "33",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 18
              }}>
                <TabIcon id={item.id} size={20} icons={icons} />
              </div>
              <span style={{
                flex: 1,
                fontSize: 14,
                fontWeight: 600,
                color: cs.text
              }}>
                {item.label}
              </span>
              {/* Toggle: إظهار في الشريط */}
              <button
                onClick={(e) => { e.stopPropagation(); toggleBottomNavItem(item.id); }}
                style={{
                  width: 44, height: 26,
                  borderRadius: 99,
                  border: "none",
                  background: cs.border,
                  cursor: "pointer",
                  position: "relative",
                  transition: "background 0.2s"
                }}
              >
                <div style={{
                  width: 20, height: 20,
                  borderRadius: "50%",
                  background: "#fff",
                  position: "absolute",
                  top: 3, left: 3,
                  transition: "left 0.2s"
                }} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </>
  );
});