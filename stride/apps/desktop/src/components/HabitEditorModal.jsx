import React, { useState, useMemo } from "react";
import { createPortal } from "react-dom";
import { LucideIcon } from "./icons/Icons";
import { toDateKey } from "../utils/helpers";
import { habitPresetsByCategory, habitPresetLabel } from "@stride/shared";

const PRESET_CATEGORIES = ["health", "mind", "work", "home"];

const ICON_GROUPS = {
  "Popular": ["star", "heart", "flame", "zap", "target", "trophy", "medal", "award", "check-circle", "sparkles", "crown", "thumbs-up", "smile", "rocket"],
  "Fitness": ["dumbbell", "bike", "footprints", "timer", "mountain", "waves", "swords", "activity", "biceps-flexed", "heart-pulse", "climbing", "shuttlecock", "dumbbell"],
  "Health": ["pill", "utensils", "apple", "thermometer", "droplets", "brain", "bed", "stethoscope", "cross", "salad", "glass-water", "wind", "moon", "sun"],
  "Mindset": ["brain-circuit", "sparkles", "audio-lines", "lotus", "wind", "leaf", "shield-check", "smile-plus", "eye", "compass", "book-open", "lightbulb"],
  "Finance": ["wallet", "piggy-bank", "coins", "credit-card", "trending-up", "banknote", "landmark", "dollar-sign", "shopping-cart", "receipt"],
  "Work": ["briefcase", "laptop", "monitor", "keyboard", "mouse", "phone", "mail", "calendar", "clipboard-list", "file-text", "presentation", "users"],
  "Home": ["home", "refrigerator", "washing-machine", "trash-2", "utensils", "coffee", "tv", "plug", "lamp", "hammer", "wrench", "armchair"],
  "Social": ["users", "users-round", "message-circle", "message-square", "phone-call", "cake", "gift", "party-popper", "handshake", "user-plus"],
  "Nature": ["sun", "moon", "stars", "leaf", "flower", "mountain", "waves", "wind", "cloud", "tree-pine", "palm-tree", "bird", "fish", "dog"],
};

const ICON_GROUP_LABELS_AR = {
  Popular: "شائعة", Fitness: "لياقة", Health: "صحة", Mindset: "عقلية",
  Finance: "مالية", Work: "عمل", Home: "منزل", Social: "اجتماعي", Nature: "طبيعة"
};
export const DURATION_OPTION_AR = {
  forever: { label: "دائمًا", desc: "بلا تاريخ انتهاء" },
  custom: { label: "فترة مخصصة", desc: "حدّد عدد أيام معين" }
};

