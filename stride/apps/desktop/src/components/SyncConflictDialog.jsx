import React, { useState } from "react";

const LABELS = {
  tasks: ["Tasks", "المهام"], courseDefs: ["Courses", "المقررات"], habitDefs: ["Habits", "العادات"],
  folders: ["Tracks", "المسارات"], folderPages: ["Pages", "الصفحات"], notes: ["Notes", "الملاحظات"],
  iconLibrary: ["Icon library", "مكتبة الأيقونات"], progress: ["Course progress", "تقدم المقررات"],
  subProg: ["Sub-progress", "التقدم الفرعي"], habits: ["Habit calendar", "تقويم العادات"],
  habHist: ["Habit history", "سجل العادات"], settings: ["Settings", "الإعدادات"], icons: ["Icons", "الأيقونات"],
  graphSettings: ["Graph settings", "إعدادات الرسم"], recStart: ["Start date", "تاريخ البداية"],
  customFilters: ["Custom filters", "الفلاتر المخصصة"], customTags: ["Custom tags", "الوسوم المخصصة"],
  coreFolderPages: ["Core track pages", "صفحات المسارات الأساسية"], quotesLibrary: ["Quotes library", "مكتبة الاقتباسات"],
  focusRecords: ["Focus sessions", "جلسات التركيز"], focusDailyLog: ["Focus daily log", "سجل التركيز اليومي"], quotesPrefs: ["Quotes settings", "إعدادات الاقتباسات"],
  journalEntries: ["Journal entries", "اليوميات"], countdowns: ["Countdowns", "العدّ التنازلي"],
  folderPageItems: ["Page items", "عناصر الصفحات"], folderPageNotebooks: ["Page notebooks", "دفاتر الصفحات"],
  addBarPrefs: ["Add-bar settings", "إعدادات شريط الإضافة"], focusPresets: ["Focus presets", "قوالب التركيز"],
  groupSort: ["Group and sort", "التجميع والترتيب"], listPrefs: ["Track order", "ترتيب المسارات"],
  smartListModes: ["Smart tracks", "المسارات الذكية"], calendarVisible: ["Calendar visibility", "ظهور التقويمات"],
  sketchScope: ["Night sketch scope", "نطاق رسم الليل"],
};

