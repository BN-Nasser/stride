import React, { useEffect, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { colors, fontFamily, radius, lazySheet, useTheme } from "@/constants/theme";
import { THEMES } from "@/constants/themes";

export const LABELS: Record<string, [string, string]> = {
  tasks: ["Tasks", "المهام"], courseDefs: ["Courses", "المقررات"], habitDefs: ["Habits", "العادات"],
  folders: ["Lists", "القوائم"], folderPages: ["Pages", "الصفحات"], notes: ["Notes", "الملاحظات"],
  iconLibrary: ["Icon library", "مكتبة الأيقونات"], progress: ["Course progress", "تقدم المقررات"],
  subProg: ["Sub-progress", "التقدم الفرعي"], habits: ["Habit calendar", "تقويم العادات"],
  habHist: ["Habit history", "سجل العادات"], settings: ["Settings", "الإعدادات"], icons: ["Icons", "الأيقونات"],
  graphSettings: ["Graph settings", "إعدادات الرسم"], recStart: ["Start date", "تاريخ البداية"],
  customFilters: ["Custom filters", "الفلاتر المخصصة"], customTags: ["Custom tags", "الوسوم المخصصة"],
  coreFolderPages: ["Core list pages", "صفحات القوائم الأساسية"], quotesLibrary: ["Quotes library", "مكتبة الاقتباسات"],
  folderPageItems: ["Page items", "عناصر الصفحات"], folderPageNotebooks: ["Page notebooks", "دفاتر الصفحات"],
  focusRecords: ["Focus sessions", "جلسات التركيز"], focusDailyLog: ["Focus daily log", "سجل التركيز اليومي"],
  quotesPrefs: ["Quotes settings", "إعدادات الاقتباسات"],
  journalEntries: ["Journal entries", "اليوميات"], countdowns: ["Countdowns", "العدّ التنازلي"],
};

type Conflict = {
  reason: string;
  categories: { key: string; cloud: number | string; device: number | string }[];
  canReplaceCloud: boolean;
  deviceOwnerEmail: string;
  signedInEmail: string;
};

const themeName = (id: unknown, ar: boolean) => {
  const t = THEMES.find((x) => x.id === id);
  return t ? (ar ? t.nameAr : t.name) : String(id ?? "-");
};
/** Which settings differ between the two copies. Theme and language show their values; other keys show names only. */
function settingsDiff(ex: { device: any; cloud: any } | null, ar: boolean): string[] {
  const dev = ex?.device?.settings ?? ex?.device?.data?.settings;
  const cl = ex?.cloud?.settings ?? ex?.cloud?.data?.settings;
  if (!dev || !cl || typeof dev !== "object" || typeof cl !== "object") return [];
  const out: string[] = [];
  for (const k of Array.from(new Set([...Object.keys(dev), ...Object.keys(cl)])).sort()) {
    if (JSON.stringify(dev[k]) === JSON.stringify(cl[k])) continue;
    if (k === "theme") out.push(`${ar ? "السمة" : "Theme"}: ${themeName(cl[k], ar)} / ${themeName(dev[k], ar)}`);
    else if (k === "lang") out.push(`${ar ? "اللغة" : "Language"}: ${String(cl[k] ?? "-")} / ${String(dev[k] ?? "-")}`);
    else out.push(k);
  }
  return out.slice(0, 8);
}

export function SyncConflictModal({ c, ar, accent, resolve, getExports, gated }: { gated?: boolean; c: Conflict | null; ar: boolean; accent: string; resolve: (w: "cloud" | "device") => void; getExports?: () => { device: any; cloud: any } }) { useTheme();
  const [confirming, setConfirming] = useState(false);
  // A conflict object that changes while the modal is open means the cloud moved and the snapshot was
  // refreshed: reset any armed destructive confirmation and say so before the user confirms again.
  const [refreshed, setRefreshed] = useState(false);
  const lastNonce = useRef(0);
  useEffect(() => {
    if (!c) {
      setRefreshed(false);
      return;
    }
    const n = (c as { nonce?: number }).nonce || 0;
    if (n !== lastNonce.current) {
      // A new snapshot while an earlier one was shown (including across the brief null gap when a
      // decision is being executed) means the cloud changed: say so before any new confirmation.
      if (lastNonce.current !== 0) setRefreshed(true);
      lastNonce.current = n;
    }
    setConfirming(false);
  }, [c]);
  const L = (en: string, a: string) => (ar ? a : en);
  const other = c?.reason === "other-account";
  const txt = { color: colors.text, fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 21, textAlign: ar ? ("right" as const) : ("left" as const) };
  const muted = { ...txt, color: colors.muted };
  const btn = { paddingVertical: 13, paddingHorizontal: 14, borderRadius: radius.md, marginTop: 10, alignItems: "center" as const };
  return (
    <Modal visible={Boolean(c)} transparent animationType="fade" onRequestClose={() => {}}>
      <View style={{ flex: 1, backgroundColor: gated ? colors.bg : "rgba(0,0,0,0.7)", justifyContent: "center", padding: 18 }}>
        <View style={{ backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: "rgba(148,163,184,0.25)", padding: 18, maxHeight: "88%" }}>
          <ScrollView>
            <Text style={[txt, { fontSize: 18, fontWeight: "700", marginBottom: 8 }]}>
              {other ? L("This device has data from another account", "هذا الجهاز يحتوي بيانات حساب آخر") : L("This device and the cloud have different data", "بيانات مختلفة على الجهاز والسحابة")}
            </Text>
            {other ? (
              <Text style={[txt, { padding: 10, borderRadius: 10, borderWidth: 1, borderColor: "#f59e0b", marginBottom: 8 }]}>
                {L("This device holds data that was not synced with the account you are signed in to. It is hidden until you choose. Nothing was uploaded.", "هذا الجهاز يحتوي على بيانات لم تتم مزامنتها مع الحساب الذي سجّلت الدخول به. هي مخفية حتى تختار. لم يتم رفع أي شيء.")}
              </Text>
            ) : null}
            <Text style={[muted, { marginBottom: 10 }]}>{L("Nothing has been changed. Sync is paused until you choose.", "لم يتم تغيير أي شيء. المزامنة متوقفة حتى تختار.")}</Text>
            {!other ? <View style={{ flexDirection: ar ? "row-reverse" : "row", paddingBottom: 4 }}>
              <Text style={[muted, { flex: 2, fontWeight: "700" }]}>{L("Category", "الفئة")}</Text>
              <Text style={[muted, { flex: 1, fontWeight: "700" }]}>{L("Cloud", "السحابة")}</Text>
              <Text style={[muted, { flex: 1, fontWeight: "700" }]}>{L("This device", "هذا الجهاز")}</Text>
            </View> : null}
            {(other ? [] : c?.categories || []).map((x) => {
              const diff = x.key === "settings" && getExports ? settingsDiff(getExports(), ar) : [];
              return (
                <View key={x.key} style={{ paddingVertical: 3 }}>
                  <View style={{ flexDirection: ar ? "row-reverse" : "row" }}>
                    <Text style={[txt, { flex: 2 }]}>{(LABELS[x.key] || [x.key, x.key])[ar ? 1 : 0]}</Text>
                    <Text style={[txt, { flex: 1 }]}>{x.cloud}</Text>
                    <Text style={[txt, { flex: 1 }]}>{x.device}</Text>
                  </View>
                  {diff.length ? (
                    <Text style={[muted, { fontSize: 12, lineHeight: 18 }]}>
                      {L("Differs (cloud / this device): ", "المختلف (السحابة / هذا الجهاز): ")}
                      {diff.join(" · ")}
                    </Text>
                  ) : null}
                </View>
              );
            })}
            {refreshed ? (
              <View style={{ marginTop: 12, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.danger }}>
                <Text style={txt}>
                  {L("The cloud data changed since this warning first appeared. The comparison below is up to date - review it before choosing.", "تغيّرت بيانات السحابة منذ ظهور هذا التحذير. المقارنة أدناه محدثة - راجعها قبل الاختيار.")}
                </Text>
              </View>
            ) : null}
            {!confirming ? (
              <>
                <Pressable onPress={() => resolve("cloud")} style={[btn, { backgroundColor: accent }]}>
                  <Text style={[txt, { fontWeight: "700", textAlign: "center" }]}>{L("Use cloud data on this device", "استخدم بيانات السحابة على هذا الجهاز")}</Text>
                </Pressable>
                {c?.canReplaceCloud ? (
                  <Pressable onPress={() => setConfirming(true)} style={[btn, { borderWidth: 1, borderColor: "rgba(148,163,184,0.5)" }]}>
                    <Text style={[txt, { fontWeight: "700", textAlign: "center" }]}>
                      {other ? L("Copy this device's data into this account", "انسخ بيانات الجهاز إلى هذا الحساب") : L("Use this device (replaces cloud)", "استخدم هذا الجهاز (يستبدل السحابة)")}
                    </Text>
                  </Pressable>
                ) : (
                  <Text style={[txt, { color: "#f87171", marginTop: 10 }]}>{L("Replacing the cloud is not available because a local copy of the cloud data could not be saved.", "استبدال السحابة غير متاح لأنه تعذر حفظ نسخة محلية من بيانات السحابة.")}</Text>
                )}
              </>
            ) : (
              <View style={{ marginTop: 12, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.danger }}>
                <Text style={txt}>
                  {other
                    ? L("This copies the data on this device into the account you are signed in to and replaces that account's cloud data. Only continue if both accounts are yours.", "سيتم نسخ بيانات هذا الجهاز إلى الحساب الذي سجّلت الدخول به واستبدال بياناته على السحابة. تابع فقط إذا كان الحسابان لك.")
                    : L("This replaces the cloud copy with this device's data. A copy of the cloud data is kept on this device.", "سيتم استبدال نسخة السحابة ببيانات هذا الجهاز. تُحفظ نسخة من بيانات السحابة على هذا الجهاز.")}
                </Text>
                <Pressable onPress={() => resolve("device")} style={[btn, { backgroundColor: colors.danger }]}>
                  <Text style={[txt, { fontWeight: "700", textAlign: "center" }]}>{L("Replace cloud", "استبدال السحابة")}</Text>
                </Pressable>
                <Pressable onPress={() => setConfirming(false)} style={[btn, { borderWidth: 1, borderColor: "rgba(148,163,184,0.5)" }]}>
                  <Text style={[txt, { textAlign: "center" }]}>{L("Cancel", "إلغاء")}</Text>
                </Pressable>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
