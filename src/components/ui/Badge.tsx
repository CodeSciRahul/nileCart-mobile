import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { Zap } from "lucide-react-native";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { colors, gradients, radius, shadows, spacing, typography } from "@/theme";

export type BadgeVariant =
  | "discount"
  | "sale"
  | "trending"
  | "new"
  | "gender"
  | "fastDelivery"
  | "amber"
  | "neutral"
  | "success"
  | "destructive";

type Props = {
  label: string;
  variant?: BadgeVariant;
  rounded?: "xs" | "sm" | "md" | "full";
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
};

const GRADIENT_VARIANTS: Partial<Record<BadgeVariant, readonly string[]>> = {
  discount: gradients.yellowCta,
  sale: gradients.saleBadge,
  trending: gradients.trendingBadge,
  new: gradients.amberCta,
};

export function Badge({
  label,
  variant = "neutral",
  rounded,
  icon,
  style,
  textStyle,
}: Props) {
  const defaultRadius =
    variant === "gender" || variant === "fastDelivery"
      ? radius.full
      : radius.sm;
  const resolvedRadius = rounded ? radius[rounded] : defaultRadius;
  const gradientColors = GRADIENT_VARIANTS[variant];

  const resolvedIcon =
    icon ??
    (variant === "fastDelivery" ? (
      <Zap size={10} color={colors.brandAmber} fill={colors.brandAmber} />
    ) : null);

  return (
    <View
      style={[
        styles.base,
        styles[variant],
        { borderRadius: resolvedRadius },
        style,
      ]}
    >
      {gradientColors ? (
        <GradientSurface
          colors={gradientColors}
          direction="horizontal"
          borderRadius={resolvedRadius}
        />
      ) : null}
      {resolvedIcon}
      <Text
        style={[styles.text, styles[`${variant}Text`], textStyle]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3.5,
    overflow: "hidden",
  },
  discount: {
    backgroundColor: colors.brandYellow,
    ...shadows.xs,
  },
  sale: {
    backgroundColor: colors.error,
    ...shadows.xs,
  },
  trending: {
    backgroundColor: colors.black,
    ...shadows.xs,
  },
  new: {
    backgroundColor: colors.brandYellow,
    ...shadows.xs,
  },
  gender: {
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    paddingHorizontal: spacing.sm + 1,
    ...shadows.xs,
  },
  fastDelivery: {
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    paddingHorizontal: spacing.sm + 1,
    ...shadows.xs,
  },
  amber: {
    backgroundColor: colors.warningLight,
    borderWidth: 1,
    borderColor: colors.warningBorder,
  },
  neutral: {
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  success: {
    backgroundColor: colors.successLight,
    borderWidth: 1,
    borderColor: colors.successBorder,
  },
  destructive: {
    backgroundColor: colors.destructiveLight,
    borderWidth: 1,
    borderColor: colors.destructiveBorder,
  },
  text: {
    fontFamily: typography.fontFamily.black,
    fontSize: 10,
    letterSpacing: 0.45,
    textTransform: "uppercase",
    includeFontPadding: false,
  },
  discountText: {
    color: colors.black,
  },
  saleText: {
    color: colors.white,
  },
  trendingText: {
    color: colors.white,
  },
  newText: {
    color: colors.black,
  },
  genderText: {
    color: colors.brandInk,
    fontSize: 9,
  },
  fastDeliveryText: {
    color: colors.foreground,
    fontFamily: typography.fontFamily.bold,
    textTransform: "none",
    letterSpacing: 0,
    fontSize: 10,
  },
  amberText: {
    color: colors.warning,
  },
  neutralText: {
    color: colors.foreground,
  },
  successText: {
    color: colors.success,
  },
  destructiveText: {
    color: colors.error,
  },
});
