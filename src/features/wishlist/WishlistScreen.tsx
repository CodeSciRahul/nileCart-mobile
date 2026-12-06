import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Heart } from "lucide-react-native";
import { queryKeys } from "@/constants/queryKeys";
import { getPaymentConfig } from "@/services/checkoutService";
import { useWishlistQuery } from "@/hooks/useWishlist";
import { AppHeader } from "@/components/layout/AppHeader";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { ProductGrid } from "@/components/product/ProductGrid";
import { EmptyState, ErrorState } from "@/components/ui/EmptyState";
import { colors, radius, spacing, typography } from "@/theme";
import type { Product } from "@/types/models";

function WishlistContent() {
  const wishlistQuery = useWishlistQuery();
  const paymentConfigQuery = useQuery({
    queryKey: queryKeys.payment.config,
    queryFn: getPaymentConfig,
    staleTime: 5 * 60 * 1000,
  });
  const currency = paymentConfigQuery.data?.currency || "UGX";

  if (wishlistQuery.isError && !wishlistQuery.data) {
    return (
      <ErrorState
        description="Could not load your wishlist."
        onRetry={() => wishlistQuery.refetch()}
      />
    );
  }

  const products: Product[] =
    wishlistQuery.data?.products ||
    (wishlistQuery.data?.items || [])
      .map((item) => item.product)
      .filter((p): p is Product => Boolean(p));

  const headerComponent =
    products.length > 0 ? (
      <View style={styles.headerBlock}>
        <View style={styles.headerLeft}>
          <Text style={styles.eyebrow}>Saved Styles</Text>
          <Text style={styles.title}>My Wishlist</Text>
        </View>
        <View style={styles.countPill}>
          <Text style={styles.countText}>
            {products.length} {products.length === 1 ? "item" : "items"}
          </Text>
        </View>
      </View>
    ) : null;

  return (
    <ProductGrid
      products={products}
      loading={wishlistQuery.isLoading}
      error={wishlistQuery.isError}
      onRetry={() => wishlistQuery.refetch()}
      currency={currency}
      moveToBag
      ListHeaderComponent={headerComponent}
      ListEmptyComponent={
        <EmptyState
          dashed
          icon={<Heart size={28} color={colors.brandAmber} />}
          title="Your wishlist is empty"
          description="Tap the heart on products you love to save them here."
          actionLabel="Continue shopping"
          onAction={() => router.push("/(tabs)")}
        />
      }
      refreshing={wishlistQuery.isRefetching}
      onRefresh={() => wishlistQuery.refetch()}
    />
  );
}

export function WishlistScreen() {
  return (
    <View style={styles.screen}>
      <AppHeader title="Wishlist" showWishlist={false} />
      <ProtectedRoute
        redirectPath="/(tabs)/wishlist"
        title="Sign in to see wishlist"
        description="Save items you love and move them to your bag anytime."
      >
        <WishlistContent />
      </ProtectedRoute>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  headerBlock: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
  },
  headerLeft: {
    flex: 1,
  },
  eyebrow: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 1.6,
    color: colors.brandAmber,
  },
  title: {
    fontFamily: typography.fontFamily.black,
    fontSize: typography.size.xl,
    color: colors.foreground,
    marginTop: 2,
  },
  countPill: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  countText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11.5,
    color: colors.foreground,
  },
});
