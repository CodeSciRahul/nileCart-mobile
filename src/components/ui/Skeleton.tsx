import { useEffect } from "react";
import {
  StyleSheet,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { colors, gradients, radius, shadows, spacing } from "@/theme";

type SkeletonProps = {
  height?: number;
  width?: DimensionValue;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
};

export function Skeleton({
  height = 16,
  width = "100%",
  borderRadius = radius.md,
  style,
}: SkeletonProps) {
  const translateX = useSharedValue(-160);

  useEffect(() => {
    translateX.value = withRepeat(
      withTiming(260, {
        duration: 1250,
        easing: Easing.inOut(Easing.ease),
      }),
      -1,
      false
    );
  }, [translateX]);

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View style={[styles.base, { height, width, borderRadius }, style]}>
      <Animated.View style={[styles.shimmerWave, shimmerStyle]}>
        <GradientSurface
          colors={gradients.shimmer}
          direction="horizontal"
          borderRadius={borderRadius}
        />
      </Animated.View>
    </View>
  );
}

export function ProductCardSkeleton() {
  return (
    <View style={styles.card}>
      <View style={styles.productImage}>
        <Skeleton height={220} borderRadius={radius.lg} />
      </View>
      <View style={styles.body}>
        <Skeleton height={11} width="45%" borderRadius={radius.sm} />
        <Skeleton height={14} width="92%" borderRadius={radius.sm} />
        <Skeleton height={14} width="55%" borderRadius={radius.sm} />
        <Skeleton height={36} width="100%" borderRadius={radius.lg} style={styles.ctaSk} />
      </View>
    </View>
  );
}

export function CategoryCardSkeleton() {
  return (
    <View style={styles.categoryCard}>
      <Skeleton height={160} borderRadius={radius.xl} />
      <Skeleton height={13} width="68%" style={styles.categoryLabel} />
    </View>
  );
}

export function ListRowSkeleton() {
  return (
    <View style={styles.listRow}>
      <Skeleton width={68} height={84} borderRadius={radius.lg} />
      <View style={styles.listCopy}>
        <Skeleton height={12} width="35%" />
        <Skeleton height={14} width="85%" />
        <Skeleton height={14} width="50%" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.shimmerBase,
    overflow: "hidden",
  },
  shimmerWave: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 140,
  },
  card: {
    flex: 1,
    backgroundColor: colors.productCard,
    borderRadius: radius.xl,
    padding: spacing.xs + 2,
    ...shadows.card,
  },
  productImage: {
    aspectRatio: 3 / 4,
    overflow: "hidden",
    borderRadius: radius.lg,
  },
  body: {
    gap: spacing.xs + 2,
    paddingTop: spacing.sm + 2,
    paddingHorizontal: spacing.xs,
    paddingBottom: spacing.xs,
  },
  ctaSk: {
    marginTop: spacing.xs,
  },
  categoryCard: {
    flex: 1,
    alignItems: "center",
    gap: spacing.sm,
  },
  categoryLabel: {
    alignSelf: "center",
  },
  listRow: {
    flexDirection: "row",
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    marginBottom: spacing.sm,
    ...shadows.xs,
  },
  listCopy: {
    flex: 1,
    justifyContent: "center",
    gap: spacing.sm,
  },
});
