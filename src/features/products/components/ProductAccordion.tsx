import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { LinearTransition } from "react-native-reanimated";
import { router } from "expo-router";
import {
  ChevronDown,
  ChevronUp,
  Info,
  Package,
  Store,
  Truck,
} from "lucide-react-native";
import { triggerHaptic } from "@/utils/haptics";
import { colors, radius, shadows, spacing, typography } from "@/theme";
import type { Product, ProductVariant } from "@/types/models";
import { getBrandName } from "@/utils/product";

type Props = {
  product: Product;
  activeVariant?: ProductVariant | null;
  onPressSeller?: () => void;
};

type SectionKey = "desc" | "specs" | "returns";

function cleanDescription(raw?: string): string {
  if (!raw) return "";
  return raw
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function ProductAccordion({
  product,
  activeVariant,
  onPressSeller,
}: Props) {
  const [openKey, setOpenKey] = useState<SectionKey | null>("desc");

  const toggle = (key: SectionKey) => {
    triggerHaptic("selection");
    setOpenKey((prev) => (prev === key ? null : key));
  };

  const descriptionText =
    cleanDescription(product.description) ||
    "Crafted with balanced proportions and thoughtful everyday finish.";

  const brandName = getBrandName(product.brand) || "Nilescart";
  const categoryName = product.category?.name || "Apparel & Lifestyle";

  const specs = [
    { label: "Brand", value: brandName },
    { label: "Category", value: categoryName },
    ...(product.gender ? [{ label: "Gender", value: product.gender }] : []),
    ...(activeVariant?.color
      ? [{ label: "Color", value: activeVariant.color }]
      : []),
    ...(activeVariant?.size
      ? [{ label: "Size", value: activeVariant.size }]
      : []),
    {
      label: "Style SKU",
      value: activeVariant?.sku || product._id.slice(-8).toUpperCase(),
    },
  ];

  const tags = (product.tags || []).filter(Boolean);

  return (
    <Animated.View
      layout={LinearTransition.springify().damping(24).stiffness(180)}
      style={styles.card}
    >
      <View style={styles.accordionItem}>
        <Pressable
          onPress={() => toggle("desc")}
          style={styles.header}
          accessibilityRole="button"
          accessibilityState={{ expanded: openKey === "desc" }}
        >
          <View style={styles.headerLeft}>
            <Info size={16} color={colors.foreground} />
            <Text style={styles.title}>Product Description & Story</Text>
          </View>
          {openKey === "desc" ? (
            <ChevronUp size={18} color={colors.textSecondary} />
          ) : (
            <ChevronDown size={18} color={colors.textSecondary} />
          )}
        </Pressable>

        {openKey === "desc" ? (
          <View style={styles.body}>
            <Text style={styles.paragraph}>{descriptionText}</Text>

            {tags.length > 0 ? (
              <View style={styles.tagsWrap}>
                {tags.map((tag) => (
                  <Pressable
                    key={tag}
                    onPress={() => {
                      triggerHaptic("selection");
                      router.push({
                        pathname: "/search",
                        params: { q: tag },
                      });
                    }}
                    style={({ pressed }) => [styles.tagChip, pressed && styles.pressed]}
                  >
                    <Text style={styles.tagText}>#{tag}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}

            {product.seller?.storeName ? (
              <Pressable
                onPress={() => {
                  triggerHaptic("selection");
                  if (onPressSeller) {
                    onPressSeller();
                  } else if (product.seller?.storeSlug) {
                    router.push(
                      `/store/${encodeURIComponent(product.seller.storeSlug)}` as never
                    );
                  }
                }}
                style={({ pressed }) => [styles.sellerLinkRow, pressed && styles.pressed]}
              >
                <Store size={13} color={colors.foreground} />
                <Text style={styles.sellerLinkText}>
                  Sold by{" "}
                  <Text style={styles.sellerBold}>
                    {product.seller.storeName}
                  </Text>
                  {product.seller.approvalStatus === "Approved"
                    ? " · Verified Seller"
                    : ""}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>

      <View style={styles.accordionItem}>
        <Pressable
          onPress={() => toggle("specs")}
          style={styles.header}
          accessibilityRole="button"
          accessibilityState={{ expanded: openKey === "specs" }}
        >
          <View style={styles.headerLeft}>
            <Package size={16} color={colors.foreground} />
            <Text style={styles.title}>Specifications</Text>
          </View>
          {openKey === "specs" ? (
            <ChevronUp size={18} color={colors.textSecondary} />
          ) : (
            <ChevronDown size={18} color={colors.textSecondary} />
          )}
        </Pressable>

        {openKey === "specs" ? (
          <View style={styles.body}>
            <View style={styles.specGrid}>
              {specs.map((item) => (
                <View key={item.label} style={styles.specPill}>
                  <Text style={styles.specLabel}>{item.label}</Text>
                  <Text style={styles.specVal} numberOfLines={1}>
                    {item.value}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </View>

      <View style={[styles.accordionItem, { borderBottomWidth: 0 }]}>
        <Pressable
          onPress={() => toggle("returns")}
          style={styles.header}
          accessibilityRole="button"
          accessibilityState={{ expanded: openKey === "returns" }}
        >
          <View style={styles.headerLeft}>
            <Truck size={16} color={colors.foreground} />
            <Text style={styles.title}>Shipping & Easy Returns</Text>
          </View>
          {openKey === "returns" ? (
            <ChevronUp size={18} color={colors.textSecondary} />
          ) : (
            <ChevronDown size={18} color={colors.textSecondary} />
          )}
        </Pressable>

        {openKey === "returns" ? (
          <View style={styles.body}>
            <Text style={styles.paragraph}>
              Orders are dispatched within 24 hours with express tracking available. Enjoy a hassle-free 7-day return & exchange policy on unused items with original tags intact.
            </Text>
          </View>
        ) : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.md,
    borderRadius: radius["2xl"],
    backgroundColor: colors.card,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    ...shadows.card,
  },
  accordionItem: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSoft,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  title: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 14.5,
    color: colors.foreground,
  },
  body: {
    paddingBottom: 15,
    gap: 10,
  },
  paragraph: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  tagsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  tagChip: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 11.5,
    color: colors.foreground,
  },
  sellerLinkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.lg,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  sellerLinkText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  sellerBold: {
    fontFamily: typography.fontFamily.semibold,
    color: colors.foreground,
  },
  specGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  specPill: {
    flexBasis: "47%",
    flexGrow: 1,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.lg,
    paddingHorizontal: 11,
    paddingVertical: 8,
    gap: 2,
  },
  specLabel: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 10.5,
    textTransform: "uppercase",
    letterSpacing: 0.4,
    color: colors.textSecondary,
  },
  specVal: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 12.5,
    color: colors.foreground,
  },
  pressed: {
    opacity: 0.78,
  },
});
