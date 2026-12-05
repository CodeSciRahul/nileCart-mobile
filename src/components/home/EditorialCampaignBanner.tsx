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

export type EditorialBannerVariant =
  | "bestsellers"
  | "new_arrivals"
  | "clearance"
  | "statement";

type Props = {
  section?: HomeSection | null;
  variant: EditorialBannerVariant;
};

/**
 * Elevated editorial campaign banner card with mobileImage-first responsive fallback,
 * disk caching, gradient CTAs, and crisp text contrast overlays.
 */
function EditorialCampaignBannerComponent({ section, variant }: Props) {
  const { width } = useWindowDimensions();

  if (!section || section.isActive === false) return null;

  const isTablet = width >= 640;
  const campaign = section.data?.campaign;
  const imageUri =
    resolveResponsiveImageUrl({
      mobileImage: campaign?.mobileImage ?? section.mobileImage,
      image: campaign?.image ?? section.image,
      preferMobile: !isTablet,
    });
  const href = campaign?.ctaLink || section.ctaLink || "/shop/all";
  const ctaText = campaign?.ctaText || section.ctaText || "SHOP NOW";

  const isSplitFromPrice =
    variant === "new_arrivals" &&
    (section.title || "").toLowerCase().includes("from");

  const splitHeadline = section.title || "FROM ₦390";
  const newArrivalsValue = isSplitFromPrice
    ? splitHeadline.replace(/from/i, "").trim()
    : splitHeadline;

  const clearanceTitle = section.title || "LAST CHANCES";
  const remainingClearance = clearanceTitle
    .toLowerCase()
    .includes("last chances")
    ? clearanceTitle.replace(/last chances/i, "").trim()
    : clearanceTitle;
  const isClearanceSplit =
    clearanceTitle.toLowerCase().includes("last chances") &&
    Boolean(remainingClearance);
  const clearanceMain = isClearanceSplit
    ? remainingClearance
    : clearanceTitle;

  const aspectRatio =
    variant === "clearance"
      ? 2.15
      : variant === "statement"
        ? 1631 / 680
        : 1376 / 780;

  return (
    <View style={styles.section}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${section.subtitle || ""} ${section.title || ""}`.trim()}
        onPress={() => {
          triggerHaptic("light");
          router.push(resolveStorefrontRoute(href) as Href);
        }}
        style={({ pressed }) => [
          styles.banner,
          { aspectRatio },
          pressed && styles.pressed,
        ]}
      >
        {imageUri ? (
          <Image
            source={{ uri: imageUri }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={200}
            recyclingKey={`campaign-${section.key || variant}`}
          />
        ) : (
          <View style={styles.placeholder}>
            <GradientSurface colors={gradients.creamSurface} direction="diagonal" />
            <View style={styles.placeholderIcon}>
              <ImagePlus size={20} color={colors.brandStone} strokeWidth={1.6} />
            </View>
          </View>
        )}

        {variant === "bestsellers" ? (
          <View style={styles.rightHalfLockup} pointerEvents="none">
            <View style={styles.frostedLockup}>
              <Text style={styles.bestsellerHeadline} numberOfLines={2}>
                {section.title || "Hot right now. Best Sellers."}
              </Text>
              {section.subtitle ? (
                <Text style={styles.bestsellerPrice} numberOfLines={1}>
                  {section.subtitle}
                </Text>
              ) : null}
              <View style={styles.yellowPill}>
                <GradientSurface
                  colors={gradients.yellowCta}
                  direction="horizontal"
                  borderRadius={radius.full}
                />
                <Text style={styles.yellowPillText}>{ctaText}</Text>
                <ArrowRight size={11} color={colors.brandInk} strokeWidth={2.4} />
              </View>
            </View>
          </View>
        ) : null}

        {variant === "new_arrivals" ? (
          <View style={styles.rightHalfStartLockup} pointerEvents="none">
            <View style={styles.frostedStartLockup}>
              {section.subtitle ? (
                <Text style={styles.eyebrowDark} numberOfLines={1}>
                  {section.subtitle}
                </Text>
              ) : null}
              {isSplitFromPrice ? (
                <Text style={styles.fromSmall}>FROM</Text>
              ) : null}
              <Text style={styles.newArrivalsBig} numberOfLines={2}>
                {newArrivalsValue}
              </Text>
              <View style={styles.yellowPill}>
                <GradientSurface
                  colors={gradients.yellowCta}
                  direction="horizontal"
                  borderRadius={radius.full}
                />
                <Text style={styles.yellowPillText}>{ctaText}</Text>
                <ArrowRight size={11} color={colors.brandInk} strokeWidth={2.4} />
              </View>
            </View>
          </View>
        ) : null}

        {variant === "clearance" ? (
          <View style={styles.centeredLockup} pointerEvents="none">
            <View style={styles.clearanceCard}>
              {section.subtitle ? (
                <Text style={styles.clearanceEyebrow} numberOfLines={1}>
                  {section.subtitle}
                </Text>
              ) : null}
              <View style={styles.clearanceRow}>
                {isClearanceSplit ? (
                  <View style={styles.lastChancesStack}>
                    <Text style={styles.lastChancesWord}>LAST</Text>
                    <Text style={styles.lastChancesWord}>CHANCES</Text>
                  </View>
                ) : null}
                <Text style={styles.clearanceMain} numberOfLines={1}>
                  {clearanceMain}
                </Text>
              </View>
              <View style={styles.blackPill}>
                <GradientSurface
                  colors={gradients.primaryCta}
                  direction="horizontal"
                  borderRadius={radius.full}
                />
                <Text style={styles.blackPillText}>{ctaText}</Text>
                <ArrowRight size={11} color={colors.brandYellow} strokeWidth={2.4} />
              </View>
            </View>
          </View>
        ) : null}

        {variant === "statement" ? (
          <View style={styles.statementScrim} pointerEvents="none">
            <GradientSurface colors={gradients.obsidianPromo} direction="diagonal" />
            <View style={styles.centeredLockup}>
              {section.title ? (
                <Text style={styles.statementTitle} numberOfLines={1}>
                  {section.title}
                </Text>
              ) : null}
              {section.subtitle ? (
                <Text style={styles.statementSub} numberOfLines={2}>
                  {section.subtitle}
                </Text>
              ) : null}
            </View>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

export const EditorialCampaignBanner = memo(EditorialCampaignBannerComponent);

const styles = StyleSheet.create({
  section: {
    width: "100%",
    paddingHorizontal: spacing.md,
  },
  banner: {
    width: "100%",
    borderRadius: radius["2xl"],
    backgroundColor: colors.imagePlaceholder,
    overflow: "hidden",
    position: "relative",
    ...shadows.md,
  },
  pressed: {
    opacity: 0.94,
    transform: [{ scale: 0.985 }],
  },
  placeholder: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
  },
  placeholderIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.xs,
  },
  rightHalfLockup: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: spacing.sm,
    width: "54%",
    alignItems: "center",
    justifyContent: "center",
  },
  frostedLockup: {
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.88)",
    borderRadius: radius.xl,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    ...shadows.sm,
  },
  rightHalfStartLockup: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: spacing.sm,
    width: "54%",
    alignItems: "center",
    justifyContent: "center",
  },
  frostedStartLockup: {
    alignItems: "flex-start",
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    borderRadius: radius.xl,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    ...shadows.sm,
  },
  centeredLockup: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  bestsellerHeadline: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 12.5,
    lineHeight: 16,
    color: colors.foreground,
    textAlign: "center",
  },
  bestsellerPrice: {
    marginTop: 2,
    fontFamily: typography.fontFamily.black,
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: -0.5,
    color: colors.black,
    fontVariant: ["tabular-nums"],
    textAlign: "center",
  },
  eyebrowDark: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    letterSpacing: 2,
    textTransform: "uppercase",
    color: colors.brandAmber,
  },
  fromSmall: {
    marginTop: 2,
    fontFamily: typography.fontFamily.medium,
    fontSize: 13,
    lineHeight: 17,
    color: colors.foreground,
  },
  newArrivalsBig: {
    fontFamily: typography.fontFamily.black,
    fontSize: 27,
    lineHeight: 31,
    letterSpacing: -0.6,
    fontVariant: ["tabular-nums"],
    color: colors.black,
  },
  clearanceCard: {
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.xl,
    maxWidth: "92%",
    ...shadows.md,
  },
  clearanceEyebrow: {
    fontFamily: typography.fontFamily.extrabold,
    fontSize: 9.5,
    letterSpacing: 1.8,
    textTransform: "uppercase",
    color: colors.foreground,
    textAlign: "center",
  },
  clearanceRow: {
    marginTop: spacing.xs,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  lastChancesStack: {
    alignItems: "flex-end",
  },
  lastChancesWord: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    lineHeight: 12,
    color: colors.black,
    textTransform: "uppercase",
  },
  clearanceMain: {
    fontFamily: typography.fontFamily.black,
    fontSize: 23,
    lineHeight: 27,
    letterSpacing: -0.5,
    color: colors.black,
    fontVariant: ["tabular-nums"],
  },
  yellowPill: {
    marginTop: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.brandYellow,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: 6,
    borderRadius: radius.full,
    overflow: "hidden",
    ...shadows.sm,
  },
  yellowPillText: {
    fontFamily: typography.fontFamily.black,
    fontSize: 10,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: colors.brandInk,
  },
  blackPill: {
    marginTop: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.brandInk,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: 6,
    borderRadius: radius.full,
    overflow: "hidden",
    ...shadows.xs,
  },
  blackPillText: {
    fontFamily: typography.fontFamily.black,
    fontSize: 10,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: colors.white,
  },
  statementScrim: {
    ...StyleSheet.absoluteFill,
    opacity: 0.9,
  },
  statementTitle: {
    fontFamily: typography.fontFamily.black,
    fontSize: 22,
    letterSpacing: 3.5,
    textTransform: "uppercase",
    color: colors.white,
    textAlign: "center",
  },
  statementSub: {
    marginTop: spacing.xs,
    fontFamily: typography.fontFamily.medium,
    fontSize: 12,
    lineHeight: 17,
    color: colors.brandYellow,
    textAlign: "center",
  },
});
