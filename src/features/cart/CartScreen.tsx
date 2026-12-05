import { useMemo } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, ShieldCheck, ShoppingBag } from "lucide-react-native";
import { queryKeys } from "@/constants/queryKeys";
import { getPaymentConfig } from "@/services/checkoutService";
import {
  useCartQuery,
  useRemoveCartItem,
  useUpdateCartItem,
} from "@/hooks/useCart";
import { useToggleWishlist, useWishlistQuery } from "@/hooks/useWishlist";
import { useAuthStore } from "@/store/authStore";
import { useUiStore } from "@/store/uiStore";
import { AppHeader } from "@/components/layout/AppHeader";
import { CouponInput } from "@/features/checkout/CouponInput";
import { PriceSummary } from "@/components/checkout/PriceSummary";
import { BagItemCard } from "@/features/cart/components/BagItemCard";
import { EmptyState, ErrorState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { formatMoney } from "@/utils/format";
import { buildAuthHref } from "@/utils/navigation";
import { colors, radius, shadows, spacing, typography } from "@/theme";
import type { CartItem, ProductVariant } from "@/types/models";

export function CartScreen() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const authLoading = useAuthStore((s) => s.loading);
  const showToast = useUiStore((s) => s.showToast);

  const cartQuery = useCartQuery();
  const wishlistQuery = useWishlistQuery();
  const paymentConfigQuery = useQuery({
    queryKey: queryKeys.payment.config,
    queryFn: getPaymentConfig,
    staleTime: 5 * 60 * 1000,
  });
  const currency = paymentConfigQuery.data?.currency || "UGX";

  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();
  const toggleWishlist = useToggleWishlist();

  const items = (cartQuery.data?.cart?.items || cartQuery.data?.items || []) as CartItem[];

  const wishlistIds = useMemo(() => {
    const wItems = wishlistQuery.data?.items || [];
    const wProducts = wishlistQuery.data?.products || [];
    return new Set([
      ...wItems
        .map((i) => i.product?._id || i._id)
        .filter((v): v is string => Boolean(v)),
      ...wProducts.map((p) => p._id),
    ]);
  }, [wishlistQuery.data]);

  const itemCount =
    cartQuery.data?.itemCount ??
    items.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);

  const hasStockIssue = items.some((item) => {
    const variant =
      item.variant ||
      item.product?.variants?.find((v) => v?.sku === item.variantSku);
    if (!variant) return false;
    const stock = Number(variant.stock) || 0;
    return stock <= 0 || item.quantity > stock;
  });

  const handleQuantityChange = (
    item: CartItem,
    variant: ProductVariant | undefined,
    delta: number
  ) => {
    const nextQty = item.quantity + delta;
    if (nextQty < 1) return;

    const stock = variant ? Number(variant.stock) || 0 : undefined;
    if (delta > 0 && typeof stock === "number" && nextQty > stock) {
      showToast(`Only ${stock} in stock`, "error");
      return;
    }

    updateItem.mutate({
      itemId: item._id,
      quantity: nextQty,
    });
  };

  const handleRemove = (itemId: string) => {
    removeItem.mutate(itemId, {
      onSuccess: () => showToast("Item removed from bag", "success"),
    });
  };

  const handleSaveForLater = async (item: CartItem) => {
    const productId = item.product?._id;
    if (!productId || toggleWishlist.isPending || removeItem.isPending) {
      return;
    }

    try {
      const alreadySaved = wishlistIds.has(String(productId));
      if (!alreadySaved) {
        await toggleWishlist.mutateAsync(productId);
      }
      await removeItem.mutateAsync(item._id);
      showToast("Saved for later", "success");
    } catch {
      /* hooks handle error toast */
    }
  };

  if (authLoading) {
    return (
      <View style={styles.screen}>
        <AppHeader title="Bag" showBag={false} />
        <View style={styles.center}>
          <ActivityIndicator color={colors.brandAmber} />
        </View>
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View style={styles.screen}>
        <AppHeader title="Bag" showBag={false} />
        <EmptyState
          dashed
          icon={<ShoppingBag size={28} color={colors.brandAmber} />}
          title="Sign in to view your bag"
          description="Your bag syncs across devices once you're signed in."
          actionLabel="Sign in"
          onAction={() => router.push(buildAuthHref("/(tabs)/cart"))}
        />
      </View>
    );
  }

  if (cartQuery.isLoading) {
    return (
      <View style={styles.screen}>
        <AppHeader title="Bag" showBag={false} />
        <View style={styles.center}>
          <ActivityIndicator color={colors.brandAmber} />
          <Text style={styles.loadingText}>Loading your bag...</Text>
        </View>
      </View>
    );
  }

  if (cartQuery.isError) {
    return (
      <View style={styles.screen}>
        <AppHeader title="Bag" showBag={false} />
        <ErrorState
          description="Could not load your bag."
          onRetry={() => cartQuery.refetch()}
        />
      </View>
    );
  }

  if (!items.length) {
    return (
      <View style={styles.screen}>
        <AppHeader title="Bag" showBag={false} />
        <EmptyState
          dashed
          icon={<ShoppingBag size={28} color={colors.brandAmber} />}
          title="Your bag is empty"
          description="Looks like you haven't added anything yet. Explore new styles and fill your bag."
          actionLabel="Continue shopping"
          onAction={() => router.push("/(tabs)")}
        />
      </View>
    );
  }

  const totalAmount = cartQuery.data?.total ?? cartQuery.data?.subtotal ?? 0;

  return (
    <View style={styles.screen}>
      <AppHeader title="Bag" showBag={false} />

      <FlatList
        data={items}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={cartQuery.isRefetching}
            onRefresh={() => {
              void cartQuery.refetch();
              void paymentConfigQuery.refetch();
            }}
            tintColor={colors.brandAmber}
          />
        }
        ListHeaderComponent={
          <View style={styles.bagHeader}>
            <View>
              <Text style={styles.eyebrow}>Shopping Bag</Text>
              <Text style={styles.bagTitle}>
                Bag{" "}
                <Text style={styles.bagCount}>
                  ({itemCount} {itemCount === 1 ? "item" : "items"})
                </Text>
              </Text>
            </View>
            <Pressable
              onPress={() => router.push("/(tabs)")}
              hitSlop={8}
              style={styles.addMoreBtn}
            >
              <Text style={styles.addMoreText}>+ Add more</Text>
            </Pressable>
          </View>
        }
        renderItem={({ item }) => {
          const variant =
            item.variant ||
            item.product?.variants?.find((v) => v?.sku === item.variantSku);

          return (
            <BagItemCard
              item={item}
              variant={variant}
              currency={currency}
              updating={
                updateItem.isPending &&
                updateItem.variables?.itemId === item._id
              }
              removing={
                removeItem.isPending && removeItem.variables === item._id
              }
              saving={
                (toggleWishlist.isPending || removeItem.isPending) &&
                String(toggleWishlist.variables) ===
                  String(item.product?._id)
              }
              onQuantityChange={(delta) =>
                handleQuantityChange(item, variant, delta)
              }
              onRemove={() => handleRemove(item._id)}
              onSaveForLater={() => handleSaveForLater(item)}
            />
          );
        }}
        ListFooterComponent={
          <View style={styles.footerSections}>
            {hasStockIssue ? (
              <View style={styles.stockWarningBox}>
                <AlertCircle size={16} color={colors.error} />
                <Text style={styles.stockWarningText}>
                  Some items in your bag are out of stock or exceed available quantity. Please adjust before checkout.
                </Text>
              </View>
            ) : null}

            <View style={styles.summaryCard}>
              <CouponInput
                appliedCoupon={
                  cartQuery.data?.coupon?.code
                    ? {
                        code: cartQuery.data.coupon.code,
                        description: cartQuery.data.coupon.description,
                      }
                    : null
                }
                subtotal={cartQuery.data?.subtotal ?? 0}
                currency={currency}
                disabled={updateItem.isPending || removeItem.isPending}
              />

              <View style={styles.cardDivider} />

              <PriceSummary
                cart={cartQuery.data}
                items={items}
                currency={currency}
              />
            </View>

            <View style={styles.trustRow}>
              <ShieldCheck size={14} color={colors.success} />
              <Text style={styles.trustText}>
                Address & payment on the next step · 100% Authentic Products
              </Text>
            </View>
          </View>
        }
      />

      {/* Docked Sticky Checkout Footer (Non-overlapping flex layout) */}
      <View style={styles.dockedBar}>
        <View style={styles.dockedPriceCol}>
          <Text style={styles.dockedLabel}>Total Amount</Text>
          <Text style={styles.dockedTotal}>
            {formatMoney(totalAmount, currency)}
          </Text>
        </View>
        <View style={styles.dockedCtaCol}>
          <Button
            title="Place Order"
            disabled={hasStockIssue || updateItem.isPending || removeItem.isPending}
            onPress={() => router.push("/checkout")}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  loadingText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing["2xl"],
    gap: spacing.md,
  },
  bagHeader: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs,
  },
  eyebrow: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 1.6,
    color: colors.textSecondary,
  },
  bagTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.xl,
    color: colors.foreground,
    marginTop: 2,
  },
  bagCount: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.size.md,
    color: colors.textSecondary,
  },
  addMoreBtn: {
    paddingVertical: 4,
  },
  addMoreText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11.5,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    color: colors.foreground,
    textDecorationLine: "underline",
  },
  footerSections: {
    marginTop: spacing.xs,
    gap: spacing.md,
  },
  stockWarningBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.destructiveLight,
    borderWidth: 1,
    borderColor: colors.destructiveBorder,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  stockWarningText: {
    flex: 1,
    fontFamily: typography.fontFamily.medium,
    fontSize: 12,
    color: colors.error,
    lineHeight: 17,
  },
  summaryCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  cardDivider: {
    height: 1,
    backgroundColor: colors.border,
  },
  trustRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: spacing.xs,
  },
  trustText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  dockedBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    ...shadows.lg,
  },
  dockedPriceCol: {
    flex: 1,
  },
  dockedLabel: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 11,
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  dockedTotal: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 18,
    color: colors.foreground,
    marginTop: 1,
  },
  dockedCtaCol: {
    flex: 1.25,
  },
});
