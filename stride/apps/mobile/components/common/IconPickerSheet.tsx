import React, { useMemo, useState } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  FlatList,
} from "react-native";
import LucideIcon from "@/components/common/LucideIcon";
import { ICON_POOL } from "@/constants/iconPool";
import { colors, fontFamily, radius, space, lazySheet, useTheme } from "@/constants/theme";

type Props = {
  visible: boolean;
  current?: string | null;
  onSelect: (iconName: string) => void;
  onClose: () => void;
};

export default function IconPickerSheet({ visible, current, onSelect, onClose }: Props) { useTheme();
  const [q, setQ] = useState("");
  const term = q.trim().toLowerCase();

  const categories = useMemo(() => Object.entries(ICON_POOL), []);

  const filtered = useMemo(() => {
    if (!term) return null;
    const out: string[] = [];
    for (const [, icons] of categories) {
      for (const ic of icons) {
        if (ic.toLowerCase().includes(term) && !out.includes(ic)) out.push(ic);
      }
    }
    return out;
  }, [categories, term]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.header}>
          <Text style={styles.title}>Choose icon</Text>
          <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
            <LucideIcon name="x" size={18} color={colors.muted} />
          </Pressable>
        </View>

        <View style={styles.searchRow}>
          <LucideIcon name="search" size={16} color={colors.muted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search icons..."
            placeholderTextColor={colors.mutedDark}
            style={styles.search}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 22 }}>
          {filtered ? (
            <Grid icons={filtered} current={current} onSelect={onSelect} />
          ) : (
            categories.map(([cat, icons]) => (
              <View key={cat} style={{ marginBottom: 16 }}>
                <Text style={styles.cat}>{cat}</Text>
                <Grid icons={icons} current={current} onSelect={onSelect} />
              </View>
            ))
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

function Grid({
  icons,
  current,
  onSelect,
}: {
  icons: string[];
  current?: string | null;
  onSelect: (iconName: string) => void;
}) { useTheme();
  return (
    <FlatList
      data={icons}
      keyExtractor={(x, i) => `${x}_${i}`}
      scrollEnabled={false}
      numColumns={6}
      columnWrapperStyle={{ gap: 10 }}
      contentContainerStyle={{ gap: 10 }}
      renderItem={({ item }) => {
        const active = item === current;
        return (
          <Pressable
            onPress={() => onSelect(item)}
            style={[
              styles.cell,
              active && { borderColor: colors.accent, backgroundColor: colors.primaryMuted },
            ]}
          >
            <LucideIcon name={item} size={22} color={active ? colors.accent : colors.muted} />
          </Pressable>
        );
      }}
    />
  );
}

const styles = lazySheet(() => ({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: space.lg,
    maxHeight: "75%",
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  title: { fontFamily: fontFamily.extrabold, color: colors.text, fontSize: 16 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.03)",
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "rgba(255,255,255,0.03)",
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  search: {
    flex: 1,
    color: colors.text,
    fontFamily: fontFamily.medium,
    fontSize: 14,
    paddingVertical: 0,
  },
  body: { flex: 1 },
  cat: {
    fontFamily: fontFamily.bold,
    color: colors.muted,
    fontSize: 12,
    marginBottom: 10,
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  cell: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.03)",
    borderWidth: 2,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
}));


