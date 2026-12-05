import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowRight, Check, Heart, ShoppingBag, Zap } from "lucide-react-native";
import { colors, radius, shadows, typography } from "@/theme";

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

  return (
    <View
      style={[
        styles.bar,
        { paddingBottom: Math.max(insets.bottom, 12) },
      ]}
    >
      {/* Wishlist Quick Action */}
      <Pressable
        onPress={onToggleWishlist}
        style={[styles.wishlistBtn, isWishlisted && styles.wishlistBtnActive]}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={
          isWishlisted ? "Remove from wishlist" : "Add to wishlist"
        }
      >
        <Heart
          size={20}
          color={isWishlisted ? colors.destructive : colors.foreground}
          fill={isWishlisted ? colors.destructive : "transparent"}
          strokeWidth={2}
        />
      </Pressable>

      {/* Add to Bag OR View Bag CTA */}
      {addedSuccess ? (
        <Pressable
          onPress={onGoToBag}
          style={[styles.ctaBtn, styles.goToBagBtn]}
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
          onPress={onAddToCart}
          disabled={outOfStock || busy}
          style={[
            styles.ctaBtn,
            styles.addBagBtn,
            outOfStock && styles.disabledBtn,
          ]}
          accessibilityRole="button"
          accessibilityLabel={outOfStock ? "Out of stock" : "Add to bag"}
        >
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

      {/* Buy Now Direct Checkout CTA (Website Parity) */}
      {!outOfStock ? (
        <Pressable
          onPress={onBuyNow}
          disabled={busy}
          style={[styles.ctaBtn, styles.buyNowBtn, busy && styles.busyOpacity]}
          accessibilityRole="button"
          accessibilityLabel="Buy now"
        >
          {buyingNow ? (
            <ActivityIndicator size="small" color={colors.foreground} />
          ) : (
            <>
              <Zap size={16} color={colors.foreground} strokeWidth={2.2} />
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
    paddingHorizontal: 14,
    paddingTop: 10,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 10,
    ...shadows.lg,
  },
  wishlistBtn: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  wishlistBtnActive: {
    borderColor: colors.destructiveBorder,
    backgroundColor: colors.destructiveLight,
  },
  ctaBtn: {
    flex: 1,
    minHeight: 48,
    paddingVertical: 10,
    borderRadius: radius.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 8,
  },
  addBagBtn: {
    backgroundColor: colors.primary,
  },
  goToBagBtn: {
    backgroundColor: colors.success,
  },
  buyNowBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  disabledBtn: {
    backgroundColor: colors.disabledText,
  },
  busyOpacity: {
    opacity: 0.7,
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
    color: colors.foreground,
    letterSpacing: 0.2,
  },
});
