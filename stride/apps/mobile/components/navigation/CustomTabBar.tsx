import React from "react";
import { View, Pressable, Text, StyleSheet, Platform } from "react-native";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import { colors, fontFamily, radius, lazySheet, useTheme } from "@/constants/theme";
import { MoreBottomSheet } from "./MoreBottomSheet";
import LucideIcon from "@/components/common/LucideIcon";
import { useStrideStore } from "@stride/shared";
import { useAccent, useT } from "@/lib/prefs";

const TAB_ICONS: Record<string, string> = {
  index: "home",
  tasks: "list",
  habits: "flame",
  notes: "file-text",
  stats: "bar-chart-2",
  explore: "layout-grid",
};

const TAB_LABEL_KEYS = {
  index: "tabHome",
  tasks: "tabTasks",
  habits: "tabHabits",
  notes: "tabNotes",
  stats: "tabStats",
  explore: "tabExplore",
} as const;

export function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) { useTheme();
  const insets = useSafeAreaInsets();
  const t = useT();
  const accent = useAccent();
  const bottomSheetRef = React.useRef<BottomSheetModal>(null);
  const settings = useStrideStore((s) => s.settings);
  const routeNames = state.routes.map((r) => r.name);
  const orderRaw = settings?.bottomNavOrder || ["index", "tasks", "habits", "notes", "explore", "stats"];
  const visibleRaw = settings?.bottomNavVisible || ["index", "tasks", "habits", "notes", "explore"];
  // The store default uses the desktop key "today" for the Home route ("index").
  const norm = (k: string) => (k === "today" ? "index" : k);
  const order = orderRaw.map(norm).filter((x, i, a) => routeNames.includes(x) && a.indexOf(x) === i);
  const visible = visibleRaw.map(norm).filter((x, i, a) => routeNames.includes(x) && a.indexOf(x) === i);

  const orderedRoutes = React.useMemo(() => {
    const map = new Map(state.routes.map((r) => [r.name, r]));
    const routesInOrder = order
      .map((n) => map.get(n))
      .filter(Boolean) as typeof state.routes;
    const remaining = state.routes.filter((r) => !order.includes(r.name));
    return [...routesInOrder, ...remaining];
  }, [state.routes, order]);

  const visibleRoutes = orderedRoutes.filter((r) => visible.includes(r.name));
  const finalVisibleRoutes = visibleRoutes.length ? visibleRoutes : orderedRoutes.slice(0, 5);
  const hiddenRoutes = orderedRoutes.filter((r) => !visible.includes(r.name));

  const handleMorePress = () => {
    void Haptics.selectionAsync();
    bottomSheetRef.current?.present();
  };

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <LinearGradient
        colors={["rgba(8,8,15,0.2)", colors.surface, colors.surface]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={styles.topLine} />
      <View style={styles.row}>
        {finalVisibleRoutes.map((route: (typeof state.routes)[number]) => {
          const routeIndex = state.routes.findIndex((r) => r.key === route.key);
          const focused = state.index === routeIndex;
          const { options } = descriptors[route.key];
          const labelKey = TAB_LABEL_KEYS[route.name as keyof typeof TAB_LABEL_KEYS];
          const label = labelKey ? t(labelKey) : options.title ?? route.name;
          const iconName = TAB_ICONS[route.name] ?? "circle";
          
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
                  colors={[accent + "59", accent + "1F"]}
                  style={styles.activeBg}
                  pointerEvents="none"
                />
              )}
              <LucideIcon name={iconName} size={22} color={focused ? colors.text : colors.muted} />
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
          <LucideIcon name="more-horizontal" size={24} color={colors.muted} />
          <Text style={styles.label} numberOfLines={1}>
            {t("tabMore")}
          </Text>
        </Pressable>
      </View>
      <MoreBottomSheet ref={bottomSheetRef} hiddenRoutes={hiddenRoutes.map((r) => r.name)} />
    </View>
  );
}

const styles = lazySheet(() => ({
  wrap: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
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
    color: colors.muted,
    letterSpacing: 0.2,
  },
  labelActive: {
    color: colors.text,
  },
}));

