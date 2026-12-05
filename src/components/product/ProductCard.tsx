import { memo, useCallback, useMemo } from "react";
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
import { Heart, ShoppingBag } from "lucide-react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import type { Product } from "@/types/models";
import { queryKeys } from "@/constants/queryKeys";
import { getPaymentConfig } from "@/services/checkoutService";
import { getDiscountPercent, getProductImageUrls } from "@/utils/format";
import { SPRING_POP, SPRING_SNAPPY, triggerHaptic } from "@/utils/haptics";
import { AppImage } from "@/components/ui/AppImage";
import { Badge } from "@/components/ui/Badge";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { PriceDisplay } from "@/components/ui/PriceDisplay";
import { colors, gradients, radius, shadows, spacing, typography } from "@/theme";
import { useAddToCart } from "@/hooks/useCart";
import { useIsProductWishlisted, useToggleWishlist } from "@/hooks/useWishlist";
import { useUiStore } from "@/store/uiStore";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = {
  product: Product;
  currency?: string;
  isWishlisted?: boolean;
  moveToBag?: boolean;
};

function ProductCardComponent({
  product,
  currency: currencyProp,
  isWishlisted: isWishlistedProp,
  moveToBag = false,
}: Props) {
  const addToCart = useAddToCart();
  const toggleWishlist = useToggleWishlist();
  const isWishlisted = useIsProductWishlisted(product?._id, isWishlistedProp);
  const showToast = useUiStore((s) => s.showToast);
  const paymentConfigQuery = useQuery({
    queryKey: queryKeys.payment.config,
    queryFn: getPaymentConfig,
    staleTime: 5 * 60 * 1000,
    enabled: !currencyProp,
  });

  const cardScale = useSharedValue(1);
  const heartScale = useSharedValue(1);

  const cardAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: cardScale.value }],
  }));

  const heartAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }],
  }));

  const currency = currencyProp || paymentConfigQuery.data?.currency || "UGX";
  const imageUri = useMemo(() => getProductImageUrls(product)[0], [product]);
  const defaultVariant = useMemo(
    () =>
      product.variants?.find(
        (v) => typeof v.stock !== "number" || v.stock > 0
      ) ?? product.variants?.[0],
    [product.variants]
  );
  const price = product.price ?? defaultVariant?.price;
  const mrp = product.mrp ?? defaultVariant?.mrp;
  const discount =
    product.discountPercent ?? getDiscountPercent(price, mrp);
  const defaultSku = defaultVariant?.sku;
  const isOutOfStock = useMemo(
    () =>
      Boolean(product.variants?.length) &&
      product.variants!.every((v) => typeof v.stock === "number" && v.stock <= 0),
    [product.variants]
  );

  const openProduct = useCallback(() => {
    if (!product.slug) return;
    triggerHaptic("selection");
    router.push(`/product/${product.slug}`);
  }, [product.slug]);

  const onAdd = useCallback(async () => {
    if (!product._id || !defaultSku || addToCart.isPending || isOutOfStock) return;
    triggerHaptic("light");
    if (!moveToBag) {
      addToCart.mutate({
        productId: product._id,
        variantSku: defaultSku,
      });
      return;
    }

    try {
      await addToCart.mutateAsync({
        productId: product._id,
        variantSku: defaultSku,
        silent: true,
      });
      if (isWishlisted) {
        await toggleWishlist.mutateAsync(product._id);
      }
      showToast("Moved to bag", "success");
    } catch {
      /* hooks handle error toast */
    }
  }, [
    addToCart,
    defaultSku,
    isOutOfStock,
    isWishlisted,
    moveToBag,
    product._id,
    showToast,
    toggleWishlist,
  ]);

  const onWishlist = useCallback(() => {
    if (!product._id || toggleWishlist.isPending) return;
    triggerHaptic("medium");
    heartScale.value = withSequence(
      withSpring(1.32, SPRING_POP),
      withSpring(1, SPRING_SNAPPY)
    );
    toggleWishlist.mutate(product._id);
  }, [heartScale, product._id, toggleWishlist]);

  const ctaDisabled =
    addToCart.isPending ||
    toggleWishlist.isPending ||
    !defaultSku ||
    isOutOfStock;

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={product.title}
      onPressIn={() => {
        cardScale.value = withSpring(0.975, SPRING_SNAPPY);
      }}
      onPressOut={() => {
        cardScale.value = withSpring(1, SPRING_SNAPPY);
      }}
      onPress={openProduct}
      style={[styles.card, cardAnimStyle]}
    >
      <View style={styles.imageWrap}>
        <AppImage
          uri={imageUri}
          alt={product.title}
          fallbackLabel="No Product Image"
          recyclingKey={product._id}
          style={styles.image}
        />

        {(product.gender || discount > 0) ? (
          <View style={styles.topLeftBadges} pointerEvents="none">
            {product.gender ? (
              <Badge label={product.gender} variant="gender" />
            ) : null}
            {discount > 0 ? (
              <Badge label={`-${discount}%`} variant="discount" />
            ) : null}
          </View>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            isWishlisted ? "Remove from wishlist" : "Save to wishlist"
          }
          accessibilityState={{ selected: isWishlisted }}
          hitSlop={8}
          disabled={toggleWishlist.isPending}
          onPress={onWishlist}
          style={({ pressed }) => [
            styles.wishBtn,
            isWishlisted && styles.wishBtnActive,
            pressed && styles.wishBtnPressed,
          ]}
        >
          {toggleWishlist.isPending ? (
            <ActivityIndicator size="small" color={colors.brandAmber} />
          ) : (
            <Animated.View style={heartAnimStyle}>
              <Heart
                size={15}
                color={isWishlisted ? colors.destructive : colors.brandInk}
                fill={isWishlisted ? colors.destructive : "transparent"}
                strokeWidth={2.1}
              />
            </Animated.View>
          )}
        </Pressable>

        <View style={styles.bottomLeftBadge} pointerEvents="none">
          <Badge label="Fast delivery" variant="fastDelivery" />
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.infoBlock}>
          <Text style={styles.title} numberOfLines={2}>
            {product.title}
          </Text>

          <PriceDisplay
            price={price}
            mrp={mrp}
            discountPercent={discount}
            currency={currency}
            size="sm"
            discountStyle="pill"
          />
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            isOutOfStock
              ? "Out of stock"
              : moveToBag
                ? "Move to bag"
                : "Add to bag"
          }
          disabled={ctaDisabled}
          onPress={onAdd}
          android_ripple={
            !ctaDisabled && Platform.OS === "android"
              ? { color: "rgba(255, 255, 255, 0.18)" }
              : undefined
          }
          style={({ pressed }) => [
            styles.addBtn,
            (isOutOfStock || !defaultSku) && styles.addBtnDisabled,
            pressed && !ctaDisabled && styles.addBtnPressed,
          ]}
        >
          {!(isOutOfStock || !defaultSku) ? (
            <GradientSurface
              colors={gradients.primaryCta}
              direction="horizontal"
              borderRadius={radius.lg}
            />
          ) : null}

          {addToCart.isPending ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <ShoppingBag
              size={13}
              color={isOutOfStock ? colors.disabledText : colors.white}
              strokeWidth={2.1}
            />
          )}
          <Text
            style={[
              styles.addLabel,
              isOutOfStock && styles.addLabelDisabled,
            ]}
            numberOfLines={1}
          >
            {isOutOfStock
              ? "Out of Stock"
              : addToCart.isPending
                ? moveToBag
                  ? "Moving..."
                  : "Adding..."
                : moveToBag
                  ? "Move to Bag"
                  : "Add to Bag"}
          </Text>
        </Pressable>
      </View>
    </AnimatedPressable>
  );
}

