import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import Animated, { useAnimatedProps, useSharedValue, withTiming } from "react-native-reanimated";
import { colors, fontFamily, lazySheet, useTheme } from "@/constants/theme";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type Props = {
  size?: number;
  strokeWidth?: number;
  primaryPct?: number; // Outer ring (e.g. Tasks)
  secondaryPct?: number; // Inner ring (e.g. Courses)
  label?: string;
  subLabel?: string;
  accentColor?: string;
  trackColor?: string; // optional; defaults preserve existing callers
  secondaryColor?: string; // optional inner-ring color
};

export function ProgressOrbit({
  size = 180,
  strokeWidth = 10,
  primaryPct = 0,
  secondaryPct = 0,
  label = "0%",
  subLabel = "Progress",
  accentColor = colors.primary,
  trackColor = colors.white10,
  secondaryColor = colors.secondary,
}: Props) { useTheme();
  const center = size / 2;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;

  const innerRadius = radius - 18;
  const innerCircumference = 2 * Math.PI * innerRadius;

  // Animation values
  const primaryOffset = useSharedValue(circumference);
  const secondaryOffset = useSharedValue(innerCircumference);

  React.useEffect(() => {
    primaryOffset.value = withTiming(circumference - (primaryPct / 100) * circumference, { duration: 1000 });
    secondaryOffset.value = withTiming(innerCircumference - (secondaryPct / 100) * innerCircumference, { duration: 1000 });
  }, [primaryPct, secondaryPct]);

  const primaryProps = useAnimatedProps(() => ({
    strokeDashoffset: primaryOffset.value,
  }));

  const secondaryProps = useAnimatedProps(() => ({
    strokeDashoffset: secondaryOffset.value,
  }));

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} style={styles.svg}>
        {/* Background Rings */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={center}
          cy={center}
          r={innerRadius}
          stroke={colors.white10}
          strokeWidth={strokeWidth - 4}
          fill="none"
        />

        {/* Secondary Ring (Inner) */}
        <AnimatedCircle
          cx={center}
          cy={center}
          r={innerRadius}
          stroke={secondaryColor}
          strokeWidth={strokeWidth - 4}
          strokeDasharray={innerCircumference}
          animatedProps={secondaryProps}
          strokeLinecap="round"
          fill="none"
        />

        {/* Primary Ring (Outer) - Gradient-like feel with shadow */}
        <AnimatedCircle
          cx={center}
          cy={center}
          r={radius}
          stroke={accentColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          animatedProps={primaryProps}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>

      {/* Center Content */}
      <View style={styles.content}>
        <Text style={styles.label}>{label}</Text>
        {subLabel && <Text style={styles.subLabel}>{subLabel}</Text>}
      </View>
    </View>
  );
}

const styles = lazySheet(() => ({
  container: {
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  svg: {
    transform: [{ rotate: "-90deg" }],
  },
  content: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    color: colors.text,
    fontFamily: fontFamily.extrabold,
    fontSize: 32,
    letterSpacing: -1,
  },
  subLabel: {
    color: colors.muted,
    fontFamily: fontFamily.bold,
    fontSize: 9,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginTop: -2,
  },
}));

