import React, { forwardRef, useCallback } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { BottomSheetModal, BottomSheetBackdrop, BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { useRouter } from "expo-router";
import { colors, fontFamily, radius, lazySheet, useTheme } from "@/constants/theme";
import * as Haptics from "expo-haptics";
import { auth } from "@/lib/firebase";
import LucideIcon from "@/components/common/LucideIcon";
import { useStrideStore } from "@stride/shared";
import { useLang } from "@/lib/prefs";

const AR: Record<string, string> = {
  More: "المزيد", "Hidden tabs": "التبويبات المخفية", "Bottom bar customize": "تخصيص الشريط السفلي",
  Shown: "ظاهر", Hidden: "مخفي", Home: "الرئيسية", Tasks: "المهام", Habits: "العادات", Notes: "الملاحظات",
  Explore: "استكشاف", Stats: "الإحصائيات", Pomodoro: "بومودورو", Settings: "الإعدادات", "Sign Out": "تسجيل الخروج", Login: "تسجيل الدخول",
};

const TAB_META: Record<string, { label: string; icon: string; path: string }> = {
  index: { label: "Home", icon: "home", path: "/" },
  tasks: { label: "Tasks", icon: "list", path: "/tasks" },
  habits: { label: "Habits", icon: "flame", path: "/habits" },
  notes: { label: "Notes", icon: "file-text", path: "/notes" },
  explore: { label: "Explore", icon: "layout-grid", path: "/explore" },
  stats: { label: "Stats", icon: "bar-chart-2", path: "/stats" },
};

type Props = {
  hiddenRoutes?: string[];
};

export const MoreBottomSheet = forwardRef<BottomSheetModal, Props>(({ hiddenRoutes = [] }, ref) => { useTheme();
  const router = useRouter();
  const lang = useLang();
  const L = (k: string) => (lang === "ar" ? AR[k] ?? k : k);
  const settings = useStrideStore((s) => s.settings);
  const baseKeys = Object.keys(TAB_META);
  const order = (settings?.bottomNavOrder || baseKeys).filter((x) => baseKeys.includes(x));
  const visible = (settings?.bottomNavVisible || ["index", "tasks", "habits", "notes", "explore"]).filter((x) =>
    baseKeys.includes(x)
  );

  const patchBottom = (nextOrder: string[], nextVisible: string[]) => {
    useStrideStore.setState((st) => ({
      settings: {
        ...st.settings,
        bottomNavOrder: nextOrder,
        bottomNavVisible: nextVisible,
      },
    }));
  };

  const handleNavigate = (path: any) => {
    void Haptics.selectionAsync();
    (ref as any).current?.dismiss();
    router.push(path);
  };

  const renderBackdrop = useCallback(
    (props: any) => <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} opacity={0.5} />,
    []
  );

  return (
    <BottomSheetModal
      ref={ref}
      index={0}
      snapPoints={["78%"]}
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.surface }}
      handleIndicatorStyle={{ backgroundColor: colors.border }}
    >
      <BottomSheetScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{L("More")}</Text>

        {hiddenRoutes.length ? (
          <>
            <Text style={styles.sectionTitle}>{L("Hidden tabs")}</Text>
            <View style={styles.grid}>
              {hiddenRoutes.map((r) => {
                const m = TAB_META[r];
                if (!m) return null;
                return (
                  <Pressable key={`hidden-${r}`} style={styles.item} onPress={() => handleNavigate(m.path)}>
                    <View style={[styles.iconBox, { backgroundColor: "rgba(99,102,241,0.15)" }]}>
                      <LucideIcon name={m.icon} size={22} color="#a5b4fc" />
                    </View>
                    <Text style={styles.itemText}>{L(m.label)}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}

        <View style={styles.grid}>
          {hiddenRoutes.includes("stats") ? null : (
          <Pressable style={styles.item} onPress={() => handleNavigate("/stats")}>
            <View style={[styles.iconBox, { backgroundColor: "rgba(59,130,246,0.15)" }]}>
              <LucideIcon name="bar-chart-2" size={24} color="#3b82f6" />
            </View>
            <Text style={styles.itemText}>{L("Stats")}</Text>
          </Pressable>
          )}

          <Pressable style={styles.item} onPress={() => handleNavigate("/explore")}>
            <View style={[styles.iconBox, { backgroundColor: "rgba(245,158,11,0.15)" }]}>
              <LucideIcon name="timer" size={24} color="#f59e0b" />
            </View>
            <Text style={styles.itemText}>{L("Pomodoro")}</Text>
          </Pressable>

          <Pressable style={styles.item} onPress={() => handleNavigate("/settings")}>
            <View style={[styles.iconBox, { backgroundColor: "rgba(100,116,139,0.15)" }]}>
              <LucideIcon name="settings" size={24} color="#94a3b8" />
            </View>
            <Text style={styles.itemText}>{L("Settings")}</Text>
          </Pressable>

          {auth?.currentUser ? (
            <Pressable style={styles.item} onPress={() => auth?.signOut()}>
              <View style={[styles.iconBox, { backgroundColor: "rgba(239,68,68,0.15)" }]}>
                <LucideIcon name="log-out" size={24} color="#ef4444" />
              </View>
              <Text style={styles.itemText}>{L("Sign Out")}</Text>
            </Pressable>
          ) : (
            <Pressable style={styles.item} onPress={() => handleNavigate("/login")}>
              <View style={[styles.iconBox, { backgroundColor: "rgba(16,185,129,0.15)" }]}>
                <LucideIcon name="log-in" size={24} color="#10b981" />
              </View>
              <Text style={styles.itemText}>{L("Login")}</Text>
            </Pressable>
          )}
        </View>

        <Text style={[styles.sectionTitle, { marginTop: 12 }]}>{L("Bottom bar customize")}</Text>
        <View style={styles.listCard}>
          {order.filter((id) => TAB_META[id]).map((id, idx, arr) => {
            const meta = TAB_META[id];
            const shown = visible.includes(id);
            return (
              <View key={id} style={styles.row}>
                <View style={styles.rowLeft}>
                  <LucideIcon name={meta.icon} size={16} color={colors.muted} />
                  <Text style={styles.rowTxt}>{L(meta.label)}</Text>
                </View>
                <View style={styles.rowActions}>
                  <Pressable
                    onPress={() => {
                      const nextVisible = shown ? visible.filter((v) => v !== id) : [...visible, id];
                      patchBottom(arr, nextVisible);
                    }}
                    style={[styles.toggle, shown && styles.toggleOn]}
                  >
                    <Text style={styles.toggleTxt}>{L(shown ? "Shown" : "Hidden")}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      if (idx === 0) return;
                      const next = [...arr];
                      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                      patchBottom(next, visible);
                    }}
                    hitSlop={8}
                  >
                    <LucideIcon name="arrow-up" size={16} color={colors.muted} />
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      if (idx === arr.length - 1) return;
                      const next = [...arr];
                      [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                      patchBottom(next, visible);
                    }}
                    hitSlop={8}
                  >
                    <LucideIcon name="arrow-down" size={16} color={colors.muted} />
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
});

const styles = lazySheet(() => ({
  container: {
    padding: 24,
    paddingBottom: 48,
  },
  title: {
    fontSize: 22,
    fontFamily: fontFamily.bold,
    color: colors.text,
    marginBottom: 24,
  },
  sectionTitle: {
    color: colors.muted,
    fontFamily: fontFamily.semibold,
    fontSize: 12,
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    marginBottom: 12,
  },
  item: {
    width: "22%",
    alignItems: "center",
    marginBottom: 16,
  },
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  itemText: {
    color: colors.text,
    fontFamily: fontFamily.medium,
    fontSize: 12,
  },
  listCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    padding: 10,
    gap: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  rowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  rowTxt: {
    color: colors.text,
    fontFamily: fontFamily.medium,
    fontSize: 13,
  },
  rowActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  toggle: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: colors.surface,
  },
  toggleOn: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  toggleTxt: {
    color: colors.text,
    fontFamily: fontFamily.semibold,
    fontSize: 11,
  },
}));

