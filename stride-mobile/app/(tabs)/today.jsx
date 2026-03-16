import React, { useMemo, useState, useRef, useCallback } from "react";
import { View, Text, ScrollView, TouchableOpacity, TextInput, Dimensions } from "react-native";
import { useStorage } from "../../src/hooks/useStorage";
import { HABITS_BASE, COURSES_BASE, TODAY, ACCENTS } from "../../src/config/appData";
import { 
  Sun, Circle, CheckCircle2, Plus, Clock, Zap, ChevronRight, 
  BookOpen, CalendarDays, Flag, Lock, CheckCircle
} from "lucide-react-native";
import Animated, { FadeInUp, FadeInRight, FadeInDown } from "react-native-reanimated";
import { useRouter } from "expo-router";

const SCREEN_WIDTH = Dimensions.get("window").width;

// Helper: generate day strip around today
const buildDayStrip = () => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = [];
  for (let i = -7; i <= 14; i++) {
    const d = new Date(todayStart);
    d.setDate(d.getDate() + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const weekday = d.toLocaleDateString("en-US", { weekday: "short" });
    let label = weekday;
    if (i === -1) label = "Yesterday";
    if (i === 0) label = "Today";
    if (i === 1) label = "Tomorrow";
    days.push({ iso, day: d.getDate(), label, isToday: i === 0 });
  }
  return days;
};

