import React, { useMemo } from 'react';
import { View, Text, ScrollView } from 'react-native';
// تم إزالة BarChart لتجنب مشاكل الاعتماديات
import { useStorage } from "../../src/hooks/useStorage";
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';
import { Trophy, Target, Zap } from 'lucide-react-native';

export default function StatsScreen() {
  const [tasks] = useStorage("mlpv4_tasks", []);
  
  const stats = useMemo(() => {
    const totalDone = tasks.filter(t => t.done).length;
    const todayCount = tasks.filter(t => t.done && t.updatedAt?.startsWith(new Date().toISOString().split('T')[0])).length;
    return {
      totalDone,
      todayXP: todayCount * 15,
      weeklyPercent: Math.min(Math.round((totalDone / 50) * 100), 100)
    };
  }, [tasks]);

  const { totalDone, todayXP, weeklyPercent } = stats;

  return (
    <View className="flex-1 bg-background px-4 pt-14">
      <View className="mb-8">
        <Text className="text-gray-500 text-xs font-bold uppercase tracking-widest">Performance</Text>
        <Text className="text-white text-3xl font-black">Analytics</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInUp} className="bg-white/5 border border-white/10 rounded-3xl p-6 mb-6 items-center">
          <Text className="text-white text-lg font-bold mb-2">Tasks Completed</Text>
          <Text className="text-primary text-5xl font-black mb-2">{totalDone}</Text>
          <Text className="text-gray-400 text-xs">All time completed tasks</Text>
        </Animated.View>

        <View className="flex-row mb-6">
          <Animated.View entering={FadeInDown.delay(200)} className="flex-1 bg-white/5 border border-white/10 rounded-3xl p-5 mr-2">
            <Trophy size={20} color="#facc15" />
            <Text className="text-white text-xl font-black mt-2">{totalDone}</Text>
            <Text className="text-gray-500 text-[10px] font-bold uppercase">All Time Done</Text>
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(300)} className="flex-1 bg-white/5 border border-white/10 rounded-3xl p-5 ml-2">
            <Zap size={20} color="#3b82f6" />
            <Text className="text-white text-xl font-black mt-2">{todayXP}</Text>
            <Text className="text-gray-500 text-[10px] font-bold uppercase">Today's XP</Text>
          </Animated.View>
        </View>

        <Animated.View entering={FadeInDown.delay(400)} className="bg-primary/20 border border-primary/30 rounded-3xl p-6 mb-10">
          <View className="flex-row items-center mb-2">
            <Target size={20} color="#3b82f6" />
            <Text className="text-white font-bold ml-2">Weekly Goal</Text>
          </View>
          <Text className="text-gray-400 text-sm mb-4">You are on track to hit your weekly goal of 50 tasks!</Text>
          <View className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
             <View className="h-full bg-primary" style={{ width: `${weeklyPercent}%` }} />
          </View>
          <Text className="text-primary text-[10px] font-bold mt-2 text-right">{totalDone} / 50</Text>
        </Animated.View>
      </ScrollView>
    </View>
  );
}
