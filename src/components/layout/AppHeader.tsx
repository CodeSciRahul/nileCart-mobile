import { Pressable, Platform, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import {
  Bell,
  ChevronLeft,
  Heart,
  Search,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react-native";
import { BrandLogo } from "@/components/BrandLogo";
import { useCartCount } from "@/hooks/useCart";
import { useWishlistQuery } from "@/hooks/useWishlist";
import { navigateBackOrFallback } from "@/utils/navigation";
import { triggerHaptic } from "@/utils/haptics";
import { colors, radius, shadows, spacing, typography } from "@/theme";

type AppHeaderProps = {
  /** Renders wordmark when omitted; renders crisp section title when provided. */
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  showSearch?: boolean;
  showWishlist?: boolean;
  showNotifications?: boolean;
  hasNotificationDot?: boolean;
  showBag?: boolean;
  onBack?: () => void;
  onNotificationsPress?: () => void;
};

function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{count > 99 ? "99+" : count}</Text>
    </View>
  );
}

/**
 * Shared native mobile application header with frosted utility action pills,
 * wordmark/section title hierarchy, live wishlist/bag badges, and notification access.
 */
export function AppHeader({
  title,
  subtitle,
  showBack = false,
  showSearch = true,
  showWishlist = true,
  showNotifications = false,
  hasNotificationDot = true,
  showBag = true,
  onBack,
  onNotificationsPress,
}: AppHeaderProps) {
  const { count: cartCount } = useCartCount();
  const wishlistQuery = useWishlistQuery();
  const wishlistCount = wishlistQuery.data
    ? (wishlistQuery.data.count ??
        wishlistQuery.data.products?.length ??
        wishlistQuery.data.items?.length ??
        0)
    : 0;

  return (
    <View style={styles.bar}>
      <View style={styles.left}>
        {showBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={8}
            android_ripple={
              Platform.OS === "android"
                ? { color: colors.inkMuted, borderless: true, radius: 22 }
                : undefined
            }
            onPress={() => {
              triggerHaptic("selection");
              if (onBack) onBack();
              else navigateBackOrFallback();
            }}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            <ChevronLeft size={21} color={colors.foreground} strokeWidth={2.2} />
          </Pressable>
        ) : null}

        {title ? (
          <View style={styles.titleWrap}>
            <Text numberOfLines={1} style={styles.title}>
              {title}
            </Text>
            {subtitle ? (
              <Text numberOfLines={1} style={styles.subtitle}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        ) : (
          <BrandLogo size="md" />
        )}
      </View>

      <View style={styles.actions}>
        {showSearch ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Search products"
            hitSlop={6}
            android_ripple={
              Platform.OS === "android"
                ? { color: colors.inkMuted, borderless: true, radius: 20 }
                : undefined
            }
            onPress={() => {
              triggerHaptic("selection");
              router.push("/search");
            }}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            <Search size={18} color={colors.foreground} strokeWidth={2} />
          </Pressable>
        ) : null}

        {showNotifications ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Notifications and drops"
            hitSlop={6}
            android_ripple={
              Platform.OS === "android"
                ? { color: colors.inkMuted, borderless: true, radius: 20 }
                : undefined
            }
            onPress={() => {
              triggerHaptic("selection");
              if (onNotificationsPress) onNotificationsPress();
              else router.push("/help");
            }}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            <Bell size={18} color={colors.foreground} strokeWidth={2} />
            {hasNotificationDot ? <View style={styles.notifDot} /> : null}
          </Pressable>
        ) : null}

        {showWishlist ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              wishlistCount > 0 ? `Wishlist, ${wishlistCount} items` : "Wishlist"
            }
            hitSlop={6}
            android_ripple={
              Platform.OS === "android"
                ? { color: colors.inkMuted, borderless: true, radius: 20 }
                : undefined
            }
            onPress={() => {
              triggerHaptic("selection");
              router.push("/(tabs)/wishlist");
            }}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            <Heart size={18} color={colors.foreground} strokeWidth={2} />
            <CountBadge count={wishlistCount} />
          </Pressable>
        ) : null}

        {showBag ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={cartCount > 0 ? `Bag, ${cartCount} items` : "Bag"}
            hitSlop={6}
            android_ripple={
              Platform.OS === "android"
                ? { color: colors.inkMuted, borderless: true, radius: 20 }
                : undefined
            }
            onPress={() => {
              triggerHaptic("selection");
              router.push("/(tabs)/cart");
            }}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            <ShoppingBag size={18} color={colors.foreground} strokeWidth={2} />
            <CountBadge count={cartCount} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/**
 * Compact utility actions (Search + Bag badge) for native Stack headers like Shop.
 */
export function StackHeaderActions({
  showSearch = true,
  showBag = true,
}: {
  showSearch?: boolean;
  showBag?: boolean;
}) {
  const { count: cartCount } = useCartCount();

  return (
    <View style={styles.stackActions}>
      {showSearch ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Search"
          hitSlop={8}
          onPress={() => {
            triggerHaptic("selection");
            router.push("/search");
          }}
          style={({ pressed }) => [styles.stackIconBtn, pressed && styles.pressed]}
        >
          <Search size={19} color={colors.foreground} strokeWidth={2} />
        </Pressable>
      ) : null}

      {showBag ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={cartCount > 0 ? `Bag, ${cartCount} items` : "Bag"}
          hitSlop={8}
          onPress={() => {
            triggerHaptic("selection");
            router.push("/(tabs)/cart");
          }}
          style={({ pressed }) => [styles.stackIconBtn, pressed && styles.pressed]}
        >
          <ShoppingBag size={19} color={colors.foreground} strokeWidth={2} />
          <CountBadge count={cartCount} />
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * Website-aligned Checkout security indicator for the native checkout header.
 */
export function CheckoutSecureBadge() {
  return (
    <View style={styles.securePill}>
      <ShieldCheck size={14} color={colors.success} strokeWidth={2.2} />
      <Text style={styles.secureText}>100% Secure</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSoft,
    ...shadows.xs,
  },
  left: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minWidth: 0,
  },
  titleWrap: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.xl,
    color: colors.foreground,
    letterSpacing: -0.35,
  },
  subtitle: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.mutedForeground,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    flexShrink: 0,
  },
  iconBtn: {
    width: 37,
    height: 37,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.94 }],
  },
  notifDot: {
    position: "absolute",
    top: 7,
    right: 8,
    width: 7.5,
    height: 7.5,
    borderRadius: radius.full,
    backgroundColor: colors.brandAmber,
    borderWidth: 1.5,
    borderColor: colors.surfaceWarm,
  },
  badge: {
    position: "absolute",
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: radius.full,
    backgroundColor: colors.brandInk,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: colors.white,
    ...shadows.xs,
  },
  badgeText: {
    fontFamily: typography.fontFamily.black,
    fontSize: 9,
    lineHeight: 11,
    color: colors.brandYellow,
  },
  stackActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  stackIconBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
  },
  securePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.successMuted,
    borderWidth: 1,
    borderColor: colors.successBorder,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
  },
  secureText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 10,
    color: colors.success,
    letterSpacing: 0.2,
  },
});