export const ProductCard = memo(ProductCardComponent);

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.productCard,
    borderRadius: radius.xl,
    padding: spacing.xs + 2,
    ...shadows.card,
  },
  imageWrap: {
    aspectRatio: 3 / 4,
    backgroundColor: colors.imagePlaceholder,
    borderRadius: radius.lg,
    overflow: "hidden",
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  topLeftBadges: {
    position: "absolute",
    top: spacing.sm,
    left: spacing.sm,
    gap: spacing.xs,
    zIndex: 10,
  },
  wishBtn: {
    position: "absolute",
    top: spacing.sm,
    right: spacing.sm,
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
    ...shadows.sm,
  },
  wishBtnActive: {
    backgroundColor: colors.destructiveLight,
  },
  wishBtnPressed: {
    transform: [{ scale: 0.9 }],
  },
  bottomLeftBadge: {
    position: "absolute",
    bottom: spacing.sm,
    left: spacing.sm,
    zIndex: 10,
  },
  body: {
    flex: 1,
    justifyContent: "space-between",
    paddingTop: spacing.sm + 2,
    paddingHorizontal: spacing.xs,
    paddingBottom: spacing.xs,
    gap: spacing.sm,
  },
  infoBlock: {
    gap: spacing.xs,
  },
  title: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.foreground,
    minHeight: 34,
  },
  addBtn: {
    marginTop: spacing.xs,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 38,
    borderRadius: radius.lg,
    backgroundColor: colors.brandInk,
    paddingHorizontal: spacing.md,
    overflow: "hidden",
  },
  addBtnDisabled: {
    backgroundColor: colors.surface,
  },
  addBtnPressed: {
    opacity: 0.88,
  },
  addLabel: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11,
    letterSpacing: 0.65,
    textTransform: "uppercase",
    color: colors.white,
  },
  addLabelDisabled: {
    color: colors.disabledText,
  },
});
