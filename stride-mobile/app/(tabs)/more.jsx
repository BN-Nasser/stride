import React from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { 
  StickyNote, 
  Settings, 
  BarChart3,
  ChevronRight,
  User,
  Shield,
  Bell,
  Info,
  BookOpen,
  Folder,
  Target
} from "lucide-react-native";
import Animated, { FadeInUp } from "react-native-reanimated";

export default function MoreScreen() {
  const router = useRouter();

  const menuItems = [
    { id: 'folders', title: 'Folders', subtitle: 'Project Hierarchy', icon: Folder, color: '#3b82f6', path: '/(tabs)/folders' },
    { id: 'habits', title: 'Habits', subtitle: 'Daily Routines', icon: Target, color: '#f59e0b', path: '/(tabs)/habits' },
    { id: 'courses', title: 'Courses', subtitle: 'Learning Path', icon: BookOpen, color: '#a855f7', path: '/(tabs)/courses' },
    { id: 'notes', title: 'Notes', subtitle: 'Zettelkasten', icon: StickyNote, color: '#10b981', path: '/(tabs)/notes' },
    { id: 'stats', title: 'Stats', subtitle: 'Analytics', icon: BarChart3, color: '#64748b', path: '/(tabs)/stats' },
    { id: 'settings', title: 'Settings', subtitle: 'Preferences', icon: Settings, color: '#94a3b8', path: '/(tabs)/settings' },
  ];

  const supportItems = [
    { title: 'Profile', icon: User },
    { title: 'Notifications', icon: Bell, path: '/notifications' },
    { title: 'Privacy', icon: Shield },
    { title: 'About Stride', icon: Info },
  ];

  return (
    <ScrollView className="flex-1 bg-background px-4 pt-14" showsVerticalScrollIndicator={false}>
      <View className="mb-8">
        <Text className="text-gray-500 text-xs font-bold uppercase tracking-widest">More Features</Text>
        <Text className="text-white text-3xl font-black">Stride Hub</Text>
      </View>

      <View className="flex-row flex-wrap justify-between">
        {menuItems.map((item, index) => (
          <Animated.View 
            key={item.id} 
            entering={FadeInUp.delay(index * 100)}
            className="w-[48%] mb-4"
          >
            <TouchableOpacity 
              onPress={() => item.path && router.push(item.path)}
              className="bg-white/5 border border-white/10 rounded-3xl p-5 aspect-square justify-between"
            >
              <View 
                className="w-12 h-12 rounded-2xl items-center justify-center"
                style={{ backgroundColor: item.color + "20" }}
              >
                <item.icon size={28} color={item.color} />
              </View>
              <View>
                <Text className="text-white font-black text-lg">{item.title}</Text>
                <Text className="text-gray-500 text-xs" numberOfLines={1}>{item.subtitle}</Text>
              </View>
            </TouchableOpacity>
          </Animated.View>
        ))}
      </View>

      <Text className="text-gray-500 text-xs font-bold uppercase tracking-widest mt-6 mb-4">Account & Support</Text>
      
      <View className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden mb-10">
        {supportItems.map((item, index) => (
          <TouchableOpacity 
            key={index}
            onPress={() => item.path && router.push(item.path)}
            className={`flex-row items-center p-4 ${index !== supportItems.length - 1 ? 'border-b border-white/5' : ''}`}
          >
            <View className="w-8 h-8 items-center justify-center bg-white/5 rounded-lg">
                <item.icon size={18} color="#94a3b8" />
            </View>
            <Text className="flex-1 ml-4 text-gray-200 font-bold">{item.title}</Text>
            <ChevronRight size={16} color="#334155" />
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}
