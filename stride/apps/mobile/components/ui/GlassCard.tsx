import { View, type ViewProps, StyleSheet, Platform } from "react-native";
import { BlurView } from "expo-blur";
import { colors, radius } from "@/constants/theme";

type Props = ViewProps & { children: React.ReactNode; elevated?: boolean };

/** Frosted surface on iOS; solid premium card on Android. */
export function GlassCard({ children, style, elevated, ...rest }: Props) {
  if (Platform.OS === "ios") {
    return (
      <BlurView intensity={28} tint="dark" style={[styles.blur, elevated && styles.shadow, style]} {...rest}>
        <View style={styles.tint}>{children}</View>
      </BlurView>
    );
  }
  return (
    <View style={[styles.android, elevated && styles.shadow, style]} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  blur: {
    borderRadius: radius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
  },
  tint: { backgroundColor: "rgba(20,20,32,0.55)" },
  android: {
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  shadow: {
    shadowColor: "#6366f1",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 6,
  },
});
