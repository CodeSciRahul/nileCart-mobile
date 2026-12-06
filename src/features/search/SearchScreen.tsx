import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { type FlashListRef } from "@shopify/flash-list";
import { ArrowUpDown, Search, X } from "lucide-react-native";
import { queryKeys } from "@/constants/queryKeys";
import { DEPARTMENT_LABELS, DEPARTMENT_ORDER } from "@/constants";
import { searchProducts } from "@/services/productService";
import { getSubCategories } from "@/services/categoryService";
import { Input } from "@/components/ui/Input";
import { ProductGrid } from "@/components/product/ProductGrid";
import { ProductListFooter } from "@/components/product/ProductListFooter";
import { ShopSortSheet } from "@/components/shop/ShopSortSheet";
import { triggerHaptic } from "@/utils/haptics";
import { getSortLabel } from "@/utils/shopFilters";
import { colors, radius, shadows, spacing, textStyles, typography } from "@/theme";
import type { Category, Product, ProductsResponse } from "@/types/models";

const PAGE_SIZE = 12;

export function SearchScreen() {
  const { q: initialQ } = useLocalSearchParams<{ q?: string }>();
  const initialQuery = typeof initialQ === "string" ? initialQ.trim() : "";
  const listRef = useRef<FlashListRef<Product> | null>(null);

  const [q, setQ] = useState(initialQuery);
  const [submitted, setSubmitted] = useState(initialQuery);
  const [sort, setSort] = useState("-createdAt");
  const [sortSheetOpen, setSortSheetOpen] = useState(false);

  // Sync deep-link ?q= updates cleanly
  useEffect(() => {
    if (typeof initialQ === "string") {
      const next = initialQ.trim();
      setQ(next);
      setSubmitted(next);
    }
  }, [initialQ]);

  // Debounce typed search queries (>= 2 chars) without redundant submissions
  useEffect(() => {
    const trimmed = q.trim();
    if (!trimmed) {
      if (submitted) setSubmitted("");
      return;
    }
    if (trimmed.length < 2 || trimmed === submitted) return;

    const timer = setTimeout(() => {
      setSubmitted(trimmed);
    }, 350);

    return () => clearTimeout(timer);
  }, [q, submitted]);

  const subcategoriesQuery = useQuery({
    queryKey: queryKeys.categories.subcategories,
    queryFn: getSubCategories,
    staleTime: 5 * 60 * 1000,
  });

  const searchQuery = useInfiniteQuery<ProductsResponse>({
    queryKey: ["products", "search", submitted, sort],
    initialPageParam: 1,
    enabled: submitted.length > 0,
    queryFn: ({ pageParam }) =>
      searchProducts({
        q: submitted,
        page: Number(pageParam) || 1,
        limit: PAGE_SIZE,
        sort,
      }),
    getNextPageParam: (lastPage) => {
      const page = lastPage?.pagination?.page ?? lastPage?.page ?? 1;
      const pages = lastPage?.pagination?.pages ?? lastPage?.pages ?? 1;
      return page < pages ? page + 1 : undefined;
    },
  });

  const firstPage = searchQuery.data?.pages?.[0];
  const lastPage = searchQuery.data?.pages?.[searchQuery.data.pages.length - 1];
  const totalCount =
    lastPage?.pagination?.total ??
    lastPage?.total ??
    firstPage?.pagination?.total ??
    firstPage?.total ??
    0;

  const products = useMemo(() => {
    const pages = searchQuery.data?.pages || [];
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
  }, [searchQuery.data?.pages]);

  const suggestedCategories = useMemo(
    () => ((subcategoriesQuery.data?.categories || []) as Category[]).slice(0, 10),
    [subcategoriesQuery.data?.categories]
  );

  const hasSearched = submitted.length > 0;

  const handleSubmit = useCallback(() => {
    const trimmed = q.trim();
    if (trimmed && trimmed !== submitted) {
      setSubmitted(trimmed);
    }
  }, [q, submitted]);

  const handleClear = useCallback(() => {
    setQ("");
    setSubmitted("");
  }, []);

  const handleEndReached = useCallback(() => {
    if (searchQuery.hasNextPage && !searchQuery.isFetchingNextPage) {
      searchQuery.fetchNextPage();
    }
  }, [searchQuery]);

  const listHeader = useMemo(
    () => (
      <View style={styles.resultsHeader}>
        <Text style={styles.countText} numberOfLines={1}>
          {searchQuery.isLoading
            ? `Searching "${submitted}"...`
            : `${totalCount} result${totalCount === 1 ? "" : "s"} for "${submitted}"`}
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Sort by ${getSortLabel(sort)}`}
          onPress={() => {
            triggerHaptic("selection");
            setSortSheetOpen(true);
          }}
          style={({ pressed }) => [
            styles.sortBtn,
            sort !== "-createdAt" && styles.sortBtnActive,
            pressed && styles.chipPressed,
          ]}
        >
          <ArrowUpDown
            size={13}
            color={sort !== "-createdAt" ? colors.brandYellow : colors.foreground}
            strokeWidth={2.2}
          />
          <Text
            style={[
              styles.sortBtnText,
              sort !== "-createdAt" && styles.sortBtnTextActive,
            ]}
            numberOfLines={1}
          >
            {getSortLabel(sort)}
          </Text>
        </Pressable>
      </View>
    ),
    [searchQuery.isLoading, sort, submitted, totalCount]
  );

  return (
    <View style={styles.screen}>
      <View style={styles.searchBar}>
        <Input
          placeholder="Search dresses, tops, men, accessories..."
          value={q}
          onChangeText={setQ}
          returnKeyType="search"
          onSubmitEditing={handleSubmit}
          autoFocus={!initialQuery}
          rightSlot={
            <View style={styles.inputActions}>
              {q.length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Clear search"
                  hitSlop={8}
                  onPress={handleClear}
                  style={styles.iconAction}
                >
                  <X size={16} color={colors.mutedForeground} strokeWidth={2} />
                </Pressable>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Submit search"
                hitSlop={8}
                onPress={handleSubmit}
                style={styles.iconAction}
              >
                <Search size={17} color={colors.foreground} strokeWidth={2} />
              </Pressable>
            </View>
          }
        />
      </View>

      {!hasSearched ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.browseBox}
        >
          <View style={styles.browseSection}>
            <Text style={styles.browseKicker}>Popular departments</Text>
            <View style={styles.chipRow}>
              {DEPARTMENT_ORDER.map((dept) => (
                <Pressable
                  key={dept}
                  onPress={() => {
                    triggerHaptic("selection");
                    router.replace(`/shop/${dept}`);
                  }}
                  style={({ pressed }) => [
                    styles.chip,
                    pressed && styles.chipPressed,
                  ]}
                >
                  <Text style={styles.chipText}>
                    {DEPARTMENT_LABELS[dept] || dept}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {suggestedCategories.length > 0 ? (
            <View style={styles.browseSection}>
              <Text style={styles.browseKicker}>Trending categories</Text>
              <View style={styles.chipRow}>
                {suggestedCategories.map((cat) => (
                  <Pressable
                    key={cat._id}
                    onPress={() => {
                      triggerHaptic("selection");
                      router.replace(`/shop/${cat.slug}`);
                    }}
                    style={({ pressed }) => [
                      styles.chip,
                      pressed && styles.chipPressed,
                    ]}
                  >
                    <Text style={styles.chipText}>{cat.name}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}
        </ScrollView>
      ) : (
        <ProductGrid
          listRef={listRef}
          products={products}
          loading={searchQuery.isLoading}
          error={searchQuery.isError}
          onRetry={() => searchQuery.refetch()}
          ListHeaderComponent={listHeader}
          ListFooterComponent={
            <ProductListFooter
              isFetchingNextPage={searchQuery.isFetchingNextPage}
              hasMore={Boolean(searchQuery.hasNextPage)}
              loadedCount={products.length}
              totalCount={totalCount}
              noun="results"
              onLoadMore={handleEndReached}
              onBackToTop={() =>
                listRef.current?.scrollToOffset({ offset: 0, animated: true })
              }
            />
          }
          onEndReached={handleEndReached}
          refreshing={searchQuery.isRefetching && !searchQuery.isFetchingNextPage}
          onRefresh={() => searchQuery.refetch()}
        />
      )}

      <ShopSortSheet
        visible={sortSheetOpen}
        value={sort}
        onSelect={(nextSort) => setSort(nextSort)}
        onClose={() => setSortSheetOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  searchBar: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  inputActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  iconAction: {
    padding: 4,
  },
  browseBox: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing["3xl"],
    gap: spacing.xl,
  },
  browseSection: {
    gap: spacing.md,
  },
  browseKicker: {
    ...textStyles.eyebrow,
    color: colors.mutedForeground,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md + 3,
    paddingVertical: spacing.sm + 1,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    ...shadows.xs,
  },
  chipPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.97 }],
  },
  chipText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.size.sm,
    color: colors.foreground,
  },
  resultsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    paddingBottom: spacing.sm + 2,
  },
  countText: {
    flex: 1,
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12,
    color: colors.brandStone,
  },
  sortBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: 8,
    maxWidth: 160,
    ...shadows.xs,
  },
  sortBtnActive: {
    backgroundColor: colors.brandInk,
  },
  sortBtnText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12,
    color: colors.foreground,
    flexShrink: 1,
  },
  sortBtnTextActive: {
    color: colors.white,
  },
});
