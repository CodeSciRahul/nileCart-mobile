import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router, type Href } from "expo-router";
import { ArrowRight, ImagePlus } from "lucide-react-native";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { ResponsiveBannerImage } from "@/components/home/ResponsiveBannerImage";
import { triggerHaptic } from "@/utils/haptics";
import { resolveStorefrontRoute } from "@/utils/deepLink";
import { CURRENCY_CONFIG } from "@/utils/format";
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

function cleanCopy(value?: string | null) {
  const text = value?.trim();
  return text ? text.replace(/₹\s*/g, `${CURRENCY_CONFIG.currencySymbol} `) : "";
}

/**
 * Full-bleed campaign photo. Copy and the shop pill sit on the image itself,
 * with no frosted card or extra label. The whole banner stays tappable.
 */
function EditorialCampaignBannerComponent({ section, variant }: Props) {
  if (!section || section.isActive === false) return null;

  const campaign = section.data?.campaign;
  const mobileImage = campaign?.mobileImage ?? section.mobileImage;
  const desktopImage = campaign?.image ?? section.image;
  const href = campaign?.ctaLink || section.ctaLink || "/shop/all";
  const ctaText = cleanCopy(campaign?.ctaText || section.ctaText);

  const headline = cleanCopy(section.title);
  const supporting = cleanCopy(section.subtitle);

  const isSplitFromPrice =
    variant === "new_arrivals" && headline.toLowerCase().includes("from");
  const newArrivalsValue = isSplitFromPrice
    ? headline.replace(/from/i, "").trim()
    : headline;

  const isClearanceSplit =
    headline.toLowerCase().includes("last chances") &&
    Boolean(headline.replace(/last chances/i, "").trim());
  const clearanceMain = isClearanceSplit
    ? headline.replace(/last chances/i, "").trim()
    : headline;

  const hasCopy = Boolean(headline || supporting);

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
        <ResponsiveBannerImage
          mobileImage={mobileImage}
          image={desktopImage}
          preferMobile
          alt={`${section.subtitle || ""} ${section.title || ""}`.trim()}
          transition={200}
          recyclingKeyPrefix={`campaign-${section.key || variant}`}
          renderFallback={() => (
            <View style={styles.placeholder}>
              <GradientSurface colors={gradients.creamSurface} direction="diagonal" />
              <View style={styles.placeholderIcon}>
                <ImagePlus size={20} color={colors.brandStone} strokeWidth={1.6} />
              </View>
            </View>
          )}
        />

        {variant === "bestsellers" && hasCopy ? (
          <View style={styles.rightHalfLockup} pointerEvents="none">
            {headline ? (
              <Text style={styles.bestsellerHeadline} numberOfLines={2}>
                {headline}
              </Text>
            ) : null}
            {supporting ? (
              <Text style={styles.bestsellerPrice} numberOfLines={1}>
                {supporting}
              </Text>
            ) : null}
            {ctaText ? <ShopPill label={ctaText} /> : null}
          </View>
        ) : null}

        {variant === "new_arrivals" && hasCopy ? (
          <View style={styles.rightHalfStartLockup} pointerEvents="none">
            {supporting ? (
              <Text style={styles.eyebrowDark} numberOfLines={1}>
                {supporting}
              </Text>
            ) : null}
            {isSplitFromPrice ? (
              <Text style={styles.fromSmall}>FROM</Text>
            ) : null}
            {newArrivalsValue ? (
              <Text style={styles.newArrivalsBig} numberOfLines={2}>
                {newArrivalsValue}
              </Text>
            ) : null}
            {ctaText ? <ShopPill label={ctaText} /> : null}
          </View>
        ) : null}

        {variant === "clearance" && hasCopy ? (
          <View style={styles.centeredLockup} pointerEvents="none">
            {supporting ? (
              <Text style={styles.clearanceEyebrow} numberOfLines={2}>
                {supporting}
              </Text>
            ) : null}
            {headline ? (
              <View style={styles.clearanceRow}>
                {isClearanceSplit ? (
                  <View style={styles.lastChancesStack}>
                    <Text style={styles.lastChancesWord}>LAST</Text>
                    <Text style={styles.lastChancesWord}>CHANCES</Text>
                  </View>
                ) : null}
                <Text style={styles.clearanceMain} numberOfLines={2}>
                  {clearanceMain}
                </Text>
              </View>
            ) : null}
            {ctaText ? <ShopPill label={ctaText} tone="ink" /> : null}
          </View>
        ) : null}

        {variant === "statement" && hasCopy ? (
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

function ShopPill({ label, tone = "yellow" }: { label: string; tone?: "yellow" | "ink" }) {
  const ink = tone === "ink";
  return (
    <View style={[styles.shopPill, ink ? styles.shopPillInk : styles.shopPillYellow]}>
      <Text style={[styles.shopPillText, ink && styles.shopPillTextOnInk]} numberOfLines={1}>
        {label}
      </Text>
      <ArrowRight size={13} color={ink ? colors.white : colors.brandInk} strokeWidth={2.5} />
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
    right: 0,
    width: "52%",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  rightHalfStartLockup: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 0,
    width: "50%",
    alignItems: "flex-start",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  centeredLockup: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
  },
  bestsellerHeadline: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.2,
    color: colors.brandInk,
    textAlign: "center",
    textShadowColor: "rgba(255, 255, 255, 0.55)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
  bestsellerPrice: {
    marginTop: 2,
    fontFamily: typography.fontFamily.black,
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: -0.8,
    color: colors.black,
    fontVariant: ["tabular-nums"],
    textAlign: "center",
    textShadowColor: "rgba(255, 255, 255, 0.45)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  eyebrowDark: {
    fontFamily: typography.fontFamily.extrabold,
    fontSize: 11,
    letterSpacing: 1.6,
    textTransform: "uppercase",
    color: colors.brandInk,
    textShadowColor: "rgba(255, 255, 255, 0.45)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  fromSmall: {
    marginTop: 4,
    fontFamily: typography.fontFamily.medium,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.4,
    color: colors.brandInk,
    textShadowColor: "rgba(255, 255, 255, 0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  newArrivalsBig: {
    fontFamily: typography.fontFamily.black,
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -0.9,
    fontVariant: ["tabular-nums"],
    color: colors.black,
    textShadowColor: "rgba(255, 255, 255, 0.45)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  clearanceEyebrow: {
    fontFamily: typography.fontFamily.extrabold,
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 1.4,
    textTransform: "uppercase",
    color: colors.white,
    textAlign: "center",
    textShadowColor: "rgba(0, 0, 0, 0.45)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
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
    fontSize: 11,
    lineHeight: 13,
    color: colors.white,
    textTransform: "uppercase",
    textShadowColor: "rgba(0, 0, 0, 0.4)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  clearanceMain: {
    fontFamily: typography.fontFamily.black,
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: -0.6,
    color: colors.white,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
    textShadowColor: "rgba(0, 0, 0, 0.4)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  shopPill: {
    marginTop: spacing.md,
    maxWidth: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: radius.full,
  },
  shopPillYellow: {
    backgroundColor: colors.brandYellow,
  },
  shopPillInk: {
    backgroundColor: colors.brandInk,
  },
  shopPillText: {
    flexShrink: 1,
    fontFamily: typography.fontFamily.black,
    fontSize: 11,
    letterSpacing: 0.7,
    textTransform: "uppercase",
    color: colors.brandInk,
  },
  shopPillTextOnInk: {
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
