import { Ionicons } from "@expo/vector-icons";
import * as Haptics from 'expo-haptics';
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { ScrollView, StatusBar, Text, TouchableOpacity, View, TextInput } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CourseCard } from "../../components/CourseCard";
import { DayStrip } from "../../components/DayStrip";
import { HabitCard } from "../../components/HabitCard";
import { useApp } from "../../context/StateContext";
import { countSubDeep, flatSubsDeep, findNextUndoneDeep } from "../../utils/subtasks";

function SectionHeader({ title, count, bg, accent, style, onToggle, isOpen }: any) {
  return (
    <TouchableOpacity onPress={onToggle} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 12, ...style }}>
      <Text style={{ fontSize: 18, fontWeight: '800', color: bg.text }}>{title}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ fontSize: 13, color: accent, fontWeight: '700', backgroundColor: accent + '18', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 99 }}>{count}</Text>
        {onToggle && <Text style={{ fontSize: 12, color: bg.muted }}>{isOpen ? '▴' : '▾'}</Text>}
      </View>
    </TouchableOpacity>
  );
}

function EmptyState({ icon, title, subtitle, bg }: any) {
  return (
    <View style={{ alignItems: 'center', padding: 30 }}>
      <Text style={{ fontSize: 40, marginBottom: 10 }}>{icon}</Text>
      <Text style={{ fontSize: 16, fontWeight: '700', color: bg.text, marginBottom: 4 }}>{title}</Text>
      <Text style={{ fontSize: 13, color: bg.muted }}>{subtitle}</Text>
    </View>
  );
}

// Recursive subtask renderer for inline display
function InlineSubtaskList({ subtasks, taskId, depth, onToggle, theme, accent, onSubPress }: any) {
  const validSubs = (subtasks || []).filter((s: any) => s && (s.title || '').trim());
  if (!validSubs.length) return null;

  return (
    <View>
      {validSubs.map((sub: any) => (
        <InlineSubtaskRow
          key={sub.id}
          sub={sub}
          taskId={taskId}
          depth={depth}
          onToggle={onToggle}
          theme={theme}
          accent={accent}
          onSubPress={onSubPress}
        />
      ))}
    </View>
  );
}

function InlineSubtaskRow({ sub, taskId, depth, onToggle, theme, accent, onSubPress }: any) {
  const [expanded, setExpanded] = useState(true);
  const hasSubs = (sub.subtasks || []).length > 0;

  return (
    <View>
      <View style={{
        flexDirection: 'row', alignItems: 'center',
        paddingVertical: 8, paddingRight: 12,
        paddingLeft: 12 + depth * 16,
        borderBottomWidth: 1,
        borderBottomColor: theme.border + '15',
      }}>
        {/* Expand arrow */}
        {hasSubs ? (
          <TouchableOpacity
            onPress={() => setExpanded(!expanded)}
            style={{
              width: 18, height: 18, marginRight: 6,
              alignItems: 'center', justifyContent: 'center'
            }}
          >
            <Text style={{ color: theme.muted, fontSize: 9 }}>
              {expanded ? '▾' : '▸'}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 24 }} />
        )}

        {/* Checkbox */}
        <TouchableOpacity
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onToggle(taskId, sub.id);
          }}
          style={{
            width: 20, height: 20, borderRadius: 10,
            borderWidth: 2,
            borderColor: sub.done ? '#10b981' : theme.border,
            backgroundColor: sub.done ? '#10b981' : 'transparent',
            alignItems: 'center', justifyContent: 'center',
            marginRight: 8
          }}
        >
          {sub.done && (
            <Text style={{ color: '#fff', fontSize: 9, fontWeight: '800' }}>✓</Text>
          )}
        </TouchableOpacity>

        {/* Title - tappable to open task detail */}
        <TouchableOpacity
          style={{ flex: 1 }}
          onPress={() => onSubPress?.(taskId, sub.id)}
        >
          <Text style={{
            fontSize: 13, color: sub.done ? theme.muted : theme.text,
            textDecorationLine: sub.done ? 'line-through' : 'none',
            opacity: sub.done ? 0.6 : 1
          }}>
            {sub.title}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Nested subtasks */}
      {hasSubs && expanded && (
        <InlineSubtaskList
          subtasks={sub.subtasks}
          taskId={taskId}
          depth={depth + 1}
          onToggle={onToggle}
          theme={theme}
          accent={accent}
          onSubPress={onSubPress}
        />
      )}
    </View>
  );
}

