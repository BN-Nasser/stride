import React, { memo, useMemo } from "react";
import { Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { colors, lazySheet, useTheme } from "@/constants/theme";

export type CircularProgressProps = {
  size: number;
  progress: number; // 0..100
  color?: string;
  strokeWidth?: number;
  trackColor?: string;
};

function clamp01(n: number) {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, n));
}

function CircularProgressImpl({
  size,
  progress,
  color = colors.primary,
  strokeWidth = 3,
  trackColor = "rgba(148,163,184,0.32)",
}: CircularProgressProps) { useTheme();
  const { radius, circumference, dashOffset, label } = useMemo(() => {
    const clamped = clamp01(progress);
    const r = Math.max(0, (size - strokeWidth) / 2);
    const c = 2 * Math.PI * r;
    const o = c - (clamped / 100) * c;
    return {
      radius: r,
      circumference: c,
      dashOffset: o,
      label: `${Math.round(clamped)}%`,
    };
  }, [progress, size, strokeWidth]);

  const showText = size >= 36;

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          rotation={-90}
          originX={size / 2}
          originY={size / 2}
        />
      </Svg>
      {showText && (
        <Text
          style={{
            position: "absolute",
            color: colors.text,
            fontSize: Math.max(10, Math.round(size * 0.34)),
            fontWeight: "700",
            includeFontPadding: false,
            textAlignVertical: "center",
          }}
        >
          {label}
        </Text>
      )}
    </View>
  );
}

export const CircularProgress = memo(CircularProgressImpl);
export default CircularProgress;


