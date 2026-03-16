import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Switch, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { auth } from '../../src/auth/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { User, LogIn, LogOut, Cloud, Shield, Bell, Moon, ChevronRight, UserCircle } from 'lucide-react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

export default function SettingsScreen() {
  const router = useRouter();
  const [user, setUser] = useState(auth.currentUser);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => setUser(u));
    return unsub;
  }, []);

  const handleSignOut = async () => {
    setLoading(true);
    try {
      await signOut(auth);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const SettingItem = ({ icon: Icon, label, value, onPress, showChevron = true, danger = false }) => (
    <TouchableOpacity 
      onPress={onPress}
      className={`flex-row items-center py-4 border-b border-white/5 ${danger ? 'opacity-80' : ''}`}
    >
      <View className={`w-10 h-10 rounded-xl items-center justify-center ${danger ? 'bg-red-500/10' : 'bg-primary/10'}`}>
        <Icon size={20} color={danger ? '#f87171' : '#3b82f6'} />
      </View>
      <Text className={`flex-1 ml-4 text-base font-medium ${danger ? 'text-red-400' : 'text-white'}`}>{label}</Text>
      {value && <Text className="mr-2 text-gray-500 text-sm">{value}</Text>}
      {showChevron && <ChevronRight size={18} color="#475569" />}
    </TouchableOpacity>
  );

  const Section = ({ title, children, delay = 0 }) => (
    <Animated.View entering={FadeInDown.delay(delay).duration(500)} className="mb-8">
      <Text className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-4 px-1">{title}</Text>
      <View className="bg-white/5 rounded-3xl px-4 border border-white/5">
        {children}
      </View>
    </Animated.View>
  );

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ padding: 24, paddingTop: 60 }}>
      <View className="mb-8">
        <Text className="text-white text-3xl font-black">Settings</Text>
        <Text className="text-gray-500 mt-1">Personalize your Stride experience</Text>
      </View>

      <Section title="Account" delay={100}>
        {user ? (
          <>
            <View className="flex-row items-center py-6 border-b border-white/5">
              <View className="w-14 h-14 rounded-full bg-primary items-center justify-center border-2 border-white/10">
                {user.photoURL ? (
                   <View className="w-full h-full rounded-full overflow-hidden">
                     {/* In actual impl, use Image component */}
                     <UserCircle size={56} color="#fff" />
                   </View>
                ) : (
                  <Text className="text-white text-xl font-bold">
                    {user.email?.charAt(0).toUpperCase() || 'U'}
                  </Text>
                )}
              </View>
              <View className="ml-4 flex-1">
                <Text className="text-white font-bold text-lg" numberOfLines={1}>
                  {user.displayName || 'Logged In'}
                </Text>
                <Text className="text-gray-500 text-sm" numberOfLines={1}>{user.email}</Text>
              </View>
            </View>
            <SettingItem 
              icon={Cloud} 
              label="Cloud Sync" 
              value="Active"
              showChevron={false}
            />
            <SettingItem 
              icon={LogOut} 
              label="Sign Out" 
              danger 
              onPress={handleSignOut}
              showChevron={false}
            />
          </>
        ) : (
          <TouchableOpacity 
            onPress={() => router.push('/auth')}
            className="flex-row items-center py-6"
          >
            <View className="w-14 h-14 rounded-full bg-white/10 items-center justify-center border-2 border-dashed border-white/10">
              <User size={28} color="#94a3b8" />
            </View>
            <View className="ml-4 flex-1">
              <Text className="text-white font-bold text-lg">Not Signed In</Text>
              <Text className="text-primary text-sm">Tap to sync your data</Text>
            </View>
            <ChevronRight size={18} color="#475569" />
          </TouchableOpacity>
        )}
      </Section>

      <Section title="Preferences" delay={200}>
        <View className="flex-row items-center py-4 border-b border-white/5">
          <View className="w-10 h-10 rounded-xl bg-primary/10 items-center justify-center">
            <Moon size={20} color="#3b82f6" />
          </View>
          <Text className="flex-1 ml-4 text-base font-medium text-white">Dark Mode</Text>
          <Switch 
            value={true} 
            trackColor={{ true: '#3b82f6', false: '#1a1a1a' }}
            thumbColor={'#fff'}
          />
        </View>
        <SettingItem icon={Bell} label="Notifications" value="On" />
      </Section>

      <Section title="Security & Privacy" delay={300}>
        <SettingItem icon={Shield} label="Privacy Policy" />
      </Section>

      <View className="items-center mt-4 mb-10">
        <Text className="text-gray-600 text-xs font-medium">Stride Mobile v1.0.0</Text>
        <Text className="text-gray-700 text-[10px] mt-1">Designed by DeepMind</Text>
      </View>
    </ScrollView>
  );
}
