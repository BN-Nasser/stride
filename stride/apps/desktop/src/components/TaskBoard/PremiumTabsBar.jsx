import React from "react";
import { LucideIcon } from "../icons/Icons";
import { PREMIUM_TABS, PREMIUM_TAB_LABELS, weekDays, addDaysIso, parseIso } from "../../utils/premiumTabs";

const TAB_ICONS = { inbox: "inbox", next: "play", week: "calendar-days", waiting: "hourglass", someday: "moon", done: "check-circle", trash: "trash-2" };
const DAY_NAMES = {
  en: ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"],
  ar: ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"],
};

// Week strip (Saturday..Friday, today by default) + the premium tabs.
// The return-to-today icon appears only when the selected day is not today.
export default function PremiumTabsBar({ bg, accent, isRTL, tab, setTab, counts, dayIso, setDayIso, todayIso, trashCount, onEmptyTrash }) {
  const ar = isRTL;
  const days = weekDays(dayIso);
  const [confirmEmpty, setConfirmEmpty] = React.useState(false);
  return (
    <div data-testid="premium-tabs" style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
        <button type="button" aria-label={ar ? "الأسبوع اللي فات" : "Previous week"} title={ar ? "الأسبوع اللي فات" : "Previous week"}
          onClick={() => setDayIso(addDaysIso(dayIso, -7))}
          style={{ width: 28, height: 36, borderRadius: 8, border: `1px solid ${bg.border}`, background: "transparent", color: bg.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <LucideIcon name={ar ? "chevron-right" : "chevron-left"} size={15} />
        </button>
        <div role="tablist" aria-label={ar ? "أيام الأسبوع" : "Week days"} style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4 }}>
          {days.map((iso, i) => {
            const selected = iso === dayIso;
            const isToday = iso === todayIso;
            return (
              <button key={iso} type="button" role="tab" aria-selected={selected} data-day-iso={iso} onClick={() => setDayIso(iso)}
                style={{ padding: "5px 2px", borderRadius: 9, border: `1px solid ${selected ? accent : bg.border}`, background: selected ? accent + "1c" : "transparent", color: selected ? accent : bg.muted, cursor: "pointer", fontFamily: "inherit", lineHeight: 1.2 }}>
                <div style={{ fontSize: 10.5, fontWeight: 700 }}>{DAY_NAMES[ar ? "ar" : "en"][i]}</div>
                <div style={{ fontSize: 15, fontWeight: 800, color: isToday && !selected ? accent : undefined, fontVariantNumeric: "tabular-nums" }}>{parseIso(iso)?.getDate()}</div>
              </button>
            );
          })}
        </div>
        <button type="button" aria-label={ar ? "الأسبوع الجاي" : "Next week"} title={ar ? "الأسبوع الجاي" : "Next week"}
          onClick={() => setDayIso(addDaysIso(dayIso, 7))}
          style={{ width: 28, height: 36, borderRadius: 8, border: `1px solid ${bg.border}`, background: "transparent", color: bg.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <LucideIcon name={ar ? "chevron-left" : "chevron-right"} size={15} />
        </button>
        {dayIso !== todayIso && (
          <button type="button" data-testid="return-to-today" aria-label={ar ? "العودة لليوم" : "Return to today"} title={ar ? "العودة لليوم" : "Return to today"}
            onClick={() => setDayIso(todayIso)}
            style={{ height: 36, padding: "0 10px", borderRadius: 8, border: "none", background: accent, color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, fontFamily: "inherit", flexShrink: 0 }}>
            <LucideIcon name="rotate-ccw" size={14} color="#fff" />
            <span>{ar ? "اليوم" : "Today"}</span>
          </button>
        )}
      </div>
      <div role="tablist" aria-label={ar ? "تابات المهام" : "Task tabs"} style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
        {PREMIUM_TABS.map((id) => {
          const active = tab === id;
          return (
            <button key={id} type="button" role="tab" aria-selected={active} data-premium-tab={id} onClick={() => { setTab(id); setConfirmEmpty(false); }}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 12px", borderRadius: 9, border: `1px solid ${active ? accent : bg.border}`, background: active ? accent + "1c" : "transparent", color: active ? accent : bg.muted, cursor: "pointer", fontSize: 12.5, fontWeight: active ? 800 : 600, fontFamily: "inherit" }}>
              <LucideIcon name={TAB_ICONS[id]} size={14} color={active ? accent : bg.muted} />
              <span>{PREMIUM_TAB_LABELS[id][ar ? "ar" : "en"]}</span>
              <span style={{ fontSize: 11, fontVariantNumeric: "tabular-nums", opacity: 0.85 }}>{counts?.[id] ?? 0}</span>
            </button>
          );
        })}
        {tab === "trash" && trashCount > 0 && (confirmEmpty ? (
          <span style={{ display: "flex", alignItems: "center", gap: 6, marginInlineStart: "auto", fontSize: 12, color: "#ef4444", fontWeight: 700 }}>
            <span>{ar ? `حذف ${trashCount} نهائيًا؟ مش هيرجعوا.` : `Permanently delete ${trashCount}? This cannot be undone.`}</span>
            <button type="button" data-testid="empty-trash-confirm" onClick={() => { onEmptyTrash(); setConfirmEmpty(false); }}
              style={{ padding: "6px 12px", borderRadius: 8, border: "none", background: "#ef4444", color: "#fff", cursor: "pointer", fontSize: 12, fontWeight: 800, fontFamily: "inherit" }}>
              {ar ? "إفراغ السلة" : "Empty trash"}
            </button>
            <button type="button" onClick={() => setConfirmEmpty(false)}
              style={{ padding: "6px 12px", borderRadius: 8, border: `1px solid ${bg.border}`, background: "transparent", color: bg.muted, cursor: "pointer", fontSize: 12, fontWeight: 700, fontFamily: "inherit" }}>
              {ar ? "إلغاء" : "Cancel"}
            </button>
          </span>
        ) : (
          <button type="button" data-testid="empty-trash" onClick={() => setConfirmEmpty(true)}
            style={{ marginInlineStart: "auto", padding: "7px 12px", borderRadius: 9, border: "1px solid #ef444455", background: "transparent", color: "#ef4444", cursor: "pointer", fontSize: 12.5, fontWeight: 700, fontFamily: "inherit" }}>
            {ar ? "إفراغ السلة" : "Empty trash"}
          </button>
        ))}
      </div>
    </div>
  );
}
