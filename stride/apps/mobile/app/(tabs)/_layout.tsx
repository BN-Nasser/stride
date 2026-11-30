import React from "react";
import { Pressable, Text } from "react-native";
import { Tabs } from "expo-router";
import { CustomTabBar } from "@/components/navigation/CustomTabBar";
import { HeaderQuickDrawer } from "@/components/navigation/HeaderQuickDrawer";
import { colors, fontFamily, lazySheet, useTheme, screenBg } from "@/constants/theme";
import LucideIcon from "@/components/common/LucideIcon";
import { useT } from "@/lib/prefs";

export default function TabLayout() { useTheme();
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const t = useT();

  return (
    <>
      <Tabs
        tabBar={(props) => <CustomTabBar {...props} />}
        sceneContainerStyle={{ backgroundColor: screenBg() }}
        screenOptions={{
          headerShown: true,
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
          headerTitleStyle: { fontFamily: fontFamily.bold, fontSize: 18 },
          headerRight: () => (
            <Pressable onPress={() => setDrawerOpen(true)} accessibilityRole="button" accessibilityLabel="Open menu" style={{ marginRight: 12, padding: 6 }}>
              <LucideIcon name="menu" size={22} color={colors.text} />
            </Pressable>
          ),
        }}
      >
        <Tabs.Screen name="index" options={{ title: t("tabHome") }} />
        <Tabs.Screen name="tasks" options={{ title: t("tabTasks") }} />
        <Tabs.Screen name="habits" options={{ title: t("tabHabits") }} />
        <Tabs.Screen name="notes" options={{ title: t("tabNotes") }} />
        <Tabs.Screen name="stats" options={{ title: t("tabStats"), href: null }} />
        <Tabs.Screen name="explore" options={{ title: t("tabExplore"), href: null }} />
      </Tabs>
      <HeaderQuickDrawer visible={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}

