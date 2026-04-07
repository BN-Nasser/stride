import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { colors, fontFamily, radius } from "@/constants/theme";
import LucideIcon from "@/components/common/LucideIcon";

type Props = {
  visible: boolean;
  onClose: () => void;
};

const ITEMS = [
  { id: "tasks", label: "Tasks", icon: "list", path: "/tasks" },
  { id: "notes", label: "Notes", icon: "file-text", path: "/notes" },
  { id: "folders", label: "Folders", icon: "folder-open", path: "/explore/folders" },
  { id: "settings", label: "Settings", icon: "settings", path: "/settings" },
];

export function HeaderQuickDrawer({ visible, onClose }: Props) {
  const router = useRouter();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.wrap}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.drawer}>
          <Text style={styles.title}>Menu</Text>
          {ITEMS.map((it) => (
            <Pressable
              key={it.id}
              style={styles.row}
              onPress={() => {
                onClose();
                router.push(it.path as any);
              }}
            >
              <LucideIcon name={it.icon} size={18} color={colors.text} />
              <Text style={styles.rowTxt}>{it.label}</Text>
              <LucideIcon name="chevron-right" size={16} color={colors.muted} />
            </Pressable>
          ))}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, flexDirection: "row", justifyContent: "flex-end" },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.45)" },
  drawer: {
    width: "76%",
    backgroundColor: "#10101a",
    borderLeftWidth: 1,
    borderLeftColor: colors.border,
    paddingTop: 54,
    paddingHorizontal: 14,
  },
  title: {
    color: colors.text,
    fontFamily: fontFamily.bold,
    fontSize: 18,
    marginBottom: 10,
    paddingHorizontal: 6,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 8,
  },
  rowTxt: { flex: 1, color: colors.text, fontFamily: fontFamily.semibold, fontSize: 14 },
});

