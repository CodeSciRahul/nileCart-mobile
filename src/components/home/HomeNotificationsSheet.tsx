import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { BellRing, ChevronRight, Package, Sparkles, Tag } from "lucide-react-native";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { triggerHaptic } from "@/utils/haptics";
import { colors, gradients, radius, spacing, typography } from "@/theme";

type Props = {
  visible: boolean;
  onClose: () => void;
  announcementMessage?: string | null;
  hasFlashSale?: boolean;
  flashSaleTitle?: string | null;
};

/**
 * Native notifications & member drops sheet opened from the Home header bell button.
 */
export function HomeNotificationsSheet({
  visible,
  onClose,
  announcementMessage,
  hasFlashSale = false,
  flashSaleTitle,
}: Props) {
  const goTo = (path: string) => {
    triggerHaptic("selection");
    onClose();
    router.push(path as never);
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Alerts & Member Drops"
      subtitle="Live promotions, flash drops, and order notifications"
      headerLeft={
        <View style={styles.headerBadge}>
          <BellRing size={17} color={colors.brandInk} strokeWidth={2.1} />
        </View>
      }
    >
      <View style={styles.list}>
        {hasFlashSale ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => goTo("/shop/all")}
            style={({ pressed }) => [styles.promoCard, pressed && styles.pressed]}
          >
            <GradientSurface
              colors={gradients.obsidianPromo}
              direction="diagonal"
              borderRadius={radius.xl}
            />
            <View style={styles.promoIcon}>
              <Sparkles size={16} color={colors.brandYellow} strokeWidth={2.2} />
            </View>
            <View style={styles.copy}>
              <Text style={styles.promoTitle}>
                {flashSaleTitle || "Limited Flash Drop Live Now"}
              </Text>
              <Text style={styles.promoSub}>Tap to shop featured sale edits</Text>
            </View>
            <ChevronRight size={16} color={colors.brandYellow} />
          </Pressable>
        ) : null}

        <Pressable
          accessibilityRole="button"
          onPress={() => goTo("/shop/all")}
          style={({ pressed }) => [styles.itemCard, pressed && styles.pressed]}
        >
          <View style={styles.itemIcon}>
            <Tag size={16} color={colors.brandInk} strokeWidth={2} />
          </View>
          <View style={styles.copy}>
            <Text style={styles.itemTitle}>Member Offer · CODE: NILES20</Text>
            <Text style={styles.itemSub} numberOfLines={2}>
              {announcementMessage?.trim() ||
                "Unlock day-sale member prices with easy doorstep returns."}
            </Text>
          </View>
          <ChevronRight size={16} color={colors.brandStone} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => goTo("/account/orders")}
          style={({ pressed }) => [styles.itemCard, pressed && styles.pressed]}
        >
          <View style={styles.itemIcon}>
            <Package size={16} color={colors.brandInk} strokeWidth={2} />
          </View>
          <View style={styles.copy}>
            <Text style={styles.itemTitle}>Order & Delivery Updates</Text>
            <Text style={styles.itemSub}>
              Track shipments, payment confirmations, and order status.
            </Text>
          </View>
          <ChevronRight size={16} color={colors.brandStone} />
        </Pressable>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  headerBadge: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.brandYellow,
    alignItems: "center",
    justifyContent: "center",
  },
  list: {
    gap: spacing.sm + 2,
  },
  promoCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md + 2,
    borderRadius: radius.xl,
    overflow: "hidden",
  },
  promoIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: "rgba(253, 216, 53, 0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  promoTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 13.5,
    color: colors.white,
  },
  promoSub: {
    marginTop: 2,
    fontFamily: typography.fontFamily.regular,
    fontSize: 12,
    color: colors.brandYellow,
  },
  itemCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md + 2,
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceWarm,
  },
  itemIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  copy: {
    flex: 1,
    minWidth: 0,
  },
  itemTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 13.5,
    color: colors.foreground,
  },
  itemSub: {
    marginTop: 2,
    fontFamily: typography.fontFamily.regular,
    fontSize: 12,
    lineHeight: 17,
    color: colors.mutedForeground,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.985 }],
  },
});

