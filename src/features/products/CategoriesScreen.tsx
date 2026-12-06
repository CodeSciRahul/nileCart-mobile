import { useMemo, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { router, type Href } from "expo-router";
import { ArrowRight, Compass, Heart, Search, ShoppingBag } from "lucide-react-native";
import { queryKeys } from "@/constants/queryKeys";
import { DEPARTMENT_LABELS, DEPARTMENT_ORDER } from "@/constants";
import { getCategoryNavigation, getCategoryTree } from "@/services/categoryService";
import { AppHeader } from "@/components/layout/AppHeader";
import { CategoryCard } from "@/components/product/CategoryCard";
import { ErrorState } from "@/components/ui/EmptyState";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { Skeleton } from "@/components/ui/Skeleton";
import { triggerHaptic } from "@/utils/haptics";
import { colors, gradients, radius, shadows, spacing, textStyles, typography } from "@/theme";
import type { Category } from "@/types/models";

function topLevelCategories(categories: Category[]): Category[] {
  return categories.filter((cat) => {
    if (!cat.parent) return true;
    if (typeof cat.parent === "string") return false;
    return !cat.parent._id;
  });
}

function getSubcategories(cat: Category): Category[] {
  const list = cat.subcategories?.length ? cat.subcategories : cat.children;
  return Array.isArray(list) ? list : [];
}

export function CategoriesScreen() {
  const { width } = useWindowDimensions();
  const [department, setDepartment] = useState<string>(
    DEPARTMENT_ORDER[0] || "men"
  );
  const gridColumns = width >= 720 ? 4 : 3;
  const tileGap = spacing.md;
  const tileWidth = Math.floor(
    (width - spacing.lg * 2 - tileGap * (gridColumns - 1)) / gridColumns
  );

  const navQuery = useQuery({
    queryKey: queryKeys.categories.navigation,
    queryFn: getCategoryNavigation,
  });

  const treeQuery = useQuery({
    queryKey: queryKeys.categories.tree,
    queryFn: getCategoryTree,
  });

  const navDepartments = navQuery.data?.departments || [];
  const activeNav = navDepartments.find(
    (dept) => dept.department === department || dept.slug === department
  );

  const departmentLabel =
    activeNav?.label || DEPARTMENT_LABELS[department] || department;

  const categories = useMemo(() => {
    if (activeNav?.categories?.length) {
      return activeNav.categories;
    }
    const tree = (treeQuery.data?.categories || []) as Category[];
    const roots = topLevelCategories(tree);
    const filtered = roots.filter((cat) => {
      if (!cat.department) return true;
      return cat.department === department;
    });
    return filtered;
  }, [activeNav, treeQuery.data, department]);

  const isLoading =
    (treeQuery.isLoading && navQuery.isLoading) ||
    (!navDepartments.length && navQuery.isLoading && treeQuery.isLoading);

  return (
    <View style={styles.screen}>
      <AppHeader title="Categories" />

      {isLoading ? (
        <View style={styles.skeletonWrap}>
          <View style={styles.skeletonDepts}>
            {[0, 1, 2, 3].map((idx) => (
              <Skeleton key={idx} width={84} height={36} borderRadius={radius.full} />
            ))}
          </View>
          <Skeleton height={84} borderRadius={radius["2xl"]} />
          <View style={[styles.grid, { gap: tileGap }]}>
            {Array.from({ length: 6 }).map((_, idx) => (
              <View key={`cat-sk-${idx}`} style={[styles.skeletonTile, { width: tileWidth }]}>
                <Skeleton width={76} height={76} borderRadius={radius.full} />
                <Skeleton width={64} height={12} borderRadius={radius.sm} />
              </View>
            ))}
          </View>
        </View>
      ) : treeQuery.isError && !navDepartments.length && !categories.length ? (
        <ErrorState
          description="Could not load categories."
          onRetry={() => {
            treeQuery.refetch();
            navQuery.refetch();
          }}
        />
      ) : (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.deptScroll}
            contentContainerStyle={styles.deptRow}
          >
            {DEPARTMENT_ORDER.map((key) => {
              const active = department === key;
              return (
                <Pressable
                  key={key}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    triggerHaptic("selection");
                    setDepartment(key);
                  }}
                  style={[styles.deptChip, active && styles.deptChipActive]}
                >
                  {active ? (
                    <GradientSurface
                      colors={gradients.primaryCta}
                      direction="horizontal"
                      borderRadius={radius.full}
                    />
                  ) : null}
                  <Text
                    numberOfLines={1}
                    style={[styles.deptLabel, active && styles.deptLabelActive]}
                  >
                    {DEPARTMENT_LABELS[key] || key}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <ScrollView
            style={styles.listScroll}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={navQuery.isRefetching || treeQuery.isRefetching}
                tintColor={colors.primary}
                onRefresh={() => {
                  navQuery.refetch();
                  treeQuery.refetch();
                }}
              />
            }
          >
            {/* Department Header Banner */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`View all ${departmentLabel}`}
              onPress={() => {
                triggerHaptic("light");
                router.push(`/shop/${department}`);
              }}
              style={({ pressed }) => [styles.deptBanner, pressed && styles.pressed]}
            >
              <GradientSurface
                colors={gradients.obsidianPromo}
                direction="diagonal"
                borderRadius={radius["2xl"]}
              />
              <View>
                <Text style={styles.deptBannerKicker}>Department</Text>
                <Text style={styles.deptBannerTitle}>{departmentLabel}</Text>
              </View>
              <View style={styles.viewAllBtn}>
                <GradientSurface
                  colors={gradients.yellowCta}
                  direction="horizontal"
                  borderRadius={radius.full}
                />
                <Text style={styles.viewAllText}>View all</Text>
                <ArrowRight size={13} color={colors.brandInk} strokeWidth={2.2} />
              </View>
            </Pressable>

            {categories.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>
                  No subcategories listed in {departmentLabel} yet.
                </Text>
                <Pressable
                  onPress={() => router.push(`/shop/${department}`)}
                  style={({ pressed }) => [
                    styles.emptyCta,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.emptyCtaText}>
                    Browse {departmentLabel} arrivals
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.sections}>
                {categories.map((cat, index) => {
                  const subcats = getSubcategories(cat);
                  const displayTiles = subcats.length > 0 ? subcats : [cat];

                  return (
                    <View
                      key={cat._id || cat.slug || String(index)}
                      style={styles.sectionBlock}
                    >
                      <View style={styles.sectionHead}>
                        <View style={styles.sectionTitleWrap}>
                          <View style={styles.amberBar} />
                          <Text style={styles.sectionTitle} numberOfLines={1}>
                            {cat.name}
                          </Text>
                        </View>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Shop all ${cat.name}`}
                          hitSlop={8}
                          onPress={() => router.push(`/shop/${cat.slug}`)}
                        >
                          <Text style={styles.sectionAllLink}>All</Text>
                        </Pressable>
                      </View>

                      <View style={[styles.grid, { gap: tileGap }]}>
                        {displayTiles.map((tile, tIdx) => (
                          <View
                            key={tile._id || tile.slug || `${index}-${tIdx}`}
                            style={{ width: tileWidth }}
                          >
                            <CategoryCard
                              category={tile}
                              variant="circle"
                              onPress={() => router.push(`/shop/${tile.slug}`)}
                            />
                          </View>
                        ))}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            {/* Discover quick links matching website MobileCategorySidebar footer */}
            <View style={styles.discoverSection}>
              <Text style={styles.discoverTitle}>Discover</Text>
              <View style={styles.discoverGrid}>
                <Pressable
                  onPress={() => router.push("/collections" as Href)}
                  style={({ pressed }) => [
                    styles.discoverCard,
                    pressed && styles.pressed,
                  ]}
                >
                  <Compass size={16} color={colors.foreground} strokeWidth={1.85} />
                  <Text style={styles.discoverLabel}>Collections</Text>
                </Pressable>
                <Pressable
                  onPress={() => router.push("/search")}
                  style={({ pressed }) => [
                    styles.discoverCard,
                    pressed && styles.pressed,
                  ]}
                >
                  <Search size={16} color={colors.foreground} strokeWidth={1.85} />
                  <Text style={styles.discoverLabel}>Search</Text>
                </Pressable>
                <Pressable
                  onPress={() => router.push("/(tabs)/wishlist")}
                  style={({ pressed }) => [
                    styles.discoverCard,
                    pressed && styles.pressed,
                  ]}
                >
                  <Heart size={16} color={colors.foreground} strokeWidth={1.85} />
                  <Text style={styles.discoverLabel}>Wishlist</Text>
                </Pressable>
                <Pressable
                  onPress={() => router.push("/(tabs)/cart")}
                  style={({ pressed }) => [
                    styles.discoverCard,
                    pressed && styles.pressed,
                  ]}
                >
                  <ShoppingBag size={16} color={colors.foreground} strokeWidth={1.85} />
                  <Text style={styles.discoverLabel}>Bag</Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  skeletonWrap: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.xl,
  },
  skeletonDepts: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  skeletonTile: {
    alignItems: "center",
    gap: spacing.sm,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  deptScroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  deptRow: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    gap: spacing.sm,
    alignItems: "center",
  },
  deptChip: {
    paddingHorizontal: spacing.md + 3,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    flexShrink: 0,
    overflow: "hidden",
    ...shadows.xs,
  },
  deptChipActive: {
    backgroundColor: colors.primary,
  },
  deptLabel: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 13,
    color: colors.mutedForeground,
  },
  deptLabelActive: {
    color: colors.brandYellow,
    fontFamily: typography.fontFamily.bold,
  },
  listScroll: {
    flex: 1,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing["5xl"],
    gap: spacing.xl,
  },
  deptBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.brandInk,
    borderRadius: radius["2xl"],
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    overflow: "hidden",
    ...shadows.md,
  },
  deptBannerKicker: {
    ...textStyles.eyebrow,
    color: colors.brandYellow,
  },
  deptBannerTitle: {
    fontFamily: typography.fontFamily.black,
    fontSize: typography.size.xl,
    color: colors.white,
    marginTop: 2,
  },
  viewAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.brandYellow,
    overflow: "hidden",
    ...shadows.xs,
  },
  viewAllText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.xs,
    color: colors.brandInk,
  },
  sections: {
    gap: spacing["2xl"],
  },
  sectionBlock: {
    gap: spacing.md,
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitleWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minWidth: 0,
  },
  amberBar: {
    width: 3,
    height: 16,
    borderRadius: radius.full,
    backgroundColor: colors.brandAmber,
  },
  sectionTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.md,
    color: colors.foreground,
  },
  sectionAllLink: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.xs,
    color: colors.brandAmber,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  emptyCard: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.white,
    ...shadows.card,
  },
  emptyText: {
    ...textStyles.bodySecondary,
    textAlign: "center",
  },
  emptyCta: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  emptyCtaText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.size.xs,
    color: colors.primaryForeground,
  },
  discoverSection: {
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  discoverTitle: {
    ...textStyles.eyebrow,
    color: colors.mutedForeground,
  },
  discoverGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  discoverCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm + 3,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    ...shadows.xs,
  },
  discoverLabel: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.size.xs,
    color: colors.foreground,
  },
});
