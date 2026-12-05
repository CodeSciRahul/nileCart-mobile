import { memo } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { router } from "expo-router";
import { AppImage } from "@/components/ui/AppImage";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { SPRING_SNAPPY, triggerHaptic } from "@/utils/haptics";
import { getImageUrl } from "@/utils/format";
import { colors, gradients, radius, shadows, spacing, typography } from "@/theme";
import type { Category } from "@/types/models";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = {
  category: Category;
  variant?: "portrait" | "circle";
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

function CategoryCardComponent({
  category,
  variant = "portrait",
  onPress,
  style,
}: Props) {
  const uri = getImageUrl(category.image);
  const initial = category.name?.charAt(0)?.toUpperCase() || "N";
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    triggerHaptic("selection");
    if (onPress) {
      onPress();
      return;
    }
    if (category.slug) {
      router.push(`/shop/${category.slug}`);
    }
  };

  if (variant === "circle") {
    return (
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={category.name}
        onPressIn={() => {
          scale.value = withSpring(0.94, SPRING_SNAPPY);
        }}
        onPressOut={() => {
          scale.value = withSpring(1, SPRING_SNAPPY);
        }}
        onPress={handlePress}
        style={[styles.circleCard, animStyle, style]}
      >
        <View style={styles.circleRing}>
          <GradientSurface
            colors={gradients.storyRing}
            direction="diagonal"
            borderRadius={radius.full}
          />
          <View style={styles.circleInnerGap}>
            <View style={styles.circleFrame}>
              {uri ? (
                <AppImage uri={uri} alt={category.name} style={styles.circleImg} />
              ) : (
                <Text style={styles.circleInitial}>{initial}</Text>
              )}
            </View>
          </View>
        </View>
        <Text style={styles.circleTitle} numberOfLines={2}>
          {category.name}
        </Text>
      </AnimatedPressable>
    );
  }

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={category.name}
      onPressIn={() => {
        scale.value = withSpring(0.96, SPRING_SNAPPY);
      }}
      onPressOut={() => {
        scale.value = withSpring(1, SPRING_SNAPPY);
      }}
      onPress={handlePress}
      style={[styles.portraitCard, animStyle, style]}
    >
      <View style={styles.portraitFrame}>
        <AppImage
          uri={uri}
          alt={category.name}
          fallbackLabel={category.name}
          style={styles.portraitImg}
        />
        <GradientSurface
          colors={gradients.scrimDark}
          direction="vertical"
          style={styles.portraitScrim}
        />
        <Text style={styles.portraitOverlayTitle} numberOfLines={2}>
          {category.name}
        </Text>
      </View>
    </AnimatedPressable>
  );
}

export const CategoryCard = memo(CategoryCardComponent);

const styles = StyleSheet.create({
  portraitCard: {
    flex: 1,
  },
  portraitFrame: {
    width: "100%",
    aspectRatio: 3 / 4,
    borderRadius: radius.xl,
    overflow: "hidden",
    backgroundColor: colors.imagePlaceholder,
    position: "relative",
    ...shadows.card,
  },
  portraitImg: {
    width: "100%",
    height: "100%",
  },
  portraitScrim: {
    top: "45%",
  },
  portraitOverlayTitle: {
    position: "absolute",
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
    fontFamily: typography.fontFamily.bold,
    fontSize: 13.5,
    lineHeight: 18,
    color: colors.white,
    letterSpacing: -0.1,
  },
  circleCard: {
    alignItems: "center",
    gap: spacing.xs + 3,
  },
  circleRing: {
    width: 78,
    height: 78,
    borderRadius: radius.full,
    padding: 2.5,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    ...shadows.xs,
  },
  circleInnerGap: {
    width: "100%",
    height: "100%",
    borderRadius: radius.full,
    backgroundColor: colors.white,
    padding: 2.5,
    alignItems: "center",
    justifyContent: "center",
  },
  circleFrame: {
    width: "100%",
    height: "100%",
    borderRadius: radius.full,
    overflow: "hidden",
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
  },
  circleImg: {
    width: "100%",
    height: "100%",
  },
  circleInitial: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 22,
    color: colors.foreground,
  },
  circleTitle: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 11,
    lineHeight: 15,
    textAlign: "center",
    color: colors.foreground,
  },
});
