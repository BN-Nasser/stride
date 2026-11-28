import { Stack } from "expo-router";
import { colors, lazySheet, useTheme } from "@/constants/theme";

export default function ExploreStackLayout() { useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerTitleStyle: { fontFamily: "Inter_700Bold", fontSize: 18 },
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="index" options={{ title: "Explore" }} />
      <Stack.Screen name="today" options={{ title: "Today" }} />
      <Stack.Screen name="graph" options={{ title: "Graph" }} />
      <Stack.Screen name="courses" options={{ title: "Courses" }} />
      <Stack.Screen name="pomodoro" options={{ title: "Pomodoro" }} />
      <Stack.Screen name="folders" options={{ title: "Life folders" }} />
    </Stack>
  );
}

