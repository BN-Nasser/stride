import React, { useState } from "react";
import { View, Text, Pressable, TextInput, ScrollView, StyleSheet } from "react-native";
import { PRIORITIES, normalizeTag } from "@stride/shared";
import { colors, fontFamily, radius, space, lazySheet, useTheme, accentTextOn } from "@/constants/theme";

type Panel = "priority" | "tag" | "move" | null;
type Props = {
  ar: boolean; accent: string; count: number; allSelected: boolean;
  folders: { id: string; name: string }[];
  onSelectAll: () => void; onInvert: () => void; onExit: () => void;
  onComplete: () => void; onTrash: () => void; onDelete: () => void;
  onPriority: (p: string) => void; onTag: (tag: string) => void; onMove: (folderId: string) => void;
  /** Shown after a bulk action: text plus an Undo button. */
  undoText?: string | null; onUndo?: () => void;
};
const PRIO_LABEL: Record<string, [string, string]> = { low: ["Low", "منخفضة"], medium: ["Medium", "متوسطة"], high: ["High", "عالية"], urgent: ["Urgent", "عاجلة"] };

/** Bottom bar for multi-select: complete or reopen, priority, tag, move to folder, trash, delete, select all, invert, undo. */
export function SelectionBar(p: Props) {
  useTheme();
  const { ar, accent } = p;
  const L = (en: string, a: string) => (ar ? a : en);
  const [panel, setPanel] = useState<Panel>(null);
  const [tag, setTag] = useState("");
  const dir = ar ? ("row-reverse" as const) : ("row" as const);
  const btn = (label: string, onPress: () => void, o: { danger?: boolean; on?: boolean } = {}) => (
    <Pressable key={label} onPress={onPress} accessibilityRole="button" style={[styles.btn, o.on && { borderColor: accent }, o.danger && { borderColor: colors.danger }]}>
      <Text style={[styles.btnTxt, o.danger && { color: colors.danger }]}>{label}</Text>
    </Pressable>
  );
  const open = (k: Panel) => setPanel((x) => (x === k ? null : k));
  return (
    <View style={styles.wrap}>
      {p.undoText ? (
        <View style={[styles.undo, { flexDirection: dir }]}>
          <Text style={[styles.undoTxt, { flex: 1 }, ar && { textAlign: "right" }]}>{p.undoText}</Text>
          <Pressable onPress={p.onUndo} accessibilityRole="button"><Text style={[styles.undoBtn, { color: accent }]}>{L("Undo", "تراجع")}</Text></Pressable>
        </View>
      ) : null}
      {panel === "priority" ? (
        <View style={[styles.panel, { flexDirection: dir }]}>
          {PRIORITIES.map((x) => btn(PRIO_LABEL[x][ar ? 1 : 0], () => { p.onPriority(x); setPanel(null); }))}
        </View>
      ) : null}
      {panel === "tag" ? (
        <View style={[styles.panel, { flexDirection: dir }]}>
          <TextInput value={tag} onChangeText={setTag} placeholder={L("Tag", "وسم")} placeholderTextColor={colors.muted} autoCapitalize="none" style={[styles.input, { textAlign: ar ? "right" : "left" }]} />
          {btn(L("Add / remove", "إضافة / إزالة"), () => { const t = normalizeTag(tag); if (t) { p.onTag(t); setTag(""); setPanel(null); } })}
        </View>
      ) : null}
      {panel === "move" ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.panel, { flexDirection: dir }]}>
          {p.folders.length === 0 ? <Text style={styles.undoTxt}>{L("No folders", "لا مجلدات")}</Text> : null}
          {p.folders.map((f) => btn(f.name, () => { p.onMove(f.id); setPanel(null); }))}
        </ScrollView>
      ) : null}
      <View style={[styles.head, { flexDirection: dir }]}>
        <Text style={[styles.count, { color: accent }]}>{L(`${p.count} selected`, `${p.count} محددة`)}</Text>
        <View style={{ flex: 1 }} />
        {btn(p.allSelected ? L("None", "لا شيء") : L("All", "الكل"), p.onSelectAll)}
        {btn(L("Invert", "عكس"), p.onInvert)}
        {btn(L("Done", "إنهاء"), p.onExit)}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.actions, { flexDirection: dir }]}>
        {btn(L("Complete", "إكمال"), p.onComplete)}
        {btn(L("Priority", "الأولوية"), () => open("priority"), { on: panel === "priority" })}
        {btn(L("Tag", "وسم"), () => open("tag"), { on: panel === "tag" })}
        {btn(L("Move", "نقل"), () => open("move"), { on: panel === "move" })}
        {btn(L("Trash", "سلة"), p.onTrash)}
        {btn(L("Delete", "حذف"), p.onDelete, { danger: true })}
      </ScrollView>
    </View>
  );
}

const styles = lazySheet(() => StyleSheet.create({
  wrap: { backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border, paddingVertical: space.sm, gap: space.sm },
  head: { alignItems: "center", gap: space.sm, paddingHorizontal: space.lg },
  count: { fontFamily: fontFamily.bold, fontSize: 14 },
  actions: { gap: space.sm, paddingHorizontal: space.lg },
  panel: { gap: space.sm, paddingHorizontal: space.lg, alignItems: "center", flexWrap: "wrap" },
  btn: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.full, paddingHorizontal: space.md, paddingVertical: 6 },
  btnTxt: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 13 },
  input: { flex: 1, minWidth: 120, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, color: colors.text, paddingHorizontal: space.md, paddingVertical: 6, fontFamily: fontFamily.regular },
  undo: { alignItems: "center", gap: space.sm, paddingHorizontal: space.lg },
  undoTxt: { color: colors.muted, fontFamily: fontFamily.regular, fontSize: 12 },
  undoBtn: { fontFamily: fontFamily.bold, fontSize: 14 },
}));
