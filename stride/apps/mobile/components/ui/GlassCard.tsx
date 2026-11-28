import { View, type ViewProps, StyleSheet, Platform, Pressable } from "react-native";
import { BlurView } from "expo-blur";
import { colors, radius, shadows, lazySheet, useTheme } from "@/constants/theme";

type Props = ViewProps & { 
  children: React.ReactNode; 
  elevated?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
};

export function GlassCard({ children, style, elevated, onPress, onLongPress, ...rest }: Props) { useTheme();
  const Container: any = onPress || onLongPress ? Pressable : View;

  const content = (
    <View style={[styles.inner, style]} {...(Container === View ? rest : {})}>
      {children}
    </View>
  );

  if (Platform.OS === "ios") {
    return (
      <Container 
        onPress={onPress} 
        onLongPress={onLongPress} 
        style={[styles.blurContainer, elevated && styles.shadow]}
        {...(Container === Pressable ? rest : {})}
      >
        <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
        {content}
      </Container>
    );
  }

  return (
    <Container 
      onPress={onPress} 
      onLongPress={onLongPress} 
      style={[styles.android, elevated && styles.shadow]}
      {...(Container === Pressable ? rest : {})}
    >
      {content}
    </Container>
  );
}

const styles = lazySheet(() => ({
  blurContainer: {
    borderRadius: radius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    backgroundColor: "rgba(20,20,32,0.4)",
  },
  inner: { 
    padding: 16,
  },
  android: {
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  shadow: {
    ...shadows.md,
  },
}));

