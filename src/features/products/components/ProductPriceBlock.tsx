import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Sparkles, Star } from "lucide-react-native";
import { Badge } from "@/components/ui/Badge";
import { PriceDisplay } from "@/components/ui/PriceDisplay";
import { triggerHaptic } from "@/utils/haptics";
import { colors, radius, shadows, spacing, typography } from "@/theme";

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
  const hasRating = ratingAverage > 0 && reviewCount > 0;

  return (
    <View style={styles.card}>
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
                triggerHaptic("selection");
                router.push(`/shop/${categorySlug}`);
              }
            }}
            disabled={!categorySlug}
            style={({ pressed }) => [
              styles.categoryChip,
              pressed && categorySlug && styles.pressed,
            ]}
          >
            <Text style={styles.categoryChipText} numberOfLines={1}>
              {categoryName}
            </Text>
          </Pressable>
        ) : null}

        {isNewArrival ? (
          <Badge
            label="New Season"
            variant="new"
            rounded="full"
            icon={<Sparkles size={10} color={colors.brandInk} strokeWidth={2.3} />}
          />
        ) : null}
      </View>

      <Text style={styles.title}>{title}</Text>

      <Pressable
        onPress={() => {
          triggerHaptic("selection");
          onPressReviews?.();
        }}
        style={({ pressed }) => [styles.ratingRow, pressed && styles.pressed]}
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

      <View style={styles.priceSection}>
        <PriceDisplay
          price={price}
          mrp={mrp}
          currency={currency}
          size="lg"
          showSavings
          showTaxNote
          discountStyle="tag"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.md,
    padding: spacing.lg,
    borderRadius: radius["2xl"],
    backgroundColor: colors.card,
    gap: spacing.sm + 2,
    ...shadows.card,
  },
  metaChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
  },
  brandChip: {
    backgroundColor: colors.surfaceWarm,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  brandChipText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10.5,
    letterSpacing: 0.7,
    textTransform: "uppercase",
    color: colors.foreground,
  },
  categoryChip: {
    backgroundColor: colors.surfaceWarm,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  categoryChipText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 11,
    color: colors.textSecondary,
  },
  pressed: {
    opacity: 0.78,
  },
  title: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 20,
    lineHeight: 27,
    letterSpacing: -0.25,
    color: colors.foreground,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  ratingPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.warningLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  ratingPillNew: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.surfaceWarm,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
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
    paddingTop: spacing.sm + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderSoft,
  },
});
