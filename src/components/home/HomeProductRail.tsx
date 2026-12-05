import { memo, useCallback } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { router, type Href } from "expo-router";
import { ArrowRight, Zap } from "lucide-react-native";
import { ProductCard } from "@/components/product/ProductCard";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { triggerHaptic } from "@/utils/haptics";
import { resolveStorefrontRoute } from "@/utils/deepLink";
import { colors, gradients, radius, shadows, spacing, typography } from "@/theme";
import type { Product } from "@/types/models";

type Props = {
  title: string;
  subtitle?: string | null;
  badgeText?: string | null;
  ctaLabel?: string;
  ctaHref?: string | null;
  products: Product[];
  currency: string;
};

/**
 * Virtualized horizontal product carousel rail over warm cream canvas so
 * elevated ProductCards stand out cleanly without boxed web wrappers.
 */
function HomeProductRailComponent({
  title,
  subtitle,
  badgeText,
  ctaLabel = "View All",
  ctaHref = "/shop/all",
  products,
  currency,
}: Props) {
  const { width } = useWindowDimensions();

  // Show ~2.08 cards across phone viewport and ~3.4 cards on tablets for clean peeking.
  const cardWidth =
    width >= 640
      ? Math.round((width - spacing.md * 2) / 3.4)
      : Math.round((width - spacing.md * 2 - spacing.md) * 0.475);

  const keyExtractor = useCallback((item: Product) => item._id, []);
  const renderItem = useCallback(
    ({ item }: { item: Product }) => (
      <View style={{ width: cardWidth }}>
        <ProductCard product={item} currency={currency} />
      </View>
    ),
    [cardWidth, currency]
  );

  if (!products.length) return null;

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <View style={styles.titleBlock}>
          <View style={styles.titleLine}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            {badgeText ? (
              <View style={styles.badgePill}>
                <GradientSurface
                  colors={gradients.yellowCta}
                  direction="horizontal"
                  borderRadius={radius.full}
                />
                <Zap size={10} color={colors.brandInk} strokeWidth={2.4} />
                <Text style={styles.badgeText}>{badgeText}</Text>
              </View>
            ) : null}
          </View>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        {ctaHref ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${ctaLabel} ${title}`}
            hitSlop={8}
            onPress={() => {
              triggerHaptic("selection");
              router.push(resolveStorefrontRoute(ctaHref) as Href);
            }}
            style={({ pressed }) => [styles.ctaBtn, pressed && styles.pressed]}
          >
            <Text style={styles.ctaText}>{ctaLabel}</Text>
            <ArrowRight size={13} color={colors.brandInk} strokeWidth={2.2} />
          </Pressable>
        ) : null}
      </View>

      <FlatList
        horizontal
        data={products}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.railContent}
        initialNumToRender={3}
        maxToRenderPerBatch={3}
        windowSize={5}
        removeClippedSubviews={Platform.OS === "android"}
      />
    </View>
  );
}

export const HomeProductRail = memo(HomeProductRailComponent);

const styles = StyleSheet.create({
  section: {
    paddingVertical: spacing.xs,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  titleLine: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  title: {
    fontFamily: typography.fontFamily.black,
    fontSize: 19,
    lineHeight: 24,
    letterSpacing: -0.35,
    color: colors.brandInk,
    flexShrink: 1,
  },
  badgePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: colors.brandYellow,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: radius.full,
    overflow: "hidden",
  },
  badgeText: {
    fontFamily: typography.fontFamily.black,
    fontSize: 9.5,
    letterSpacing: 0.65,
    textTransform: "uppercase",
    color: colors.brandInk,
  },
  subtitle: {
    marginTop: 2,
    fontFamily: typography.fontFamily.regular,
    fontSize: 12,
    color: colors.brandStone,
  },
  ctaBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: spacing.sm + 2,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    ...shadows.xs,
  },
  ctaText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11,
    letterSpacing: 0.3,
    color: colors.brandInk,
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.96 }],
  },
  railContent: {
    paddingHorizontal: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing.xs,
  },
});
