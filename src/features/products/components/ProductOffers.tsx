import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronRight, Percent, Tag } from "lucide-react-native";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { queryKeys } from "@/constants/queryKeys";
import { getActiveCoupons } from "@/services/couponService";
import { useUiStore } from "@/store/uiStore";
import { triggerHaptic } from "@/utils/haptics";
import { colors, gradients, radius, shadows, spacing, typography } from "@/theme";

type CouponOffer = {
  code?: string;
  description?: string;
  discountType?: string;
  value?: number;
  minOrderAmount?: number;
};

export function ProductOffers() {
  const showToast = useUiStore((s) => s.showToast);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const couponsQuery = useQuery({
    queryKey: queryKeys.coupons.active,
    queryFn: getActiveCoupons,
    staleTime: 60_000,
  });

  const coupons = ((couponsQuery.data?.coupons || []) as CouponOffer[]).filter(
    (c) => Boolean(c.code)
  );

  // Render offer cards only when real backend offers are active
  if (!coupons.length) {
    return null;
  }

  const handleSelect = (code?: string) => {
    if (!code) return;
    triggerHaptic("light");
    setSelectedCode(code);
    showToast(`Use code ${code} in your Shopping Bag at checkout`, "success");
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleLeft}>
          <Tag size={15} color={colors.brandAmber} strokeWidth={2.2} />
          <Text style={styles.sectionTitle}>Available Offers</Text>
        </View>
        {coupons.length > 1 ? (
          <Pressable
            onPress={() => {
              triggerHaptic("selection");
              setModalVisible(true);
            }}
            style={({ pressed }) => [styles.viewAllBtn, pressed && styles.pressed]}
            hitSlop={8}
          >
            <Text style={styles.viewAllText}>
              View All ({coupons.length})
            </Text>
            <ChevronRight size={13} color={colors.foreground} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.cardsRow}
      >
        {coupons.map((offer, idx) => {
          const code = offer.code || "";
          const isSelected = selectedCode === code;
          return (
            <Pressable
              key={code || idx}
              onPress={() => handleSelect(code)}
              style={({ pressed }) => [styles.offerCard, pressed && styles.pressed]}
            >
              <GradientSurface
                colors={gradients.amberSoftWash}
                direction="diagonal"
                borderRadius={radius.xl}
              />
              <View style={styles.offerTop}>
                <Percent size={12} color={colors.brandInk} />
                <Text style={styles.offerTitle} numberOfLines={1}>
                  {code}
                </Text>
              </View>
              <Text style={styles.offerSub} numberOfLines={2}>
                {offer.description || "Apply at checkout for instant savings."}
              </Text>
              <View style={styles.codeRow}>
                <View style={styles.codeBox}>
                  <Text style={styles.codeText}>{code}</Text>
                </View>
                <View
                  style={[styles.copyBtn, isSelected && styles.copyBtnCopied]}
                >
                  {!isSelected ? (
                    <GradientSurface
                      colors={gradients.primaryCta}
                      direction="horizontal"
                      borderRadius={radius.full}
                    />
                  ) : null}
                  {isSelected ? (
                    <>
                      <Check size={11} color={colors.white} />
                      <Text style={styles.copyBtnText}>NOTED</Text>
                    </>
                  ) : (
                    <Text style={styles.copyBtnText}>APPLY IN BAG</Text>
                  )}
                </View>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      <BottomSheet
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title="All Active Coupons"
        subtitle="Tap a code to note it for checkout"
        maxHeightPct="72%"
      >
        <View style={styles.sheetList}>
          {coupons.map((offer, idx) => {
            const code = offer.code || "";
            const isSelected = selectedCode === code;
            return (
              <View key={code || idx} style={styles.modalCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalOfferTitle}>{code}</Text>
                  <Text style={styles.modalOfferDesc}>
                    {offer.description ||
                      "Eligible at checkout when minimum requirements are met."}
                  </Text>
                </View>
                <Pressable
                  onPress={() => handleSelect(code)}
                  style={[styles.modalCopyBtn, isSelected && styles.copyBtnCopied]}
                >
                  <Text style={styles.modalCopyText}>
                    {isSelected ? "NOTED" : "SELECT"}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.md,
    borderRadius: radius["2xl"],
    backgroundColor: colors.card,
    paddingVertical: spacing.lg,
    ...shadows.card,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    marginBottom: 12,
  },
  titleLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  sectionTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 15,
    color: colors.foreground,
  },
  viewAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceWarm,
  },
  viewAllText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 11.5,
    color: colors.foreground,
  },
  cardsRow: {
    paddingHorizontal: spacing.lg,
    gap: 10,
  },
  offerCard: {
    width: 245,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.xl,
    padding: 12,
    gap: 8,
    overflow: "hidden",
  },
  offerTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  offerTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 13,
    color: colors.foreground,
    flex: 1,
  },
  offerSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11.5,
    color: colors.textSecondary,
    lineHeight: 16,
  },
  codeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
  },
  codeBox: {
    borderWidth: 1,
    borderColor: colors.brandAmber,
    borderStyle: "dashed",
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: colors.white,
  },
  codeText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11.5,
    color: colors.foreground,
    letterSpacing: 0.6,
  },
  copyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
    overflow: "hidden",
  },
  copyBtnCopied: {
    backgroundColor: colors.success,
  },
  copyBtnText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    color: colors.white,
    letterSpacing: 0.4,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.98 }],
  },
  sheetList: {
    gap: 10,
  },
  modalCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceWarm,
  },
  modalOfferTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 13.5,
    color: colors.foreground,
  },
  modalOfferDesc: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  modalCopyBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  modalCopyText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11,
    color: colors.white,
  },
});