export default function TodayScreen() {
  const { bottom } = useSafeAreaInsets();
  const S = useApp();
  const router = useRouter();
  const {
    todayFocusDate, setTodayFocusDate, todayDateKey, accent, bg, t, settings,
    tasks, toggleTaskDone, setSidebarSelection, toggleSubtask, addSubtaskToTask,
    HABITS, habHist, toggleHab, streakFn, getHabitWeekDone,
    COURSES, courseProgress, doSess, doSub,
    folders, collectFolderScopeIds,
    todayOpen, setTodayOpen,
    sidebarTaskTitle, setSidebarTaskTitle,
    sidebarHabitName, setSidebarHabitName,
    addSidebarTask, addSidebarHabit,
    expandedTodayTaskId, setExpandedTodayTaskId,
    completeNextSubtaskForTask,
  } = S;

  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [newSubInputs, setNewSubInputs] = useState<Record<string, string>>({});

  const filteredTasks = (tasks || []).filter((task: any) => task.dueDate === todayFocusDate);
  const todayPendingTasks = filteredTasks.filter((t: any) => !t.done);
  const todayCompletedTasks = filteredTasks.filter((t: any) => t.done);

  // Tasks with subtasks for "Task Steps" section
  const todaySubtaskTasks = filteredTasks.filter((t: any) =>
    !t.done && (t.subtasks || []).length > 0
  );
  
  const activeFolderScope = S.collectFolderScopeIds?.(S.activeFolderId || 'my_life');
  const visibleCourses = (COURSES || []).filter((c: any) => {
    if (!activeFolderScope) return true;
    if (S.activeFolderId === 'my_life') {
      return c.folderId === 'my_life' || c.folderId === 'folder_content';
    }
    return activeFolderScope.has(c.folderId || 'my_life');
  }).filter((c: any) => !c.locked);

  const isToday = todayFocusDate === todayDateKey;
  const todayH = habHist?.[todayDateKey] || {};
  const visibleTodayHabits = (HABITS || []);
  const habDone = visibleTodayHabits.filter((h: any) => todayH[h.id]).length;
  const isAr = settings?.lang === 'ar';

  const handleAddTask = () => {
    if (!sidebarTaskTitle.trim()) return;
    addSidebarTask();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const getFolderName = (folderId: string) => {
    const folder = folders?.find((f: any) => f.id === folderId);
    return folder?.name || 'Inbox';
  };

  const handleSubPress = (taskId: string, subId?: string) => {
    router.push(`/task/${taskId}`);
  };

  const handleAddSubtask = (taskId: string) => {
    const title = (newSubInputs[taskId] || '').trim();
    if (!title) return;
    addSubtaskToTask(taskId, title);
    setNewSubInputs(prev => ({ ...prev, [taskId]: '' }));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  return (
    <View style={{ flex: 1, backgroundColor: bg.bg }}>
      <StatusBar barStyle="light-content" />

      <SafeAreaView edges={['top']} style={{ backgroundColor: bg.bg }}>
        {/* Header */}
        <View style={{ padding: 20, paddingBottom: 12 }}>
          <Text style={{
            fontSize: 14, color: bg.muted,
            fontWeight: '600', textTransform: 'uppercase',
            letterSpacing: 1
          }}>
            {new Date().toLocaleDateString('en-US', { weekday: 'long' })}
          </Text>
          <Text style={{
            fontSize: 32, fontWeight: '900', color: bg.text, marginTop: 2
          }}>
            {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}
          </Text>

          {/* Quick stats */}
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
            {[
              { label: isAr ? 'مهام' : 'Tasks', value: todayPendingTasks.length, color: accent },
              { label: isAr ? 'عادات' : 'Habits', value: `${habDone}/${visibleTodayHabits.length}`, color: '#10b981' },
              { label: t?.courses || 'Courses', value: visibleCourses.length, color: '#8b5cf6' },
            ].map((stat: any) => (
              <View key={stat.label} style={{
                flex: 1, backgroundColor: bg.card,
                borderRadius: 12, padding: 10,
                borderWidth: 1, borderColor: stat.color + '33',
                alignItems: 'center'
              }}>
                <Text style={{ fontSize: 20, fontWeight: '800', color: stat.color }}>{stat.value}</Text>
                <Text style={{ fontSize: 10, color: bg.muted, marginTop: 2, fontWeight: '600' }}>{stat.label}</Text>
              </View>
            ))}
          </View>
        </View>
      </SafeAreaView>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 80 + bottom }}
      >
        {/* Day Strip */}
        <View style={{ paddingLeft: 16, marginBottom: 20 }}>
          <DayStrip
            focusDate={todayFocusDate}
            onSelect={setTodayFocusDate}
            accent={accent}
            theme={bg}
            lang={S.settings?.lang}
          />
        </View>

        {/* ─── Today's Tasks Section ─── */}
        <SectionHeader
          title={t.tasks || "Today's Tasks"}
          count={`${todayPendingTasks.length} ${isAr ? 'مفتوحة' : 'open'} · ${todayCompletedTasks.length} ${isAr ? 'مكتملة' : 'done'}`}
          bg={bg} accent={accent}
          onToggle={() => setTodayOpen((p: any) => ({ ...p, timeline: !p.timeline }))}
          isOpen={todayOpen?.timeline !== false}
        />

        {todayOpen?.timeline !== false && (
          <View style={{ paddingHorizontal: 16, gap: 8 }}>
            {todayPendingTasks.length === 0 && todayCompletedTasks.length === 0 ? (
              <EmptyState
                icon="✅"
                title={isAr ? "لا مهام" : "All done!"}
                subtitle={isAr ? "لا توجد مهام لهذا اليوم" : "No pending tasks for today"}
                bg={bg}
              />
            ) : (
              <>
                {todayPendingTasks.map((task: any) => {
                  const folder = (folders || []).find((f: any) => f.id === task.folderId);
                  const isExpanded = expandedTodayTaskId === task.id;
                  const subStats = countSubDeep(task.subtasks || []);
                  const hasSubs = subStats.total > 0;
                  const subPct = hasSubs ? Math.round((subStats.done / subStats.total) * 100) : 0;

                  return (
                    <View key={task.id} style={{
                      backgroundColor: bg.card,
                      borderRadius: 14, borderWidth: 1,
                      borderColor: bg.border,
                      overflow: 'hidden'
                    }}>
                      {/* Main row */}
                      <View style={{
                        flexDirection: 'row', alignItems: 'center',
                        padding: 12, gap: 8
                      }}>
                        {/* Expand arrow */}
                        {hasSubs ? (
                          <TouchableOpacity
                            onPress={() => {
                              Haptics.selectionAsync();
                              setExpandedTodayTaskId((x: any) => x === task.id ? null : task.id);
                            }}
                            style={{
                              width: 24, height: 24, borderRadius: 7,
                              backgroundColor: isExpanded ? accent + '22' : bg.surface || bg.card,
                              borderWidth: 1,
                              borderColor: isExpanded ? accent : bg.border,
                              alignItems: 'center', justifyContent: 'center'
                            }}
                          >
                            <Text style={{
                              color: isExpanded ? accent : bg.muted,
                              fontSize: 10, fontWeight: '800'
                            }}>
                              {isExpanded ? '▾' : '▸'}
                            </Text>
                          </TouchableOpacity>
                        ) : (
                          <View style={{ width: 24 }} />
                        )}

                        {/* Toggle done */}
                        <TouchableOpacity
                          onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            toggleTaskDone(task.id);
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

                        {/* Content - press to open detail */}
                        <TouchableOpacity
                          style={{ flex: 1 }}
                          onPress={() => router.push(`/task/${task.id}`)}
                        >
                          <Text style={{
                            fontSize: 15, fontWeight: '600', color: bg.text,
                            textDecorationLine: task.done ? 'line-through' : 'none'
                          }}>
                            {task.title}
                          </Text>
                          <View style={{ flexDirection: 'row', gap: 6, marginTop: 3, alignItems: 'center' }}>
                            <Text style={{ fontSize: 11, color: bg.muted }}>
                              {folder?.name || 'Inbox'}
                            </Text>
                            {task.dueTime ? (
                              <Text style={{ fontSize: 11, color: bg.muted }}>· {task.dueTime}</Text>
                            ) : null}
                            {hasSubs && (
                              <Text style={{
                                fontSize: 10, color: subPct === 100 ? '#10b981' : accent,
                                fontWeight: '700'
                              }}>
                                · {subStats.done}/{subStats.total}
                              </Text>
                            )}
                          </View>
                        </TouchableOpacity>

                        {/* More button */}
                        <TouchableOpacity
                          onPress={() => router.push(`/task/${task.id}`)}
                          style={{
                            width: 30, height: 30, borderRadius: 8,
                            backgroundColor: bg.surface || bg.card,
                            alignItems: 'center', justifyContent: 'center'
                          }}
                        >
                          <Text style={{ color: bg.muted, fontSize: 16 }}>⋯</Text>
                        </TouchableOpacity>
                      </View>

                      {/* Progress bar */}
                      {hasSubs && (
                        <View style={{
                          marginHorizontal: 12, marginBottom: isExpanded ? 0 : 8,
                          flexDirection: 'row', alignItems: 'center', gap: 8
                        }}>
                          <View style={{
                            flex: 1, height: 3, backgroundColor: bg.border,
                            borderRadius: 99, overflow: 'hidden'
                          }}>
                            <View style={{
                              height: '100%', width: `${subPct}%`,
                              backgroundColor: subPct === 100 ? '#10b981' : accent,
                              borderRadius: 99
                            }} />
                          </View>
                          <Text style={{ fontSize: 10, color: bg.muted, fontWeight: '700' }}>
                            {subPct}%
                          </Text>
                        </View>
                      )}

                      {/* Expanded content: subtasks + notes + add subtask */}
                      {isExpanded && (
                        <View style={{
                          borderTopWidth: 1, borderTopColor: bg.border + '33',
                          backgroundColor: bg.bg + '88'
                        }}>
                          {/* Notes */}
                          {(task.note || '').trim() ? (
                            <View style={{
                              paddingHorizontal: 14, paddingVertical: 8,
                              borderBottomWidth: 1, borderBottomColor: bg.border + '22'
                            }}>
                              <Text style={{
                                fontSize: 12, color: bg.muted,
                                fontStyle: 'italic', lineHeight: 18
                              }}>
                                📝 {task.note}
                              </Text>
                            </View>
                          ) : null}

                          {/* Subtasks */}
                          {hasSubs ? (
                            <InlineSubtaskList
                              subtasks={task.subtasks}
                              taskId={task.id}
                              depth={0}
                              onToggle={toggleSubtask}
                              theme={bg}
                              accent={accent}
                              onSubPress={handleSubPress}
                            />
                          ) : (
                            <View style={{ padding: 12 }}>
                              <Text style={{ fontSize: 12, color: bg.muted, fontStyle: 'italic' }}>
                                {isAr ? "لا توجد مهام فرعية" : "No subtasks"}
                              </Text>
                            </View>
                          )}

                          {/* Add subtask input */}
                          <View style={{
                            flexDirection: 'row', alignItems: 'center',
                            paddingHorizontal: 12, paddingVertical: 8, gap: 8,
                            borderTopWidth: 1, borderTopColor: bg.border + '15'
                          }}>
                            <View style={{
                              width: 18, height: 18, borderRadius: 9,
                              borderWidth: 1.5, borderStyle: 'dashed',
                              borderColor: accent + '66',
                              alignItems: 'center', justifyContent: 'center'
                            }}>
                              <Text style={{ color: accent, fontSize: 12 }}>+</Text>
                            </View>
                            <TextInput
                              value={newSubInputs[task.id] || ''}
                              onChangeText={(v) => setNewSubInputs(prev => ({ ...prev, [task.id]: v }))}
                              onSubmitEditing={() => handleAddSubtask(task.id)}
                              placeholder={isAr ? "أضف مهمة فرعية..." : "Add subtask..."}
                              placeholderTextColor={bg.muted}
                              returnKeyType="done"
                              style={{
                                flex: 1, fontSize: 13, color: bg.text,
                                paddingVertical: 4
                              }}
                            />
                          </View>
                        </View>
                      )}
                    </View>
                  );
                })}

                {/* Completed tasks */}
                {todayCompletedTasks.length > 0 && (
                  <View style={{ marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: bg.border }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: bg.muted, marginBottom: 8 }}>
                      {isAr ? 'مكتملة' : 'Completed'} ({todayCompletedTasks.length})
                    </Text>
                    {todayCompletedTasks.map((task: any) => {
                      const folder = (folders || []).find((f: any) => f.id === task.folderId);
                      return (
                        <TouchableOpacity
                          key={`done_${task.id}`}
                          onPress={() => router.push(`/task/${task.id}`)}
                          style={{
                            flexDirection: 'row', alignItems: 'center', gap: 8,
                            padding: 10, backgroundColor: bg.card,
                            borderWidth: 1, borderColor: bg.border,
                            borderRadius: 12, opacity: 0.7, marginBottom: 6
                          }}
                        >
                          <TouchableOpacity
                            onPress={(e) => { toggleTaskDone(task.id); }}
                            style={{
                              width: 24, height: 24, borderRadius: 12,
                              borderWidth: 2, borderColor: '#10b981',
                              backgroundColor: '#10b981',
                              alignItems: 'center', justifyContent: 'center'
                            }}
                          >
                            <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>✓</Text>
                          </TouchableOpacity>
                          <View style={{ flex: 1 }}>
                            <Text style={{
                              fontSize: 14, fontWeight: '600', color: bg.text,
                              textDecorationLine: 'line-through'
                            }}>{task.title}</Text>
                            <Text style={{ fontSize: 11, color: bg.muted }}>{folder?.name || 'Inbox'}</Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </>
            )}
          </View>
        )}

        {/* ─── Today's Habits Section ─── */}
        {isToday && visibleTodayHabits.length > 0 && (
          <>
            <SectionHeader
              title={t.todayHabits || "Today's Habits"}
              count={`${habDone}/${visibleTodayHabits.length}`}
              bg={bg} accent={accent}
              style={{ marginTop: 24 }}
              onToggle={() => setTodayOpen((p: any) => ({ ...p, habits: !p.habits }))}
              isOpen={todayOpen?.habits !== false}
            />
            {todayOpen?.habits !== false && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                  paddingHorizontal: 16, gap: 10, paddingBottom: 4
                }}
              >
                {visibleTodayHabits.map((habit: any) => {
                  const done = !!(todayH?.[habit.id]);
                  return (
                    <TouchableOpacity
                      key={habit.id}
                      onPress={() => toggleHab(habit.id)}
                      style={{
                        width: 90,
                        backgroundColor: done ? (habit.color || accent) : bg.card,
                        borderRadius: 16, padding: 14,
                        alignItems: 'center',
                        borderWidth: 1,
                        borderColor: done ? (habit.color || accent) : bg.border,
                        shadowColor: done ? (habit.color || accent) : '#000',
                        shadowOffset: { width: 0, height: 3 },
                        shadowOpacity: done ? 0.3 : 0.1,
                        shadowRadius: 6, elevation: done ? 4 : 1
                      }}
                    >
                      <Text style={{ fontSize: 30, marginBottom: 6 }}>
                        {done ? '✅' : (habit.icon || '✅')}
                      </Text>
                      <Text style={{
                        fontSize: 11, fontWeight: '600',
                        color: done ? '#fff' : bg.text,
                        textAlign: 'center'
                      }} numberOfLines={2}>
                        {habit.name}
                      </Text>
                      {done && (
                        <Text style={{
                          fontSize: 14, color: '#fff',
                          marginTop: 4, fontWeight: '800'
                        }}>✓</Text>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}
          </>
        )}

        {/* ─── Task Steps Section (Tasks with Subtasks) ─── */}
        {todaySubtaskTasks.length > 0 && (
          <>
            <SectionHeader
              title={isAr ? "مهام بخطوات" : "Task Steps"}
              count={todaySubtaskTasks.length}
              bg={bg} accent={accent}
              style={{ marginTop: 24 }}
              onToggle={() => setTodayOpen((p: any) => ({ ...p, study: !p.study }))}
              isOpen={todayOpen?.study !== false}
            />
            {todayOpen?.study !== false && (
              <View style={{ paddingHorizontal: 16, gap: 10, marginBottom: 16 }}>
                {todaySubtaskTasks.map((task: any) => {
                  const sc = countSubDeep(task.subtasks);
                  const doneCount = sc.done;
                  const totalCount = sc.total;
                  const nextUndone = findNextUndoneDeep(task.subtasks);
                  const flatSubs = flatSubsDeep(task.subtasks);
                  const folder = (folders || []).find((f: any) => f.id === task.folderId);
                  const pct = Math.round(doneCount / Math.max(totalCount, 1) * 100);

                  return (
                    <View key={`step_${task.id}`} style={{
                      backgroundColor: bg.card, borderWidth: 1,
                      borderColor: bg.border, borderRadius: 16,
                      padding: 14, overflow: 'hidden'
                    }}>
                      {/* Header */}
                      <View style={{
                        flexDirection: 'row', alignItems: 'center',
                        gap: 10, marginBottom: 10
                      }}>
                        <Text style={{ fontSize: 20 }}>📋</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={{
                            fontWeight: '700', fontSize: 15, color: bg.text
                          }} numberOfLines={1}>
                            {task.title}
                          </Text>
                          <Text style={{ fontSize: 12, color: bg.muted }}>
                            {folder?.name || 'Inbox'} · {task.dueDate || '-'}
                          </Text>
                        </View>
                        <Text style={{
                          fontSize: 16, fontWeight: '800', color: accent
                        }}>
                          {pct}%
                        </Text>
                      </View>

                      {/* Progress bar */}
                      <View style={{
                        height: 5, backgroundColor: bg.border,
                        borderRadius: 99, overflow: 'hidden', marginBottom: 10
                      }}>
                        <View style={{
                          height: '100%', width: `${pct}%`,
                          backgroundColor: pct === 100 ? '#10b981' : accent,
                          borderRadius: 99
                        }} />
                      </View>

                      {/* Subtask list */}
                      <View style={{
                        backgroundColor: bg.surface || bg.bg,
                        borderRadius: 12, padding: 10,
                        borderWidth: 1, borderColor: bg.border,
                        marginBottom: 10
                      }}>
                        <Text style={{
                          fontSize: 12, color: bg.muted, marginBottom: 6, fontWeight: '700'
                        }}>
                          {isAr ? 'المهام الفرعية' : 'Subtasks'} {doneCount}/{totalCount}
                        </Text>
                        {flatSubs.map((sub: any, xi: number) => {
                          const isDone = !!sub.done;
                          const isCur = sub.id === nextUndone?.id;
                          return (
                            <TouchableOpacity
                              key={`step_sub_${task.id}_${sub.id || xi}`}
                              onPress={() => router.push(`/task/${task.id}`)}
                              style={{
                                flexDirection: 'row', alignItems: 'center',
                                gap: 8, paddingVertical: 6, paddingHorizontal: 8,
                                borderRadius: 8, marginBottom: 2,
                                marginLeft: (sub._depth || 0) * 14,
                                backgroundColor: isCur ? accent + '12' : 'transparent',
                                borderWidth: isCur ? 1 : 0,
                                borderColor: isCur ? accent + '33' : 'transparent'
                              }}
                            >
                              <TouchableOpacity
                                onPress={() => {
                                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                  toggleSubtask(task.id, sub.id);
                                }}
                                style={{
                                  width: 20, height: 20, borderRadius: 10,
                                  borderWidth: 2,
                                  borderColor: isDone ? '#10b981' : bg.border,
                                  backgroundColor: isDone ? '#10b981' : 'transparent',
                                  alignItems: 'center', justifyContent: 'center'
                                }}
                              >
                                {isDone && (
                                  <Text style={{ color: '#fff', fontSize: 9, fontWeight: '800' }}>✓</Text>
                                )}
                              </TouchableOpacity>
                              <Text style={{
                                fontSize: 13,
                                color: isDone ? bg.muted : (isCur ? bg.text : bg.muted),
                                textDecorationLine: isDone ? 'line-through' : 'none',
                                flex: 1
                              }}>
                                {sub.title}
                              </Text>
                              {isCur && (
                                <View style={{
                                  backgroundColor: accent, paddingHorizontal: 7,
                                  paddingVertical: 2, borderRadius: 99
                                }}>
                                  <Text style={{
                                    fontSize: 9, color: '#fff', fontWeight: '700'
                                  }}>
                                    {isAr ? 'الآن' : 'NOW'}
                                  </Text>
                                </View>
                              )}
                            </TouchableOpacity>
                          );
                        })}
                      </View>

                      {/* Action buttons */}
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <TouchableOpacity
                          onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                            completeNextSubtaskForTask?.(task.id);
                          }}
                          disabled={!nextUndone}
                          style={{
                            flex: 1, padding: 10,
                            backgroundColor: accent,
                            borderRadius: 10, alignItems: 'center',
                            opacity: nextUndone ? 1 : 0.5
                          }}
                        >
                          <Text style={{
                            color: '#fff', fontWeight: '700', fontSize: 13
                          }}>
                            {isAr ? '✓ إتمام الخطوة' : '✓ Complete Step'}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => router.push(`/task/${task.id}`)}
                          style={{
                            padding: 10, backgroundColor: bg.card,
                            borderWidth: 1, borderColor: bg.border,
                            borderRadius: 10
                          }}
                        >
                          <Text style={{
                            color: bg.muted, fontSize: 13, fontWeight: '600'
                          }}>
                            {isAr ? 'فتح' : 'Open'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </>
        )}

        {/* ─── Active Courses ─── */}
        {visibleCourses.length > 0 && (
          <>
            <SectionHeader
              title={t?.studySessions || "Study Sessions"}
              count={visibleCourses.length}
              bg={bg} accent={accent}
              style={{ marginTop: 24 }}
            />
            <View style={{
              paddingHorizontal: 16, gap: 10, marginBottom: 16
            }}>
              {visibleCourses.map((course: any) => {
                const progress = courseProgress?.[course.id] || 0;
                return (
                  <CourseCard
                    key={course.id}
                    course={course}
                    progress={progress}
                    onDoSess={() => doSess(course.id)}
                    onDoSub={(si: number) => doSub(course.id, si)}
                    onUndo={() => S.undo?.(course.id)}
                    theme={bg}
                    accent={accent}
                  />
                );
              })}
            </View>
          </>
        )}
      </ScrollView>

      {/* Floating Action Buttons */}
      <View style={{
        position: 'absolute', top: 60, right: 20,
        flexDirection: 'row', gap: 12
      }}>
        <TouchableOpacity
          onPress={() => router.push("/notes")}
          style={{
            width: 44, height: 44, borderRadius: 14,
            backgroundColor: bg.card,
            alignItems: 'center', justifyContent: 'center',
            borderWidth: 1, borderColor: bg.border
          }}
        >
          <Ionicons name="document-text-outline" size={22} color={bg.text} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => router.push("/stats")}
          style={{
            width: 44, height: 44, borderRadius: 14,
            backgroundColor: bg.card,
            alignItems: 'center', justifyContent: 'center',
            borderWidth: 1, borderColor: bg.border
          }}
        >
          <Ionicons name="stats-chart-outline" size={22} color={bg.text} />
        </TouchableOpacity>
      </View>
    </View>
  );
}
