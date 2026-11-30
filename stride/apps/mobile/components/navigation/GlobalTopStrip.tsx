import React from "react";
import { View, Pressable, Text, StyleSheet } from "react-native";
import { useRouter, usePathname } from "expo-router";
import { colors, fontFamily, radius, lazySheet, useTheme } from "@/constants/theme";
import LucideIcon from "@/components/common/LucideIcon";

const ITEMS = [
  { id: "notes", label: "Notes", icon: "file-text", path: "/notes" },
  { id: "folders", label: "Folders", icon: "folder-open", path: "/explore/folders" },
  { id: "settings", label: "Settings", icon: "settings", path: "/settings" },
];

export function GlobalTopStrip() { useTheme();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <View style={styles.wrap}>
      {ITEMS.map((item) => {
        const active = pathname?.startsWith(item.path);
        return (
          <Pressable
            key={item.id}
            style={[styles.btn, active && styles.btnOn]}
            onPress={() => router.push(item.path as any)}
          >
            <LucideIcon name={item.icon} size={16} color={active ? colors.text : colors.muted} />
            <Text style={[styles.txt, active && styles.txtOn]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = lazySheet(() => ({
  wrap: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  btnOn: {
    borderColor: "rgba(99,102,241,0.7)",
    backgroundColor: "rgba(99,102,241,0.18)",
  },
  txt: {
    fontFamily: fontFamily.semibold,
    fontSize: 12,
    color: colors.muted,
  },
  txtOn: {
    color: colors.text,
  },
}));


