import { useCallback } from "react";
import { FlatList, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductCardSkeleton } from "@/components/ui/Skeleton";
import { queryKeys } from "@/constants/queryKeys";
import { getProducts } from "@/services/productService";
import { colors, spacing, typography } from "@/theme";
import type { Product } from "@/types/models";

type Props = {
  categoryId?: string;
  currentProductId: string;
  similarProducts?: Product[];
  currency?: string;
};

export function ProductRelated({
  categoryId,
  currentProductId,
  similarProducts,
  currency = "UGX",
}: Props) {
  const hasPrefetched = Boolean(similarProducts && similarProducts.length > 0);

  const categoryQuery = useQuery({
    queryKey: queryKeys.products.list({
      category: categoryId || "all",
      limit: 12,
      relatedTo: currentProductId,
    }),
    queryFn: () =>
      getProducts({
        ...(categoryId ? { category: categoryId } : {}),
        limit: 12,
      }),
    enabled: !hasPrefetched,
  });

  const filteredPrimary = (
    hasPrefetched ? similarProducts || [] : categoryQuery.data?.products || []
  ).filter((item) => item._id !== currentProductId);

  const needsFallback =
    !hasPrefetched &&
    Boolean(categoryId) &&
    !categoryQuery.isLoading &&
    filteredPrimary.length === 0;

  const fallbackQuery = useQuery({
    queryKey: queryKeys.products.list({ limit: 12, relatedFallback: true }),
    queryFn: () => getProducts({ limit: 12 }),
    enabled: needsFallback,
  });

  const related =
    filteredPrimary.length > 0
      ? filteredPrimary
      : (fallbackQuery.data?.products || []).filter(
          (item) => item._id !== currentProductId
        );

  const keyExtractor = useCallback((item: Product) => item._id, []);
  const renderItem = useCallback(
    ({ item }: { item: Product }) => (
      <View style={styles.cardWrap}>
        <ProductCard product={item} currency={currency} />
      </View>
    ),
    [currency]
  );

  const isLoading =
    !hasPrefetched &&
    (categoryQuery.isLoading || (needsFallback && fallbackQuery.isLoading));

  if (isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <Text style={styles.eyebrow}>CURATED EDIT</Text>
          <Text style={styles.title}>You May Also Like</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {[0, 1, 2].map((idx) => (
            <View key={idx} style={styles.cardWrap}>
              <ProductCardSkeleton />
            </View>
          ))}
        </ScrollView>
      </View>
    );
  }

  if (!related.length) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.eyebrow}>CURATED EDIT</Text>
        <Text style={styles.title}>You May Also Like</Text>
        <Text style={styles.subtitle}>
          Curated silhouettes in a similar edit
        </Text>
      </View>

      <FlatList
        horizontal
        data={related}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        initialNumToRender={3}
        maxToRenderPerBatch={3}
        windowSize={5}
        removeClippedSubviews={Platform.OS === "android"}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: spacing.xs,
    paddingBottom: spacing.xl,
  },
  headerRow: {
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  eyebrow: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    letterSpacing: 1.5,
    color: colors.brandAmber,
  },
  title: {
    marginTop: 2,
    fontFamily: typography.fontFamily.black,
    fontSize: 18,
    color: colors.foreground,
  },
  subtitle: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm + 2,
  },
  cardWrap: {
    width: 162,
  },
});
