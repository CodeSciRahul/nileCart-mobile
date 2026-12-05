import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { DEPARTMENT_LABELS, DEPARTMENT_ORDER, SITE } from "@/constants";
import { getSubCategories } from "@/services/categoryService";
import { CategoryCard } from "@/components/product/CategoryCard";
import { CategoryCardSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/EmptyState";
import { colors, spacing, textStyles, typography } from "@/theme";
import type { Category } from "@/types/models";

/**
 * Native adaptation of nileCart-next-web /collections page.
 */
export function CollectionsScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const numColumns = width >= 720 ? 3 : 2;
  const gap = spacing.md;
  const cardWidth = Math.floor(
    (width - spacing.lg * 2 - gap * (numColumns - 1)) / numColumns
  );

  const categoriesQuery = useQuery({
    queryKey: queryKeys.categories.subcategories,
    queryFn: getSubCategories,
  });

  const categories = ((categoriesQuery.data?.categories || []) as Category[]).slice(
    0,
    16
  );

  return (
    <ScrollView
      style={styles.screen}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={categoriesQuery.isRefetching}
          tintColor={colors.black}
          onRefresh={() => categoriesQuery.refetch()}
        />
      }
      contentContainerStyle={[
        styles.content,
        { paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing["2xl"] },
      ]}
    >
      <View style={styles.heroPanel}>
        <Text style={styles.eyebrow}>Collections</Text>
        <Text style={styles.brandHeading}>{SITE.name.toLowerCase()}</Text>
        <Text style={styles.subheading}>Shop landing</Text>
        <Text style={styles.description}>
          Start with a department or dive into a category — every path leads to
          live product inventory.
        </Text>
      </View>

      <View style={styles.block}>
        <Text style={styles.blockTitle}>Departments</Text>
        {DEPARTMENT_ORDER.map((key) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={`Open ${DEPARTMENT_LABELS[key]}`}
            onPress={() => router.push(`/shop/${key}`)}
            style={({ pressed }) => [styles.deptRow, pressed && styles.pressed]}
          >
            <Text style={styles.deptLabel}>{DEPARTMENT_LABELS[key]}</Text>
            <Text style={styles.deptAction}>Open →</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.block}>
        <Text style={styles.blockTitle}>Categories</Text>
        <Text style={styles.blockSub}>Live categories from the catalog.</Text>

        {categoriesQuery.isLoading ? (
          <View style={[styles.grid, { gap }]}>
            {Array.from({ length: 4 }).map((_, idx) => (
              <View key={`cat-sk-${idx}`} style={{ width: cardWidth }}>
                <CategoryCardSkeleton />
              </View>
            ))}
          </View>
        ) : categoriesQuery.isError ? (
          <ErrorState
            description="Could not load collections."
            onRetry={() => categoriesQuery.refetch()}
          />
        ) : categories.length === 0 ? (
          <EmptyState
            title="No categories published"
            description="Categories will appear here once published."
          />
        ) : (
          <View style={[styles.grid, { gap }]}>
            {categories.map((cat) => (
              <View key={cat._id} style={{ width: cardWidth }}>
                <CategoryCard category={cat} variant="portrait" />
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingBottom: spacing["3xl"],
  },
  heroPanel: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing["2xl"],
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  eyebrow: {
    ...textStyles.eyebrow,
    color: colors.brandAmber,
    letterSpacing: 2.5,
  },
  brandHeading: {
    marginTop: spacing.sm,
    fontFamily: typography.fontFamily.black,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -0.8,
    color: colors.foreground,
  },
  subheading: {
    marginTop: 2,
    fontFamily: typography.fontFamily.semibold,
    fontSize: 20,
    lineHeight: 26,
    color: colors.brandStone,
  },
  description: {
    marginTop: spacing.sm + 2,
    ...textStyles.bodySecondary,
  },
  block: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing["2xl"],
  },
  blockTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 20,
    lineHeight: 26,
    color: colors.foreground,
    marginBottom: spacing.xs,
  },
  blockSub: {
    ...textStyles.bodySecondary,
    marginBottom: spacing.lg,
  },
  deptRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.md + 2,
    borderTopWidth: 1,
    borderTopColor: colors.inkMuted,
  },
  deptLabel: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 20,
    color: colors.foreground,
  },
  deptAction: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 13,
    color: colors.brandStone,
  },
  pressed: {
    opacity: 0.72,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
});

