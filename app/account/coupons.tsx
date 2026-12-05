import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Check, Copy, Tag, Ticket } from "lucide-react-native";
import { queryKeys } from "@/constants/queryKeys";
import { getActiveCoupons, type ActiveCoupon } from "@/services/couponService";
import { getPaymentConfig } from "@/services/checkoutService";
import { useUiStore } from "@/store/uiStore";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/EmptyState";
import { formatMoney } from "@/utils/format";
import { colors, radius, shadows, spacing, textStyles, typography } from "@/theme";

function formatDiscountLabel(coupon: ActiveCoupon, currency: string) {
  if (coupon.discountType === "percentage") {
    const pct = coupon.discountValue ?? 0;
    const text = `${pct}% OFF`;
    return coupon.maxDiscount
      ? `${text} (up to ${formatMoney(coupon.maxDiscount, currency)})`
      : text;
  }
  return `${formatMoney(coupon.discountValue ?? 0, currency)} OFF`;
}

function CouponsContent() {
  const insets = useSafeAreaInsets();
  const showToast = useUiStore((s) => s.showToast);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);

  const couponsQuery = useQuery({
    queryKey: queryKeys.coupons.active,
    queryFn: getActiveCoupons,
  });

  const paymentConfigQuery = useQuery({
    queryKey: queryKeys.payment.config,
    queryFn: getPaymentConfig,
    staleTime: 5 * 60 * 1000,
  });
  const currency = paymentConfigQuery.data?.currency || "UGX";

  if (couponsQuery.isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.brandAmber} size="large" />
      </View>
    );
  }

  if (couponsQuery.isError) {
    return (
      <ErrorState
        description="Could not load coupons. Please try again later."
        onRetry={() => couponsQuery.refetch()}
      />
    );
  }

  const coupons = ((couponsQuery.data?.coupons || []) as ActiveCoupon[]).filter(
    (c) => Boolean(c.code)
  );

  const handleSelectCoupon = (code?: string) => {
    if (!code) return;
    setSelectedCode(code);
    showToast(`Use code ${code} in your Bag or Checkout`, "success");
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: Math.max(insets.bottom, spacing.xl) + spacing["2xl"] },
      ]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={couponsQuery.isRefetching}
          onRefresh={() => couponsQuery.refetch()}
          tintColor={colors.brandAmber}
        />
      }
    >
      <Text style={styles.kicker}>Offers</Text>
      <Text style={styles.heading}>Coupons & Deals</Text>
      <Text style={styles.subtitle}>
        Available offers you can apply in your Shopping Bag or Checkout.
      </Text>

      {coupons.length === 0 ? (
        <View style={styles.emptyBox}>
          <View style={styles.emptyIconWrap}>
            <Ticket size={34} color={colors.brandAmber} strokeWidth={1.6} />
          </View>
          <Text style={styles.emptyTitle}>No coupons right now</Text>
          <Text style={styles.emptyBody}>
            Check back soon for new offers and seasonal promo codes.
          </Text>
          <Button
            title="Browse Collections"
            onPress={() => router.push("/collections")}
            style={{ marginTop: spacing.md }}
          />
        </View>
      ) : (
        <View style={styles.cards}>
          {coupons.map((coupon) => {
            const code = coupon.code || "";
            const isSelected = selectedCode === code;
            return (
              <View key={code} style={styles.couponCard}>
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.codeText}>{code}</Text>
                    <Text style={styles.discountText}>
                      {formatDiscountLabel(coupon, currency)}
                    </Text>
                  </View>
                  <View style={styles.tagCircle}>
                    <Tag size={17} color={colors.brandAmber} />
                  </View>
                </View>

                {coupon.description ? (
                  <Text style={styles.descText}>{coupon.description}</Text>
                ) : null}

                <View style={styles.metaRow}>
                  {coupon.minOrderAmount && coupon.minOrderAmount > 0 ? (
                    <View style={styles.metaChip}>
                      <Text style={styles.metaChipText}>
                        Min. order {formatMoney(coupon.minOrderAmount, currency)}
                      </Text>
                    </View>
                  ) : null}
                  {coupon.eligibleUserType && coupon.eligibleUserType !== "all" ? (
                    <View style={styles.metaChip}>
                      <Text style={styles.metaChipText}>
                        {coupon.eligibleUserType} users
                      </Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.cardActions}>
                  <Pressable
                    onPress={() => handleSelectCoupon(code)}
                    style={[
                      styles.copyBtn,
                      isSelected && styles.copyBtnSelected,
                    ]}
                  >
                    {isSelected ? (
                      <>
                        <Check size={14} color={colors.success} />
                        <Text
                          style={[styles.copyBtnText, { color: colors.success }]}
                        >
                          Code Selected
                        </Text>
                      </>
                    ) : (
                      <>
                        <Copy size={14} color={colors.foreground} />
                        <Text style={styles.copyBtnText}>Select Code</Text>
                      </>
                    )}
                  </Pressable>

                  <Pressable
                    onPress={() => router.push("/(tabs)/cart")}
                    style={styles.goToBagBtn}
                  >
                    <Text style={styles.goToBagText}>Go to Bag →</Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

export default function CouponsRoute() {
  return (
    <ProtectedRoute
      redirectPath="/account/coupons"
      title="Sign in to view coupons"
      description="Sign in to view your available Nilescart offers and promo codes."
    >
      <CouponsContent />
    </ProtectedRoute>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
  content: { padding: spacing.lg, gap: spacing.sm },
  kicker: {
    ...textStyles.eyebrow,
    color: colors.brandAmber,
    letterSpacing: 2,
  },
  heading: {
    ...textStyles.sectionTitle,
  },
  subtitle: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  emptyBox: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.amberBorder,
    borderRadius: radius.xl,
    padding: spacing["2xl"],
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.card,
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.amberMuted,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  emptyTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.lg,
    color: colors.foreground,
  },
  emptyBody: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    textAlign: "center",
  },
  cards: { gap: spacing.md },
  couponCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.amberBorder,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.sm,
    ...shadows.xs,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  codeText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.lg,
    color: colors.brandAmber,
    letterSpacing: 0.8,
  },
  discountText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.sm,
    color: colors.foreground,
    marginTop: 2,
  },
  tagCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.amberMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  descText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  metaChip: {
    backgroundColor: colors.surface,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  metaChipText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 11,
    color: colors.textSecondary,
  },
  cardActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  copyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: colors.amberBorder,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 3,
  },
  copyBtnSelected: {
    borderColor: colors.successBorder,
    backgroundColor: colors.successLight,
  },
  copyBtnText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12.5,
    color: colors.foreground,
  },
  goToBagBtn: {
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  goToBagText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 12.5,
    color: colors.foreground,
  },
});

