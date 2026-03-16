import React from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { ArrowLeft, Bell, BellOff, Info, CheckCircle2 } from "lucide-react-native";
import { useRouter } from "expo-router";
import Animated, { FadeInUp } from "react-native-reanimated";

export default function NotificationsScreen() {
  const router = useRouter();

  const notifications = [
    { id: 1, title: "Upcoming Task", message: "Review project proposal in 30 minutes", time: "10:30 AM", read: false, type: "task" },
    { id: 2, title: "Habit Reminder", message: "Don't forget to drink water!", time: "09:00 AM", read: true, type: "habit" },
    { id: 3, title: "Course Progress", message: "You've completed 50% of 'Mobile Architecture'", time: "Yesterday", read: true, type: "course" },
  ];

  return (
    <View className="flex-1 bg-background pt-14">
      <View className="flex-row items-center px-4 mb-6">
        <TouchableOpacity onPress={() => router.back()} className="p-2 -ml-2">
          <ArrowLeft size={24} color="#fff" />
        </TouchableOpacity>
        <Text className="text-white text-xl font-bold ml-2">Notifications</Text>
      </View>

      <ScrollView className="px-4" showsVerticalScrollIndicator={false}>
        {notifications.length === 0 ? (
          <View className="items-center justify-center py-20">
            <BellOff size={48} color="#1e293b" />
            <Text className="text-gray-500 mt-4 font-bold">No new notifications</Text>
          </View>
        ) : (
          notifications.map((notif, index) => (
            <Animated.View 
              key={notif.id} 
              entering={FadeInUp.delay(index * 100)}
              className={`p-5 rounded-3xl mb-3 border ${notif.read ? 'bg-white/5 border-white/5' : 'bg-primary/10 border-primary/20'}`}
            >
              <View className="flex-row justify-between items-start mb-1">
                <Text className={`font-black ${notif.read ? 'text-gray-300' : 'text-primary'}`}>{notif.title}</Text>
                <Text className="text-gray-500 text-[10px] font-bold uppercase">{notif.time}</Text>
              </View>
              <Text className="text-gray-400 text-sm leading-relaxed">{notif.message}</Text>
              
              {!notif.read && (
                <View className="absolute top-4 right-4 w-2 h-2 rounded-full bg-primary" />
              )}
            </Animated.View>
          ))
        )}
      </ScrollView>

      <TouchableOpacity className="mx-4 mb-10 bg-white/5 border border-white/10 py-4 rounded-2xl items-center">
        <Text className="text-gray-400 font-bold uppercase tracking-widest text-xs">Mark all as read</Text>
      </TouchableOpacity>
    </View>
  );
}
