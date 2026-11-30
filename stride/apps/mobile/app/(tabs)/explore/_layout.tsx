import { Stack } from "expo-router";
import { colors, lazySheet, useTheme, screenBg } from "@/constants/theme";
import { useT } from "@/lib/prefs";

export default function ExploreStackLayout() { useTheme();
  const tr = useT();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerTitleStyle: { fontFamily: "Inter_700Bold", fontSize: 18 },
        contentStyle: { backgroundColor: screenBg() },
      }}
    >
      <Stack.Screen name="index" options={{ title: tr("exNavExplore") }} />
      <Stack.Screen name="today" options={{ title: tr("exNavToday") }} />
      <Stack.Screen name="graph" options={{ title: tr("exNavGraph") }} />
      <Stack.Screen name="courses" options={{ title: tr("exNavCourses") }} />
      <Stack.Screen name="pomodoro" options={{ title: tr("exNavPomodoro") }} />
      <Stack.Screen name="folders" options={{ title: tr("exNavFolders") }} />
    </Stack>
  );
}

