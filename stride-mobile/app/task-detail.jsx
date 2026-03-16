import React, { useState, useMemo } from "react";
import { View, Text, ScrollView, TouchableOpacity, TextInput } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useStorage } from "../src/hooks/useStorage";
import { ArrowLeft, CheckCircle2, Circle, Plus, Trash2, ChevronDown, ChevronRight, Lock, Unlock, Flag, CalendarDays, Clock, Pencil } from "lucide-react-native";
import Animated, { FadeInUp, SlideInRight } from "react-native-reanimated";

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams();
  const [tasks, setTasks] = useStorage("mlpv4_tasks", []);
  const router = useRouter();

  const task = useMemo(() => tasks.find(t => t.id === id), [tasks, id]);
  
  if (!task) return null;

  const toggleSubtask = (title) => {
    setTasks(prev => prev.map(t => {
      if (t.id !== id) return t;
      const newChildren = t.children?.map(sub => {
          if (sub.title === title) return { ...sub, done: !sub.done };
          return sub;
      });
      return { ...t, children: newChildren };
    }));
  };

  const deleteTask = () => {
    setTasks(prev => prev.filter(t => t.id !== id));
    router.back();
  };

  return (
    <View className="flex-1 bg-background pt-14">
      <View className="flex-row items-center px-4 mb-6">
        <TouchableOpacity onPress={() => router.back()} className="p-2 -ml-2">
          <ArrowLeft size={24} color="#fff" />
        </TouchableOpacity>
        <Text className="text-white text-xl font-bold ml-2">Task Details</Text>
      </View>

      <ScrollView className="px-6" showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInUp}>
          <View className="flex-row items-center justify-between mb-1">
            <Text className="text-gray-500 text-xs font-bold uppercase tracking-widest">Title</Text>
            <Pencil size={12} color="#475569" />
          </View>
          <TextInput 
            className="text-white text-3xl font-black mb-6"
            value={task.title}
            placeholder="Task Title"
            placeholderTextColor="#1e293b"
            onChangeText={(text) => {
              setTasks(prev => prev.map(t => t.id === id ? { ...t, title: text, updatedAt: new Date().toISOString() } : t));
            }}
            multiline
          />

          <Text className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-3">Priority</Text>
          <View className="flex-row gap-2 mb-6">
            {['high', 'medium', 'low', 'none'].map((p) => (
              <TouchableOpacity
                key={p}
                onPress={() => setTasks(prev => prev.map(t => t.id === id ? { ...t, priority: p } : t))}
                className={`flex-1 py-3 rounded-2xl border items-center justify-center ${task.priority === p ? 'bg-primary/20 border-primary' : 'bg-white/5 border-white/10'}`}
              >
                <Flag size={16} color={p === 'high' ? '#ef4444' : p === 'medium' ? '#f59e0b' : p === 'low' ? '#3b82f6' : '#64748b'} fill={task.priority === p ? (p === 'high' ? '#ef4444' : p === 'medium' ? '#f59e0b' : p === 'low' ? '#3b82f6' : '#64748b') : 'none'} />
                <Text className={`text-[10px] font-bold mt-1 uppercase ${task.priority === p ? 'text-white' : 'text-gray-500'}`}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View className="flex-row gap-3 mb-6">
            <View className="flex-1">
              <Text className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-2">Due Date</Text>
              <View className="bg-white/5 border border-white/10 rounded-2xl px-4 py-3 flex-row items-center">
                <CalendarDays size={18} color="#64748b" />
                <TextInput 
                  className="flex-1 ml-3 text-white text-sm"
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#475569"
                  value={task.dueDate}
                  onChangeText={(val) => setTasks(prev => prev.map(t => t.id === id ? { ...t, dueDate: val } : t))}
                />
              </View>
            </View>
            <View className="w-1/3">
              <Text className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-2">Time</Text>
              <View className="bg-white/5 border border-white/10 rounded-2xl px-4 py-3 flex-row items-center">
                <TextInput 
                  className="flex-1 text-white text-sm text-center"
                  placeholder="HH:MM"
                  placeholderTextColor="#475569"
                  value={task.dueTime}
                  onChangeText={(val) => setTasks(prev => prev.map(t => t.id === id ? { ...t, dueTime: val } : t))}
                />
              </View>
            </View>
          </View>

          <Text className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-3">Subtasks</Text>
          
          <View className="bg-white/5 border border-white/10 rounded-3xl p-4 mb-8">
            {task.children?.map((sub, idx) => (
              <Animated.View key={idx} entering={SlideInRight.delay(idx * 50)} className="mb-4">
                <TouchableOpacity 
                  className="flex-row items-center"
                  onPress={() => toggleSubtask(sub.title)}
                >
                  {sub.done ? (
                    <CheckCircle2 size={20} color="#3b82f6" />
                  ) : (
                    <Circle size={20} color="#475569" />
                  )}
                  <Text className={`text-white text-base ml-3 flex-1 ${sub.done ? 'line-through opacity-50' : ''}`}>
                    {sub.title}
                  </Text>
                </TouchableOpacity>
              </Animated.View>
            )) || <Text className="text-gray-600 text-sm">No subtasks defined.</Text>}
            
            <TouchableOpacity className="flex-row items-center mt-2 pt-4 border-t border-white/5">
              <Plus size={18} color="#3b82f6" />
              <Text className="text-primary font-bold ml-2">Add Subtask</Text>
            </TouchableOpacity>
          </View>

          <Text className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-3">Note</Text>
          <TextInput 
            className="bg-white/5 border border-white/10 rounded-3xl p-5 text-white text-base mb-8 min-h-[120px]"
            placeholder="Add more details about this task..."
            placeholderTextColor="#475569"
            multiline
            value={task.note}
            onChangeText={(val) => setTasks(prev => prev.map(t => t.id === id ? { ...t, note: val } : t))}
          />

          <Text className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-3">Settings</Text>
          <View className="bg-white/5 border border-white/10 rounded-3xl p-5">
             <View className="flex-row justify-between items-center mb-4">
                <Text className="text-white font-bold">Privacy Lock</Text>
                <TouchableOpacity 
                  onPress={() => {
                    setTasks(prev => prev.map(t => t.id === id ? { ...t, locked: !t.locked } : t));
                  }}
                  className="flex-row items-center bg-white/5 px-4 py-2 rounded-xl"
                >
                  {task.locked ? <Lock size={18} color="#ef4444" /> : <Unlock size={18} color="#64748b" />}
                  <Text className={`ml-2 font-bold ${task.locked ? 'text-red-500' : 'text-gray-500'}`}>
                    {task.locked ? "Locked" : "Unlocked"}
                  </Text>
                </TouchableOpacity>
             </View>
             
             <TouchableOpacity 
               onPress={deleteTask}
               className="flex-row items-center border-t border-white/5 pt-5"
             >
               <Trash2 size={18} color="#ef4444" />
               <Text className="text-red-500 font-bold ml-2">Delete Task</Text>
             </TouchableOpacity>
          </View>
        </Animated.View>
        <View className="h-20" />
      </ScrollView>
    </View>
  );
}
