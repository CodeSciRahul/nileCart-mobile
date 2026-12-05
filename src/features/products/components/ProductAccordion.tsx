import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import {
  ChevronDown,
  ChevronUp,
  Info,
  Package,
  Store,
  Truck,
} from "lucide-react-native";
import { colors, radius, typography } from "@/theme";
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
    <View style={styles.container}>
      {/* Section 1: Product Description & Story */}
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
                    onPress={() =>
                      router.push({
                        pathname: "/search",
                        params: { q: tag },
                      })
                    }
                    style={styles.tagChip}
                  >
                    <Text style={styles.tagText}>#{tag}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}

            {product.seller?.storeName ? (
              <Pressable
                onPress={
                  onPressSeller ||
                  (() => {
                    if (product.seller?.storeSlug) {
                      router.push(
                        `/store/${encodeURIComponent(product.seller.storeSlug)}` as never
                      );
                    }
                  })
                }
                style={styles.sellerLinkRow}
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

      {/* Section 2: Specifications & Attributes */}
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
            <View style={styles.specTable}>
              {specs.map((item, idx) => (
                <View
                  key={item.label}
                  style={[
                    styles.specRow,
                    idx === specs.length - 1 && { borderBottomWidth: 0 },
                  ]}
                >
                  <Text style={styles.specLabel}>{item.label}</Text>
                  <Text style={styles.specVal}>{item.value}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </View>

      {/* Section 3: Shipping & Easy Returns */}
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.card,
    paddingHorizontal: 16,
  },
  accordionItem: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 15,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  title: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 14.5,
    color: colors.foreground,
  },
  body: {
    paddingBottom: 16,
    gap: 10,
  },
  paragraph: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 13.5,
    lineHeight: 21,
    color: colors.textSecondary,
  },
  tagsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  tagChip: {
    backgroundColor: colors.surface,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: colors.border,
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
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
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
  specTable: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  specRow: {
    flexDirection: "row",
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  specLabel: {
    width: "40%",
    fontFamily: typography.fontFamily.medium,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  specVal: {
    flex: 1,
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12.5,
    color: colors.foreground,
  },
});
