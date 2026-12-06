import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowRight, Check, Heart, ShoppingBag, Zap } from "lucide-react-native";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { SPRING_POP, SPRING_SNAPPY, triggerHaptic } from "@/utils/haptics";
import { colors, gradients, radius, shadows, spacing, typography } from "@/theme";

type Props = {
  isWishlisted?: boolean;
  onToggleWishlist: () => void;
  onAddToCart: () => void;
  onBuyNow: () => void;
  onGoToBag: () => void;
  addingToCart?: boolean;
  buyingNow?: boolean;
  addedSuccess?: boolean;
  outOfStock?: boolean;
  cartCount?: number;
};

export function ProductBottomBar({
  isWishlisted = false,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onGoToBag,
  addingToCart = false,
  buyingNow = false,
  addedSuccess = false,
  outOfStock = false,
}: Props) {
  const insets = useSafeAreaInsets();
  const busy = addingToCart || buyingNow;
  const heartScale = useSharedValue(1);

  const heartAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }],
  }));

  const handleWishlist = () => {
    triggerHaptic("medium");
    heartScale.value = withSequence(
      withSpring(1.3, SPRING_POP),
      withSpring(1, SPRING_SNAPPY)
    );
    onToggleWishlist();
  };

  return (
    <View
      style={[
        styles.bar,
        { paddingBottom: Math.max(insets.bottom, 12) },
      ]}
    >
      <Pressable
        onPress={handleWishlist}
        style={({ pressed }) => [
          styles.wishlistBtn,
          isWishlisted && styles.wishlistBtnActive,
          pressed && styles.pressed,
        ]}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={
          isWishlisted ? "Remove from wishlist" : "Add to wishlist"
        }
      >
        <Animated.View style={heartAnimStyle}>
          <Heart
            size={20}
            color={isWishlisted ? colors.destructive : colors.foreground}
            fill={isWishlisted ? colors.destructive : "transparent"}
            strokeWidth={2}
          />
        </Animated.View>
      </Pressable>

      {addedSuccess ? (
        <Pressable
          onPress={() => {
            triggerHaptic("selection");
            onGoToBag();
          }}
          style={({ pressed }) => [
            styles.ctaBtn,
            styles.goToBagBtn,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="View shopping bag"
        >
          <Check size={17} color={colors.white} strokeWidth={2.5} />
          <Text
            style={styles.primaryCtaText}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
            maxFontSizeMultiplier={1.2}
          >
            View Bag
          </Text>
          <ArrowRight size={15} color={colors.white} strokeWidth={2.4} />
        </Pressable>
      ) : (
        <Pressable
          onPress={() => {
            triggerHaptic("medium");
            onAddToCart();
          }}
          disabled={outOfStock || busy}
          android_ripple={
            !outOfStock && !busy && Platform.OS === "android"
              ? { color: "rgba(255, 255, 255, 0.18)" }
              : undefined
          }
          style={({ pressed }) => [
            styles.ctaBtn,
            styles.addBagBtn,
            outOfStock && styles.disabledBtn,
            pressed && !outOfStock && !busy && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel={outOfStock ? "Out of stock" : "Add to bag"}
        >
          {!outOfStock ? (
            <GradientSurface
              colors={gradients.primaryCta}
              direction="horizontal"
              borderRadius={radius.xl}
            />
          ) : null}
          {addingToCart ? (
            <ActivityIndicator size="small" color={colors.primaryForeground} />
          ) : (
            <>
              <ShoppingBag
                size={17}
                color={colors.primaryForeground}
                strokeWidth={2}
              />
              <Text
                style={styles.primaryCtaText}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.78}
                maxFontSizeMultiplier={1.2}
              >
                {outOfStock ? "Out of Stock" : "Add to Bag"}
              </Text>
            </>
          )}
        </Pressable>
      )}

      {!outOfStock ? (
        <Pressable
          onPress={() => {
            triggerHaptic("medium");
            onBuyNow();
          }}
          disabled={busy}
          android_ripple={
            !busy && Platform.OS === "android"
              ? { color: "rgba(17, 17, 17, 0.12)" }
              : undefined
          }
          style={({ pressed }) => [
            styles.ctaBtn,
            styles.buyNowBtn,
            busy && styles.busyOpacity,
            pressed && !busy && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Buy now"
        >
          <GradientSurface
            colors={gradients.yellowCta}
            direction="horizontal"
            borderRadius={radius.xl}
          />
          {buyingNow ? (
            <ActivityIndicator size="small" color={colors.brandInk} />
          ) : (
            <>
              <Zap size={16} color={colors.brandInk} strokeWidth={2.2} />
              <Text
                style={styles.buyNowText}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.78}
                maxFontSizeMultiplier={1.2}
              >
                Buy Now
              </Text>
            </>
          )}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingTop: 10,
    backgroundColor: colors.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderSoft,
    gap: 10,
    ...shadows.floating,
  },
  wishlistBtn: {
    width: 48,
    height: 48,
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
  },
  wishlistBtnActive: {
    backgroundColor: colors.destructiveLight,
  },
  ctaBtn: {
    flex: 1,
    minHeight: 48,
    paddingVertical: 10,
    borderRadius: radius.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 8,
    overflow: "hidden",
  },
  addBagBtn: {
    backgroundColor: colors.primary,
  },
  goToBagBtn: {
    backgroundColor: colors.success,
  },
  buyNowBtn: {
    backgroundColor: colors.brandYellow,
    ...shadows.xs,
  },
  disabledBtn: {
    backgroundColor: colors.disabledText,
  },
  busyOpacity: {
    opacity: 0.7,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.97 }],
  },
  primaryCtaText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 13.5,
    color: colors.primaryForeground,
    letterSpacing: 0.2,
  },
  buyNowText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 13.5,
    color: colors.brandInk,
    letterSpacing: 0.2,
  },
});
