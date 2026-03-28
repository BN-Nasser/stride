import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, TextInput, Alert, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { countSubDeep } from "../utils/subtasks";

interface TaskCardProps {
  task: any;
  onToggle: (id: string) => void;
  onPress: (id: string) => void;
  onToggleSubtask?: (taskId: string, subId: string) => void;
  onAddSubtask?: (taskId: string, title: string) => void;
  accent: string;
  theme: any;
}

const PRIORITY_COLORS: Record<string, string> = {
  high: '#ef4444', medium: '#f59e0b', low: '#64748b'
};

export const TaskCard: React.FC<TaskCardProps> = ({
  task, onToggle, onPress, onToggleSubtask, onAddSubtask, accent, theme
}) => {
  const [expanded, setExpanded] = useState(false);
  const [newSubInput, setNewSubInput] = useState('');

  // Calculate subtask progress
  const subStats = countSubDeep(task.subtasks || []);
  const hasSubs = subStats.total > 0;
  const subPct = hasSubs ? Math.round((subStats.done / subStats.total) * 100) : 0;

  const handleToggleSubtask = (subId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onToggleSubtask?.(task.id, subId);
  };

  const handleAddSubtask = () => {
    if (!newSubInput.trim()) return;
    onAddSubtask?.(task.id, newSubInput.trim());
    setNewSubInput('');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  return (
    <View style={[styles.card, {
      backgroundColor: theme.card,
      borderColor: task.done ? theme.border
        : (PRIORITY_COLORS[task.priority] || accent) + '33'
    }]}>
      {/* Priority bar */}
      <View style={{
        height: 3,
        backgroundColor: PRIORITY_COLORS[task.priority] || accent
      }} />

      {/* Main row */}
      <View style={{
        flexDirection: 'row', alignItems: 'center',
        padding: 14, gap: 10
      }}>
        {/* Subtasks expand arrow */}
        {hasSubs ? (
          <TouchableOpacity
            onPress={() => {
              Haptics.selectionAsync();
              setExpanded(!expanded);
            }}
            style={{
              width: 24, height: 24, borderRadius: 7,
              backgroundColor: expanded ? accent + '22' : theme.surface,
              borderWidth: 1,
              borderColor: expanded ? accent : theme.border,
              alignItems: 'center', justifyContent: 'center'
            }}
          >
            <Text style={{
              color: expanded ? accent : theme.muted,
              fontSize: 10, fontWeight: '800'
            }}>
              {expanded ? '▾' : '▸'}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 24 }} />
        )}

        {/* Toggle done */}
        <TouchableOpacity
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onToggle(task.id);
          }}
          style={{
            width: 26, height: 26, borderRadius: 13,
            borderWidth: 2,
            borderColor: task.done ? '#10b981' : accent,
            backgroundColor: task.done ? '#10b981' : 'transparent',
            alignItems: 'center', justifyContent: 'center'
          }}
        >
          {task.done && (
            <Text style={{ color: '#fff', fontSize: 13, fontWeight: '800' }}>✓</Text>
          )}
        </TouchableOpacity>

        {/* Content */}
        <TouchableOpacity
          style={{ flex: 1 }}
          onPress={() => onPress(task.id)}
          onLongPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          }}
        >
          <Text style={{
            fontSize: 15, fontWeight: '600', color: theme.text,
            textDecorationLine: task.done ? 'line-through' : 'none',
            opacity: task.done ? 0.6 : 1
          }}>
            {task.title}
          </Text>

          <View style={{
            flexDirection: 'row', gap: 8, marginTop: 4,
            flexWrap: 'wrap', alignItems: 'center'
          }}>
            {task.dueDate && (
              <Text style={{ fontSize: 11, color: theme.muted }}>
                📅 {task.dueDate}
              </Text>
            )}
            {task.priority && task.priority !== 'medium' && (
              <Text style={{
                fontSize: 11, fontWeight: '600',
                color: PRIORITY_COLORS[task.priority]
              }}>
                {task.priority === 'high' ? '🔴' : '🔵'} {task.priority}
              </Text>
            )}
            {(task.tags || []).map((tag: string) => (
              <Text key={tag} style={{
                fontSize: 11, color: accent,
                backgroundColor: accent + '18',
                paddingHorizontal: 6, paddingVertical: 1,
                borderRadius: 99, fontWeight: '600'
              }}>#{tag}</Text>
            ))}
          </View>
        </TouchableOpacity>

        {/* More button */}
        <TouchableOpacity
          onPress={() => {
            if (typeof window !== 'undefined' && Platform.OS === 'web') {
              const action = window.prompt('1. Edit\n2. Delete\nType number:');
              if (action === '1') onPress(task.id);
              // Delete logic would go here if provided in props
            } else {
              Alert.alert('Task Settings', '', [
                { text: 'Edit', onPress: () => onPress(task.id) },
                { text: 'Cancel', style: 'cancel' }
              ]);
            }
          }}
          style={{
            width: 32, height: 32, borderRadius: 8,
            backgroundColor: theme.surface,
            alignItems: 'center', justifyContent: 'center'
          }}
        >
          <Ionicons name="ellipsis-vertical" size={16} color={theme.muted} />
        </TouchableOpacity>
      </View>

      {/* Progress bar for subtasks */}
      {hasSubs && (
        <View style={{
          marginHorizontal: 14, marginBottom: expanded ? 0 : 8,
          flexDirection: 'row', alignItems: 'center', gap: 8
        }}>
          <View style={{
            flex: 1, height: 3, backgroundColor: theme.border,
            borderRadius: 99, overflow: 'hidden'
          }}>
            <View style={{
              height: '100%', width: `${subPct}%`,
              backgroundColor: subPct === 100 ? '#10b981' : accent,
              borderRadius: 99
            }} />
          </View>
          <Text style={{ fontSize: 10, color: theme.muted }}>
            {subStats.done}/{subStats.total}
          </Text>
        </View>
      )}

      {/* Expanded: subtasks + notes + add subtask */}
      {hasSubs && expanded && (
        <View style={{
          borderTopWidth: 1, borderTopColor: theme.border + '44',
          backgroundColor: theme.surface + '66'
        }}>
          {/* Notes section */}
          {(task.note || '').trim() ? (
            <View style={{
              paddingHorizontal: 14, paddingVertical: 8,
              borderBottomWidth: 1, borderBottomColor: theme.border + '22'
            }}>
              <Text style={{
                fontSize: 12, color: theme.muted,
                fontStyle: 'italic', lineHeight: 18
              }}>
                📝 {task.note}
              </Text>
            </View>
          ) : null}

          {/* Subtask list */}
          {renderSubtasks(task.subtasks || [], task.id, 0, handleToggleSubtask, onPress, theme, accent)}

          {/* Add subtask input */}
          <View style={{
            flexDirection: 'row', alignItems: 'center',
            paddingHorizontal: 14, paddingVertical: 8, gap: 8,
            borderTopWidth: 1, borderTopColor: theme.border + '15'
          }}>
            <View style={{
              width: 18, height: 18, borderRadius: 9,
              borderWidth: 1.5, borderStyle: 'dashed',
              borderColor: accent + '55',
              alignItems: 'center', justifyContent: 'center'
            }}>
              <Text style={{ color: accent, fontSize: 12 }}>+</Text>
            </View>
            <TextInput
              value={newSubInput}
              onChangeText={setNewSubInput}
              onSubmitEditing={handleAddSubtask}
              placeholder="Add subtask..."
              placeholderTextColor={theme.muted}
              returnKeyType="done"
              style={{
                flex: 1, fontSize: 13, color: theme.text,
                paddingVertical: 4
              }}
            />
          </View>
        </View>
      )}
    </View>
  );
};

