import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Heart, Minus, Plus, Trash2 } from "lucide-react-native";
import type { CartItem, ProductVariant } from "@/types/models";
import { AppImage } from "@/components/ui/AppImage";
import { Badge } from "@/components/ui/Badge";
import { getDiscountPercent, getImageUrl, getProductImageUrls, formatMoney } from "@/utils/format";
import { getBrandName, resolveColorHex } from "@/utils/product";
import { colors, radius, spacing, typography } from "@/theme";

type Props = {
  item: CartItem;
  variant?: ProductVariant | null;
  currency?: string;
  updating?: boolean;
  removing?: boolean;
  saving?: boolean;
  onQuantityChange: (delta: number) => void;
  onRemove: () => void;
  onSaveForLater: () => void;
};

/**
 * Shopping bag line item card aligned with website BagItemCard.jsx.
 */
export function BagItemCard({
  item,
  variant,
  currency = "UGX",
  updating = false,
  removing = false,
  saving = false,
  onQuantityChange,
  onRemove,
  onSaveForLater,
}: Props) {
  const product = item?.product;
  const resolvedVariant =
    variant ||
    item?.variant ||
    product?.variants?.find((v) => v?.sku === item?.variantSku);

  const vImg = (resolvedVariant?.images || [])
    .map(getImageUrl)
    .find((u): u is string => Boolean(u));
  const pImg = product ? getProductImageUrls(product)[0] : null;
  const imageUri = vImg || pImg || null;

  const price = Number(resolvedVariant?.price ?? product?.price) || 0;
  const mrp = Number(resolvedVariant?.mrp ?? product?.mrp) || 0;
  const discount = getDiscountPercent(price, mrp);

  const stock = Number(resolvedVariant?.stock) || 0;
  const outOfStock = Boolean(resolvedVariant && stock <= 0);
  const exceedsStock = Boolean(resolvedVariant && stock > 0 && item.quantity > stock);
  const lowStock = stock > 0 && stock <= 5;
  const atMax = Boolean(resolvedVariant && item.quantity >= stock);
  const busy = updating || removing || saving;

  const brandName =
    getBrandName(product?.brand) || product?.category?.name || "Nilescart";
  const colorHex = resolveColorHex(
    resolvedVariant?.color,
    resolvedVariant?.colorHex
  );

  const openProduct = () => {
    if (product?.slug) {
      router.push(`/product/${product.slug}`);
    }
  };

  return (
    <View style={[styles.card, busy && styles.cardBusy]}>
      <Pressable
        onPress={openProduct}
        disabled={!product?.slug}
        accessibilityRole="button"
        accessibilityLabel={product?.title || "Product image"}
        style={({ pressed }) => [
          styles.thumbWrap,
          pressed && { opacity: 0.85 },
        ]}
      >
        <AppImage
          uri={imageUri}
          alt={product?.title}
          fallbackLabel="No image"
          style={styles.thumb}
        />
      </Pressable>

      <View style={styles.content}>
        <Pressable
          onPress={openProduct}
          disabled={!product?.slug}
          accessibilityRole="button"
          accessibilityLabel={product?.title || "Product details"}
          style={({ pressed }) => [pressed && { opacity: 0.78 }]}
        >
          <Text style={styles.brand} numberOfLines={1}>
            {brandName}
          </Text>
          <Text style={styles.title} numberOfLines={2}>
            {product?.title || "Product"}
          </Text>
        </Pressable>

        {/* Color & Size Pills */}
        {(resolvedVariant?.color || resolvedVariant?.size) ? (
          <View style={styles.variantPills}>
            {resolvedVariant?.color ? (
              <View style={styles.variantChip}>
                <View
                  style={[
                    styles.swatchDot,
                    { backgroundColor: colorHex },
                    colorHex.toLowerCase() === "#ffffff" && styles.swatchBorder,
                  ]}
                />
                <Text style={styles.variantChipText}>
                  {resolvedVariant.color}
                </Text>
              </View>
            ) : null}

            {resolvedVariant?.size ? (
              <View style={styles.variantChip}>
                <Text style={styles.variantChipText}>
                  Size:{" "}
                  <Text style={styles.variantSizeStrong}>
                    {resolvedVariant.size}
                  </Text>
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Pricing Row */}
        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatMoney(price, currency)}</Text>
          {mrp > price ? (
            <Text style={styles.mrp}>{formatMoney(mrp, currency)}</Text>
          ) : null}
          {discount > 0 ? <Badge label={`${discount}% OFF`} variant="amber" /> : null}
        </View>

        {/* Stock Status */}
        {outOfStock ? (
          <Text style={styles.stockError}>
            Out of stock — remove or save for later
          </Text>
        ) : exceedsStock ? (
          <Text style={styles.stockError}>
            Only {stock} available — decrease quantity
          </Text>
        ) : lowStock ? (
          <Text style={styles.stockLow}>Only {stock} left</Text>
        ) : (
          <Text style={styles.stockOk}>In stock</Text>
        )}

        {/* Controls Footer: Stepper + Save + Remove */}
        <View style={styles.actionsRow}>
          <View style={styles.stepper}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Decrease quantity"
              disabled={busy || item.quantity <= 1}
              onPress={() => onQuantityChange(-1)}
              style={[
                styles.stepBtn,
                (busy || item.quantity <= 1) && styles.stepDisabled,
              ]}
            >
              <Minus size={14} color={colors.foreground} />
            </Pressable>

            <View style={styles.qtyBox}>
              {updating ? (
                <ActivityIndicator size="small" color={colors.brandAmber} />
              ) : (
                <Text style={styles.qtyText}>{item.quantity}</Text>
              )}
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Increase quantity"
              disabled={busy || outOfStock || atMax}
              onPress={() => onQuantityChange(1)}
              style={[
                styles.stepBtn,
                (busy || outOfStock || atMax) && styles.stepDisabled,
              ]}
            >
              <Plus size={14} color={colors.foreground} />
            </Pressable>
          </View>

          <View style={styles.secondaryActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Save for later"
              disabled={busy}
              onPress={onSaveForLater}
              hitSlop={6}
              style={[styles.textActionBtn, busy && styles.stepDisabled]}
            >
              {saving ? (
                <ActivityIndicator size="small" color={colors.brandAmber} />
              ) : (
                <Heart size={13} color={colors.textSecondary} />
              )}
              <Text style={styles.textActionLabel}>Save</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Remove from bag"
              disabled={busy}
              onPress={onRemove}
              hitSlop={6}
              style={[styles.textActionBtn, busy && styles.stepDisabled]}
            >
              {removing ? (
                <ActivityIndicator size="small" color={colors.destructive} />
              ) : (
                <Trash2 size={13} color={colors.destructive} />
              )}
              <Text style={styles.removeLabel}>Remove</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    gap: spacing.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  cardBusy: {
    opacity: 0.78,
  },
  thumbWrap: {
    width: 92,
    height: 122,
    borderRadius: radius.md,
    overflow: "hidden",
    backgroundColor: colors.imageFallbackAmber,
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumb: {
    width: "100%",
    height: "100%",
  },
  content: {
    flex: 1,
    minWidth: 0,
  },
  brand: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    color: colors.textSecondary,
  },
  title: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 14,
    lineHeight: 19,
    color: colors.foreground,
    marginTop: 2,
  },
  variantPills: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: spacing.xs + 2,
  },
  variantChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  swatchDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  swatchBorder: {
    borderWidth: 1,
    borderColor: colors.border,
  },
  variantChipText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11,
    color: colors.textSecondary,
  },
  variantSizeStrong: {
    fontFamily: typography.fontFamily.bold,
    color: colors.foreground,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 7,
    marginTop: spacing.sm,
  },
  price: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 15.5,
    color: colors.foreground,
  },
  mrp: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 12.5,
    color: colors.textSecondary,
    textDecorationLine: "line-through",
  },
  stockOk: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 11,
    color: colors.success,
    marginTop: 4,
  },
  stockLow: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 11,
    color: colors.urgency,
    marginTop: 4,
  },
  stockError: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 11,
    color: colors.error,
    marginTop: 4,
  },
  actionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginTop: spacing.sm + 2,
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
  },
  stepBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  stepDisabled: {
    opacity: 0.4,
  },
  qtyBox: {
    minWidth: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 13,
    color: colors.foreground,
  },
  secondaryActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  textActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 5,
    borderRadius: radius.sm,
  },
  textActionLabel: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.4,
    color: colors.textSecondary,
  },
  removeLabel: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.4,
    color: colors.destructive,
  },
});

