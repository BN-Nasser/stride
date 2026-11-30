import React, { useMemo } from "react";
import { View, Text, Pressable, ScrollView, StyleSheet } from "react-native";
import { kanbanColumns, primaryColumn, KANBAN_COLUMN_IDS, type KanbanColumnId, type StrideTask } from "@stride/shared";
import { colors, fontFamily, radius, space, lazySheet, useTheme, accentTextOn } from "@/constants/theme";

const TITLE = {
  en: { todo: "To Do", in_progress: "In Progress", done: "Done", wontdo: "Won't Do" },
  ar: { todo: "للتنفيذ", in_progress: "قيد التنفيذ", done: "منجز", wontdo: "لن يُنفَّذ" },
} as const;
function prioColor(p?: string) { return p === "urgent" ? colors.danger : p === "high" ? colors.warning : p === "low" ? colors.muted : colors.primary; }

type Props = {
  tasks: StrideTask[]; ar: boolean; accent: string;
  onOpen: (t: StrideTask) => void;
  /** Move a card to a column; the caller applies kanbanMovePatch. */
  onMove: (t: StrideTask, col: KanbanColumnId) => void;
  header?: React.ReactNode;
};

/** Kanban board: the four desktop columns. A card moves with the chips under it (no drag, so it also works with a screen reader). Column order follows the writing direction. */
export function TaskKanban({ tasks, ar, accent, onOpen, onMove, header }: Props) {
  useTheme();
  const cols = useMemo(() => kanbanColumns(tasks as any[], ar ? "ar" : "en") as { id: KanbanColumnId; title: string; tasks: StrideTask[] }[], [tasks, ar]);
  const dir = ar ? ("row-reverse" as const) : ("row" as const);
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: space.xxl }}>
      {header}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.board, { flexDirection: dir }]}>
        {cols.map((c) => (
          <View key={c.id} style={styles.col} accessibilityLabel={`${TITLE[ar ? "ar" : "en"][c.id]} ${c.tasks.length}`}>
            <View style={[styles.colHead, { flexDirection: dir }]}>
              <Text style={styles.colTitle}>{c.title}</Text>
              <Text style={styles.count}>{c.tasks.length}</Text>
            </View>
            {c.tasks.length === 0 ? <Text style={[styles.empty, ar && { textAlign: "right" }]}>{ar ? "لا شيء هنا" : "Nothing here"}</Text> : null}
            {c.tasks.map((t) => {
              const here = primaryColumn(t as any);
              return (
                <View key={c.id + t.id} style={styles.card}>
                  <Pressable onPress={() => onOpen(t)} accessibilityRole="button">
                    <View style={[styles.titleRow, { flexDirection: dir }]}>
                      <View style={[styles.dot, { backgroundColor: prioColor((t as any).priority) }]} />
                      <Text style={[styles.title, ar && { textAlign: "right" }, c.id === "done" && styles.done]} numberOfLines={2}>{t.title}</Text>
                    </View>
                    {t.dueDate ? <Text style={[styles.meta, ar && { textAlign: "right" }]}>{t.dueDate}{(t as any).dueTime ? " " + (t as any).dueTime : ""}</Text> : null}
                  </Pressable>
                  <View style={[styles.moves, { flexDirection: dir }]}>
                    {KANBAN_COLUMN_IDS.filter((id) => id !== c.id && !(c.id === "todo" && id === "todo")).map((id) => (
                      <Pressable key={id} onPress={() => onMove(t, id)} style={[styles.mv, id === here && { borderColor: accent }]} accessibilityRole="button" accessibilityLabel={(ar ? "نقل إلى " : "Move to ") + TITLE[ar ? "ar" : "en"][id]}>
                        <Text style={styles.mvText}>{TITLE[ar ? "ar" : "en"][id]}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </ScrollView>
  );
}

const styles = lazySheet(() => StyleSheet.create({
  board: { paddingHorizontal: space.lg, gap: space.md, alignItems: "flex-start" },
  col: { width: 270, backgroundColor: colors.card, borderRadius: radius.lg, padding: space.md, gap: space.sm, borderWidth: 1, borderColor: colors.border },
  colHead: { alignItems: "center", justifyContent: "space-between" },
  colTitle: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 14 },
  count: { color: colors.muted, fontFamily: fontFamily.medium, fontSize: 12 },
  empty: { color: colors.muted, fontFamily: fontFamily.regular, fontSize: 12 },
  card: { backgroundColor: colors.surface, borderRadius: radius.md, padding: space.md, gap: space.sm, borderWidth: 1, borderColor: colors.border },
  titleRow: { alignItems: "center", gap: space.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  title: { flex: 1, color: colors.text, fontFamily: fontFamily.medium, fontSize: 14 },
  done: { textDecorationLine: "line-through", color: colors.muted },
  meta: { color: colors.muted, fontFamily: fontFamily.regular, fontSize: 11, marginTop: 4 },
  moves: { flexWrap: "wrap", gap: 6 },
  mv: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 4 },
  mvText: { color: colors.muted, fontFamily: fontFamily.medium, fontSize: 11 },
}));
