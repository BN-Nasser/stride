import React, { useMemo, useState } from "react";
import { View, Text, Pressable, TextInput, ScrollView } from "react-native";
import { toDateKey, DEFAULT_WEEK_START, orderedWeekdays, weekColumn, type StrideTask } from "@stride/shared";
import { colors, fontFamily, radius, space, lazySheet, useTheme } from "@/constants/theme";

const EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const EN_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const AR_DAYS = ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
/** Weekend is Friday only by default (a setting). Weekday numbers: 0 = Sunday ... 6 = Saturday. */
const DEFAULT_WEEKEND = [5];

function prioColor(p: string | undefined): string {
  if (p === "urgent") return colors.danger;
  if (p === "high") return colors.warning;
  if (p === "low") return colors.mutedDark;
  return colors.primary;
}

type Props = {
  tasks: StrideTask[];
  ar: boolean;
  onOpen: (t: StrideTask) => void;
  onToggle: (t: StrideTask) => void;
  onAddOnDay: (title: string, day: string) => void;
  /** Optional page header rendered inside the calendar scroll so short viewports keep usable calendar height. */
  header?: React.ReactNode;
  /** First weekday of the grid (0 = Sunday ... 6 = Saturday). Default: Saturday. */
  weekStart?: number;
  /** Weekend weekday numbers, drawn dimmer. Default: Friday only. */
  weekend?: number[];
};

