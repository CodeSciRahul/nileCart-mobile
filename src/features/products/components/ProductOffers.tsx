import { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronRight, Percent, Tag, X } from "lucide-react-native";
import { queryKeys } from "@/constants/queryKeys";
import { getActiveCoupons } from "@/services/couponService";
import { useUiStore } from "@/store/uiStore";
import { colors, radius, typography } from "@/theme";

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

  // Match website behavior: render offer cards only when real backend offers are active
  if (!coupons.length) {
    return null;
  }

  const handleSelect = (code?: string) => {
    if (!code) return;
    setSelectedCode(code);
    showToast(`Use code ${code} in your Shopping Bag at checkout`, "success");
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.titleLeft}>
          <Tag size={15} color={colors.brandAmber} strokeWidth={2.2} />
          <Text style={styles.sectionTitle}>Available Offers</Text>
        </View>
        {coupons.length > 1 ? (
          <Pressable
            onPress={() => setModalVisible(true)}
            style={styles.viewAllBtn}
            hitSlop={8}
          >
            <Text style={styles.viewAllText}>
              View All ({coupons.length})
            </Text>
            <ChevronRight size={14} color={colors.foreground} />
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
              style={styles.offerCard}
            >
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

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setModalVisible(false)}
          />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>All Active Coupons</Text>
              <Pressable onPress={() => setModalVisible(false)} hitSlop={8}>
                <X size={20} color={colors.foreground} />
              </Pressable>
            </View>
            {coupons.map((offer, idx) => {
              const code = offer.code || "";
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
                    style={styles.modalCopyBtn}
                  >
                    <Text style={styles.modalCopyText}>
                      {selectedCode === code ? "NOTED" : "SELECT"}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.card,
    paddingVertical: 14,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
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
  },
  viewAllText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12,
    color: colors.foreground,
  },
  cardsRow: {
    paddingHorizontal: 16,
    gap: 10,
  },
  offerCard: {
    width: 245,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 8,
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
    borderRadius: radius.xs,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: colors.warningLight,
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
    paddingVertical: 5,
    borderRadius: radius.xs,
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
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.overlay,
  },
  modalSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: 20,
    paddingBottom: 34,
    gap: 12,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  modalTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 16,
    color: colors.foreground,
  },
  modalCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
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
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.sm,
  },
  modalCopyText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11,
    color: colors.white,
  },
});
