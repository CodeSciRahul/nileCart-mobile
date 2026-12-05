import { Pressable, StyleSheet, Text, type StyleProp, type TextStyle } from "react-native";
import { router } from "expo-router";
import { colors, typography } from "@/theme";

type Props = {
  compact?: boolean;
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  onPress?: () => void;
  style?: StyleProp<TextStyle>;
};

const FONT_SIZES = {
  sm: 22,
  md: 26,
  lg: 32,
} as const;

export function BrandLogo({
  compact = false,
  variant = "light",
  size = "md",
  onPress,
  style,
}: Props) {
  const isDark = variant === "dark";

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel="Nilescart home"
      onPress={onPress ?? (() => router.push("/(tabs)"))}
      hitSlop={8}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      <Text
        style={[
          styles.wordmark,
          {
            fontSize: FONT_SIZES[size],
            color: isDark ? colors.white : colors.black,
          },
          style,
        ]}
      >
        {compact ? "Nc" : "Nilescart"}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.85,
  },
  wordmark: {
    fontFamily: typography.fontFamily.black,
    letterSpacing: -1.1,
    includeFontPadding: false,
  },
});
