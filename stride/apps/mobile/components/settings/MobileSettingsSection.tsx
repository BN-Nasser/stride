import React, { useState } from "react";
import { View, Text, Pressable, Switch, TextInput, StyleSheet } from "react-native";
import {
  WEEK_START_OPTIONS, WEEKDAY_NAMES, SMART_LIST_IDS, isValidTime, isValidTimezone,
  setNotification, setWeekStart, setTimezone, toggleWeekendDay, moveSmartList, toggleSmartList,
  normalizeMobileSettings, type NotificationSettings, type SmartListId,
} from "@stride/shared";
import { useAccent, useLang } from "@/lib/prefs";
import { useMobileSettings } from "@/lib/useMobileSettings";
import { colors, fontFamily, radius, space, lazySheet, useTheme, accentTextOn } from "@/constants/theme";

const AR_DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const LIST_LABEL: Record<SmartListId, [string, string]> = {
  today: ["Today", "اليوم"], tomorrow: ["Tomorrow", "غدًا"], next7: ["Next 7 days", "الـ 7 أيام القادمة"], overdue: ["Overdue", "متأخرة"],
  nodate: ["No date", "بدون تاريخ"], high: ["High priority", "أولوية عالية"], completed: ["Completed", "المكتملة"],
};
type BoolKey = { [K in keyof NotificationSettings]: NotificationSettings[K] extends boolean ? K : never }[keyof NotificationSettings];
const NOTIF_ROWS: { key: BoolKey; en: string; ar: string }[] = [
  { key: "taskReminders", en: "Task reminders", ar: "تذكيرات المهام" },
  { key: "dueToday", en: "Due today", ar: "تستحق اليوم" },
  { key: "overdue", en: "Overdue tasks", ar: "المهام المتأخرة" },
  { key: "habits", en: "Habit check-ins", ar: "تسجيل العادات" },
  { key: "courses", en: "Course sessions", ar: "جلسات المقررات" },
  { key: "focusEnd", en: "Focus timer end", ar: "انتهاء مؤقت التركيز" },
  { key: "dailyDigest", en: "Daily digest", ar: "الملخص اليومي" },
  { key: "sound", en: "Sound", ar: "الصوت" },
  { key: "vibrate", en: "Vibration", ar: "الاهتزاز" },
];

/** Time field that only commits a valid HH:MM (24h) value. */
function TimeField({ value, onCommit, accent }: { value: string; onCommit: (v: string) => void; accent: string }) {
  const [text, setText] = useState(value);
  const bad = !isValidTime(text);
  return (
    <TextInput
      value={text}
      onChangeText={(v) => { setText(v); if (isValidTime(v)) onCommit(v); }}
      onBlur={() => { if (bad) setText(value); }}
      placeholder="HH:MM" placeholderTextColor={colors.muted} maxLength={5} keyboardType="numbers-and-punctuation"
      style={[styles.time, { borderColor: bad ? colors.danger : accent }]} accessibilityLabel="HH:MM"
    />
  );
}

