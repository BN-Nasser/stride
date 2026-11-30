import React, { useMemo, useState } from "react";
import { View, Text, Pressable, ScrollView, TextInput, StyleSheet } from "react-native";
import {
  CALENDAR_MODES, calendarDays, stepCalendarAnchor, tasksByDay, visibleCounts, dayLabel, clampSpan, MAX_SPAN,
  type CalendarMode, type StrideTask,
} from "@stride/shared";
import { TaskCalendar } from "@/components/tasks/TaskCalendar";
import { colors, fontFamily, radius, space, lazySheet, useTheme, accentTextOn } from "@/constants/theme";

const MODE_LABEL: Record<CalendarMode, [string, string]> = {
  month: ["Month", "شهر"], week: ["Week", "أسبوع"], day: ["Day", "يوم"], agenda: ["Agenda", "جدول"], "multi-day": ["Days", "أيام"], "multi-week": ["Weeks", "أسابيع"],
};

type Props = {
  tasks: StrideTask[]; ar: boolean; accent: string; today: string;
  weekStart: number; weekend: number[];
  onOpen: (t: StrideTask) => void; onToggle: (t: StrideTask) => void; onAddOnDay: (title: string, day: string) => void;
  header?: React.ReactNode;
};

/** Calendar with span modes (month, week, day, agenda, days, weeks). Month uses TaskCalendar. Other modes list the visible days; Week steps 7 days, and the grid starts on weekStart (default Saturday). */
export function SpanCalendar({ tasks, ar, accent, today, weekStart, weekend, onOpen, onToggle, onAddOnDay, header }: Props) {
  useTheme();
  const [mode, setMode] = useState<CalendarMode>("month");
  const [anchor, setAnchor] = useState(today);
  const [span, setSpan] = useState(3);
  const [selDay, setSelDay] = useState(today);
  const [draft, setDraft] = useState("");
  const dir = ar ? ("row-reverse" as const) : ("row" as const);
  const lang = ar ? "ar" : "en";
  const L = (en: string, a: string) => (ar ? a : en);

  const modeBar = (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.modes, { flexDirection: dir }]}>
      {CALENDAR_MODES.map((m) => (
        <Pressable key={m} onPress={() => setMode(m)} accessibilityRole="button" accessibilityState={{ selected: mode === m }}
          style={[styles.chip, { borderColor: mode === m ? accent : colors.border, backgroundColor: mode === m ? accent : "transparent" }]}>
          <Text style={[styles.chipTxt, { color: mode === m ? accentTextOn(accent) : colors.text }]}>{MODE_LABEL[m][ar ? 1 : 0]}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );

  const days = useMemo(() => (mode === "month" ? [] : calendarDays(mode, anchor, { weekStart, weekend, span })), [mode, anchor, weekStart, weekend, span]);
  const byDay = useMemo(() => tasksByDay(tasks as any[], days.map((d) => d.iso)) as Record<string, StrideTask[]>, [tasks, days]);
  const counts = useMemo(() => visibleCounts(tasks as any[], mode, anchor, { weekStart, span }), [tasks, mode, anchor, weekStart, span]);

  if (mode === "month") {
    return <TaskCalendar tasks={tasks} ar={ar} onOpen={onOpen} onToggle={onToggle} onAddOnDay={onAddOnDay} weekStart={weekStart} weekend={weekend} header={<>{header}{modeBar}</>} />;
  }
  const shift = (d: 1 | -1) => setAnchor((a) => stepCalendarAnchor(mode, a, d, { span }));
  const spanned = mode === "multi-day" || mode === "multi-week";
  const first = days[0]?.iso ?? anchor, last = days[days.length - 1]?.iso ?? anchor;
  const add = () => { const v = draft.trim(); if (!v) return; onAddOnDay(v, mode === "day" || mode === "agenda" ? anchor : selDay); setDraft(""); };

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: space.xxl }} keyboardShouldPersistTaps="handled">
      {header}
      {modeBar}
      <View style={[styles.nav, { flexDirection: dir }]}>
        <Pressable onPress={() => shift(-1)} style={styles.navBtn} accessibilityRole="button" accessibilityLabel={L("Previous", "السابق")}><Text style={styles.navTxt}>{ar ? "›" : "‹"}</Text></Pressable>
        <Pressable onPress={() => { setAnchor(today); setSelDay(today); }} accessibilityRole="button" style={{ flex: 1 }}>
          <Text style={styles.range}>{first === last ? first : `${first} – ${last}`}</Text>
          <Text style={styles.sub}>{L(`${counts.open} open, ${counts.done} done`, `${counts.open} مفتوحة، ${counts.done} منجزة`)}</Text>
        </Pressable>
        <Pressable onPress={() => shift(1)} style={styles.navBtn} accessibilityRole="button" accessibilityLabel={L("Next", "التالي")}><Text style={styles.navTxt}>{ar ? "‹" : "›"}</Text></Pressable>
      </View>
      {spanned ? (
        <View style={[styles.nav, { flexDirection: dir }]}>
          <Text style={styles.sub}>{mode === "multi-day" ? L("Days shown", "عدد الأيام") : L("Weeks shown", "عدد الأسابيع")}</Text>
          <Pressable onPress={() => setSpan((n) => clampSpan(mode, n - 1))} style={styles.navBtn} accessibilityLabel="-"><Text style={styles.navTxt}>-</Text></Pressable>
          <Text style={styles.range}>{clampSpan(mode, span)}</Text>
          <Pressable onPress={() => setSpan((n) => clampSpan(mode, n + 1))} style={styles.navBtn} accessibilityLabel="+"><Text style={styles.navTxt}>+</Text></Pressable>
          <Text style={styles.sub}>{`max ${mode === "multi-day" ? MAX_SPAN["multi-day"] : MAX_SPAN["multi-week"]}`}</Text>
        </View>
      ) : null}
      <View style={[styles.addRow, { flexDirection: dir }]}>
        <TextInput value={draft} onChangeText={setDraft} onSubmitEditing={add} placeholder={L(`Add on ${mode === "day" || mode === "agenda" ? anchor : selDay}`, `إضافة في ${mode === "day" || mode === "agenda" ? anchor : selDay}`)}
          placeholderTextColor={colors.muted} style={[styles.input, { textAlign: ar ? "right" : "left" }]} />
        <Pressable onPress={add} style={[styles.addBtn, { backgroundColor: accent }]} accessibilityRole="button" accessibilityLabel={L("Add", "إضافة")}><Text style={{ color: accentTextOn(accent), fontFamily: fontFamily.bold }}>+</Text></Pressable>
      </View>
      {days.map((d) => {
        const list = byDay[d.iso] || [];
        const sel = d.iso === selDay && mode !== "day" && mode !== "agenda";
        return (
          <View key={d.iso} style={[styles.day, d.isWeekend && { opacity: 0.8 }, d.iso === today && { borderColor: accent }, sel && { borderColor: accent, borderStyle: "dashed" }]}>
            <Pressable onPress={() => setSelDay(d.iso)} accessibilityRole="button">
              <Text style={[styles.dayHead, ar && { textAlign: "right" }, d.iso === today && { color: accent }]}>{dayLabel(d, lang)}  <Text style={styles.sub}>{d.iso}</Text></Text>
            </Pressable>
            {list.length === 0 ? <Text style={[styles.sub, ar && { textAlign: "right" }]}>{L("No tasks", "لا مهام")}</Text> : null}
            {list.map((t) => (
              <View key={t.id} style={[styles.task, { flexDirection: dir }]}>
                <Pressable onPress={() => onToggle(t)} style={[styles.check, (t as any).done && { backgroundColor: colors.accent, borderColor: colors.accent }]} accessibilityRole="checkbox" accessibilityState={{ checked: Boolean((t as any).done) }} />
                <Pressable onPress={() => onOpen(t)} style={{ flex: 1 }} accessibilityRole="button">
                  <Text style={[styles.taskTxt, ar && { textAlign: "right" }, (t as any).done && styles.done]} numberOfLines={2}>{(t as any).dueTime ? `${(t as any).dueTime}  ` : ""}{t.title}</Text>
                </Pressable>
              </View>
            ))}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = lazySheet(() => StyleSheet.create({
  modes: { paddingHorizontal: space.lg, gap: space.sm, paddingVertical: space.sm },
  chip: { borderWidth: 1, borderRadius: radius.full, paddingHorizontal: space.md, paddingVertical: 6 },
  chipTxt: { fontFamily: fontFamily.medium, fontSize: 13 },
  nav: { alignItems: "center", gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.xs },
  navBtn: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  navTxt: { color: colors.text, fontSize: 18 },
  range: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 14, textAlign: "center" },
  sub: { color: colors.muted, fontFamily: fontFamily.regular, fontSize: 11 },
  addRow: { gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.sm, alignItems: "center" },
  input: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, color: colors.text, paddingHorizontal: space.md, paddingVertical: 8, fontFamily: fontFamily.regular },
  addBtn: { width: 40, height: 40, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  day: { marginHorizontal: space.lg, marginBottom: space.sm, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, gap: 6 },
  dayHead: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 14 },
  task: { alignItems: "center", gap: space.sm },
  check: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: colors.border },
  taskTxt: { color: colors.text, fontFamily: fontFamily.regular, fontSize: 14 },
  done: { textDecorationLine: "line-through", color: colors.muted },
}));
