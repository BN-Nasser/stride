import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

interface Subtask {
  id: string;
  text: string;
  done: boolean;
  subs: Subtask[];
}

interface SubtaskTreeProps {
  subtasks: Subtask[];
  onToggle: (id: string) => void;
  onEdit?: (id: string, text: string) => void;
  onDelete?: (id: string) => void;
  depth?: number;
  accent: string;
  theme: any;
}

export function SubtaskTree({ subtasks, onToggle, onEdit, onDelete, depth = 0, accent, theme }: SubtaskTreeProps) {
  if (!subtasks || subtasks.length === 0) return null;

  return (
    <View style={{ marginLeft: depth > 0 ? 16 : 0 }}>
      {subtasks.map((st) => (
        <View key={st.id} style={styles.itemContainer}>
          <View style={styles.row}>
            <TouchableOpacity
              onPress={() => {
                onToggle(st.id);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              style={[
                styles.checkbox,
                { borderColor: st.done ? accent : theme.muted || "#555" },
                st.done && { backgroundColor: accent },
              ]}
            >
              {st.done && <Ionicons name="checkmark" size={12} color="white" />}
            </TouchableOpacity>
            
            <Text
              style={[
                styles.text,
                { color: st.done ? theme.muted || "#888" : theme.text || "#fff" },
                st.done && styles.textDone,
              ]}
            >
              {st.text}
            </Text>
            
            {onDelete && (
              <TouchableOpacity onPress={() => onDelete(st.id)} style={styles.deleteBtn}>
                <Ionicons name="trash-outline" size={14} color={theme.muted || "#888"} />
              </TouchableOpacity>
            )}
          </View>
          
          <SubtaskTree
            subtasks={st.subs}
            onToggle={onToggle}
            onEdit={onEdit}
            onDelete={onDelete}
            depth={depth + 1}
            accent={accent}
            theme={theme}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  itemContainer: {
    marginVertical: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 4,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  text: {
    fontSize: 14,
    flex: 1,
  },
  textDone: {
    textDecorationLine: "line-through",
  },
  deleteBtn: {
    padding: 4,
  },
});
