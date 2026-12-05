import { StyleSheet, View } from "react-native";
import { Tabs } from "expo-router";
import { Heart, Home, LayoutGrid, ShoppingBag, User } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCartCount } from "@/hooks/useCart";
import { useWishlistQuery } from "@/hooks/useWishlist";
import { triggerHaptic } from "@/utils/haptics";
import { colors, radius, shadows, typography } from "@/theme";

const TAB_BADGE_STYLE = {
  backgroundColor: colors.brandInk,
  color: colors.brandYellow,
  fontFamily: typography.fontFamily.black,
  fontSize: 9.5,
  minWidth: 17,
  height: 17,
  borderRadius: 9,
  lineHeight: 15,
};

function TabIconPill({
  focused,
  children,
}: {
  focused: boolean;
  children: React.ReactNode;
}) {
  return (
    <View style={[styles.iconPill, focused && styles.iconPillActive]}>
      {children}
    </View>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { count: cartCount } = useCartCount();
  const wishlistQuery = useWishlistQuery();
  const wishlistCount = wishlistQuery.data
    ? (wishlistQuery.data.count ??
        wishlistQuery.data.products?.length ??
        wishlistQuery.data.items?.length ??
        0)
    : 0;

  return (
    <Tabs
      screenListeners={{
        tabPress: () => {
          triggerHaptic("selection");
        },
      }}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brandInk,
        tabBarInactiveTintColor: colors.brandStone,
        tabBarHideOnKeyboard: true,
        tabBarAllowFontScaling: false,
        tabBarItemStyle: {
          paddingHorizontal: 0,
          paddingTop: 2,
        },
        tabBarLabelStyle: {
          fontFamily: typography.fontFamily.semibold,
          fontSize: 10.5,
          letterSpacing: 0.1,
          marginTop: 2,
        },
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopWidth: 0,
          height: 62 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 6,
          ...shadows.sticky,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size, focused }) => (
            <TabIconPill focused={focused}>
              <Home color={color} size={size - 2} strokeWidth={focused ? 2.3 : 1.8} />
            </TabIconPill>
          ),
        }}
      />
      <Tabs.Screen
        name="categories"
        options={{
          title: "Categories",
          tabBarIcon: ({ color, size, focused }) => (
            <TabIconPill focused={focused}>
              <LayoutGrid
                color={color}
                size={size - 2}
                strokeWidth={focused ? 2.3 : 1.8}
              />
            </TabIconPill>
          ),
        }}
      />
      <Tabs.Screen
        name="wishlist"
        options={{
          title: "Wishlist",
          tabBarBadge:
            wishlistCount > 0 ? (wishlistCount > 99 ? "99+" : wishlistCount) : undefined,
          tabBarBadgeStyle: TAB_BADGE_STYLE,
          tabBarIcon: ({ color, size, focused }) => (
            <TabIconPill focused={focused}>
              <Heart
                color={color}
                size={size - 2}
                fill={focused ? "rgba(230, 168, 0, 0.18)" : "transparent"}
                strokeWidth={focused ? 2.3 : 1.8}
              />
            </TabIconPill>
          ),
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: "Bag",
          tabBarBadge:
            cartCount > 0 ? (cartCount > 99 ? "99+" : cartCount) : undefined,
          tabBarBadgeStyle: TAB_BADGE_STYLE,
          tabBarIcon: ({ color, size, focused }) => (
            <TabIconPill focused={focused}>
              <ShoppingBag
                color={color}
                size={size - 2}
                strokeWidth={focused ? 2.3 : 1.8}
              />
            </TabIconPill>
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: "Account",
          tabBarIcon: ({ color, size, focused }) => (
            <TabIconPill focused={focused}>
              <User color={color} size={size - 2} strokeWidth={focused ? 2.3 : 1.8} />
            </TabIconPill>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconPill: {
    minWidth: 46,
    height: 28,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  iconPillActive: {
    backgroundColor: "rgba(253, 216, 53, 0.28)",
  },
});
