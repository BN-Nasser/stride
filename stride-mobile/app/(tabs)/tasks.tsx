import React, { useState, useMemo } from "react";
import { View, Text, ScrollView, StyleSheet, SafeAreaView, TextInput, TouchableOpacity, Alert } from "react-native";
import { useRouter } from "expo-router";
import { useApp } from "../../context/StateContext";
import { TaskCard } from "../../components/TaskCard";
import { BottomSheet } from "../../components/BottomSheet";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { toggleSubDeep } from "../../utils/subtasks";

export default function TasksScreen() {
  const router = useRouter();
  const S = useApp();
  const { 
    tasks, setTasks, toggleTaskDone, setSidebarSelection, accent, bg, t, folders,
    addTask, deleteTask, updateTask, pinSidebarTask
  } = S;
  
  const [search, setSearch] = useState("");
  const [filterVisible, setFilterVisible] = useState(false);
  const [activeFilter, setActiveFilter] = useState("all");
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskFolder, setNewTaskFolder] = useState<string | null>(null);
  const [newTaskPriority, setNewTaskPriority] = useState("medium");
  const [sortBy, setSortBy] = useState("dueDate");

  const handleToggleSubtask = (taskId: string, subId: string) => {
    setTasks((prev: any[]) => (prev || []).map((t: any) => {
      if (t.id !== taskId) return t;
      return { ...t, subtasks: toggleSubDeep(t.subtasks || [], subId) };
    }));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handlePressTask = (id: string) => {
    router.push(`/task/${id}`);
  };

  const handleAddTask = () => {
    if (!newTaskTitle.trim()) return;
    addTask({
      title: newTaskTitle.trim(),
      folderId: newTaskFolder || S.ROOT_MY_LIFE_ID,
      priority: newTaskPriority,
      dueDate: new Date().toISOString().slice(0, 10),
    });
    setNewTaskTitle("");
    setNewTaskFolder(null);
    setNewTaskPriority("medium");
    setAddModalVisible(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleDeleteTask = (taskId: string) => {
    Alert.alert(
      t?.delete || "Delete Task",
      t?.deleteConfirm || "Are you sure?",
      [
        { text: t?.cancel || "Cancel", style: "cancel" },
        { 
          text: t?.delete || "Delete", 
          style: "destructive",
          onPress: () => {
            deleteTask(taskId);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          }
        }
      ]
    );
  };

  const handlePinTask = (taskId: string, isPinned: boolean) => {
    updateTask(taskId, { pinned: !isPinned });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const filteredTasks = useMemo(() => {
    let list = tasks || [];
    
    // Search
    if (search) {
      list = list.filter((tk: any) => tk.title.toLowerCase().includes(search.toLowerCase()));
    }

    // Folder
    if (activeFolderId) {
      list = list.filter((tk: any) => tk.folderId === activeFolderId);
    }

    // Smart Filters
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    
    if (activeFilter === "today") {
      list = list.filter((tk: any) => tk.dueDate === today);
    } else if (activeFilter === "week") {
      const nextWeek = new Date();
      nextWeek.setDate(now.getDate() + 7);
      const nextWeekStr = nextWeek.toISOString().slice(0, 10);
      list = list.filter((tk: any) => tk.dueDate >= today && tk.dueDate <= nextWeekStr);
    } else if (activeFilter === "overdue") {
      list = list.filter((tk: any) => !tk.done && tk.dueDate && tk.dueDate < today);
    } else if (activeFilter === "pinned") {
      list = list.filter((tk: any) => tk.pinned);
    } else if (activeFilter === "high") {
      list = list.filter((tk: any) => tk.priority === "high");
    }

    // Sort
    list = [...list].sort((a: any, b: any) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      if (sortBy === "dueDate") {
        return (a.dueDate || "9999").localeCompare(b.dueDate || "9999");
      } else if (sortBy === "priority") {
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        return (priorityOrder as any)[a.priority] - (priorityOrder as any)[b.priority];
      }
      return 0;
    });

    return list;
  }, [tasks, search, activeFilter, activeFolderId, sortBy]);

  const openTasks = filteredTasks.filter((t: any) => !t.done);
  const doneTasks = filteredTasks.filter((t: any) => t.done);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: bg.bg }]}>
      <View style={styles.header}>
          <View style={[styles.searchBar, { backgroundColor: bg.card, borderColor: bg.border }]}>
              <Ionicons name="search" size={18} color={bg.muted} />
              <TextInput 
                placeholder={t.taskSearch} 
                placeholderTextColor={bg.muted}
                value={search}
                onChangeText={setSearch}
                style={[styles.searchInput, { color: bg.text }]}
              />
          </View>
          <TouchableOpacity 
            onPress={() => setFilterVisible(true)}
            style={[styles.filterBtn, { backgroundColor: activeFilter !== "all" || activeFolderId ? accent + "22" : bg.card, borderColor: activeFilter !== "all" || activeFolderId ? accent : bg.border }]}
          >
            <Ionicons name="filter" size={20} color={activeFilter !== "all" || activeFolderId ? accent : bg.muted} />
          </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {openTasks.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { color: bg.text }]}>{t.open}</Text>
            {openTasks.map((task: any) => (
                <TaskCard 
                    key={task.id}
                    task={task}
                    onToggle={toggleTaskDone}
                    onPress={handlePressTask}
                    onToggleSubtask={handleToggleSubtask}
                    accent={accent}
                    theme={bg}
                />
            ))}
          </>
        )}

        {doneTasks.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { color: bg.text, marginTop: 24 }]}>{t.done}</Text>
            {doneTasks.map((task: any) => (
                <TaskCard 
                    key={task.id}
                    task={task}
                    onToggle={toggleTaskDone}
                    onPress={handlePressTask}
                    onToggleSubtask={handleToggleSubtask}
                    accent={accent}
                    theme={bg}
                />
            ))}
          </>
        )}

        {filteredTasks.length === 0 && (
          <View style={styles.empty}>
            <Ionicons name="document-text-outline" size={48} color={bg.muted + "44"} />
            <Text style={{ color: bg.muted, marginTop: 12 }}>{t.noTasksFound || "No tasks found"}</Text>
          </View>
        )}
      </ScrollView>

      <TouchableOpacity 
        style={[styles.fab, { backgroundColor: accent }]}
        onPress={() => setAddModalVisible(true)}
      >
        <Ionicons name="add" size={30} color="white" />
      </TouchableOpacity>

      {/* Add Task Modal */}
      <BottomSheet
        visible={addModalVisible}
        onClose={() => setAddModalVisible(false)}
        theme={bg}
        height={400}
      >
        <Text style={[styles.sheetTitle, { color: bg.text }]}>{t?.addTask || "Add Task"}</Text>
        
        <TextInput
          placeholder={t?.taskTitle || "Task title..."}
          placeholderTextColor={bg.muted}
          value={newTaskTitle}
          onChangeText={setNewTaskTitle}
          style={{
            backgroundColor: bg.card,
            borderRadius: 12,
            padding: 14,
            color: bg.text,
            fontSize: 15,
            borderWidth: 1,
            borderColor: accent + '44',
            marginBottom: 16
          }}
          autoFocus
        />

        <Text style={{ color: bg.muted, fontSize: 12, marginBottom: 8 }}>{t?.taskFolder || "Folder"}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {folders?.map((f: any) => (
              <TouchableOpacity
                key={f.id}
                onPress={() => setNewTaskFolder(f.id)}
                style={{
                  paddingHorizontal: 12, paddingVertical: 8,
                  borderRadius: 10,
                  backgroundColor: newTaskFolder === f.id ? accent + '22' : bg.card,
                  borderWidth: 1,
                  borderColor: newTaskFolder === f.id ? accent : bg.border
                }}
              >
                <Text style={{ color: newTaskFolder === f.id ? accent : bg.text, fontSize: 13 }}>
                  {f.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <Text style={{ color: bg.muted, fontSize: 12, marginBottom: 8 }}>{t?.taskPriority || "Priority"}</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 20 }}>
          {['low', 'medium', 'high'].map((p) => (
            <TouchableOpacity
              key={p}
              onPress={() => setNewTaskPriority(p)}
              style={{
                flex: 1, paddingVertical: 10,
                borderRadius: 10,
                backgroundColor: newTaskPriority === p ? accent + '22' : bg.card,
                borderWidth: 1,
                borderColor: newTaskPriority === p ? accent : bg.border,
                alignItems: 'center'
              }}
            >
              <Text style={{ 
                color: newTaskPriority === p ? accent : bg.text,
                fontWeight: '600',
                textTransform: 'capitalize'
              }}>
                {p}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          onPress={handleAddTask}
          disabled={!newTaskTitle.trim()}
          style={{
            backgroundColor: accent,
            padding: 14,
            borderRadius: 12,
            alignItems: 'center',
            opacity: newTaskTitle.trim() ? 1 : 0.5
          }}
        >
          <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>
            {t?.save || "Add Task"}
          </Text>
        </TouchableOpacity>
      </BottomSheet>

      <BottomSheet 
        visible={filterVisible} 
        onClose={() => setFilterVisible(false)} 
        theme={bg}
        height={500}
      >
        <Text style={[styles.sheetTitle, { color: bg.text }]}>{t.filters || "Filters"}</Text>
        
        <View style={styles.filterGrid}>
          {[
            { id: "all", label: "All", icon: "list" },
            { id: "today", label: "Today", icon: "today" },
            { id: "week", label: "Next 7 Days", icon: "calendar" },
            { id: "overdue", label: "Overdue", icon: "alert-circle" },
            { id: "pinned", label: "Pinned", icon: "pin" },
          ].map(f => (
            <TouchableOpacity 
              key={f.id}
              onPress={() => { setActiveFilter(f.id); setFilterVisible(false); setActiveFolderId(null); }}
              style={[styles.filterItem, { backgroundColor: activeFilter === f.id ? accent + "22" : bg.card, borderColor: activeFilter === f.id ? accent : bg.border }]}
            >
              <Ionicons name={f.icon as any} size={18} color={activeFilter === f.id ? accent : bg.muted} />
              <Text style={[styles.filterLabel, { color: activeFilter === f.id ? accent : bg.text }]}>{f.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.sheetTitle, { color: bg.text, marginTop: 20 }]}>{t.folders || "Folders"}</Text>
        <ScrollView style={{ maxHeight: 200 }}>
          {folders?.map((f: any) => (
            <TouchableOpacity 
              key={f.id}
              onPress={() => { setActiveFolderId(f.id); setActiveFilter("all"); setFilterVisible(false); }}
              style={[styles.folderItem, { backgroundColor: activeFolderId === f.id ? accent + "22" : "transparent" }]}
            >
              <Ionicons name="folder" size={18} color={f.color || accent} />
              <Text style={[styles.folderLabel, { color: bg.text }]}>{f.name}</Text>
              {activeFolderId === f.id && <Ionicons name="checkmark" size={18} color={accent} />}
            </TouchableOpacity>
          ))}
        </ScrollView>
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingBottom: 10,
    flexDirection: "row",
    gap: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
  },
  filterBtn: {
    width: 48,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 15,
  },
  scrollContent: {
    padding: 20,
    paddingTop: 10,
    paddingBottom: 100,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "bold",
    marginBottom: 12,
    letterSpacing: 1,
    textTransform: "uppercase",
    opacity: 0.5,
  },
  empty: {
    padding: 60,
    alignItems: "center",
    opacity: 0.5,
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 16,
  },
  filterGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  filterItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  folderItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  folderLabel: {
    flex: 1,
    fontSize: 15,
  },
});
