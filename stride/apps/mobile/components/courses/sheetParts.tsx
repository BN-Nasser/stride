import React from "react";
import { Modal, View, Text, Pressable, ScrollView, StyleSheet } from "react-native";
import LucideIcon from "@/components/common/LucideIcon";
import { colors, fontFamily, radius, space, lazySheet, useTheme } from "@/constants/theme";

/** Bottom sheet shell used by the course action sheets: dim backdrop, title, optional back row, scrollable body. */
export function SheetShell({ visible, title, onClose, onBack, ar, children }: { visible: boolean; title: string; onClose: () => void; onBack?: () => void; ar: boolean; children: React.ReactNode }) {
  useTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onBack || onClose}>
      <View style={styles.wrap}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
        <View style={styles.box}>
          <View style={[styles.head, ar && { flexDirection: "row-reverse" }]}>
            {onBack ? (
              <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Back" style={styles.back}>
                <LucideIcon name={ar ? "chevron-right" : "chevron-left"} size={20} color={colors.text} />
              </Pressable>
            ) : null}
            <Text style={[styles.title, ar && { textAlign: "right" }]} numberOfLines={1}>{title}</Text>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function ActionRow({ icon, label, hint, onPress, danger, disabled, ar }: { icon: string; label: string; hint?: string; onPress: () => void; danger?: boolean; disabled?: boolean; ar: boolean }) {
  useTheme();
  const c = danger ? colors.danger : colors.text;
  return (
    <Pressable
      onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} accessibilityLabel={label}
      style={[styles.row, ar && { flexDirection: "row-reverse" }, disabled && { opacity: 0.4 }]}
    >
      <LucideIcon name={icon} size={18} color={c} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTxt, { color: c }, ar && { textAlign: "right" }]}>{label}</Text>
        {hint ? <Text style={[styles.rowHint, ar && { textAlign: "right" }]}>{hint}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = lazySheet(() => ({
  wrap: { flex: 1, justifyContent: "flex-end" as const },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.5)" },
  box: { backgroundColor: colors.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, maxHeight: "80%" as const, paddingBottom: space.lg },
  head: { flexDirection: "row" as const, alignItems: "center" as const, gap: space.sm, padding: space.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  back: { padding: 4 },
  title: { flex: 1, color: colors.text, fontFamily: fontFamily.bold, fontSize: 16 },
  body: { padding: space.sm, gap: 2 },
  row: { flexDirection: "row" as const, alignItems: "center" as const, gap: space.md, paddingVertical: 12, paddingHorizontal: space.md, borderRadius: radius.md },
  rowTxt: { fontFamily: fontFamily.medium, fontSize: 15 },
  rowHint: { color: colors.muted, fontFamily: fontFamily.regular, fontSize: 12, marginTop: 2 },
}));
