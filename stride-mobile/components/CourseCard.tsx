import * as Haptics from 'expo-haptics';
import React, { useState } from "react";
import { LayoutAnimation, Platform, Text, TouchableOpacity, UIManager, View } from "react-native";

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface Session {
  name?: string;
  subs?: { done?: boolean }[];
}

interface Course {
  id?: string;
  name: string;
  color?: string;
  emoji?: string;
  sessions?: Session[];
}

interface CourseCardProps {
  course: Course;
  progress: number;
  theme: {
    card: string;
    border: string;
    text: string;
    muted: string;
  };
  accent: string;
  onDoSess?: (sessionIdx: number) => void;
  onDoSub?: (sessionIdx: number, subIdx: number) => void;
  onUndo?: () => void;
}

export function CourseCard({
  course, progress, theme, accent, onDoSess, onDoSub, onUndo
}: CourseCardProps) {
  const [expanded, setExpanded] = useState(false);
  const done = progress || 0;
  const total = course.sessions?.length || 0;
  const pct = total ? Math.round(done / total * 100) : 0;
  const courseColor = course.color || accent;

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(!expanded);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleDoSess = (sessionIdx: number) => {
    onDoSess?.(sessionIdx);
  };

  const handleDoSub = (sessIdx: number, subIdx: number) => {
    onDoSub?.(sessIdx, subIdx);
  };

  return (
    <View style={{
      backgroundColor: theme.card, borderRadius: 16,
      overflow: 'hidden', borderWidth: 1,
      borderColor: theme.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 2,
      marginBottom: 10
    }}>
      <TouchableOpacity
        onPress={toggleExpand}
        style={{
          flexDirection: 'row', alignItems: 'center',
          gap: 12, padding: 14
        }}
        activeOpacity={0.7}
      >
        {/* أيقونة */}
        <View style={{
          width: 48, height: 48, borderRadius: 13,
          backgroundColor: courseColor + '22',
          borderWidth: 1, borderColor: courseColor + '44',
          alignItems: 'center', justifyContent: 'center'
        }}>
          <Text style={{ fontSize: 24 }}>
            {course.emoji || '📚'}
          </Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={{
            fontSize: 15, fontWeight: '700',
            color: theme.text, marginBottom: 6
          }}>{course.name}</Text>

          {/* Progress bar */}
          <View style={{
            height: 4, backgroundColor: theme.border,
            borderRadius: 99, overflow: 'hidden'
          }}>
            <View style={{
              height: '100%', width: `${pct}%`,
              backgroundColor: courseColor, borderRadius: 99
            }} />
          </View>
        </View>

        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Text style={{
            fontSize: 16, fontWeight: '800',
            color: courseColor
          }}>{pct}%</Text>
          <Text style={{ fontSize: 11, color: theme.muted }}>
            {done}/{total}
          </Text>
        </View>

        <Text style={{
          fontSize: 14, color: theme.muted,
          transform: [{ rotate: expanded ? '180deg' : '0deg' }]
        }}>▼</Text>
      </TouchableOpacity>

      {/* Sessions */}
      {expanded && (
        <View style={{
          borderTopWidth: 1, borderTopColor: theme.border
        }}>
          {(course.sessions || []).map((session: any, si: number) => {
            const isDone = si < done;
            const isCurrent = si === done;

            return (
              <View key={si} style={{
                flexDirection: 'row', alignItems: 'center',
                gap: 12, padding: 12,
                paddingLeft: 20,
                backgroundColor: isCurrent
                  ? courseColor + '08' : 'transparent',
                borderBottomWidth: 1,
                borderBottomColor: theme.border + '44'
              }}>
                <TouchableOpacity
                  onPress={() => handleDoSess(si)}
                  style={{
                    width: 28, height: 28, borderRadius: 14,
                    backgroundColor: isDone
                      ? courseColor : isCurrent
                        ? courseColor + '33' : theme.border,
                    alignItems: 'center', justifyContent: 'center'
                  }}
                >
                  <Text style={{
                    color: isDone ? '#fff'
                      : isCurrent ? courseColor : theme.muted,
                    fontSize: 11, fontWeight: '700'
                  }}>
                    {isDone ? '✓' : si + 1}
                  </Text>
                </TouchableOpacity>

                <Text style={{
                  flex: 1, fontSize: 14,
                  color: isDone ? theme.muted : theme.text,
                  textDecorationLine: isDone
                    ? 'line-through' : 'none',
                  fontWeight: isCurrent ? '700' : '500'
                }}>{session.name || `Session ${si + 1}`}</Text>

                {isCurrent && (
                  <TouchableOpacity
                    onPress={() => {
                      Haptics.notificationAsync(
                        Haptics.NotificationFeedbackType.Success
                      );
                      handleDoSess(si);
                    }}
                    style={{
                      backgroundColor: courseColor,
                      paddingHorizontal: 12, paddingVertical: 6,
                      borderRadius: 99
                    }}
                  >
                    <Text style={{
                      color: '#fff', fontSize: 12,
                      fontWeight: '700'
                    }}>Done ✓</Text>
                  </TouchableOpacity>
                )}

                {/* Subtasks */}
                {session.subs?.length > 0 && (
                  <View style={{
                    position: 'absolute',
                    left: 52, bottom: 4,
                    flexDirection: 'row', gap: 4
                  }}>
                    {session.subs.map((sub: any, subIdx: number) => (
                      <TouchableOpacity
                        key={subIdx}
                        onPress={() => handleDoSub(si, subIdx)}
                        style={{
                          width: 16, height: 16, borderRadius: 4,
                          backgroundColor: sub.done ? courseColor : theme.border,
                          alignItems: 'center', justifyContent: 'center'
                        }}
                      >
                        {sub.done && (
                          <Text style={{
                            color: '#fff', fontSize: 8, fontWeight: '700'
                          }}>✓</Text>
                        )}
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}