export function HabitEditorModal({
  activeHabitEditor, closeHabitEditor, saveHabitEditor,
  cs, accent, isMobile, settings, habitEditorDraft,
  setHabitEditorDraft, streakFn, activeHabitWeekDone,
  iconLibrary, deleteHabit
}) {
  if (!activeHabitEditor) return null;

  const [activeIconGroup, setActiveIconGroup] = useState(
    Object.keys(ICON_GROUPS)[0]
  );
  // Stage 7 Batch B (H03): preset gallery category.
  const [presetCat, setPresetCat] = useState("health");
  const draft = habitEditorDraft;
  const set = (patch) => setHabitEditorDraft(p => ({...p, ...patch}));
  const streak = streakFn?.(activeHabitEditor.id) || 0;
  const weekDone = activeHabitWeekDone || 0;
  const isAr = settings?.lang === "ar";

  const endDate = draft.duration === "custom" &&
    draft.startDate && draft.durationDays
    ? (() => {
        const d = new Date(`${draft.startDate}T00:00:00`);
        d.setDate(d.getDate() + Number(draft.durationDays) - 1);
        return d.toLocaleDateString(isAr ? "ar" : "en-US", {
          year: "numeric", month: "short", day: "numeric"
        });
      })()
    : null;

  // End date progress calculation
  const endDateProgress = useMemo(() => {
    if (draft.endDate) {
      const start = draft.startDate ? new Date(`${draft.startDate}T00:00:00`) : new Date(activeHabitEditor.createdAt || Date.now());
      const end = new Date(`${draft.endDate}T00:00:00`);
      const now = new Date();
      const totalDays = Math.max(1, Math.ceil((end - start) / 86400000));
      const elapsedDays = Math.ceil((now - start) / 86400000);
      const pct = Math.min(100, Math.max(0, Math.round((elapsedDays / totalDays) * 100)));
      const daysLeft = Math.max(0, Math.ceil((end - now) / 86400000));
      return { pct, daysLeft, totalDays, elapsedDays: Math.min(elapsedDays, totalDays) };
    }
    if (draft.duration === "custom" && draft.startDate && draft.durationDays) {
      const start = new Date(`${draft.startDate}T00:00:00`);
      const now = new Date();
      const totalDays = Number(draft.durationDays);
      const elapsedDays = Math.ceil((now - start) / 86400000);
      const pct = Math.min(100, Math.max(0, Math.round((elapsedDays / totalDays) * 100)));
      const daysLeft = Math.max(0, totalDays - elapsedDays);
      return { pct, daysLeft, totalDays, elapsedDays: Math.min(elapsedDays, totalDays) };
    }
    return null;
  }, [draft.endDate, draft.startDate, draft.durationDays, draft.duration, activeHabitEditor.createdAt]);

  const modalContent = (
    <div onClick={closeHabitEditor} style={{
      position: "fixed", inset: 0, background: "#000b",
      zIndex: 100000, display: "flex", alignItems: "center",
      justifyContent: "center", padding: 16,
      backdropFilter: "blur(4px)"
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        width: "min(560px, 100%)", background: cs.card,
        border: `1px solid ${cs.border}`, borderRadius: 20,
        maxHeight: "90vh", overflowY: "auto",
        boxShadow: "0 24px 60px #0009",
        animation: "habitModalIn 0.25s ease-out"
      }}>

        {/* Header */}
        <div style={{
          display: "flex", justifyContent: "space-between",
          alignItems: "center", padding: "18px 20px 14px",
          borderBottom: `1px solid ${cs.border}22`
        }}>
          <div style={{ fontSize: 17, fontWeight: 800, color: cs.text, display: "flex", alignItems: "center", gap: 8 }}>
            <LucideIcon name="pencil" size={18} color={accent} />
            <span>{isAr ? "تعديل العادة" : "Edit Habit"}</span>
          </div>
          <button onClick={closeHabitEditor} style={{
            width: 32, height: 32, borderRadius: 8,
            border: `1px solid ${cs.border}`, background: cs.surface,
            color: cs.muted, cursor: "pointer", fontSize: 16
          }}>×</button>
        </div>

        <div style={{ padding: "16px 20px" }}>

          {/* Stats */}
          <div style={{
            display: "grid", gridTemplateColumns: "1fr 1fr",
            gap: 10, marginBottom: 18
          }}>
            {[
              { label: isAr ? "السلسلة" : "Streak", value: `${streak} ${isAr ? "يوم" : "days"}`,
                icon: <LucideIcon name="flame" size={12} color={streak > 0 ? "#f59e0b" : cs.muted} />, color: streak > 0 ? "#f59e0b" : cs.muted },
              { label: isAr ? "هذا الأسبوع" : "This week", value: `${weekDone}/7`,
                icon: <LucideIcon name="calendar" size={12} color={accent} />, color: accent }
            ].map((stat, i) => (
               <div key={i} style={{
                background: cs.surface,
                border: `1px solid ${cs.border}22`,
                borderRadius: 12, padding: "12px 14px"
              }}>
                <div style={{
                  fontSize: 11, color: cs.muted, marginBottom: 4, display: "flex", alignItems: "center", gap: 5
                }}>
                  {stat.icon}
                  <span>{stat.label}</span>
                </div>
                <div style={{
                  fontSize: 20, fontWeight: 800, color: stat.color
                }}>{stat.value}</div>
              </div>
            ))}
          </div>

          {/* Stage 7 Batch B (H03): preset gallery (bundled, offline) */}
          <div style={{ marginBottom: 16 }}>
            <label style={{
              fontSize: 11, fontWeight: 700, color: cs.muted,
              textTransform: "uppercase", letterSpacing: "0.07em",
              display: "block", marginBottom: 6
            }}>{isAr ? "اقتراحات" : "Presets"}</label>
            <div style={{ display: "flex", gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
              {PRESET_CATEGORIES.map((c) => (
                <button key={c} type="button" onClick={() => setPresetCat(c)}
                  style={{ borderRadius: 999, padding: "4px 12px", fontSize: 11, fontWeight: 700, cursor: "pointer", border: `1px solid ${presetCat === c ? accent : cs.border}`, background: presetCat === c ? accent + "22" : "transparent", color: presetCat === c ? accent : cs.text }}>
                  {isAr ? { health: "صحة", mind: "ذهن", work: "عمل", home: "منزل" }[c] : c[0].toUpperCase() + c.slice(1)}
                </button>
              ))}
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {habitPresetsByCategory(presetCat).map((p) => (
                <button key={p.id} type="button" onClick={() => set({ name: habitPresetLabel(p, isAr ? "ar" : "en") })}
                  style={{ borderRadius: 999, padding: "5px 12px", fontSize: 12, cursor: "pointer", border: `1px solid ${cs.border}`, background: cs.surface, color: cs.text }}>
                  {habitPresetLabel(p, isAr ? "ar" : "en")}
                </button>
              ))}
            </div>
          </div>

          {/* Name */}
          <div style={{ marginBottom: 16 }}>
            <label style={{
              fontSize: 11, fontWeight: 700, color: cs.muted,
              textTransform: "uppercase", letterSpacing: "0.07em",
              display: "block", marginBottom: 6
            }}>{isAr ? "اسم العادة" : "Habit name"}</label>
            <input
              value={draft.name || ""}
              onChange={e => set({ name: e.target.value })}
              style={{
                width: "100%", background: cs.surface,
                border: `1px solid ${cs.border}`, borderRadius: 10,
                padding: "11px 14px", color: cs.text, fontSize: 15,
                outline: "none", fontWeight: 500
              }}
            />
          </div>

          {/* Icons */}
          <div style={{ marginBottom: 16 }}>
            <label style={{
              fontSize: 11, fontWeight: 700, color: cs.muted,
              textTransform: "uppercase", letterSpacing: "0.07em",
              display: "block", marginBottom: 8
            }}>{isAr ? "الأيقونة" : "Icon"}</label>

            <div style={{
              display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 10
            }}>
              {Object.keys(ICON_GROUPS).map(group => (
                <button key={group} onClick={() => setActiveIconGroup(group)}
                  style={{
                    padding: "4px 10px", borderRadius: 99,
                    border: `1px solid ${activeIconGroup === group
                      ? accent : cs.border}`,
                    background: activeIconGroup === group
                      ? accent+"22" : "transparent",
                    color: activeIconGroup === group ? accent : cs.muted,
                    cursor: "pointer", fontSize: 11,
                    fontWeight: activeIconGroup === group ? 700 : 400
                  }}
                >{isAr ? (ICON_GROUP_LABELS_AR[group] || group) : group}</button>
              ))}
            </div>

            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(8, 1fr)", gap: 6
            }}>
              {ICON_GROUPS[activeIconGroup].map(iconName => {
                const isSelected = draft.iconKey === iconName;
                return (
                  <button key={iconName} onClick={() => set({ iconKey: iconName })}
                    style={{
                      width: "100%", aspectRatio: "1",
                      borderRadius: 10,
                      border: `2px solid ${isSelected ? accent : "transparent"}`,
                      background: isSelected ? accent+"18" : cs.surface,
                      cursor: "pointer",
                      display: "flex", alignItems: "center",
                      justifyContent: "center",
                      transition: "all 0.15s",
                      boxShadow: isSelected ? `0 0 10px ${accent}44` : "none"
                    }}
                  >
                    <LucideIcon name={iconName} size={20} color={isSelected ? accent : cs.text} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color */}
          <div style={{ marginBottom: 16 }}>
            <label style={{
              fontSize: 11, fontWeight: 700, color: cs.muted,
              textTransform: "uppercase", letterSpacing: "0.07em",
              display: "block", marginBottom: 8
            }}>{isAr ? "اللون" : "Color"}</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {[
                "#3b82f6","#8b5cf6","#10b981","#f59e0b",
                "#ec4899","#06b6d4","#f97316","#ef4444",
                "#84cc16","#6366f1","#14b8a6","#64748b"
              ].map(color => (
                <button key={color} onClick={() => set({ color })} style={{
                  width: 32, height: 32, borderRadius: "50%",
                  background: color, border: "none", cursor: "pointer",
                  outline: draft.color === color ? `3px solid ${color}` : "none",
                  outlineOffset: 2,
                  transform: draft.color === color ? "scale(1.15)" : "scale(1)",
                  transition: "all 0.15s",
                  boxShadow: draft.color === color ? `0 0 12px ${color}88` : "none"
                }} />
              ))}
            </div>
          </div>

          {/* Target days */}
          <div style={{ marginBottom: 16 }}>
            <label style={{
              fontSize: 11, fontWeight: 700, color: cs.muted,
              textTransform: "uppercase", letterSpacing: "0.07em",
              display: "block", marginBottom: 8
            }}>{isAr ? "أيام الهدف في الأسبوع" : "Target days per week"}</label>
            <div style={{ display: "flex", gap: 6 }}>
              {[1,2,3,4,5,6,7].map(n => (
                <button key={n} onClick={() => set({ targetDays: n })} style={{
                  flex: 1, height: 38, borderRadius: 10,
                  border: `1px solid ${draft.targetDays === n
                    ? accent : cs.border}`,
                  background: draft.targetDays === n ? accent : cs.surface,
                  color: draft.targetDays === n ? "#fff" : cs.muted,
                  cursor: "pointer", fontWeight: 700,
                  fontSize: 14, transition: "all 0.15s"
                }}>{n}</button>
              ))}
            </div>
          </div>

          {/* Optional measured amount. Empty target = plain done / not done habit. */}
          <div data-testid="habit-amount-fields" style={{
            marginBottom: 16, background: cs.surface,
            border: `1px solid ${cs.border}22`,
            borderRadius: 12, padding: 14
          }}>
            <label style={{
              fontSize: 11, fontWeight: 700, color: cs.muted,
              textTransform: "uppercase", letterSpacing: "0.07em",
              display: "block", marginBottom: 10
            }}>{isAr ? "الكمية اليومية (اختياري)" : "Daily amount (optional)"}</label>
            <div style={{ display: "flex", gap: 10 }}>
              <div>
                <span style={{ display: "block", fontSize: 11, color: cs.muted, marginBottom: 4 }}>{isAr ? "الهدف" : "Target"}</span>
                <input type="number" min={0} step="any" inputMode="decimal" value={draft.amountTarget ?? ""}
                  onChange={e => set({ amountTarget: e.target.value })}
                  aria-label={isAr ? "الهدف اليومي" : "Daily target"}
                  style={{ width: 110, height: 32, padding: "0 10px", borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.card, color: cs.text, fontSize: 14, fontWeight: 700 }} />
              </div>
              <div>
                <span style={{ display: "block", fontSize: 11, color: cs.muted, marginBottom: 4 }}>{isAr ? "الوحدة" : "Unit"}</span>
                <input type="text" maxLength={16} value={draft.amountUnit ?? ""}
                  onChange={e => set({ amountUnit: e.target.value })}
                  aria-label={isAr ? "وحدة الكمية" : "Amount unit"}
                  style={{ width: 130, height: 32, padding: "0 10px", borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.card, color: cs.text, fontSize: 14 }} />
              </div>
            </div>
            <p style={{ fontSize: 12, color: cs.muted, margin: "10px 0 0" }}>{isAr ? "اتركه فارغًا لعادة عادية (تمت / لم تتم)." : "Leave empty for a plain done / not done habit."}</p>
          </div>

          {/* Duration */}
          <div style={{
            marginBottom: 16, background: cs.surface,
            border: `1px solid ${cs.border}22`,
            borderRadius: 12, padding: 14
          }}>
            <label style={{
              fontSize: 11, fontWeight: 700, color: cs.muted,
              textTransform: "uppercase", letterSpacing: "0.07em",
              display: "block", marginBottom: 10
            }}>{isAr ? "المدة" : "Duration"}</label>

            {[
              { id: "forever", label: "Forever", desc: "No end date" },
              { id: "custom", label: "Custom period",
                desc: "Set specific number of days" }
            ].map(opt => (
              <button key={opt.id} onClick={() => set({ duration: opt.id })}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  width: "100%", padding: "10px 12px", borderRadius: 9,
                  border: `1px solid ${draft.duration === opt.id
                    ? accent : cs.border}`,
                  background: draft.duration === opt.id
                    ? accent+"12" : "transparent",
                  cursor: "pointer", marginBottom: 6, textAlign: "left"
                }}
              >
                <div style={{
                  width: 18, height: 18, borderRadius: "50%",
                  border: `2px solid ${draft.duration === opt.id
                    ? accent : cs.border}`,
                  background: draft.duration === opt.id
                    ? accent : "transparent",
                  display: "flex", alignItems: "center",
                  justifyContent: "center", flexShrink: 0
                }}>
                  {draft.duration === opt.id && (
                    <div style={{
                      width: 8, height: 8, borderRadius: "50%",
                      background: "#fff"
                    }} />
                  )}
                </div>
                <div>
                  <div style={{
                    fontSize: 13, fontWeight: 600,
                    color: draft.duration === opt.id ? accent : cs.text
                  }}>{isAr ? (DURATION_OPTION_AR[opt.id]?.label || opt.label) : opt.label}</div>
                  <div style={{ fontSize: 11, color: cs.muted }}>
                    {isAr ? (DURATION_OPTION_AR[opt.id]?.desc || opt.desc) : opt.desc}
                  </div>
                </div>
              </button>
            ))}

            {draft.duration === "custom" && (
              <div style={{
                marginTop: 10,
                display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8
              }}>
                <div>
                  <label style={{
                    fontSize: 11, color: cs.muted,
                    display: "block", marginBottom: 4
                  }}>{isAr ? "تاريخ البدء" : "Start date"}</label>
                  <input type="date" value={draft.startDate || ""}
                    onChange={e => set({ startDate: e.target.value })}
                    style={{
                      width: "100%", background: cs.card,
                      border: `1px solid ${cs.border}`, borderRadius: 8,
                      padding: "8px 10px", color: cs.text, fontSize: 13
                    }}
                  />
                </div>
                <div>
                  <label style={{
                    fontSize: 11, color: cs.muted,
                    display: "block", marginBottom: 4
                  }}>{isAr ? "المدة (أيام)" : "Duration (days)"}</label>
                  <input type="number" min="1" max="365"
                    value={draft.durationDays || ""}
                    onChange={e => set({ durationDays: e.target.value })}
                    placeholder={isAr ? "مثلاً 30" : "e.g. 30"}
                    style={{
                      width: "100%", background: cs.card,
                      border: `1px solid ${cs.border}`, borderRadius: 8,
                      padding: "8px 10px", color: cs.text, fontSize: 13
                    }}
                  />
                </div>
                {endDate && (
                  <div style={{
                    gridColumn: "1 / -1", fontSize: 12, color: accent,
                    background: accent+"12", border: `1px solid ${accent}33`,
                    borderRadius: 8, padding: "8px 12px", fontWeight: 600,
                    display: "flex", alignItems: "center", gap: 6
                  }}>
                    <LucideIcon name="calendar-days" size={14} />
                    <span>{isAr ? "تنتهي:" : "Ends:"} {endDate}</span>
                  </div>
                )}
              </div>
            )}

            {/* Optional End Date */}
            <div style={{ marginTop: 10, padding: "10px 12px", borderRadius: 9, border: `1px solid ${cs.border}`, background: "transparent" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: draft.endDate ? 8 : 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <LucideIcon name="calendar-check" size={14} color={draft.endDate ? accent : cs.muted} />
                  <span style={{ fontSize: 12, fontWeight: 600, color: draft.endDate ? accent : cs.muted }}>{isAr ? "تاريخ النهاية" : "End Date"}</span>
                </div>
                {draft.endDate ? (
                  <button onClick={() => set({ endDate: "" })} style={{ fontSize: 10, color: "#ef4444", background: "#ef444418", border: "1px solid #ef444433", borderRadius: 6, padding: "3px 8px", cursor: "pointer", fontWeight: 600 }}>{isAr ? "إزالة" : "Remove"}</button>
                ) : (
                  <label style={{ fontSize: 10, color: accent, background: accent + "18", border: `1px solid ${accent}33`, borderRadius: 6, padding: "3px 8px", cursor: "pointer", fontWeight: 600, position: "relative" }}>
                    {isAr ? "تحديد" : "Set"}
                    <input type="date" onChange={e => set({ endDate: e.target.value })} style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} />
                  </label>
                )}
              </div>
              {draft.endDate && (
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 11 }}>
                    <span style={{ color: cs.muted }}>{draft.endDate}</span>
                    <span style={{ color: accent, fontWeight: 700 }}>{endDateProgress ? `${endDateProgress.pct}%` : ""}</span>
                  </div>
                  {endDateProgress && (
                    <div style={{ height: 5, background: cs.border, borderRadius: 99, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${endDateProgress.pct}%`, background: endDateProgress.pct >= 100 ? "#10b981" : `linear-gradient(90deg, ${accent}, ${accent}cc)`, borderRadius: 99, transition: "width 0.5s" }} />
                    </div>
                  )}
                  {endDateProgress && (
                    <div style={{ fontSize: 10, color: endDateProgress.daysLeft <= 3 ? "#ef4444" : cs.muted, fontWeight: 600 }}>
                      {endDateProgress.daysLeft > 0 ? (isAr ? `متبقي ${endDateProgress.daysLeft} يوم` : `${endDateProgress.daysLeft} days left`) : (isAr ? "انتهت المدة!" : "Period ended!")}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Reminders */}
          <div style={{
            marginBottom: 16, background: cs.surface,
            border: `1px solid ${cs.border}22`,
            borderRadius: 12, padding: 14
          }}>
            <div style={{
              display: "flex", alignItems: "center",
              justifyContent: "space-between", marginBottom: 12
            }}>
              <div>
                <div style={{
                  fontSize: 13, fontWeight: 700, color: cs.text, display: "flex", alignItems: "center", gap: 6
                }}>
                  <LucideIcon name="bell" size={14} color={accent} />
                  <span>{isAr ? "التذكيرات" : "Reminders"}</span>
                </div>
                <div style={{ fontSize: 11, color: cs.muted, marginTop: 2 }}>
                  {isAr ? "تلقي إشعارات حتى عند إغلاق التطبيق" : "Get notified even when app is closed"}
                </div>
              </div>
              <button
                onClick={() => set({ reminderEnabled: !draft.reminderEnabled })}
                style={{
                  width: 48, height: 28, borderRadius: 99, border: "none",
                  background: draft.reminderEnabled ? accent : cs.border,
                  cursor: "pointer", position: "relative",
                  transition: "background 0.2s"
                }}
              >
                <div style={{
                  width: 22, height: 22, borderRadius: "50%",
                  background: "#fff", position: "absolute", top: 3,
                  left: draft.reminderEnabled ? 23 : 3,
                  transition: "left 0.2s",
                  boxShadow: "0 2px 4px #0004"
                }} />
              </button>
            </div>

            {draft.reminderEnabled && (
              <>
                <div style={{ marginBottom: 12 }}>
                  <label style={{
                    fontSize: 11, color: cs.muted,
                    display: "block", marginBottom: 4
                  }}>{isAr ? "الوقت" : "Time"}</label>
                  <input type="time"
                    value={draft.reminderTime || "08:00"}
                    onChange={e => set({ reminderTime: e.target.value })}
                    style={{
                      background: cs.card, border: `1px solid ${cs.border}`,
                      borderRadius: 8, padding: "8px 12px",
                      color: cs.text, fontSize: 15, fontWeight: 600
                    }}
                  />
                </div>

                <div style={{ marginBottom: 12 }}>
                  <label style={{
                    fontSize: 11, color: cs.muted,
                    display: "block", marginBottom: 6
                  }}>{isAr ? "الأيام" : "Days"}</label>
                  <div style={{ display: "flex", gap: 5 }}>
                    {["Su","Mo","Tu","We","Th","Fr","Sa"].map((day, i) => {
                      const days = draft.reminderDays || [0,1,2,3,4,5,6];
                      const active = days.includes(i);
                      return (
                        <button key={i}
                          onClick={() => {
                            const next = active
                              ? days.filter(d => d !== i)
                              : [...days, i].sort();
                            set({ reminderDays: next });
                          }}
                          style={{
                            flex: 1, height: 36, borderRadius: 8,
                            border: `1px solid ${active ? accent : cs.border}`,
                            background: active ? accent : "transparent",
                            color: active ? "#fff" : cs.muted,
                            cursor: "pointer", fontSize: 11, fontWeight: 700,
                            transition: "all 0.15s"
                          }}
                        >{day}</button>
                      );
                    })}
                  </div>
                </div>

                <div style={{ marginBottom: 10 }}>
                  <label style={{
                    fontSize: 11, color: cs.muted,
                    display: "block", marginBottom: 4
                  }}>{isAr ? "الصوت" : "Sound"}</label>
                  <select
                    value={draft.reminderSound || "default"}
                    onChange={e => set({ reminderSound: e.target.value })}
                    style={{
                      background: cs.card, border: `1px solid ${cs.border}`,
                      borderRadius: 8, padding: "8px 12px",
                      color: cs.text, fontSize: 13
                    }}
                  >
                    <option value="default">Default</option>
                    <option value="tick">Tick</option>
                    <option value="soft">Soft Bell</option>
                    <option value="focus">Focus</option>
                    <option value="urgent">Urgent</option>
                    <option value="silent">Silent</option>
                  </select>
                </div>

                <div style={{
                  background: accent+"12",
                  border: `1px solid ${accent}33`,
                  borderRadius: 8, padding: "10px 12px",
                  fontSize: 12, color: accent
                }}>
                  {isAr ? "ℹ️ للإشعارات في الخلفية: ثبّت التطبيق كـ PWA من قائمة المتصفح" : "ℹ️ For background notifications: install the app as PWA from browser menu"}
                </div>
              </>
            )}
          </div>

          {/* Note */}
          <div style={{ marginBottom: 20 }}>
            <label style={{
              fontSize: 11, fontWeight: 700, color: cs.muted,
              textTransform: "uppercase", letterSpacing: "0.07em",
              display: "block", marginBottom: 6
            }}>{isAr ? "ملاحظة (اختياري)" : "Note (optional)"}</label>
            <textarea
              value={draft.note || ""}
              onChange={e => set({ note: e.target.value })}
              placeholder={isAr ? "لماذا هذه العادة مهمة لك؟" : "Why is this habit important to you?"}
              rows={2}
              style={{
                width: "100%", background: cs.surface,
                border: `1px solid ${cs.border}`, borderRadius: 10,
                padding: "10px 14px", color: cs.text, fontSize: 13,
                outline: "none", resize: "vertical", fontFamily: "inherit"
              }}
            />
          </div>

          {/* Buttons */}
          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={saveHabitEditor} style={{
              flex: 1, padding: "13px", borderRadius: 12, border: "none",
              background: `linear-gradient(135deg,${accent},${accent}cc)`,
              color: "#fff", fontWeight: 800, fontSize: 15, cursor: "pointer",
              boxShadow: `0 4px 16px ${accent}44`
            }}>{isAr ? "حفظ التغييرات" : "Save changes"}</button>
            <button
              onClick={() => {
                if (window.confirm(isAr ? "حذف هذه العادة؟" : "Delete this habit?")) {
                  deleteHabit(activeHabitEditor.id);
                  closeHabitEditor();
                }
              }}
              style={{
                padding: "13px 20px", borderRadius: 12,
                border: "1px solid #7f1d1d", background: "#7f1d1d22",
                color: "#ef4444", fontWeight: 700, fontSize: 14,
                cursor: "pointer"
              }}
            >{isAr ? "حذف" : "Delete"}</button>
          </div>
        </div>
      </div>
    <style>{`
      @keyframes habitModalIn { from { opacity: 0; transform: scale(0.95) translateY(10px); } to { opacity: 1; transform: scale(1) translateY(0); } }
    `}</style>
    </div>
  );

  return createPortal(modalContent, document.body);
}
