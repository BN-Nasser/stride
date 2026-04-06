import React, { forwardRef, useCallback } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { BottomSheetModal, BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { colors, fontFamily, radius } from "@/constants/theme";
import * as Haptics from "expo-haptics";
import { auth } from "@/lib/firebase";

export const MoreBottomSheet = forwardRef<BottomSheetModal>((props, ref) => {
  const router = useRouter();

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
      snapPoints={["45%"]}
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: "#0f0f1a" }}
      handleIndicatorStyle={{ backgroundColor: colors.border }}
    >
      <View style={styles.container}>
        <Text style={styles.title}>More</Text>

        <View style={styles.grid}>
          <Pressable style={styles.item} onPress={() => handleNavigate("/stats")}>
            <View style={[styles.iconBox, { backgroundColor: "rgba(59,130,246,0.15)" }]}>
              <Ionicons name="stats-chart" size={24} color="#3b82f6" />
            </View>
            <Text style={styles.itemText}>Stats</Text>
          </Pressable>

          <Pressable style={styles.item} onPress={() => handleNavigate("/explore")}>
            <View style={[styles.iconBox, { backgroundColor: "rgba(245,158,11,0.15)" }]}>
              <Ionicons name="timer" size={24} color="#f59e0b" />
            </View>
            <Text style={styles.itemText}>Pomodoro</Text>
          </Pressable>

          <Pressable style={styles.item} onPress={() => handleNavigate("/settings")}>
            <View style={[styles.iconBox, { backgroundColor: "rgba(100,116,139,0.15)" }]}>
              <Ionicons name="settings" size={24} color="#94a3b8" />
            </View>
            <Text style={styles.itemText}>Settings</Text>
          </Pressable>

          {auth?.currentUser ? (
            <Pressable style={styles.item} onPress={() => auth?.signOut()}>
              <View style={[styles.iconBox, { backgroundColor: "rgba(239,68,68,0.15)" }]}>
                <Ionicons name="log-out" size={24} color="#ef4444" />
              </View>
              <Text style={styles.itemText}>Sign Out</Text>
            </Pressable>
          ) : (
            <Pressable style={styles.item} onPress={() => handleNavigate("/login")}>
              <View style={[styles.iconBox, { backgroundColor: "rgba(16,185,129,0.15)" }]}>
                <Ionicons name="log-in" size={24} color="#10b981" />
              </View>
              <Text style={styles.itemText}>Login</Text>
            </Pressable>
          )}
        </View>
      </View>
    </BottomSheetModal>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
  },
  title: {
    fontSize: 22,
    fontFamily: fontFamily.bold,
    color: colors.text,
    marginBottom: 24,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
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
});
