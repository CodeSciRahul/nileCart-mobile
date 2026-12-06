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
import { GradientSurface } from "@/components/ui/GradientSurface";
import { CategoryCardSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/EmptyState";
import { triggerHaptic } from "@/utils/haptics";
import { colors, gradients, radius, shadows, spacing, textStyles, typography } from "@/theme";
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
        <GradientSurface
          colors={gradients.obsidianPromo}
          direction="diagonal"
          borderRadius={radius["2xl"]}
        />
        <Text style={styles.eyebrow}>Collections</Text>
        <Text style={styles.brandHeading}>{SITE.name.toLowerCase()}</Text>
        <Text style={styles.subheading}>Curated departments & seasonal edits</Text>
      </View>

      <View style={styles.block}>
        <Text style={styles.blockTitle}>Departments</Text>
        <View style={styles.deptList}>
          {DEPARTMENT_ORDER.map((key) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={`Open ${DEPARTMENT_LABELS[key]}`}
              onPress={() => {
                triggerHaptic("selection");
                router.push(`/shop/${key}`);
              }}
              style={({ pressed }) => [styles.deptRow, pressed && styles.pressed]}
            >
              <Text style={styles.deptLabel}>{DEPARTMENT_LABELS[key]}</Text>
              <Text style={styles.deptAction}>Explore →</Text>
            </Pressable>
          ))}
        </View>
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
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    borderRadius: radius["2xl"],
    backgroundColor: colors.brandInk,
    overflow: "hidden",
    ...shadows.md,
  },
  eyebrow: {
    ...textStyles.eyebrow,
    color: colors.brandYellow,
    letterSpacing: 2.2,
  },
  brandHeading: {
    marginTop: spacing.xs,
    fontFamily: typography.fontFamily.black,
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -0.8,
    color: colors.white,
  },
  subheading: {
    marginTop: 4,
    fontFamily: typography.fontFamily.medium,
    fontSize: 13.5,
    lineHeight: 19,
    color: colors.disabledText,
  },
  block: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
  },
  blockTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 18,
    lineHeight: 24,
    color: colors.foreground,
    marginBottom: spacing.sm,
  },
  blockSub: {
    ...textStyles.bodySecondary,
    marginBottom: spacing.md,
  },
  deptList: {
    gap: spacing.sm,
  },
  deptRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.white,
    ...shadows.xs,
  },
  deptLabel: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 16,
    color: colors.foreground,
  },
  deptAction: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 12.5,
    color: colors.brandAmber,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
});

