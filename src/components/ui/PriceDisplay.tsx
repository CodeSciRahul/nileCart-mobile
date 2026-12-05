import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { Badge } from "@/components/ui/Badge";
import { formatMoney, getDiscountPercent } from "@/utils/format";
import { colors, spacing, typography } from "@/theme";

type Props = {
  price?: number | null;
  mrp?: number | null;
  discountPercent?: number;
  currency?: string;
  size?: "sm" | "md" | "lg";
  showSavings?: boolean;
  showTaxNote?: boolean;
  discountStyle?: "pill" | "tag";
  style?: StyleProp<ViewStyle>;
};

export function PriceDisplay({
  price,
  mrp,
  discountPercent,
  currency = "UGX",
  size = "sm",
  showSavings = false,
  showTaxNote = false,
  discountStyle = "pill",
  style,
}: Props) {
  const computedDiscount =
    discountPercent && discountPercent > 0
      ? discountPercent
      : getDiscountPercent(price ?? undefined, mrp ?? undefined);

  const hasMrp =
    mrp != null && price != null && Number(mrp) > Number(price);
  const savings = hasMrp ? Number(mrp) - Number(price) : 0;

  return (
    <View style={[styles.wrap, style]}>
      <View style={styles.row}>
        <Text style={[styles.price, styles[`price_${size}`]]}>
          {formatMoney(price, currency)}
        </Text>
        {hasMrp ? (
          <Text style={[styles.mrp, styles[`mrp_${size}`]]}>
            {formatMoney(mrp, currency)}
          </Text>
        ) : null}
        {computedDiscount > 0 ? (
          discountStyle === "tag" ? (
            <Badge label={`${computedDiscount}% OFF`} variant="discount" />
          ) : (
            <View style={styles.inlineDiscount}>
              <Text style={styles.inlineDiscountText}>
                {computedDiscount}% OFF
              </Text>
            </View>
          )
        ) : null}
      </View>

      {(showSavings && savings > 0) || showTaxNote ? (
        <View style={styles.metaRow}>
          {showSavings && savings > 0 ? (
            <Text style={styles.savingsText}>
              You save {formatMoney(savings, currency)}
            </Text>
          ) : null}
          {showSavings && savings > 0 && showTaxNote ? (
            <Text style={styles.dot}>·</Text>
          ) : null}
          {showTaxNote ? (
            <Text style={styles.taxNote}>Inclusive of all taxes</Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 3,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    gap: spacing.sm,
  },
  price: {
    fontFamily: typography.fontFamily.black,
    color: colors.black,
    fontVariant: ["tabular-nums"],
  },
  price_sm: {
    fontSize: 14,
    lineHeight: 18,
  },
  price_md: {
    fontSize: 18,
    lineHeight: 22,
  },
  price_lg: {
    fontSize: 24,
    lineHeight: 30,
  },
  mrp: {
    fontFamily: typography.fontFamily.regular,
    color: colors.mutedForeground,
    textDecorationLine: "line-through",
    fontVariant: ["tabular-nums"],
  },
  mrp_sm: {
    fontSize: 12,
    lineHeight: 16,
  },
  mrp_md: {
    fontSize: 14,
    lineHeight: 18,
  },
  mrp_lg: {
    fontSize: 15,
    lineHeight: 20,
  },
  inlineDiscount: {
    backgroundColor: colors.warningLight,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 3,
  },
  inlineDiscountText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    color: colors.warning,
    letterSpacing: 0.3,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
  },
  savingsText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 12,
    color: colors.success,
  },
  dot: {
    fontSize: 12,
    color: colors.brandStone,
  },
  taxNote: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11,
    color: colors.mutedForeground,
  },
});

