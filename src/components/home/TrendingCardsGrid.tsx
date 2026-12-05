import { memo, useCallback, useMemo } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Image } from "expo-image";
import { router, type Href } from "expo-router";
import { ArrowRight, Flame, ImagePlus } from "lucide-react-native";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { triggerHaptic } from "@/utils/haptics";
import { resolveResponsiveImageUrl } from "@/utils/format";
import { resolveStorefrontRoute } from "@/utils/deepLink";
import { colors, gradients, radius, shadows, spacing, typography } from "@/theme";
import type { HomeSection } from "@/types/models";

type Props = {
  section?: HomeSection | null;
};

type TrendTile = {
  id: string;
  title: string;
  image: string | null;
  link: string;
};

/**
 * Mobile-first horizontal editorial deck for TRENDING NOW with snap-friendly card sizing,
 * gradient readability overlays, disk caching, and responsive mobileImage fallback.
 */
function TrendingCardsGridComponent({ section }: Props) {
  const { width } = useWindowDimensions();
  const isTablet = width >= 640;
  const cardWidth = isTablet ? 204 : 168;

  const rawItems = Array.isArray(section?.items) ? section.items : [];
  const items: TrendTile[] = useMemo(
    () =>
      rawItems.map((it, idx) => ({
        id: it._id || `trend-${idx}`,
        title: it.title || it.caption || `Trend ${idx + 1}`,
        image: resolveResponsiveImageUrl({
          mobileImage: it.mobileImage,
          image: it.image,
          preferMobile: !isTablet,
        }),
        link: it.link || section?.ctaLink || "/shop/all",
      })),
    [isTablet, rawItems, section?.ctaLink]
  );

  const keyExtractor = useCallback((item: TrendTile) => item.id, []);
  const renderItem = useCallback(
    ({ item }: { item: TrendTile }) => (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={item.title}
        onPress={() => {
          triggerHaptic("light");
          router.push(resolveStorefrontRoute(item.link) as Href);
        }}
        style={({ pressed }) => [
          styles.card,
          { width: cardWidth },
          pressed && styles.cardPressed,
        ]}
      >
        <View style={styles.mediaBox}>
          {item.image ? (
            <>
              <Image
                source={{ uri: item.image }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                cachePolicy="memory-disk"
                transition={200}
                recyclingKey={`trend-${item.id}`}
              />
              <GradientSurface
                colors={gradients.scrimDark}
                direction="vertical"
                style={styles.scrim}
              />
              <View style={styles.overlayBottom} pointerEvents="none">
                <Text style={styles.overlayTitle} numberOfLines={2}>
                  {item.title}
                </Text>
                <View style={styles.exploreRow}>
                  <Text style={styles.exploreText}>Explore edit</Text>
                  <ArrowRight size={11} color={colors.brandYellow} strokeWidth={2.4} />
                </View>
              </View>
            </>
          ) : (
            <View style={styles.placeholder}>
              <View style={styles.placeholderIcon}>
                <ImagePlus size={18} color={colors.brandStone} strokeWidth={1.6} />
              </View>
              <Text style={styles.placeholderLabel}>{item.title}</Text>
            </View>
          )}
        </View>
      </Pressable>
    ),
    [cardWidth]
  );

  if (!section || section.isActive === false) return null;
  if (!items.length) return null;

  const title = section.title || "Trending Now";

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <View style={styles.eyebrowRow}>
            <Flame size={12} color={colors.brandAmber} fill={colors.brandAmber} />
            <Text style={styles.eyebrow}>IN DEMAND</Text>
          </View>
          <Text style={styles.heading} numberOfLines={1}>
            {title}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View all ${title}`}
          hitSlop={8}
          onPress={() => {
            triggerHaptic("selection");
            router.push(resolveStorefrontRoute(section.ctaLink || "/shop/all") as Href);
          }}
          style={({ pressed }) => [styles.viewAllBtn, pressed && styles.pressed]}
        >
          <Text style={styles.viewAllText}>View All</Text>
          <ArrowRight size={13} color={colors.brandInk} strokeWidth={2.2} />
        </Pressable>
      </View>

      <FlatList
        horizontal
        data={items}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.deckContent}
        initialNumToRender={3}
        maxToRenderPerBatch={3}
        windowSize={5}
        removeClippedSubviews={Platform.OS === "android"}
      />
    </View>
  );
}

export const TrendingCardsGrid = memo(TrendingCardsGridComponent);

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
  headerLeft: {
    flex: 1,
    minWidth: 0,
  },
  eyebrowRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  eyebrow: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    letterSpacing: 1.5,
    color: colors.brandAmber,
  },
  heading: {
    marginTop: 2,
    fontFamily: typography.fontFamily.black,
    fontSize: 19,
    lineHeight: 24,
    letterSpacing: -0.35,
    color: colors.brandInk,
  },
  viewAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: spacing.sm + 2,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    ...shadows.xs,
  },
  viewAllText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11,
    letterSpacing: 0.3,
    color: colors.brandInk,
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.96 }],
  },
  deckContent: {
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  card: {
    borderRadius: radius.xl,
    ...shadows.card,
  },
  cardPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.97 }],
  },
  mediaBox: {
    width: "100%",
    aspectRatio: 896 / 1160,
    borderRadius: radius.xl,
    backgroundColor: colors.imagePlaceholder,
    overflow: "hidden",
    position: "relative",
  },
  scrim: {
    top: "44%",
  },
  overlayBottom: {
    position: "absolute",
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
    gap: 4,
  },
  overlayTitle: {
    fontFamily: typography.fontFamily.extrabold,
    fontSize: 14,
    lineHeight: 18,
    color: colors.white,
    letterSpacing: -0.15,
  },
  exploreRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  exploreText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10.5,
    color: colors.brandYellow,
    letterSpacing: 0.3,
  },
  placeholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.md,
    backgroundColor: colors.surfaceWarm,
  },
  placeholderIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  placeholderLabel: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 12,
    color: colors.foreground,
    textAlign: "center",
  },
});
