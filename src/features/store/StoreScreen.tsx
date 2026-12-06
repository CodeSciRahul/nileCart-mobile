import { useMemo } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Image } from "expo-image";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { MapPin, ShieldCheck, Star, Store } from "lucide-react-native";
import { ProductGrid } from "@/components/product/ProductGrid";
import { EmptyState, ErrorState } from "@/components/ui/EmptyState";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { ProductCardSkeleton, Skeleton } from "@/components/ui/Skeleton";
import { queryKeys } from "@/constants/queryKeys";
import { getPaymentConfig } from "@/services/checkoutService";
import { getProducts } from "@/services/productService";
import { getSellerBySlugOrId } from "@/services/sellerService";
import { triggerHaptic } from "@/utils/haptics";
import { colors, gradients, radius, shadows, spacing, typography } from "@/theme";
import type { Product } from "@/types/models";
import { getImageUrl } from "@/utils/format";

type Props = {
  slug: string;
};

export function StoreScreen({ slug }: Props) {
  const sellerQuery = useQuery({
    queryKey: queryKeys.sellers.bySlug(slug),
    queryFn: () => getSellerBySlugOrId(slug),
    enabled: Boolean(slug),
  });

  const seller = sellerQuery.data?.seller;
  const sellerId = seller?._id;

  const paymentConfigQuery = useQuery({
    queryKey: queryKeys.payment.config,
    queryFn: getPaymentConfig,
    staleTime: 5 * 60 * 1000,
  });
  const currency = paymentConfigQuery.data?.currency || "UGX";

  const productsQuery = useInfiniteQuery({
    queryKey: queryKeys.products.list({ seller: sellerId, limit: 12 }),
    queryFn: ({ pageParam = 1 }) =>
      getProducts({
        seller: sellerId as string,
        page: pageParam,
        limit: 12,
      }),
    enabled: Boolean(sellerId),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      const currentPage = lastPage.pagination?.page ?? lastPage.page ?? allPages.length;
      const totalPages = lastPage.pagination?.pages ?? lastPage.pages ?? 1;
      return currentPage < totalPages ? currentPage + 1 : undefined;
    },
  });

  const products = useMemo(() => {
    const pages = productsQuery.data?.pages || [];
    const seen = new Set<string>();
    const list: Product[] = [];
    pages.forEach((page) => {
      (page.products || []).forEach((item) => {
        if (!seen.has(item._id)) {
          seen.add(item._id);
          list.push(item);
        }
      });
    });
    return list;
  }, [productsQuery.data?.pages]);

  const totalProducts =
    productsQuery.data?.pages?.[0]?.pagination?.total ??
    productsQuery.data?.pages?.[0]?.total ??
    products.length;

  if (sellerQuery.isLoading) {
    return (
      <View style={styles.skeletonScreen}>
        <Skeleton height={140} borderRadius={radius.xl} />
        <Skeleton height={116} borderRadius={radius["2xl"]} style={styles.skeletonProfile} />
        <View style={styles.skeletonGrid}>
          <View style={styles.skeletonCell}>
            <ProductCardSkeleton />
          </View>
          <View style={styles.skeletonCell}>
            <ProductCardSkeleton />
          </View>
        </View>
      </View>
    );
  }

  if (sellerQuery.isError || !seller) {
    return (
      <View style={styles.center}>
        <ErrorState
          title="Storefront unavailable"
          description="We couldn't find this seller store right now."
          onRetry={() => sellerQuery.refetch()}
        />
      </View>
    );
  }

  const bannerUrl = getImageUrl(seller.banner);
  const logoUrl = getImageUrl(seller.logo);
  const locationParts = [
    seller.address?.city,
    seller.address?.state,
    seller.address?.country,
  ]
    .filter(Boolean)
    .join(", ");
  const ratingAvg = Number(seller.rating?.average) || 0;
  const ratingCount = Number(seller.rating?.count) || 0;
  const isVerified = seller.approvalStatus === "Approved";
  const monogram = seller.storeName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  const headerComponent = (
    <View style={styles.headerContainer}>
      {/* Store Cover Banner */}
      <View style={styles.bannerBox}>
        {bannerUrl ? (
          <Image
            source={{ uri: bannerUrl }}
            style={styles.bannerImage}
            contentFit="cover"
          />
        ) : (
          <View style={styles.bannerFallback}>
            <GradientSurface colors={gradients.obsidianPromo} direction="diagonal" />
            <Store size={32} color="rgba(255,255,255,0.32)" />
          </View>
        )}
      </View>

      {/* Store Identity Card */}
      <View style={styles.profileCard}>
        <View style={styles.profileTopRow}>
          <View style={styles.logoAvatar}>
            {logoUrl ? (
              <Image
                source={{ uri: logoUrl }}
                style={styles.logoImg}
                contentFit="cover"
              />
            ) : (
              <Text style={styles.monogramText}>{monogram || "NS"}</Text>
            )}
          </View>

          <View style={styles.titleBlock}>
            <View style={styles.nameRow}>
              <Text style={styles.storeName}>{seller.storeName}</Text>
              {isVerified ? (
                <View style={styles.verifiedPill}>
                  <ShieldCheck size={12} color={colors.success} />
                  <Text style={styles.verifiedText}>Verified</Text>
                </View>
              ) : null}
            </View>

            <View style={styles.metaLine}>
              <View style={styles.ratingInline}>
                <Star
                  size={13}
                  color={colors.brandAmber}
                  fill={colors.brandAmber}
                />
                <Text style={styles.ratingVal}>
                  {ratingAvg > 0 ? ratingAvg.toFixed(1) : "New"}
                  {ratingCount > 0 ? ` (${ratingCount})` : ""}
                </Text>
              </View>

              {locationParts ? (
                <View style={styles.locInline}>
                  <MapPin size={12} color={colors.textSecondary} />
                  <Text style={styles.locText} numberOfLines={1}>
                    {locationParts}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>

        {seller.description ? (
          <Text style={styles.storeDescription}>{seller.description}</Text>
        ) : null}

        <View style={styles.catalogCountBar}>
          <Text style={styles.catalogCountTitle}>Store Catalog</Text>
          <Text style={styles.catalogCountBadge}>
            {totalProducts} {totalProducts === 1 ? "item" : "items"}
          </Text>
        </View>
      </View>
    </View>
  );

  const footerComponent = productsQuery.hasNextPage ? (
    <View style={styles.loadMoreWrap}>
      <Pressable
        onPress={() => {
          triggerHaptic("selection");
          productsQuery.fetchNextPage();
        }}
        disabled={productsQuery.isFetchingNextPage}
        style={styles.loadMoreBtn}
      >
        {productsQuery.isFetchingNextPage ? (
          <ActivityIndicator size="small" color={colors.foreground} />
        ) : (
          <Text style={styles.loadMoreText}>Load More Products</Text>
        )}
      </Pressable>
    </View>
  ) : null;

  return (
    <View style={styles.screen}>
      <ProductGrid
        products={products}
        loading={productsQuery.isLoading}
        error={productsQuery.isError}
        onRetry={() => productsQuery.refetch()}
        currency={currency}
        ListHeaderComponent={headerComponent}
        ListFooterComponent={footerComponent}
        ListEmptyComponent={
          <EmptyState
            title="No products listed yet"
            description="Check back soon for new arrivals from this store."
          />
        }
        onEndReached={() => {
          if (productsQuery.hasNextPage && !productsQuery.isFetchingNextPage) {
            void productsQuery.fetchNextPage();
          }
        }}
        refreshing={productsQuery.isRefetching && !productsQuery.isFetchingNextPage}
        onRefresh={() => {
          void sellerQuery.refetch();
          void productsQuery.refetch();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  skeletonScreen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  skeletonProfile: {
    marginTop: -28,
    marginHorizontal: spacing.xs,
  },
  skeletonGrid: {
    flexDirection: "row",
    gap: spacing.sm + 2,
  },
  skeletonCell: {
    flex: 1,
  },
  center: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
  },
  headerContainer: {
    marginBottom: spacing.md,
  },
  bannerBox: {
    width: "100%",
    height: 140,
    backgroundColor: colors.black,
    borderRadius: radius.xl,
    overflow: "hidden",
  },
  bannerImage: {
    width: "100%",
    height: "100%",
  },
  bannerFallback: {
    width: "100%",
    height: "100%",
    backgroundColor: colors.brandInk,
    alignItems: "center",
    justifyContent: "center",
  },
  profileCard: {
    marginTop: -24,
    marginHorizontal: spacing.xs,
    backgroundColor: colors.card,
    borderRadius: radius["2xl"],
    padding: spacing.lg,
    gap: 12,
    ...shadows.card,
  },
  profileTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  logoAvatar: {
    width: 60,
    height: 60,
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    ...shadows.xs,
  },
  logoImg: {
    width: "100%",
    height: "100%",
  },
  monogramText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 20,
    color: colors.foreground,
  },
  titleBlock: {
    flex: 1,
    gap: 5,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  storeName: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 18,
    color: colors.foreground,
  },
  verifiedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.successLight,
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  verifiedText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 10.5,
    color: colors.success,
  },
  metaLine: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 12,
  },
  ratingInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  ratingVal: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12.5,
    color: colors.foreground,
  },
  locInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    flexShrink: 1,
  },
  locText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  storeDescription: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
  },
  catalogCountBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderSoft,
  },
  catalogCountTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 14,
    color: colors.foreground,
  },
  catalogCountBadge: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12,
    color: colors.textSecondary,
  },
  loadMoreWrap: {
    alignItems: "center",
    paddingVertical: 16,
  },
  loadMoreBtn: {
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    ...shadows.xs,
  },
  loadMoreText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 13,
    color: colors.foreground,
  },
});
