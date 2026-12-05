import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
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
import { colors, radius, spacing, textStyles, typography } from "@/theme";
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
  const [department, setDepartment] = useState<string>(
    DEPARTMENT_ORDER[0] || "men"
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
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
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
                  onPress={() => setDepartment(key)}
                  style={[styles.deptChip, active && styles.deptChipActive]}
                >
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
            {/* Department Header Banner (MobileCategorySidebar parity) */}
            <View style={styles.deptBanner}>
              <View>
                <Text style={styles.deptBannerKicker}>Department</Text>
                <Text style={styles.deptBannerTitle}>{departmentLabel}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`View all ${departmentLabel}`}
                onPress={() => router.push(`/shop/${department}`)}
                style={({ pressed }) => [
                  styles.viewAllBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.viewAllText}>View all</Text>
                <ArrowRight size={14} color={colors.foreground} strokeWidth={2} />
              </Pressable>
            </View>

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

                      <View style={styles.grid}>
                        {displayTiles.map((tile, tIdx) => (
                          <View
                            key={tile._id || tile.slug || `${index}-${tIdx}`}
                            style={styles.tileWrap}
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
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.78,
  },
  deptScroll: {
    flexGrow: 0,
    flexShrink: 0,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  deptRow: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
    alignItems: "center",
  },
  deptChip: {
    paddingHorizontal: spacing.md + 2,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexShrink: 0,
  },
  deptChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  deptLabel: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 13,
    color: colors.mutedForeground,
  },
  deptLabelActive: {
    color: colors.primaryForeground,
    fontFamily: typography.fontFamily.semibold,
  },
  listScroll: {
    flex: 1,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing["5xl"],
    gap: spacing.xl,
  },
  deptBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  deptBannerKicker: {
    ...textStyles.eyebrow,
    color: colors.brandAmber,
  },
  deptBannerTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.lg,
    color: colors.foreground,
    marginTop: 2,
  },
  viewAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  viewAllText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.size.xs,
    color: colors.foreground,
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
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.size.md,
    color: colors.foreground,
  },
  sectionAllLink: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.size.xs,
    color: colors.brandAmber,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  tileWrap: {
    width: "30%",
  },
  emptyCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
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
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: spacing.lg,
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
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  discoverLabel: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.size.xs,
    color: colors.foreground,
  },
});