const getLocalDate = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export default function TodayScreen() {
  const [tasks, setTasks] = useStorage("mlpv4_tasks", []);
  const [folders] = useStorage("mlpv4_folders", []);
  const [habitDefs] = useStorage("mlpv5_habit_defs", HABITS_BASE);
  const [habits, setHabits] = useStorage("mlpv4_hab", {});
  const [courseDefs] = useStorage("mlpv5_course_defs", COURSES_BASE);
  const [progress] = useStorage("mlpv4_prog", {});
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [selectedDate, setSelectedDate] = useState(getLocalDate);
  const [sectionsOpen, setSectionsOpen] = useState({ tasks: true, habits: true, steps: true, courses: true });
  const router = useRouter();
  const scrollRef = useRef(null);

  const today = getLocalDate();
  const dayStrip = useMemo(() => buildDayStrip(), []);

  // Get month label for the selected date
  const monthLabel = useMemo(() => {
    const d = new Date(`${selectedDate}T00:00:00`);
    return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  }, [selectedDate]);

  // Tasks: NOT locked, NOT done, for the selected date
  const todayPendingTasks = useMemo(() => {
    return (tasks || [])
      .filter(t => !t.done && !t.locked && t.dueDate === selectedDate)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [tasks, selectedDate]);

  // Completed tasks for the selected date
  const todayCompletedTasks = useMemo(() => {
    return (tasks || [])
      .filter(t => t.done && t.dueDate === selectedDate)
      .sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));
  }, [tasks, selectedDate]);

  // Tasks with subtasks for "Task Steps" section
  const todaySubtaskTasks = useMemo(() => {
    return (tasks || [])
      .filter(t => !t.done && !t.locked && t.dueDate === selectedDate && (t.subtasks || []).length > 0);
  }, [tasks, selectedDate]);

  // Active (unlocked) courses
  const activeCourses = useMemo(() => {
    return (courseDefs || []).filter(c => !c.locked);
  }, [courseDefs]);

  // Habits
  const dayHabits = habits[selectedDate] || {};
  const habDone = useMemo(() => {
    return (habitDefs || []).filter(h => dayHabits[h.id]).length;
  }, [habitDefs, dayHabits]);

  const toggleHabit = (id) => {
    setHabits(prev => {
      const dayMap = { ...(prev[selectedDate] || {}) };
      dayMap[id] = !dayMap[id];
      return { ...prev, [selectedDate]: dayMap };
    });
  };

  const toggleTask = (id) => {
    setTasks(prev => prev.map(t => t.id === id ? { 
      ...t, 
      done: !t.done, 
      completedOn: !t.done ? today : null,
      completedAt: !t.done ? Date.now() : null,
      updatedAt: new Date().toISOString() 
    } : t));
  };

  const addTask = () => {
    if (!newTaskTitle.trim()) return;
    const newTask = {
      id: `task_${Date.now()}`,
      title: newTaskTitle.trim(),
      done: false,
      locked: false,
      dueDate: selectedDate,
      order: tasks.length,
      createdAt: new Date().toISOString(),
      color: "#3b82f6"
    };
    setTasks(prev => [...prev, newTask]);
    setNewTaskTitle("");
  };

  const toggleSection = (key) => {
    setSectionsOpen(p => ({ ...p, [key]: !p[key] }));
  };

  const getSubtaskProgress = (subtasks) => {
    if (!subtasks || !subtasks.length) return { done: 0, total: 0, pct: 0 };
    const total = subtasks.length;
    const done = subtasks.filter(s => s.done).length;
    return { done, total, pct: Math.round((done / total) * 100) };
  };

  const getCourseProgress = (course) => {
    const done = progress[course.id] || 0;
    const total = (course.sessions || []).length;
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  };

  return (
    <View className="flex-1 bg-background px-4 pt-14">
      {/* HEADER */}
      <Animated.View entering={FadeInUp} className="mb-4">
        <View className="flex-row justify-between items-center">
          <View>
            <Text className="text-gray-500 text-xs font-bold uppercase tracking-widest">Focus</Text>
            <View className="flex-row items-center" style={{ gap: 8 }}>
              <Text className="text-white text-3xl font-black">Today</Text>
              <View className="bg-primary/15 border border-primary/30 px-3 py-1 rounded-full">
                <Text className="text-primary text-xs font-bold">My Life</Text>
              </View>
            </View>
          </View>
          <View className="flex-row items-center" style={{ gap: 8 }}>
            <View className="bg-white/5 px-3 py-1.5 rounded-2xl border border-white/10">
              <Text className="text-primary text-sm font-bold">{todayPendingTasks.length} open</Text>
            </View>
            <View className="bg-white/5 px-3 py-1.5 rounded-2xl border border-white/10">
              <Text className="text-green-500 text-sm font-bold">{todayCompletedTasks.length} done</Text>
            </View>
          </View>
        </View>
      </Animated.View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        {/* TIMELINE SECTION */}
        <Animated.View entering={FadeInUp.delay(50)} className="bg-white/5 border border-white/10 rounded-3xl p-4 mb-3">
          {/* Month + Today button */}
          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-primary text-sm font-bold">{monthLabel}</Text>
            <TouchableOpacity 
              onPress={() => setSelectedDate(today)} 
              className="bg-primary/15 border border-primary/30 px-4 py-1.5 rounded-full"
            >
              <Text className="text-primary text-xs font-bold">Today</Text>
            </TouchableOpacity>
          </View>

          {/* DAY STRIP */}
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            ref={scrollRef}
            contentContainerStyle={{ paddingHorizontal: 4 }}
            onLayout={() => {
              // Auto-scroll to today (index 7)
              setTimeout(() => scrollRef.current?.scrollTo({ x: 7 * 78 - SCREEN_WIDTH / 2 + 39, animated: false }), 100);
            }}
          >
            {dayStrip.map((d) => {
              const isSelected = selectedDate === d.iso;
              return (
                <TouchableOpacity
                  key={d.iso}
                  onPress={() => setSelectedDate(d.iso)}
                  style={{
                    minWidth: 70,
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    borderRadius: 14,
                    marginRight: 8,
                    alignItems: "center",
                    backgroundColor: isSelected ? "#3b82f622" : "rgba(255,255,255,0.03)",
                    borderWidth: 1,
                    borderColor: isSelected ? "#3b82f6" : "rgba(255,255,255,0.08)",
                  }}
                >
                  <Text style={{ 
                    fontSize: 12, 
                    fontWeight: "700", 
                    color: isSelected ? "#3b82f6" : "#64748b",
                    marginBottom: 2,
                  }}>
                    {d.label}
                  </Text>
                  <Text style={{ 
                    fontSize: 20, 
                    fontWeight: "800", 
                    color: isSelected ? "#3b82f6" : "#fff",
                  }}>
                    {d.day}
                  </Text>
                  {!isSelected && d.isToday && (
                    <View style={{ 
                      width: 6, height: 6, borderRadius: 3, 
                      backgroundColor: "#3b82f6", marginTop: 4, opacity: 0.85 
                    }} />
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* TASK LIST */}
          <View style={{ marginTop: 12 }}>
            {todayPendingTasks.length === 0 && todayCompletedTasks.length === 0 && (
              <View className="items-center py-6">
                <Text className="text-gray-500 text-sm">No tasks for selected day</Text>
              </View>
            )}

            {todayPendingTasks.map((task, index) => {
              const folder = (folders || []).find(f => f.id === task.folderId);
              return (
                <Animated.View 
                  key={task.id} 
                  entering={FadeInRight.delay(index * 60)}
                  style={{ marginBottom: 8 }}
                >
                  <TouchableOpacity
                    onPress={() => router.push({ pathname: "/task-detail", params: { id: task.id } })}
                    activeOpacity={0.7}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      padding: 12,
                      backgroundColor: "rgba(255,255,255,0.04)",
                      borderWidth: 1,
                      borderColor: "rgba(255,255,255,0.08)",
                      borderRadius: 14,
                      borderLeftWidth: 3,
                      borderLeftColor: task.color || "#3b82f6",
                    }}
                  >
                    {/* Checkbox */}
                    <TouchableOpacity onPress={() => toggleTask(task.id)} style={{ marginRight: 10 }}>
                      <Circle size={24} color={task.color || "#64748b"} />
                    </TouchableOpacity>

                    {/* Task info */}
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                        {task.priority && task.priority !== "none" && (
                          <View style={{
                            paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6,
                            backgroundColor: task.priority === "high" ? "#ef444415" : task.priority === "medium" ? "#f59e0b15" : "#3b82f615",
                            borderWidth: 1,
                            borderColor: task.priority === "high" ? "#ef444430" : task.priority === "medium" ? "#f59e0b30" : "#3b82f630",
                          }}>
                            <Text style={{ 
                              fontSize: 9, fontWeight: "800", textTransform: "uppercase",
                              color: task.priority === "high" ? "#ef4444" : task.priority === "medium" ? "#f59e0b" : "#3b82f6",
                            }}>
                              {task.priority}
                            </Text>
                          </View>
                        )}
                        <Text style={{ fontSize: 15, fontWeight: "700", color: "#fff" }} numberOfLines={1}>
                          {task.title}
                        </Text>
                      </View>
                      <View style={{ flexDirection: "row", alignItems: "center", marginTop: 3, gap: 6 }}>
                        <Text style={{ fontSize: 11, color: "#64748b", fontWeight: "700", textTransform: "uppercase" }}>
                          {folder?.name || "Quick Task"}
                        </Text>
                        {task.dueTime && (
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: "rgba(255,255,255,0.06)", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 }}>
                            <Clock size={10} color="#64748b" />
                            <Text style={{ fontSize: 10, color: "#64748b", fontWeight: "600" }}>
                              {task.dueTime}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>

                    <ChevronRight size={16} color="#334155" />
                  </TouchableOpacity>
                </Animated.View>
              );
            })}

            {/* Completed tasks */}
            {todayCompletedTasks.length > 0 && (
              <View style={{ marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.06)" }}>
                <Text style={{ fontSize: 13, fontWeight: "700", color: "#64748b", marginBottom: 8 }}>
                  Completed ({todayCompletedTasks.length})
                </Text>
                {todayCompletedTasks.map((task) => (
                  <View key={`done_${task.id}`} style={{
                    flexDirection: "row", alignItems: "center", padding: 10,
                    backgroundColor: "rgba(255,255,255,0.02)", borderRadius: 12,
                    marginBottom: 4, opacity: 0.6,
                  }}>
                    <TouchableOpacity onPress={() => toggleTask(task.id)} style={{ marginRight: 10 }}>
                      <CheckCircle2 size={22} color="#10b981" />
                    </TouchableOpacity>
                    <Text style={{ fontSize: 14, color: "#94a3b8", textDecorationLine: "line-through", fontWeight: "600" }} numberOfLines={1}>
                      {task.title}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </Animated.View>

        {/* TODAY'S HABITS */}
        <Animated.View entering={FadeInUp.delay(100)} className="bg-white/5 border border-white/10 rounded-3xl p-4 mb-3">
          <TouchableOpacity onPress={() => toggleSection("habits")} className="flex-row justify-between items-center mb-3">
            <View className="flex-row items-center" style={{ gap: 7 }}>
              <CheckCircle size={18} color="#10b981" />
              <Text className="text-white text-base font-bold">Today's Habits</Text>
            </View>
            <Text style={{ fontSize: 14, fontWeight: "700", color: habDone === (habitDefs || []).length ? "#10b981" : "#64748b" }}>
              {habDone}/{(habitDefs || []).length} {sectionsOpen.habits ? "▴" : "▾"}
            </Text>
          </TouchableOpacity>

          {sectionsOpen.habits && (
            <>
              {/* Progress bar */}
              <View style={{ height: 5, backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden", marginBottom: 12 }}>
                <View style={{ 
                  height: "100%", 
                  width: `${Math.round(habDone / Math.max((habitDefs || []).length, 1) * 100)}%`, 
                  borderRadius: 99,
                  backgroundColor: "#10b981",
                }} />
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {(habitDefs || []).map((habit) => {
                  const isDone = !!dayHabits[habit.id];
                  return (
                    <TouchableOpacity
                      key={habit.id}
                      onPress={() => toggleHabit(habit.id)}
                      style={{
                        paddingHorizontal: 14,
                        paddingVertical: 10,
                        borderRadius: 16,
                        marginRight: 8,
                        borderWidth: 1,
                        backgroundColor: isDone ? "#10b98118" : "rgba(255,255,255,0.03)",
                        borderColor: isDone ? "#10b98140" : "rgba(255,255,255,0.08)",
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <Text style={{ fontSize: 16 }}>{habit.icon || "🎯"}</Text>
                      <Text style={{ 
                        fontSize: 13, fontWeight: "700",
                        color: isDone ? "#10b981" : "#94a3b8",
                      }}>
                        {habit.nameEn}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </>
          )}
        </Animated.View>

        {/* TASK STEPS (Subtasks) */}
        <Animated.View entering={FadeInUp.delay(150)} className="bg-white/5 border border-white/10 rounded-3xl p-4 mb-3">
          <TouchableOpacity onPress={() => toggleSection("steps")} className="flex-row justify-between items-center mb-2">
            <View className="flex-row items-center" style={{ gap: 7 }}>
              <CheckCircle size={18} color="#3b82f6" />
              <Text className="text-white text-base font-bold">Task Steps</Text>
            </View>
            <Text style={{ fontSize: 14, color: "#64748b" }}>{sectionsOpen.steps ? "▴" : "▾"}</Text>
          </TouchableOpacity>

          {sectionsOpen.steps && (
            <>
              {todaySubtaskTasks.length === 0 ? (
                <View className="bg-white/3 rounded-2xl p-4 items-center border border-white/5 border-dashed">
                  <Text className="text-gray-600 text-sm">No subtask tasks scheduled for this day</Text>
                </View>
              ) : (
                todaySubtaskTasks.map((task) => {
                  const sp = getSubtaskProgress(task.subtasks);
                  const folder = (folders || []).find(f => f.id === task.folderId);
                  return (
                    <TouchableOpacity 
                      key={`step_${task.id}`}
                      onPress={() => router.push({ pathname: "/task-detail", params: { id: task.id } })}
                      style={{
                        backgroundColor: "rgba(255,255,255,0.04)",
                        borderWidth: 1,
                        borderColor: "rgba(255,255,255,0.08)",
                        borderRadius: 14,
                        padding: 12,
                        marginBottom: 8,
                      }}
                    >
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8 }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontWeight: "700", fontSize: 15, color: "#fff" }}>{task.title}</Text>
                          <Text style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{folder?.name || "Inbox"} • {task.dueDate || "-"}</Text>
                        </View>
                        <Text style={{ fontSize: 16, fontWeight: "800", color: "#3b82f6" }}>{sp.pct}%</Text>
                      </View>
                      <View style={{ height: 4, backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden" }}>
                        <View style={{ height: "100%", width: `${sp.pct}%`, backgroundColor: "#3b82f6", borderRadius: 99 }} />
                      </View>
                      <Text style={{ fontSize: 11, color: "#64748b", marginTop: 6 }}>
                        Subtasks {sp.done}/{sp.total}
                      </Text>
                    </TouchableOpacity>
                  );
                })
              )}
            </>
          )}
        </Animated.View>

        {/* ACTIVE COURSES */}
        {activeCourses.length > 0 && (
          <Animated.View entering={FadeInUp.delay(200)} className="bg-white/5 border border-white/10 rounded-3xl p-4 mb-3">
            <TouchableOpacity onPress={() => toggleSection("courses")} className="flex-row justify-between items-center mb-3">
              <View className="flex-row items-center" style={{ gap: 7 }}>
                <BookOpen size={18} color="#3b82f6" />
                <Text className="text-white text-base font-bold">Active Courses</Text>
              </View>
              <Text style={{ fontSize: 14, color: "#64748b" }}>
                {activeCourses.length} {sectionsOpen.courses ? "▴" : "▾"}
              </Text>
            </TouchableOpacity>

            {sectionsOpen.courses && activeCourses.map((course) => {
              const cp = getCourseProgress(course);
              return (
                <TouchableOpacity
                  key={course.id}
                  onPress={() => router.push({ pathname: "/course-detail", params: { id: course.id } })}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    padding: 12,
                    backgroundColor: "rgba(255,255,255,0.04)",
                    borderWidth: 1,
                    borderColor: "rgba(255,255,255,0.08)",
                    borderRadius: 14,
                    marginBottom: 6,
                  }}
                >
                  <View style={{ 
                    width: 36, height: 36, borderRadius: 10, 
                    backgroundColor: (course.color || "#3b82f6") + "20",
                    alignItems: "center", justifyContent: "center", marginRight: 12,
                  }}>
                    <BookOpen size={18} color={course.color || "#3b82f6"} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: "700", fontSize: 14, color: "#fff" }}>{course.name}</Text>
                    <View style={{ height: 3, backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden", marginTop: 5 }}>
                      <View style={{ height: "100%", width: `${cp.pct}%`, backgroundColor: course.color || "#3b82f6", borderRadius: 99 }} />
                    </View>
                  </View>
                  <View style={{ alignItems: "flex-end", marginLeft: 10 }}>
                    <Text style={{ fontSize: 16, fontWeight: "800", color: course.color || "#3b82f6" }}>{cp.pct}%</Text>
                    <Text style={{ fontSize: 11, color: "#64748b" }}>{cp.done}/{cp.total}</Text>
                  </View>
                  <View style={{ marginLeft: 6 }}>
                    <TouchableOpacity style={{ padding: 2 }}>
                      <Text style={{ fontSize: 16 }}>⋮</Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              );
            })}
          </Animated.View>
        )}
      </ScrollView>

      {/* Quick add task input */}
      <View style={{
        position: "absolute", bottom: 90, left: 16, right: 16,
        flexDirection: "row", alignItems: "center",
        backgroundColor: "rgba(15,15,20,0.95)",
        borderWidth: 1, borderColor: "rgba(255,255,255,0.1)",
        borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10,
      }}>
        <Sun size={18} color="#3b82f6" />
        <TextInput
          style={{ flex: 1, marginLeft: 10, color: "#fff", fontSize: 14 }}
          placeholder="Quick add task for today..."
          placeholderTextColor="#475569"
          value={newTaskTitle}
          onChangeText={setNewTaskTitle}
          onSubmitEditing={addTask}
        />
        {newTaskTitle.trim() ? (
          <TouchableOpacity onPress={addTask}>
            <Plus size={22} color="#3b82f6" />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}
