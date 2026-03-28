import React from "react";
import { View, TouchableOpacity, StyleSheet, ScrollView, Text } from "react-native";

// --- ColorPicker ---
interface ColorPickerProps {
  colors: string[];
  selected: string;
  onSelect: (color: string) => void;
}

export function ColorPicker({ colors, selected, onSelect }: ColorPickerProps) {
  return (
    <View style={styles.grid}>
      {colors.map((c) => (
        <TouchableOpacity
          key={c}
          onPress={() => onSelect(c)}
          style={[
            styles.colorCircle,
            { backgroundColor: c },
            selected === c && styles.selectedCircle,
          ]}
        />
      ))}
    </View>
  );
}

// --- EmojiPicker ---
interface EmojiPickerProps {
  emojis: string[];
  selected: string;
  onSelect: (emoji: string) => void;
  theme: any;
}

export function EmojiPicker({ emojis, selected, onSelect, theme }: EmojiPickerProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.emojiList}>
      {emojis.map((e) => (
        <TouchableOpacity
          key={e}
          onPress={() => onSelect(e)}
          style={[
            styles.emojiContainer,
            { backgroundColor: selected === e ? "rgba(255,255,255,0.1)" : "transparent" },
          ]}
        >
          <Text style={styles.emojiText}>{e}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    paddingVertical: 10,
  },
  colorCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "transparent",
  },
  selectedCircle: {
    borderColor: "#fff",
    transform: [{ scale: 1.1 }],
  },
  emojiList: {
    paddingVertical: 10,
    gap: 8,
  },
  emojiContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  emojiText: {
    fontSize: 24,
  },
});