// Recursive subtasks renderer
function renderSubtasks(
  subtasks: any[],
  taskId: string,
  depth: number,
  onToggle: (subId: string) => void,
  onPress: (id: string) => void,
  theme: any,
  accent: string
) {
  return (subtasks || []).filter(
    (s: any) => s && (s.title || '').trim()
  ).map((sub: any) => (
    <SubtaskRow
      key={sub.id}
      sub={sub}
      taskId={taskId}
      depth={depth}
      theme={theme}
      accent={accent}
      onToggle={() => onToggle(sub.id)}
      onPress={onPress}
    >
      {(sub.subtasks || []).length > 0
        && renderSubtasks(sub.subtasks, taskId, depth + 1, onToggle, onPress, theme, accent)
      }
    </SubtaskRow>
  ));
}

// SubtaskRow Component
interface SubtaskRowProps {
  sub: any;
  taskId: string;
  depth: number;
  theme: any;
  accent: string;
  onToggle: () => void;
  onPress: (id: string) => void;
  children?: React.ReactNode;
}

function SubtaskRow({ sub, taskId, depth, theme, accent, onToggle, onPress, children }: SubtaskRowProps) {
  const [expanded, setExpanded] = useState(false);
  const hasSubs = (sub.subtasks || []).length > 0;

  return (
    <View>
      <View style={{
        flexDirection: 'row', alignItems: 'center',
        paddingVertical: 10, paddingRight: 14,
        paddingLeft: 14 + depth * 16,
        borderBottomWidth: 1,
        borderBottomColor: theme.border + '22',
        backgroundColor: 'transparent'
      }}>
        {/* Expand arrow for nested subtasks */}
        {hasSubs ? (
          <TouchableOpacity
            onPress={() => setExpanded(!expanded)}
            style={{
              width: 20, height: 20, marginRight: 6,
              alignItems: 'center', justifyContent: 'center'
            }}
          >
            <Text style={{ color: theme.muted, fontSize: 9 }}>
              {expanded ? '▾' : '▸'}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 26 }} />
        )}

        {/* Checkbox */}
        <TouchableOpacity
          onPress={() => {
            Haptics.selectionAsync();
            onToggle();
          }}
          style={{
            width: 20, height: 20, borderRadius: 10,
            borderWidth: 2,
            borderColor: sub.done ? '#10b981' : accent + '88',
            backgroundColor: sub.done ? '#10b981' : 'transparent',
            alignItems: 'center', justifyContent: 'center',
            marginRight: 10
          }}
        >
          {sub.done && (
            <Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>✓</Text>
          )}
        </TouchableOpacity>

        {/* Title - tap to open task detail */}
        <TouchableOpacity style={{ flex: 1 }} onPress={() => onPress(taskId)}>
          <Text style={{
            fontSize: 13, color: sub.done ? theme.muted : theme.text,
            textDecorationLine: sub.done ? 'line-through' : 'none',
            opacity: sub.done ? 0.6 : 1
          }}>
            {sub.title}
          </Text>
        </TouchableOpacity>

        {/* Subtask settings */}
        <TouchableOpacity 
          onPress={() => {
            if (typeof window !== 'undefined' && Platform.OS === 'web') {
              window.prompt('Subtask Settings\n1. Edit\n2. Delete');
            } else {
              Alert.alert('Subtask Settings', '', [{ text: 'OK' }]);
            }
          }}
          style={{ paddingHorizontal: 8 }}
        >
          <Ionicons name="ellipsis-vertical" size={14} color={theme.muted} />
        </TouchableOpacity>
      </View>

      {/* Nested subtasks */}
      {hasSubs && expanded && children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    marginBottom: 10,
    borderWidth: 1,
    overflow: 'hidden'
  }
});
