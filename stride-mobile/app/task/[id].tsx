import {
  View, Text, ScrollView, TouchableOpacity,
  TextInput, StatusBar, Alert
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/StateContext';
import * as Haptics from 'expo-haptics';
import { countSubDeep, toggleSubDeep } from '../../utils/subtasks';

const PRIORITY_COLORS: Record<string, string> = {
  high: '#ef4444', medium: '#f59e0b', low: '#64748b'
};

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const S = useApp();
  const {
    tasks, setTasks, folders, bg, accent
  } = S;

  const task = (tasks || []).find((t: any) => t.id === id);
  const [newSubtask, setNewSubtask] = useState('');
  const [newNote, setNewNote] = useState(task?.note || '');

  if (!task) {
    return (
      <View style={{
        flex: 1, backgroundColor: bg.bg,
        alignItems: 'center', justifyContent: 'center'
      }}>
        <Text style={{ color: bg.muted }}>Task not found</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ color: accent, marginTop: 8 }}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const folder = (folders || []).find((f: any) => f.id === task.folderId);
  const subStats = countSubDeep(task.subtasks || []);

  const toggleTaskDone = (taskId: string) => {
    setTasks((prev: any[]) => (prev || []).map((t: any) =>
      t.id === taskId ? { ...t, done: !t.done } : t
    ));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const toggleSubtask = (subId: string) => {
    setTasks((prev: any[]) => (prev || []).map((t: any) => {
      if (t.id !== task.id) return t;
      return { ...t, subtasks: toggleSubDeep(t.subtasks || [], subId) };
    }));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const addSubtask = () => {
    if (!newSubtask.trim()) return;
    const newSub = {
      id: `sub_${Date.now()}`,
      title: newSubtask.trim(),
      done: false,
      subtasks: []
    };
    setTasks((prev: any[]) => (prev || []).map((t: any) =>
      t.id === task.id
        ? { ...t, subtasks: [...(t.subtasks || []), newSub] }
        : t
    ));
    setNewSubtask('');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const deleteTask = () => {
    Alert.alert(
      'Delete Task', 'Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: () => {
            setTasks((prev: any[]) => (prev || []).filter((t: any) => t.id !== task.id));
            router.back();
          }
        }
      ]
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: bg.bg }}>
      <StatusBar barStyle="light-content" />

      <SafeAreaView edges={['top']} style={{ backgroundColor: bg.bg }}>
        {/* Header */}
        <View style={{
          flexDirection: 'row', alignItems: 'center',
          padding: 16, gap: 12
        }}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={{
              width: 38, height: 38, borderRadius: 10,
              backgroundColor: bg.surface,
              alignItems: 'center', justifyContent: 'center'
            }}
          >
            <Ionicons name="arrow-back" size={20} color={bg.text} />
          </TouchableOpacity>

          <Text style={{
            flex: 1, fontSize: 16, fontWeight: '700',
            color: bg.muted
          }}>Task Details</Text>

          <TouchableOpacity
            onPress={deleteTask}
            style={{
              width: 38, height: 38, borderRadius: 10,
              backgroundColor: '#ef444418',
              alignItems: 'center', justifyContent: 'center'
            }}
          >
            <Ionicons name="trash-outline" size={18} color="#ef4444" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Title */}
        <View style={{
          backgroundColor: bg.card, borderRadius: 16,
          padding: 16, marginBottom: 12, borderWidth: 1,
          borderColor: bg.border
        }}>
          <View style={{
            flexDirection: 'row', alignItems: 'center', gap: 12
          }}>
            <TouchableOpacity
              onPress={() => toggleTaskDone(task.id)}
              style={{
                width: 32, height: 32, borderRadius: 16,
                borderWidth: 2.5,
                borderColor: task.done ? '#10b981' : accent,
                backgroundColor: task.done ? '#10b981' : 'transparent',
                alignItems: 'center', justifyContent: 'center'
              }}
            >
              {task.done && (
                <Text style={{
                  color: '#fff', fontSize: 14, fontWeight: '900'
                }}>✓</Text>
              )}
            </TouchableOpacity>

            <Text style={{
              flex: 1,
              fontSize: 20, fontWeight: '700',
              color: bg.text,
              textDecorationLine: task.done ? 'line-through' : 'none'
            }}>
              {task.title}
            </Text>
          </View>

          {/* Meta info */}
          <View style={{
            flexDirection: 'row', flexWrap: 'wrap',
            gap: 8, marginTop: 12
          }}>
            {folder && (
              <View style={{
                flexDirection: 'row', alignItems: 'center', gap: 4,
                backgroundColor: bg.surface, borderRadius: 8,
                paddingHorizontal: 10, paddingVertical: 5
              }}>
                <Text style={{ fontSize: 12 }}>📁</Text>
                <Text style={{ fontSize: 12, color: bg.muted }}>
                  {folder.name}
                </Text>
              </View>
            )}
            <View style={{
              backgroundColor: (PRIORITY_COLORS[task.priority] || accent) + '22',
              borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5
            }}>
              <Text style={{
                fontSize: 12, fontWeight: '600',
                color: PRIORITY_COLORS[task.priority] || accent
              }}>
                {task.priority || 'medium'} priority
              </Text>
            </View>
            {task.dueDate && (
              <View style={{
                backgroundColor: bg.surface, borderRadius: 8,
                paddingHorizontal: 10, paddingVertical: 5,
                flexDirection: 'row', alignItems: 'center', gap: 4
              }}>
                <Text style={{ fontSize: 12 }}>📅</Text>
                <Text style={{ fontSize: 12, color: bg.muted }}>
                  {task.dueDate}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Subtasks */}
        <View style={{
          backgroundColor: bg.card, borderRadius: 16,
          marginBottom: 12, borderWidth: 1, borderColor: bg.border,
          overflow: 'hidden'
        }}>
          <View style={{
            flexDirection: 'row', alignItems: 'center',
            justifyContent: 'space-between',
            padding: 16, borderBottomWidth: 1,
            borderBottomColor: bg.border + '44'
          }}>
            <Text style={{
              fontSize: 14, fontWeight: '700', color: bg.text
            }}>
              Subtasks
            </Text>
            <Text style={{
              fontSize: 12, color: accent, fontWeight: '600',
              backgroundColor: accent + '18',
              paddingHorizontal: 10, paddingVertical: 3,
              borderRadius: 99
            }}>
              {subStats.done}/{subStats.total}
            </Text>
          </View>

          {/* Progress */}
          {subStats.total > 0 && (
            <View style={{ height: 3, backgroundColor: bg.border }}>
              <View style={{
                height: '100%',
                width: `${Math.round((subStats.done / subStats.total) * 100)}%`,
                backgroundColor: subStats.done === subStats.total
                  ? '#10b981' : accent
              }} />
            </View>
          )}

          {/* Subtask list */}
          {renderSubtasks(task.subtasks || [], task.id, 0, toggleSubtask, bg, accent)}

          {/* Add subtask */}
          <View style={{
            flexDirection: 'row', alignItems: 'center',
            padding: 12, gap: 10
          }}>
            <View style={{
              width: 22, height: 22, borderRadius: 11,
              borderWidth: 2, borderStyle: 'dashed',
              borderColor: accent + '55',
              alignItems: 'center', justifyContent: 'center'
            }}>
              <Text style={{ color: accent, fontSize: 14 }}>+</Text>
            </View>
            <TextInput
              value={newSubtask}
              onChangeText={setNewSubtask}
              onSubmitEditing={addSubtask}
              placeholder="Add subtask..."
              placeholderTextColor={bg.muted}
              returnKeyType="done"
              style={{
                flex: 1, fontSize: 14, color: bg.text,
                paddingVertical: 6
              }}
            />
          </View>
        </View>

        {/* Notes */}
        <View style={{
          backgroundColor: bg.card, borderRadius: 16,
          marginBottom: 12, borderWidth: 1, borderColor: bg.border,
          padding: 16
        }}>
          <Text style={{
            fontSize: 14, fontWeight: '700', color: bg.text,
            marginBottom: 10
          }}>Notes</Text>
          <TextInput
            value={newNote}
            onChangeText={setNewNote}
            onBlur={() => {
              setTasks((prev: any[]) => (prev || []).map((t: any) =>
                t.id === task.id ? { ...t, note: newNote } : t
              ));
            }}
            placeholder="Write notes here..."
            placeholderTextColor={bg.muted}
            multiline
            textAlignVertical="top"
            style={{
              minHeight: 100, fontSize: 14,
              color: bg.text, lineHeight: 22
            }}
          />
        </View>

        {/* Tags */}
        {(task.tags || []).length > 0 && (
          <View style={{
            backgroundColor: bg.card, borderRadius: 16,
            padding: 16, borderWidth: 1, borderColor: bg.border
          }}>
            <Text style={{
              fontSize: 14, fontWeight: '700', color: bg.text,
              marginBottom: 10
            }}>Tags</Text>
            <View style={{
              flexDirection: 'row', flexWrap: 'wrap', gap: 6
            }}>
              {(task.tags || []).map((tag: string) => (
                <Text key={tag} style={{
                  fontSize: 12, color: accent,
                  backgroundColor: accent + '18',
                  paddingHorizontal: 10, paddingVertical: 4,
                  borderRadius: 99, fontWeight: '600'
                }}>#{tag}</Text>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

// Recursive subtasks renderer
function renderSubtasks(
  subs: any[],
  taskId: string,
  depth: number,
  onToggle: (subId: string) => void,
  theme: any,
  accent: string
) {
  return (subs || []).filter(
    (s: any) => s && (s.title || '').trim()
  ).map((sub: any) => {
    const hasSubs = (sub.subtasks || []).length > 0;

    return (
      <View key={sub.id}>
        <View style={{
          flexDirection: 'row', alignItems: 'center',
          paddingVertical: 11, paddingRight: 16,
          paddingLeft: 16 + depth * 18,
          borderBottomWidth: 1,
          borderBottomColor: theme.border + '22',
          backgroundColor: sub.done ? 'transparent' : accent + '05'
        }}>
          <View style={{ width: 28 }} />

          <TouchableOpacity
            onPress={() => onToggle(sub.id)}
            style={{
              width: 22, height: 22, borderRadius: 11,
              borderWidth: 2,
              borderColor: sub.done ? '#10b981' : accent + '88',
              backgroundColor: sub.done ? '#10b981' : 'transparent',
              alignItems: 'center', justifyContent: 'center',
              marginRight: 10
            }}
          >
            {sub.done && (
              <Text style={{
                color: '#fff', fontSize: 11, fontWeight: '800'
              }}>✓</Text>
            )}
          </TouchableOpacity>

          <Text style={{
            fontSize: 14, color: sub.done ? theme.muted : theme.text,
            textDecorationLine: sub.done ? 'line-through' : 'none'
          }}>
            {sub.title}
          </Text>
        </View>

        {/* Nested subtasks */}
        {hasSubs && renderSubtasks(sub.subtasks, taskId, depth + 1, onToggle, theme, accent)}
      </View>
    );
  });
}
