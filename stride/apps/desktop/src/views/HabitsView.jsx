import React from "react";
import { MoreIcon, EditIcon, TrashIcon, LucideIcon } from "../components/icons/Icons";
import { toDateKey } from "../utils/helpers";
import { weekStartFromSetting, orderedWeekdays, weekColumn, habitValueDone, HABIT_PRESETS, habitPresetLabel } from "@stride/shared";

export const HABIT_WEEKDAY_LETTERS_EN = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
export const HABIT_WEEKDAY_LETTERS_AR = ["أح", "اث", "ثل", "أر", "خم", "جم", "سب"];

export function HabitsView({
  cs, accent, isMobile, settings, t, icons,
  newHabitInlineName, setNewHabitInlineName, addInlineHabit,
  visibleHabitsForFolder, archivedHabitsForFolder, setHabitArchived, todayH, getHabitIcon, streakFn, getHabitWeekDone,
  habHist, setHabitMenuId, setSidebarSelection, habitMenuId,
  openHabitEditor, deleteHabit, toggleHab, appIconBtnBase,
  onHabitsTouchStart, onHabitsTouchEnd
}) {
  const getWeekDays = () => {
    const today = new Date();
    const ws = weekStartFromSetting(settings?.weekStart);
    const monday = new Date(today); // first day of the week (Saturday by default)
    monday.setDate(today.getDate() - weekColumn(today.getDay(), ws));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const iso = toDateKey(d);
      return {
        iso,
        label: (settings?.lang === "ar" ? HABIT_WEEKDAY_LETTERS_AR : HABIT_WEEKDAY_LETTERS_EN)[d.getDay()],
        isToday: iso === toDateKey()
      };
    });
  };
  const weekDays = getWeekDays();
  return (
    <div className="stride-habits" onTouchStart={onHabitsTouchStart} onTouchEnd={onHabitsTouchEnd} style={{ marginBottom: 8, padding: 0, ...(isMobile ? {} : { paddingInlineStart: 0, paddingInlineEnd: 10 }) }}>
      <div style={{ background: cs.card, border: `1px solid ${cs.border}22`, borderRadius: 10, padding: isMobile ? "var(--mob-p)" : "12px 14px", marginBottom: 8, display: "flex", alignItems: "center", gap: 8 }}>
        <input
          value={newHabitInlineName}
          onChange={e => setNewHabitInlineName(e.target.value)}
          onKeyDown={e => e.key === "Enter" && addInlineHabit()}
          placeholder={settings.lang === "ar" ? "أضف عادة جديدة..." : "Add a new habit..."}
          style={{ flex: 1, background: "transparent", border: "none", color: cs.text, outline: "none", fontSize: isMobile ? "var(--mob-font-lg)" : 15, padding: "5px 0" }}
        />
        <button onClick={addInlineHabit} style={{ background: accent, border: "none", borderRadius: 8, color: "#fff", width: 36, height: 36, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <LucideIcon name="plus" size={18} />
        </button>
      </div>

      {(visibleHabitsForFolder || []).map(habit => {
        const isDoneToday = (todayH || {})[habit.id];
        const streak = streakFn(habit.id);
        const weekDone = getHabitWeekDone(habit.id);
        const targetDays = habit.targetDays || 7;
        // Measured habit: a positive numeric target turns on the amount UI; no target = plain habit.
        const target = Number(habit.target) > 0 ? Number(habit.target) : 0;
        const unit = habit.unit || "";
        const rawToday = (habHist[toDateKey()] || {})[habit.id];
        const amountToday = typeof rawToday === "number" && Number.isFinite(rawToday) && rawToday > 0 ? rawToday : (rawToday === true ? target : 0);
        const ringColor = cs.isLight ? `color-mix(in srgb, ${habit.color} 60%, #000)` : habit.color;
        const pct = Math.min(100, Math.round(weekDone / targetDays * 100));

        return (
          <div key={habit.id} className="stride-habit-card" style={{
            background: cs.card,
            border: `1px solid ${isDoneToday ? habit.color + "55" : cs.border}`,
            borderRadius: 12,
            marginBottom: 8,
            overflow: "hidden",
            cursor: "pointer",
            transition: "all 0.2s",
            boxShadow: isDoneToday ? `0 6px 24px ${habit.color}22` : "none"
          }}>

            {/* Header */}
            <div style={{
              display: "flex", alignItems: "center",
              gap: 10, padding: "10px 12px 8px"
            }}>
              {/* أيقونة */}
              <div onClick={(e) => { e.stopPropagation(); toggleHab(habit.id, toDateKey()); }} style={{
                width: 42, height: 42, borderRadius: 10,
                background: isDoneToday ? habit.color : habit.color + "22",
                border: `2px solid ${habit.color}55`,
                display: "flex", alignItems: "center",
                justifyContent: "center", fontSize: 26,
                flexShrink: 0, transition: "all 0.2s",
                transform: isDoneToday ? "scale(1.05)" : "scale(1)"
              }}>
                <LucideIcon name={getHabitIcon(habit.iconKey)} size={26} color={isDoneToday ? "#fff" : habit.color} />
              </div>

              <div style={{ flex: 1, minWidth: 0 }}
                onClick={() => { setHabitMenuId(null); setSidebarSelection({ type: "habit", id: habit.id }); }}>
                <div style={{
                  fontSize: 15, fontWeight: 700,
                  color: cs.text, whiteSpace: "nowrap",
                  overflow: "hidden", textOverflow: "ellipsis"
                }}>
                  {habit.name}
                </div>
                {target > 0 && (
                  <div data-testid={`habit-amount-${habit.id}`} style={{
                    display: "inline-block", marginTop: 4, padding: "2px 10px", borderRadius: 99,
                    fontSize: 12, fontWeight: 700, color: cs.text, background: cs.surface,
                    border: `1px solid ${cs.border}`, fontVariantNumeric: "tabular-nums"
                  }}>
                    {settings.lang === "ar"
                      ? <><bdi dir="ltr">{amountToday}</bdi> من <bdi dir="ltr">{target}</bdi></>
                      : <bdi dir="ltr">{amountToday} / {target}</bdi>}{unit ? ` ${unit}` : ""}
                  </div>
                )}
                {target === 0 && isDoneToday && (
                  <div style={{
                    display: "flex", alignItems: "center", gap: 4,
                    fontSize: 11, fontWeight: 700,
                    color: habit.color, background: habit.color + "18",
                    padding: "2px 10px", borderRadius: 99,
                    marginTop: 4, width: "fit-content"
                  }}>
                    <LucideIcon name="check-circle" size={10} strokeWidth={3} />
                    <span>{settings.lang === "ar" ? "أُنجزت اليوم" : "Done today"}</span>
                  </div>
                )}
              </div>

              {/* زر ⋯ */}
              <button onClick={e => {
                e.stopPropagation();
                setHabitMenuId(habitMenuId === habit.id ? null : habit.id);
              }} style={{
                width: 32, height: 32, borderRadius: 8,
                border: `1px solid ${cs.border}`,
                background: "transparent", color: cs.muted,
                cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center"
              }}>
                <LucideIcon name="more-horizontal" size={16} />
              </button>
            </div>

            {/* Log today's amount (measured habits only) */}
            {target > 0 && (
              <div onClick={e => e.stopPropagation()} style={{ display: "flex", alignItems: "center", gap: 8, padding: "0 16px 8px" }}>
                <span style={{ fontSize: 12, color: cs.muted, marginInlineEnd: 4 }}>{settings.lang === "ar" ? "سجّل الكمية" : "Log amount"}</span>
                <button type="button" aria-label={settings.lang === "ar" ? "إنقاص" : "Decrease"} disabled={amountToday <= 0}
                  onClick={() => toggleHab(habit.id, toDateKey(), Math.max(0, amountToday - 1))}
                  style={{ width: 30, height: 30, borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.text, fontSize: 16, cursor: amountToday <= 0 ? "default" : "pointer", opacity: amountToday <= 0 ? 0.5 : 1 }}>{"\u2212"}</button>
                <input type="number" inputMode="decimal" min={0} step="any" aria-label={settings.lang === "ar" ? "الكمية اليوم" : "Amount today"}
                  value={amountToday}
                  onChange={e => { const n = Number(e.target.value); toggleHab(habit.id, toDateKey(), Number.isFinite(n) && n > 0 ? Math.min(n, 1000000) : 0); }}
                  style={{ width: 64, height: 30, textAlign: "center", borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.text, fontWeight: 700, fontSize: 14 }} />
                <button type="button" aria-label={settings.lang === "ar" ? "زيادة" : "Increase"}
                  onClick={() => toggleHab(habit.id, toDateKey(), amountToday + 1)}
                  style={{ width: 30, height: 30, borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.text, fontSize: 16, cursor: "pointer" }}>+</button>
                <span style={{ fontSize: 12, color: cs.muted }}>{settings.lang === "ar"
                  ? <>من <bdi dir="ltr">{target}</bdi></>
                  : <bdi dir="ltr">/ {target}</bdi>}{unit ? ` ${unit}` : ""}</span>
              </div>
            )}

            {/* Divider */}
            <div style={{ height: 1, background: cs.border + "33", margin: "0 16px" }} />

            {/* Week strip */}
            <div className="habit-week" style={{
              display: "flex", alignItems: "center",
              gap: 8, padding: "8px 12px 6px"
            }}>
              {/* Streak */}
              <div className="habit-streak" style={{
                display: "flex", alignItems: "center",
                gap: 5, minWidth: 70
              }}>
                <LucideIcon name="flame" size={14} color={streak > 0 ? "#f59e0b" : cs.muted} fill={streak > 0 ? "#f59e0b22" : "none"} />
                <span style={{
                  fontSize: 14, fontWeight: 800,
                  color: streak > 0 ? "#f59e0b" : cs.muted,
                  fontVariantNumeric: "tabular-nums"
                }}>{streak}</span>
                <span style={{ fontSize: 10, color: cs.muted, fontWeight: 600 }}>{settings.lang === "ar" ? "يوم" : "d"}</span>
              </div>

              {/* أيام الأسبوع */}
              <div className="habit-week-days" style={{
                flex: 1, display: "flex",
                justifyContent: "center", gap: 5
              }}>
                {weekDays.map(day => {
                  const rawDay = (habHist[day.iso] || {})[habit.id];
                  const done = habitValueDone(rawDay, target || undefined);
                  const partial = target > 0 && !done && typeof rawDay === "number" && rawDay > 0;
                  return (
                    <div key={day.iso} onClick={e => {
                      e.stopPropagation();
                      toggleHab(habit.id, day.iso);
                    }} style={{
                      display: "flex", flexDirection: "column",
                      alignItems: "center", gap: 3, cursor: "pointer"
                    }}>
                      <span style={{
                        fontSize: 9,
                        color: day.isToday ? habit.color : cs.muted,
                        fontWeight: day.isToday ? 800 : 400
                      }}>{day.label}</span>
                      <div style={{
                        width: 28, height: 28, borderRadius: "50%",
                        background: done ? habit.color : partial ? `conic-gradient(${ringColor} ${Math.min(359, rawDay / target * 360)}deg, transparent 0)` : "transparent",
                        border: `2px solid ${done ? habit.color : partial ? ringColor : day.isToday ? habit.color + "99" : cs.border}`,
                        display: "flex", alignItems: "center",
                        justifyContent: "center",
                        transition: "all 0.15s",
                        boxShadow: done ? `0 2px 8px ${habit.color}55` : "none"
                      }}>
                        {done && <LucideIcon name="check" size={14} strokeWidth={3} color="#fff" />}
                        {partial && <span style={{ width: 20, height: 20, borderRadius: "50%", background: cs.card, color: cs.text, fontSize: 10, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}><bdi dir="ltr">{rawDay >= 100 ? "99+" : Math.round(rawDay * 10) / 10}</bdi></span>}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* عداد */}
              <div className="habit-week-count" style={{ minWidth: 35, textAlign: "right" }}>
                <span style={{
                  fontSize: 14, fontWeight: 800,
                  color: weekDone >= targetDays ? "#10b981" : habit.color
                }}>{weekDone}</span>
                <span style={{ fontSize: 11, color: cs.muted }}>/{targetDays}</span>
              </div>
            </div>

            {/* Progress bar */}
            <div style={{ height: 4, background: cs.border + "33" }}>
              <div style={{
                height: "100%", width: `${pct}%`,
                background: pct >= 100 ? "#10b981" : habit.color,
                borderRadius: "0 99px 99px 0",
                transition: "width 0.4s",
                boxShadow: pct > 0 ? `0 0 8px ${habit.color}55` : "none"
              }} />
            </div>

            {/* Context menu */}
            {habitMenuId === habit.id && (
              <div onClick={e => e.stopPropagation()} style={{
                margin: "6px 12px 10px",
                background: cs.surface,
                border: `1px solid ${cs.border}22`,
                borderRadius: 12, overflow: "hidden"
              }}>
                {[
                  { icon: <EditIcon size={16} color={cs.muted} />, label: settings.lang === "ar" ? "تعديل العادة" : "Edit habit",
                    action: () => { openHabitEditor(habit); setHabitMenuId(null); } },
                  { icon: <LucideIcon name="archive" size={16} color={cs.muted} />, label: settings.lang === "ar" ? "أرشفة" : "Archive",
                    action: () => { if (typeof setHabitArchived === "function") setHabitArchived(habit.id, true); setHabitMenuId(null); } },
                  { icon: <LucideIcon name="bar-chart-3" size={16} color={cs.muted} />, label: settings.lang === "ar" ? "عرض التفاصيل" : "View details",
                    action: () => { setSidebarSelection({ type: "habit", id: habit.id }); setHabitMenuId(null); } },
                  { icon: <TrashIcon size={16} color="#ef4444" />, label: settings.lang === "ar" ? "حذف" : "Delete", danger: true,
                    action: () => { deleteHabit(habit.id); setHabitMenuId(null); } }
                ].map((item, i) => (
                  <button key={i} onClick={item.action} style={{
                    display: "flex", alignItems: "center", gap: 10,
                    width: "100%", padding: "11px 14px",
                    border: "none",
                    borderTop: i > 0 ? `1px solid ${cs.border}22` : "none",
                    background: "transparent",
                    color: item.danger ? "#ef4444" : cs.text,
                    cursor: "pointer", fontSize: 13, textAlign: "left",
                    fontWeight: item.danger ? 600 : 500
                  }}>
                    <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 20 }}>{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
      {visibleHabitsForFolder.length === 0 && (
        <div data-testid="habits-empty">
          <div style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 48, padding: "8px 12px", background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 10, marginBottom: 8 }}>
            <LucideIcon name="repeat" size={18} color={accent} />
            <span style={{ flex: 1, fontSize: 13, fontWeight: 700, color: cs.text }}>{settings.lang === "ar" ? "لا توجد عادات" : "No habits yet"}</span>
            <span style={{ fontSize: 12, color: cs.muted, fontVariantNumeric: "tabular-nums" }}>0 / {(archivedHabitsForFolder || []).length}</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 8 }}>
            {HABIT_PRESETS.map(p => (
              <button key={p.id} type="button" onClick={() => setNewHabitInlineName(habitPresetLabel(p, settings.lang === "ar" ? "ar" : "en"))}
                style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 40, padding: "8px 10px", background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 9, color: cs.text, fontSize: 13, fontWeight: 600, cursor: "pointer", textAlign: "start", fontFamily: "inherit" }}>
                <LucideIcon name="plus" size={14} color={accent} />
                <span>{habitPresetLabel(p, settings.lang === "ar" ? "ar" : "en")}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Stage 7b Batch 2 (H06): archived habits, with unarchive. */}
      {(archivedHabitsForFolder || []).length > 0 && (
        <div data-testid="archived-habits" style={{ marginTop: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: cs.muted, marginBottom: 8, letterSpacing: 0.4 }}>
            {settings.lang === "ar" ? `المؤرشفة (${archivedHabitsForFolder.length})` : `Archived (${archivedHabitsForFolder.length})`}
          </div>
          {(archivedHabitsForFolder || []).map(habit => (
            <div key={habit.id} style={{ display: "flex", alignItems: "center", gap: 10, background: cs.card, border: `1px solid ${cs.border}55`, borderRadius: 12, padding: "10px 14px", marginBottom: 8, opacity: 0.75 }}>
              <LucideIcon name={getHabitIcon(habit.iconKey)} size={18} color={habit.color} />
              <span style={{ flex: 1, fontSize: 13, color: cs.text, fontWeight: 600 }}>{settings.lang === "ar" ? (habit.nameAr || habit.name || habit.nameEn) : (habit.nameEn || habit.name || habit.nameAr)}</span>
              <button onClick={() => typeof setHabitArchived === "function" && setHabitArchived(habit.id, false)} style={{ border: `1px solid ${accent}55`, background: accent + "18", color: accent, borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
                {settings.lang === "ar" ? "إلغاء الأرشفة" : "Unarchive"}
              </button>
              <button onClick={() => deleteHabit(habit.id)} style={{ border: `1px solid #7f1d1d55`, background: "#7f1d1d18", color: "#ef4444", borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
                {settings.lang === "ar" ? "حذف" : "Delete"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
