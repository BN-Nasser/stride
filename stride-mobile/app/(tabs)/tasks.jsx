import React, { useState, useMemo } from "react";
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert } from "react-native";
import { useStorage } from "../../src/hooks/useStorage";
import { 
  Folder, ChevronRight, ChevronDown, Plus, Trash2, 
  Lock, Unlock, ArrowUp, ArrowDown, Palette, 
  Search, Filter, Circle, CheckCircle2, LayoutList,
  CalendarDays, Flag, Hash, Clock
} from "lucide-react-native";
import Animated, { FadeInUp, FadeInRight, Layout, FadeInDown } from "react-native-reanimated";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ACCENTS } from "../../src/config/appData";

export default function TasksScreen() {
  const { folderId } = useLocalSearchParams();
  const router = useRouter();
  const [tasks, setTasks, loaded] = useStorage("mlpv4_tasks", []);
  const [folders] = useStorage("mlpv4_folders", []);
  const [search, setSearch] = useState("");
  const [showColorPicker, setShowColorPicker] = useState(null);

  const stats = useMemo(() => {
    const list = folderId ? tasks.filter(t => t.folderId === folderId) : tasks;
    const total = list.length;
    const done = list.filter(t => t.done).length;
    return {
      total,
      done,
      percent: total ? Math.round((done / total) * 100) : 0
    };
  }, [tasks, folderId]);

  // فلترة المهام لعرض المهام غير المكتملة فقط (ليست done وليست locked)
  const filteredTasks = useMemo(() => {
    let result = [...tasks];
    if (folderId) {
      result = result.filter(t => t.folderId === folderId);
    }
    // فقط المهام غير المكتملة وغير المغلقة
    result = result.filter(t => !t.done && !t.locked);
    if (search) {
      result = result.filter(t => t.title.toLowerCase().includes(search.toLowerCase()));
    }
    return result.sort((a, b) => (a.order || 0) - (b.order || 0));
  }, [tasks, folderId, search]);

  const toggleTask = (id) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, done: !t.done, updatedAt: new Date().toISOString() } : t));
  };

  const toggleTaskLock = (id) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, locked: !t.locked } : t));
  };

  const updateTaskColor = (id, color) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, color } : t));
    setShowColorPicker(null);
  };

  const reorderTask = (id, direction) => {
    setTasks(prev => {
      const fnd = prev.find(t => t.id === id);
      if (!fnd) return prev;
      const currentFolderId = fnd.folderId || null;
      const sibs = prev.filter(t => t.folderId === currentFolderId).sort((a, b) => (a.order || 0) - (b.order || 0));
      const idx = sibs.findIndex(t => t.id === id);
      if (direction === 'up' && idx > 0) {
        const targetId = sibs[idx - 1].id;
        return prev.map(t => {
          if (t.id === id) return { ...t, order: idx - 1 };
          if (t.id === targetId) return { ...t, order: idx };
          return t;
        });
      }
      if (direction === 'down' && idx < sibs.length - 1) {
        const targetId = sibs[idx + 1].id;
        return prev.map(t => {
          if (t.id === id) return { ...t, order: idx + 1 };
          if (t.id === targetId) return { ...t, order: idx };
          return t;
        });
      }
      return prev;
    });
  };

  const deleteTask = (id) => {
    Alert.alert("Delete Task", "Are you sure?", [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => setTasks(prev => prev.filter(t => t.id !== id)) }
    ]);
  };

  const addTask = () => {
    const newTask = {
      id: Date.now().toString(),
      title: "New Task",
      done: false,
      folderId: folderId || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      order: tasks.filter(t => t.folderId === (folderId || null)).length,
      locked: false,
      color: "#3b82f6",
      children: []
    };
    setTasks(prev => [...prev, newTask]);
  };

  return (
    <View className="flex-1 bg-background pt-14">
      <View className="px-4 mb-6">
        <View className="flex-row justify-between items-center mb-4">
          <View>
            <Text className="text-gray-500 text-xs font-bold uppercase tracking-widest">Workspace</Text>
            <Text className="text-white text-3xl font-black">Tasks</Text>
          </View>
          <View className="bg-white/5 px-4 py-2 rounded-2xl border border-white/10">
            <Text className="text-primary text-xl font-black">{stats.percent}%</Text>
          </View>
        </View>

        <View className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden mb-6">
           <Animated.View 
            className="h-full bg-primary" 
            style={{ width: `${stats.percent}%` }}
           />
        </View>

        <View className="flex-row items-center bg-white/5 border border-white/10 rounded-2xl px-4 py-3">
          <Search size={18} color="#475569" />
          <TextInput 
            className="flex-1 ml-3 text-white text-sm"
            placeholder="Search tasks..."
            placeholderTextColor="#475569"
            value={search}
            onChangeText={setSearch}
          />
          <Filter size={18} color="#475569" />
        </View>
      </View>

      <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        {filteredTasks.map((task, index) => {
          const isPickingColor = showColorPicker === task.id;
          
          return (
            <Animated.View 
              key={task.id} 
              entering={FadeInUp.delay(index * 50)}
              className="mb-4"
              style={{ shadowColor: task.color || '#3b82f6', shadowOpacity: 0.15, shadowRadius: 8, elevation: 3 }}
            >
              <View className="bg-white/10 border border-white/15 rounded-3xl overflow-hidden">
                <View 
                  className="flex-row items-center p-4"
                  style={{ borderLeftWidth: 4, borderLeftColor: task.color || "#3b82f6", backgroundColor: (task.color || "#3b82f6") + '08' }}
                >
                  <TouchableOpacity onPress={() => toggleTask(task.id)} className="mr-3">
                    {task.done ? (
                      <CheckCircle2 size={26} color={task.color || "#3b82f6"} />
                    ) : (
                      <Circle size={26} color={task.color || "#64748b"} />
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity 
                    onPress={() => router.push({ pathname: "/task-detail", params: { id: task.id } })}
                    className="flex-1"
                  >
                    <View className="flex-row items-center">
                      {task.priority && task.priority !== 'none' && (
                        <View className={`mr-2 px-1.5 py-1 rounded-lg flex-row items-center ${task.priority === 'high' ? 'bg-red-500/10 border border-red-500/20' : task.priority === 'medium' ? 'bg-orange-500/10 border border-orange-500/20' : 'bg-blue-500/10 border border-blue-500/20'}`}>
                           <Flag size={10} color={task.priority === 'high' ? '#ef4444' : task.priority === 'medium' ? '#f59e0b' : '#3b82f6'} fill={task.priority === 'high' ? '#ef4444' : task.priority === 'medium' ? '#f59e0b' : '#3b82f6'} />
                           <Text className={`text-[8px] font-black uppercase ml-1 ${task.priority === 'high' ? 'text-red-500' : task.priority === 'medium' ? 'text-orange-500' : 'text-blue-500'}`}>
                             {task.priority}
                           </Text>
                        </View>
                      )}
                      <Text className={`text-white font-bold text-base mr-2 ${task.done ? 'line-through opacity-50' : ''}`} style={{ letterSpacing: 0.2 }}>
                        {task.title}
                      </Text>
                      {task.locked && <Lock size={12} color="#ef4444" />}
                    </View>
                    
                    <View className="flex-row items-center mt-1">
                      <Text className="text-gray-400 text-[10px] uppercase font-bold mr-3">
                        {task.folderId ? (folders.find(f => f.id === task.folderId)?.name || "Project") : "Quick Task"}
                      </Text>
                      {task.dueDate && (
                        <View className="flex-row items-center bg-white/10 px-2 py-0.5 rounded-full border border-white/10">
                          <CalendarDays size={10} color="#64748b" />
                          <Text className="text-gray-400 text-[9px] ml-1 font-bold">
                            {task.dueDate === new Date().toISOString().split('T')[0] ? "Today" : task.dueDate}
                            {task.dueTime ? ` @ ${task.dueTime}` : ""}
                          </Text>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>

                  <View className="flex-row items-center">
                    <TouchableOpacity onPress={() => setShowColorPicker(isPickingColor ? null : task.id)} className="p-1">
                      <Palette size={16} color={task.color || "#475569"} />
                    </TouchableOpacity>
                    
                    <TouchableOpacity onPress={() => reorderTask(task.id, 'up')} className="p-1">
                      <ArrowUp size={16} color="#475569" />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => reorderTask(task.id, 'down')} className="p-1">
                      <ArrowDown size={16} color="#475569" />
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => toggleTaskLock(task.id)} className="p-1">
                      {task.locked ? <Lock size={16} color="#ef4444" /> : <Unlock size={16} color="#475569" />}
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => deleteTask(task.id)} className="p-1 ml-1">
                      <Trash2 size={16} color="#ef4444" opacity={0.6} />
                    </TouchableOpacity>
                  </View>
                </View>

                {isPickingColor && (
                  <Animated.View entering={FadeInDown} className="p-3 bg-white/5 border-t border-white/5 flex-row justify-between">
                    {ACCENTS.map(acc => (
                      <TouchableOpacity 
                        key={acc.id} 
                        onPress={() => updateTaskColor(task.id, acc.color)}
                        className={`w-6 h-6 rounded-full border ${task.color === acc.color ? 'border-white' : 'border-transparent'}`}
                        style={{ backgroundColor: acc.color }}
                      />
                    ))}
                  </Animated.View>
                )}
              </View>
            </Animated.View>
          );
        })}
        {filteredTasks.length === 0 && (
          <View className="items-center justify-center py-20">
             <Text className="text-gray-600">No tasks found</Text>
          </View>
        )}
      </ScrollView>

      <TouchableOpacity 
        className="absolute bottom-6 right-6 w-16 h-16 bg-primary rounded-full items-center justify-center shadow-lg shadow-primary/50"
        onPress={addTask}
      >
        <Plus size={32} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}
