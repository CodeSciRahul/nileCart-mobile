import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";
import { router } from "expo-router";
import { ChevronLeft, Heart, Share2, ShoppingBag } from "lucide-react-native";
import { SPRING_POP, SPRING_SNAPPY, triggerHaptic } from "@/utils/haptics";
import { colors, radius, shadows, typography } from "@/theme";

type Props = {
  isWishlisted?: boolean;
  onToggleWishlist: () => void;
  onShare: () => void;
  cartCount?: number;
  visibility?: SharedValue<number>;
  interactive?: boolean;
};

export function ProductHeader({
  isWishlisted = false,
  onToggleWishlist,
  onShare,
  cartCount = 0,
  visibility,
  interactive = true,
}: Props) {
  const heartScale = useSharedValue(1);
  // ProductRoute already wraps ProductDetailScreen in SafeAreaView(edges=["top"]),
  // so y=0 sits right below the status bar; adding insets.top again double-offsets it.
  const topOffset = 12;
  const hideDistance = topOffset + 48;

  const heartAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }],
  }));

  const containerAnimStyle = useAnimatedStyle(() => {
    const v = visibility ? visibility.value : 1;
    return {
      opacity: v,
      transform: [
        { translateY: interpolate(v, [0, 1], [-hideDistance, 0]) },
      ],
    };
  });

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
      withSpring(1.28, SPRING_POP),
      withSpring(1, SPRING_SNAPPY)
    );
    onToggleWishlist();
  };

  const handleCart = () => {
    triggerHaptic("selection");
    router.push("/(tabs)/cart");
  };

  return (
    <Animated.View
      style={[styles.container, { top: topOffset }, containerAnimStyle]}
      pointerEvents={interactive ? "box-none" : "none"}
    >
      <Pressable
        accessibilityLabel="Go back"
        accessibilityRole="button"
        hitSlop={8}
        onPress={handleBack}
        style={({ pressed }) => [styles.backPill, pressed && styles.pressed]}
      >
        <ChevronLeft
          size={20}
          color={colors.foreground}
          strokeWidth={2.2}
          style={styles.backIcon}
        />
      </Pressable>

      <View style={styles.actionsGroup} pointerEvents="box-none">
        <Pressable
          accessibilityLabel="Share product"
          accessibilityRole="button"
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 2 }}
          onPress={() => {
            triggerHaptic("selection");
            onShare();
          }}
          style={({ pressed }) => [
            styles.groupSegment,
            pressed && styles.segmentPressed,
          ]}
        >
          <Share2 size={17} color={colors.foreground} strokeWidth={2} />
        </Pressable>

        <View style={styles.divider} pointerEvents="none" />

        <Pressable
          accessibilityLabel={
            isWishlisted ? "Remove from wishlist" : "Add to wishlist"
          }
          accessibilityRole="button"
          hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }}
          onPress={handleWishlist}
          style={({ pressed }) => [
            styles.groupSegment,
            isWishlisted && styles.segmentWishlisted,
            pressed && styles.segmentPressed,
          ]}
        >
          <Animated.View style={heartAnimStyle}>
            <Heart
              size={17}
              color={isWishlisted ? colors.destructive : colors.foreground}
              fill={isWishlisted ? colors.destructive : "transparent"}
              strokeWidth={2}
            />
          </Animated.View>
        </Pressable>

        <View style={styles.divider} pointerEvents="none" />

        <Pressable
          accessibilityLabel={`Shopping Bag with ${cartCount} items`}
          accessibilityRole="button"
          hitSlop={{ top: 6, bottom: 6, left: 2, right: 6 }}
          onPress={handleCart}
          style={({ pressed }) => [
            styles.groupSegment,
            pressed && styles.segmentPressed,
          ]}
        >
          <View style={styles.bagWrap}>
            <ShoppingBag size={17} color={colors.foreground} strokeWidth={2} />
            {cartCount > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {cartCount > 99 ? "99+" : cartCount}
                </Text>
              </View>
            ) : null}
          </View>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const SURFACE_BG =
  Platform.OS === "ios"
    ? "rgba(255, 255, 255, 0.90)"
    : "rgba(255, 255, 255, 0.94)";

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
  backPill: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: SURFACE_BG,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(17, 17, 17, 0.10)",
    alignItems: "center",
    justifyContent: "center",
    ...shadows.xs,
  },
  backIcon: {
    marginLeft: -1,
  },
  actionsGroup: {
    height: 38,
    borderRadius: radius.full,
    backgroundColor: SURFACE_BG,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(17, 17, 17, 0.10)",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 4,
    ...shadows.xs,
  },
  groupSegment: {
    width: 34,
    height: 32,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentWishlisted: {
    backgroundColor: "rgba(225, 29, 72, 0.10)",
  },
  segmentPressed: {
    backgroundColor: "rgba(17, 17, 17, 0.08)",
    transform: [{ scale: 0.94 }],
  },
  divider: {
    width: StyleSheet.hairlineWidth,
    height: 16,
    backgroundColor: "rgba(17, 17, 17, 0.12)",
    marginHorizontal: 1,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.94 }],
  },
  bagWrap: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -6,
    right: -7,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.brandInk,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3.5,
    borderWidth: 1.5,
    borderColor: colors.white,
  },
  badgeText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 8.5,
    color: colors.brandYellow,
    lineHeight: 10,
  },
});
