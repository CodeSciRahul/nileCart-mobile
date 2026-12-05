import { memo } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Image } from "expo-image";
import { router, type Href } from "expo-router";
import { ArrowRight, ImagePlus } from "lucide-react-native";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { triggerHaptic } from "@/utils/haptics";
import { resolveResponsiveImageUrl } from "@/utils/format";
import { resolveStorefrontRoute } from "@/utils/deepLink";
import { colors, gradients, radius, shadows, spacing, typography } from "@/theme";
import type { HomeSection } from "@/types/models";

type Props = {
  section?: HomeSection | null;
};

/**
 * Native 2-column special offers showcase with rounded card geometry,
 * gradient readability scrims, responsive mobileImage fallback, and tactile press states.
 */
function SpecialOffersGridComponent({ section }: Props) {
  const { width } = useWindowDimensions();

  if (!section || section.isActive === false) return null;
  const rawItems = Array.isArray(section.items) ? section.items : [];
  if (!rawItems.length && !section.title) return null;

  const isTablet = width >= 640;
  const cardWidth = Math.floor((width - spacing.md * 2 - spacing.md) / 2);
  const title = section.title || "Special Offers";

  const items = rawItems.map((item, idx) => ({
    id: item._id || `offer-${idx}`,
    image: resolveResponsiveImageUrl({
      mobileImage: item.mobileImage,
      image: item.image,
      preferMobile: !isTablet,
    }),
    caption: item.caption || item.title || `Offer ${idx + 1}`,
    kicker: item.kicker || "SPECIAL",
    price: item.price || "",
    link: item.link || section.ctaLink || "/shop/all",
  }));

  if (!items.length) return null;

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>CURATED DEALS</Text>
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

      <View style={styles.grid}>
        {items.map((tile) => (
          <Pressable
            key={tile.id}
            accessibilityRole="button"
            accessibilityLabel={`${tile.caption} ${tile.kicker} ${tile.price}`}
            onPress={() => {
              triggerHaptic("light");
              router.push(resolveStorefrontRoute(tile.link) as Href);
            }}
            style={({ pressed }) => [
              styles.card,
              { width: cardWidth },
              pressed && styles.cardPressed,
            ]}
          >
            <View style={styles.mediaBox}>
              {tile.image ? (
                <>
                  <Image
                    source={{ uri: tile.image }}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                    transition={200}
                    recyclingKey={`offer-${tile.id}`}
                  />
                  <GradientSurface
                    colors={gradients.scrimDark}
                    direction="vertical"
                    style={styles.scrim}
                  />
                  <View style={styles.kickerPill} pointerEvents="none">
                    <GradientSurface
                      colors={gradients.yellowCta}
                      direction="horizontal"
                      borderRadius={radius.full}
                    />
                    <Text style={styles.kickerText} numberOfLines={1}>
                      {tile.kicker}
                    </Text>
                  </View>

                  <View style={styles.bottomOverlay} pointerEvents="none">
                    {tile.price ? (
                      <Text style={styles.priceOverlay} numberOfLines={1}>
                        {tile.price}
                      </Text>
                    ) : null}
                    <View style={styles.shopChip}>
                      <Text style={styles.shopChipText}>Shop Now</Text>
                      <ArrowRight size={11} color={colors.white} strokeWidth={2.3} />
                    </View>
                  </View>
                </>
              ) : (
                <View style={styles.placeholder}>
                  <View style={styles.placeholderIcon}>
                    <ImagePlus size={18} color={colors.brandStone} strokeWidth={1.6} />
                  </View>
                  <Text style={styles.kickerDark}>{tile.kicker}</Text>
                  {tile.price ? (
                    <Text style={styles.pricePlaceholder}>{tile.price}</Text>
                  ) : null}
                </View>
              )}
            </View>

            <Text style={styles.caption} numberOfLines={2}>
              {tile.caption}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export const SpecialOffersGrid = memo(SpecialOffersGridComponent);

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
  },
  eyebrow: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    letterSpacing: 1.6,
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
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing.xs + 2,
    ...shadows.card,
  },
  cardPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.975 }],
  },
  mediaBox: {
    width: "100%",
    aspectRatio: 896 / 1120,
    borderRadius: radius.lg,
    backgroundColor: colors.imagePlaceholder,
    overflow: "hidden",
    position: "relative",
  },
  scrim: {
    top: "40%",
  },
  kickerPill: {
    position: "absolute",
    top: spacing.sm,
    left: spacing.sm,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3.5,
    overflow: "hidden",
    ...shadows.xs,
  },
  kickerText: {
    fontFamily: typography.fontFamily.black,
    fontSize: 9.5,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    color: colors.brandInk,
  },
  bottomOverlay: {
    position: "absolute",
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
    gap: 4,
  },
  priceOverlay: {
    fontFamily: typography.fontFamily.black,
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: -0.5,
    color: colors.white,
    fontVariant: ["tabular-nums"],
  },
  shopChip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    backgroundColor: "rgba(17, 17, 17, 0.56)",
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm + 1,
    paddingVertical: 3,
  },
  shopChipText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    letterSpacing: 0.4,
    color: colors.white,
  },
  placeholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceWarm,
    padding: spacing.sm,
    gap: 4,
  },
  placeholderIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  kickerDark: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    letterSpacing: 1.3,
    textTransform: "uppercase",
    color: colors.brandStone,
  },
  pricePlaceholder: {
    fontFamily: typography.fontFamily.black,
    fontSize: 20,
    color: colors.brandInk,
  },
  caption: {
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.xs,
    fontFamily: typography.fontFamily.bold,
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.foreground,
    textAlign: "center",
  },
});
