import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router, type Href } from "expo-router";
import {
  ChevronRight,
  FileText,
  Heart,
  HelpCircle,
  Info,
  LogOut,
  MapPin,
  Package,
  Shield,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  User,
} from "lucide-react-native";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { getMyOrders } from "@/services/checkoutService";
import { useAuthStore } from "@/store/authStore";
import { AppHeader } from "@/components/layout/AppHeader";
import { Button } from "@/components/ui/Button";
import { AvatarUpload } from "@/components/account/AvatarUpload";
import { buildAuthHref } from "@/utils/navigation";
import { colors, radius, spacing, textStyles, typography } from "@/theme";

type MenuItem = {
  label: string;
  hint?: string;
  href: Href;
  icon: typeof User;
  destructive?: boolean;
};

const SHOPPING: MenuItem[] = [
  { label: "Orders", hint: "Track, cancel & review", href: "/account/orders", icon: Package },
  { label: "Addresses", hint: "Add, edit & default shipping", href: "/account/addresses", icon: MapPin },
  { label: "Wishlist", hint: "Saved pieces", href: "/(tabs)/wishlist", icon: Heart },
  { label: "Coupons & Offers", hint: "Active promo codes", href: "/account/coupons" as Href, icon: Tag },
];

const ACCOUNT: MenuItem[] = [
  { label: "Profile & Security", hint: "Details, avatar & password", href: "/account/profile", icon: User },
  {
    label: "Delete Account",
    hint: "Permanently deactivate account",
    href: "/account/delete-account" as Href,
    icon: Trash2,
    destructive: true,
  },
];

const SUPPORT_AND_DISCOVER: MenuItem[] = [
  { label: "Help, FAQs & Policies", hint: "Contact, returns & support", href: "/help" as Href, icon: HelpCircle },
  { label: "Privacy Policy", hint: "How we protect your data", href: "/privacy-policy" as Href, icon: Shield },
  { label: "Terms & Conditions", hint: "Storefront terms & returns", href: "/terms-and-conditions" as Href, icon: FileText },
  { label: "Lookbook", hint: "Seasonal campaign edits", href: "/lookbook" as Href, icon: Sparkles },
  { label: "About Nilescart", hint: "Our brand story", href: "/about" as Href, icon: Info },
];

function MenuRow({
  item,
  last,
}: {
  item: MenuItem;
  last?: boolean;
}) {
  const Icon = item.icon;
  const iconColor = item.destructive ? colors.destructive : colors.foreground;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.label}
      onPress={() => router.push(item.href)}
      style={[styles.row, last && styles.rowLast]}
    >
      <View style={[styles.rowIcon, item.destructive && styles.rowIconDestructive]}>
        <Icon size={18} color={iconColor} strokeWidth={1.75} />
      </View>
      <View style={styles.rowCopy}>
        <Text
          style={[
            styles.rowLabel,
            item.destructive && { color: colors.destructive },
          ]}
        >
          {item.label}
        </Text>
        {item.hint ? <Text style={styles.rowHint}>{item.hint}</Text> : null}
      </View>
      <ChevronRight size={18} color={colors.brandStone} strokeWidth={1.75} />
    </Pressable>
  );
}