/** Month calendar of tasks by due date. Same grouping as the desktop calendar (due date); the grid starts on `weekStart` (default Saturday). */
export function TaskCalendar({ tasks, ar, onOpen, onToggle, onAddOnDay, header, weekStart = DEFAULT_WEEK_START, weekend = DEFAULT_WEEKEND }: Props) {
  useTheme();
  const L = (en: string, a: string) => (ar ? a : en);
  const todayKey = toDateKey();
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selected, setSelected] = useState(todayKey);
  const [draft, setDraft] = useState("");

  const byDate = useMemo(() => {
    const acc: Record<string, StrideTask[]> = {};
    for (const t of tasks) {
      if (!t.dueDate) continue;
      (acc[t.dueDate] ||= []).push(t);
    }
    return acc;
  }, [tasks]);
  const undated = useMemo(() => tasks.filter((t) => !t.dueDate && !t.done).length, [tasks]);

  const cells = useMemo(() => {
    const y = month.getFullYear();
    const m = month.getMonth();
    const out: (string | null)[] = [];
    for (let i = 0; i < weekColumn(new Date(y, m, 1).getDay(), weekStart); i++) out.push(null);
    const last = new Date(y, m + 1, 0).getDate();
    for (let d = 1; d <= last; d++) out.push(toDateKey(new Date(y, m, d)));
    while (out.length % 7 !== 0) out.push(null);
    const rows: (string | null)[][] = [];
    for (let i = 0; i < out.length; i += 7) rows.push(out.slice(i, i + 7));
    return rows;
  }, [month, weekStart]);
  const order = useMemo(() => orderedWeekdays(weekStart), [weekStart]);

  const shift = (n: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));
  const goToday = () => {
    const d = new Date();
    setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    setSelected(todayKey);
  };
  const dayTasks = byDate[selected] || [];
  const dir = ar ? ("row-reverse" as const) : ("row" as const);
  const submit = () => {
    const v = draft.trim();
    if (!v) return;
    onAddOnDay(v, selected);
    setDraft("");
  };
  const monthTitle = `${(ar ? AR_MONTHS : EN_MONTHS)[month.getMonth()]} ${month.getFullYear()}`;

  return (
    <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      {header}
      <View style={[styles.head, { flexDirection: dir }]}>
        <Pressable accessibilityLabel={L("Previous month", "الشهر السابق")} onPress={() => shift(-1)} style={styles.nav}>
          <Text style={styles.navTxt}>{ar ? "›" : "‹"}</Text>
        </Pressable>
        <Text style={styles.title}>{monthTitle}</Text>
        <Pressable accessibilityLabel={L("Next month", "الشهر التالي")} onPress={() => shift(1)} style={styles.nav}>
          <Text style={styles.navTxt}>{ar ? "‹" : "›"}</Text>
        </Pressable>
        <Pressable accessibilityLabel={L("Go to today", "اليوم")} onPress={goToday} style={styles.todayBtn}>
          <Text style={styles.todayTxt}>{L("Today", "اليوم")}</Text>
        </Pressable>
      </View>
      <View style={[styles.row, { flexDirection: dir }]}>
        {order.map((wd) => (
          <Text key={wd} style={[styles.dow, weekend.includes(wd) && { opacity: 0.55 }]}>{(ar ? AR_DAYS : EN_DAYS)[wd]}</Text>
        ))}
      </View>
      {cells.map((r, ri) => (
        <View key={ri} style={[styles.row, { flexDirection: dir }]}>
          {r.map((k, ci) => {
            if (!k) return <View key={ci} style={styles.cell} />;
            const list = byDate[k] || [];
            const open = list.filter((t) => !t.done);
            const overdue = k < todayKey && open.length > 0;
            const on = k === selected;
            return (
              <Pressable
                key={ci}
                accessibilityLabel={`${k}${list.length ? `, ${list.length}` : ""}`}
                onPress={() => setSelected(k)}
                style={[styles.cell, styles.cellDay, k === todayKey && styles.cellToday, on && styles.cellOn]}
              >
                <Text style={[styles.dayNum, weekend.includes(order[ci]) && { opacity: 0.7 }, k === todayKey && { color: colors.primary }, overdue && { color: colors.danger }]}>{Number(k.slice(8))}</Text>
                <View style={styles.dots}>
                  {list.slice(0, 3).map((t) => (
                    <View key={t.id} style={[styles.dot, { backgroundColor: t.done ? colors.mutedDark : prioColor(t.priority) }]} />
                  ))}
                  {list.length > 3 ? <Text style={styles.more}>+{list.length - 3}</Text> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
      <Text style={[styles.sel, { textAlign: ar ? "right" : "left" }]}>
        {selected}
        {dayTasks.length ? ` · ${dayTasks.length}` : ""}
      </Text>
      <View style={[styles.compose, { flexDirection: dir }]}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={submit}
          placeholder={L("Add a task on this day", "أضف مهمة في هذا اليوم")}
          placeholderTextColor={colors.muted}
          style={[styles.input, { textAlign: ar ? "right" : "left" }]}
        />
        <Pressable accessibilityLabel={L("Add task on selected day", "إضافة مهمة في اليوم المحدد")} onPress={submit} style={styles.addBtn}>
          <Text style={styles.addTxt}>+</Text>
        </Pressable>
      </View>
      {dayTasks.length === 0 ? <Text style={[styles.empty, { textAlign: ar ? "right" : "left" }]}>{L("No tasks on this day.", "لا مهام في هذا اليوم.")}</Text> : null}
      {dayTasks.map((t) => (
        <View key={t.id} style={[styles.task, { flexDirection: dir }]}>
          <Pressable accessibilityLabel={L("Toggle done", "تبديل الإنجاز")} onPress={() => onToggle(t)} style={[styles.check, t.done && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
            {t.done ? <Text style={styles.checkTxt}>✓</Text> : null}
          </Pressable>
          <Pressable style={{ flex: 1 }} onPress={() => onOpen(t)}>
            <Text style={[styles.taskTitle, t.done && { textDecorationLine: "line-through", color: colors.muted }, { textAlign: ar ? "right" : "left" }]} numberOfLines={2}>{t.title}</Text>
          </Pressable>
          <View style={[styles.prio, { backgroundColor: prioColor(t.priority) }]} />
        </View>
      ))}
      {undated ? (
        <Text style={[styles.empty, { textAlign: ar ? "right" : "left", marginTop: 12 }]}>
          {L(`${undated} open task(s) have no date and are not on the calendar.`, `${undated} مهمة مفتوحة بدون تاريخ ولا تظهر في التقويم.`)}
        </Text>
      ) : null}
    </ScrollView>
  );
}

const styles = lazySheet(() => ({
  wrap: { padding: space.lg, paddingBottom: 120 },
  head: { alignItems: "center", gap: 8, marginBottom: 10 },
  nav: { width: 36, height: 36, borderRadius: radius.md, alignItems: "center", justifyContent: "center", backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  navTxt: { color: colors.text, fontSize: 20, fontFamily: fontFamily.bold },
  title: { flex: 1, textAlign: "center", color: colors.text, fontFamily: fontFamily.bold, fontSize: 16 },
  todayBtn: { paddingHorizontal: 12, height: 36, borderRadius: radius.md, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.primary },
  todayTxt: { color: colors.primary, fontFamily: fontFamily.semibold, fontSize: 12 },
  row: { gap: 4, marginBottom: 4 },
  dow: { flex: 1, textAlign: "center", color: colors.muted, fontFamily: fontFamily.semibold, fontSize: 11 },
  cell: { flex: 1, aspectRatio: 1 },
  cellDay: { borderRadius: radius.md, alignItems: "center", justifyContent: "center", backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  cellToday: { borderColor: colors.primary },
  cellOn: { backgroundColor: colors.primaryMuted, borderColor: colors.primary, borderWidth: 2 },
  dayNum: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 13 },
  dots: { flexDirection: "row", alignItems: "center", gap: 2, height: 8, marginTop: 3 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  more: { color: colors.muted, fontSize: 8 },
  sel: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 14, marginTop: 14, marginBottom: 8 },
  compose: { gap: 8, alignItems: "center", marginBottom: 8 },
  input: { flex: 1, height: 44, paddingHorizontal: 12, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, color: colors.text, fontFamily: fontFamily.regular },
  addBtn: { width: 44, height: 44, borderRadius: radius.md, alignItems: "center", justifyContent: "center", backgroundColor: colors.primary },
  addTxt: { color: "#fff", fontSize: 22, fontFamily: fontFamily.bold },
  empty: { color: colors.muted, fontFamily: fontFamily.regular, fontSize: 13 },
  task: { alignItems: "center", gap: 10, padding: 10, marginTop: 6, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  check: { width: 22, height: 22, borderRadius: 7, borderWidth: 2, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  checkTxt: { color: "#fff", fontSize: 13, fontFamily: fontFamily.bold },
  taskTitle: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 14 },
  prio: { width: 4, height: 22, borderRadius: 2 },
}));
