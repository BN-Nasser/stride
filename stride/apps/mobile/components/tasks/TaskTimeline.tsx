import React, { useMemo } from "react";
import { View, Text, Pressable, ScrollView, StyleSheet } from "react-native";
import { timelineItems, timelineScale, timelineBar, type StrideTask } from "@stride/shared";
import { colors, fontFamily, radius, space, lazySheet, useTheme } from "@/constants/theme";

type Props = { tasks: StrideTask[]; ar: boolean; accent: string; today: string; nowMs: number; onOpen: (t: StrideTask) => void; header?: React.ReactNode };
const fmt = (ms: number) => { const d = new Date(ms); return Number.isFinite(ms) ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : ""; };

/** Timeline: one bar per task from start to due (desktop rules: start date or due date, 30 minute minimum, bar width at least 4 percent). Bars grow from the right edge in Arabic. */
export function TaskTimeline({ tasks, ar, accent, today, nowMs, onOpen, header }: Props) {
  useTheme();
  const { items, scale } = useMemo(() => {
    const it = timelineItems(tasks as any[], today) as { task: StrideTask; startTs: number; endTs: number }[];
    return { items: it, scale: timelineScale(it, nowMs) };
  }, [tasks, today, nowMs]);
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: space.xxl }}>
      {header}
      <View style={styles.axis}>
        <Text style={styles.axisTxt}>{fmt(scale.min)}</Text>
        <Text style={styles.axisTxt}>{fmt(scale.max)}</Text>
      </View>
      {items.length === 0 ? <Text style={[styles.empty, ar && { textAlign: "right" }]}>{ar ? "لا مهام لعرضها" : "No tasks to show"}</Text> : null}
      {items.map((i) => {
        const b = timelineBar(i, scale);
        const done = Boolean((i.task as any).done);
        return (
          <Pressable key={i.task.id} onPress={() => onOpen(i.task)} style={styles.row} accessibilityRole="button" accessibilityLabel={i.task.title}>
            <Text style={[styles.title, ar && { textAlign: "right" }, done && styles.done]} numberOfLines={1}>{i.task.title}</Text>
            <View style={styles.track}>
              <View style={[styles.bar, { width: `${b.widthPct}%`, backgroundColor: done ? colors.muted : accent }, ar ? { right: `${b.leftPct}%` } : { left: `${b.leftPct}%` }]} />
            </View>
            <Text style={[styles.meta, ar && { textAlign: "right" }]}>{(i.task.startDate || i.task.dueDate || "")}{i.task.dueDate && i.task.startDate && i.task.startDate !== i.task.dueDate ? ` → ${i.task.dueDate}` : ""}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = lazySheet(() => StyleSheet.create({
  axis: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: space.lg, marginBottom: space.sm },
  axisTxt: { color: colors.muted, fontFamily: fontFamily.regular, fontSize: 11 },
  empty: { color: colors.muted, fontFamily: fontFamily.regular, paddingHorizontal: space.lg },
  row: { paddingHorizontal: space.lg, paddingVertical: space.sm, gap: 4 },
  title: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 14 },
  done: { textDecorationLine: "line-through", color: colors.muted },
  track: { height: 12, borderRadius: radius.full, backgroundColor: colors.white05, overflow: "hidden" },
  bar: { position: "absolute", top: 0, bottom: 0, borderRadius: radius.full },
  meta: { color: colors.muted, fontFamily: fontFamily.regular, fontSize: 11 },
}));
