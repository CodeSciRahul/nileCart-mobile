import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Tag } from "lucide-react-native";
import type { CartItem, CartResponse } from "@/types/models";
import { getMrpSavings } from "@/utils/cartPricing";
import { formatMoney } from "@/utils/format";
import { colors, radius, spacing, typography } from "@/theme";

type Props = {
  cart?: CartResponse | null;
  items?: CartItem[];
  currency?: string;
};

/**
 * Backend-synchronized order price summary aligned with website PriceSummary.jsx.
 */
export function PriceSummary({
  cart,
  items = [],
  currency = "UGX",
}: Props) {
  const { totalMrp, mrpDiscount } = useMemo(
    () => getMrpSavings(items),
    [items]
  );

  const subtotal = cart?.subtotal ?? 0;
  const couponDiscount = cart?.discount ?? 0;
  const shippingFee = cart?.shippingFee ?? 0;
  const total = cart?.total ?? subtotal;
  const freeShippingThreshold = cart?.freeShippingThreshold;
  const totalSavings = mrpDiscount + couponDiscount;

  return (
    <View style={styles.card}>
      <Text style={styles.heading}>Price Details</Text>

      <View style={styles.rows}>
        {totalMrp > 0 ? (
          <View style={styles.row}>
            <Text style={styles.label}>Total MRP</Text>
            <Text style={styles.value}>{formatMoney(totalMrp, currency)}</Text>
          </View>
        ) : null}

        {mrpDiscount > 0 ? (
          <View style={styles.row}>
            <Text style={styles.discountLabel}>Discount on MRP</Text>
            <Text style={styles.discountValue}>
              - {formatMoney(mrpDiscount, currency)}
            </Text>
          </View>
        ) : null}

        <View style={styles.row}>
          <Text style={styles.label}>Bag total</Text>
          <Text style={styles.value}>{formatMoney(subtotal, currency)}</Text>
        </View>

        {couponDiscount > 0 ? (
          <View style={styles.row}>
            <View style={styles.couponLabelRow}>
              <Tag size={12} color={colors.success} />
              <Text style={styles.discountLabel}>Coupon discount</Text>
            </View>
            <Text style={styles.discountValue}>
              - {formatMoney(couponDiscount, currency)}
            </Text>
          </View>
        ) : null}

        <View style={styles.row}>
          <Text style={styles.label}>Delivery</Text>
          {shippingFee === 0 ? (
            <Text style={styles.freeText}>FREE</Text>
          ) : (
            <Text style={styles.value}>
              {formatMoney(shippingFee, currency)}
            </Text>
          )}
        </View>

        {freeShippingThreshold && shippingFee > 0 ? (
          <Text style={styles.thresholdHint}>
            Free delivery on orders above{" "}
            {formatMoney(freeShippingThreshold, currency)}
          </Text>
        ) : null}

        <View style={styles.divider} />

        <View style={styles.row}>
          <Text style={styles.totalLabel}>Total Amount</Text>
          <Text style={styles.totalValue}>{formatMoney(total, currency)}</Text>
        </View>

        {totalSavings > 0 ? (
          <View style={styles.savingsBanner}>
            <Text style={styles.savingsText}>
              You are saving {formatMoney(totalSavings, currency)} on this order
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  heading: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.xs,
    textTransform: "uppercase",
    letterSpacing: 1.5,
    color: colors.textSecondary,
  },
  rows: {
    gap: spacing.sm + 2,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  value: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.size.sm,
    color: colors.foreground,
  },
  couponLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  discountLabel: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.size.sm,
    color: colors.success,
  },
  discountValue: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.size.sm,
    color: colors.success,
  },
  freeText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.sm,
    color: colors.success,
  },
  thresholdHint: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11.5,
    color: colors.textSecondary,
    lineHeight: 16,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.xs,
  },
  totalLabel: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.md,
    color: colors.foreground,
  },
  totalValue: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.md,
    color: colors.foreground,
  },
  savingsBanner: {
    backgroundColor: colors.successLight,
    borderWidth: 1,
    borderColor: colors.successBorder,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    marginTop: spacing.xs,
  },
  savingsText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12,
    color: colors.success,
  },
});