/** Notifications, date and time, smart lists and About. Stored on this device only (see useMobileSettings). Layout follows the writing direction in Arabic. */
export function MobileSettingsSection() {
  useTheme();
  const ar = useLang() === "ar";
  const accent = useAccent();
  const L = (en: string, a: string) => (ar ? a : en);
  const [s, update] = useMobileSettings();
  const [tz, setTz] = useState(s.datetime.timezone ?? "");
  const row = ar ? ("row-reverse" as const) : ("row" as const);
  const n = s.notifications;
  const chip = (on: boolean) => [styles.chip, { borderColor: on ? accent : colors.border, backgroundColor: on ? accent : "transparent" }];
  const chipText = (on: boolean) => [styles.chipText, { color: on ? accentTextOn(accent) : colors.text }];
  const dayName = (d: number) => (ar ? AR_DAYS[d] : WEEKDAY_NAMES[d]);

  return (
    <View style={styles.wrap}>
      <Text style={[styles.h, ar && styles.rtl]}>{L("Notifications", "الإشعارات")}</Text>
      <Text style={[styles.hint, ar && styles.rtl]}>{L("Preferences only for now: reminders are not scheduled yet.", "تفضيلات فقط حاليًا: لم يتم جدولة التذكيرات بعد.")}</Text>
      <View style={[styles.line, { flexDirection: row }]}>
        <Text style={styles.label}>{L("Allow notifications", "السماح بالإشعارات")}</Text>
        <Switch value={n.enabled} onValueChange={(v) => update((x) => setNotification(x, "enabled", v))} trackColor={{ true: accent, false: colors.border }} />
      </View>
      {NOTIF_ROWS.map((r) => (
        <View key={r.key} style={[styles.line, { flexDirection: row, opacity: n.enabled ? 1 : 0.45 }]}>
          <Text style={styles.label}>{L(r.en, r.ar)}</Text>
          <Switch disabled={!n.enabled} value={n[r.key]} onValueChange={(v) => update((x) => setNotification(x, r.key, v))} trackColor={{ true: accent, false: colors.border }} />
        </View>
      ))}
      {n.dailyDigest ? (
        <View style={[styles.line, { flexDirection: row }]}>
          <Text style={styles.label}>{L("Digest time", "وقت الملخص")}</Text>
          <TimeField key={"dg" + n.dailyDigestTime} value={n.dailyDigestTime} accent={accent} onCommit={(v) => update((x) => setNotification(x, "dailyDigestTime", v))} />
        </View>
      ) : null}
      <View style={[styles.line, { flexDirection: row }]}>
        <Text style={styles.label}>{L("Quiet hours", "ساعات الهدوء")}</Text>
        <Switch value={n.quietHours} onValueChange={(v) => update((x) => setNotification(x, "quietHours", v))} trackColor={{ true: accent, false: colors.border }} />
      </View>
      {n.quietHours ? (
        <View style={[styles.line, { flexDirection: row }]}>
          <Text style={styles.hint}>{L("From", "من")}</Text>
          <TimeField key={"qs" + n.quietStart} value={n.quietStart} accent={accent} onCommit={(v) => update((x) => setNotification(x, "quietStart", v))} />
          <Text style={styles.hint}>{L("to", "إلى")}</Text>
          <TimeField key={"qe" + n.quietEnd} value={n.quietEnd} accent={accent} onCommit={(v) => update((x) => setNotification(x, "quietEnd", v))} />
        </View>
      ) : null}

      <Text style={[styles.h, ar && styles.rtl]}>{L("Date and time", "التاريخ والوقت")}</Text>
      <Text style={[styles.label, ar && styles.rtl]}>{L("Week starts on", "يبدأ الأسبوع يوم")}</Text>
      <View style={[styles.chips, { flexDirection: row }]}>
        {WEEK_START_OPTIONS.map((d) => (
          <Pressable key={d} onPress={() => update((x) => setWeekStart(x, d))} style={chip(s.datetime.weekStart === d)} accessibilityRole="button" accessibilityState={{ selected: s.datetime.weekStart === d }}>
            <Text style={chipText(s.datetime.weekStart === d)}>{dayName(d)}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={[styles.label, ar && styles.rtl]}>{L("Weekend days", "أيام العطلة")}</Text>
      <View style={[styles.chips, { flexDirection: row }]}>
        {[6, 0, 1, 2, 3, 4, 5].map((d) => {
          const on = s.datetime.weekend.includes(d);
          return (
            <Pressable key={d} onPress={() => update((x) => toggleWeekendDay(x, d))} style={chip(on)} accessibilityRole="button" accessibilityState={{ selected: on }}>
              <Text style={chipText(on)}>{dayName(d)}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={[styles.line, { flexDirection: row }]}>
        <Text style={styles.label}>{L("24-hour time", "نظام 24 ساعة")}</Text>
        <Switch value={s.datetime.use24h} onValueChange={(v) => update((x) => normalizeMobileSettings({ ...x, datetime: { ...x.datetime, use24h: v } }))} trackColor={{ true: accent, false: colors.border }} />
      </View>
      <Text style={[styles.label, ar && styles.rtl]}>{L("Time zone (IANA name, empty = this device)", "المنطقة الزمنية (اسم IANA، فارغ = هذا الجهاز)")}</Text>
      <TextInput
        value={tz} onChangeText={(v) => { setTz(v); if (v.trim() === "") update((x) => setTimezone(x, null)); else if (isValidTimezone(v.trim())) update((x) => setTimezone(x, v.trim())); }}
        placeholder="Africa/Cairo" placeholderTextColor={colors.muted} autoCapitalize="none" autoCorrect={false}
        style={[styles.input, { borderColor: tz.trim() !== "" && !isValidTimezone(tz.trim()) ? colors.danger : colors.border, textAlign: ar ? "right" : "left" }]}
      />

      <Text style={[styles.h, ar && styles.rtl]}>{L("Smart lists", "القوائم الذكية")}</Text>
      {s.smartLists.map((p, i) => (
        <View key={p.id} style={[styles.line, { flexDirection: row }]}>
          <Text style={[styles.label, { flex: 1 }]}>{ar ? LIST_LABEL[p.id][1] : LIST_LABEL[p.id][0]}</Text>
          <Pressable disabled={i === 0} onPress={() => update((x) => moveSmartList(x, p.id, -1))} style={[styles.mini, i === 0 && { opacity: 0.3 }]} accessibilityLabel={L("Move up", "أعلى")}><Text style={styles.miniText}>↑</Text></Pressable>
          <Pressable disabled={i === s.smartLists.length - 1} onPress={() => update((x) => moveSmartList(x, p.id, 1))} style={[styles.mini, i === s.smartLists.length - 1 && { opacity: 0.3 }]} accessibilityLabel={L("Move down", "أسفل")}><Text style={styles.miniText}>↓</Text></Pressable>
          <Switch value={p.visible} onValueChange={() => update((x) => toggleSmartList(x, p.id))} trackColor={{ true: accent, false: colors.border }} />
        </View>
      ))}
      <Text style={[styles.hint, ar && styles.rtl]}>{L(`${SMART_LIST_IDS.length} lists. Hidden lists stay available in search.`, `${SMART_LIST_IDS.length} قوائم. القوائم المخفية تبقى متاحة في البحث.`)}</Text>

      <Text style={[styles.h, ar && styles.rtl]}>{L("About", "حول")}</Text>
      <Text style={[styles.hint, ar && styles.rtl]}>{L("Stride. These settings live on this device only: they are not synced and not part of backups.", "Stride. هذه الإعدادات محفوظة على هذا الجهاز فقط: لا تتم مزامنتها ولا تدخل في النسخ الاحتياطي.")}</Text>
    </View>
  );
}

const styles = lazySheet(() => StyleSheet.create({
  wrap: { gap: space.sm, paddingBottom: space.xxl },
  h: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 16, marginTop: space.lg },
  rtl: { textAlign: "right", writingDirection: "rtl" },
  line: { alignItems: "center", justifyContent: "space-between", gap: space.sm, paddingVertical: 2 },
  label: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 14 },
  hint: { color: colors.muted, fontFamily: fontFamily.regular, fontSize: 12 },
  chips: { flexWrap: "wrap", gap: space.sm },
  chip: { borderWidth: 1, borderRadius: radius.full, paddingHorizontal: space.md, paddingVertical: 6 },
  chipText: { fontFamily: fontFamily.medium, fontSize: 13 },
  input: { borderWidth: 1, borderRadius: radius.md, color: colors.text, paddingHorizontal: space.md, paddingVertical: 8, fontFamily: fontFamily.regular },
  time: { borderWidth: 1, borderRadius: radius.md, color: colors.text, minWidth: 72, textAlign: "center", paddingVertical: 6, fontFamily: fontFamily.medium },
  mini: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  miniText: { color: colors.text, fontSize: 16 },
}));
