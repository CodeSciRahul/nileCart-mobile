import { Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { ArrowRight, MapPin, ShieldCheck, Star, Store } from "lucide-react-native";
import { colors, radius, shadows, typography } from "@/theme";
import type { SellerSummary } from "@/types/models";
import { getImageUrl } from "@/utils/format";

type Props = {
  seller?: SellerSummary | null;
};

export function ProductStoreSection({ seller }: Props) {
  if (!seller?.storeName) return null;

  const storeSlug = seller.storeSlug || seller._id;
  const logoUrl = getImageUrl(seller.logo);
  const locationParts = [seller.address?.city, seller.address?.state]
    .filter(Boolean)
    .join(", ");
  const ratingAvg = Number(seller.rating?.average) || 0;
  const ratingCount = Number(seller.rating?.count) || 0;
  const isVerified = seller.approvalStatus === "Approved";
  const monogram = seller.storeName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  const handleOpenStore = () => {
    if (!storeSlug) return;
    router.push(`/store/${encodeURIComponent(storeSlug)}` as never);
  };

  return (
    <View style={styles.wrapper}>
      <Pressable
        onPress={handleOpenStore}
        style={styles.card}
        accessibilityRole="button"
        accessibilityLabel={`Visit ${seller.storeName} store`}
      >
        <View style={styles.headerRow}>
          <Text style={styles.kicker}>Sold By</Text>
          {isVerified ? (
            <View style={styles.verifiedPill}>
              <ShieldCheck size={12} color={colors.success} />
              <Text style={styles.verifiedText}>Verified Seller</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.mainRow}>
          <View style={styles.logoBox}>
            {logoUrl ? (
              <Image
                source={{ uri: logoUrl }}
                style={styles.logoImg}
                contentFit="cover"
              />
            ) : (
              <View style={styles.monogramWrap}>
                {monogram ? (
                  <Text style={styles.monogramText}>{monogram}</Text>
                ) : (
                  <Store size={20} color={colors.foreground} />
                )}
              </View>
            )}
          </View>

          <View style={styles.infoCol}>
            <Text style={styles.storeName} numberOfLines={1}>
              {seller.storeName}
            </Text>

            <View style={styles.metaRow}>
              <View style={styles.ratingInline}>
                <Star
                  size={12}
                  color={colors.brandAmber}
                  fill={colors.brandAmber}
                />
                <Text style={styles.ratingText}>
                  {ratingAvg > 0 ? ratingAvg.toFixed(1) : "New"}
                  {ratingCount > 0 ? ` (${ratingCount})` : ""}
                </Text>
              </View>

              {locationParts ? (
                <View style={styles.locationInline}>
                  <MapPin size={12} color={colors.textSecondary} />
                  <Text style={styles.locationText} numberOfLines={1}>
                    {locationParts}
                  </Text>
                </View>
              ) : null}
            </View>

            {seller.description ? (
              <Text style={styles.description} numberOfLines={2}>
                {seller.description}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.ctaRow}>
          <Text style={styles.ctaText}>Visit Storefront</Text>
          <ArrowRight size={15} color={colors.primaryForeground} />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: colors.card,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  card: {
    backgroundColor: colors.background,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 12,
    ...shadows.xs,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  kicker: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.7,
    color: colors.textSecondary,
  },
  verifiedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.successLight,
    borderWidth: 1,
    borderColor: colors.successBorder,
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  verifiedText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 10.5,
    color: colors.success,
  },
  mainRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },
  logoBox: {
    width: 54,
    height: 54,
    borderRadius: radius.lg,
    overflow: "hidden",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  logoImg: {
    width: "100%",
    height: "100%",
  },
  monogramWrap: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  monogramText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 17,
    color: colors.foreground,
  },
  infoCol: {
    flex: 1,
    gap: 4,
  },
  storeName: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 15.5,
    color: colors.foreground,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
  },
  ratingInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  ratingText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12,
    color: colors.foreground,
  },
  locationInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    flexShrink: 1,
  },
  locationText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  description: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
    marginTop: 2,
  },
  ctaRow: {
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  ctaText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 13,
    color: colors.primaryForeground,
  },
});
