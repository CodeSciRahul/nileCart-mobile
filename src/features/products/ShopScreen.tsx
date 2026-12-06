import { useCallback, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useInfiniteQuery } from "@tanstack/react-query";
import { type FlashListRef } from "@shopify/flash-list";
import { ArrowUpDown, SlidersHorizontal, X } from "lucide-react-native";
import { getCategoryShop } from "@/services/categoryService";
import { getProducts } from "@/services/productService";
import { ProductGrid } from "@/components/product/ProductGrid";
import { ProductListFooter } from "@/components/product/ProductListFooter";
import { ShopSortSheet } from "@/components/shop/ShopSortSheet";
import { ShopFiltersSheet } from "@/components/shop/ShopFiltersSheet";
import { EmptyState } from "@/components/ui/EmptyState";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { triggerHaptic } from "@/utils/haptics";
import {
  buildShopQueryParams,
  countActiveFilters,
  DEFAULT_SHOP_FILTERS,
  getSortLabel,
  type ShopFilterState,
  toggleFilterValue,
} from "@/utils/shopFilters";
import { colors, gradients, radius, shadows, spacing, typography } from "@/theme";
import type { Category, CategoryShopResponse, Product } from "@/types/models";

const PAGE_SIZE = 12;
const GENDER_FALLBACK_SLUGS = new Set(["women", "men", "unisex"]);

