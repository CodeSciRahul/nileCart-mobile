import { useCallback, useMemo, type RefObject } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FlashList, type FlashListRef } from "@shopify/flash-list";
import type { Product } from "@/types/models";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductCardSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/EmptyState";
import { spacing } from "@/theme";

type Props = {
  products: Product[];
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  currency?: string;
  moveToBag?: boolean;
  ListHeaderComponent?: React.ReactElement | null;
  ListFooterComponent?: React.ReactElement | null;
  ListEmptyComponent?: React.ReactElement | null;
  onEndReached?: () => void;
  refreshing?: boolean;
  onRefresh?: () => void;
  listRef?: RefObject<FlashListRef<Product> | null>;
};

export function ProductGrid({
  products,
  loading,
  error,
  onRetry,
  currency,
  moveToBag = false,
  ListHeaderComponent,
  ListFooterComponent,
  ListEmptyComponent,
  onEndReached,
  refreshing,
  onRefresh,
  listRef,
}: Props) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const numColumns = width >= 720 ? 3 : 2;
  const horizontalPad = spacing.md * 2;
  const gap = spacing.sm + 2;
  const cardWidth = Math.floor(
    (width - horizontalPad - gap * (numColumns - 1)) / numColumns
  );

  const keyExtractor = useCallback((item: Product) => item._id, []);
  const contentContainerStyle = useMemo(
    () => [
      styles.content,
      { paddingBottom: Math.max(insets.bottom, spacing.xl) + spacing["3xl"] },
    ],
    [insets.bottom]
  );
  const renderItem = useCallback(
    ({ item, index }: { item: Product; index: number }) => {
      const isLastInRow = (index + 1) % numColumns === 0;
      return (
        <View
          style={[
            styles.cell,
            {
              width: cardWidth + (isLastInRow ? 0 : gap),
              paddingRight: isLastInRow ? 0 : gap,
            },
          ]}
        >
          <ProductCard product={item} currency={currency} moveToBag={moveToBag} />
        </View>
      );
    },
    [cardWidth, currency, gap, moveToBag, numColumns]
  );

  if (loading && products.length === 0) {
    return (
      <View style={styles.skeletonGrid}>
        {ListHeaderComponent}
        <View style={[styles.row, { gap }]}>
          {Array.from({ length: numColumns }).map((_, i) => (
            <View key={`sk1-${i}`} style={{ width: cardWidth }}>
              <ProductCardSkeleton />
            </View>
          ))}
        </View>
        <View style={[styles.row, { gap }]}>
          {Array.from({ length: numColumns }).map((_, i) => (
            <View key={`sk2-${i}`} style={{ width: cardWidth }}>
              <ProductCardSkeleton />
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (error && products.length === 0) {
    return (
      <View style={styles.errorWrap}>
        {ListHeaderComponent}
        <ErrorState onRetry={onRetry} description="Could not load products." />
      </View>
    );
  }

  return (
    <FlashList
      ref={listRef}
      data={products}
      numColumns={numColumns}
      keyExtractor={keyExtractor}
      drawDistance={400}
      contentContainerStyle={contentContainerStyle}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={ListHeaderComponent}
      ListFooterComponent={ListFooterComponent}
      ListEmptyComponent={
        ListEmptyComponent ?? (
          <EmptyState
            title="No products found"
            description="Try another category or search."
          />
        )
      }
      renderItem={renderItem}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.4}
      refreshing={refreshing}
      onRefresh={onRefresh}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing["5xl"],
  },
  cell: {
    paddingBottom: spacing.sm + 2,
  },
  row: {
    marginBottom: spacing.sm + 2,
    flexDirection: "row",
  },
  skeletonGrid: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm + 2,
  },
  errorWrap: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
});
