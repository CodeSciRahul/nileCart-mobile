import { useEffect, useMemo, useRef, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedScrollHandler,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { queryKeys } from "@/constants/queryKeys";
import { getProductBySlug } from "@/services/productService";
import { addCartItem, getCart } from "@/services/cartService";
import { getWishlist, toggleWishlist } from "@/services/wishlistService";
import { useAuthStore } from "@/store/authStore";
import { useUiStore } from "@/store/uiStore";
import { savePendingAuthIntent } from "@/store/authIntentStore";
import { colors, radius, spacing, typography } from "@/theme";
import type { Product, ProductVariant } from "@/types/models";
import {
  getBrandName,
  getColorKey,
  getColorOptions,
  getGalleryMedia,
  pickInitialVariant,
} from "@/utils/product";
import { CURRENCY_CONFIG, getDiscountPercent } from "@/utils/format";
import { shareProduct } from "@/utils/productShare";
import { navigateBackOrFallback } from "@/utils/navigation";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { ProductHeader } from "./components/ProductHeader";
import { ProductGallery } from "./components/ProductGallery";
import { ProductPriceBlock } from "./components/ProductPriceBlock";
import { ProductVariantsSelector } from "./components/ProductVariantsSelector";
import { ProductOffers } from "./components/ProductOffers";
import { ProductServices } from "./components/ProductServices";
import { ProductAccordion } from "./components/ProductAccordion";
import { ProductStoreSection } from "./components/ProductStoreSection";
import { ProductReviewsSection } from "./components/ProductReviewsSection";
import { ProductRelated } from "./components/ProductRelated";
import { ProductBottomBar } from "./components/ProductBottomBar";

type Props = {
  slug: string;
};

export function ProductDetailScreen({ slug }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const showToast = useUiStore((s) => s.showToast);

  const scrollRef = useRef<Animated.ScrollView>(null);
  const reviewsYRef = useRef(0);
  const storeYRef = useRef(0);

  const lastScrollY = useSharedValue(0);
  const headerVisibility = useSharedValue(1);
  const [headerInteractive, setHeaderInteractive] = useState(true);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      const y = Math.max(0, event.contentOffset.y);
      const dy = y - lastScrollY.value;
      const maxScroll = Math.max(
        0,
        event.contentSize.height - event.layoutMeasurement.height
      );

      // Ignore bottom rubber-band bounce so the header doesn't flicker at page end
      if (maxScroll > 20 && y >= maxScroll - 2) {
        lastScrollY.value = y;
        return;
      }

      if (y <= 20) {
        if (headerVisibility.value !== 1) {
          headerVisibility.value = withTiming(1, {
            duration: 220,
            easing: Easing.out(Easing.cubic),
          });
          runOnJS(setHeaderInteractive)(true);
        }
        lastScrollY.value = y;
        return;
      }

      if (dy > 8 && y > 40) {
        if (headerVisibility.value !== 0) {
          headerVisibility.value = withTiming(0, {
            duration: 200,
            easing: Easing.out(Easing.cubic),
          });
          runOnJS(setHeaderInteractive)(false);
        }
        lastScrollY.value = y;
      } else if (dy < -8) {
        if (headerVisibility.value !== 1) {
          headerVisibility.value = withTiming(1, {
            duration: 220,
            easing: Easing.out(Easing.cubic),
          });
          runOnJS(setHeaderInteractive)(true);
        }
        lastScrollY.value = y;
      }
    },
  });

  const [selectedSku, setSelectedSku] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [addedSuccess, setAddedSuccess] = useState(false);

  const productQuery = useQuery({
    queryKey: queryKeys.products.detail(slug),
    queryFn: () => getProductBySlug(slug),
    enabled: Boolean(slug),
  });

  const currency = CURRENCY_CONFIG.currency;

  const cartQuery = useQuery({
    queryKey: queryKeys.cart,
    queryFn: getCart,
    enabled: isAuthenticated,
  });

  const wishlistQuery = useQuery({
    queryKey: queryKeys.wishlist,
    queryFn: getWishlist,
    enabled: isAuthenticated,
  });

  const product = productQuery.data?.product as Product | undefined;
  const similarProducts = productQuery.data?.similarProducts;
  const variants = (product?.variants || []) as ProductVariant[];

  // Auto-select initial in-stock variant matching website pickInitialVariant
  useEffect(() => {
    const initial = pickInitialVariant(variants);
    setSelectedSku(initial?.sku || null);
    setQuantity(1);
    setAddedSuccess(false);
  }, [product?._id, slug]);

  const colorGroups = useMemo(() => getColorOptions(variants), [variants]);

  const selectedVariant = useMemo(() => {
    if (!variants.length) return null;
    if (selectedSku) {
      const exact = variants.find((v) => v.sku === selectedSku);
      if (exact) return exact;
    }
    return pickInitialVariant(variants);
  }, [variants, selectedSku]);

  const activeColorKey = useMemo(() => {
    if (selectedVariant) {
      return getColorKey(selectedVariant);
    }
    return colorGroups[0]?.key || "default";
  }, [selectedVariant, colorGroups]);

  const sizeVariants = useMemo(() => {
    const group = colorGroups.find((g) => g.key === activeColorKey);
    return group ? group.variants : variants;
  }, [colorGroups, activeColorKey, variants]);

  const activeVariant = selectedVariant || sizeVariants[0] || null;

  const activePrice = activeVariant?.price ?? product?.price;
  const activeMrp = activeVariant?.mrp ?? product?.mrp;
  const discountPercent =
    product?.discountPercent ?? getDiscountPercent(activePrice, activeMrp);

  const media = useMemo(() => {
    if (!product) return [];
    return getGalleryMedia(product, activeVariant);
  }, [product, activeVariant]);

  const activeStock = Number(activeVariant?.stock) || 0;
  const maxQuantity = activeStock > 0 ? Math.min(activeStock, 10) : 1;
  const outOfStock = Boolean(variants.length > 0 && activeStock <= 0);

  // Clamp quantity cleanly if selected SKU changes
  useEffect(() => {
    setQuantity((prev) => Math.max(1, Math.min(maxQuantity, prev)));
  }, [maxQuantity, activeVariant?.sku]);

  const wishlistIds = useMemo(() => {
    const items = wishlistQuery.data?.items || [];
    const products = wishlistQuery.data?.products || [];
    return new Set([
      ...items
        .map((item) => item.product?._id || item._id)
        .filter((v): v is string => Boolean(v)),
      ...products.map((p) => p._id),
    ]);
  }, [wishlistQuery.data]);

  const isWishlisted = Boolean(product && wishlistIds.has(product._id));

  const cartCount = useMemo(() => {
    if (!cartQuery.data) return 0;
    const list = cartQuery.data.items || cartQuery.data.cart?.items || [];
    return list.reduce((sum, item) => sum + (item.quantity || 1), 0);
  }, [cartQuery.data]);

  const addMutation = useMutation({
    mutationFn: ({
      productId,
      sku,
      qty,
    }: {
      productId: string;
      sku: string;
      qty: number;
    }) => addCartItem(productId, sku, qty),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      setAddedSuccess(true);
      showToast("Added to shopping bag", "success");
    },
    onError: (err: unknown) => {
      showToast(
        err instanceof Error ? err.message : "Could not add item to bag",
        "error"
      );
    },
  });

  const buyNowMutation = useMutation({
    mutationFn: ({
      productId,
      sku,
      qty,
    }: {
      productId: string;
      sku: string;
      qty: number;
    }) => addCartItem(productId, sku, qty),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      router.push("/checkout");
    },
    onError: (err: unknown) => {
      showToast(
        err instanceof Error ? err.message : "Could not proceed to checkout",
        "error"
      );
    },
  });

  const wishlistMutation = useMutation({
    mutationFn: (productId: string) => toggleWishlist(productId),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.wishlist });
      showToast(
        res?.inWishlist === false ? "Removed from wishlist" : "Added to wishlist",
        "success"
      );
    },
    onError: (err: unknown) => {
      showToast(
        err instanceof Error ? err.message : "Could not update wishlist",
        "error"
      );
    },
  });

  const handleSelectColor = (key: string) => {
    const targetGroup = colorGroups.find((g) => g.key === key);
    if (!targetGroup) return;
    const candidate =
      targetGroup.variants.find((v) => (Number(v.stock) || 0) > 0) ||
      targetGroup.variants[0];
    if (candidate) {
      setSelectedSku(candidate.sku);
      setQuantity(1);
      setAddedSuccess(false);
    }
  };

  const handleSelectSku = (sku: string) => {
    setSelectedSku(sku);
    setAddedSuccess(false);
  };

  const resolveSelectedSku = (): string | null => {
    if (!product) return null;
    if (outOfStock) {
      showToast("Selected option is out of stock", "error");
      return null;
    }
    const resolved = activeVariant?.sku || variants[0]?.sku || "";
    if (!resolved) {
      showToast("No purchasable variant available", "error");
      return null;
    }
    return resolved;
  };

  const handleAddToBag = () => {
    if (!product) return;
    const sku = resolveSelectedSku();
    if (!sku) return;

    if (!isAuthenticated) {
      savePendingAuthIntent({
        actionId: "ADD_TO_CART",
        payload: { productId: product._id, variantSku: sku, quantity },
      });
      showToast("Please sign in to add items to your bag");
      router.push(`/auth?redirect=${encodeURIComponent(`/product/${slug}`)}`);
      return;
    }

    addMutation.mutate({
      productId: product._id,
      sku,
      qty: quantity,
    });
  };

  const handleBuyNow = () => {
    if (!product) return;
    const sku = resolveSelectedSku();
    if (!sku) return;

    if (!isAuthenticated) {
      savePendingAuthIntent({
        actionId: "BUY_NOW",
        payload: { productId: product._id, variantSku: sku, quantity },
      });
      showToast("Please sign in to complete your order");
      router.push(`/auth?redirect=${encodeURIComponent("/checkout")}`);
      return;
    }

    buyNowMutation.mutate({
      productId: product._id,
      sku,
      qty: quantity,
    });
  };

  const handleToggleWishlist = () => {
    if (!product) return;

    if (!isAuthenticated) {
      savePendingAuthIntent({
        actionId: "WISHLIST",
        payload: { productId: product._id },
      });
      showToast("Please sign in to save items to your wishlist");
      router.push(`/auth?redirect=${encodeURIComponent(`/product/${slug}`)}`);
      return;
    }

    wishlistMutation.mutate(product._id);
  };

  const handleShare = async () => {
    if (!product) return;
    await shareProduct({
      product,
      selectedVariant: activeVariant,
      colorCount: colorGroups.length,
      sizes: sizeVariants
        .map((v) => v.size)
        .filter((s): s is string => Boolean(s)),
      currency,
    });
  };

  const scrollToReviews = () => {
    if (reviewsYRef.current > 0) {
      scrollRef.current?.scrollTo({
        y: Math.max(0, reviewsYRef.current - 16),
        animated: true,
      });
    }
  };

  if (productQuery.isLoading) {
    const heroHeight = Math.min(Math.round(width * 1.25), Math.round(height * 0.58));
    return (
      <View style={styles.screen}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.skeletonWrap}>
          <Skeleton width={width} height={heroHeight} borderRadius={0} />
          <View style={styles.skeletonCards}>
            <Skeleton height={152} borderRadius={radius["2xl"]} />
            <Skeleton height={180} borderRadius={radius["2xl"]} />
            <Skeleton height={120} borderRadius={radius["2xl"]} />
          </View>
        </ScrollView>
      </View>
    );
  }

  if (productQuery.isError || !product) {
    return (
      <View style={styles.center}>
        <Text style={styles.errTitle}>Product not found</Text>
        <Text style={styles.errSub}>
          This item may have been removed or is temporarily unavailable.
        </Text>
        <View style={styles.errorActions}>
          <Button title="Go Back" onPress={() => navigateBackOrFallback("/(tabs)")} />
        </View>
      </View>
    );
  }

  const ratingAvg =
    typeof product.rating === "object"
      ? Number(product.rating?.average) || 0
      : Number(product.rating) || 0;
  const ratingCount =
    typeof product.rating === "object"
      ? Number(product.rating?.count) || 0
      : Number(product.reviewCount) || 0;

  return (
    <View style={[styles.screen, { paddingTop: 0 }]}>
      <ProductHeader
        isWishlisted={isWishlisted}
        onToggleWishlist={handleToggleWishlist}
        onShare={handleShare}
        cartCount={cartCount}
        visibility={headerVisibility}
        interactive={headerInteractive}
      />

      <Animated.ScrollView
        ref={scrollRef}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 24 },
        ]}
      >
        <ProductGallery
          images={media}
          title={product.title}
          discountPercent={discountPercent}
          isOnSale={Boolean(product.isOnSale)}
          isTrending={Boolean(product.isTrending)}
          isNewArrival={Boolean(product.isNewArrival)}
        />

        <ProductPriceBlock
          brand={getBrandName(product.brand)}
          categoryName={product.category?.name}
          categorySlug={product.category?.slug}
          title={product.title}
          price={activePrice}
          mrp={activeMrp}
          currency={currency}
          isNewArrival={Boolean(product.isNewArrival)}
          ratingAverage={ratingAvg}
          reviewCount={ratingCount}
          onPressReviews={scrollToReviews}
        />

        <ProductVariantsSelector
          colorGroups={colorGroups}
          selectedColorKey={activeColorKey}
          onSelectColor={handleSelectColor}
          sizeVariants={sizeVariants}
          selectedSku={selectedSku}
          activeVariant={activeVariant}
          onSelectSku={handleSelectSku}
          quantity={quantity}
          maxQuantity={maxQuantity}
          onChangeQuantity={setQuantity}
        />

        <ProductOffers />

        <ProductServices
          productId={product._id}
          sellerId={
            typeof product.seller === "object"
              ? product.seller?._id
              : product.seller
          }
        />

        <ProductAccordion
          product={product}
          activeVariant={activeVariant}
          onPressSeller={
            product.seller?.storeSlug
              ? () =>
                  router.push(
                    `/store/${encodeURIComponent(product.seller!.storeSlug)}` as never
                  )
              : undefined
          }
        />

        {product.seller?.storeName ? (
          <View
            onLayout={(e) => {
              storeYRef.current = e.nativeEvent.layout.y;
            }}
          >
            <ProductStoreSection seller={product.seller} />
          </View>
        ) : null}

        <View
          onLayout={(e) => {
            reviewsYRef.current = e.nativeEvent.layout.y;
          }}
        >
          <ProductReviewsSection
            productId={product._id}
            ratingAverage={ratingAvg}
            reviewCount={ratingCount}
          />
        </View>

        <ProductRelated
          categoryId={product.category?._id}
          currentProductId={product._id}
          similarProducts={similarProducts}
          currency={currency}
        />
      </Animated.ScrollView>

      <ProductBottomBar
        isWishlisted={isWishlisted}
        onToggleWishlist={handleToggleWishlist}
        onAddToCart={handleAddToBag}
        onBuyNow={handleBuyNow}
        onGoToBag={() => router.push("/(tabs)/cart")}
        addingToCart={addMutation.isPending}
        buyingNow={buyNowMutation.isPending}
        addedSuccess={addedSuccess}
        outOfStock={outOfStock}
        cartCount={cartCount}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    gap: spacing.md,
  },
  skeletonWrap: {
    gap: spacing.md,
    paddingBottom: spacing["2xl"],
  },
  skeletonCards: {
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  center: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  errTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 18,
    color: colors.foreground,
    marginBottom: 6,
  },
  errSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 13.5,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 16,
  },
  errorActions: {
    width: 160,
  },
});
