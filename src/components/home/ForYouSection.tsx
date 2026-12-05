import { memo, useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { ArrowDown, PackageOpen, RefreshCw } from "lucide-react-native";
import { ProductCard } from "@/components/product/ProductCard";
import { Button } from "@/components/ui/Button";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { NilescartLoader } from "@/components/ui/NilescartLoader";
import { triggerHaptic } from "@/utils/haptics";
import { colors, gradients, radius, shadows, spacing, typography } from "@/theme";
import type { Product } from "@/types/models";

export type GenderFilter = "all" | "unisex" | "women" | "men";

const GENDER_OPTIONS: Array<{ id: GenderFilter; label: string }> = [
  { id: "all", label: "All Pieces" },
  { id: "unisex", label: "Unisex" },
  { id: "women", label: "Women" },
  { id: "men", label: "Men" },
];

type Props = {
  title?: string;
  eyebrow?: string | null;
  products: Product[];
  currency: string;
  activeGender: GenderFilter;
  onSelectGender: (gender: GenderFilter) => void;
  isSwitchingFilter: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  totalCount: number | null;
  onLoadMore: () => void;
};

/**
 * Curated "FOR YOU" section with elevated gender filter pills, tactile
 * pagination controls, and responsive 2/3-column grid over warm canvas.
 */
function ForYouSectionComponent({
  title = "FOR YOU",
  eyebrow,
  products,
  currency,
  activeGender,
  onSelectGender,
  isSwitchingFilter,
  isLoadingMore,
  hasMore,
  totalCount,
  onLoadMore,
}: Props) {
  const { width } = useWindowDimensions();
  const numColumns = width >= 720 ? 3 : 2;
  const gap = spacing.md;
  const cardWidth = Math.floor(
    (width - spacing.md * 2 - gap * (numColumns - 1)) / numColumns
  );

  const rows = useMemo(() => {
    const chunked: Product[][] = [];
    for (let i = 0; i < products.length; i += numColumns) {
      chunked.push(products.slice(i, i + numColumns));
    }
    return chunked;
  }, [products, numColumns]);

  const remaining =
    totalCount != null ? Math.max(0, totalCount - products.length) : null;

  return (
    <View style={styles.section}>
      <View style={styles.headerBlock}>
        <View style={styles.titleRow}>
          <View>
            <Text style={styles.kicker}>PERSONALIZED EDIT</Text>
            <Text style={styles.title}>{title}</Text>
          </View>
          {eyebrow ? (
            <View style={styles.eyebrowPill}>
              <Text style={styles.eyebrowText} numberOfLines={1}>
                {eyebrow}
              </Text>
            </View>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterCapsule}
        >
          {GENDER_OPTIONS.map((opt) => {
            const active = activeGender === opt.id;
            return (
              <Pressable
                key={opt.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Filter by ${opt.label}`}
                onPress={() => {
                  triggerHaptic("selection");
                  onSelectGender(opt.id);
                }}
                style={({ pressed }) => [
                  styles.filterPill,
                  active && styles.filterPillActive,
                  pressed && !active && styles.pressed,
                ]}
              >
                {active ? (
                  <GradientSurface
                    colors={gradients.primaryCta}
                    direction="horizontal"
                    borderRadius={radius.full}
                  />
                ) : null}
                <Text
                  style={[
                    styles.filterLabel,
                    active && styles.filterLabelActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {activeGender !== "all" ? (
        <View style={styles.activeFilterRow}>
          <Text style={styles.activeFilterPrefix}>Filtering by:</Text>
          <View style={styles.activeBadge}>
            <Text style={styles.activeBadgeText}>{activeGender}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Show all pieces"
            hitSlop={8}
            onPress={() => {
              triggerHaptic("selection");
              onSelectGender("all");
            }}
            style={({ pressed }) => [styles.resetBtn, pressed && styles.pressed]}
          >
            <RefreshCw size={12} color={colors.brandInk} strokeWidth={2.2} />
            <Text style={styles.resetText}>Show All</Text>
          </Pressable>
        </View>
      ) : null}

      {isSwitchingFilter ? (
        <NilescartLoader text={`Finding ${activeGender} pieces...`} />
      ) : products.length === 0 ? (
        <View style={styles.emptyBox}>
          <View style={styles.emptyIconCircle}>
            <PackageOpen size={28} color={colors.brandInk} strokeWidth={1.6} />
          </View>
          <Text style={styles.emptyTitle}>No {activeGender} pieces found</Text>
          <Text style={styles.emptySub}>
            Explore our full catalog or reset the filter
          </Text>
          <Button
            title="Show All Pieces"
            size="sm"
            rounded="full"
            onPress={() => onSelectGender("all")}
            style={styles.emptyBtn}
          />
        </View>
      ) : (
        <>
          <View style={styles.grid}>
            {rows.map((row, rowIndex) => (
              <View key={`row-${rowIndex}`} style={[styles.row, { gap }]}>
                {row.map((product) => (
                  <View key={product._id} style={{ width: cardWidth }}>
                    <ProductCard product={product} currency={currency} />
                  </View>
                ))}
              </View>
            ))}
          </View>

          {isLoadingMore ? (
            <NilescartLoader text="Loading more contemporary pieces..." />
          ) : hasMore ? (
            <View style={styles.loadMoreWrap}>
              <Button
                title={`Load More Pieces${remaining != null && remaining > 0 ? ` (${remaining})` : ""}`}
                variant="outline"
                size="sm"
                rounded="full"
                leftIcon={<ArrowDown size={14} color={colors.brandInk} strokeWidth={2.2} />}
                onPress={onLoadMore}
              />
            </View>
          ) : (
            <View style={styles.endNotice}>
              <Text style={styles.endTitle}>
                ✦ You have viewed all {products.length} pieces ✦
              </Text>
              <Text style={styles.endSub}>
                Check back soon for new season arrivals
              </Text>
            </View>
          )}
        </>
      )}
    </View>
  );
}

export const ForYouSection = memo(ForYouSectionComponent);

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs,
  },
  headerBlock: {
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  kicker: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    letterSpacing: 1.5,
    color: colors.brandAmber,
  },
  title: {
    marginTop: 2,
    fontFamily: typography.fontFamily.black,
    fontSize: 19,
    lineHeight: 24,
    letterSpacing: -0.35,
    color: colors.brandInk,
  },
  eyebrowPill: {
    backgroundColor: colors.white,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.full,
    ...shadows.xs,
  },
  eyebrowText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    letterSpacing: 0.7,
    textTransform: "uppercase",
    color: colors.textSecondary,
  },
  filterCapsule: {
    backgroundColor: colors.white,
    padding: 4,
    borderRadius: radius.full,
    gap: spacing.xs,
    ...shadows.xs,
  },
  filterPill: {
    paddingHorizontal: spacing.md + 2,
    paddingVertical: 7,
    borderRadius: radius.full,
    overflow: "hidden",
  },
  filterPillActive: {
    backgroundColor: colors.brandInk,
  },
  filterLabel: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11.5,
    letterSpacing: 0.55,
    textTransform: "uppercase",
    color: colors.textSecondary,
  },
  filterLabelActive: {
    color: colors.brandYellow,
  },
  activeFilterRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  activeFilterPrefix: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12,
    color: colors.textSecondary,
  },
  activeBadge: {
    backgroundColor: colors.brandYellow,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  activeBadgeText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10.5,
    textTransform: "uppercase",
    color: colors.brandInk,
  },
  resetBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginLeft: spacing.xs,
  },
  resetText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 12,
    color: colors.brandInk,
    textDecorationLine: "underline",
  },
  pressed: {
    opacity: 0.8,
  },
  grid: {
    gap: spacing.md,
  },
  row: {
    flexDirection: "row",
  },
  emptyBox: {
    backgroundColor: colors.white,
    borderRadius: radius["2xl"],
    paddingVertical: spacing["3xl"],
    paddingHorizontal: spacing.xl,
    alignItems: "center",
    ...shadows.card,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    marginTop: spacing.md,
    fontFamily: typography.fontFamily.bold,
    fontSize: 15,
    color: colors.foreground,
  },
  emptySub: {
    marginTop: 4,
    fontFamily: typography.fontFamily.regular,
    fontSize: 12.5,
    color: colors.brandStone,
    textAlign: "center",
  },
  emptyBtn: {
    marginTop: spacing.lg,
  },
  loadMoreWrap: {
    marginTop: spacing.xl,
    alignItems: "center",
  },
  endNotice: {
    marginTop: spacing.xl,
    paddingVertical: spacing.lg,
    alignItems: "center",
  },
  endTitle: {
    fontFamily: typography.fontFamily.extrabold,
    fontSize: 11,
    letterSpacing: 1.6,
    textTransform: "uppercase",
    color: colors.brandStone,
    textAlign: "center",
  },
  endSub: {
    marginTop: 4,
    fontFamily: typography.fontFamily.regular,
    fontSize: 11,
    color: colors.disabledText,
  },
});
