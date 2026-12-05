import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Sparkles, Star } from "lucide-react-native";
import { colors, radius, typography } from "@/theme";
import { formatMoney, getDiscountPercent } from "@/utils/format";

type Props = {
  brand?: string;
  categoryName?: string;
  categorySlug?: string;
  title: string;
  price?: number;
  mrp?: number;
  currency?: string;
  isNewArrival?: boolean;
  ratingAverage?: number;
  reviewCount?: number;
  onPressReviews?: () => void;
};

export function ProductPriceBlock({
  brand,
  categoryName,
  categorySlug,
  title,
  price,
  mrp,
  currency = "UGX",
  isNewArrival = false,
  ratingAverage = 0,
  reviewCount = 0,
  onPressReviews,
}: Props) {
  const discount = getDiscountPercent(price, mrp);
  const savings =
    typeof mrp === "number" && typeof price === "number" && mrp > price
      ? mrp - price
      : 0;
  const hasRating = ratingAverage > 0 && reviewCount > 0;

  return (
    <View style={styles.container}>
      {/* Brand, Category Breadcrumb & New Season Pill */}
      <View style={styles.topRow}>
        <View style={styles.metaChips}>
          {brand ? (
            <View style={styles.brandChip}>
              <Text style={styles.brandChipText} numberOfLines={1}>
                {brand}
              </Text>
            </View>
          ) : null}

          {categoryName ? (
            <Pressable
              onPress={() => {
                if (categorySlug) {
                  router.push(`/shop/${categorySlug}`);
                }
              }}
              disabled={!categorySlug}
              style={styles.categoryChip}
            >
              <Text style={styles.categoryChipText} numberOfLines={1}>
                {categoryName}
              </Text>
            </Pressable>
          ) : null}

          {isNewArrival ? (
            <View style={styles.newSeasonChip}>
              <Sparkles size={11} color={colors.brandInk} strokeWidth={2.3} />
              <Text style={styles.newSeasonText}>New Season</Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Product Title */}
      <Text style={styles.title}>{title}</Text>

      {/* Rating Pill Row */}
      <Pressable
        onPress={onPressReviews}
        style={styles.ratingRow}
        accessibilityRole="button"
        accessibilityLabel="Jump to customer reviews"
      >
        {hasRating ? (
          <View style={styles.ratingPill}>
            <Star size={12} color={colors.brandInk} fill={colors.brandInk} />
            <Text style={styles.ratingVal}>{ratingAverage.toFixed(1)}</Text>
            <View style={styles.ratingDivider} />
            <Text style={styles.ratingCount}>
              {reviewCount === 1 ? "1 review" : `${reviewCount} reviews`}
            </Text>
          </View>
        ) : (
          <View style={styles.ratingPillNew}>
            <Star size={12} color={colors.brandAmber} fill={colors.brandAmber} />
            <Text style={styles.ratingNewLabel}>New</Text>
            <View style={styles.ratingDivider} />
            <Text style={styles.ratingCount}>No reviews yet</Text>
          </View>
        )}
      </Pressable>

      {/* Price Display Row */}
      <View style={styles.priceSection}>
        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatMoney(price, currency)}</Text>
          {mrp && price && mrp > price ? (
            <Text style={styles.mrp}>{formatMoney(mrp, currency)}</Text>
          ) : null}
          {discount > 0 ? (
            <View style={styles.discountBadge}>
              <Text style={styles.discountText}>{discount}% OFF</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.priceSubRow}>
          <Text style={styles.taxNote}>Inclusive of all taxes</Text>
          {savings > 0 ? (
            <View style={styles.savingsPill}>
              <Text style={styles.savingsText}>
                You save {formatMoney(savings, currency)}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    backgroundColor: colors.card,
  },
  topRow: {
    marginBottom: 8,
  },
  metaChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  brandChip: {
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  brandChipText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10.5,
    letterSpacing: 0.7,
    textTransform: "uppercase",
    color: colors.foreground,
  },
  categoryChip: {
    backgroundColor: colors.background,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  categoryChipText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 11,
    color: colors.textSecondary,
  },
  newSeasonChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.brandYellow,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  newSeasonText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10.5,
    color: colors.brandInk,
  },
  title: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 21,
    lineHeight: 28,
    color: colors.foreground,
    marginBottom: 10,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  ratingPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.warningLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.warningBorder,
  },
  ratingPillNew: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  ratingVal: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 12,
    color: colors.foreground,
  },
  ratingNewLabel: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12,
    color: colors.foreground,
  },
  ratingDivider: {
    width: 1,
    height: 11,
    backgroundColor: colors.border,
    marginHorizontal: 2,
  },
  ratingCount: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  priceSection: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
  },
  price: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 25,
    color: colors.foreground,
    letterSpacing: -0.4,
  },
  mrp: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 16,
    color: colors.textSecondary,
    textDecorationLine: "line-through",
  },
  discountBadge: {
    backgroundColor: colors.destructiveLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.destructiveBorder,
  },
  discountText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11,
    color: colors.error,
  },
  priceSubRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 6,
  },
  taxNote: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  savingsPill: {
    backgroundColor: colors.successLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.successBorder,
  },
  savingsText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 11,
    color: colors.success,
  },
});