function formatSlugFallback(value?: string) {
  if (!value) return "Shop";
  return value
    .replace(/-/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function ShopScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const normalizedSlug = String(slug || "all").trim();
  const listRef = useRef<FlashListRef<Product> | null>(null);

  const [filters, setFilters] = useState<ShopFilterState>(DEFAULT_SHOP_FILTERS);
  const [sortSheetOpen, setSortSheetOpen] = useState(false);
  const [filtersSheetOpen, setFiltersSheetOpen] = useState(false);

  const shopQuery = useInfiniteQuery<CategoryShopResponse>({
    queryKey: ["shop", normalizedSlug, filters],
    initialPageParam: 1,
    enabled: Boolean(normalizedSlug),
    queryFn: async ({ pageParam }) => {
      const pageNum = Number(pageParam) || 1;
      const params = buildShopQueryParams(filters, pageNum, PAGE_SIZE);
      const shopRes = await getCategoryShop(normalizedSlug, params);

      const isSyntheticEmptyScope =
        shopRes.category?._id === normalizedSlug &&
        !(shopRes.children?.length) &&
        !(shopRes.products?.length);

      if (
        isSyntheticEmptyScope &&
        GENDER_FALLBACK_SLUGS.has(normalizedSlug.toLowerCase())
      ) {
        const productParams: Record<string, string | number | boolean> = {
          gender: normalizedSlug.toLowerCase(),
          page: pageNum,
          limit: PAGE_SIZE,
          sort: filters.sort || "-createdAt",
        };
        if (filters.minPrice.trim()) productParams.minPrice = filters.minPrice.trim();
        if (filters.maxPrice.trim()) productParams.maxPrice = filters.maxPrice.trim();
        if (filters.isOnSale) productParams.isOnSale = "true";
        if (filters.isTrending) productParams.isTrending = "true";

        const fallbackRes = await getProducts(productParams);
        return {
          ...shopRes,
          products: fallbackRes.products || [],
          pagination: fallbackRes.pagination || {
            page: pageNum,
            limit: PAGE_SIZE,
            total: fallbackRes.products?.length || 0,
            pages: 1,
          },
        };
      }

      return shopRes;
    },
    getNextPageParam: (lastPage) => {
      const page = lastPage?.pagination?.page ?? 1;
      const pages = lastPage?.pagination?.pages ?? 1;
      return page < pages ? page + 1 : undefined;
    },
  });

  const firstPage = shopQuery.data?.pages?.[0];
  const lastPage = shopQuery.data?.pages?.[shopQuery.data.pages.length - 1];
  const category = firstPage?.category;
  const children = (firstPage?.children || []) as Category[];
  const facets = firstPage?.facets;
  const totalCount =
    lastPage?.pagination?.total ?? firstPage?.pagination?.total ?? 0;

  const products = useMemo(() => {
    const pages = shopQuery.data?.pages || [];
    const seen = new Set<string>();
    const merged: Product[] = [];
    for (const p of pages) {
      for (const item of p.products || []) {
        if (!item?._id || seen.has(item._id)) continue;
        seen.add(item._id);
        merged.push(item);
      }
    }
    return merged;
  }, [shopQuery.data?.pages]);

  const categoryName = category?.name || formatSlugFallback(normalizedSlug);
  const activeCount = countActiveFilters(filters);
  const hasFacetLists = Boolean(
    facets?.sizes?.length || facets?.colors?.length || facets?.brands?.length
  );

  const resetFilters = useCallback(() => {
    setFilters((prev) => ({
      ...DEFAULT_SHOP_FILTERS,
      sort: prev.sort,
    }));
  }, []);

  const handleEndReached = useCallback(() => {
    if (shopQuery.hasNextPage && !shopQuery.isFetchingNextPage) {
      shopQuery.fetchNextPage();
    }
  }, [shopQuery]);

  const listHeader = useMemo(
    () => (
      <View style={styles.headerWrap}>
        {/* Subcategory pills matching ShopPage.jsx */}
        {children.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.subcatRow}
          >
            <View style={[styles.subcatChip, styles.subcatChipActive]}>
              <GradientSurface
                colors={gradients.primaryCta}
                direction="horizontal"
                borderRadius={radius.full}
              />
              <Text style={[styles.subcatText, styles.subcatTextActive]}>
                {categoryName.toLowerCase().startsWith("all")
                  ? categoryName
                  : `All ${categoryName}`}
              </Text>
            </View>
            {children.map((child) => (
              <Pressable
                key={child._id}
                accessibilityRole="button"
                accessibilityLabel={`Browse ${child.name}`}
                onPress={() => {
                  triggerHaptic("selection");
                  router.push(`/shop/${child.slug}`);
                }}
                style={({ pressed }) => [
                  styles.subcatChip,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.subcatText}>{child.name}</Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}

        {/* Count + Sort & Filters Control Bar */}
        <View style={styles.controlsBar}>
          <Text style={styles.countText} numberOfLines={1}>
            {shopQuery.isLoading
              ? "Loading products..."
              : `${totalCount} product${totalCount === 1 ? "" : "s"}`}
            {shopQuery.isFetching &&
            !shopQuery.isLoading &&
            !shopQuery.isFetchingNextPage
              ? " · Sync"
              : ""}
          </Text>

          <View style={styles.controlButtons}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Sort by ${getSortLabel(filters.sort)}`}
              onPress={() => {
                triggerHaptic("selection");
                setSortSheetOpen(true);
              }}
              style={({ pressed }) => [
                styles.controlBtn,
                filters.sort !== "-createdAt" && styles.controlBtnActive,
                pressed && styles.pressed,
              ]}
            >
              <ArrowUpDown
                size={13}
                color={filters.sort !== "-createdAt" ? colors.brandYellow : colors.foreground}
                strokeWidth={2.2}
              />
              <Text
                style={[
                  styles.controlBtnText,
                  filters.sort !== "-createdAt" && styles.controlBtnTextActive,
                ]}
                numberOfLines={1}
              >
                {getSortLabel(filters.sort)}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open filters"
              onPress={() => {
                triggerHaptic("selection");
                setFiltersSheetOpen(true);
              }}
              style={({ pressed }) => [
                styles.controlBtn,
                activeCount > 0 && styles.controlBtnActive,
                pressed && styles.pressed,
              ]}
            >
              <SlidersHorizontal
                size={13}
                color={activeCount > 0 ? colors.brandYellow : colors.foreground}
                strokeWidth={2.2}
              />
              <Text
                style={[
                  styles.controlBtnText,
                  activeCount > 0 && styles.controlBtnTextActive,
                ]}
              >
                Filters
              </Text>
              {activeCount > 0 ? (
                <View style={styles.filterBadge}>
                  <Text style={styles.filterBadgeText}>{activeCount}</Text>
                </View>
              ) : null}
            </Pressable>
          </View>
        </View>

        {/* Active removable filter chips */}
        {activeCount > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.activeChipsRow}
          >
            {filters.minPrice || filters.maxPrice ? (
              <Pressable
                onPress={() =>
                  setFilters((prev) => ({
                    ...prev,
                    minPrice: "",
                    maxPrice: "",
                  }))
                }
                style={styles.activeChip}
              >
                <Text style={styles.activeChipText}>
                  Price: {filters.minPrice || "0"} – {filters.maxPrice || "Any"}
                </Text>
                <X size={12} color={colors.black} strokeWidth={2.4} />
              </Pressable>
            ) : null}

            {filters.isOnSale ? (
              <Pressable
                onPress={() =>
                  setFilters((prev) => ({ ...prev, isOnSale: false }))
                }
                style={styles.activeChip}
              >
                <Text style={styles.activeChipText}>On Sale</Text>
                <X size={12} color={colors.black} strokeWidth={2.4} />
              </Pressable>
            ) : null}

            {filters.isTrending ? (
              <Pressable
                onPress={() =>
                  setFilters((prev) => ({ ...prev, isTrending: false }))
                }
                style={styles.activeChip}
              >
                <Text style={styles.activeChipText}>Trending</Text>
                <X size={12} color={colors.black} strokeWidth={2.4} />
              </Pressable>
            ) : null}

            {filters.size.map((sz) => (
              <Pressable
                key={`sz-${sz}`}
                onPress={() =>
                  setFilters((prev) => ({
                    ...prev,
                    size: toggleFilterValue(prev.size, sz),
                  }))
                }
                style={styles.activeChip}
              >
                <Text style={styles.activeChipText}>Size: {sz}</Text>
                <X size={12} color={colors.black} strokeWidth={2.4} />
              </Pressable>
            ))}

            {filters.color.map((cl) => (
              <Pressable
                key={`cl-${cl}`}
                onPress={() =>
                  setFilters((prev) => ({
                    ...prev,
                    color: toggleFilterValue(prev.color, cl),
                  }))
                }
                style={styles.activeChip}
              >
                <Text style={styles.activeChipText}>{cl}</Text>
                <X size={12} color={colors.black} strokeWidth={2.4} />
              </Pressable>
            ))}

            {filters.brand.map((br) => (
              <Pressable
                key={`br-${br}`}
                onPress={() =>
                  setFilters((prev) => ({
                    ...prev,
                    brand: toggleFilterValue(prev.brand, br),
                  }))
                }
                style={styles.activeChip}
              >
                <Text style={styles.activeChipText}>{br}</Text>
                <X size={12} color={colors.black} strokeWidth={2.4} />
              </Pressable>
            ))}

            <Pressable onPress={resetFilters} style={styles.clearLinkWrap}>
              <Text style={styles.clearLink}>Clear all</Text>
            </Pressable>
          </ScrollView>
        ) : null}
      </View>
    ),
    [
      activeCount,
      categoryName,
      children,
      filters,
      resetFilters,
      shopQuery.isFetching,
      shopQuery.isFetchingNextPage,
      shopQuery.isLoading,
      totalCount,
    ]
  );

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: categoryName }} />

      <ProductGrid
        listRef={listRef}
        products={products}
        loading={shopQuery.isLoading}
        error={shopQuery.isError}
        onRetry={() => shopQuery.refetch()}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          activeCount > 0 ? (
            <EmptyState
              title="No matching products"
              description="Try adjusting your price, size, or color filters."
              actionLabel="Clear filters"
              onAction={resetFilters}
            />
          ) : undefined
        }
        ListFooterComponent={
          <ProductListFooter
            isFetchingNextPage={shopQuery.isFetchingNextPage}
            hasMore={Boolean(shopQuery.hasNextPage)}
            loadedCount={products.length}
            totalCount={totalCount}
            noun="products"
            onLoadMore={handleEndReached}
            onBackToTop={() =>
              listRef.current?.scrollToOffset({ offset: 0, animated: true })
            }
          />
        }
        onEndReached={handleEndReached}
        refreshing={shopQuery.isRefetching && !shopQuery.isFetchingNextPage}
        onRefresh={() => shopQuery.refetch()}
      />

      <ShopSortSheet
        visible={sortSheetOpen}
        value={filters.sort}
        onSelect={(nextSort) =>
          setFilters((prev) => ({ ...prev, sort: nextSort }))
        }
        onClose={() => setSortSheetOpen(false)}
      />

      <ShopFiltersSheet
        visible={filtersSheetOpen}
        facets={facets}
        filters={filters}
        supportsFacetLists={hasFacetLists}
        onApply={(nextFilters) => setFilters(nextFilters)}
        onClose={() => setFiltersSheetOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerWrap: {
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm + 2,
    gap: spacing.sm,
  },
  subcatRow: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  subcatChip: {
    paddingHorizontal: spacing.md + 2,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    overflow: "hidden",
    ...shadows.xs,
  },
  subcatChipActive: {
    backgroundColor: colors.brandInk,
  },
  subcatText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12,
    color: colors.foreground,
  },
  subcatTextActive: {
    fontFamily: typography.fontFamily.bold,
    color: colors.brandYellow,
  },
  controlsBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  countText: {
    flex: 1,
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12,
    color: colors.brandStone,
  },
  controlButtons: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  controlBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.white,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: 8,
    maxWidth: 155,
    ...shadows.xs,
  },
  controlBtnActive: {
    backgroundColor: colors.brandInk,
  },
  controlBtnText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12,
    color: colors.foreground,
    flexShrink: 1,
  },
  controlBtnTextActive: {
    color: colors.white,
  },
  filterBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: radius.full,
    backgroundColor: colors.brandYellow,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  filterBadgeText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    color: colors.black,
  },
  activeChipsRow: {
    gap: spacing.sm,
    alignItems: "center",
  },
  activeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  activeChipText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 11.5,
    color: colors.foreground,
  },
  clearLinkWrap: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
  },
  clearLink: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 12,
    color: colors.brandAmber,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.97 }],
  },
});
