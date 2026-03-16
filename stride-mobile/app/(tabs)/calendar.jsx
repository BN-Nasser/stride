import React, { useState, useMemo } from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { useStorage } from "../../src/hooks/useStorage";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Circle, CheckCircle2 } from "lucide-react-native";
import Animated, { FadeInUp, FadeInRight } from "react-native-reanimated";

export default function CalendarScreen() {
  const [tasks] = useStorage("mlpv4_tasks", []);
  
  const getLocalDate = (d = new Date()) => {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const [selectedDate, setSelectedDate] = useState(getLocalDate());
  
  const dates = useMemo(() => {
    const d = [];
    for (let i = -7; i < 21; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);
      d.push({
        full: getLocalDate(date),
        day: date.getDate(),
        name: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][date.getDay()],
        isToday: getLocalDate(date) === getLocalDate()
      });
    }
    return d;
  }, []);

  const dayTasks = useMemo(() => {
    return tasks.filter(t => t.dueDate === selectedDate).sort((a,b) => (a.order || 0) - (b.order || 0));
  }, [tasks, selectedDate]);

  return (
    <View className="flex-1 bg-background pt-14">
      <View className="px-4 mb-6">
        <Text className="text-gray-500 text-xs font-bold uppercase tracking-widest">Schedule</Text>
        <Text className="text-white text-3xl font-black">Calendar</Text>
      </View>

      <View className="mb-8">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
          {dates.map((date) => {
            const isSelected = selectedDate === date.full;
            const hasTasks = tasks.some(t => t.dueDate === date.full);
            
            return (
              <TouchableOpacity
                key={date.full}
                onPress={() => setSelectedDate(date.full)}
                className={`w-14 items-center mr-3 py-4 rounded-2xl border ${isSelected ? 'bg-primary border-primary shadow-lg shadow-primary/30' : 'bg-white/5 border-white/10'}`}
              >
                <Text className={`text-[10px] font-bold uppercase mb-1 ${isSelected ? 'text-white' : 'text-gray-500'}`}>{date.name}</Text>
                <Text className={`text-xl font-black ${isSelected ? 'text-white' : 'text-gray-300'}`}>{date.day}</Text>
                {hasTasks && (
                  <View className={`w-1.5 h-1.5 rounded-full mt-2 ${isSelected ? 'bg-white' : 'bg-primary'}`} />
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView className="px-4" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        <Text className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-4">
          Tasks for {new Date(selectedDate).toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' })}
        </Text>

        {dayTasks.length === 0 ? (
          <View className="items-center justify-center py-20 bg-white/5 rounded-3xl border border-white/10 border-dashed">
             <Text className="text-gray-600">No tasks for this day</Text>
          </View>
        ) : (
          dayTasks.map((task, index) => (
            <Animated.View 
              key={task.id} 
              entering={FadeInRight.delay(index * 50)}
              className="bg-white/5 rounded-3xl mb-3 border border-white/10 p-4 flex-row items-center"
              style={{ borderLeftWidth: 4, borderLeftColor: task.color || "#3b82f6" }}
            >
              <View className="w-6 h-6 rounded-full border border-gray-700 mr-3 items-center justify-center">
                 {task.done && <View className="w-3 h-3 rounded-full bg-primary" />}
              </View>
              <View className="flex-1">
                <Text className={`text-white font-bold ${task.done ? 'line-through opacity-50' : ''}`}>{task.title}</Text>
                <Text className="text-gray-500 text-[10px] mt-0.5 uppercase font-bold">
                   {task.dueTime || "No specific time"}
                </Text>
              </View>
            </Animated.View>
          ))
        )}
      </ScrollView>
    </View>
  );
}
