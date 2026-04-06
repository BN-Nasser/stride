import React from "react";
import { View, Pressable, Text, StyleSheet, Platform } from "react-native";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import { colors, fontFamily, radius } from "@/constants/theme";
import { MoreBottomSheet } from "./MoreBottomSheet";

const TAB_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  index: "home",
  tasks: "list",
  habits: "flame",
  notes: "document-text",
  stats: "stats-chart",
  explore: "apps",
};

const TAB_LABELS: Record<string, string> = {
  index: "Home",
  tasks: "Tasks",
  habits: "Habits",
  notes: "Notes",
  stats: "Stats",
  explore: "Explore",
};

export function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottomSheetRef = React.useRef<BottomSheetModal>(null);

  const handleMorePress = () => {
    void Haptics.selectionAsync();
    bottomSheetRef.current?.present();
  };

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <LinearGradient
        colors={["rgba(8,8,15,0.2)", "#0a0a14", "#0a0a14"]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={styles.topLine} />
      <View style={styles.row}>
        {state.routes.map((route: (typeof state.routes)[number], index: number) => {
          const focused = state.index === index;
          const { options } = descriptors[route.key];
          const label = TAB_LABELS[route.name] ?? options.title ?? route.name;
          const iconName = TAB_ICONS[route.name] ?? "ellipse";
          
          if ((options as any).href === null) return null; // hide tabs explicitly told to hide

          const onPress = () => {
            void Haptics.selectionAsync();
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={{ selected: focused }}
              onPress={onPress}
              style={({ pressed }) => [styles.tab, pressed && styles.tabPressed]}
            >
              {focused && (
                <LinearGradient
                  colors={["rgba(99,102,241,0.35)", "rgba(139,92,246,0.12)"]}
                  style={styles.activeBg}
                  pointerEvents="none"
                />
              )}
              <Ionicons name={iconName} size={22} color={focused ? colors.text : colors.mutedDark} />
              <Text style={[styles.label, focused && styles.labelActive]} numberOfLines={1}>
                {label}
              </Text>
            </Pressable>
          );
        })}

        <Pressable
          accessibilityRole="button"
          onPress={handleMorePress}
          style={({ pressed }) => [styles.tab, pressed && styles.tabPressed]}
        >
          <Ionicons name="ellipsis-horizontal" size={24} color={colors.mutedDark} />
          <Text style={styles.label} numberOfLines={1}>
            More
          </Text>
        </Pressable>
      </View>
      <MoreBottomSheet ref={bottomSheetRef} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: "#0a0a14",
    ...Platform.select({
      android: { elevation: 16 },
      default: {},
    }),
  },
  topLine: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(99,102,241,0.35)",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 6,
    paddingTop: 8,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
    borderRadius: radius.md,
    overflow: "hidden",
    minHeight: 52,
  },
  tabPressed: { opacity: 0.85 },
  activeBg: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: radius.md,
  },
  label: {
    marginTop: 4,
    fontSize: 10,
    fontFamily: fontFamily.semibold,
    color: colors.mutedDark,
    letterSpacing: 0.2,
  },
  labelActive: {
    color: colors.text,
  },
});
