import { useCallback } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { SPRING_SNAPPY, triggerHaptic } from "@/utils/haptics";
import { colors, gradients, radius, shadows, spacing, typography } from "@/theme";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type ButtonVariant =
  | "primary"
  | "amber"
  | "yellow"
  | "promo"
  | "secondary"
  | "outline"
  | "ghost"
  | "destructive"
  | "link";

export type ButtonSize = "xs" | "sm" | "md" | "lg" | "icon";

export type ButtonProps = PressableProps & {
  title?: string;
  loading?: boolean;
  variant?: ButtonVariant;
  size?: ButtonSize;
  rounded?: "none" | "xs" | "md" | "lg" | "xl" | "full";
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  children?: React.ReactNode;
};

const INDICATOR_COLOR: Record<ButtonVariant, string> = {
  primary: colors.primaryForeground,
  amber: colors.brandInk,
  yellow: colors.black,
  promo: colors.brandYellow,
  secondary: colors.secondaryForeground,
  outline: colors.foreground,
  ghost: colors.foreground,
  destructive: colors.white,
  link: colors.primary,
};

const GRADIENT_BY_VARIANT: Partial<Record<ButtonVariant, readonly string[]>> = {
  primary: gradients.primaryCta,
  amber: gradients.amberCta,
  yellow: gradients.yellowCta,
  promo: gradients.obsidianPromo,
};

export function Button({
  title,
  loading,
  disabled,
  variant = "primary",
  size = "md",
  rounded = "xl",
  leftIcon,
  rightIcon,
  fullWidth = false,
  style,
  textStyle,
  children,
  onPressIn,
  onPressOut,
  ...rest
}: ButtonProps) {
  const isDisabled = Boolean(disabled || loading);
  const scale = useSharedValue(1);
  const gradientColors = !isDisabled ? GRADIENT_BY_VARIANT[variant] : undefined;
  const resolvedRadius = radius[rounded];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = useCallback(
    (event: GestureResponderEvent) => {
      if (!isDisabled) {
        scale.value = withSpring(0.965, SPRING_SNAPPY);
        triggerHaptic(variant === "primary" || variant === "promo" ? "light" : "selection");
      }
      onPressIn?.(event);
    },
    [isDisabled, onPressIn, scale, variant]
  );

  const handlePressOut = useCallback(
    (event: GestureResponderEvent) => {
      scale.value = withSpring(1, SPRING_SNAPPY);
      onPressOut?.(event);
    },
    [onPressOut, scale]
  );

  const isDarkSurface =
    variant === "primary" || variant === "promo" || variant === "destructive";

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: Boolean(loading) }}
      disabled={isDisabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      android_ripple={
        !isDisabled && Platform.OS === "android"
          ? {
              color: isDarkSurface
                ? "rgba(255, 255, 255, 0.16)"
                : "rgba(17, 17, 17, 0.08)",
              borderless: false,
            }
          : undefined
      }
      style={[
        styles.base,
        styles[variant],
        styles[`size_${size}`],
        { borderRadius: resolvedRadius },
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        animatedStyle,
        style,
      ]}
      {...rest}
    >
      {gradientColors ? (
        <GradientSurface
          colors={gradientColors}
          direction="horizontal"
          borderRadius={resolvedRadius}
        />
      ) : null}

      {loading ? (
        <ActivityIndicator
          size="small"
          color={INDICATOR_COLOR[variant]}
        />
      ) : children ? (
        children
      ) : (
        <View style={styles.content}>
          {leftIcon}
          {title ? (
            <Text
              style={[
                styles.label,
                styles[`label_${size}`],
                styles[`${variant}Label`],
                textStyle,
              ]}
              numberOfLines={1}
            >
              {title}
            </Text>
          ) : null}
          {rightIcon}
        </View>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "transparent",
    overflow: "hidden",
  },
  fullWidth: {
    width: "100%",
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  primary: {
    backgroundColor: colors.primary,
    ...shadows.sm,
  },
  amber: {
    backgroundColor: colors.brandAmber,
    ...shadows.sm,
  },
  yellow: {
    backgroundColor: colors.brandYellow,
    ...shadows.sm,
  },
  promo: {
    backgroundColor: colors.brandInk,
    ...shadows.md,
  },
  secondary: {
    backgroundColor: colors.surfaceWarm,
    borderColor: colors.borderSoft,
  },
  outline: {
    backgroundColor: colors.brandWhite,
    borderColor: colors.border,
    ...shadows.xs,
  },
  ghost: {
    backgroundColor: "transparent",
  },
  destructive: {
    backgroundColor: colors.destructive,
    ...shadows.xs,
  },
  link: {
    backgroundColor: "transparent",
    paddingHorizontal: 0,
    minHeight: 32,
  },
  size_xs: {
    minHeight: 32,
    paddingHorizontal: spacing.md,
  },
  size_sm: {
    minHeight: 40,
    paddingHorizontal: spacing.lg,
  },
  size_md: {
    minHeight: 48,
    paddingHorizontal: spacing.xl,
  },
  size_lg: {
    minHeight: 54,
    paddingHorizontal: spacing["2xl"],
  },
  size_icon: {
    width: 40,
    height: 40,
    paddingHorizontal: 0,
  },
  label: {
    fontFamily: typography.fontFamily.bold,
    letterSpacing: 0.35,
  },
  label_xs: {
    fontSize: typography.size.xs,
  },
  label_sm: {
    fontSize: 12,
  },
  label_md: {
    fontSize: typography.size.sm,
  },
  label_lg: {
    fontSize: typography.size.md,
  },
  label_icon: {
    fontSize: typography.size.sm,
  },
  primaryLabel: {
    color: colors.primaryForeground,
  },
  amberLabel: {
    color: colors.brandInk,
  },
  yellowLabel: {
    color: colors.black,
    fontFamily: typography.fontFamily.black,
  },
  promoLabel: {
    color: colors.brandYellow,
    fontFamily: typography.fontFamily.extrabold,
  },
  secondaryLabel: {
    color: colors.secondaryForeground,
  },
  outlineLabel: {
    color: colors.foreground,
  },
  ghostLabel: {
    color: colors.foreground,
  },
  destructiveLabel: {
    color: colors.white,
  },
  linkLabel: {
    color: colors.primary,
    textDecorationLine: "underline",
  },
  disabled: {
    opacity: 0.52,
  },
});
