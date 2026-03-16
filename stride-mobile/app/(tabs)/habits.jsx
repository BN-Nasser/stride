import React from "react";
import { View, Text, FlatList, TouchableOpacity, ScrollView } from "react-native";
import { useStorage } from "../../src/hooks/useStorage";
import { HABITS_BASE, TODAY } from "../../src/config/appData";
import { Flame, CheckCircle2, Circle, TrendingUp } from "lucide-react-native";
import Animated, { FadeInUp } from "react-native-reanimated";

export default function HabitsScreen() {
  const [habitDefs] = useStorage("mlpv5_habit_defs", HABITS_BASE);
  const [habits, setHabits] = useStorage("mlpv4_hab", {});

  const toggleHabit = (id) => {
    const today = TODAY;
    setHabits(prev => {
      const dayHabits = prev[today] || [];
      const isDone = dayHabits.includes(id);
      return {
        ...prev,
        [today]: isDone ? dayHabits.filter(h => h !== id) : [...dayHabits, id]
      };
    });
  };

  const dayHabits = habits[TODAY] || [];

  return (
    <View className="flex-1 bg-background px-4 pt-14">
      <View className="mb-8">
        <Text className="text-gray-500 text-xs font-bold uppercase tracking-widest">Daily Routine</Text>
        <Text className="text-white text-3xl font-black">Habits</Text>
      </View>

      <View className="flex-row mb-6">
        <View className="flex-1 bg-orange-500/10 border border-orange-500/20 rounded-3xl p-4 mr-2">
          <View className="flex-row items-center mb-1">
            <Flame size={16} color="#f97316" />
            <Text className="text-orange-500 text-xs font-bold ml-1 uppercase">Streak</Text>
          </View>
          <Text className="text-white text-2xl font-black">12 Days</Text>
        </View>
        <View className="flex-1 bg-primary/10 border border-primary/20 rounded-3xl p-4 ml-2">
          <View className="flex-row items-center mb-1">
            <TrendingUp size={16} color="#3b82f6" />
            <Text className="text-primary text-xs font-bold ml-1 uppercase">Success</Text>
          </View>
          <Text className="text-white text-2xl font-black">85%</Text>
        </View>
      </View>

      <Text className="text-white text-lg font-bold mb-4">Today's Goals</Text>
      
      <ScrollView showsVerticalScrollIndicator={false}>
        {habitDefs.map((habit, index) => {
          const isDone = dayHabits.includes(habit.id);
          return (
            <Animated.View key={habit.id} entering={FadeInUp.delay(index * 100)} className="mb-3">
              <TouchableOpacity 
                onPress={() => toggleHabit(habit.id)}
                className={`flex-row items-center p-5 rounded-3xl border ${isDone ? 'bg-primary/20 border-primary/30' : 'bg-white/5 border-white/10'}`}
              >
                <View className={`w-10 h-10 rounded-2xl items-center justify-center ${isDone ? 'bg-primary' : 'bg-white/10'}`}>
                   <Text className="text-xl">{habit.icon || "🎯"}</Text>
                </View>
                
                <View className="ml-4 flex-1">
                  <Text className={`text-lg font-bold ${isDone ? 'text-white' : 'text-gray-300'}`}>{habit.nameEn}</Text>
                  <Text className="text-gray-500 text-xs">Daily Goal</Text>
                </View>

                {isDone ? (
                  <CheckCircle2 size={28} color="#3b82f6" />
                ) : (
                  <Circle size={28} color="#334155" />
                )}
              </TouchableOpacity>
            </Animated.View>
          );
        })}
      </ScrollView>
    </View>
  );
}
