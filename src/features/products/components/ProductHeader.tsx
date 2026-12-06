import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronLeft, Heart, Share2, ShoppingBag } from "lucide-react-native";
import { SPRING_POP, SPRING_SNAPPY, triggerHaptic } from "@/utils/haptics";
import { colors, radius, shadows, typography } from "@/theme";

type Props = {
  isWishlisted?: boolean;
  onToggleWishlist: () => void;
  onShare: () => void;
  cartCount?: number;
};

export function ProductHeader({
  isWishlisted = false,
  onToggleWishlist,
  onShare,
  cartCount = 0,
}: Props) {
  const insets = useSafeAreaInsets();
  const heartScale = useSharedValue(1);

  const heartAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }],
  }));

  const handleBack = () => {
    triggerHaptic("selection");
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)");
    }
  };

  const handleWishlist = () => {
    triggerHaptic("medium");
    heartScale.value = withSequence(
      withSpring(1.3, SPRING_POP),
      withSpring(1, SPRING_SNAPPY)
    );
    onToggleWishlist();
  };

  const handleCart = () => {
    triggerHaptic("selection");
    router.push("/(tabs)/cart");
  };

  return (
    <View
      style={[styles.container, { top: Math.max(insets.top, 8) + 6 }]}
      pointerEvents="box-none"
    >
      <Pressable
        accessibilityLabel="Go back"
        accessibilityRole="button"
        hitSlop={8}
        onPress={handleBack}
        style={({ pressed }) => [styles.iconCircle, pressed && styles.pressed]}
      >
        <ChevronLeft size={21} color={colors.foreground} strokeWidth={2.2} />
      </Pressable>

      <View style={styles.rightActions} pointerEvents="box-none">
        <Pressable
          accessibilityLabel="Share product"
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => {
            triggerHaptic("selection");
            onShare();
          }}
          style={({ pressed }) => [styles.iconCircle, pressed && styles.pressed]}
        >
          <Share2 size={18} color={colors.foreground} strokeWidth={2} />
        </Pressable>

        <Pressable
          accessibilityLabel={
            isWishlisted ? "Remove from wishlist" : "Add to wishlist"
          }
          accessibilityRole="button"
          hitSlop={8}
          onPress={handleWishlist}
          style={({ pressed }) => [
            styles.iconCircle,
            isWishlisted && styles.iconCircleWishlisted,
            pressed && styles.pressed,
          ]}
        >
          <Animated.View style={heartAnimStyle}>
            <Heart
              size={18}
              color={isWishlisted ? colors.destructive : colors.foreground}
              fill={isWishlisted ? colors.destructive : "transparent"}
              strokeWidth={2}
            />
          </Animated.View>
        </Pressable>

        <Pressable
          accessibilityLabel={`Shopping Bag with ${cartCount} items`}
          accessibilityRole="button"
          hitSlop={8}
          onPress={handleCart}
          style={({ pressed }) => [styles.iconCircle, pressed && styles.pressed]}
        >
          <ShoppingBag size={18} color={colors.foreground} strokeWidth={2} />
          {cartCount > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {cartCount > 99 ? "99+" : cartCount}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 12,
    left: 0,
    right: 0,
    zIndex: 30,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    backgroundColor: "transparent",
  },
  rightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    alignItems: "center",
    justifyContent: "center",
    ...shadows.md,
  },
  iconCircleWishlisted: {
    backgroundColor: colors.destructiveLight,
  },
  pressed: {
    opacity: 0.84,
    transform: [{ scale: 0.94 }],
  },
  badge: {
    position: "absolute",
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.brandInk,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: colors.white,
  },
  badgeText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 9,
    color: colors.brandYellow,
    lineHeight: 11,
  },
});
