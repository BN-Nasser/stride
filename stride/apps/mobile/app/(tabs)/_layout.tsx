import React from "react";
import { Pressable, Text } from "react-native";
import { Tabs } from "expo-router";
import { CustomTabBar } from "@/components/navigation/CustomTabBar";
import { HeaderQuickDrawer } from "@/components/navigation/HeaderQuickDrawer";
import { colors, fontFamily } from "@/constants/theme";
import LucideIcon from "@/components/common/LucideIcon";

export default function TabLayout() {
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  return (
    <>
      <Tabs
        tabBar={(props) => <CustomTabBar {...props} />}
        screenOptions={{
          headerShown: true,
          headerStyle: { backgroundColor: "#0b0b14" },
          headerTintColor: colors.text,
          headerTitleStyle: { fontFamily: fontFamily.bold, fontSize: 18 },
          headerRight: () => (
            <Pressable onPress={() => setDrawerOpen(true)} accessibilityRole="button" accessibilityLabel="Open menu" style={{ marginRight: 12, padding: 6 }}>
              <LucideIcon name="menu" size={22} color={colors.text} />
            </Pressable>
          ),
        }}
      >
        <Tabs.Screen name="index" options={{ title: "Home" }} />
        <Tabs.Screen name="tasks" options={{ title: "Tasks" }} />
        <Tabs.Screen name="habits" options={{ title: "Habits" }} />
        <Tabs.Screen name="notes" options={{ title: "Notes" }} />
        <Tabs.Screen name="stats" options={{ title: "Stats", href: null }} />
        <Tabs.Screen name="explore" options={{ title: "Explore", href: null }} />
      </Tabs>
      <HeaderQuickDrawer visible={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}