export function AccountScreen() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const logout = useAuthStore((s) => s.logout);
  const loading = useAuthStore((s) => s.loading);

  const ordersQuery = useQuery({
    queryKey: queryKeys.orders({ page: 1 }),
    queryFn: () => getMyOrders({ page: 1, limit: 10 }),
    enabled: isAuthenticated,
  });

  const displayName =
    user?.name || user?.fullName || user?.email?.split("@")[0] || "there";
  const orderCount =
    ordersQuery.data?.pagination?.total ?? ordersQuery.data?.orders?.length ?? 0;

  const confirmLogout = () => {
    Alert.alert("Log out?", "You will need to sign in again to access orders and saved items.", [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: () => void logout() },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.screen}>
        <AppHeader title="Account" showWishlist={false} />
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View style={styles.screen}>
        <AppHeader title="Account" showWishlist={false} />
        <ScrollView
          style={styles.screen}
          contentContainerStyle={styles.guestContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.kicker}>Account</Text>
          <Text style={styles.heroTitle}>Your edit starts here</Text>
          <Text style={styles.heroBody}>
            Sign in to track orders, save addresses, manage coupons, and keep a
            wishlist of pieces you love.
          </Text>
          <Button
            title="Sign in"
            onPress={() => router.push(buildAuthHref("/(tabs)/account"))}
          />
          <Pressable
            onPress={() => router.push("/(tabs)")}
            style={styles.guestSecondary}
          >
            <ShoppingBag size={16} color={colors.foreground} strokeWidth={1.75} />
            <Text style={styles.guestSecondaryLabel}>Continue shopping</Text>
          </Pressable>

          <Text style={[styles.groupTitle, { marginTop: spacing.xl }]}>
            Support & Brand
          </Text>
          <View style={styles.group}>
            {SUPPORT_AND_DISCOVER.map((item, index) => (
              <MenuRow
                key={item.label}
                item={item}
                last={index === SUPPORT_AND_DISCOVER.length - 1}
              />
            ))}
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <AppHeader title="Account" showWishlist={false} />
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.kicker}>My account</Text>

        <View style={styles.identity}>
          <AvatarUpload displayName={displayName} size={58} showDetails={false} />
          <View style={styles.identityCopy}>
            <Text style={styles.hello}>Hello</Text>
            <Text style={styles.name} numberOfLines={1}>
              {displayName}
            </Text>
            {user?.email ? (
              <Text style={styles.email} numberOfLines={1}>
                {user.email}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.shortcuts}>
          <Pressable
            onPress={() => router.push("/account/orders")}
            style={styles.shortcut}
          >
            <Package size={20} color={colors.foreground} strokeWidth={1.75} />
            <Text style={styles.shortcutLabel}>Orders</Text>
            <Text style={styles.shortcutMeta}>
              {ordersQuery.isLoading
                ? "—"
                : orderCount
                  ? `${orderCount} total`
                  : "None yet"}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => router.push("/account/addresses")}
            style={styles.shortcut}
          >
            <MapPin size={20} color={colors.foreground} strokeWidth={1.75} />
            <Text style={styles.shortcutLabel}>Address</Text>
            <Text style={styles.shortcutMeta}>Manage</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push("/account/coupons" as Href)}
            style={styles.shortcut}
          >
            <Tag size={20} color={colors.foreground} strokeWidth={1.75} />
            <Text style={styles.shortcutLabel}>Coupons</Text>
            <Text style={styles.shortcutMeta}>Offers</Text>
          </Pressable>
        </View>

        <Text style={styles.groupTitle}>Shopping</Text>
        <View style={styles.group}>
          {SHOPPING.map((item, index) => (
            <MenuRow
              key={item.label}
              item={item}
              last={index === SHOPPING.length - 1}
            />
          ))}
        </View>

        <Text style={styles.groupTitle}>Account & Security</Text>
        <View style={styles.group}>
          {ACCOUNT.map((item, index) => (
            <MenuRow
              key={item.label}
              item={item}
              last={index === ACCOUNT.length - 1}
            />
          ))}
        </View>

        <Text style={styles.groupTitle}>Support & Brand</Text>
        <View style={styles.group}>
          {SUPPORT_AND_DISCOVER.map((item, index) => (
            <MenuRow
              key={item.label}
              item={item}
              last={index === SUPPORT_AND_DISCOVER.length - 1}
            />
          ))}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Log out"
          onPress={confirmLogout}
          style={styles.signOut}
        >
          <LogOut size={18} color={colors.foreground} strokeWidth={1.75} />
          <Text style={styles.signOutLabel}>Log out</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing["5xl"],
  },
  guestContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing["2xl"],
    paddingBottom: spacing["5xl"],
    gap: spacing.md,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
  kicker: {
    ...textStyles.eyebrow,
    color: colors.brandAmber,
    letterSpacing: 2.2,
    marginBottom: spacing.sm,
  },
  heroTitle: {
    ...textStyles.screenTitle,
    marginBottom: spacing.sm,
  },
  heroBody: {
    ...textStyles.bodySecondary,
    marginBottom: spacing.lg,
    maxWidth: 320,
  },
  guestSecondary: {
    marginTop: spacing.sm,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  guestSecondaryLabel: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 14,
    color: colors.foreground,
  },
  identity: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.amberMuted,
    borderWidth: 1,
    borderColor: colors.amberBorder,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    borderRadius: radius.lg,
  },
  identityCopy: {
    flex: 1,
    minWidth: 0,
  },
  hello: {
    ...textStyles.eyebrow,
    color: colors.brandGray,
    letterSpacing: 1.4,
  },
  name: {
    marginTop: 2,
    fontFamily: typography.fontFamily.displayMedium,
    fontSize: 22,
    color: colors.foreground,
  },
  email: {
    marginTop: 2,
    ...textStyles.caption,
  },
  shortcuts: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing["2xl"],
  },
  shortcut: {
    flex: 1,
    minHeight: 96,
    backgroundColor: colors.brandCream,
    borderWidth: 1,
    borderColor: colors.amberRing,
    borderRadius: radius.md,
    padding: spacing.md,
    justifyContent: "space-between",
  },
  shortcutLabel: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 13,
    color: colors.foreground,
    marginTop: spacing.sm,
  },
  shortcutMeta: {
    ...textStyles.caption,
    marginTop: 2,
  },
  groupTitle: {
    ...textStyles.eyebrow,
    color: colors.brandStone,
    letterSpacing: 1.6,
    marginBottom: spacing.sm,
  },
  group: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    marginBottom: spacing.xl,
    overflow: "hidden",
  },
  row: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.brandCream,
    alignItems: "center",
    justifyContent: "center",
  },
  rowIconDestructive: {
    backgroundColor: colors.destructiveLight,
  },
  rowCopy: {
    flex: 1,
  },
  rowLabel: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 15,
    color: colors.foreground,
  },
  rowHint: {
    ...textStyles.caption,
    marginTop: 1,
  },
  signOut: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.card,
  },
  signOutLabel: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 14,
    color: colors.foreground,
  },
});