function download(name, data) {
  try {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch { /* ignore */ }
}

export default function SyncConflictDialog({ cs, accent, isRTL, cloudSync }) {
  const c = cloudSync.conflict;
  const [confirming, setConfirming] = useState(false);
  const L = (en, ar) => (isRTL ? ar : en);
  // The device holds data from another account's unfinished switch: copying or saving it from this account is not offered.
  const pend = c.devicePendingOther === true;
  const border = cs.border || "rgba(128,128,128,0.45)";
  const title = pend
    ? L("This device holds data from another account's unfinished switch", "هذا الجهاز يحتوي بيانات من عملية تبديل حساب لم تكتمل")
    : c.reason === "other-account"
    ? L("This device has data from another account", "هذا الجهاز يحتوي بيانات حساب آخر")
    : L("This device and the cloud have different data", "بيانات مختلفة على الجهاز والسحابة");
  const btn = { padding: "10px 16px", borderRadius: 10, cursor: "pointer", fontWeight: 600 };
  return (
    <div data-testid="sync-conflict" style={{ position: "absolute", inset: 0, zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", background: c.reason === "other-account" ? (cs.bg || "#0b1020") : "rgba(0,0,0,0.6)" }}>
      <div style={{ width: 520, maxWidth: "92vw", maxHeight: "88vh", overflow: "auto", padding: 24, borderRadius: 16, background: cs.card || cs.bg, border: `1px solid ${border}`, color: cs.text }}>
        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>{title}</div>
        {c.reason === "other-account" && (
          <div data-testid="sync-other-account-note" style={{ fontSize: 13.5, lineHeight: 1.6, marginBottom: 10, padding: 10, borderRadius: 10, border: "1px solid #f59e0b" }}>
            {pend
              ? L("That data stays hidden until you choose. Nothing is uploaded.", "تبقى تلك البيانات مخفية حتى تختار. لا يتم رفع أي شيء.")
              : L("This device holds data that was not synced with the account you are signed in to. It is hidden until you choose. Nothing was uploaded.",
               "هذا الجهاز يحتوي على بيانات لم تتم مزامنتها مع الحساب الذي سجّلت الدخول به. هي مخفية حتى تختار. لم يتم رفع أي شيء.")}
          </div>
        )}
        <div style={{ fontSize: 13.5, lineHeight: 1.6, marginBottom: 12, color: cs.muted }}>
          {pend
            ? L("Syncing is paused. Nothing changes until you pick an option below.", "المزامنة متوقفة. لا يتغير شيء حتى تختار أحد الخيارات أدناه.")
            : L("Nothing has been changed. Syncing is paused until you choose. A backup copy of both sides was saved on this device.",
             "لم يتم تغيير أي شيء. المزامنة متوقفة حتى تختار. تم حفظ نسخة احتياطية من الطرفين على هذا الجهاز.")}
        </div>
        {c.reason !== "other-account" && <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse", marginBottom: 14 }}>
          <thead><tr style={{ color: cs.muted, textAlign: isRTL ? "right" : "left" }}><th>{L("Category", "الفئة")}</th><th>{L("Cloud", "السحابة")}</th><th>{L("This device", "هذا الجهاز")}</th></tr></thead>
          <tbody>
            {c.categories.map((x) => (
              <tr key={x.key} data-testid={"conflict-row-" + x.key}><td>{(LABELS[x.key] || [x.key, x.key])[isRTL ? 1 : 0]}</td><td>{x.cloud}</td><td>{x.device}</td></tr>
            ))}
          </tbody>
        </table>}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
          {!pend && <button data-testid="sync-export-device" onClick={() => download("stride-device-backup.json", cloudSync.getConflictExports().device)} style={{ ...btn, background: "transparent", color: cs.text, border: `1px solid ${border}` }}>{L("Save device data to a file", "حفظ بيانات الجهاز في ملف")}</button>}
          <button data-testid="sync-export-cloud" onClick={() => download("stride-cloud-backup.json", cloudSync.getConflictExports().cloud)} style={{ ...btn, background: "transparent", color: cs.text, border: `1px solid ${border}` }}>{L("Save cloud data to a file", "حفظ بيانات السحابة في ملف")}</button>
        </div>
        {!confirming ? (
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button data-testid="sync-use-cloud" onClick={() => cloudSync.resolveConflict("cloud")} style={{ ...btn, border: "none", background: accent, color: "#fff" }}>{pend ? L("Use this account's cloud data on this device", "استخدم بيانات سحابة هذا الحساب على هذا الجهاز") : L("Use cloud data on this device", "استخدم بيانات السحابة على هذا الجهاز")}</button>
            {!pend && <button data-testid="sync-use-device" disabled={!c.canReplaceCloud} onClick={() => setConfirming(true)} style={{ ...btn, background: "transparent", color: cs.text, border: `1px solid ${border}`, opacity: c.canReplaceCloud ? 1 : 0.5 }}>{(c.reason === "other-account" ? L("Copy this device's data into this account", "انسخ بيانات الجهاز إلى هذا الحساب") : L("Use this device (replace cloud)", "استخدم هذا الجهاز (يستبدل السحابة)"))}</button>}
          </div>
        ) : (
          <div data-testid="sync-confirm-replace" style={{ padding: 12, borderRadius: 10, border: "1px solid #ef4444" }}>
            <div style={{ fontSize: 13.5, marginBottom: 10 }}>{c.reason === "other-account"
              ? L("This copies the data on this device into the account you are signed in to and replaces that account's cloud data. Only continue if both accounts are yours.", "سيتم نسخ بيانات هذا الجهاز إلى الحساب الذي سجّلت الدخول به واستبدال بياناته على السحابة. تابع فقط إذا كان الحسابان لك.")
              : L("This replaces the cloud copy with this device's data. Items that exist only in the cloud will be removed from the cloud (a copy stays on this device). Continue?", "سيتم استبدال نسخة السحابة ببيانات هذا الجهاز. ما يوجد في السحابة فقط سيُحذف منها (تبقى نسخة على هذا الجهاز). متابعة؟")}</div>
            <div style={{ display: "flex", gap: 10 }}>
              <button data-testid="sync-confirm-replace-yes" onClick={() => cloudSync.resolveConflict("device")} style={{ ...btn, border: "none", background: "#ef4444", color: "#fff" }}>{L("Replace cloud", "استبدال السحابة")}</button>
              <button onClick={() => setConfirming(false)} style={{ ...btn, background: "transparent", color: cs.text, border: `1px solid ${border}` }}>{L("Cancel", "إلغاء")}</button>
            </div>
          </div>
        )}
        {!c.canReplaceCloud && !pend && <div style={{ fontSize: 12, color: "#ef4444", marginTop: 8 }}>{L("Replacing the cloud is disabled because a local copy of the cloud data could not be saved.", "استبدال السحابة معطل لأنه تعذر حفظ نسخة محلية من بيانات السحابة.")}</div>}
      </div>
    </div>
  );
}
